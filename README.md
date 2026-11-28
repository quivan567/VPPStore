# VPP Store – Website bán văn phòng phẩm trực tuyến

Bài tập lớn Lập trình Web Java. React (Vite) + Spring Boot + Spring AI (Gemini, RAG) + **MariaDB** (nghiệp vụ) + **PostgreSQL/pgvector** (embedding chatbot).

## Chạy nhanh

**Yêu cầu:** JDK 21, Node.js 20+, **MariaDB** (cổng 3306) + **PostgreSQL** có extension **pgvector** (cổng 5432).

```powershell
# 0) Cấu hình: copy backend\.env.example thành backend\.env
#    Bắt buộc: DB_PASSWORD (MariaDB), PG_PASSWORD (PostgreSQL)
#    Tùy chọn: GEMINI_API_KEY (chatbot AI), MAIL_USERNAME + MAIL_PASSWORD (gửi email)
cd backend
copy .env.example .env

# 1) MariaDB — nghiệp vụ
cd ..
mysql -u root -p --default-character-set=utf8mb4 -e "source database/schema.sql"
mysql -u root -p --default-character-set=utf8mb4 stationery -e "source database/seed.sql"
# Muốn đưa dữ liệu về như ban đầu: DROP DATABASE stationery rồi chạy lại 2 lệnh trên.

# 1b) PostgreSQL — vector chatbot (máy này: D:\postgre\bin)
#     Cần cài extension pgvector vào PostgreSQL trước (Windows không có sẵn trong installer).
#     Cách nhanh: Docker `pgvector/pgvector`, hoặc build/copy vector.dll vào D:\postgre\lib + share\extension
#     rồi restart service postgresql-x64-17.
& "D:\postgre\bin\psql.exe" -U postgres -d postgres -c "CREATE DATABASE stationery_vector;"
& "D:\postgre\bin\psql.exe" -U postgres -d stationery_vector -f database\pgvector-extensions.sql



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
  > Máy có cài **cả MySQL và MariaDB** (hay gặp trên macOS: MySQL chiếm 3306, MariaDB Homebrew chạy 3307): `jdbc:mariadb://` chỉ là tên driver, app sẽ vào server đang nghe ở cổng ghi trong URL.
  > Lỗi `You have an error in your SQL syntax ... near 'if exists ...'` khi khởi động = app đang nối nhầm vào **MySQL** → đổi `DB_URL` sang đúng cổng MariaDB (vd. `jdbc:mariadb://localhost:3307/stationery`). Kiểm tra: `SELECT VERSION();` phải ra `...-MariaDB`.
- **PostgreSQL/pgvector** (mặc định `postgres`, `jdbc:postgresql://localhost:5432/stationery_vector`): đặt `PG_USERNAME`, `PG_PASSWORD`, `PG_URL` trong `backend/.env`. Cần extension `vector` (file `database/pgvector-extensions.sql`). Bảng `vector_store` do Spring AI tạo khi start.

- **Gửi email** (Gmail): bật xác minh 2 bước, tạo *App Password* tại https://myaccount.google.com/apppasswords rồi đặt `MAIL_USERNAME`, `MAIL_PASSWORD` trong `backend/.env`.
  Chưa đặt thì app vẫn chạy bình thường, chỉ ghi log "Chưa cấu hình mail".

