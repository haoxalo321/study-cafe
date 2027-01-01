# Làm một API từ đầu đến cuối

Ví dụ trong tài liệu này là **Khóa tài khoản** (`POST /api/v1/accounts/:id/lock`, spec 01 BR-11 đến BR-14). Phần này **chưa có trong code**, ví dụ chỉ để minh họa cách đặt file.

## 0. Đặt file ở đâu

| Cần | Đặt ở |
|---|---|
| Schema, enum, mã lỗi, đường dẫn, quyền | `packages/shared/src/{schemas,enums,errors,constants}/` |
| Nhãn enum | `packages/shared/src/messages/vi/label.json` |
| Entity và hành vi | `modules/<m>/domain/<x>.ts` |
| State machine, luật ngoài entity | `modules/<m>/domain/<x>.machine.ts`, `<x>.rules.ts` |
| Lỗi | `modules/<m>/domain/<x>.errors.ts`, câu ở `src/messages/vi/<m>.json` |
| Port | `modules/<m>/application/ports/` |
| Use case | `modules/<m>/application/<x>.use-cases.ts`, chỉ đọc thì `<x>.queries.ts` |
| Cho module khác gọi | `modules/<m>/application/<m>.facade.ts`, xuất ở `index.ts` |
| Adapter Prisma | `modules/<m>/infrastructure/persistence/` |
| Route HTTP | `modules/<m>/presentation/<m>.controller.ts` |
| Nối port với adapter | `modules/<m>/<m>.module.ts` |
| Port dùng chung | `common/ports/`, adapter ở `core/` |
| Test | `modules/<m>/__tests__/`, e2e ở `apps/api/test/` |

## 1. Thứ tự

```
Spec APPROVED → contract → domain → port → use case → adapter → controller → module → e2e → tài liệu
```

## 2. Contract

`packages/shared/src/constants/api-routes.ts`

```ts
ACCOUNT_LOCK: 'accounts/:id/lock',
```

Thêm mã lỗi vào `error-codes.ts`. Quyền `ACCOUNT_LOCK` đã có ở `permission.enum.ts`.

## 3. Domain

Luật nằm ở đây, không biết NestJS hay database.

```ts
lock(actorId: string): void {
  if (actorId === this.props.id) throw new CannotLockSelfError(); // BR-12
  this.props.status = AccountStatus.LOCKED;
}
```

```ts
export class CannotLockSelfError extends ConflictError {
  constructor() {
    super(ErrorCode.ACCOUNT_CANNOT_LOCK_SELF, msg('accounts.error.cannotLockSelf'));
  }
}
```

Viết unit test ngay.

## 4. Port

```ts
export interface AccountRepositoryPort {
  findById(id: string): Promise<Account | null>;
  /** Khóa các dòng chủ quán tới hết transaction (BR-13). */
  lockActiveOwners(): Promise<string[]>;
  save(account: Account): Promise<void>;
}
```

## 5. Use case

Chỉ điều phối: lấy dữ liệu → entity quyết định → lưu.

```ts
@Injectable()
export class LockAccountCommand {
  constructor(
    @Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepositoryPort,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
  ) {}

  execute(id: string, actor: Actor): Promise<void> {
    return this.tx.run(async () => {
      const owners = await this.accounts.lockActiveOwners();
      const account = await this.accounts.findById(id);
      if (!account) throw new AccountNotFoundError();
      if (owners.length === 1 && owners[0] === id) throw new LastOwnerError(); // BR-13
      account.lock(actor.id);
      await this.accounts.save(account);
    });
  }
}
```

Khóa dòng **trước** khi đọc và quyết định: hai chủ quán khóa nhau cùng lúc thì người sau thấy kết quả của người trước.

## 6. Adapter

Theo `account.repository.ts` có sẵn: inject `TransactionHost`, truy vấn qua `txHost.tx`, đổi row thành entity bằng mapper, dịch lỗi trùng bằng `core/database/prisma-errors.ts`.

## 7. Controller

```ts
@Post(API_ROUTES.ACCOUNT_LOCK)
@RequirePermission(Permission.ACCOUNT_LOCK)
@HttpCode(HttpStatus.NO_CONTENT)
lock(@Param(ROUTE_PARAM.ID, { schema: idSchema }) id: string, @CurrentActor() actor: Actor): Promise<void> {
  return this.lockAccount.execute(id, actor);
}
```

## 8. Test

| Tầng | Kiểm gì |
|---|---|
| Domain | Mọi trường hợp của luật |
| Use case, port giả | Không có tài khoản → 404, chủ quán cuối cùng → 409 |
| E2E | Thành công, nhân viên gọi → 403, hai yêu cầu cùng lúc |

Xong thì chạy skill `done-checklist`.
