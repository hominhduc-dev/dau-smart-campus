/**
 * Kiểm thử đầu-cuối phần Quản trị ở chế độ API: dashboard, thông báo/cảnh báo khẩn realtime,
 * nhật ký, cấu hình SLA, tài khoản. Chuẩn bị giống scripts/e2e-realtime.mjs.
 */
import { chromium } from "playwright";
const W = "http://localhost:3000";
const b = await chromium.launch();
const errors = [];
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
const step = (m) => console.log("•", m);
const ql = await login("quantri_ql01@dau.edu.vn", "/admin", false);
await ql.getByText(/lấy trực tiếp từ hệ thống/).waitFor();
await ql.waitForTimeout(800);
await ql.screenshot({ path: "/tmp/a1-dashboard.png" });
step("Dashboard: " + (await ql.locator("text=Tổng sự cố").locator("..").innerText()).replace(/\n/g, " "));

const sv = await login("minhanh_230001@dau.edu.vn", "/home", true);
await sv.goto(W + "/notifications");
await sv.getByText("Workshop đổi sang phòng P.308").waitFor();
step("SV thấy thông báo khu vực/lớp từ API");

await ql.goto(W + "/admin/alerts");
// FR-ALERT-06: xem trước số người nhận theo khu vực; theo lớp chỉ SV lớp đó (+ quản lý)
await ql.getByText(/\d+ người nhận/).waitFor();
await ql.getByRole("button", { name: "Theo lớp" }).click();
await ql.getByLabel("Mã lớp nhận").fill("23KT2");
await ql.getByText("2 người nhận").waitFor();
step("Xem trước người nhận: lớp 23KT2 → 2 người (SV lớp + quản lý)");
await ql.getByRole("button", { name: "Khẩn cấp" }).click();
await ql.getByLabel("Khu vực nhận").selectOption("MAIN");
// Chế độ API: form trống, nút phát khoá tới khi có tiêu đề + nội dung
if (await ql.getByRole("button", { name: "Tôi xác nhận & phát cảnh báo" }).isEnabled()) throw new Error("Nút phát cảnh báo bật khi form trống");
await ql.getByLabel("Tiêu đề").fill("Cháy tại Xưởng điêu khắc 2 – sơ tán ngay");
await ql.getByLabel("Nội dung hướng dẫn").fill("Rời khỏi toà nhà theo cầu thang bộ gần nhất. Không dùng thang máy. Tập trung tại sân trước.");
await ql.getByRole("button", { name: "Tôi xác nhận & phát cảnh báo" }).click();
await ql.getByText(/Đã phát lúc .* bởi Phòng Quản trị/).waitFor();
const t0 = Date.now();
step("QL phát cảnh báo khẩn (đã xác nhận)");
await sv.getByText(/CẢNH BÁO KHẨN ·/).waitFor({ timeout: 6000 });
step(`SV thấy banner cảnh báo khẩn sau ${Date.now() - t0} ms, không tải lại trang`);
await sv.screenshot({ path: "/tmp/a2-sv-banner.png" });
await sv.getByText(/CẢNH BÁO KHẨN ·/).click();
await sv.waitForURL("**/emergency");
await sv.getByRole("button", { name: "Tôi đã an toàn" }).click();
await sv.getByText("Đã báo an toàn").waitFor();
const t1 = Date.now();
await ql.locator("div", { hasText: /^1Báo an toàn$/ }).first().waitFor({ timeout: 6000 });
step(`QL thấy "Báo an toàn: 1" sau ${Date.now() - t1} ms`);
await ql.screenshot({ path: "/tmp/a3-alert-stats.png" });

