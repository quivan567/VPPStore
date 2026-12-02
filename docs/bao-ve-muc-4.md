# Chuẩn bị bảo vệ – Mục 4 (VPPStore)

Dùng để luyện **giải thích mã**, **sửa mã tại chỗ (không AI)**, và **câu hỏi thiết kế**.  
Mọi ví dụ bám đúng code hiện tại của đồ án.

---

## A. Bản đồ kiến trúc (nói trong 1 phút)

- **Frontend:** React (Vite) → gọi REST `/api/...` với `withCredentials` (cookie `JSESSIONID`).
- **Backend:** Spring Boot, phân tầng **Controller → Service → Repository**.
- **DB:** MariaDB (nghiệp vụ) + PostgreSQL/pgvector (chatbot RAG).
- **Auth:** **HttpSession** (không dùng JWT), mật khẩu **BCrypt**, phân quyền `ROLE_CUSTOMER` / `ROLE_ADMIN`.
- **Luồng chính:** Catalog → Cart (session/DB) → Checkout → Order (+ Coupon) → COD hoặc VNPay → Admin cập nhật trạng thái → Notification (+ WebSocket STOMP).

Khi giảng viên hỏi “đồ án làm gì?”, trả lời theo luồng trên, không liệt kê file.

---

## B. Phần 1 – Giải thích mã nguồn (đoạn hay bị chỉ)

### 1) `SecurityConfig` – ai được gọi API nào?

**File:** `backend/.../config/SecurityConfig.java`

| Path | Ai được vào |
|------|-------------|
| `/api/admin/**` | Chỉ `ADMIN` |
| `/api/orders/**`, `/api/coupons/**`, `/api/notifications/**`, `/api/users/me`, `/api/cart/**`, `/ws/**`, tạo VNPay | Đã đăng nhập |
| Sản phẩm, đăng ký/đăng nhập, VNPay return/IPN… | Công khai (IPN/return vẫn kiểm HMAC) |

**Nói gì khi hỏi:**
- Đăng nhập thành công → Spring lưu `Authentication` vào **HttpSession**.
- Request sau gửi cookie `JSESSIONID` → `HttpSessionSecurityContextRepository` khôi phục security context.
- Chưa login vào API cần auth → **401**; login rồi nhưng không đủ role → **403**.
- CSRF tắt vì SPA + SameSite=Lax + CORS whitelist origin FE; không phải form server-side cổ điển.

### 2) `OrderService.checkout` – vì sao `@Transactional`?

**File:** `backend/.../order/OrderService.java`

Luồng ngắn:
1. Lấy user từ session (`CurrentUser`).
2. Đọc giỏ, kiểm tra tồn kho, trừ kho (UPDATE có điều kiện).
3. Tính tổng → (optional) `CouponService.preview` → lưu `Order` + items.
4. Nếu có mã: `CouponService.consume` (tăng `usedCount` + ghi `coupon_usages`).
5. Ghi `OrderStatusLog`, publish mail/notification, xóa giỏ.

**Vì sao transactional:**
- Trừ kho + tạo đơn + dùng coupon phải **cùng thành công hoặc cùng rollback**.
- Nếu hết hàng giữa chừng / coupon lỗi → không để đơn “dở”.
- Comment trong code: dùng `READ_COMMITTED` để tránh lỗi snapshot MariaDB khi 2 người mua cùng sản phẩm cuối.

**Nếu bỏ `@Transactional`:** trừ kho rồi lỗi lưu đơn → tồn kho sai, không nhất quán.

### 3) Entity `Order` – LAZY / quan hệ

```text
Order  ManyToOne(LAZY) → User
Order  OneToMany        → OrderItem (cascade ALL, orphanRemoval)
OrderItem ManyToOne     → Product
```

**Vì sao LAZY với User/Product:**
- List đơn không cần load full user/product mỗi dòng → tránh nặng.
- Đồ án tắt `open-in-view=false` → **không** lazy-load ngoài transaction. Service phải map sang **DTO trong transaction** (`OrderDto.from(...)`).

