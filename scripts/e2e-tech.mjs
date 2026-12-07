/**
 * Kiểm thử đầu-cuối luồng KTV tại hiện trường (T24, FR-LIFE-07/08) ở chế độ API.
 * Chuẩn bị: pnpm db:seed, API ở :4000, web build với NEXT_PUBLIC_API_URL=http://localhost:4000 chạy ở :3000.
 * Chạy từ gốc repo: node scripts/e2e-tech.mjs (REPO_ROOT trỏ về gốc repo nếu chạy ở thư mục khác).
 * Luồng: KTV nhận SC-0128 → quét QR sai phòng (báo lỗi) → quét QR thiết bị trong P.302 → báo kết quả
 *        (thiếu ảnh/ghi chú bị chặn) → SV thấy kết quả và xác nhận → KTV trả việc SC-0127 → QL thấy "Trả việc" trong nhật ký.
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const W = "http://localhost:3000";
const API = "http://localhost:4000";
const root = process.env.REPO_ROOT ?? process.cwd();
const { encode } = await import(pathToFileURL(resolve(root, "apps/web/node_modules/uqr/dist/index.mjs")).href);
const b = await chromium.launch();
const errors = [];
const step = (m) => console.log("•", m);
const login = async (email, url, mobile) => {
  const p = await (await b.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1360, height: 900 } })).newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(W + "/");
  await p.getByLabel("Email trường").fill(email);
  await p.getByLabel("Mật khẩu", { exact: true }).fill("demo1234");
  await p.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await p.waitForURL("**" + url);
  return p;
};
const token = async (email) =>
  (await (await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "demo1234" }) })).json()).accessToken;

/** Ảnh PNG của mã QR (vẽ bằng canvas trong trình duyệt) – giả lập KTV chọn ảnh chụp nhãn QR */
const scratch = await (await b.newContext()).newPage();
async function qrPng(text) {
  const matrix = encode(text, { border: 4, ecc: "M" }).data; // cùng mức sửa lỗi với nhãn in (lib/qr.ts)
  const dataUrl = await scratch.evaluate((m) => {
    const s = 10;
    const c = document.createElement("canvas");
    c.width = c.height = m.length * s;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#000";
    m.forEach((row, y) => row.forEach((on, x) => on && ctx.fillRect(x * s, y * s, s, s)));
    return c.toDataURL("image/png");
  }, matrix);
  return { name: "qr.png", mimeType: "image/png", buffer: Buffer.from(dataUrl.split(",")[1], "base64") };
}

const ktv = await login("b_ktv01@dau.edu.vn", "/tech", true);
await ktv.goto(W + "/tech/SC-0128");
await ktv.getByRole("button", { name: "Nhận việc" }).click();
await ktv.getByRole("button", { name: "Quét QR xác nhận có mặt" }).click();
const sheet = ktv.getByRole("dialog", { name: "Xác nhận có mặt" });
await sheet.waitFor();
step("KTV nhận việc SC-0128 → mở màn quét QR");

await sheet.getByLabel("Ảnh mã QR").setInputFiles(await qrPng("https://dau.edu.vn/r/p305"));
await sheet.getByRole("alert").filter({ hasText: "Mã QR thuộc P.305, sự cố ở P.302" }).waitFor();
step("Quét QR P.305 → báo sai phòng, vẫn ở bước quét");
await ktv.screenshot({ path: "/tmp/t1-wrong-room.png" });

// Dự phòng khi camera không đọc được: gõ mã in dưới QR – cùng luật kiểm tra phòng
await sheet.getByRole("button", { name: /Nhập mã in dưới QR/ }).click();
await sheet.getByLabel("Mã in dưới QR").fill("TB-P203-01");
await sheet.getByRole("button", { name: "Xác nhận" }).click();
await sheet.getByRole("alert").filter({ hasText: "Mã QR thuộc P.203, sự cố ở P.302" }).waitFor();
step("Gõ mã thiết bị của phòng khác → cũng bị chặn");

await sheet.getByLabel("Ảnh mã QR").setInputFiles(await qrPng("https://dau.edu.vn/e/TB-P302-01"));
await sheet.waitFor({ state: "detached" });
await ktv.getByText("Đã quét QR thiết bị TB-P302-01 lúc").waitFor();
step("Quét QR máy chiếu TB-P302-01 (trong P.302) → có mặt, bắt đầu xử lý");
await ktv.screenshot({ path: "/tmp/t2-checked-in.png" });