// Duyệt phân loại (FR-AI-04): chấp nhận SC-0127, sửa SC-0122 (LOW → Cao làm hạn rơi vào quá khứ → cảnh báo trước khi lưu)
await ql.goto(W + "/admin/incidents");
await ql.getByText(/Dữ liệu trực tiếp từ hệ thống/).waitFor();
const panel = ql.getByRole("complementary");
const pick = async (id) => {
  await ql.getByRole("button", { name: new RegExp(id) }).first().click();
  await panel.getByText(new RegExp(`#${id} · báo lúc`)).waitFor();
};
await pick("SC-0127");
await panel.getByRole("button", { name: "Chấp nhận" }).click();
await panel.getByText(/Đã xác nhận bởi Phòng Quản trị/).waitFor();
step("QL chấp nhận phân loại SC-0127");
await pick("SC-0122");
await panel.getByRole("button", { name: "Sửa phân loại" }).click();
await panel.getByLabel("Mức ưu tiên").selectOption("HIGH");
await panel.getByRole("button", { name: "Lưu phân loại" }).click();
await panel.getByRole("alert").filter({ hasText: /Hạn SLA mới .* đã qua/ }).waitFor();
step("Nâng mức làm hạn rơi vào quá khứ → cảnh báo trước khi lưu");
await ql.screenshot({ path: "/tmp/a6-reclassify-warn.png" });
await panel.getByRole("button", { name: "Vẫn lưu" }).click();
await panel.getByText(/Đã sửa bởi Phòng Quản trị/).waitFor();
await panel.getByText(/Phòng Quản trị sửa phân loại/).first().waitFor().catch(() => {});
step("QL sửa phân loại SC-0122 → Cao (nguồn: quản lý sửa)");

// Chuyển cấp thủ công (FR-SLA-08): SC-0127 lên bậc 1, lý do bắt buộc
await pick("SC-0127");
await panel.getByRole("button", { name: "Chuyển cấp" }).click();
await panel.getByRole("button", { name: "Xác nhận chuyển cấp" }).click();
await panel.getByText("Lý do cần ít nhất 5 ký tự").waitFor();
await panel.getByLabel(/lý do/).fill("Ảnh hưởng buổi bảo vệ đồ án chiều nay");
await panel.getByRole("button", { name: "Xác nhận chuyển cấp" }).click();
await panel.getByText("Đã chuyển cấp xử lý khẩn (Quản trị viên)").waitFor();
step("QL chuyển cấp SC-0127 lên bậc 1 (trưởng tổ), có lý do");

// Xuất danh sách đang lọc ra CSV
const [dl] = await Promise.all([ql.waitForEvent("download"), ql.getByRole("button", { name: "Xuất báo cáo" }).click()]);
const csv = await (await import("node:fs/promises")).readFile(await dl.path(), "utf8");
if (!csv.startsWith("\uFEFF\"Mã\"") || !csv.includes("SC-0127")) throw new Error("CSV xuất ra sai định dạng");
step(`Xuất báo cáo: ${dl.suggestedFilename()} (${csv.trim().split("\r\n").length - 1} sự cố)`);

await ql.goto(W + "/admin/audit");
await ql.getByText("Phát cảnh báo khẩn").first().waitFor();
step("Nhật ký có dòng 'Phát cảnh báo khẩn'");
await ql.getByText("Sửa phân loại").first().waitFor();
await ql.getByText("Xác nhận phân loại").first().waitFor();
await ql.getByText("Chuyển cấp thủ công").first().waitFor();
step("Nhật ký có dòng 'Sửa phân loại', 'Xác nhận phân loại', 'Chuyển cấp thủ công'");
await ql.screenshot({ path: "/tmp/a4-audit.png" });

await ql.goto(W + "/admin/sla");
const workSwitch = ql.getByRole("switch", { name: "Chỉ tính giờ làm việc" });
await ql.getByRole("button", { name: "Giảm thời hạn Trung bình" }).click();
if ((await workSwitch.getAttribute("aria-checked")) !== "false") throw new Error("Mặc định phải tính 24/7");
await workSwitch.click();
await ql.getByRole("button", { name: "Lưu cấu hình" }).click();
await ql.getByRole("button", { name: "Đã lưu" }).waitFor();
await ql.reload();
  await ql.getByText(/^(30 phút|4 giờ)$/).first().waitFor();
