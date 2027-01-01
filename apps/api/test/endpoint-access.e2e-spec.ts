import { type INestApplication, RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { DiscoveryModule, DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { API_ROUTES } from '@cafe/shared';
import { AppModule } from '../src/app.module.js';
import { AccessKind, ENDPOINT_ACCESS, type EndpointAccess } from '../src/core/auth/decorators.js';
import { TEST_WEB_ORIGIN } from './support/test-app.js';
import { testDatabaseUrl } from './support/test-database.js';

/** Endpoint công khai phải có tên ở đây: thêm `@Public` là thay đổi cần người duyệt nhìn thấy. */
const PUBLIC_ENDPOINTS: string[] = [
  API_ROUTES.HEALTH,
  API_ROUTES.HEALTH_READY,
  API_ROUTES.AUTH_LOGIN,
  API_ROUTES.AUTH_LOGOUT,
  API_ROUTES.AUTH_FORGOT_PASSWORD,
  API_ROUTES.AUTH_SET_PASSWORD_CHECK,
  API_ROUTES.AUTH_SET_PASSWORD,
  // Vercel Cron gọi, kiểm bằng `CRON_SECRET`.
  API_ROUTES.JOB_RETENTION,
];

describe('Ai gọi được endpoint nào (spec 01 BR-15, spec 02 §4)', () => {
  let app: INestApplication;
  let endpoints: { path: string; name: string; access?: EndpointAccess }[];

  beforeAll(async () => {
    process.env['DATABASE_URL'] = testDatabaseUrl();
    process.env['WEB_ORIGIN'] = TEST_WEB_ORIGIN;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule, DiscoveryModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    const reflector = app.get(Reflector);
    const scanner = new MetadataScanner();
    endpoints = app
      .get(DiscoveryService)
      .getControllers()
      .flatMap(({ metatype, instance }) => {
        const controller = metatype as new () => unknown;
        const prototype = Object.getPrototypeOf(instance as object) as Record<string, () => unknown>;
        return scanner.getAllMethodNames(prototype).flatMap((method) => {
          const handler = prototype[method]!;
          const path = reflector.get<string | undefined>(PATH_METADATA, handler);
          if (path === undefined) return [];
          const verb = RequestMethod[reflector.get<RequestMethod>(METHOD_METADATA, handler)];
          const access = reflector.getAllAndOverride<EndpointAccess | undefined>(ENDPOINT_ACCESS, [
            handler,
            controller,
          ]);
          return [{ path, name: `${verb} ${path}`, access }];
        });
      });
  });
  afterAll(() => app.close());

  it('mọi endpoint khai báo @Public, @SignedIn hoặc @RequirePermission', () => {
    expect(endpoints.length).toBeGreaterThan(5);
    expect(endpoints.filter((endpoint) => !endpoint.access).map((endpoint) => endpoint.name)).toEqual([]);
  });

  it('endpoint công khai đúng bằng danh sách đã duyệt', () => {
    const open = endpoints.filter(({ access }) => access?.kind === AccessKind.PUBLIC).map(({ path }) => path);
    expect(open.sort()).toEqual([...PUBLIC_ENDPOINTS].sort());
  });
});
