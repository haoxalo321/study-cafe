'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { DiscardDialog } from '@/components/common/discard-dialog';
import { Toaster } from '@/components/ui/sonner';
import { ApiRequestError } from '@/lib/api/api-error';

const STALE_TIME_MS = 30_000;

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        refetchOnWindowFocus: false,
        // Lỗi nghiệp vụ (4xx) không thử lại; lỗi mạng/5xx thử lại 1 lần.
        retry: (count, error) => !(error instanceof ApiRequestError && error.status < 500) && count < 1,
      },
      // Mất mạng: báo lỗi ngay, giữ dữ liệu đang nhập — mặc định thư viện treo thao tác ở "Đang gửi…" tới khi có mạng.
      mutations: { networkMode: 'always' },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  return (
    <QueryClientProvider client={client}>
      {children}
      <DiscardDialog />
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}
