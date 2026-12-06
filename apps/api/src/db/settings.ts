/**
 * Đọc cấu hình SLA dùng chung cho tạo sự cố, AI phân loại và sửa phân loại (FR-SLA-07, D30).
 */
import { eq } from "drizzle-orm";
import type { Db } from "./db.module.js";
import { appSettings, type Priority } from "./schema.js";
import { dauCalendar, slaDeadlineFor } from "../domain/sla.js";

export const BUSINESS_HOURS_KEY = "sla.business_hours";

/** Ngày lễ khai thêm (Tết âm lịch, nghỉ bù): SLA_HOLIDAYS="2027-02-05,2027-02-06" */
export const slaCalendar = () =>
  dauCalendar(
    (process.env.SLA_HOLIDAYS ?? "")
      .split(",")
      .map((d) => d.trim())
      .filter((d) => /^(\d{4}-)?\d{2}-\d{2}$/.test(d)),
  );

export async function businessHoursOn(tx: Pick<Db, "select">): Promise<boolean> {
  const [row] = await tx.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, BUSINESS_HOURS_KEY)).limit(1);
  return row?.value === true;
}

/** Hàm tính hạn theo chế độ hiện tại – đọc cấu hình một lần trong transaction */
export async function deadlineCalculator(tx: Pick<Db, "select">) {
  const on = await businessHoursOn(tx);
  const cal = slaCalendar();
  return (start: Date, minutes: number, priority: Priority) => slaDeadlineFor(start, minutes, priority, on, cal);
}