await ktv.getByRole("link", { name: "Báo kết quả xử lý" }).click();
await ktv.getByRole("radio", { name: /Đã khắc phục/ }).waitFor();
await ktv.getByRole("button", { name: "Gửi kết quả" }).click();
await ktv.getByText("Ghi chú cho người báo cần ít nhất 5 ký tự").waitFor();
await ktv.getByLabel("Ghi chú cho người báo").fill("Thay bóng đèn, máy chiếu sáng rõ trở lại");
await ktv.getByRole("button", { name: "Gửi kết quả" }).click();
await ktv.getByText("Cần ít nhất 1 ảnh sau xử lý").waitFor();
step("Thiếu ghi chú / ảnh → bị chặn ngay trên form");
const [fc] = await Promise.all([ktv.waitForEvent("filechooser"), ktv.getByRole("button", { name: "Chụp" }).click()]);
await fc.setFiles({ name: "fixed.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
await ktv.waitForTimeout(300);
await ktv.getByLabel("Tên vật tư 1").fill("Bóng đèn ELPLP97");
await ktv.getByRole("button", { name: "Thêm dòng" }).click();
await ktv.getByLabel("Tên vật tư 2").fill("Dây HDMI 3 m");
await ktv.getByLabel("Số lượng vật tư 2").fill("2");
await ktv.getByLabel("Thời gian làm (phút)").fill("25");
await ktv.screenshot({ path: "/tmp/t3-report-form.png" });
await ktv.getByRole("button", { name: "Gửi kết quả" }).click();
await ktv.getByRole("heading", { name: "Đã gửi kết quả" }).waitFor();
step("Gửi kết quả: 1 ảnh, 2 vật tư, 25 phút");

const sv = await login("minhanh_230001@dau.edu.vn", "/home", true);
await sv.goto(W + "/incidents");
const card = sv.locator("div.rounded-card", { hasText: "#SC-0128" }).first();
await card.getByText("Bóng đèn ELPLP97 × 1 · Dây HDMI 3 m × 2").waitFor();
await card.getByText("Thay bóng đèn, máy chiếu sáng rõ trở lại").waitFor();
await sv.screenshot({ path: "/tmp/t4-reporter.png" });
await card.getByRole("button", { name: "Xác nhận đã sửa xong" }).click();
await card.getByRole("group", { name: "Đánh giá" }).waitFor();
step("SV thấy kết quả xử lý (vật tư, ghi chú) rồi xác nhận hoàn thành");

// Trả việc: QL giao SC-0127 cho KTV qua API, KTV nhận rồi trả
const ql = await token("quantri_ql01@dau.edu.vn");
const assigned = await fetch(`${API}/incidents/SC-0127/assign`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${ql}` }, body: JSON.stringify({ staffId: "u-ktv1" }) });
if (!assigned.ok) throw new Error(`Phân công SC-0127 lỗi ${assigned.status}`);
await ktv.goto(W + "/tech/SC-0127");
await ktv.getByRole("button", { name: "Nhận việc" }).click();
await ktv.getByRole("link", { name: "Trả việc về điều phối" }).click();
const radios = ktv.getByRole("radio");
await radios.first().waitFor();
if ((await radios.count()) !== 1 || !(await radios.first().textContent()).includes("Chuyển tổ khác")) throw new Error("Chưa quét QR thì chỉ được trả việc");
await ktv.getByLabel("Lý do trả việc").fill("Lỗi đường nước âm tường – cần nhà thầu");
await ktv.getByRole("button", { name: "Trả việc về điều phối" }).click();
await ktv.getByRole("heading", { name: "Đã trả việc" }).waitFor();
await ktv.goto(W + "/tech");
await ktv.waitForLoadState("networkidle");
if (await ktv.getByText("SC-0127").count()) throw new Error("SC-0127 vẫn còn trong danh sách KTV");
step("KTV trả việc SC-0127 (chỉ có lựa chọn trả việc trước khi có mặt) → biến khỏi danh sách");

const inc = await (await fetch(`${API}/incidents/SC-0127`, { headers: { Authorization: `Bearer ${ql}` } })).json();
if (inc.status !== "NEW" || inc.assigneeId !== null || inc.reports.at(-1)?.outcome !== "RETURNED") throw new Error("SC-0127 chưa về NEW / chưa có báo cáo trả việc");
const admin = await login("quantri_ql01@dau.edu.vn", "/admin", false);
await admin.goto(W + "/admin/audit");
await admin.getByText("Trả việc").first().waitFor();
await admin.getByText("Báo đã khắc phục").first().waitFor();
await admin.getByText("PWA · quét QR").first().waitFor();
await admin.screenshot({ path: "/tmp/t5-audit.png" });
step("Nhật ký: 'Báo đã khắc phục', 'Trả việc', nguồn 'PWA · quét QR'");

await b.close();
if (errors.length) {
  console.error("Lỗi trang:", errors);
  process.exit(1);
}
console.log("OK – luồng KTV quét QR, báo kết quả, trả việc");
