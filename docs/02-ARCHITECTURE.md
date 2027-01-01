# Kiến trúc

Chép khung từ Inter-Ship và bỏ phần quán cafe không cần (ADR-006, ADR-009). Quy trình làm một API: [03-API-PLAYBOOK.md](03-API-PLAYBOOK.md).

## 1. Kiểu kiến trúc

- **Clean Architecture:** mỗi module chia 4 tầng, phụ thuộc chỉ hướng vào trong. `application` gọi hạ tầng qua port (interface), `infrastructure` cài đặt port bằng adapter.
- **Modular Monolith:** một ứng dụng NestJS, mỗi domain một module, module gọi nhau qua `index.ts`.

```
Trình duyệt ──► apps/web (Next.js, Vercel) ──/api/v1/*──► apps/api (NestJS, Vercel) ──► PostgreSQL (Neon)
```

```
presentation ──► application ──► domain
                     ▲  (port)
infrastructure ──────┘─────────► domain
```

| Tầng | Chứa | Được import | Không được import |
|---|---|---|---|
| `domain` | Entity, state machine, luật, lỗi | `common/`, `packages/shared` | NestJS, ORM, HTTP, tầng khác |
| `application` | Use case ghi (`XxxCommand`), đọc (`XxxQueries`), port, facade | domain, `common/` | ORM, HTTP, infrastructure, presentation |
| `infrastructure` | Adapter Prisma, mapper, dịch vụ ngoài | port, domain, `core/database` | presentation |
| `presentation` | Controller | application, `packages/shared` | infrastructure, domain |

Ngoại lệ có chủ đích: `application` được dùng `@Injectable`, `@Inject`, `Logger` của NestJS.

Không dùng: microservices, event sourcing, base class chung cho repository hoặc service.

## 2. Monorepo

```
apps/api          NestJS
apps/web          Next.js (App Router)
packages/shared   contract web ↔ api: enum, schema zod, mã lỗi, đường dẫn API, quyền, nhãn
docs/             sản phẩm, kiến trúc, spec, quyết định, nhật ký
.claude/          quy tắc và quy trình cho AI agent
scripts/          công cụ kiểm tra
```

`shared` không import `apps/*`, không phụ thuộc NestJS hay React, không chứa logic nghiệp vụ. Ngoại lệ là các hàm thuần mà web và API phải tính giống hệt nhau, nằm ở `src/booking/`: trạng thái lượt giữ chỗ theo giờ, đọc và viết tin xác nhận, gợi ý chỗ. Các hàm này có unit test ngay trong `shared`.

## 3. API (`apps/api`)

### 3.1 Cây thư mục

```
apps/api/
├── prisma/            schema.prisma, migrations/, seed.ts (dữ liệu mẫu), create-owner.ts
├── src/
│   ├── main.ts        khởi động, Swagger (không bật ở production)
│   ├── app.setup.ts   prefix, helmet, chặn yêu cầu từ web khác, cookie; dùng chung với e2e
│   ├── config/        env.ts: kiểm biến môi trường lúc khởi động
│   ├── core/          hạ tầng xuyên suốt, không nghiệp vụ
│   │   ├── auth/      SessionGuard, PermissionGuard, @Public, @SignedIn, @RequirePermission, cookie phiên
│   │   ├── database/  Prisma, transaction (nestjs-cls), lỗi DB, khóa phiên bản bản ghi, dọn dữ liệu quá hạn
│   │   ├── email/     gửi bằng Gmail, hoặc ghi ra tệp ở máy dev
│   │   ├── storage/   lưu tệp: S3, ổ đĩa
│   │   ├── http/      khuôn phản hồi, khuôn lỗi, validate, chống tạo trùng, /health, việc hằng ngày
│   │   ├── i18n/      câu của API theo ngôn ngữ người gọi
│   │   ├── logger/    log JSON, mã request, che dữ liệu nhạy cảm
│   │   └── security/  Argon2id, đồng hồ hệ thống, ghi nhật ký bảo mật
│   ├── common/        TypeScript thuần: lỗi, Actor, port dùng chung, phân trang
│   ├── messages/      câu của API: vi/, en/
│   └── modules/       accounts, audit-log, auth, emails, price-list, security-log
└── test/              e2e trên database riêng
```

