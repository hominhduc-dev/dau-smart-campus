/**
 * Đo tràn ngang mọi route ở nhiều khổ màn hình (chế độ demo, web chạy ở cổng 3000).
 * Chạy: node scripts/check-responsive.mjs · SIZES=360,768 SHOTS=1 để chụp ảnh vào /tmp.
 */
import { chromium } from "playwright";
const W = "http://localhost:3000";
const ROUTES = ["/", "/home", "/scan", "/rooms/p302", "/report/p302", "/offline", "/incidents", "/incidents/SC-0128", "/messages", "/notifications", "/emergency", "/profile", "/map",
  "/attendance", "/attendance/session", "/events", "/events/workshop-thiet-ke", "/booking", "/assistant", "/lost-found",
  "/tech", "/tech/SC-0128", "/tech/SC-0128/complete", "/tech/SC-0128/navigate", "/tech/maintenance",
  "/admin", "/admin/operations", "/admin/incidents", "/admin/dispatch", "/admin/facilities", "/admin/facilities/print", "/admin/alerts", "/admin/sla", "/admin/users", "/admin/audit", "/admin/maintenance", "/admin/bookings", "/admin/events"];
const SIZES = (process.env.SIZES ?? "360,768,1024,1440").split(",").map(Number);
const shots = process.env.SHOTS === "1";
const b = await chromium.launch();
const report = [];
for (const w of SIZES) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 780 : 900 } });
  const p = await ctx.newPage();
  for (const r of ROUTES) {
    await p.goto(W + r, { waitUntil: "networkidle" }).catch(() => {});
    await p.waitForTimeout(250);
    const res = await p.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const sw = document.documentElement.scrollWidth;
      const off = [];
      for (const el of document.querySelectorAll("body *")) {
        const rc = el.getBoundingClientRect();
        if (rc.width === 0) continue;
        // bỏ qua phần tử nằm trong vùng cuộn ngang có chủ ý
        let q = el.parentElement, scroller = false;
        while (q && q !== document.body) { const o = getComputedStyle(q).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") { scroller = true; break; } q = q.parentElement; }
        if (!scroller && rc.right > vw + 1) off.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} → ${Math.round(rc.right)}`);
      }
      return { vw, sw, off: off.slice(0, 4), n: off.length };
    });
    const bad = res.sw > res.vw + 1 || res.n > 0;
    if (bad) report.push(`${w}px ${r}: scrollWidth ${res.sw}/${res.vw}, ${res.n} phần tử tràn\n    ${res.off.join("\n    ")}`);
    if (shots) await p.screenshot({ path: `/tmp/${w}${r.replaceAll("/", "_") || "_root"}.png`, fullPage: false });
  }
  await ctx.close();
}
console.log(report.length ? report.join("\n") : "Không có màn nào tràn ngang");
await b.close();
