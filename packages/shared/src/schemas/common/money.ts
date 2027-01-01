import { z } from 'zod';
import { PRICE_MAX } from '../../constants/price-list.js';
import { validationText } from '../../i18n/message-ref.js';
import './zod-locale.js';

/** Tiền đồng, số nguyên (spec 03 BR-2). */
export const priceSchema = z
  .int({
    error: ({ input }) => validationText(input === null || input === undefined ? 'required' : 'wholeNumber'),
  })
  .min(0)
  .max(PRICE_MAX, { error: validationText('priceMax') });
