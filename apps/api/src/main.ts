import 'reflect-metadata';
import { type INestApplication, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_PREFIX, APP_NAME, SESSION_COOKIE } from '@cafe/shared';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { ENV, type Env, isProduction, loadEnvFiles } from './config/env.js';
import { AppLogger } from './core/logger/app-logger.js';

const SWAGGER_PATH = `${API_PREFIX}/docs`;

function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle(`${APP_NAME} API`)
    .setVersion('v1')
    .addCookieAuth(SESSION_COOKIE)
    .build();
  SwaggerModule.setup(SWAGGER_PATH, app, () => SwaggerModule.createDocument(app, config));
}

async function bootstrap(): Promise<void> {
  loadEnvFiles();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new AppLogger({ json: isProduction() }),
  });
  const env = app.get<Env>(ENV);

  configureApp(app, env);
  if (env.NODE_ENV !== 'production') setupSwagger(app);

  await app.listen(env.PORT);
  new Logger('Bootstrap').log(`API chạy tại http://localhost:${env.PORT}/${API_PREFIX}`);
}

// Không `await`, theo mẫu của Vercel. Bản có `await` từng treo mọi request (docs/features/02-foundation.md, mục 2).
void bootstrap();
