# VPP Store – Website bán văn phòng phẩm trực tuyến

Bài tập lớn Lập trình Web Java. React (Vite) + Spring Boot + Spring AI (Gemini, RAG) + MariaDB.

## Chạy nhanh

**Yêu cầu:** JDK 21, Node.js 20+, **MariaDB đang chạy** (cổng 3306). Dự án chỉ dùng MariaDB.

```powershell
# 0) Cấu hình: copy backend\.env.example thành backend\.env rồi điền DB_PASSWORD (mật khẩu root MariaDB).
#    Tùy chọn: GEMINI_API_KEY (chatbot AI), MAIL_USERNAME + MAIL_PASSWORD (gửi email)
cd backend
copy .env.example .env

# 1) Tạo database + bảng + dữ liệu mẫu (PowerShell không dùng được "mysql < file", phải dùng "source")
cd ..
mysql -u root -p --default-character-set=utf8mb4 -e "source database/schema.sql"
mysql -u root -p --default-character-set=utf8mb4 stationery -e "source database/seed.sql"
# Muốn đưa dữ liệu về như ban đầu: chạy  mysql -u root -p -e "DROP DATABASE IF EXISTS stationery"  rồi chạy lại 2 lệnh trên.
# Nếu "mysql" không có trong PATH, dùng đường dẫn đầy đủ tới mysql.exe / mariadb.exe trong thư mục bin của MariaDB.

# 2) Backend (cổng 8080)
cd backend
.\mvnw.cmd spring-boot:run     # hoặc chạy BackendApplication trong IntelliJ (Working directory = thư mục backend)

# 3) Frontend (cổng 5173) – gọi backend thật qua proxy /api
cd frontend
npm install
npm run dev
```

Mở http://localhost:5173.

> `mvnw test` cũng cần MariaDB đang chạy và đã nạp dữ liệu mẫu.

### Biết chức năng nào chưa làm xong
Với backend đang chạy:
```powershell
node scripts/check-api.mjs
```
Script đăng nhập admin + khách rồi thử từng endpoint trong `docs/api-contract.md` (chỉ gửi dữ liệu không hợp lệ/id không tồn tại nên không làm hỏng dữ liệu).
Kết quả `[OK]` đã có, `[THIEU]` chưa viết, `[LOI]` có nhưng trả 5xx hoặc sai phân quyền.
Thêm `--strict` để script thoát mã 1 khi còn thiếu/lỗi.
FE cũng báo `API chưa có ở backend: GET /api/...` (console/thông báo) khi gọi endpoint chưa được viết.

- **Không có `GEMINI_API_KEY`**: app vẫn chạy, chatbox tự chuyển sang chế độ "tìm kiếm nhanh" (huy hiệu vàng). Có key: chế độ "AI" (huy hiệu xanh) – Gemini + RAG.
- **Tài khoản demo** (nhập tay ở trang đăng nhập):
  - Admin: `admin@vpp.vn` / `Admin@123`
  - Khách: `an@gmail.com` / `Customer@123` (hoặc `binh@gmail.com`)
- **Đổi tài khoản/URL MariaDB** (mặc định `root`, `jdbc:mariadb://localhost:3306/stationery`): đặt `DB_USERNAME`, `DB_PASSWORD`, `DB_URL` trong `backend/.env`.
  `ddl-auto=update`: Hibernate tự thêm bảng/cột thiếu (vd. `tracking_events`) nhưng **không nạp dữ liệu mẫu**.
- **Gửi email** (Gmail): bật xác minh 2 bước, tạo *App Password* tại https://myaccount.google.com/apppasswords rồi đặt `MAIL_USERNAME`, `MAIL_PASSWORD` trong `backend/.env`.
  Chưa đặt thì app vẫn chạy bình thường, chỉ ghi log "Chưa cấu hình mail".

Mọi endpoint/JSON được quy định trong **[`docs/api-contract.md`](docs/api-contract.md)**. Ảnh sản phẩm là SVG tĩnh trong `frontend/public/products/`; ảnh trang chủ (Unsplash) lưu sẵn trong `frontend/public/images/` để demo không cần mạng.

## Phân vai (đã làm / việc còn lại)

