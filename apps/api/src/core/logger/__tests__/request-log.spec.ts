import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { REQUEST_ID_HEADER, Role } from '@cafe/shared';
import type { Response } from 'express';
import {
  requestLog,
  type RequestLogEntry,
  requestLogLevel,
  RequestLogLevel,
  SLOW_REQUEST_MS,
  UNMATCHED_ROUTE,
} from '../request-log.js';

const entry = (over: Partial<RequestLogEntry> = {}): RequestLogEntry => ({
  requestId: 'abc',
  method: 'GET',
  route: '/api/v1/accounts/:id',
  status: 200,
  durationMs: 12,
  ...over,
});

describe('requestLogLevel', () => {
  it('5xx → error, chậm từ ngưỡng → warn, còn lại → log', () => {
    expect(requestLogLevel(entry({ status: 500, durationMs: SLOW_REQUEST_MS }))).toBe(RequestLogLevel.ERROR);
    expect(requestLogLevel(entry({ durationMs: SLOW_REQUEST_MS }))).toBe(RequestLogLevel.WARN);
    expect(requestLogLevel(entry({ status: 404, durationMs: SLOW_REQUEST_MS - 1 }))).toBe(
      RequestLogLevel.LOG,
    );
  });

  it('health check thành công → không ghi; hỏng → ghi', () => {
    expect(requestLogLevel(entry({ route: '/health' }))).toBeNull();
    expect(requestLogLevel(entry({ route: '/health/ready' }))).toBeNull();
    expect(requestLogLevel(entry({ route: '/health', status: 500 }))).toBe(RequestLogLevel.ERROR);
  });
});

describe('requestLog', () => {
  type Req = Parameters<typeof requestLog>[0];

  function run(req: object, res: { statusCode: number; writableFinished: boolean }) {
    const headers: Record<string, string> = {};
    const response = Object.assign(new EventEmitter(), res, {
      setHeader: (name: string, value: string) => (headers[name] = value),
    });
    const next = vi.fn();
    requestLog(req as Req, response as unknown as Response, next);
    expect(next).toHaveBeenCalledOnce();
    response.emit('close');
    return headers;
  }

  afterEach(() => vi.restoreAllMocks());

  it('ghi mẫu đường dẫn + người dùng, không ghi đường dẫn thật', () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const headers = run(
      {
        method: 'GET',
        originalUrl: '/api/v1/accounts/bi-mat?search=Nguyen',
        route: { path: '/api/v1/accounts/:id' },
        actor: { id: 'u1', role: Role.STAFF },
        headers: { [REQUEST_ID_HEADER]: 'client-tu-gui' },
      },
      { statusCode: 200, writableFinished: true },
    );
    const [message, logged] = log.mock.calls[0] as [string, RequestLogEntry];
    expect(logged).toEqual({
      requestId: headers[REQUEST_ID_HEADER],
      method: 'GET',
      route: '/api/v1/accounts/:id',
      status: 200,
      durationMs: expect.any(Number) as number,
      userId: 'u1',
      role: Role.STAFF,
    });
    expect(logged.requestId).toMatch(/^[0-9a-f]{12}$/);
    expect(message + JSON.stringify(logged)).not.toMatch(/bi-mat|Nguyen|client-tu-gui/);
  });

  it('bị ngắt giữa chừng → aborted; không khớp route → unmatched', () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    run({ method: 'GET', route: { path: '/{*path}' } }, { statusCode: 200, writableFinished: false });
    expect(log.mock.calls[0]?.[1]).toMatchObject({ aborted: true, route: UNMATCHED_ROUTE });
  });

  it('ghi log lỗi → không ném ra ngoài', () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {
      throw new Error('stdout hỏng');
    });
    expect(() => run({ method: 'GET' }, { statusCode: 200, writableFinished: true })).not.toThrow();
  });
});
