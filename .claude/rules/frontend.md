---
paths:
  - 'apps/web/**'
---

# Frontend rules (Next.js, `apps/web`)

> Cây thư mục và luồng phiên đăng nhập: `docs/02-ARCHITECTURE.md` §4. Màu, chữ, hình khối: `docs/design/theme.md`.

## Next.js 16 (khác kiến thức cũ, đọc `node_modules/next/dist/docs/` khi không chắc)

- Middleware đổi tên thành **Proxy**: `src/proxy.ts`. Proxy chỉ xem có cookie phiên hay không, không kiểm quyền.
- `cacheComponents` bật: đọc `cookies()`, `headers()`, `searchParams` hoặc gọi `serverFetch`, `getCurrentUser` **phải nằm trong `<Suspense>`**; không `await` phiên ở cấp cao nhất của layout.
- `cacheComponents` giữ trang vừa rời ở dạng **ẩn**, còn nguyên state và chữ đã nhập. Form gửi xong là sang trang khác → gọi `useResetAfterLeave(form)`. Đăng xuất phải tải trang mới (`useLogout`). Vừa đăng nhập → `enterApp()` (`lib/auth/enter-app.ts`), không dùng `router`.
- Phần tĩnh của page được dựng sẵn độc lập với `SessionGate` → **không đặt dữ liệu nhạy cảm dạng tĩnh trong page**; dữ liệu luôn lấy qua API.
- Dùng type toàn cục `PageProps<'/[locale]/route'>`, `LayoutProps<'/[locale]/route'>`.

## Cấu trúc và phụ thuộc

- `app/` chỉ routing: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, mỏng, ghép component từ `features/`.
- Một khu vực cho mọi vai trò: `app/[locale]/(app)`. Ai thấy mục nào do quyền quyết định. Trang không cần đăng nhập: `app/[locale]/(auth)`. Đoạn `[locale]` do `proxy.ts` thêm bên trong, địa chỉ và `ROUTES` không có nó.
- Logic theo domain ở `features/<domain>/{api,components,hooks}` và `index.ts` công khai.
- Chiều phụ thuộc: `app → features → components, lib → packages/shared`. Không chiều ngược.
- Feature A không import nội bộ feature B, chỉ qua `features/b/index.ts`. Hai feature cần nhau → bên hiển thị nhận khối qua prop, ghép ở `app/` bằng file `<x>-with-<y>.tsx`.
- Ngoại lệ: `components/layout/` (khung ứng dụng) được import feature qua `index.ts`.
- Máy kiểm: `pnpm lint:arch` (`apps/web/.dependency-cruiser.cjs`), `scripts/check-structure.mjs`.
- Tắt lint phải ghi lý do cùng dòng: `// eslint-disable-next-line <luật> -- <lý do>`.
- `components/ui/` không gọi API, không business logic.
- Trước khi tạo component: tìm trong `components/` và `features/*`.

## Khối dùng chung (dùng lại, không viết mới)

Chép từ Inter-Ship. Thấy thiếu khối nào thì xem Inter-Ship có chưa rồi mới viết.

