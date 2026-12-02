# Hợp đồng API (API contract) – VPP Store

Đây là **nguồn sự thật** giữa FE và BE. FE đã hoàn thiện và gọi backend thật; backend chỉ cần **cài đặt đúng các endpoint**
bên dưới là giao diện chạy được. Kiểm tra endpoint nào còn thiếu: `node scripts/check-api.mjs`.

## Quy ước chung

- Base path `/api`, JSON UTF-8. Xác thực bằng **HttpSession** (cookie `JSESSIONID`), FE gọi với `withCredentials`.
- Thời gian: ISO-8601 (`2026-11-01T09:15:00`). Tiền: số nguyên VND (BigDecimal trả ra số).
- Lỗi luôn có dạng: `{ "message": "Thông báo tiếng Việt", "errors": { "tenTruong": "..." } }` (`errors` có thể không có).
  - 400: dữ liệu sai · 401: chưa đăng nhập · 403: không đủ quyền / tài khoản bị khóa · 404: không tìm thấy · 409: xung đột (trùng email, ràng buộc xóa).
- Phân trang (0-based): `?page=0&size=12` → `{ content, page, size, totalElements, totalPages }`.
- Phân quyền (BE **bắt buộc** tự kiểm tra, FE chỉ ẩn/hiện):
  - `/api/auth/**`, `GET /api/products/**`, `GET /api/categories`, `/api/cart/**`, `/api/chat/**`: công khai (cart theo Session).
  - `/api/users/me`, `/api/users/me/avatar`, `/api/orders/**`, `/api/notifications/**`: đăng nhập (CUSTOMER hoặc ADMIN).
  - `/api/admin/**`: chỉ `ADMIN`.

## Đối tượng

```jsonc
// User (KHÔNG BAO GIỜ trả password)
{ "id": 2, "fullName": "Nguyễn Văn An", "email": "an@gmail.com", "phone": "0912345678",
  "address": "...", "role": "CUSTOMER" /* | ADMIN */, "status": true, "createdAt": "...", "avatarUrl": null }

// Product  (imageUrl: link https://... hoặc đường dẫn nội bộ như "/products/p01.jpg"; null = FE hiện biểu tượng theo loại.
//           Chỉ lưu CHUỖI đường dẫn, không upload file. 32 ảnh minh họa nằm ở frontend/public/products/)
{ "id": 1, "name": "...", "description": "...", "price": 5000, "quantity": 200,
  "imageUrl": "/products/p01.jpg", "status": true, "categoryId": 1, "categoryName": "Bút viết" }

// Category
{ "id": 1, "name": "Bút viết", "description": "...", "status": true }   // admin có thêm "productCount"

// Order
{ "id": 1, "orderCode": "VPP-20261101-0001", "userId": 2, "recipientName": "...", "phone": "...",
  "shippingAddress": "...", "note": "...", "orderDate": "...", "totalAmount": 95000,
  "paymentMethod": "COD", "paymentStatus": "UNPAID|PAID",
  "orderStatus": "PENDING|CONFIRMED|SHIPPING|COMPLETED|CANCELLED", "totalQuantity": 12,
  "items": [ { "id": 1, "productId": 1, "productName": "...", "unitPrice": 5000, "quantity": 10, "subtotal": 50000 } ],
  "customerName": "...", "customerEmail": "..." /* chỉ ở API admin */ }

// Cart (lưu HttpSession)
{ "items": [ { "productId": 1, "name": "...", "imageUrl": null, "categoryName": "...",
               "unitPrice": 5000, "quantity": 2, "stock": 200, "subtotal": 10000 } ],
  "totalQuantity": 2, "totalAmount": 10000 }
```

## 1. Xác thực & hồ sơ

| Method | Path | Body / Query | Trả về | Ghi chú |
|---|---|---|---|---|
| POST | `/api/auth/register` | `{fullName,email,phone?,password}` | 201 `{user}` | Email duy nhất (409). Mật khẩu ≥ 6 ký tự, băm BCrypt. Đã có: gửi email chào mừng (mail/MailListener, nghe UserRegisteredEvent). |
| POST | `/api/auth/login` | `{email,password}` | `{user}` | 401 sai thông tin, 403 tài khoản khóa. Tạo session. |
| POST | `/api/auth/logout` | – | 204 | Hủy session. |
| GET | `/api/auth/me` | – | `{user}` | 401 nếu chưa đăng nhập (FE dùng để khôi phục phiên). |
| GET | `/api/users/me` | – | User | |
| PUT | `/api/users/me` | `{fullName,email,phone,address}` | User | Email mới không được trùng (409). |
| GET | `/api/users/me/avatar` | – | `image/jpeg` | Đọc ảnh theo tài khoản đang đăng nhập. Trả 404 khi chưa có ảnh. |
| PUT | `/api/users/me/avatar` | `multipart/form-data`, trường `file` | User | JPG/PNG tối đa 1 MB, mỗi chiều tối đa 4096 pixel. Trả về `avatarUrl` mới. |

