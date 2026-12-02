-- MariaDB schema - Website ban van phong pham (6 bang, chi thanh toan COD, gio hang luu Session nen KHONG co bang cart)
-- Chay (PowerShell, tu thu muc goc du an):
--   mysql -u root -p --default-character-set=utf8mb4 -e "source database/schema.sql"
--   Sau schema, nap seed-catalog-snapshot.sql, seed-demo-accounts.sql va seed-test-coupons.sql vao stationery.
-- Luu y: backend dung JPA ddl-auto=update nen cung tu tao bang; file nay la tai lieu thiet ke / dung de tao DB thu cong.

CREATE DATABASE IF NOT EXISTS stationery CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE stationery;

CREATE TABLE IF NOT EXISTS users (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    password    VARCHAR(100) NOT NULL COMMENT 'BCrypt',
    phone       VARCHAR(15),
    address     VARCHAR(255),
    avatar_image MEDIUMBLOB,
    avatar_version VARCHAR(36),
    role        VARCHAR(20)  NOT NULL DEFAULT 'CUSTOMER' COMMENT 'CUSTOMER | ADMIN',
    status      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    status      BOOLEAN      NOT NULL DEFAULT TRUE COMMENT 'TRUE = hien thi, FALSE = an',
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subcategories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category_id BIGINT NOT NULL,
    name VARCHAR(80) NOT NULL,
    UNIQUE (category_id, name),
    FOREIGN KEY (category_id) REFERENCES categories (id)
);

CREATE TABLE IF NOT EXISTS brands (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS subcategory_brands (
    subcategory_id BIGINT NOT NULL,
    brand_id BIGINT NOT NULL,
    PRIMARY KEY (subcategory_id, brand_id),
    FOREIGN KEY (subcategory_id) REFERENCES subcategories (id),
    FOREIGN KEY (brand_id) REFERENCES brands (id)
);

CREATE TABLE IF NOT EXISTS products (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    category_id BIGINT        NOT NULL,
    subcategory_id BIGINT,
    brand_id BIGINT,
    name        VARCHAR(200)  NOT NULL,
    brand       VARCHAR(80),
    product_type VARCHAR(80),
    description VARCHAR(2000),
    price       DECIMAL(12,0) NOT NULL,
    original_price DECIMAL(12,0),
    quantity    INT           NOT NULL DEFAULT 0 COMMENT 'ton kho',
    image_url   VARCHAR(500),
    status      BOOLEAN       NOT NULL DEFAULT TRUE COMMENT 'TRUE = dang ban, FALSE = an',
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id),
    FOREIGN KEY (subcategory_id) REFERENCES subcategories (id),
    FOREIGN KEY (brand_id) REFERENCES brands (id),
    INDEX idx_products_category (category_id),
    INDEX idx_products_name (name)
);

CREATE TABLE IF NOT EXISTS promotion_campaigns (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    starts_at   TIMESTAMP(6) NOT NULL,
    ends_at     TIMESTAMP(6) NOT NULL,
    enabled     BOOLEAN NOT NULL,
    discount_percent INT
);

CREATE TABLE IF NOT EXISTS promotion_products (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    campaign_id BIGINT NOT NULL,
    product_id  BIGINT NOT NULL,
    sale_price  DECIMAL(12,0) NOT NULL,
    custom_price BOOLEAN,
    CONSTRAINT uk_promotion_product UNIQUE (campaign_id, product_id),
    INDEX idx_promotion_product (product_id),
    CONSTRAINT fk_promotion_campaign FOREIGN KEY (campaign_id) REFERENCES promotion_campaigns(id),
    CONSTRAINT fk_promotion_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS orders (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id          BIGINT        NOT NULL,
    order_code       VARCHAR(30)   NOT NULL UNIQUE,
    recipient_name   VARCHAR(100)  NOT NULL,
    phone            VARCHAR(15)   NOT NULL,
    shipping_address VARCHAR(255)  NOT NULL,
    note             VARCHAR(500),
    order_date       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    payment_deadline DATETIME(6),
    total_amount     DECIMAL(12,0) NOT NULL DEFAULT 0,
    discount_amount  DECIMAL(12,0) NOT NULL DEFAULT 0,
    coupon_code      VARCHAR(30),
    payment_method   VARCHAR(20)   NOT NULL DEFAULT 'COD' COMMENT 'COD | VNPAY',
    payment_status   VARCHAR(20)   NOT NULL DEFAULT 'UNPAID' COMMENT 'UNPAID | PAID',
    order_status     VARCHAR(30)   NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING | CONFIRMED | SHIPPING | COMPLETED | CANCELLED',
    created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id),
    INDEX idx_orders_user (user_id),
    INDEX idx_orders_date (order_date),
    INDEX idx_orders_payment_expiry (payment_method, payment_status, order_status, payment_deadline)
);

CREATE TABLE IF NOT EXISTS order_items (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id     BIGINT        NOT NULL,
    product_id   BIGINT        NOT NULL,
    product_name VARCHAR(200)  NOT NULL COMMENT 'ten tai thoi diem mua',
    unit_price   DECIMAL(12,0) NOT NULL COMMENT 'gia tai thoi diem mua',
    quantity     INT           NOT NULL,
    subtotal     DECIMAL(12,0) NOT NULL,
    CONSTRAINT fk_items_order   FOREIGN KEY (order_id)   REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products (id),
    INDEX idx_items_order (order_id),
    INDEX idx_items_product (product_id)
);

