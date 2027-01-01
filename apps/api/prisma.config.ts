import { defineConfig } from 'prisma/config';

// `prisma generate` không cần database nên không bắt buộc có biến này; migrate thì cần.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: { url: process.env.DIRECT_URL ?? '' },
});
