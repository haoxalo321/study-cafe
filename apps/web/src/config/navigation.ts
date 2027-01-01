import { Permission } from '@cafe/shared';
import {
  Armchair,
  CalendarClock,
  History,
  House,
  type LucideIcon,
  Mail,
  ShieldCheck,
  Tags,
  Users,
} from 'lucide-react';
import type nav from '../../messages/vi/nav.json';
import { type AppRoute, ROUTES } from './routes';

export type NavLabel = keyof typeof nav.item;
export type NavSectionTitle = Exclude<keyof typeof nav.section, 'pinned'>;

export interface NavItem {
  href: AppRoute;
  /** Khóa câu `nav.item.<label>`. */
  label: NavLabel;
  icon: LucideIcon;
  /**
   * Quyền cần có để thấy mục này. Người thiếu quyền mở trang bằng đường dẫn sẽ thấy "Không có quyền truy cập".
   * Chỉ để ẩn, hiện trên web: quyền thật kiểm ở API.
   */
  permission?: Permission;
  /** Chỉ sáng khi đúng đường dẫn (trang chủ), không sáng ở trang con. */
  exact?: boolean;
  /** Đường dẫn khác cũng thuộc mục này. */
  alsoActiveOn?: readonly string[];
}

export interface NavSection {
  /** Khóa câu `nav.section.<title>`. Không có tiêu đề = nhóm đầu. */
  title?: NavSectionTitle;
  /** Nhóm ít dùng hằng ngày: gập sẵn, người dùng mở khi cần. */
  startsClosed?: boolean;
  items: NavItem[];
}

/** Menu bên. Thêm mục khi tính năng hoàn thành (docs/01-ROADMAP.md), không thêm trước liên kết đến trang chưa có. */
export const NAVIGATION: NavSection[] = [
  {
    items: [
      { href: ROUTES.HOME, label: 'home', icon: House, exact: true },
      {
        href: ROUTES.BOOKINGS,
        label: 'bookings',
        icon: CalendarClock,
        permission: Permission.BOOKING_VIEW,
      },
      { href: ROUTES.FLOOR_PLAN, label: 'floorPlan', icon: Armchair, permission: Permission.SEAT_VIEW },
      { href: ROUTES.PRICE_LIST, label: 'priceList', icon: Tags, permission: Permission.PRICE_VIEW },
    ],
  },
  {
    title: 'admin',
    items: [
      { href: ROUTES.ACCOUNTS, label: 'accounts', icon: Users, permission: Permission.ACCOUNT_VIEW },
      { href: ROUTES.AUDIT_LOG, label: 'auditLog', icon: History, permission: Permission.LOG_VIEW },
      { href: ROUTES.SECURITY_LOG, label: 'securityLog', icon: ShieldCheck, permission: Permission.LOG_VIEW },
      { href: ROUTES.EMAIL_LOG, label: 'emailLog', icon: Mail, permission: Permission.LOG_VIEW },
    ],
  },
];

type Permissions = readonly Permission[];

const allowed = (item: NavItem, permissions: Permissions) =>
  !item.permission || permissions.includes(item.permission);

/** Mục menu người dùng thấy được. */
export function visibleSections(permissions: Permissions): NavSection[] {
  return NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter((item) => allowed(item, permissions)),
  })).filter((section) => section.items.length > 0);
}

/** Mục đang mở = mục khớp đường dẫn dài nhất. */
export function activeNavItem(sections: NavSection[], pathname: string): NavItem | undefined {
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  const matchLength = ({ href, exact, alsoActiveOn = [] }: NavItem) =>
    Math.max(
      0,
      ...[...(exact ? [] : [href]), ...alsoActiveOn].filter(under).map((path) => path.length),
      pathname === href ? href.length : 0,
    );
  return sections
    .flatMap((section) => section.items)
    .filter((item) => matchLength(item) > 0)
    .sort((a, b) => matchLength(b) - matchLength(a))[0];
}

/** Mục chứa trang đang mở, dùng cho tiêu đề và đường dẫn trang. */
export const sectionOf = (pathname: string): NavItem | undefined => activeNavItem(NAVIGATION, pathname);

/** Người có các quyền này mở được trang `pathname` không. */
export function canOpenPage(permissions: Permissions, pathname: string): boolean {
  const item = sectionOf(pathname);
  return !item || allowed(item, permissions);
}
