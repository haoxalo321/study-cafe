import { PrismaPg } from '@prisma/adapter-pg';
import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';
import { PrismaClient } from './generated/prisma/client.js';

export const DATABASE = Symbol('DATABASE');

export function createDatabase(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('Thiếu biến môi trường DATABASE_URL');
  // Neon có thể đang ngủ: chờ tối đa 15 giây cho lần nối đầu.
  const pool = new pg.Pool({ connectionString, max: 5, connectionTimeoutMillis: 15_000 });
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}