| Cần | Dùng |
|---|---|
| Tiêu đề trang + badge + nút + đường dẫn & nút Quay lại | `components/common/page-header.tsx` (tự hiện `Breadcrumbs`; trang chi tiết truyền `back` = trang cha, đặt nhãn cụ thể — không trùng nhãn mục menu) |
| Thẻ trạng thái ở đầu bảng, kèm số lượng | `components/common/status-tabs.tsx` (`StatusTabs`, `statusTabs`) → `ListCard tabs`; số từ `useListCounts` (1 lượt gọi `/counts`). Chỉ một loại bộ lọc trong hàng thẻ; đã có thẻ thì không thêm ô chọn trạng thái. Thẻ thiếu chỗ tự vào menu "Trạng thái khác", không cuộn ngang |
| Thanh lọc của danh sách (tìm kiếm, bộ lọc, "Bộ lọc khác", "Xóa bộ lọc", "Sắp xếp" trên điện thoại) | `components/common/list-toolbar.tsx` (`ListToolbar`) → `ListCard toolbar`; bộ lọc tạo bằng `selectFilter` (nhiều lựa chọn) / `toggleFilter` (một lựa chọn) / `textFilter` (nhập chữ) / `linkFilter` (chỉ đến từ liên kết) ở `list-filters.tsx`; bộ lọc đứng riêng ngoài danh sách dùng `FilterSelect`. Nhãn là tên bộ lọc, không ghi "Tất cả…"; tối đa 4 bộ lọc hiện sẵn, còn lại `extra: true`. Mẫu: `features/accounts/components/account-list.tsx`. Bộ lọc không đủ chỗ tự vào "Bộ lọc khác" (`useFittingItems`) |
| Thao tác với nhiều dòng đã chọn | `components/common/bulk-bar.tsx` (`BulkBar`, `BulkButton`, `SelectAllHead`, `SelectBox`) → `ListCard bulk`; trạng thái chọn: `lib/hooks/use-row-selection.ts` (`useRowSelection`). Nút luôn hiện, mờ khi chưa chọn; **không** đặt nút cần chọn dòng ở `PageHeader actions` |
| Một con số lấy từ API (đang tải / lỗi) | `components/common/count-value.tsx` (`CountValue`: `undefined` = khung xám, `null` = "—") + `countOf` ở `use-counts.ts`; `StatCard`, `MetricStrip`, `StatusTabs` dùng sẵn |
| Khung danh sách (thanh công cụ + bảng + phân trang) | `components/common/list-card.tsx` (`ListCard`; `refreshing={isPlaceholderData}` = mờ bảng khi chờ dữ liệu mới) |
| Dòng bảng mở trang chi tiết | `components/common/link-row.tsx` (`LinkRow`, `LinkRowHead`, cộng `LINK_ROW_EXTRA_COLUMNS` vào `colSpan`); ô đầu vẫn là `<Link>` |
| Bảng → thẻ trên điện thoại (< 768px) | `CARD_TABLE_CLASS` (`<Table>`) + `max-md:hidden` (`<TableHeader>`) + `CARD_ROW_CLASS` (`LinkRow`) từ `components/common/link-row.tsx`; ô trạng thái `max-md:col-start-2 max-md:row-start-1`, ô phụ `max-md:col-span-2` + nhãn `md:hidden` — mọi danh sách chính đã dùng |
| Dòng đang tải (khung xám) / lỗi / rỗng trong bảng | `components/common/table-state.tsx` — rỗng luôn kèm `emptyHint` (làm gì tiếp), `filtered={isFiltered(search, filters)}` ở danh sách có bộ lọc; không tự viết chữ "Đang tải…" |
| Phân trang | `components/common/pagination-bar.tsx` (đặt ở `footer` của ListCard; trang danh sách truyền `onPageSizeChange={setPageSize}` từ `useListParams`) + `apiRequestPage` (`{ items, meta }`) |
| Trang chi tiết | `components/common/detail.tsx` (`DetailLayout` main/aside — thẻ thông tin ở `aside`, bảng ở `main`; `SectionCard` — rỗng thì bỏ `children`, đặt `status` = nhãn trạng thái → thẻ 1 hàng; `DetailState` cho loading/404/lỗi) + `related-links.tsx` |
| Badge trạng thái | `components/common/status-badge.tsx` (`StatusBadge` + `Tone`); mỗi enum map sang Tone bằng hằng `<X>_TONE` trong badge của feature |
| Ô người (avatar + tên + dòng phụ) / thẻ số liệu | `components/common/person-cell.tsx`, `stat-card.tsx` |
| Ngày, giờ, chữ viết tắt | `lib/format.ts` (`formatDate`, `initialsOf`, `EMPTY_VALUE`), trong component dùng `useFormat()`. Mốc thời gian: `formatDate(dateOnlyOf(x))`, vì `formatDate` chỉ cắt chuỗi ngày |
| Thời gian tương đối ("5 phút trước", rê chuột xem giờ đầy đủ) cho tin nhắn / nhận xét / lịch sử | `components/common/relative-time.tsx` (`RelativeTime`) — an toàn hydration; chuỗi thuần: `formatRelativeTime` |
| Ô tìm kiếm (debounce) | `components/common/search-input.tsx` |
| Giá trị chờ ngừng gõ rồi mới gọi API (không phải ô tìm kiếm) | `useDebounced`, `DEBOUNCE_MS` (`lib/hooks/use-debounced.ts`) |
| Ô nhập có gợi ý, vẫn cho nhập giá trị khác | `components/common/suggest-input.tsx` (`SuggestInput`): gõ thẳng vào ô. Không dùng `OptionSelect` cho việc này, vì người dùng tưởng chỉ được chọn |
| Hộp xác nhận thao tác khó hoàn tác | `components/common/confirm-action.tsx` |
| Hộp thoại chứa form (hỏi "Bỏ thay đổi chưa lưu?" khi đóng lúc đang nhập) | `components/common/guarded-dialog.tsx` (`GuardedDialog dirty={form.formState.isDirty …}`) — mọi hộp form mới dùng thay `Dialog`. `DialogFooter` có sẵn nút Hủy và đứng yên khi cuộn: chỉ đặt nút chính vào; hộp chỉ báo kết quả thì `showCancelButton={false}` |
| Tiêu đề cột sắp xếp được (`?sort=` trên URL, `aria-sort`) | `components/common/sortable-head.tsx` (`<SortableHead field={XSortField.Y} {...sorting}>` với `sorting` từ `useListParams`); `by` = sắp xếp theo gì khi khác tiêu đề cột ("Thời gian" → "ngày kết thúc"); field phải có trong `XSortField` của `packages/shared` |
| Bản ghi trước/sau trên trang chi tiết (J/K) | Tự có: `LinkRow` ghi thứ tự dòng, `Breadcrumbs` hiện `RecordPager` — bảng mới chỉ cần dùng `LinkRow` |
| "Xem gần đây" / lưu tiện ích giao diện vào trình duyệt | `lib/recent-records.ts` (tự ghi từ `Breadcrumbs`), `lib/browser-storage.ts` (`useStoredString`, `writeStored`) — không lưu token/dữ liệu nhạy cảm |
| Phím tắt một chữ / bảng phím tắt | `lib/keyboard.ts` (`isPlainShortcut`, `isTypingTarget`); thêm phím mới thì khai báo trong `components/layout/keyboard-shortcuts.tsx` |
| Trang chi tiết dài: mục lục dính (cuộn tới `#id`, tô mục đang xem) — không dùng tab để rút ngắn trang | `components/common/section-nav.tsx` (`SectionNav`) + `SectionCard id` (có `scroll-mt`); khối của feature khác bọc `div#id` |
| Ô bảng ở dạng thẻ: trạng thái góc phải / ô phụ hết ngang / nhãn + giá trị 1 hàng / nhãn "Cột:" chỉ hiện ở thẻ / hàng bảng số | `CARD_CELL_CORNER`, `CARD_CELL_WIDE`, `CARD_CELL_INLINE`, `CardCellLabel`, `CARD_NUMBER_ROW_CLASS` (`components/common/link-row.tsx`) |
| Thao tác trên dòng danh sách: tối đa 1 nút chữ + menu ⋯, việc khó hoàn tác tự xuống cuối. Đầu trang chi tiết: nút chính + Sửa + `<RowActionsMenu header>` | `RowActionsCell` + `RowActionsHead` bọc `RowActions` / `RowActionsMenu` (`components/common/row-actions.tsx`), hộp thoại mở từ menu bằng `useMenuDialog` (`lib/hooks/use-menu-dialog.ts`), dòng thẻ `CARD_ACTION_ROW_CLASS`, `LinkRow chevron={false}` |
| Bảng nhỏ chỉ có Sửa / Xóa: nút biểu tượng | `RowIconButton` (`components/common/row-actions.tsx`) |
| Mở hộp xác nhận từ menu (không có nút riêng) | `ConfirmAction` bỏ `trigger`, truyền `open` / `onOpenChange` — hộp đặt ngoài `DropdownMenu` |
| Bảng → thẻ < 768px cho bảng **không** mở chi tiết (giữ ô cuối, vd cột thao tác) | `CARD_PLAIN_ROW_CLASS` (`components/common/link-row.tsx`) |
| Cột phụ trang chi tiết lên trước cột chính trên màn hẹp | `DetailLayout asideFirstOnMobile` |
| Khung lưu ý vàng (mẫu đề xuất, cảnh báo nhẹ) | `components/common/notice.tsx` (`Notice`) |
| Ô chứa icon (thẻ số liệu, việc, trạng thái rỗng, logo…) | `components/common/icon-tile.tsx` (`IconTile tone={Tone.X}` hoặc `accent={TileAccent.X}`, kích thước/bo qua `className`) — không tự viết `<span className="grid size-9 place-items-center …">` |
| Chấm màu theo sắc thái | `ToneDot` (`components/common/status-badge.tsx`) — không ghép `TONE_DOT` thủ công |
| Thanh bước / mốc ("BƯỚC n", đường nối tô màu tới bước hiện tại) | `StepTrack` (`components/common/step-track.tsx`, `unit="Mốc"` cho mốc thời gian) |
| Ô ngày (số ngày lớn + "TH12") trong danh sách có ngày | `DateBadge` (`components/common/date-badge.tsx`) |
| Nhãn nhỏ trên tiêu đề trang (vai trò ở trang chủ) | `PageHeader eyebrow` — **chỉ trang chủ**, không đặt ở trang con |
| Link "Xem tất cả / Xem thống kê…" đầu/cuối khối | `MoreLink` (`components/common/more-link.tsx`) — **không** dùng `Button variant="ghost"` có chữ (máy kiểm `ghost-text-button`); ghost chỉ cho nút icon |
| Vài chỉ số nhỏ trong 1 khối (thay thẻ số to / câu nối "·") | `MetricStrip` (`components/common/metric-strip.tsx`), ô có `href` tự thành link. Nhãn đủ nghĩa thì bỏ dòng phụ `sub`; ô có `href` lấy nhãn trùng tên bộ lọc |
| Trường phụ hay rỗng (ghi chú, số điện thoại phụ…) | `InfoRow optional` — rỗng thì ẩn ô; trường nghiệp vụ mà "chưa có" là thông tin thì giữ "—" |
| Field form (RHF) | `components/common/form-field.tsx` (`TextField`, `SelectField` — ô chọn có `allLabel` gửi `''`, `FormFieldShell` — nhận cả tên lồng `a.b`) |
| Trang/bộ lọc danh sách | `lib/hooks/use-list-params.ts` — đồng bộ query string (`?page=&search=&<key filter>=`): quay lại/tải lại/gửi link giữ bộ lọc; link tới danh sách đã lọc dựng đúng định dạng này. Không giữ trang/bộ lọc trong `useState` |
| Hộp thoại / ngăn kéo | `components/ui/dialog.tsx` (tự gần full màn hình + cuộn ở < 640px — không thêm `max-h`/`overflow` riêng), `components/ui/sheet.tsx` (ngăn kéo trái, dựng từ radix Dialog) |
| Khung ứng dụng (sidebar ≥ 1024px, ngăn kéo ☰ khi hẹp) | `components/layout/app-shell.tsx`, `mobile-nav.tsx` |
| Mutation + toast + invalidate (tự gộp bấm đúp: lời gọi cùng tham số khi lời gọi trước chưa xong) | `lib/hooks/use-toast-mutation.ts`; lỗi theo field: `lib/api/use-form-error.ts` |
| Link ra ngoài mở tab mới (chỉ http/https) | `components/common/external-link.tsx` (`ExternalLink`) |
| Ô ngày + giờ nhập theo giờ VN → ISO gửi API / giờ `HH:mm` của 1 thời điểm | `businessInstant(date, time)`, `timeOfDay` (`lib/format.ts`) |
| Chọn nhiều từ danh sách ngắn bằng chip bật/tắt | `components/common/toggle-chip-group.tsx` (`ToggleChipGroup`) |
| "Hôm nay" giờ VN dạng `YYYY-MM-DD` (mặc định ô ngày) | `todayDateOnly` (`lib/format.ts`) |
| Khối thông tin nhãn – giá trị | `components/common/info-list.tsx` (`InfoList columns={2}` ở trang chi tiết, `InfoRow`) |
| Thông báo lỗi từ API (không theo field) | `errorMessage(error)` (`lib/api/api-error.ts`) |
| Lịch sử chuyển trạng thái (chấm màu theo Tone, ai/lúc nào/ghi chú, `link` xem chi tiết mốc) | `components/common/status-timeline.tsx` (`StatusTimeline`) |
| Nút hành động theo trạng thái | Dựa vào `allowedActions` API trả về và `usePermission(Permission.X)`, không tự so vai trò hay trạng thái ở web |
| Thanh tab của trang (kiểu gạch chân — mọi trang chi tiết một kiểu) / link mục lục trông như tab | `PageTabsList` + `TabsTrigger className="px-3"`, `PAGE_TAB_ITEM_CLASS` (`components/common/page-tabs.tsx`) — không dùng `TabsList` mặc định (nền xám) cho tab trang |
| Tab giữ nội dung đã nhập khi đổi tab | `components/ui/tabs.tsx` tự làm: tab đã mở một lần thì giữ mount (ẩn bằng `data-[state=inactive]:hidden`) — không cần `forceMount` riêng |
| Vùng cuộn ngang (thanh cuộn ẩn / macOS): dấu hiệu còn nội dung khuất bên trái / phải | `useScrollEdges` (`lib/hooks/use-scroll-edges.ts`, `setScroller` gắn vào `ref` vùng cuộn) + `EdgeFades` (`components/common/edge-fades.tsx`) trong khung `relative`; truyền `scroller` để có nút mũi tên cho người dùng chuột — `PageTabsList`, `SectionNav`, bảng cuộn ngang dùng chung |
| Dữ liệu mà cả khung ứng dụng (menu, đầu trang) và thân trang cùng đọc | Bọc `useQuery` bằng `useHydrationSafeQuery` (`lib/hooks/use-hydration-safe-query.ts`). Không bọc thì câu trả lời về trước khi React gắn thân trang làm HTML lệch với máy chủ (React #418) |
| Dòng `BarList` có tỷ lệ riêng (vd tỷ lệ chuyển của phễu) + dòng phụ xuống dòng | `BarItem.share` (chuỗi rỗng = không hiện %), `BarItem.hint` |
| **Trình bày:** `PageHeader description` **không** chứa câu mô tả chức năng trang ("Theo dõi…", "Việc cần làm và…") — chỉ dữ liệu (số lượng, tên); số theo trạng thái của danh sách nằm ở `StatusTabs`; không lặp thông tin đã ở đầu trang trong thẻ bên dưới; mô tả khối (`description`) chỉ là dữ kiện ngắn (thời điểm, số lượng), không giải thích luật dài — câu giải thích → icon "?" (`SectionCard help`, `AuthShell help`, hoặc `components/common/help-tip.tsx`). Hậu quả của thao tác khó hoàn tác, lỗi, điều kiện bắt buộc thì **luôn hiện**, không giấu trong "?". |
| **Chữ giải thích trong form, hộp thoại**: (1) sửa ô nhập để khỏi phải giải thích, vd tự đổi chữ gõ sang dạng hợp lệ, hiện sẵn kết quả; (2) điều phải biết để nhập đúng, hoặc không hoàn tác được → một câu ngắn dưới ô (`FieldDescription`); (3) thông tin thêm (việc gì xảy ra sau đó, dữ liệu dùng vào đâu) → icon "?" cạnh nhãn (`help` của `TextField`, `SelectField`, `FormFieldShell`) hoặc cạnh tiêu đề hộp (`components/common/dialog-heading.tsx`); (4) câu chỉ lặp lại nhãn → bỏ. `DialogDescription` chỉ dùng cho dữ liệu (tên món, tên tài khoản), hậu quả và quyền riêng tư. |
| Cảnh báo khi rời trang lúc chưa lưu (nhấn liên kết, lùi, đóng thẻ) | `useBeforeUnload(dirty)` (`lib/hooks/use-before-unload.ts`) |
| Hỏi trước khi bỏ nội dung đang nhập | `await askDiscard()` (`lib/ask-discard.ts`). Không dùng `window.confirm`, `alert` (ESLint `no-alert` chặn) |
| Màn hình con chiếm cả trang (thêm, sửa) | `useSubPage()` (`lib/hooks/use-sub-page.ts`) để nằm trên địa chỉ trang, kèm `PageHeader back` cho đường dẫn và nút Quay lại. Không mở bằng `useState` |
| Người đang đăng nhập / có quyền không | `useCurrentUser`, `usePermission(Permission.X)` (`lib/auth/current-user-context.tsx`) |
| Trang chỉ một số người mở được | `permission` trên mục menu (`config/navigation.ts`) → `PageGuard` trong `AppShell` tự chặn trang của mục đó, không gọi API |
| Ô chọn từ danh sách (mọi drop list) | `components/common/option-select.tsx` (`OptionSelect`): từ 8 lựa chọn tự có ô tìm không dấu. Không dùng thẳng `components/ui/select.tsx` |
| Chọn nhiều từ danh sách dài | `components/common/multi-select.tsx` (`MultiSelect`) |
| Thanh ngang tỷ lệ, cột theo thời gian (không thêm thư viện biểu đồ) | `components/common/bar-list.tsx` (`BarList`), `components/common/column-chart.tsx` |
| Trang 404, lỗi toàn trang | `components/common/status-page.tsx` (`StatusPage`) |
| Trang không cần đăng nhập | `components/layout/auth-shell.tsx` (`AuthShell`), nhóm route `app/[locale]/(auth)` |
| Danh sách ngắn API trả đủ một lần | `usePagedRows` (`lib/hooks/use-paged-rows.ts`) |
| Màu, font | Token (`bg-primary`, `bg-canvas`, `font-display`…) khai ở `app/globals.css`, không viết mã màu trong component. Bảng màu: `docs/design/theme.md` |

Mẫu để bám theo: danh sách `features/accounts/components/account-list.tsx`.

## Danh sách và bảng

Áp dụng cho trang danh sách, thẻ trong trang chi tiết, thống kê, báo cáo.

1. **Danh sách nào cũng phải có giới hạn số dòng.** Trước khi vẽ, tự hỏi: có 10.000 dòng thì sao?
   - Dữ liệu tăng theo thời gian (lượt ngồi, hóa đơn, nhật ký…): phân trang ở API, `useQuery` nhận `page`.
   - Danh sách ngắn, API trả đủ một lần (combo giờ, đồ bán thêm…): `usePagedRows` (`lib/hooks/use-paged-rows.ts`). Bảng trong báo cáo dùng `REPORT_PAGE_SIZE`.
   - Chỉ xem vài dòng mới nhất: lấy đúng số dòng đó và có liên kết "Xem tất cả".
2. Chân thẻ dùng `<PaginationBar />`, qua `footer` của `SectionCard` hoặc `ListCard`. Chỉ có một trang thì thanh này tự ẩn.
3. **Không lấy 100 dòng rồi coi là đủ.** Ô chọn và bảng cần đủ dữ liệu dùng `apiRequestAll` (`lib/api/http-client.ts`).
4. **Bảng phải vừa thẻ từ cửa sổ 1024 px.** Không để cột cuối bị cắt.
   - Chữ trong ô được xuống dòng, không thêm `whitespace-nowrap` hay `truncate` cho nội dung chính.
   - Cột ít cần: `WIDE_ONLY_CLASS`, `EXTRA_WIDE_ONLY_CLASS` (`components/common/link-row.tsx`). Thông tin đó phải có ở trang chi tiết.
   - Bảng cố ý cuộn ngang: gắn `data-scroll-x` và dùng `EdgeFades`.
5. Máy kiểm: `web-unpaged-table` (`scripts/check-patterns.mjs`) báo bảng không phân trang. Độ rộng thì mở trình duyệt xem ở 1024, 1280 và 1440 px.

## Menu

1. Hai cấp: nhóm và mục, không thêm cấp thứ ba. Mục mới vào nhóm sẵn có theo việc người dùng làm; nhóm chỉ có một mục thì không hiện tên nhóm.
2. Nhóm xếp theo mức độ dùng. Nhóm ít dùng (cấu hình, nhật ký) nằm cuối và gập sẵn bằng `startsClosed`.
3. Menu dài (từ 9 mục) thì gập được và ghim được. Trạng thái nhớ theo người dùng trên thiết bị (`lib/nav-preferences.ts`). Nhóm đang gập vẫn hiện mục đang mở.
4. Không thu menu về chỉ còn biểu tượng: nhân viên mới sẽ không nhớ nghĩa.

## Component

- **Component dùng chung mới hoặc màn hình mới: khảo sát trước khi code.** Xem hướng dẫn của ít nhất hai design system lớn (Carbon, Primer, Atlassian, Polaris, GOV.UK…) hoặc phần mềm thật cùng loại, chọn mẫu, ghi nguồn vào spec hoặc `docs/research/`. Khối đã có ở bảng trên thì dùng lại.

- Mặc định Server Component. `"use client"` chỉ khi cần state/effect/event.
- File kebab-case, component PascalCase, một component chính mỗi file.
- Mọi màn dữ liệu xử lý đủ: loading, empty, error.

## Data

- Gọi API qua `lib/api/http-client` (client, gặp 401 thì về trang đăng nhập) hoặc `lib/api/server-fetch` (server, chuyển tiếp cookie). Không `fetch` thẳng trong component.
- Trình duyệt gọi API bằng đường dẫn tương đối `/api/v1/...` (rewrite cùng origin). Không đưa URL API ra client (`NEXT_PUBLIC_*`).
- Hàm gọi API của feature: `features/<d>/api/<d>.api.ts`, kèm bộ query key.
- Type/schema/enum import từ `packages/shared`. Không tự định nghĩa lại. Nhãn: xem §Nhiều ngôn ngữ.
- Thư viện: chỉ dùng thứ `ACCEPTED` trong `docs/decisions/`.

## Phân quyền ở UI

- Ẩn hiện theo quyền chỉ để tiện dùng; quyền thật kiểm ở API. Dùng `usePermission`, không so tên vai trò.
- Chưa đăng nhập: `SessionGate`. Thiếu quyền: `PageGuard`. Không phải Proxy.
- `?next=` sau đăng nhập chỉ nhận đường dẫn nội bộ (chống open redirect).

## Nhiều ngôn ngữ (next-intl, ADR-010)

Tiếng Việt là bản gốc. Thêm hoặc sửa câu thì làm cả `vi` và `en` trong cùng thay đổi, thuật ngữ tiếng Anh theo `docs/05-GLOSSARY.md`.

- Câu ở `apps/web/messages/<ngôn ngữ>/<nhóm>.json`, cú pháp ICU, nhóm theo thư mục `features/`.
- Client component: `useTranslations('accounts')`. Page, layout: `await getTranslations(...)`. Khóa đặt theo ý nghĩa, viết thẳng hoặc ghép `` `nhóm.${biến}` ``.
- Nhãn enum ở `packages/shared/src/messages/<ngôn ngữ>/label.json`: `useTranslations('label')` rồi ``t(`accountStatus.${status}`)``, khai báo nhóm con ở `labels` của `MessagesProvider`.
- Không ghép câu từ nhiều mảnh. Liên kết, chữ đậm nằm trong câu bằng thẻ: `t.rich('register', { link: (text) => <Link …>{text}</Link> })`.
- Nhóm mới: khai báo ở `lib/i18n/messages.ts`. Trang chỉ gửi xuống trình duyệt nhóm câu nó cần: chạy `node scripts/check-i18n-pages.mjs --fix` để điền `MessagesProvider`. Nhóm nhãn tính lúc chạy thì máy không tự tìm ra: truyền bằng hằng số (mẫu `AUDIT_LABEL_GROUPS`).
- Không đặt `id` cố định cho ô nhập, dùng `useId()`: đổi ngôn ngữ là sang trang khác, trang cũ còn ẩn bên dưới nên trùng `id` thì nhãn trỏ nhầm ô.
- Ngày, giờ, số: `useFormat()`. Không gọi `Intl.*`, `toLocaleString`.
- `toast` chỉ có nhóm câu `app`, `common`, `nav`, `validation`: câu của tính năng dịch trong component trước khi gọi.
- Câu của API: `msg('nhóm.khóa', { biến })` trong `apps/api/src/messages/<ngôn ngữ>/`.
- Máy kiểm: `scripts/check-i18n.mjs`, `scripts/check-i18n-pages.mjs`.

## Chữ và định dạng

- **Câu chữ theo `.claude/rules/ui-wording.md`**, bắt buộc đọc trước khi đặt câu mới.
- Ngày hiển thị `dd/MM/yyyy`, múi giờ `Asia/Ho_Chi_Minh`; API dùng ISO 8601.
- Nhân viên dùng máy tính bảng ở quầy: nút của việc làm hằng ngày phải luôn nhìn thấy, không chỉ hiện khi rê chuột.

## Form

- React Hook Form với schema dùng chung của `packages/shared` qua `requestResolver` (`lib/forms/request-resolver.ts`).
- Lỗi theo field từ `error.details` của API: `applyApiError` (`lib/api/use-form-error.ts`).
