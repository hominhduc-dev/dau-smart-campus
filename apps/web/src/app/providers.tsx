"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { EmergencyTakeover } from "@/components/emergency-takeover";
import { PostLoginNotifyModal } from "@/components/notify-prompt";
import { Pwa } from "@/components/pwa";

export function Providers({ children }: { children: React.ReactNode }) {
  // TanStack Query: sẵn sàng cho lúc thay dữ liệu giả lập bằng API NestJS
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <Pwa />
      <PostLoginNotifyModal />
      <EmergencyTakeover />
      {children}
    </QueryClientProvider>
  );
}
