# Deploy VPPStore lên Render (Free) — hướng dẫn CMD

Mô hình: **một Web Service Docker** phục vụ React + Spring Boot + WebSocket trên cùng domain HTTPS.

Database bên ngoài:

- **MariaDB Cloud Serverless (Free)** — nghiệp vụ
- **Neon Postgres (Free) + pgvector** — chatbot RAG
- **Cloudinary (Free)** — ảnh upload admin

## Giới hạn cần biết

- Render Free: **512 MB RAM**, sleep sau ~15 phút không traffic, cold start ~1 phút.
- Spring Boot + Spring AI có thể **OOM** trên 512 MB; Dockerfile đã giới hạn heap. Nếu vẫn crash → nâng plan.
- Free Postgres trên Render **không** dùng trong hướng dẫn này (hết hạn 30 ngày); dùng Neon.
- Không commit file `.env` / secret lên GitHub.

## 0. Chuẩn bị trên máy (Windows CMD)

Repo đã có `Dockerfile`, `SpaWebConfig`, Cloudinary, biến `PORT` / cookie Secure.

Đứng ở thư mục gốc repo:

```cmd
cd /d D:\WWW\VPPStore
git status
```

Push nhánh `main` lên GitHub sau khi merge các thay đổi deploy (khi bạn đã review).

---

## 1. Tạo MariaDB Cloud (nghiệp vụ)

1. Đăng ký https://cloud.mariadb.com (Free Developer Tier).
2. Tạo serverless database, chọn MariaDB.
3. Lấy host, port, user, password, tên database từ Connect.
4. Security Access: tạm thời cho phép kết nối từ Render (demo có thể cần mở rộng IP; thu hẹp sau nếu có IP tĩnh).
5. Tạo schema + seed **một lần**, từ máy bạn (đã cài `mysql` client), ví dụ:

```cmd
cd /d D:\WWW\VPPStore
set MYSQL_PWD=MAT_KHAU_MARIADB_CLOUD
mysql -u USER -h HOST -P PORT --ssl --default-character-set=utf8mb4 -e "CREATE DATABASE IF NOT EXISTS stationery CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u USER -h HOST -P PORT --ssl --default-character-set=utf8mb4 stationery --abort-source-on-error -e "source database/schema.sql"
mysql -u USER -h HOST -P PORT --ssl --default-character-set=utf8mb4 stationery --abort-source-on-error -e "source database/seed-catalog-snapshot.sql"
mysql -u USER -h HOST -P PORT --ssl --default-character-set=utf8mb4 stationery --abort-source-on-error -e "source database/seed-demo-accounts.sql"
mysql -u USER -h HOST -P PORT --ssl --default-character-set=utf8mb4 stationery --abort-source-on-error -e "source database/seed-test-coupons.sql"
set MYSQL_PWD=
```

JDBC URL mẫu:

```text
jdbc:mariadb://HOST:PORT/stationery?sslMode=verify-full
```

---

## 2. Tạo Neon Postgres + pgvector

1. Đăng ký https://neon.tech (Free).
2. Tạo project Postgres 17 (hoặc bản Neon hỗ trợ).
3. SQL Editor hoặc `psql`:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS hstore;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

(Bảng `vector_store` Spring AI tự tạo khi `app.chatbot.pgvector.initialize-schema=true`.)

JDBC URL Neon thường kèm `sslmode=require` (copy từ dashboard).

---

## 3. Tạo Cloudinary Free

1. https://cloudinary.com → đăng ký Free.
2. Dashboard → copy **Cloud name**, **API Key**, **API Secret**.
3. Điền 3 biến trên Render (bên dưới). Không có 3 biến này thì upload admin ghi local và **mất khi redeploy**.

---

## 4. Tạo Web Service trên Render

1. https://dashboard.render.com → New → Web Service.
2. Connect GitHub repo `VPPStore`, branch `main`.
3. Runtime: **Docker**.
4. Dockerfile path: `./Dockerfile`, context: repo root.
5. Plan: **Free**.
6. Health check path: `/api/chat/status`.

### Environment Variables

| Key | Ví dụ / ghi chú |
|-----|-----------------|
| `DB_URL` | `jdbc:mariadb://.../stationery?sslMode=verify-full` |
| `DB_USERNAME` | user MariaDB Cloud |
| `DB_PASSWORD` | password |
| `PG_URL` | Neon JDBC |
| `PG_USERNAME` | Neon user |
| `PG_PASSWORD` | Neon password |
| `APP_SHOP_URL` | `https://<ten-service>.onrender.com` |
| `APP_CORS_ALLOWED_ORIGINS` | cùng URL HTTPS (không dấu / cuối) |
| `SERVER_SERVLET_SESSION_COOKIE_SECURE` | `true` |
| `CLOUDINARY_CLOUD_NAME` | từ Cloudinary |
| `CLOUDINARY_API_KEY` | từ Cloudinary |
| `CLOUDINARY_API_SECRET` | từ Cloudinary |
| `GEMINI_API_KEY` | tuỳ chọn |
| `GEMINI_CHAT_MODEL` | `gemini-2.5-flash-lite` (nhẹ hơn) |
| `VNPAY_TMN_CODE` / `VNPAY_HASH_SECRET` | tuỳ chọn sandbox |
| `VNPAY_RETURN_URL` | `https://<ten-service>.onrender.com/payment/vnpay-return` |

`PORT` do Render tự set — không cần khai báo tay.

Deploy. Lần đầu build Docker có thể 5–15 phút.

---

## 5. Kiểm tra nhanh sau khi lên

Mở trình duyệt (hoặc CMD với `curl`):

```cmd
curl -s https://<ten-service>.onrender.com/api/chat/status
curl -s -o NUL -w "%%{http_code}" https://<ten-service>.onrender.com/
curl -s -o NUL -w "%%{http_code}" https://<ten-service>.onrender.com/products
```

Đăng nhập demo (sau seed):

- Admin: `admin@vpp.vn` / `Admin@123`
- Khách: `an@gmail.com` / `Customer@123`

Checklist: trang chủ, sản phẩm, login/logout, giỏ hàng, đặt hàng, VNPay (nếu bật), chatbot, thông báo realtime, admin upload ảnh (Cloudinary URL), refresh `/admin/orders` không 404.

### Log khi lỗi

Render → Service → Logs:

- `OutOfMemoryError` → hết RAM Free; giảm model / tắt Gemini tạm / nâng plan.
- `Communications link failure` → MariaDB firewall / sai `DB_URL`.
- `pgvector` / `extension "vector" does not exist` → chưa chạy `CREATE EXTENSION` trên Neon.
- Cookie không giữ login → thiếu `COOKIE_SECURE=true` hoặc sai `APP_CORS_ALLOWED_ORIGINS` (cùng origin thường ít gặp).

---

## 6. Tài khoản & bí mật

- Không dán API key vào chat/PR.
- Xoay lại key nếu đã lộ (Gemini, VNPay, DB).
- `.env` local chỉ trên máy bạn.