| Phần | Trạng thái |
|---|---|
| FE toàn bộ: Guest/Customer/Admin, phân quyền route (403), giỏ, thanh toán, lịch sử đơn, CRUD admin | ✅ Xong (giao diện) |
| Chatbox AI (Spring AI + Gemini + RAG + fallback) – `service/chatbot/` | ✅ Xong |
| DB (6 bảng) + dữ liệu mẫu, entity/repository, API sản phẩm & loại công khai | ✅ Xong |
| **Auth + Security**: đăng ký, đăng nhập/đăng xuất/me, `GET/PUT /api/users/me`, Spring Security (session cookie) + BCrypt + phân quyền `/api/admin/**`, `/api/orders/**`, `/api/users/me` | ✅ Xong |
| **Dashboard admin** `GET /api/admin/dashboard` | ✅ Xong |
| **Email** (`service/MailService`, `listener/MailListener`): chào mừng khi đăng ký (nghe `UserRegisteredEvent`) + xác nhận đơn hàng (nghe `OrderPlacedEvent`), gửi nền sau khi commit | ✅ Xong (đơn hàng: Checkout cần phát `OrderPlacedEvent`) |
| **User Tracking** (`service/TrackingService`): `POST /api/tracking` (công khai) + `GET /api/admin/tracking/summary\|events`, `POST .../demo`, `DELETE /api/admin/tracking`; trang **Admin → Hành vi người dùng** đọc dữ liệu từ DB | ✅ Xong |
| **Giỏ hàng** HttpSession (`/api/cart/**`) | ⬜ Thành viên |
| **Đặt hàng**: checkout `@Transactional`, lịch sử đơn (`/api/orders/**`), phát `OrderPlacedEvent` | ⬜ Thành viên |
| **Admin API**: sản phẩm, loại, tài khoản, đơn hàng (`/api/admin/**`) và các điều kiện xóa | ⬜ Thành viên |
| Gọi `ProductIndexer.reindexAsync()` sau khi thêm/sửa/xóa/ẩn sản phẩm (để chatbot cập nhật) | ⬜ Người làm Admin sản phẩm |

Gợi ý cách chia còn lại: (1) Giỏ hàng + Checkout + đơn của tôi, (2) Admin sản phẩm/loại, (3) Admin đơn hàng, (4) Admin tài khoản.
Mỗi người đối chiếu bảng endpoint tương ứng trong `docs/api-contract.md` và dùng `node scripts/check-api.mjs` để kiểm tra.

## Dành cho thành viên viết API còn lại (đã có sẵn)

- **Phân quyền đã cấu hình ở `config/SecurityConfig`**: `/api/admin/**` chỉ ADMIN; `/api/orders/**`, `/api/users/me` cần đăng nhập; còn lại công khai.
  Chỉ cần tạo controller đúng đường dẫn là được bảo vệ, **không cần tự kiểm tra role**. 401/403 trả JSON `{message}`.
- **Lấy người đang đăng nhập**: inject `security/CurrentUser` → `currentUser.requireId()` hoặc `requireEntity()` (không bao giờ tin userId do client gửi).
- **Trả lỗi**: `throw new ApiException(HttpStatus.CONFLICT, "Thông báo")` hoặc `ApiException.field(status, "tenTruong", "Thông báo")` → FE nhận `{message, errors}`.
  Dữ liệu `@Valid @RequestBody` sai tự trả 400 đúng định dạng.
- **DTO dùng chung** (`dto/`): `UserDto`, `OrderDto` (`OrderDto.from(order, withCustomer)` – gọi trong `@Transactional`, vì `open-in-view=false`).
- **Repository dùng chung**: `OrderRepository` đã có vài truy vấn cho dashboard; được thêm phương thức mới, không sửa/xóa phương thức cũ.
- **Email xác nhận đơn**: trong `@Transactional` của checkout, sau khi lưu đơn gọi
  `events.publishEvent(new OrderPlacedEvent(order.getId(), order.getOrderCode(), user.getEmail(), order.getRecipientName(), order.getTotalAmount()))`
  (`ApplicationEventPublisher`). `MailListener` sẽ gửi mail sau khi commit; gửi lỗi không làm hỏng đơn hàng.
- **Đặt code đúng lớp**: controller chỉ nhận request và gọi service (`controller/`), nghiệp vụ và `@Transactional` ở `service/`, truy vấn ở `repository/`, dữ liệu trả về ở `dto/`. Mẫu tham khảo: `CatalogController` + `CatalogService`.
- Tài khoản demo: `admin@vpp.vn / Admin@123`, `an@gmail.com / Customer@123`.

## Cấu trúc

```
backend/   Spring Boot theo lớp MVC: controller, service, repository, entity, dto (và security, event, listener, exception, config)
frontend/  React + Vite + Tailwind (pages/customer, pages/admin, features/chatbot)
database/  schema.sql (tạo DB + 6 bảng), seed.sql (dữ liệu mẫu)
scripts/   check-api.mjs (liệt kê endpoint đã có / còn thiếu)
docs/      api-contract.md (hợp đồng API)
```

## Chatbox AI hoạt động thế nào (để thuyết trình)

1. Khi khởi động, `ProductIndexer` biến mỗi sản phẩm đang bán thành một `Document` → embedding (Gemini `gemini-embedding-001`) → `SimpleVectorStore` (lưu file `backend/data/vector-store.json`).
2. Người dùng hỏi → **Retrieval**: tìm top-K sản phẩm gần nghĩa nhất (`similaritySearch`).
3. **Augmentation**: ghép danh sách sản phẩm (tên, giá, tồn kho, mô tả) + lịch sử hội thoại vào prompt hệ thống.
4. **Generation**: Gemini (`gemini-3.5-flash`, đổi bằng `GEMINI_CHAT_MODEL`) trả lời tiếng Việt, chỉ dùng dữ liệu cửa hàng, kèm dòng `IDS:`; backend kiểm tra ID rồi trả về thẻ sản phẩm (xem / thêm vào giỏ ngay trong chat).
5. Nếu thiếu key hoặc Gemini lỗi → tự động fallback tìm kiếm từ khóa (không phân biệt dấu, hiểu "dưới 30k"); nếu backend tắt → FE tìm cục bộ.
