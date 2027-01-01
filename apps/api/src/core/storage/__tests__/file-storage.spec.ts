import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { FILE_TYPE, IMAGE_TYPES } from '@cafe/shared';
import { StoredFileNotFoundError } from '../../../common/errors/file.errors.js';
import { acceptedFileType } from '../../../common/files/file-signature.js';
import type { FileStoragePort } from '../../../common/ports/file-storage.port.js';
import { LocalFileStorage } from '../local-file-storages.js';
import { S3FileStorage } from '../s3-file-storage.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const FOLDER = 'menu';

/** Kho S3 giả trên máy này: giữ tệp trong bộ nhớ, trả lời đúng dạng của S3. */
function fakeS3() {
  const files = new Map<string, { body: Buffer; type?: string; signed: boolean }>();
  const server = createServer((req, res) => {
    const path = (req.url ?? '').split('?')[0] ?? '';
    if (req.method === 'PUT') {
      void buffer(req).then((body) => {
        const signed = req.headers.authorization?.startsWith('AWS4-HMAC-SHA256') ?? false;
        files.set(path, { body, type: req.headers['content-type'], signed });
        res.end();
      });
      return;
    }
    if (req.method === 'DELETE') {
      files.delete(path);
      res.writeHead(204).end();
      return;
    }
    const file = files.get(path);
    if (file) res.end(file.body);
    else
      res
        .writeHead(404, { 'content-type': 'application/xml' })
        .end('<?xml version="1.0"?><Error><Code>NoSuchKey</Code><Message>x</Message></Error>');
  });
  return { files, server };
}

describe('Lưu tệp', () => {
  let dir: string;
  let server: Server;
  let files: ReturnType<typeof fakeS3>['files'];
  const storages: Record<string, FileStoragePort> = {};

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'cafe-storage-'));
    storages['local'] = new LocalFileStorage(dir);
    ({ files, server } = fakeS3());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    storages['s3'] = new S3FileStorage({
      endpoint: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      region: 'auto',
      bucket: 'kho',
      accessKeyId: 'test',
      secretAccessKey: 'test',
    });
  });
  afterAll(async () => {
    server.close();
    await rm(dir, { recursive: true, force: true });
  });

  it.each(['local', 's3'])('%s: lưu, đọc lại, xóa; tệp không còn → lỗi 404', async (name) => {
    const storage = storages[name]!;
    const key = await storage.put(FOLDER, FILE_TYPE.PNG.extension, PNG);
    expect(key).toMatch(/^menu\/[0-9a-f-]{36}\.png$/);
    expect(await buffer(await storage.read(key))).toEqual(PNG);
    await storage.delete(key);
    await expect(storage.read(key)).rejects.toThrow(StoredFileNotFoundError);
    await expect(storage.read('../../etc/passwd')).rejects.toThrow('Khóa tệp');
  });

  it('s3: gửi kèm kiểu tệp và chữ ký', async () => {
    const key = await storages['s3']!.put(FOLDER, FILE_TYPE.PNG.extension, PNG);
    expect(files.get(`/kho/${key}`)).toMatchObject({ type: FILE_TYPE.PNG.mime, signed: true });
  });

  it('nhận loại tệp theo nội dung, từ chối tệp giả đuôi và tệp quá lớn', () => {
    expect(acceptedFileType(PNG, IMAGE_TYPES, 100)).toBe(FILE_TYPE.PNG);
    expect(acceptedFileType(Buffer.from('<svg onload=alert(1)>'), IMAGE_TYPES, 100)).toBeNull();
    expect(acceptedFileType(PNG, IMAGE_TYPES, 5)).toBeNull();
  });
});