const med = await ql.getByRole("button", { name: "Giảm thời hạn Trung bình" }).locator("xpath=following-sibling::b[1]").innerText();
step(`SLA Trung bình sau khi lưu và tải lại: ${med}`);
await ql.waitForFunction(() => document.querySelector('[role="switch"]')?.getAttribute("aria-checked") === "true");
const gv = (await (await fetch("http://localhost:4000/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "tung_gv01@dau.edu.vn", password: "demo1234" }) })).json()).accessToken;
const low = await (await fetch("http://localhost:4000/incidents", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${gv}`, "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ title: "Ghế gãy", description: "Ghế cuối lớp bị gãy chân", roomCode: "P.509", photos: 1 }) })).json();
const spanH = (Date.parse(low.incident.slaDeadline) - Date.parse(low.incident.createdAt)) / 3_600_000;
if (low.incident.priority !== "LOW" || spanH <= 72) throw new Error(`Hạn theo giờ làm việc phải dài hơn 72 giờ đồng hồ, được ${spanH.toFixed(1)}`);
step(`Bật "chỉ tính giờ làm việc" → sự cố Thấp mới có hạn sau ${spanH.toFixed(0)} giờ đồng hồ (72 giờ làm việc)`);
await ql.getByRole("button", { name: "Sửa danh mục Nội thất & vệ sinh" }).click();
const catForm = ql.getByRole("form", { name: "Sửa danh mục Nội thất & vệ sinh" });
await catForm.getByLabel(/Từ khoá luật dự phòng/).fill("");
await catForm.getByRole("button", { name: "Lưu danh mục" }).click();
await catForm.getByText("Cần ít nhất 1 từ khoá").waitFor();
await catForm.getByLabel(/Từ khoá luật dự phòng/).fill("bàn, ghế, cửa, Rèm  che, rèm che");
await catForm.getByRole("button", { name: "Lưu danh mục" }).click();
await ql.getByRole("status").filter({ hasText: "Đã lưu danh mục" }).waitFor();
await ql.reload();
await ql.getByRole("cell", { name: "bàn, ghế, cửa, rèm che" }).waitFor();
step("Sửa từ khoá danh mục Nội thất & vệ sinh → chuẩn hoá, còn sau khi tải lại");
await ql.goto(W + "/admin/users");
await ql.getByText(/9 tài khoản/).waitFor();
step("Tài khoản: 9 tài khoản từ API");
await ql.getByRole("button", { name: "Thêm tài khoản" }).click();
const uf = ql.getByRole("form", { name: "Thêm tài khoản" });
await uf.getByRole("button", { name: "Tạo tài khoản" }).click();
await uf.getByText("Họ tên cần ít nhất 2 ký tự").waitFor();
await uf.getByLabel("Họ tên").fill("Lý Thị Mai");
await uf.getByLabel("Email").fill("mai_240001@dau.edu.vn");
await uf.getByLabel(/Đơn vị/).fill("Lớp 24KT1 · Khoa Kiến trúc");
await uf.getByRole("button", { name: "Tạo tài khoản" }).click();
const pw = await ql.getByRole("status").locator("code").innerText();
await ql.getByText(/10 tài khoản/).waitFor();
step(`Thêm tài khoản SV → mật khẩu tạm ${pw.length} ký tự, danh sách còn 10`);
const loginAs = (password) => fetch("http://localhost:4000/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "mai_240001@dau.edu.vn", password }) });
if ((await loginAs(pw)).status !== 200) throw new Error("Mật khẩu tạm không đăng nhập được");
await ql.getByRole("button", { name: "Đóng" }).click();
await ql.getByRole("button", { name: "Khoá tài khoản Lý Thị Mai" }).click();
await ql.getByRole("button", { name: "Mở khoá tài khoản Lý Thị Mai" }).waitFor();
if ((await loginAs(pw)).status !== 401) throw new Error("Tài khoản đã khoá vẫn đăng nhập được");
await ql.getByRole("button", { name: "Khoá tài khoản Trần Văn B" }).click();
await ql.getByRole("alert").filter({ hasText: "phân công lại trước khi khoá" }).waitFor();
if (await ql.getByRole("button", { name: "Khoá tài khoản Phòng Quản trị" }).count()) throw new Error("QL tự khoá được mình");
step("Khoá tài khoản mới → không đăng nhập được; KTV còn việc → bị chặn; không có nút tự khoá");
await ql.goto(W + "/admin/audit");
await ql.getByText("Thêm tài khoản").first().waitFor();
await ql.getByText("Khoá tài khoản").first().waitFor();
step("Nhật ký có 'Thêm tài khoản', 'Khoá tài khoản'");
await ql.goto(W + "/admin/users");
await ql.screenshot({ path: "/tmp/a5-users.png" });
console.log("errors:", errors.length ? errors : "không có");
await b.close();
