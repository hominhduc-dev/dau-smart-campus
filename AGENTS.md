# AGENTS.md – DAU Smart Campus

Hướng dẫn chung cho mọi AI coding agent (Codex, Claude Code, Antigravity/Gemini, Cursor…).
File này là **nguồn chuẩn duy nhất**. File riêng của từng agent (`CLAUDE.md`, `.agents/rules/*`) chỉ bổ sung, không lặp lại hay mâu thuẫn với file này.

## 1. Dự án

Đề tài **Xây dựng Hệ thống quản lí và tối ưu vận hành trường Đại học** (DAU Smart Campus, áp dụng cho Trường Đại học Kiến trúc Đà Nẵng – DAU) – đồ án tốt nghiệp, **một người làm, hạn dưới 3 tháng**.
Luận điểm chính khi bảo vệ: **realtime và độ tin cậy** (kiến trúc hướng sự kiện, outbox, idempotency, offline) + thuật toán điều phối chấm điểm có trọng số.

Trạng thái hiện tại: giao diện `apps/web` chạy bằng dữ liệu giả lập, PWA offline chạy thật với endpoint giả lập `app/api/incidents` (D10). Backend `apps/api` (NestJS 12 + Drizzle + PostgreSQL) đã có lõi sự cố, điều phối, outbox, Socket.IO. Web chạy hai chế độ (D14): không đặt `NEXT_PUBLIC_API_URL` → dữ liệu giả lập; đặt → API thật qua `lib/api.ts`, `lib/remote.ts`, `lib/realtime.ts`. Xem việc đang làm ở `.agents/TASKS.md`.

Yêu cầu đánh mã và trạng thái hiện thực: `docs/srs.md`. Kiến trúc, luồng, ERD, API, sự kiện: `docs/system-design.md`. Sửa hành vi thì cập nhật hai file này trong cùng commit.

**Trong phạm vi:** QR phòng/thiết bị, báo sự cố, AI phân loại + luật dự phòng, vòng đời sự cố + SLA + chuyển cấp, điều phối nhân viên, chat theo sự cố, thông báo theo khu vực, cảnh báo khẩn, dashboard, audit log.
**Ngoài phạm vi:** điểm danh, đặt phòng, sự kiện, trợ lý AI chat, đồ thất lạc – chỉ có giao diện trình diễn (D07), không nối backend; học phí, tín chỉ, điểm số – không làm.

## 2. Lệnh

Chạy từ gốc repo. Yêu cầu Node 20+, pnpm 10.

