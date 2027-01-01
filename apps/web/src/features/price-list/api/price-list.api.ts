import {
  API_ROUTES,
  type ApiRoute,
  apiUrl,
  type CreateExtraItemInput,
  type CreateTicketTypeInput,
  type ExtraItemRow,
  type TicketTypeItem,
} from '@cafe/shared';
import { apiRequest } from '@/lib/api/http-client';

export const priceListKeys = {
  all: ['price-list'] as const,
  ticketTypes: () => [...priceListKeys.all, 'ticket-types'] as const,
  extraItems: () => [...priceListKeys.all, 'extra-items'] as const,
};

/** Combo giờ và đồ bán thêm có cùng các thao tác, chỉ khác đường dẫn. */
export interface PriceApi<TItem, TInput> {
  list: () => Promise<TItem[]>;
  create: (input: TInput) => Promise<void>;
  update: (id: string, input: TInput, version: string) => Promise<void>;
  stopSelling: (id: string) => Promise<void>;
  resumeSelling: (id: string) => Promise<void>;
}

function priceApi<TItem, TInput extends object>(routes: {
  list: ApiRoute;
  one: ApiRoute;
  stop: ApiRoute;
  resume: ApiRoute;
}): PriceApi<TItem, TInput> {
  return {
    list: () => apiRequest(apiUrl(routes.list)),
    create: (body) => apiRequest(apiUrl(routes.list), { method: 'POST', body }),
    update: (id, body, version) => apiRequest(apiUrl(routes.one, { id }), { method: 'PATCH', body, version }),
    stopSelling: (id) => apiRequest(apiUrl(routes.stop, { id }), { method: 'POST' }),
    resumeSelling: (id) => apiRequest(apiUrl(routes.resume, { id }), { method: 'POST' }),
  };
}

export const ticketTypesApi = priceApi<TicketTypeItem, CreateTicketTypeInput>({
  list: API_ROUTES.TICKET_TYPES,
  one: API_ROUTES.TICKET_TYPE,
  stop: API_ROUTES.TICKET_TYPE_STOP,
  resume: API_ROUTES.TICKET_TYPE_RESUME,
});
export const extraItemsApi = priceApi<ExtraItemRow, CreateExtraItemInput>({
  list: API_ROUTES.EXTRA_ITEMS,
  one: API_ROUTES.EXTRA_ITEM,
  stop: API_ROUTES.EXTRA_ITEM_STOP,
  resume: API_ROUTES.EXTRA_ITEM_RESUME,
});
