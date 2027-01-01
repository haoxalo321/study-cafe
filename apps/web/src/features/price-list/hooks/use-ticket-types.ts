import { useQuery } from '@tanstack/react-query';
import { priceListKeys, ticketTypesApi } from '../api/price-list.api';

/** Combo giờ, dùng ở trang khác. Chủ quán nhận cả combo đã ngừng bán. */
export const useTicketTypes = () =>
  useQuery({ queryKey: priceListKeys.ticketTypes(), queryFn: ticketTypesApi.list });