## 2. Danh mục & sản phẩm (công khai) – ĐÃ CÓ SẴN trong backend

| Method | Path | Ghi chú |
|---|---|---|
| GET | `/api/products?q&categoryId&productType&brand&minPrice&maxPrice&inStock&onSale&sort&page&size` | Có thể truyền nhiều tham số `brand`. Khoảng giá bao gồm hai đầu. `inStock=true` chỉ lấy sản phẩm có tồn kho lớn hơn 0. `onSale=true` chỉ lấy sản phẩm đang giảm giá, bao gồm giá theo sự kiện. `sort`: `newest` (mặc định), `oldest`, `price_asc`, `price_desc`, `name`, `name_desc`, `best_selling` (số lượng trong đơn đã giao). Chỉ trả sản phẩm và danh mục đang hiển thị. |
| GET | `/api/products/classifications?onSale` | Danh sách các tổ hợp `categoryId`, `brand`, `productType` của sản phẩm đang hiển thị. Truyền `onSale=true` để lấy tổ hợp trong khuyến mãi. Sản phẩm có thể thiếu nhãn hoặc loại. |
| GET | `/api/products/{id}` | 404 nếu ẩn/không tồn tại. Khi giá đến từ sự kiện đang áp dụng, trả thêm `promotion: {name, endsAt}`. |
| GET | `/api/categories` | Chỉ loại `status=true`. |

`price` là giá bán dùng khi lọc giá, thêm vào giỏ và đặt hàng. `originalPrice` là giá gốc để hiển thị khi giảm giá và có thể là `null`.

## 3. Giỏ hàng (HttpSession, không cần đăng nhập)

| Method | Path | Body | Ghi chú |
|---|---|---|---|
| GET | `/api/cart` | – | Trả Cart. Bỏ qua sản phẩm đã ẩn. |
| POST | `/api/cart/items` | `{productId,quantity}` | Cộng dồn; 400 nếu vượt tồn kho/hết hàng. |
| PATCH | `/api/cart/items/{productId}` | `{quantity}` | quantity ≥ 1 và ≤ tồn kho. |
| DELETE | `/api/cart/items/{productId}` | – | Xóa 1 dòng. |
| DELETE | `/api/cart` | – | Xóa toàn bộ giỏ. |

Tất cả trả về **Cart** mới nhất.

## 4. Đơn hàng (khách – cần đăng nhập)

| Method | Path | Body | Ghi chú |
|---|---|---|---|
| POST | `/api/orders/checkout` | `{recipientName,phone,shippingAddress,note?,paymentMethod?,couponCode?,expectedTotal?}` (`COD` mặc định \| `VNPAY`) | 201 Order. Giỏ rỗng → 400. VNPAY khi chưa cấu hình → 400 (`errors.paymentMethod`). Nếu gửi `expectedTotal` và số tiền phải trả đã thay đổi → 409 (`errors.expectedTotal`). `@Transactional`: kiểm tra tồn kho, tính lại giá từ DB, trừ kho, lưu `orders`+`order_items` (`paymentMethod`, `PENDING`, `UNPAID`), **xóa giỏ Session**, rồi phát OrderPlacedEvent (order/OrderPlacedEvent) để mail/MailListener gửi email xác nhận. |
| GET | `/api/orders/my` | – | Mảng Order của chính mình, mới nhất trước. |
| GET | `/api/orders/my/{id}` | – | Chỉ đơn của mình (404 nếu của người khác). |
| POST | `/api/orders/my/{id}/cancel` | – | Hủy đơn của mình khi còn `PENDING`. Hoàn tồn kho và lượt dùng mã, ghi lịch sử, gửi thông báo. Trả trạng thái hiện tại nếu đơn đã hủy, 404 nếu sai chủ đơn, 409 nếu cửa hàng đã xác nhận. Đơn VNPay đã trả tiền cần xử lý hoàn tiền thủ công. |
| GET | `/api/orders/my/{id}/invoice` | – | Trả hóa đơn PDF khi `paymentStatus = PAID` và đơn đã được duyệt (`CONFIRMED`, `SHIPPING` hoặc `COMPLETED`). Trả 404 nếu không phải đơn của mình và 409 nếu đơn chưa đủ điều kiện. |
| GET | `/api/orders/my/{id}/confirmation` | – | Trả PDF **Phiếu xác nhận đơn hàng** cho đơn COD đã được duyệt, kể cả trước khi thu tiền. Trả 404 nếu không phải đơn của mình và 409 nếu đơn chưa đủ điều kiện. |
| POST | `/api/orders/coupon-preview` | `{code}` | `{code, discount, payable, subtotal}`. Tính từ giỏ Session; kiểm tra mã active/hạn/lượt/minOrder + **chưa từng dùng bởi user hiện tại**. Không ghi nhận đã dùng. |

