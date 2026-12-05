"use client";

import { useEffect } from "react";
import { useApp } from "@/lib/store";
import type { Role } from "@/lib/types";

/** Mở thẳng URL của KTV/Admin khi demo → tự chuyển vai trò tương ứng (sau này thay bằng guard theo JWT) */
export function EnsureRole({ role }: { role: Role }) {
  const current = useApp((s) => s.role);
  const setRole = useApp((s) => s.setRole);
  useEffect(() => {
    if (current !== role) setRole(role);
  }, [current, role, setRole]);
  return null;
}