- **Thanh toán VNPay (sandbox)**: đăng ký tại https://sandbox.vnpayment.vn/devreg/ để nhận *TMN Code* + *Hash Secret*, đặt `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` trong `backend/.env` rồi khởi động lại backend.
  Chưa đặt thì trang thanh toán chỉ cho chọn COD. Thẻ test (ngân hàng NCB): `9704198526191432198`, tên `NGUYEN VAN A`, ngày phát hành `07/15`, OTP `123456`.
  Chạy local VNPay không gọi được IPN vào `localhost` nên trang `/payment/vnpay-return` cũng cập nhật đơn (đã kiểm chữ ký). Muốn test IPN: public backend bằng ngrok và khai báo URL `.../api/payments/vnpay/ipn` trên trang merchant sandbox.
  Chi tiết luồng, file liên quan và quy tắc khi sửa code: xem mục **[Thanh toán VNPay – dành cho thành viên](#thanh-toán-vnpay--dành-cho-thành-viên)**.

Mọi endpoint/JSON được quy định trong **[`docs/api-contract.md`](docs/api-contract.md)**. Ảnh sản phẩm là SVG tĩnh trong `frontend/public/products/`; ảnh trang chủ (Unsplash) lưu sẵn trong `frontend/public/images/` để demo không cần mạng.

## Phân vai (đã làm / việc còn lại)

| Phần | Trạng thái |
|---|---|
| FE toàn bộ: Guest/Customer/Admin, phân quyền route (403), giỏ, thanh toán, lịch sử đơn, CRUD admin | ✅ Xong (giao diện) |
| Chatbox AI (Spring AI + Gemini + RAG + fallback) – `chatbot/` | ✅ Xong |
| DB (6 bảng) + dữ liệu mẫu, entity/repository, API sản phẩm & loại công khai | ✅ Xong |
| **Auth + Security**: đăng ký, đăng nhập/đăng xuất/me, `GET/PUT /api/users/me`, Spring Security (session cookie) + BCrypt + phân quyền `/api/admin/**`, `/api/orders/**`, `/api/users/me` | ✅ Xong |
| **Dashboard admin** `GET /api/admin/dashboard` | ✅ Xong |
| **Email** (`mail/`): chào mừng khi đăng ký (nghe `UserRegisteredEvent`) + xác nhận đơn hàng (nghe `OrderPlacedEvent`), gửi nền sau khi commit | ✅ Xong (đơn hàng: Checkout cần phát `OrderPlacedEvent`) |
| **User Tracking** (`tracking/`): `POST /api/tracking` (công khai) + `GET /api/admin/tracking/summary\|events`, `POST .../demo`, `DELETE /api/admin/tracking`; trang **Admin → Hành vi người dùng** đọc dữ liệu từ DB | ✅ Xong |
| **Giỏ hàng** HttpSession (`/api/cart/**`) | ⬜ Thành viên |
| **Đặt hàng**: checkout `@Transactional`, lịch sử đơn (`/api/orders/**`), phát `OrderPlacedEvent` | ⬜ Thành viên |
| **Admin API**: sản phẩm, loại, tài khoản, đơn hàng (`/api/admin/**`) và các điều kiện xóa | ⬜ Thành viên |
| Gọi `ProductIndexer.reindexAsync()` sau khi thêm/sửa/xóa/ẩn sản phẩm (để chatbot cập nhật) | ⬜ Người làm Admin sản phẩm |
| **Thanh toán VNPay** (`payment/`): checkout chọn `COD`/`VNPAY`, tạo link thanh toán (HMAC-SHA512), xử lý return + IPN (kiểm chữ ký, số tiền, idempotent), bảng `payment_transactions`, tự hủy + hoàn kho đơn quá hạn, FE trang kết quả + nút "Thanh toán lại", admin chặn sửa số lượng đơn online | ✅ Xong (sandbox) – nhánh `feature/payment` |

Gợi ý cách chia còn lại: (1) Giỏ hàng + Checkout + đơn của tôi, (2) Admin sản phẩm/loại, (3) Admin đơn hàng, (4) Admin tài khoản.
Mỗi người đối chiếu bảng endpoint tương ứng trong `docs/api-contract.md` và dùng `node scripts/check-api.mjs` để kiểm tra.

## Dành cho thành viên viết API còn lại (đã có sẵn)

- **Phân quyền đã cấu hình ở `config/SecurityConfig`**: `/api/admin/**` chỉ ADMIN; `/api/orders/**`, `/api/users/me` cần đăng nhập; còn lại công khai.
  Chỉ cần tạo controller đúng đường dẫn là được bảo vệ, **không cần tự kiểm tra role**. 401/403 trả JSON `{message}`.
- **Lấy người đang đăng nhập**: inject `auth/CurrentUser` → `currentUser.requireId()` hoặc `requireEntity()` (không bao giờ tin userId do client gửi).
- **Trả lỗi**: `throw new ApiException(HttpStatus.CONFLICT, "Thông báo")` hoặc `ApiException.field(status, "tenTruong", "Thông báo")` → FE nhận `{message, errors}`.
  Dữ liệu `@Valid @RequestBody` sai tự trả 400 đúng định dạng.
- **DTO dùng chung** (`dto/`): `UserDto`, `OrderDto` (`OrderDto.from(order, withCustomer)` – gọi trong `@Transactional`, vì `open-in-view=false`).
- **Repository dùng chung**: `OrderRepository` đã có vài truy vấn cho dashboard; được thêm phương thức mới, không sửa/xóa phương thức cũ.
- **Email xác nhận đơn**: trong `@Transactional` của checkout, sau khi lưu đơn gọi
  `events.publishEvent(new OrderPlacedEvent(order.getId(), order.getOrderCode(), user.getEmail(), order.getRecipientName(), order.getTotalAmount()))`
  (`ApplicationEventPublisher`). `MailListener` sẽ gửi mail sau khi commit; gửi lỗi không làm hỏng đơn hàng.
- Tài khoản demo: `admin@vpp.vn / Admin@123`, `an@gmail.com / Customer@123`.

## Thanh toán VNPay – dành cho thành viên

Đặc tả endpoint/JSON: [`docs/api-contract.md` mục 4b](docs/api-contract.md). Phần dưới là luồng xử lý và những điều cần biết khi sửa code liên quan.

### Luồng

```
Checkout (paymentMethod=VNPAY)  → đơn PENDING + UNPAID, đã trừ kho, phát OrderPlacedEvent
  → FE POST /api/payments/vnpay/create {orderId}  → {paymentUrl, txnRef}   (tạo 1 dòng payment_transactions PENDING)
  → trình duyệt sang cổng VNPay sandbox (trang có chữ "(Test)" là của VNPay, không sửa được)
  → VNPay trả khách về FE /payment/vnpay-return?vnp_...  → FE gọi GET /api/payments/vnpay/return  → hiện kết quả
  → (song song) VNPay gọi server-to-server GET /api/payments/vnpay/ipn
  → thành công: payment_transactions SUCCESS, orders.payment_status = PAID   |  thất bại: FAILED, đơn vẫn UNPAID (khách bấm "Thanh toán lại")
Quá app.vnpay.hold-minutes (30') vẫn UNPAID → PaymentExpiryJob hủy đơn + hoàn kho + ghi order_status_logs
```

- **Return và IPN dùng chung một hàm xử lý** (`VnPayService.process`): kiểm chữ ký → tìm giao dịch theo `vnp_TxnRef` (khóa dòng) → kiểm số tiền → chỉ cập nhật nếu giao dịch còn `PENDING`. Cái nào đến trước thì xử lý, cái đến sau chỉ đọc lại kết quả, nên **không bị cộng trùng**.
- Mỗi lần bấm thanh toán (kể cả "Thanh toán lại") tạo một `txnRef` mới. Một đơn có thể có nhiều dòng `payment_transactions`, nhưng chỉ một dòng `SUCCESS`.
- `/return` và `/ipn` để công khai vì VNPay/khách gọi mà không có session, nhưng dữ liệu luôn được kiểm chữ ký HMAC bằng `hashSecret`. `/create` thì bắt buộc đăng nhập và chỉ cho đơn của chính mình.

### File liên quan

| Nơi | File | Vai trò |
|---|---|---|
| BE | `payment/VnPayService.java` | Tạo link, xử lý return/IPN, bảng mã lỗi `vnp_ResponseCode` → tiếng Việt |
| BE | `payment/VnPaySigner.java` | Sắp xếp + encode tham số, HMAC-SHA512, kiểm chữ ký (có test `VnPaySignerTest`) |
| BE | `payment/PaymentController.java` | 4 endpoint `/api/payments/**` |
| BE | `payment/PaymentExpiryJob.java` | `@Scheduled` mỗi 5 phút hủy đơn VNPay quá hạn |
| BE | `payment/VnPayProperties.java`, `PaymentConfiguration.java` | Cấu hình `app.vnpay.*`, bật scheduling |
| BE | `entity/PaymentMethod.java` (`COD`, `VNPAY`), `entity/PaymentStatus.java` (`UNPAID`, `PAID`), `entity/PaymentTransaction.java` | Kiểu dữ liệu |
| BE | `order/CheckoutRequest.java`, `order/OrderService.java` | Nhận `paymentMethod`; chặn `VNPAY` khi chưa cấu hình |
| BE | `admin/order/AdminOrderService.java` | Không cho sửa số lượng đơn online/đã thanh toán |
| DB | `database/schema.sql` – bảng `payment_transactions` | Lịch sử từng lần thanh toán |
| FE | `pages/customer/CheckoutPage.jsx` | Chọn phương thức (VNPay bị khóa khi `vnpayEnabled=false`), đặt xong thì chuyển sang VNPay |
| FE | `pages/customer/PaymentResultPage.jsx` (route `/payment/vnpay-return`) | Gửi query về BE, hiện kết quả |
| FE | `components/PayVnpayButton.jsx` | `redirectToVnpay()` + nút "Thanh toán lại" (trang kết quả, chi tiết đơn của khách) |
| FE | `api/index.js` → `paymentApi` | Gọi API payment |

### Cấu hình (`backend/.env`, không commit)

| Biến | Mặc định | Ghi chú |
|---|---|---|
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | trống | Trống = tắt VNPay, chỉ cho COD. Lấy từ email VNPay sau khi đăng ký sandbox |
| `VNPAY_RETURN_URL` | `http://localhost:5173/payment/vnpay-return` | Đổi nếu FE chạy cổng/domain khác |
| `VNPAY_PAY_URL` | URL sandbox | Chỉ đổi khi lên môi trường thật |
| `app.vnpay.expire-minutes` / `hold-minutes` / `expiry-check-ms` | 15 / 30 / 300000 | Trong `application.properties`. Luôn giữ `expire-minutes < hold-minutes` để link hết hạn trước khi đơn bị hủy |

Mỗi thành viên tự đăng ký tài khoản sandbox riêng hoặc dùng chung mã của nhóm (gửi riêng, **không** đưa lên Git).

### Cách test

1. Đặt `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` → restart backend → `GET /api/payments/config` trả `{"vnpayEnabled": true}`.
2. Đăng nhập khách (`an@gmail.com` / `Customer@123`) → thêm giỏ → Thanh toán → chọn **VNPay** → Đặt hàng.
3. Trên cổng VNPay chọn *Thẻ nội địa* → **NCB**, thẻ `9704198526191432198`, tên `NGUYEN VAN A`, ngày `07/15`, OTP `123456` → về trang kết quả "Thanh toán thành công", đơn hiện **Đã thanh toán**.
4. Test thất bại: bấm *Hủy giao dịch* trên VNPay → kết quả mã `24`, đơn vẫn `UNPAID`, có nút "Thanh toán lại".
5. Kiểm tra DB: `SELECT txn_ref, status, response_code FROM payment_transactions ORDER BY id DESC;`
6. Unit test chữ ký (không cần DB): `./mvnw test -Dtest=VnPaySignerTest`.

### Quy tắc khi làm phần liên quan

- **Không tự set `paymentStatus = PAID`** cho đơn VNPay ở chỗ khác. Trạng thái thanh toán VNPay chỉ đổi qua `VnPayService` sau khi kiểm chữ ký. Đơn COD được đánh dấu `PAID` khi admin chuyển sang `COMPLETED` (`AdminOrderService`).
  ⚠️ Hiện đoạn đó chưa phân biệt phương thức: admin chuyển một đơn **VNPAY chưa thanh toán** sang `COMPLETED` thì đơn cũng thành `PAID`. Người làm Admin đơn hàng nên chặn (chỉ set `PAID` khi `paymentMethod = COD`, hoặc không cho xác nhận/giao đơn VNPay còn `UNPAID`).
- **Admin đơn hàng:** đơn `VNPAY` đã `PAID` mà bị hủy thì phải hoàn tiền thủ công trên merchant portal VNPay (code chưa gọi API hoàn tiền). Log backend có cảnh báo `can hoan tien` nếu tiền về sau khi đơn đã bị hủy.
- **Không đổi số lượng/giá đơn online** sau khi đã tạo link: số tiền gửi VNPay sẽ lệch và bị từ chối với mã `04`.
- **Sửa checkout/giỏ hàng:** giữ nguyên thứ tự "trừ kho → lưu đơn → phát `OrderPlacedEvent`"; đơn `VNPAY` phải tạo ở trạng thái `PENDING` + `UNPAID`, nếu không `/create` sẽ trả 400.
- **Thêm phương thức mới** (MoMo, ZaloPay…): thêm giá trị vào `PaymentMethod`, sửa regex `^(COD|VNPAY)$` trong `CheckoutRequest`, tạo service riêng trong `payment/` theo mẫu `VnPayService` (ghi `payment_transactions` với `provider` tương ứng), rồi thêm lựa chọn ở `CheckoutPage.jsx`.
- **Muốn test IPN thật:** `ngrok http 8080`, khai báo `https://<ngrok>/api/payments/vnpay/ipn` trên trang merchant sandbox.
- Lỗi hay gặp: mã `97` (sai chữ ký) = sai `VNPAY_HASH_SECRET` hoặc có khoảng trắng thừa trong `.env`; nút VNPay bị mờ = chưa đặt mã hoặc chưa restart backend.

## Cấu trúc

```
backend/   Spring Boot (entity, repository, dto, auth, admin/dashboard, catalog, chatbot, mail, tracking, config)
frontend/  React + Vite + Tailwind (pages/customer, pages/admin, features/chatbot)
database/  schema.sql + seed.sql (MariaDB); pgvector-init.sql + pgvector-extensions.sql (Postgres)

scripts/   check-api.mjs (liệt kê endpoint đã có / còn thiếu)
docs/      api-contract.md; HuongDan_SpringAI_Chatbox.docx (chatbot + tracking chi tiết)
```

Hướng dẫn thuyết trình chi tiết (class, bước RAG/pgvector, User Tracking): **[`docs/HuongDan_SpringAI_Chatbox.docx`](docs/HuongDan_SpringAI_Chatbox.docx)**.

## Chatbox AI hoạt động thế nào (để thuyết trình)

1. Khi khởi động, `ProductIndexer` đọc SP từ **MariaDB** → `Document` → embedding Gemini (`gemini-embedding-001`, 1536 chiều) → lưu vào **PostgreSQL/pgvector** (bảng `vector_store`). Chữ ký `backend/data/pgvector.sig` tránh embed lại nếu catalog không đổi.
2. Người dùng hỏi → **Retrieval**: `similaritySearch` (cosine) lấy top-K trên pgvector.
3. **Augmentation**: ghép danh sách sản phẩm (tên, giá, tồn kho, mô tả) + lịch sử hội thoại vào prompt hệ thống.
4. **Generation**: Gemini (`gemini-3.5-flash`, đổi bằng `GEMINI_CHAT_MODEL`) trả lời tiếng Việt, chỉ dùng dữ liệu cửa hàng, kèm dòng `IDS:`; backend kiểm tra ID rồi trả về thẻ sản phẩm (xem / thêm vào giỏ ngay trong chat).
5. Nếu thiếu key hoặc Gemini/Postgres lỗi → tự động fallback tìm kiếm từ khóa (không phân biệt dấu, hiểu "dưới 30k"); nếu backend tắt → FE tìm cục bộ.