-- Lich su cap nhat trang thai don hang (admin tracking timeline)
CREATE TABLE IF NOT EXISTS order_status_logs (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id          BIGINT       NOT NULL,
    from_status       VARCHAR(30)  COMMENT 'NULL = tao don',
    to_status         VARCHAR(30)  NOT NULL,
    note              VARCHAR(1000) COMMENT 'ghi chu noi bo',
    customer_message  VARCHAR(1000) COMMENT 'thong bao gui khach (tuy chon)',
    changed_by        BIGINT,
    created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_status_logs_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_status_logs_user  FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE SET NULL,
    INDEX idx_status_logs_order (order_id)
);

-- Thong bao in-app cho khach (dat hang, thanh toan, cap nhat trang thai don)
CREATE TABLE IF NOT EXISTS notifications (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT        NOT NULL,
    order_id    BIGINT        NULL,
    type        VARCHAR(30)   NOT NULL COMMENT 'ORDER_PLACED | PAYMENT_SUCCESS | ORDER_STATUS',
    title       VARCHAR(200)  NOT NULL,
    message     VARCHAR(1000) NOT NULL,
    is_read     BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user  FOREIGN KEY (user_id)  REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE SET NULL,
    INDEX idx_notifications_user_created (user_id, created_at),
    INDEX idx_notifications_user_unread (user_id, is_read)
);

-- Thanh toan online (VNPay): moi lan khach bam thanh toan = 1 giao dich, 1 don co the thu nhieu lan
CREATE TABLE IF NOT EXISTS payment_transactions (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id            BIGINT        NOT NULL,
    provider            VARCHAR(20)   NOT NULL DEFAULT 'VNPAY',
    txn_ref             VARCHAR(50)   NOT NULL UNIQUE COMMENT 'vnp_TxnRef',
    amount              DECIMAL(12,0) NOT NULL,
    status              VARCHAR(20)   NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING | SUCCESS | FAILED',
    response_code       VARCHAR(10)   COMMENT 'vnp_ResponseCode',
    transaction_status  VARCHAR(10)   COMMENT 'vnp_TransactionStatus',
    provider_txn_no     VARCHAR(30)   COMMENT 'vnp_TransactionNo',
    bank_code           VARCHAR(20),
    card_type           VARCHAR(20),
    pay_date            VARCHAR(14)   COMMENT 'vnp_PayDate yyyyMMddHHmmss',
    created_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_payment_tx_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    INDEX idx_payment_tx_order (order_id)
);

CREATE TABLE IF NOT EXISTS coupons (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    code         VARCHAR(30)   NOT NULL UNIQUE,
    type         VARCHAR(20)   NOT NULL COMMENT 'PERCENT | FIXED',
    value        DECIMAL(12,0) NOT NULL,
    min_order    DECIMAL(12,0) NOT NULL DEFAULT 0,
    expires_at   DATETIME,
    active       BOOLEAN       NOT NULL DEFAULT TRUE,
    usage_limit  INT,
    used_count   INT           NOT NULL DEFAULT 0
);

-- 1 tai khoan chi dung moi ma giam gia toi da 1 lan
CREATE TABLE IF NOT EXISTS coupon_usages (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    coupon_id   BIGINT   NOT NULL,
    user_id     BIGINT   NOT NULL,
    order_id    BIGINT   NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_coupon_usages_coupon FOREIGN KEY (coupon_id) REFERENCES coupons (id) ON DELETE CASCADE,
    CONSTRAINT fk_coupon_usages_user   FOREIGN KEY (user_id)   REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_coupon_usages_order  FOREIGN KEY (order_id)  REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT uk_coupon_usages_coupon_user UNIQUE (coupon_id, user_id),
    INDEX idx_coupon_usages_user (user_id)
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    token_hash  VARCHAR(64)  NOT NULL,
    expires_at  DATETIME     NOT NULL,
    used_at     DATETIME,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_reset_hash (token_hash)
);

CREATE TABLE IF NOT EXISTS chat_conversations (
    id          VARCHAR(64) PRIMARY KEY,
    user_id     BIGINT,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_messages (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    conversation_id  VARCHAR(64)  NOT NULL,
    role             VARCHAR(20)  NOT NULL,
    content          VARCHAR(4000) NOT NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chat_msg_conversation FOREIGN KEY (conversation_id) REFERENCES chat_conversations (id) ON DELETE CASCADE,
    INDEX idx_chat_msg_conversation (conversation_id)
);

-- User Tracking: moi dong la 1 su kien hanh vi (FE gui POST /api/tracking). user_id NULL = khach.
CREATE TABLE IF NOT EXISTS tracking_events (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_name  VARCHAR(50)   NOT NULL COMMENT 'page_view | search | search_results | view_product | add_to_cart | purchase | chat_open | chat_message | login | register | logout',
    label       VARCHAR(255)  COMMENT 'nhan thong ke nhanh: ten san pham / tu khoa / duong dan da gop /:id',
    page_path   VARCHAR(255)  NOT NULL,
    props       VARCHAR(2000) COMMENT 'JSON du lieu kem theo',
    session_id  VARCHAR(64)   NOT NULL,
    user_id     BIGINT,
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tracking_name_time (event_name, created_at),
    INDEX idx_tracking_created (created_at)
);
