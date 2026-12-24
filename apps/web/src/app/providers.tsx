"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CategoriesSync } from "@/components/categories-sync";
import { EmergencyTakeover } from "@/components/emergency-takeover";
import { NotificationToasts } from "@/components/notification-toasts";
import { PostLoginNotifyModal } from "@/components/notify-prompt";
import { Pwa } from "@/components/pwa";
import { registerQueryClient } from "@/lib/query-bridge";

export function Providers({ children }: { children: React.ReactNode }) {
  // TanStack Query: sẵn sàng cho lúc thay dữ liệu giả lập bằng API NestJS
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }),
  );
  useEffect(() => registerQueryClient(client), [client]);
  return (
    <QueryClientProvider client={client}>
      <Pwa />
      <CategoriesSync />
      <PostLoginNotifyModal />
      <EmergencyTakeover />
      <NotificationToasts />
      {children}
    </QueryClientProvider>
  );
}
