import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Node 22 tự đọc .env, không cần thư viện dotenv.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node --import tsx prisma/seed.ts' },
  // `prisma generate` không cần database nên không bắt buộc có biến này; migrate thì cần.
  datasource: { url: process.env.DIRECT_URL ?? '' },
});