| Việc | Lệnh |
| --- | --- |
| Cài đặt | `pnpm install` |
| Chạy cả hệ thống | `pnpm dev` – Redis + tsc watch + API (tự khởi động lại khi sửa) + web dev, Ctrl+C tắt. `pnpm demo` – build production API & web một lần rồi chạy `dist/main.js` + `next start`, mở trình duyệt (`pnpm demo:fast` bỏ qua build nếu đã build sẵn, `scripts/dev.mjs`) |
| Chạy dev | `pnpm dev:web` (http://localhost:3000) |
| Sinh type route | `pnpm --filter web exec next typegen` |
| Kiểm tra kiểu | `pnpm --filter web exec tsc --noEmit` |
| Lint | `pnpm --filter web exec eslint src` |
| Build | `pnpm build:web` |
| API: chạy dev | `pnpm dev:api` (http://localhost:4000, cần `apps/api/.env`) |
| API: migration / seed | `pnpm db:migrate` · `pnpm db:seed` · sinh migration mới: `pnpm --filter api db:generate` |
| API: kiểm tra | `pnpm --filter api typecheck` · `pnpm test:api` (cần DB `dau_campus_test`) |
| RQ3: chạy / test | `pnpm bench:rq3` (ghi `bench/rq3/results/`) · `pnpm test:rq3` |

**Kiểm tra trước khi báo xong:** web: typegen → tsc → eslint → build; API: typecheck → test → build. Không lỗi mới được báo xong. Không báo “đã xong” khi chưa chạy.

## 3. Cấu trúc

```
apps/api/
  src/db/       schema.ts (Drizzle – nguồn chuẩn của mô hình dữ liệu) · migrate · seed
  src/domain/   lifecycle · classify · dispatch – hàm thuần, có unit test
  src/<module>/ auth · incidents · rooms · realtime · health (NestJS 12, ESM: import tương đối phải có đuôi .js)
  drizzle/      migration SQL sinh bởi drizzle-kit – không sửa tay
  test/         vitest: domain + e2e trên PostgreSQL thật
apps/web/src/
  app/          route App Router; page.tsx là server component mỏng, logic ở *-view.tsx ("use client")
  components/   ui/ (primitives), mobile/ (shell, tab bar), admin/ (shell), floor-plan, incident-bits
  lib/          types · mock-data · store (Zustand) · api · remote · realtime · offline-queue · ai · dispatch · floorplan · labels
docs/           srs.md (yêu cầu FR/NFR có mã + trạng thái) · system-design.md (kiến trúc, sơ đồ, ERD, API, sự kiện)
                design-system.md, design-tokens.json, screenshots/
                bao-cao-do-an-tot-nghiep.docx (nguồn chuẩn báo cáo) · .pdf (bản in) · report.md (bản chữ) – cách viết: .agents/rules/report-writing.md
.agents/        phối hợp giữa các agent: TASKS, HANDOFF, DECISIONS, rules/, workflows/
```

## 4. Next.js 16 – quy tắc bắt buộc

Bản Next.js trong repo khác dữ liệu huấn luyện của bạn. **Đọc `apps/web/node_modules/next/dist/docs/` trước khi dùng API lạ.** `cacheComponents` và `partialPrefetching` đang bật.

- Route động phải có `generateStaticParams` trả về **ít nhất 1** tham số; `params` là `Promise` – dùng `await params`.
- Dùng type toàn cục `PageProps<"/route/[id]">`, `LayoutProps<"/">` (sinh bởi `next typegen`).
- **Không** gọi `usePathname`, `useParams`, `useSearchParams` trong component dùng chung. Trang tự truyền prop `active` cho thanh điều hướng. Cần search param thì đổi thành dynamic segment.
- **Không** gọi `Date.now()`, `new Date()`, `Math.random()` khi render. Đồng hồ chỉ chạy trong `useEffect`.
- Không export `runtime`. Không thêm `next/font/google` (font nạp qua `@fontsource`).
- `turbopack.root` trỏ về gốc monorepo – không xoá.

## 5. Quy ước code

**API (`apps/api`):**
- Mọi thay đổi dữ liệu nghiệp vụ + `outbox_events` + `audit_logs` nằm trong **cùng một** `db.transaction`. Không phát Socket.IO trực tiếp từ service – để `OutboxRelay` phát.
- Route ghi tạo tài nguyên phải hỗ trợ `Idempotency-Key`. Đổi trạng thái phải đi qua `domain/lifecycle.ts`.
- Validate input bằng zod qua `@Body({ schema })` / `@Param(name, { schema })` (Standard Schema của Nest 12).
- Sửa schema → `pnpm --filter api db:generate` → commit file SQL trong `drizzle/`.

**Web (`apps/web`):**
- TypeScript strict, không `any`. Domain types ở `lib/types.ts` (sau chuyển sang `packages/shared-types`).
- **Zustand:** selector không được trả về mảng/đối tượng mới (`s.items.filter(...)` gây vòng lặp render). Lấy dữ liệu gốc rồi lọc trong component, hoặc dùng `useShallow`.
- Mỗi action trong `lib/store.ts` tương ứng một API/domain event – ghi chú `/** POST /... → event.name */` phía trên.
- Form: React Hook Form + Zod; dùng `useWatch`, không dùng `watch()` (React Compiler bỏ qua component).
- Không `useMemo`/`useCallback` thủ công trừ khi đo được lợi ích – React Compiler lo việc này.
- Thêm dependency: chỉ khi thật cần, ghi lý do vào `.agents/DECISIONS.md`.

## 6. Giao diện

Nguồn chuẩn: `docs/design-system.md`. Tóm tắt phải nhớ:

- Dùng token Tailwind (`bg-brand`, `text-muted`, `rounded-card`…), **không** viết mã màu hex mới. Token mới phải thêm vào cả `globals.css` và `docs/design-tokens.json`.
- Nghĩa màu cố định: brand = hành động · accent (cam) = báo sự cố · danger = khẩn cấp/quá hạn · success = hoàn thành/KTV · violet = AI/phân công.
- `text-subtle` chỉ cho icon/placeholder (tương phản 3:1).
- Phần tử bấm được là `<button>`/`<a>`, vùng chạm ≥ 44 px, nút chỉ có icon phải có `aria-label`.
- Văn bản giao diện bằng **tiếng Việt có dấu**; số thập phân dùng dấu phẩy (`0,86`).
- Không dùng emoji trong giao diện. Icon: `lucide-react`.

## 7. Miền nghiệp vụ

- Vòng đời: `NEW → ASSIGNED → ACCEPTED → IN_PROGRESS (→ ON_HOLD) → AWAITING_CONFIRMATION → RESOLVED`; `OVERDUE` do SLA engine đặt.
- SLA mặc định: EMERGENCY 30 phút · HIGH 4 giờ · MEDIUM 24 giờ · LOW 72 giờ.
- Điều phối: `Điểm = 0,35·Chuyên môn + 0,25·(1 − Tải) + 0,20·Khoảng cách + 0,20·Tốc độ` (`lib/dispatch.ts`). Đổi trọng số phải ghi vào DECISIONS vì ảnh hưởng RQ3.
- Mã phòng theo sơ đồ thật: `P.302`… (`lib/floorplan.ts`). Không dùng “A302/Nhà A”.
- AI chỉ **đề xuất**; cảnh báo khẩn luôn cần người có thẩm quyền xác nhận.

## 8. Git

- Nhánh: `<agent>/<loại>/<mô-tả-ngắn>`, ví dụ `codex/feat/admin-sla`, `claude/fix/map-entry`. Không commit thẳng vào `main` khi làm song song.
- Commit theo Conventional Commits, mô tả tiếng Việt: `feat(web): thêm màn cấu hình SLA`.
- **Không** thêm `Co-Authored-By`, link phiên làm việc hay bất kỳ dòng ghi công AI nào vào commit hoặc PR.
- Không `push --force` lên `main`, không ký commit bằng khoá không phải của chủ repo.
- Không commit `.env*`, khoá API, MSSV, số điện thoại hay dữ liệu cá nhân thật (repo public).

## 9. Phối hợp giữa các agent

Nhiều agent có thể làm trên repo này ở các phiên khác nhau. Để không giẫm chân nhau:

1. **Đầu phiên:** đọc `.agents/HANDOFF.md` (phiên trước để lại gì) và `.agents/TASKS.md` (ai đang giữ việc gì). Chạy `git status` và `git log -5`.
2. **Nhận việc:** sửa dòng của task trong `TASKS.md`: điền `Agent`, `Nhánh`, đổi trạng thái sang `đang làm`. Chỉ nhận task có trạng thái `chờ`.
3. **Vùng file:** không sửa file nằm trong cột “Phạm vi file” của task đang do agent khác giữ. Cần sửa → ghi câu hỏi vào HANDOFF và chọn task khác.
4. **Quyết định kỹ thuật** (thêm thư viện, đổi cấu trúc, đổi token, đổi thuật toán): ghi 3–5 dòng vào `.agents/DECISIONS.md`.
5. **Cuối phiên:** chạy kiểm tra ở mục 2, cập nhật `TASKS.md`, rồi **thêm một mục mới lên đầu** `HANDOFF.md` theo mẫu có sẵn. Ghi rõ việc dở dang và lệnh để tiếp tục.

Quy trình chi tiết: `.agents/workflows/start-session.md` và `.agents/workflows/end-session.md`.

## 10. Phải hỏi chủ dự án trước khi

- Đổi stack, framework, cấu trúc monorepo hoặc phạm vi đồ án.
- Xoá file, xoá route, đổi tên route công khai.
- Đổi màu thương hiệu, token thiết kế, công thức điều phối.
- Thêm dịch vụ trả phí hoặc gửi dữ liệu ra bên ngoài.
- Viết lại lịch sử git đã đẩy lên remote.