## 4a0. Mã giảm giá gợi ý (khách – cần đăng nhập)

Mỗi tài khoản chỉ dùng một mã tối đa một lần (`coupon_usages`, UNIQUE coupon+user). Ghi nhận khi checkout; hoàn khi đơn `CANCELLED`.

```jsonc
// AvailableCoupon
{ "id": 1, "code": "GIAM10", "type": "PERCENT", "value": 10, "minOrder": 50000,
  "expiresAt": "...", "usageLimit": 100,
  "status": "AVAILABLE" /* | USED | MIN_ORDER_NOT_MET | EXHAUSTED */,
  "reason": null, "discountPreview": 15500 }
```

| Method | Path | Trả về | Ghi chú |
|---|---|---|---|
| GET | `/api/coupons/available` | Mảng AvailableCoupon | `userId` từ session; `subtotal` từ giỏ. Ẩn mã inactive/hết hạn. |

## 4a. Thông báo in-app (khách – cần đăng nhập)

Tự tạo khi: đặt hàng thành công, thanh toán VNPay thành công, admin cập nhật trạng thái đơn (dùng `customerMessage` nếu có).

```jsonc
// Notification
{ "id": 1, "type": "ORDER_PLACED" /* | PAYMENT_SUCCESS | ORDER_STATUS */,
  "title": "Đặt hàng thành công", "message": "...", "read": false,
  "orderId": 12, "orderCode": "VPP-20261202-0001", "createdAt": "..." }
```

| Method | Path | Trả về | Ghi chú |
|---|---|---|---|
| GET | `/api/notifications` | Mảng Notification (mới nhất trước) | Chỉ của mình. |
| GET | `/api/notifications/unread-count` | `{unreadCount}` | Badge chuông. |
| POST | `/api/notifications/{id}/read` | Notification | Đánh dấu đã đọc; 404 nếu không phải của mình. |
| POST | `/api/notifications/read-all` | `{unreadCount:0}` | Đánh dấu tất cả đã đọc. |

### Realtime (STOMP over SockJS)

- Endpoint handshake: `GET /ws/**` (SockJS), **bắt buộc đăng nhập** (cookie `JSESSIONID`).
- Client subscribe: `/user/queue/notifications`.
- Server đẩy payload `Notification` (cùng cấu trúc REST) sau khi **commit DB** (`convertAndSendToUser` theo email session — không tin `userId` từ client).
- REST vẫn dùng để đồng bộ lịch sử / unread khi mở trang, login, reconnect.

## 4b. Thanh toán online – VNPay sandbox (`payment/`)

Luồng: checkout với `paymentMethod: "VNPAY"` → FE gọi `POST /api/payments/vnpay/create` → chuyển trình duyệt sang `paymentUrl` → VNPay chuyển khách về `/payment/vnpay-return?vnp_...` (FE) và gọi IPN (server-to-server).
Mọi dữ liệu VNPay gửi về được kiểm chữ ký HMAC-SHA512 + số tiền; cập nhật idempotent (bảng `payment_transactions`, mỗi lần bấm thanh toán = 1 `txnRef`).
Khi tạo đơn VNPay, hệ thống lưu `payment_deadline` theo `app.vnpay.hold-minutes` (mặc định 24 giờ). Đơn chưa thanh toán quá mốc này được tự hủy và hoàn kho (`PaymentExpiryJob`). API đơn hàng khách trả `paymentDeadline` theo ISO 8601 UTC khi đơn còn chờ thanh toán VNPay.

