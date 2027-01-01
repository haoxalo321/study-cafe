import type { INestApplication } from '@nestjs/common';
import { API_ROUTES, ErrorCode, REQUEST_ID_HEADER } from '@cafe/shared';
import request from 'supertest';
import { httpOf } from './support/http.js';
import { createTestApp } from './support/test-app.js';

describe('Health (e2e)', () => {
  let app: INestApplication;
  beforeAll(async () => {
    ({ app } = await createTestApp());
  });
  afterAll(() => app.close());

  it('/health không chạm database, /health/ready có', async () => {
    const live = await request(httpOf(app)).get(`/${API_ROUTES.HEALTH}`).expect(200);
    expect(live.body).toEqual({ data: { status: 'ok', commit: null } });
    const ready = await request(httpOf(app)).get(`/${API_ROUTES.HEALTH_READY}`).expect(200);
    expect(ready.body).toEqual({ data: { status: 'ok', db: 'up' } });
  });

  it('đường dẫn lạ → 404 theo khuôn lỗi chung, có mã request', async () => {
    const res = await request(httpOf(app)).get('/api/v1/khong-co').expect(404);
    expect(res.body).toMatchObject({ error: { code: ErrorCode.NOT_FOUND } });
    expect(res.headers[REQUEST_ID_HEADER]).toMatch(/^[0-9a-f]{12}$/);
  });
});
