#!/usr/bin/env bash
# PR vào `main` là một lần phát hành (ADR-005, ADR-014). Đỏ khi:
#   - không đến từ `dev` hoặc `hotfix/*`
#   - còn mẩu ghi chú chưa gộp trong docs/releases/next, hoặc chưa có phiên bản mới hơn `main`
#   - `main` có bản sửa gấp mà `dev` chưa có → phát hành sẽ làm mất hoặc xung đột phần đã sửa
# PR vào nhánh khác → không xét. Repo chưa có nhánh `dev` → không xét (lúc bắt đầu áp dụng quy trình).
# Dùng: BASE_BRANCH=<nhánh đích> HEAD_BRANCH=<nhánh nguồn> HEAD_SHA=<commit> scripts/ci-release-pr.sh   (trong thư mục git, đủ lịch sử)
set -euo pipefail

MAIN='main'
DEV='dev'
HOTFIX='hotfix/'
RELEASES='docs/releases'
REMOTE='origin'

: "${BASE_BRANCH:?}" "${HEAD_BRANCH:?}" "${HEAD_SHA:?}"
[ "$BASE_BRANCH" = "$MAIN" ] || { echo "PR vào $BASE_BRANCH → không phải phát hành"; exit 0; }
git rev-parse --verify --quiet "$REMOTE/$DEV" > /dev/null || { echo "Chưa có nhánh $DEV → chưa xét"; exit 0; }

failed=false
fail() { echo "::error::$1"; failed=true; }
newest() { git ls-tree --name-only "$1" "$RELEASES/" | sed -nE 's|.*/([0-9]+\.[0-9]+\.[0-9]+)\.md$|\1|p' | sort -V | tail -1; }

if [ "$HEAD_BRANCH" != "$DEV" ] && [[ "$HEAD_BRANCH" != "$HOTFIX"* ]]; then
  fail "$MAIN chỉ nhận PR từ $DEV hoặc $HOTFIX*. Đổi nhánh đích của PR sang $DEV (gh pr edit --base $DEV)"
  exit 1
fi

waiting=$(git ls-tree --name-only "$HEAD_SHA" "$RELEASES/next/" | grep -c '\.md$' || true)
[ "$waiting" -eq 0 ] || fail "Còn $waiting mẩu ghi chú chưa gộp thành phiên bản. Chạy pnpm release"

old=$(newest "$REMOTE/$MAIN")
new=$(newest "$HEAD_SHA")
if [ "$new" = "$old" ] || [ "$(printf '%s\n%s\n' "$old" "$new" | sort -V | tail -1)" != "$new" ]; then
  fail "Chưa có phiên bản mới hơn ${old:-(trống)} trong $RELEASES. Chạy pnpm release"
fi

if [ "$HEAD_BRANCH" = "$DEV" ]; then
  # Merge commit của các lần phát hành trước chỉ có ở main là bình thường.
  missing=$(git log --no-merges --format='  %h %s' "$HEAD_SHA..$REMOTE/$MAIN")
  [ -z "$missing" ] || fail "$MAIN có commit mà $DEV chưa có. Gộp ngược $MAIN vào $DEV bằng merge commit trước:
$missing"
fi

[ "$failed" = false ] || exit 1
echo "Phát hành $new (đang chạy: ${old:-chưa có})"