**N+1 là gì?**  
Loop N đơn, mỗi lần chạm `order.getUser()` → N câu SQL thêm.  
**Đồ án xử lý:** dùng query `JOIN FETCH` / method repository có fetch (vd. `findDetailById`), hoặc map DTO ngay trong `@Transactional`, list admin dùng `summary` không load items.

### 4) Coupon – 1 tài khoản dùng 1 mã 1 lần

- `preview`: chỉ tính giảm, **chưa** ghi đã dùng.
- `consume`: sau khi order có `id` → `used_count++` + insert `coupon_usages` (UNIQUE `coupon_id + user_id`).
- Hủy đơn / hết hạn VNPay → `releaseForOrder` xóa usage + giảm `used_count`.

**Cấm nói sai:** “Bấm Áp dụng là mất lượt” — sai; mất lượt khi **đặt hàng thành công**.

### 5) VNPay (nếu bị hỏi)

- Checkout tạo đơn `PENDING` + `UNPAID`, đã trừ kho.
- FE lấy URL ký HMAC; return/IPN đều vào `VnPayService.process` (idempotent).
- Job `PaymentExpiryJob`: quá hạn chưa trả → hủy + hoàn kho + hoàn coupon.

### 6) Notification + WebSocket

- Lưu DB trước → event AFTER_COMMIT → STOMP `/user/queue/notifications`.
- Không tin `userId` từ client; room theo Principal (email session).

### 7) DTO thay vì Entity

- Không lộ `password`, quan hệ vòng, field nội bộ.
- Ổn định hợp đồng API với FE (`docs/api-contract.md`, Swagger).
- Ví dụ: `OrderDto`, `AvailableCouponDto`, `NotificationDto`.

### 8) Xử lý lỗi – `ApiException` + `@RestControllerAdvice`

**File:** `ApiExceptionHandler.java`

| HTTP | Khi nào (trong đồ án) |
|------|------------------------|
| **400** | Validate sai, hết hàng, mã giảm không hợp lệ, chuyển trạng thái đơn sai |
| **401** | Chưa đăng nhập |
| **403** | Sai role / tài khoản khóa |
| **404** | Không tìm thấy (đơn, SP, thông báo…) |
| **409** | Trùng email / trùng mã coupon / ràng buộc xóa |

Body dạng: `{ "message": "...", "errors": { "field": "..." } }`.

---

## C. Phần 2 – Sửa mã tại chỗ (luyện 15–20 phút, TẮT AI)

Luyện lần lượt trên nhánh tạm, rồi revert. Mục tiêu: biết **chạm file nào**.

### Bài 1 – Thêm field + validation 400

Ví dụ thêm `companyName` vào `CheckoutRequest` / profile:

1. Thêm field + `@Size(max=100)` (hoặc `@NotBlank` nếu bắt buộc).
2. Entity/cột DB (hoặc chỉ DTO nếu chưa lưu).
3. Chạy thử gửi thiếu → 400, message tiếng Việt trong `errors`.

### Bài 2 – Endpoint search phân trang

Mẫu có sẵn kiểu admin products/orders (`page`, `size`, `sort`).  
Làm tương tự: `GET /api/... ?q=&page=0&size=12` → `PageResponse`.

### Bài 3 – Đổi quyền API

Trong `SecurityConfig`: ví dụ chỉ ADMIN được `DELETE` một path, hoặc chuyển path từ `permitAll` → `authenticated()`.  
Test: customer gọi → 403, admin → 204/200.

### Bài 4 – `@Query` / derived query

Ví dụ đã có: `CouponUsageRepository.findCouponIdsByUserId`, `findForUpdate` + `@Lock`.  
Luyện: `findByUserIdAndOrderStatusOrderByOrderDateDesc(...)`.

### Bài 5 – Exception mới trong Advice

Thêm exception hoặc nhánh trong `ApiExceptionHandler` map sang 422/409 với message rõ.

**Checklist khi sửa live:**
1. Đọc method quanh chỗ sửa (30 giây).
2. Sửa tối thiểu 1–3 file (DTO/Entity → Service → Controller hoặc Security).
3. Compile / gọi Postman hoặc FE.
4. Nói rõ: “Em sửa X vì Y; ảnh hưởng Z”.

---

