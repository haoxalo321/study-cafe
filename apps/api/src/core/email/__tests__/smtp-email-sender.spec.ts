import { type AddressInfo, createServer, type Server, type Socket } from 'node:net';
import { SmtpEmailSender } from '../smtp-email-sender.js';

const email = {
  to: { email: 'an@test.local', name: 'Nguyễn An' },
  subject: 'Chào',
  html: '<p>A</p>',
  text: 'A',
};

describe('SmtpEmailSender', () => {
  let server: Server;
  const sockets = new Set<Socket>();
  const senderTo = async (onConnect: (socket: Socket) => void) => {
    server = createServer((socket) => {
      sockets.add(socket.on('error', () => undefined));
      onConnect(socket);
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    return new SmtpEmailSender({
      host: '127.0.0.1',
      port,
      user: 'quan@test.local',
      password: 'bi-mat',
      fromName: 'Study Cafe',
      timeoutMs: 200,
    });
  };
  afterEach(async () => {
    sockets.forEach((socket) => socket.destroy());
    await new Promise((done) => server.close(done));
  });

  it('máy chủ không trả lời → báo lỗi sau thời gian chờ, không treo', async () => {
    const sender = await senderTo(() => undefined);
    await expect(sender.send(email)).rejects.toThrow(/timeout|greeting/i);
  });

  it('máy chủ không có TLS → dừng lại, không gửi mật khẩu', async () => {
    const received: string[] = [];
    const sender = await senderTo((socket) => {
      socket.write('220 test\r\n');
      socket.on('data', (data) => {
        received.push(data.toString());
        socket.write(data.toString().startsWith('EHLO') ? '250 AUTH PLAIN LOGIN\r\n' : '502 no\r\n');
      });
    });
    await expect(sender.send(email)).rejects.toThrow();
    expect(received.join('')).not.toMatch(/AUTH/);
  });
});
