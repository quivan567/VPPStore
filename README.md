# VPP Store – Website bán văn phòng phẩm trực tuyến

React (Vite) + Spring Boot + Spring AI (Gemini, RAG) + MariaDB (nghiệp vụ) + PostgreSQL/pgvector (embedding chatbot).

## Yêu cầu

- JDK 21
- Node.js 20+
- MariaDB, cổng 3306
- PostgreSQL 17, cổng 5432, đã cài extension pgvector (mục bên dưới)
- `mysql` và `psql` có trong PATH

## Cài đặt và chạy

```powershell
cd backend
copy .env.example .env
```

Mở `backend/.env` và điền mật khẩu hai database:

```
DB_PASSWORD=mật_khẩu_MariaDB
PG_PASSWORD=mật_khẩu_PostgreSQL
```

Tạo database và nạp bản dữ liệu demo của nhóm, đứng ở thư mục gốc dự án:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\init-db.ps1
```

Nếu MariaDB demo chạy ở cổng khác, thêm `-DbPort 3307` và đặt cùng cổng trong `DB_URL` của `backend/.env`.

Chạy backend, cổng 8080. Nếu mở bằng IntelliJ thì Working directory phải là thư mục `backend`.

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Chạy frontend, cổng 5173:

```powershell
cd frontend
npm install
npm run dev
```

Mở http://localhost:5173.

Tài khoản demo:

- Admin: `admin@vpp.vn` / `Admin@123`
- Khách: `an@gmail.com` / `Customer@123`

### Dữ liệu demo của nhóm

`database/seed-catalog-snapshot.sql` chứa danh mục, phân loại, nhãn hàng và sản phẩm. Ảnh sản phẩm đi cùng mã nguồn trong `frontend/public/products`. Khi khởi tạo, các bảng đơn hàng, trạng thái đơn và lượt dùng coupon bắt đầu trống.

Nếu import thủ công, chạy `database/schema.sql` rồi nạp các file sau vào database `stationery` theo thứ tự.

1. `database/seed-catalog-snapshot.sql` nạp sản phẩm vào danh mục trống. File báo lỗi khi đã có danh mục hoặc nhãn hàng.
2. `database/seed-demo-accounts.sql` nạp các tài khoản demo hiện có trong dự án và giữ nguyên tài khoản đã tồn tại.
3. `database/seed-test-coupons.sql` nạp bốn mã coupon hiện có. Hạn dùng tính từ ngày tạo trên mỗi máy. Mã đã tồn tại giữ nguyên cài đặt và lượt dùng.

## Phục vụ frontend sau khi deploy

- Chạy `npm ci` và `npm run build` trong `frontend`, sau đó phục vụ thư mục `frontend/dist` qua HTTPS.
- Trên cùng tên miền, chuyển tiếp `/api/*` và `/ws/*` tới Spring Boot. Cho phép WebSocket Upgrade và SockJS qua HTTP trên `/ws/*`.
- Với các URL giao diện như `/account/orders` hoặc `/checkout`, trả về `index.html` nếu URL không trỏ tới tệp tĩnh. Giữ nguyên phản hồi của backend trên `/api/*` và `/ws/*`.
- Đặt `APP_CORS_ALLOWED_ORIGINS=https://ten-mien-cua-hang` và `SERVER_SERVLET_SESSION_COOKIE_SECURE=true` cho backend production. Nếu có nhiều tên miền được phép, phân cách các origin bằng dấu phẩy.
- Nếu bật email hoặc VNPay, cập nhật `APP_SHOP_URL` và `VNPAY_RETURN_URL` sang địa chỉ HTTPS của cửa hàng.

## Cấu hình thêm trong `backend/.env`

Không điền vẫn chạy được. Thiếu key thì chatbot tìm theo từ khóa, chỉ thanh toán COD, và không gửi email.

**Chatbot AI.** Lấy key tại https://aistudio.google.com/apikey

```
GEMINI_API_KEY=your-gemini-api-key
```

**Email** (Gmail). Bật xác minh 2 bước, tạo mật khẩu ứng dụng tại https://myaccount.google.com/apppasswords. Dán 16 ký tự, bỏ dấu cách.

```
MAIL_USERNAME=your-account@gmail.com
MAIL_PASSWORD=app-password-16-ky-tu
MAIL_FROM=your-account@gmail.com
APP_SHOP_URL=http://localhost:5173
```

**VNPay sandbox.** Đăng ký tại https://sandbox.vnpayment.vn/devreg/. Điền mã trong email VNPay gửi về, rồi khởi động lại backend.

```
VNPAY_TMN_CODE=mã_website
VNPAY_HASH_SECRET=chuỗi_bí_mật
VNPAY_RETURN_URL=http://localhost:5173/payment/vnpay-return
```

Thẻ thử, ngân hàng NCB: số `9704198526191432198`, tên `NGUYEN VAN A`, ngày phát hành `07/15`, OTP `123456`. Không cần app quét mã. Trên `localhost`, VNPay không gọi được IPN. Trang kết quả thanh toán vẫn cập nhật đơn.

## Kiểm tra

- Swagger: http://localhost:8080/swagger-ui.html
- Postman: import `docs/postman/VPP-Store.postman_collection.json` và `docs/postman/VPP-Store.postman_environment.json`
- Test không cần database: trong thư mục `backend` chạy `.\mvnw.cmd test`
- Test khởi động cả ứng dụng, cần MariaDB và PostgreSQL đang chạy: `.\mvnw.cmd test -Dgroups=integration`

## Lỗi thường gặp khi cài

Máy cài cả MySQL và MariaDB thì MySQL có thể chiếm cổng 3306. App nối đúng cổng ghi trong `DB_URL` của `backend/.env`. Lỗi SQL gần `if exists` khi khởi động nghĩa là đang nối nhầm MySQL. Đổi sang cổng MariaDB, ví dụ `jdbc:mariadb://localhost:3307/stationery`. `SELECT VERSION();` phải có chữ MariaDB.

## Cài pgvector trên Windows

Bộ cài PostgreSQL không kèm pgvector. Làm một lần, đúng bản PostgreSQL 17.

1. Tải pgvector 0.8.6 cho PostgreSQL 17 tại https://github.com/andreiramani/pgvector_pgsql_windows/releases (release `0.8.6_17`).
2. Giải nén. Copy `vector.dll` vào thư mục `lib` của PostgreSQL. Copy `vector.control` và các file `vector*.sql` vào `share\extension`. Thư mục cài thường là `C:\Program Files\PostgreSQL\17`. Máy demo của nhóm là `D:\postgre`.
3. Mở PowerShell với quyền Administrator rồi chạy `Restart-Service postgresql-x64-17`.
4. Chạy `scripts\init-db.ps1`. Script tạo database `stationery_vector` và bật extension `vector`.

Nếu script dừng ở `pgvector-extensions.sql` thì extension chưa được copy đúng chỗ hoặc service chưa restart. Cài lại rồi chạy script lần nữa.
