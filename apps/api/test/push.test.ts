/**
 * Unit test cho PushService & adminUrlFor (không cần PostgreSQL, không gọi mạng thật).
 * Kiểm chứng toàn bộ các loại thông báo đẩy cho 4 vai trò (SV, GV, KTV, Quản lý)
 * và phép ánh xạ đường dẫn Quản trị.
 */
import { describe, expect, it, vi } from "vitest";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import type { Db } from "../src/db/db.module.js";
import { adminUrlFor, PushService } from "../src/push/push.module.js";
import type { OutboxRelay } from "../src/realtime/realtime.module.js";

const dialect = new PgDialect();

function makePushService(opts: { followers?: string[]; roleUsers?: Record<string, string[]> } = {}) {
  const followers = opts.followers ?? [];
  const roleUsers = opts.roleUsers ?? { MANAGER: ["u-ql1"], TECHNICIAN: ["u-ktv1", "u-ktv2"], STUDENT: ["u-sv1", "u-sv2"] };

  const dbWithRoleFilter = {
    select: () => ({
      from: (table: unknown) => {
        const name = (table as { [key: symbol]: unknown })?.[Symbol.for("drizzle:Name")] ?? "";
        return {
          where: (cond: unknown) => {
            if (name === "incidents") {
              return { limit: async () => [{ followerIds: followers }] };
            }
            const params = cond ? dialect.sqlToQuery(cond as SQL).params : [];
            const ids = params.flatMap((v) => (typeof v === "string" && roleUsers[v] ? roleUsers[v] : []));
            return Promise.resolve(ids.map((id) => ({ id })));
          },
        };
      },
    }),
  } as unknown as Db;

  const relay = { onPublished: vi.fn() } as unknown as OutboxRelay;
  const svc = new PushService(dbWithRoleFilter, relay);
  const sendSpy = vi.spyOn(svc, "sendToUsers").mockResolvedValue({ sent: 1, removed: 0 });
  return { svc, sendSpy };
}

describe("adminUrlFor", () => {
  it("ánh xạ đúng đường dẫn PWA sang khu Quản trị", () => {
    expect(adminUrlFor("/admin/dispatch")).toBe("/admin/dispatch");
    expect(adminUrlFor("/notifications")).toBe("/admin/alerts");
    expect(adminUrlFor("/emergency")).toBe("/admin/alerts");
    expect(adminUrlFor("/incidents/SC-0128")).toBe("/admin/incidents");
    expect(adminUrlFor("/tech/SC-0128")).toBe("/admin/incidents");
    expect(adminUrlFor("/booking")).toBe("/admin/bookings");
    expect(adminUrlFor("/events/workshop-thiet-ke")).toBe("/admin/events");
    expect(adminUrlFor("/lost-found")).toBe("/admin/lost-found");
    expect(adminUrlFor("/attendance")).toBe("/admin/attendance");
    expect(adminUrlFor("/unknown")).toBe("/admin");
  });
});

