/**
 * Kiểm thử đầu-cuối Cơ sở vật chất & QR (T18, FR-ROOM-04/05) ở chế độ API.
 * Chuẩn bị: pnpm db:seed, API ở :4000, web build với NEXT_PUBLIC_API_URL=http://localhost:4000 chạy ở :3000.
 * Luồng: QL thêm thiết bị vào WC 3.1 → đổi trạng thái (cảnh báo còn sự cố mở) → nhật ký → trang in đếm nhãn
 *        → SV quét QR thiết bị mới (/e/<mã>) → báo sự cố đúng phòng.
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
await ql.goto(W + "/admin/facilities");
await ql.getByText(/135 phòng và khu chức năng · \d+ thiết bị gắn QR · Dữ liệu trực tiếp từ hệ thống/).waitFor();
step("Màn Cơ sở vật chất: 135 phòng cố định, thiết bị từ API");
await ql.getByRole("cell", { name: "TB-P302-01", exact: true }).waitFor();
await ql.screenshot({ path: "/tmp/f1-facilities.png" });

// Thêm thiết bị vào WC 3.1 (phòng chỉ có trong sơ đồ, trước đây không có trong DB)
await ql.getByRole("button", { name: /^Tầng 3/ }).click();
await ql.getByRole("button", { name: /^WC 3\.1/ }).click();
await ql.getByText("Phòng này chưa có thiết bị gắn QR.").waitFor();
await ql.getByRole("button", { name: "Thêm vào WC 3.1" }).click();
await ql.getByLabel("Tên thiết bị").fill("Vòi rửa cảm ứng");
await ql.getByRole("button", { name: "Thêm thiết bị", exact: true }).last().click();
await ql.getByRole("status").filter({ hasText: "Đã thêm TB-WC-3-1-01" }).waitFor();
await ql.getByRole("cell", { name: "TB-WC-3-1-01", exact: true }).waitFor();
await ql.keyboard.press("Escape");
step("Thêm thiết bị → mã TB-WC-3-1-01 do server sinh, hiện ngay trong bảng");

// Đổi trạng thái máy chiếu P.302 sang Hoạt động khi còn sự cố mở → cảnh báo, "Vẫn lưu"
await ql.getByRole("navigation", { name: "Cây vị trí" }).getByRole("button", { name: /^P\.302/ }).click();
await ql.getByRole("button", { name: "Sửa TB-P302-01" }).first().click();
await ql.getByLabel("Trạng thái").selectOption("OK");
await ql.getByRole("button", { name: "Lưu thay đổi" }).click();
await ql.getByRole("alert").filter({ hasText: /còn sự cố đang mở/ }).waitFor();
step("Đặt 'Hoạt động' khi còn sự cố mở → cảnh báo trước khi lưu");
await ql.screenshot({ path: "/tmp/f2-open-incidents.png" });
await ql.getByRole("button", { name: "Vẫn lưu" }).click();
await ql.getByRole("status").filter({ hasText: "Đã cập nhật TB-P302-01" }).waitFor();
await ql.locator("tr", { hasText: "TB-P302-01" }).first().getByText("Hoạt động").waitFor();
step("Vẫn lưu → trạng thái Hoạt động");

await ql.goto(W + "/admin/audit");
await ql.getByText("Thêm thiết bị").first().waitFor();
await ql.getByText("Sửa thiết bị").first().waitFor();
step("Nhật ký có 'Thêm thiết bị' và 'Sửa thiết bị'");

// Trang in: tầng 3, phòng + thiết bị
await ql.goto(W + "/admin/facilities/print");
const sheet = ql.getByRole("list", { name: "Nhãn QR" });
await sheet.locator("li", { hasText: "TB-WC-3-1-01" }).waitFor();
const floor3 = await sheet.locator("li").count();
await ql.getByRole("radio", { name: "QR phòng" }).check();
const rooms3 = await sheet.locator("li").count();
step(`Trang in tầng 3: ${floor3} nhãn phòng + thiết bị, ${rooms3} nhãn phòng`);
if (rooms3 !== 22) throw new Error(`Tầng 3 có 22 ô phòng trên sơ đồ, thấy ${rooms3}`);
await ql.getByRole("button", { name: "Chọn tất cả" }).click();
const all = await sheet.locator("li").count();
if (all !== 135) throw new Error(`Cả toà phải có 135 nhãn phòng, thấy ${all}`);
step("Chọn tất cả tầng → 135 nhãn phòng");
await ql.getByRole("radio", { name: "Phòng + thiết bị" }).check();
await ql.getByRole("button", { name: "Bỏ chọn tất cả" }).click();
await ql.getByRole("checkbox", { name: "Tầng 3" }).check();
await ql.screenshot({ path: "/tmp/f3-print.png", fullPage: false });
await ql.emulateMedia({ media: "print" });
await ql.pdf({ path: "/tmp/f4-labels.pdf", format: "A4" }).catch(() => {});
await ql.emulateMedia({ media: "screen" });

// SV quét QR thiết bị mới: /e/<mã> → trang báo sự cố đúng phòng
const sv = await login("minhanh_230001@dau.edu.vn", "/home", true);
await sv.goto(W + "/e/TB-WC-3-1-01");
await sv.waitForURL("**/report/TB-WC-3-1-01");
await sv.getByText(/WC 3\.1 · Vòi rửa TB-WC-3-1-01/).waitFor();
step("SV mở QR thiết bị mới → trang báo sự cố tự điền WC 3.1");
await sv.screenshot({ path: "/tmp/f5-report-equipment.png" });
await sv.goto(W + "/r/wc-3-1");
await sv.waitForURL("**/rooms/wc-3-1");
await sv.getByRole("button", { name: "Danh sách thiết bị" }).click();
await sv.getByText("TB-WC-3-1-01").waitFor();
step("SV mở QR phòng WC 3.1 → trang phòng liệt kê thiết bị từ API");
await sv.goto(W + "/report/TB-KHONG-CO-99");
await sv.getByText("Không tìm thấy thiết bị TB-KHONG-CO-99").waitFor();
step("Mã thiết bị không tồn tại → thông báo, không lỗi trang");

await b.close();
if (errors.length) {
  console.error("Lỗi trang:", errors);
  process.exit(1);
}
console.log("OK – e2e Cơ sở vật chất & QR");
