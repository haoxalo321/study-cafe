import { LOCALE } from '@cafe/shared';
import enCommon from '../../messages/en/common.json';
import enNav from '../../messages/en/nav.json';
import viCommon from '../../messages/vi/common.json';
import viNav from '../../messages/vi/nav.json';

/** Chữ hiển thị mà bài test cần tìm ở cả hai ngôn ngữ. */
export const MESSAGES = {
  [LOCALE.VI]: { common: viCommon, nav: viNav },
  [LOCALE.EN]: { common: enCommon, nav: enNav },
};
