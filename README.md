# VPP Store – Website bán văn phòng phẩm trực tuyến

React (Vite) + Spring Boot + Spring AI (Gemini, RAG) + MariaDB (nghiệp vụ) + PostgreSQL/pgvector (embedding chatbot).

## Yêu cầu

- JDK 21
- Node.js 20+
- MariaDB, cổng 3306
- PostgreSQL, cổng 5432, đã cài extension pgvector
- `mysql` và `psql` có trong PATH

Windows không có sẵn pgvector trong bộ cài PostgreSQL. Cách cài xem `docs/HuongDan_Cai_PgVector.docx`.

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

Tạo database và nạp dữ liệu mẫu, đứng ở thư mục gốc dự án:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\init-db.ps1
```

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

Muốn tạo lại dữ liệu từ đầu: `DROP DATABASE stationery;` rồi chạy lại `scripts\init-db.ps1`.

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

PostgreSQL chưa có extension `vector` thì `scripts\init-db.ps1` dừng ở bước `pgvector-extensions.sql`. Cài extension rồi chạy lại script.