describe("PushService.dispatchEvent", () => {
  it("alert.ack chỉ bắn Web Push khẩn cho Quản lý khi status === HELP", async () => {
    const { svc, sendSpy } = makePushService();
    await svc.dispatchEvent({ incidentId: "ALERT-0001", type: "alert.ack", payload: { status: "SAFE", userId: "u-sv1", userName: "SV A" } });
    await svc.dispatchEvent({ incidentId: "ALERT-0001", type: "alert.ack", payload: { status: "SEEN", userId: "u-sv1", userName: "SV A" } });
    expect(sendSpy).not.toHaveBeenCalled();

    await svc.dispatchEvent({ incidentId: "ALERT-0001", type: "alert.ack", payload: { status: "HELP", userId: "u-sv1", userName: "Nguyễn Bảo Minh" } });
    expect(sendSpy).toHaveBeenCalledWith(["u-ql1"], {
      title: "Cần hỗ trợ khẩn cấp",
      body: "Nguyễn Bảo Minh vừa báo cần hỗ trợ trong cảnh báo #ALERT-0001.",
      url: "/admin/alerts",
      tag: "alert-help-ALERT-0001-u-sv1",
      urgent: true,
    });
  });

  it("incident.assigned gửi cho KTV mới, KTV cũ và người báo + người theo dõi", async () => {
    const { svc, sendSpy } = makePushService({ followers: ["u-sv2"] });
    await svc.dispatchEvent({
      incidentId: "SC-0200",
      type: "incident.assigned",
      payload: { assigneeId: "u-ktv1", previousAssigneeId: "u-ktv2", reporterId: "u-sv1" },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(1, ["u-ktv1"], expect.objectContaining({ url: "/tech/SC-0200" }));
    expect(sendSpy).toHaveBeenNthCalledWith(2, ["u-ktv2"], expect.objectContaining({ url: "/tech" }));
    expect(sendSpy).toHaveBeenNthCalledWith(
      3,
      ["u-sv1", "u-sv2"],
      expect.objectContaining({ title: "Đã phân công KTV #SC-0200", url: "/incidents/SC-0200" }),
    );
  });

  it("incident.status_changed với outcome RETURNED gửi Web Push cho Quản lý mở /admin/dispatch", async () => {
    const { svc, sendSpy } = makePushService();
    await svc.dispatchEvent({
      incidentId: "SC-0201",
      type: "incident.status_changed",
      payload: { from: "IN_PROGRESS", to: "NEW", outcome: "RETURNED", reporterId: "u-sv1", assigneeId: "u-ktv1" },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(1, ["u-sv1"], expect.objectContaining({ url: "/incidents/SC-0201" }));
    expect(sendSpy).toHaveBeenNthCalledWith(
      2,
      ["u-ql1"],
      expect.objectContaining({ title: "KTV trả việc #SC-0201", url: "/admin/dispatch" }),
    );
  });

  it("booking.cancelled và campus.loan_created gửi Web Push cho Quản lý mở /admin/bookings", async () => {
    const { svc, sendSpy } = makePushService();
    await svc.dispatchEvent({ incidentId: "BK-0010", type: "booking.cancelled", payload: { userId: "u-sv1", status: "CANCELLED" } });
    expect(sendSpy).toHaveBeenNthCalledWith(
      1,
      ["u-ql1"],
      expect.objectContaining({ title: "Huỷ đặt phòng #BK-0010", url: "/admin/bookings" }),
    );

    await svc.dispatchEvent({
      incidentId: "7",
      type: "campus.loan_created",
      payload: { loanId: 7, room: "P.302", requesterName: "TS. Đỗ Thanh Tùng", audienceRoles: ["LECTURER"] },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(
      2,
      ["u-ql1"],
      expect.objectContaining({
        title: "Phiếu mượn thiết bị mới",
        body: "TS. Đỗ Thanh Tùng đăng ký mượn thiết bị tại P.302.",
        url: "/admin/bookings",
      }),
    );
  });

  it("maintenance.scheduled gửi cho KTV và maintenance.updated (task) gửi cho Quản lý", async () => {
    const { svc, sendSpy } = makePushService();
    await svc.dispatchEvent({
      incidentId: "MT-0011",
      type: "maintenance.scheduled",
      payload: { taskId: "MT-0011", title: "Kiểm tra máy chiếu P.302", scheduledDate: "2026-12-17", audienceRoles: ["TECHNICIAN"] },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(
      1,
      ["u-ktv1", "u-ktv2"],
      expect.objectContaining({ title: "Lịch bảo trì định kỳ mới", body: "Kiểm tra máy chiếu P.302 (2026-12-17)", url: "/tech/maintenance" }),
    );

    await svc.dispatchEvent({
      incidentId: "MT-0011",
      type: "maintenance.updated",
      payload: { taskId: "MT-0011", status: "DONE", audienceRoles: ["TECHNICIAN"] },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(
      2,
      ["u-ql1"],
      expect.objectContaining({ title: "Cập nhật bảo trì #MT-0011", url: "/admin/maintenance" }),
    );
  });

  it("event.created phát tới toàn bộ và event.waitlist_promoted gửi tới đúng người được đôn", async () => {
    const { svc, sendSpy } = makePushService();
    await svc.dispatchEvent({
      incidentId: "EV-0010",
      type: "event.created",
      payload: { eventId: "EV-0010", slug: "workshop-bim", title: "Workshop BIM" },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(
      1,
      null,
      expect.objectContaining({ title: "Sự kiện mới tại DAU", body: "Workshop BIM", url: "/events/workshop-bim" }),
    );

    await svc.dispatchEvent({
      incidentId: "EV-0010",
      type: "event.waitlist_promoted",
      payload: { eventId: "EV-0010", slug: "workshop-bim", userId: "u-sv2" },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(
      2,
      ["u-sv2"],
      expect.objectContaining({ title: "Đã có chỗ tham gia sự kiện", url: "/events/workshop-bim" }),
    );
  });

  it("lost_found.created phát tới toàn bộ và lost_found.resolved gửi cho người đăng khi người khác xác nhận trả", async () => {
    const { svc, sendSpy } = makePushService();
    await svc.dispatchEvent({
      incidentId: "LF-0020",
      type: "lost_found.created",
      payload: { itemId: "LF-0020", kind: "FOUND", title: "Thẻ sinh viên" },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(
      1,
      null,
      expect.objectContaining({ title: "Tin nhặt được đồ mới", body: "Thẻ sinh viên", url: "/lost-found" }),
    );

    // Tự mình đánh dấu đã trả → không tự gửi push cho chính mình
    await svc.dispatchEvent({
      incidentId: "LF-0020",
      type: "lost_found.resolved",
      payload: { itemId: "LF-0020", title: "Thẻ sinh viên", reporterId: "u-sv1", resolvedBy: "u-sv1" },
    });
    expect(sendSpy).toHaveBeenCalledTimes(1);

    // Quản lý hoặc người khác xác nhận đã trả → báo cho người đăng
    await svc.dispatchEvent({
      incidentId: "LF-0020",
      type: "lost_found.resolved",
      payload: { itemId: "LF-0020", title: "Thẻ sinh viên", reporterId: "u-sv1", resolvedBy: "u-ql1" },
    });
    expect(sendSpy).toHaveBeenNthCalledWith(
      2,
      ["u-sv1"],
      expect.objectContaining({ title: "Đã xác nhận trao trả đồ", url: "/lost-found" }),
    );
  });

  it("attendance.session_updated chỉ gửi cho Sinh viên khi action === created", async () => {
    const { svc, sendSpy } = makePushService();
    await svc.dispatchEvent({
      incidentId: "AS-0010",
      type: "attendance.session_updated",
      payload: { sessionId: "AS-0010", action: "ended" },
    });
    expect(sendSpy).not.toHaveBeenCalled();

    await svc.dispatchEvent({
      incidentId: "AS-0010",
      type: "attendance.session_updated",
      payload: { sessionId: "AS-0010", action: "created", subject: "Đồ án 3", roomCode: "P.203" },
    });
    expect(sendSpy).toHaveBeenCalledWith(
      ["u-sv1", "u-sv2"],
      expect.objectContaining({ title: "Mở phiên điểm danh QR", body: "Đồ án 3 · P.203 đang mở điểm danh.", url: "/attendance" }),
    );
  });
});
