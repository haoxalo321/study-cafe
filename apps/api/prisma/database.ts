import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { loadEnvFiles } from '../src/config/env.js';

/** Kết nối cho lệnh chạy tay (seed, tạo chủ quán), dùng chuỗi direct như migration. */
export function connect(): PrismaClient {
  loadEnvFiles();
  const connectionString = process.env['DIRECT_URL'];
  if (!connectionString) throw new Error('Thiếu biến môi trường DIRECT_URL');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
