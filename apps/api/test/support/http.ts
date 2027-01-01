import type { INestApplication } from '@nestjs/common';
import { API_ROUTES, apiUrl } from '@cafe/shared';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { TEST_PASSWORD } from './test-app.js';

export const httpOf = (app: INestApplication) => app.getHttpServer() as App;

export const cookieHeader = (res: request.Response): string =>
  [res.headers['set-cookie'] as unknown]
    .flat()
    .filter((cookie) => typeof cookie === 'string')
    .map((cookie) => cookie.split(';')[0])
    .join('; ');

export const login = (app: INestApplication, email: string, password = TEST_PASSWORD) =>
  request(httpOf(app)).post(apiUrl(API_ROUTES.AUTH_LOGIN)).send({ email, password });

/** Đăng nhập và trả header Cookie. */
export const loginAs = async (app: INestApplication, email: string): Promise<string> =>
  cookieHeader(await login(app, email).expect(200));