| Method | Path | Quyền | Body / Query | Trả về |
|---|---|---|---|---|
| GET | `/api/payments/config` | công khai | – | `{vnpayEnabled}` (false nếu chưa đặt `VNPAY_TMN_CODE`/`VNPAY_HASH_SECRET`) |
| POST | `/api/payments/vnpay/create` | đăng nhập | `{orderId}` | `{paymentUrl, txnRef}`. Chỉ đơn của mình, `VNPAY`, `UNPAID`, `PENDING`, chưa quá hạn; sai → 400/404; chưa cấu hình → 503. Dùng cả cho "Thanh toán lại". |
| GET | `/api/payments/vnpay/return` | công khai | nguyên query `vnp_*` VNPay trả về | `{success, orderId, orderCode, responseCode, message}`. Sai chữ ký → `responseCode: "97"`. |
| GET | `/api/payments/vnpay/ipn` | công khai | query `vnp_*` | `{RspCode, Message}` theo chuẩn VNPay (`00` ok, `01` không thấy GD, `02` đã xử lý, `04` sai tiền, `97` sai chữ ký). |

Admin: đơn online không được sửa số lượng (lệch số tiền đã thanh toán). Hủy đơn VNPay đã `PAID` → hoàn kho, **hoàn tiền làm thủ công** trên cổng VNPay.

## 5. Quản trị (`ADMIN`)

### Dashboard
`GET /api/admin/dashboard` →
```json
{ "totalProducts":32,"totalCategories":5,"totalUsers":2,"totalOrders":5,"pendingOrders":2,"revenue":95000,
  "revenueLast7Days":[{"date":"2026-11-06","revenue":35000}],
  "ordersByStatus":{"PENDING":2,"COMPLETED":1},
  "lowStockProducts":[Product],"recentOrders":[Order] }
```
(`totalUsers` = số khách hàng; `revenue` = tổng đơn `COMPLETED`; doanh thu 7 ngày không tính đơn hủy.)

### Sản phẩm
| Method | Path | Ghi chú |
|---|---|---|
| GET | `/api/admin/products/stats` | `totalProducts`, `activeProducts`, `lowStockProducts` (1–20), `outOfStockProducts`. |
| GET | `/api/admin/products/classifications` | Các tổ hợp `categoryId`, `brand`, `productType` để gợi ý phân loại, gồm cả sản phẩm và danh mục ẩn. |
| GET | `/api/admin/products?q&categoryId&status&stock&minPrice&maxPrice&sort&page&size` | Gồm SP ẩn. `q`: tên/id/SKU `SP-12`. `stock`: `IN_STOCK`\|`LOW`\|`OUT`. `sort`: `newest`\|`oldest`\|`price_asc`\|`price_desc`\|`name`\|`stock_asc`. Có `createdAt`/`updatedAt`. |
| GET | `/api/admin/products/{id}` | |
| POST | `/api/admin/products` | `{name,description,price,originalPrice?,quantity,imageUrl,categoryId,subcategoryId,brandId?,status}` → 201. Danh mục con phải thuộc danh mục chính đã chọn. Nhãn hàng phải được gán cho danh mục con, hoặc gửi `brandId: 0` để bỏ trống. Giá gốc khác 0 phải cao hơn giá bán. |
| PUT | `/api/admin/products/{id}` | Cùng body. Gửi `originalPrice: 0` để gỡ khuyến mãi. Khi bỏ qua trường này, giá gốc cũ được giữ nếu vẫn cao hơn giá bán. |
| PATCH | `/api/admin/products/{id}/status` | `{status:boolean}` (ẩn/hiện). |
| PATCH | `/api/admin/products/{id}/stock` | `{type:INCREASE\|DECREASE, quantity≥1, reason?}`. |
| DELETE | `/api/admin/products/{id}` | 204. **409** nếu sản phẩm đã nằm trong đơn hàng nào. |

> Sau khi tạo/sửa/xóa/ẩn sản phẩm, gọi `ProductIndexer.reindexAsync()` để chatbot cập nhật dữ liệu RAG.

### Sự kiện khuyến mãi