Module đã có: `accounts` (tài khoản), `auth` (đăng nhập, phiên, mật khẩu), `emails` (soạn, gửi thư và nhật ký email), `price-list` (combo giờ, đồ bán thêm), `audit-log`, `security-log` (chỉ đọc nhật ký). Thêm module cần ADR, rồi thêm vào `API_MODULES` ở `scripts/check-structure.mjs`.

### 3.2 Một module

```
modules/accounts/
├── accounts.module.ts            nơi duy nhất nối port với adapter
├── index.ts                      phần module khác được dùng
├── domain/                       account.ts
├── application/
│   ├── ports/                    account.repository.port.ts (ghi), account.read.port.ts (đọc)
│   ├── account.queries.ts        chỉ đọc; có ghi thì <x>.use-cases.ts
│   └── accounts.facade.ts        cho module khác gọi
├── infrastructure/persistence/   account.repository.ts, account.read.repository.ts
├── presentation/                 accounts.controller.ts
└── __tests__/
```

Use case gom theo đối tượng, không tạo thư mục `commands/`, `queries/`. Không tạo file rỗng cho đủ tầng.

### 3.3 Ghi và đọc

- **Ghi:** command → RepositoryPort → entity → hành vi entity → lưu.
- **Đọc:** query → ReadPort → trả thẳng dữ liệu cho màn hình, có phân trang.

### 3.4 Phụ thuộc giữa module

```
auth → accounts
```

Không vòng. `pnpm lint:arch` kiểm.

### 3.5 Phiên và phân quyền (ADR-004, ADR-007)

1. Cookie `session` chứa mã ngẫu nhiên, `HttpOnly`. Database chỉ giữ SHA-256 của mã, hạn 7 ngày.
2. `SessionGuard` đọc phiên và tài khoản từ database ở **mỗi request**, nên khóa tài khoản có hiệu lực ngay.
3. `PermissionGuard` kiểm quyền khai báo ở endpoint. Không khai báo gì → 403.
4. Vai trò nào có quyền gì nằm ở một chỗ: `packages/shared/src/constants/role-permissions.ts`.
5. Yêu cầu thay đổi dữ liệu có `Origin` khác địa chỉ web → 403.

### 3.6 Lỗi, transaction, đồng thời

Xem `.claude/rules/backend.md`. Tóm tắt: domain ném `DomainError` có mã và câu, filter đổi sang HTTP; command ghi nhiều bảng chạy trong `TransactionPort.run`; trùng dữ liệu do ràng buộc của database báo.

### 3.7 Chạy trên Vercel

API là một Function: nhiều bản có thể chạy cùng lúc, bị dừng khi không có ai gọi. Vì vậy không có tiến trình nền, không nhớ dữ liệu trong bộ nhớ giữa các request, không ghi tệp vào ổ đĩa.

- Việc chạy sau khi trả lời (gửi email quên mật khẩu): `AfterResponsePort`.
- Việc hằng ngày: Vercel Cron gọi `GET jobs/retention` với `CRON_SECRET`.
- Tệp: `FileStoragePort` (ADR-012).

## 4. Web (`apps/web`)

```
apps/web/
├── e2e/               test giao diện (ADR-013)
├── messages/          câu chữ: vi/, en/, mỗi nhóm một tệp
└── src/
    ├── proxy.ts       không có cookie phiên → /login
    ├── instrumentation-client.ts   nghe nút lùi của trình duyệt, để hỏi khi chưa lưu
    ├── app/[locale]/  chỉ routing: (auth) không cần đăng nhập, (app) cần đăng nhập
    ├── features/      accounts, audit-log, auth, bookings, email-log, floor-plan, price-list, security-log: {api, hooks, components}/ và index.ts
    ├── components/    ui/ (shadcn), common/ (khối dùng chung), layout/ (khung ứng dụng)
    ├── lib/           gọi API, phiên, form, hook, câu chữ, định dạng
    └── config/        env, đường dẫn trang, menu
```

Phụ thuộc: `app → features → components, lib → packages/shared`.

### Phiên ở phía web

1. `proxy.ts`: không có cookie → `/login?next=...`. Chỉ xem có cookie hay không.
2. `SessionGate`: gọi `auth/me`. Phiên hết hạn → trang đăng nhập.
3. `PageGuard`: mục menu cần quyền mà người dùng không có → "Không có quyền truy cập".
4. `http-client`: API trả 401 → trang đăng nhập.
5. Quyền thật luôn do API kiểm.

## 5. Khác gì so với Inter-Ship

Bảng đầy đủ và lý do: [ADR-009](decisions/009-adapt-framework.md).
