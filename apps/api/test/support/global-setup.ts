import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { databaseName, E2E_WORKERS_ENV, templateDatabaseUrl, workerDatabaseUrl } from './test-database.js';

const quote = (name: string) => `"${name.replace(/"/g, '')}"`;

/** `TEMPLATE` không chép cài đặt `ALTER ROLE … IN DATABASE` (giới hạn thời gian) → đặt lại cho DB mới. */
async function copyRoleSettings(client: pg.Client, template: string, target: string): Promise<void> {
  const { rows } = await client.query<{ role: string; setting: string }>(
    `SELECT r.rolname AS role, unnest(s.setconfig) AS setting FROM pg_db_role_setting s
     JOIN pg_database d ON d.oid = s.setdatabase JOIN pg_roles r ON r.oid = s.setrole
     WHERE d.datname = $1 AND r.rolname = current_user`,
    [template],
  );
  for (const { role, setting } of rows) {
    const at = setting.indexOf('=');
    const [name, value] = [setting.slice(0, at), setting.slice(at + 1)];
    await client.query(
      `ALTER ROLE ${client.escapeIdentifier(role)} IN DATABASE ${target} SET ${client.escapeIdentifier(name)} = ${client.escapeLiteral(value)}`,
    );
  }
}

/**
 * Trước khi chạy e2e: tạo + migrate DB mẫu `<tên>_test` 1 lần, rồi tạo lại DB riêng `<tên>_test_<n>`
 * cho từng worker bằng `CREATE DATABASE … TEMPLATE` (chép, không chạy lại migration). Tạo lần lượt vì Postgres không cho
 * chép từ DB mẫu khi đang có kết nối khác vào nó.
 */
export default async function globalSetup(): Promise<void> {
  const template = templateDatabaseUrl();
  const admin = new URL(template);
  admin.pathname = '/postgres';
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      databaseName(template),
    ]);
    if (!rowCount) await client.query(`CREATE DATABASE ${quote(databaseName(template))}`);

    execFileSync('./node_modules/.bin/prisma', ['migrate', 'deploy'], {
      env: { ...process.env, DIRECT_URL: template },
      stdio: 'pipe',
    });

    const workers = Number(process.env[E2E_WORKERS_ENV]) || 1;
    for (let worker = 1; worker <= workers; worker++) {
      const name = quote(databaseName(workerDatabaseUrl(worker)));
      // Lần chạy trước có thể còn kết nối treo (test bị ngắt giữa chừng) → FORCE.
      await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await client.query(`CREATE DATABASE ${name} TEMPLATE ${quote(databaseName(template))}`);
      await copyRoleSettings(client, databaseName(template), name);
    }
  } finally {
    await client.end();
  }
}