| Method | Path | Ghi chú |
|---|---|---|
| GET | `/api/admin/promotions` | Danh sách sự kiện kèm sản phẩm và trạng thái `SCHEDULED`, `ACTIVE`, `ENDED` hoặc `PAUSED`. |
| POST | `/api/admin/promotions` | `{name,startsAt,endsAt,enabled,discountPercent?,items:[{productId,salePrice?,customPrice?}]}` → 201. Gửi thời điểm ISO 8601 có múi giờ. |
| PUT | `/api/admin/promotions/{id}` | Cùng body. Cập nhật tên, lịch và danh sách sản phẩm áp dụng. |
| PATCH | `/api/admin/promotions/{id}/status` | `{enabled:boolean}` để tạm dừng hoặc bật theo lịch đã đặt. |

Mức giảm chung `discountPercent` từ 1 đến 99. Với `customPrice: false`, giá tính từ giá bán thường và làm tròn xuống từng đồng, tối thiểu 1đ. Nếu gửi kèm giá xem trước và giá bán thường đã thay đổi làm kết quả khác đi, API trả 409 để admin kiểm tra lại. Sản phẩm có giá riêng dùng `customPrice: true` (mặc định) và phải có `salePrice`.

Giá sự kiện được dùng từ thời điểm bắt đầu đến trước thời điểm kết thúc. Khi trùng lịch, hệ thống chọn giá thấp nhất trong các sự kiện đang chạy và giá bán thường. Nếu nhiều sự kiện cùng cho một mức giá, chi tiết sản phẩm hiển thị sự kiện kết thúc muộn nhất, ưu tiên ID nhỏ hơn khi cùng giờ kết thúc. Giá đã lưu trong đơn không thay đổi.

### Danh mục con và nhãn hàng

| Method | Path | Ghi chú |
|---|---|---|
| GET | `/api/admin/classifications` | Trả `{subcategories,brands}`. Mỗi danh mục con kèm `categoryId` và mảng nhãn hàng đã gán. |
| POST | `/api/admin/classifications/subcategories` | `{categoryId,name}`. Tên danh mục con duy nhất trong cùng danh mục chính. |
| POST | `/api/admin/classifications/brands` | `{name}`. Nhãn dùng được cho nhiều danh mục con. |
| PUT | `/api/admin/classifications/subcategories/{id}/brands` | `{brandIds}`. Trả 409 nếu bỏ nhãn đang được sản phẩm trong danh mục con sử dụng. |

### Loại sản phẩm
| Method | Path | Ghi chú |
|---|---|---|
| GET | `/api/admin/categories?q` | **Mảng** (không phân trang), kèm `productCount`. |
| GET | `/api/admin/categories/{id}` | |
| POST / PUT | `/api/admin/categories[/{id}]` | `{name,description,status?}`; tên duy nhất (409). |
| PATCH | `/api/admin/categories/{id}/status` | `{status}` |
| DELETE | `/api/admin/categories/{id}` | **409** nếu còn sản phẩm. |

### Tài khoản (khách hàng)
| Method | Path | Ghi chú |
|---|---|---|
| GET | `/api/admin/users/stats` | `totalCustomers`, `newCustomers` (7 ngày), `activeCustomers`, `lockedCustomers`, `newCustomersChangePct`. Chỉ đếm `role=CUSTOMER`. |
| GET | `/api/admin/users?q&name&email&phone&role&status&from&to&sort&page&size` | `q`: tên/email/sđt. `sort`: `newest`\|`oldest`\|`name`. Có `orderCount`. Không trả mật khẩu. |
| GET | `/api/admin/users/{id}` | Chi tiết + `orderCount`, `totalSpent` (đơn COMPLETED), `completedOrders`, `processingOrders` (CONFIRMED+SHIPPING), `addresses` (địa chỉ hồ sơ + địa chỉ giao từ đơn), `orders` (tóm tắt). |
| PUT | `/api/admin/users/{id}` | `{fullName,phone,address,status}`; không được khóa chính mình. |
| PATCH | `/api/admin/users/{id}/status` | `{status:boolean}` — khóa/mở khóa; không được khóa chính mình. |
| DELETE | `/api/admin/users/{id}` | 204. **409** nếu đã có đơn hàng; không được xóa chính mình (400). |

> Hệ thống không có giới tính, ngày sinh, avatar riêng, hay trạng thái “chờ xác minh”. `status=true` = đang hoạt động, `false` = đã khóa. Địa chỉ giao lấy từ `users.address` và các `orders.shipping_address`.