## D. Phần 3 – Câu hỏi thiết kế (đáp án ngắn đúng đồ án)

### LAZY vs EAGER? N+1?

- Đồ án dùng **LAZY** cho quan hệ nặng (`Order.user`, `OrderItem.product`…).
- EAGER dễ kéo cả graph → chậm, khó kiểm soát.
- N+1: vòng lặp + lazy; giảm bằng fetch join / DTO trong transaction / không chạm lazy ngoài service.
- `spring.jpa.open-in-view=false` → bắt buộc hiểu transaction boundary.

### 400 / 401 / 403 / 404 / 409?

Xem bảng mục B.8. Nhớ phân biệt **401 chưa login** vs **403 không đủ quyền**.

### Vì sao DTO?

Bảo mật (không trả password), tách API khỏi schema DB, tránh vòng JSON / LazySerialization.

### JWT vs Session – nhóm chọn gì?

- **Chọn HttpSession + cookie**, không JWT.
- Session: server giữ trạng thái đăng nhập, FE chỉ cần cookie SameSite; phù hợp SPA cùng site/proxy Vite.
- JWT: stateless, hay dùng mobile/nhiều service; phải tự xử lý refresh, blacklist logout…
- **Vì sao không JWT:** đề Java WWW + Spring Security session đủ; FE đã `withCredentials`; VNPay/admin cùng cookie.

### `@Transactional` đặt đâu? Bỏ thì sao?

- Đặt **Service** (không đặt Controller).
- Bỏ ở `checkout` / `consume` / cập nhật trạng thái → mất atomicity (kho, đơn, coupon lệch).

### Chỉ ra chỗ AI sai mà nhóm đã sửa (chuẩn bị 2–3 ví dụ thật)

Gợi ý trung thực (chỉnh theo nhật ký AI của nhóm):

1. **Prompt Socket.IO + Node/JWT** trong khi đồ án là **Spring + Session** → nhóm chọn STOMP/SockJS, không nhét JWT giả.
2. **Coupon picker:** AI tạo modal nhưng **quên gắn Checkout + `couponApi`** → FE không hiện nút; nhóm phát hiện và nối lại.
3. **Consume coupon trước khi order có id** → FK `order_id` lỗi; sửa thành preview trước, `consume` sau `saveAndFlush`.
4. (Nếu có) AI đề xuất hoàn coupon không khớp luồng hủy → nhóm gắn `releaseForOrder` vào admin cancel + `PaymentExpiryJob`.

Nói theo công thức: **AI làm X → sai vì Y → em/nhóm sửa Z → kiểm tra bằng cách W.**

---

## E. Đoạn “nói thuộc” 30 giây – luồng đặt hàng

> Khách đăng nhập, thêm giỏ. Checkout gửi `CheckoutRequest`. `OrderService` trong một transaction kiểm tra tồn kho, trừ kho, tạo đơn. Nếu có mã giảm giá thì preview theo giỏ, lưu đơn, rồi consume (một user một mã một lần). COD xong chờ admin; VNPay thì tạo link, IPN/return cập nhật PAID; quá hạn job hủy và hoàn kho/coupon. Admin đổi trạng thái theo transition; có thể gửi thông báo khách qua DB + WebSocket.

---

## F. Lịch luyện 2–3 ngày trước bảo vệ

| Ngày | Việc |
|------|------|
| D-3 | Đọc `SecurityConfig`, `OrderService.checkout`, `CouponService`, `AdminOrderService.updateStatus` |
| D-2 | Luyện 2 bài sửa live (field+validation, đổi quyền API) **không AI** |
| D-1 | Trả lời miệng toàn bộ mục D; mỗi thành viên giải thích 1 module người khác làm |
| Sáng bảo vệ | Clone sạch, chạy theo README; Postman smoke login/checkout |

---

## G. Việc KHÔNG nói / tránh

- Không nói “em chưa xem phần này, bạn ấy làm”.
- Không đổ hết cho AI: nói rõ phần AI hỗ trợ và phần mình hiểu/sửa.
- Không khẳng định dùng JWT nếu code là Session.
- Không nói FE tự tính tiền giảm rồi backend tin số đó — backend **tính lại** trong `preview`/`consume`.