### Đơn hàng
| Method | Path | Ghi chú |
|---|---|---|
| GET | `/api/admin/orders/stats` | Tổng / đơn mới / đang xử lý / hoàn thành + % so với 7 ngày trước. `awaitingApprovalOrders` đếm đơn COD hoặc VNPay đã thanh toán còn chờ duyệt. |
| GET | `/api/admin/orders?q&status&paymentStatus&awaitingApproval&from&to&sort&page&size` | `awaitingApproval=true` chỉ lấy đơn đủ điều kiện duyệt. `q`: mã đơn/tên/sđt/email. `sort`: `newest`\|`oldest`\|`amount_desc`\|`amount_asc`. |
| GET | `/api/admin/orders/{id}` | Chi tiết: khách, sản phẩm (+`imageUrl`), số lượng, đơn giá, tổng tiền, `statusHistory`. |
| PATCH | `/api/admin/orders/{id}/status` | `{orderStatus, note?, customerMessage?}`. Duyệt đơn chuyển `PENDING` → `CONFIRMED` (đang chuẩn bị hàng). VNPay phải `PAID` trước khi duyệt. Sau đó có thể chuyển `CONFIRMED` → `SHIPPING` → `COMPLETED`, hoặc hủy khi chưa hoàn thành. COD được ghi nhận `PAID` khi hoàn thành. Ghi `order_status_logs` và gửi thông báo cho khách. |
| PATCH | `/api/admin/orders/{id}/items/{itemId}` | `{quantity}` ≥ 1. Chỉ khi `PENDING/CONFIRMED`; điều chỉnh tồn kho theo chênh lệch; tính lại `subtotal` và `totalAmount`. |

## 6. User Tracking – ĐÃ CÓ SẴN trong backend

FE gửi **mỗi sự kiện** bằng `navigator.sendBeacon` (mặc định `/api/tracking`; đặt `VITE_TRACKING_ENDPOINT` rỗng để tắt). Backend lưu vào bảng `tracking_events`.
Không ghi sự kiện trong khu vực `/admin`.

| Method | Path | Quyền | Ghi chú |
|---|---|---|---|
| POST | `/api/tracking` | công khai | Luôn **204**. Tên sự kiện lạ / dữ liệu sai bị bỏ qua. `userId` lấy từ session (không tin client). |
| GET | `/api/admin/tracking/summary?days=0` | ADMIN | Thống kê; `days` = số ngày gần đây (0 = tất cả). |
| GET | `/api/admin/tracking/events?name=&size=50` | ADMIN | Sự kiện mới nhất (tối đa 200), lọc theo `name`. |
| POST | `/api/admin/tracking/demo` | ADMIN | Tạo ~350 sự kiện giả lập trong 7 ngày → `{created}`. |
| DELETE | `/api/admin/tracking` | ADMIN | Xóa toàn bộ sự kiện → 204. |

Body `POST /api/tracking` (các trường khác như `id`, `time`, `userId` được bỏ qua):
```json
{ "name": "view_product", "props": { "productId": 5, "name": "..." }, "path": "/products/5", "sessionId": "uuid" }
```
`name` hợp lệ: `page_view`, `search`, `search_results`, `view_product`, `add_to_cart`, `purchase`, `chat_open`,
`chat_message`, `login`, `register`, `logout`. `props` tối đa 2000 ký tự JSON (quá dài thì bỏ `props`).

`GET /api/admin/tracking/summary` →
```json
{ "days": 7, "total": 356, "sessions": 43, "pageViews": 151, "views": 103, "carts": 29, "purchases": 8,
  "searches": 23, "chatMessages": 12, "conversion": 7.8,
  "topProducts": [{"label":"Bút gel ...","value":8}], "topSearches": [{"label":"giấy a4","value":6}],
  "topPages": [{"label":"/products/:id","value":103}] }
```
(`conversion` = purchase / view_product × 100, làm tròn 1 chữ số; top-8 mỗi danh sách; trang gộp `/products/12` → `/products/:id`.)
`GET .../events` → mảng `{ id, name, props:{}, path, sessionId, userId|null, time }`.

## 7. Chatbot AI (ĐÃ HOÀN THIỆN – không cần sửa)

| Method | Path | Ghi chú |
|---|---|---|
| POST | `/api/chat` | `{message (≤500 ký tự), conversationId?}` → `{conversationId, reply, products:[{id,name,price,imageUrl,categoryName}], mode:"ai"\|"fallback"}` |
| GET | `/api/chat/status` | `{aiConfigured, ready, indexedProducts, lastError}` (`ready=true` khi đã lập chỉ mục RAG xong) |
| DELETE | `/api/chat/{conversationId}` | Xóa lịch sử hội thoại. |
