-- Dữ liệu mẫu bổ sung. Chạy riêng trên database stationery đã có danh mục.
ALTER TABLE products
    ADD COLUMN IF NOT EXISTS brand VARCHAR(80),
    ADD COLUMN IF NOT EXISTS product_type VARCHAR(80),
    ADD COLUMN IF NOT EXISTS original_price DECIMAL(12,0);

CREATE TEMPORARY TABLE catalog_expansion_seed AS
SELECT 'Bút viết' AS category, 'Bút chì bấm Pentel GraphGear 500 0.5 mm' AS name, 'Pentel' AS brand, 'Bút chì' AS product_type,
       'Bút chì kim dùng để ghi chép và phác thảo.' AS description, 139000 AS price, 22 AS quantity, '/products/pentel-graphgear-500.jpg' AS image_url
UNION ALL SELECT 'Bút viết', 'Bút chì gỗ Faber-Castell 9000 HB', 'Faber-Castell', 'Bút chì', 'Bút chì gỗ ngòi HB dùng cho học tập và phác thảo.', 18000, 64, '/products/faber-castell-9000-hb.jpg'
UNION ALL SELECT 'Bút viết', 'Bút máy Pilot Kakuno ngòi F', 'Pilot', 'Bút máy', 'Bút mực ngòi nhỏ dùng để luyện chữ và viết hằng ngày.', 249000, 16, '/products/pilot-kakuno-f.jpg'
UNION ALL SELECT 'Bút viết', 'Bút máy Thiên Long FTC-02', 'Thiên Long', 'Bút máy', 'Bút mực dành cho học sinh luyện viết.', 37000, 37, '/products/thien-long-ftc-02.jpg'
UNION ALL SELECT 'Bút viết', 'Bút gel Pilot G2 0.7 mm đen', 'Pilot', 'Bút gel', 'Mực gel đen dùng để ghi chép và ký tên.', 36000, 48, '/products/pilot-g2-07-den.jpg'
UNION ALL SELECT 'Bút viết', 'Bút bi Thiên Long TL-08 đỏ', 'Thiên Long', 'Bút bi', 'Bút bi mực đỏ dùng để ghi chú và đánh dấu.', 6500, 90, '/products/thien-long-tl-08-do.jpg'
UNION ALL SELECT 'Giấy', 'Giấy in A4 IK Copy 70 gsm, 500 tờ', 'IK Copy', 'Giấy in A4', 'Giấy A4 dùng cho tài liệu và bản in hằng ngày.', 78000, 36, '/products/ik-copy-a4-70.jpg'
UNION ALL SELECT 'Giấy', 'Giấy in A4 Copy Plus PP-003 70 gsm, 500 tờ', 'Copy Plus', 'Giấy in A4', 'Một ram giấy A4 định lượng 70 gsm.', 95000, 52, '/products/copy-plus-a4-70.jpg'
UNION ALL SELECT 'Giấy', 'Giấy in A3 Double A 80 gsm, 500 tờ', 'Double A', 'Giấy in A3', 'Giấy khổ A3 dùng để in bảng biểu và sơ đồ.', 185000, 24, '/products/double-a-a3-80.jpg'
UNION ALL SELECT 'Giấy', 'Giấy in A5 IK Copy 70 gsm, 500 tờ', 'IK Copy', 'Giấy in A5', 'Giấy khổ A5 dùng cho phiếu và tài liệu nhỏ.', 46000, 0, '/products/ik-copy-a5-70.jpg'
UNION ALL SELECT 'Dụng cụ văn phòng', 'Bìa lá Plus A4 trong suốt, bộ 10 cái', 'Plus', 'Bìa hồ sơ', 'Bìa nhựa trong để phân loại và giữ phẳng tài liệu.', 29000, 40, '/products/plus-bia-la-a4-10.jpg'
UNION ALL SELECT 'Dụng cụ học tập', 'Thước kẻ Deli 30 cm trong suốt', 'Deli', 'Thước kẻ', 'Thước nhựa có vạch chia milimét.', 12000, 75, '/products/deli-thuoc-30cm.jpg'
UNION ALL SELECT 'Dụng cụ học tập', 'Máy tính khoa học Flexio Fx-509VN', 'Flexio', 'Máy tính cầm tay', 'Máy tính khoa học 244 chức năng, phù hợp cho học tập và tính toán hằng ngày.', 389000, 25, '/products/may-tinh/artboard_1_copy_a8c9d709215c4c6585c2cd8ca198f43f_master.webp'
UNION ALL SELECT 'Dụng cụ học tập', 'Máy tính khoa học Flexio Fx-799VN', 'Flexio', 'Máy tính cầm tay', 'Máy tính khoa học có màn hình hiển thị biểu thức và hỗ trợ tính toán hình học.', 699000, 18, '/products/may-tinh/artboard_1_copy_ec54543338d34f5c9f19ae8b6d9c2142_master.jpg';

START TRANSACTION;

-- Bổ sung loại còn thiếu cho các sản phẩm trong dữ liệu mẫu ban đầu.
UPDATE products p
JOIN categories c ON c.id = p.category_id
JOIN (
    SELECT 'Bút viết' AS category_name, 'Bút bi Thiên Long TL-027 xanh' AS name, 'Bút bi' AS product_type
    UNION ALL SELECT 'Bút viết', 'Bút gel Uni-ball Signo 0.5 đen', 'Bút gel'
    UNION ALL SELECT 'Bút viết', 'Bút chì gỗ 2B Staedtler', 'Bút chì'
    UNION ALL SELECT 'Bút viết', 'Bút lông bảng Thiên Long WB-03 xanh', 'Bút lông bảng'
    UNION ALL SELECT 'Bút viết', 'Bút dạ quang Stabilo Boss (bộ 4 màu)', 'Bút dạ quang'
    UNION ALL SELECT 'Bút viết', 'Bút máy học sinh Ink Pen', 'Bút máy'
    UNION ALL SELECT 'Bút viết', 'Bút xóa kéo Plus 5mm', 'Bút xóa'
    UNION ALL SELECT 'Bút viết', 'Bút bi Pilot cũ (ngừng kinh doanh)', 'Bút bi'

    UNION ALL SELECT 'Vở - Sổ tay', 'Vở kẻ ngang 96 trang Hồng Hà', 'Vở kẻ ngang'
    UNION ALL SELECT 'Vở - Sổ tay', 'Vở ô ly 200 trang Campus', 'Vở ô ly'
    UNION ALL SELECT 'Vở - Sổ tay', 'Sổ tay lò xo A5 kẻ ngang', 'Sổ lò xo'
    UNION ALL SELECT 'Vở - Sổ tay', 'Sổ tay bìa da A5 có dây đóng', 'Sổ bìa da'
    UNION ALL SELECT 'Vở - Sổ tay', 'Sổ ghi chú bỏ túi A6', 'Sổ ghi chú'

    UNION ALL SELECT 'Giấy', 'Giấy note vàng 3x3 Pronoto', 'Giấy ghi chú'
    UNION ALL SELECT 'Giấy', 'Giấy in A4 Double A 70gsm (ram 500 tờ)', 'Giấy in A4'
    UNION ALL SELECT 'Giấy', 'Giấy in A4 Excel 80gsm (ram 500 tờ)', 'Giấy in A4'
    UNION ALL SELECT 'Giấy', 'Giấy decal A4 (xấp 50 tờ)', 'Giấy decal'
    UNION ALL SELECT 'Giấy', 'Giấy kiểm tra kẻ ngang (xấp 20 tờ)', 'Giấy kiểm tra'

    UNION ALL SELECT 'Dụng cụ học tập', 'Hộp bút màu sáp 12 màu Thiên Long', 'Màu sáp'
    UNION ALL SELECT 'Dụng cụ học tập', 'Thước kẻ nhựa 20cm Deli', 'Thước kẻ'
    UNION ALL SELECT 'Dụng cụ học tập', 'Compa học sinh kim loại', 'Compa'
    UNION ALL SELECT 'Dụng cụ học tập', 'Tẩy bút chì Pentel Hi-Polymer', 'Tẩy bút chì'
    UNION ALL SELECT 'Dụng cụ học tập', 'Gọt bút chì có hộp đựng', 'Gọt bút chì'
    UNION ALL SELECT 'Dụng cụ học tập', 'Hộp bút vải Oxford khóa kéo', 'Hộp bút'

    UNION ALL SELECT 'Dụng cụ văn phòng', 'Kẹp bướm đen 32mm (hộp 12 cái)', 'Kẹp giấy'
    UNION ALL SELECT 'Dụng cụ văn phòng', 'Ghim bấm số 10 (hộp 1000 cái)', 'Bấm kim & ghim bấm'
    UNION ALL SELECT 'Dụng cụ văn phòng', 'Bấm kim Deli số 10', 'Bấm kim & ghim bấm'
    UNION ALL SELECT 'Dụng cụ văn phòng', 'Băng keo trong 2cm x 50m', 'Băng keo & hồ dán'
    UNION ALL SELECT 'Dụng cụ văn phòng', 'Kéo văn phòng Deli 17cm', 'Kéo văn phòng'
    UNION ALL SELECT 'Dụng cụ văn phòng', 'File còng bìa 7cm khổ A4', 'Bìa hồ sơ'
    UNION ALL SELECT 'Dụng cụ văn phòng', 'Bìa nhựa trong A4 (xấp 10 cái)', 'Bìa hồ sơ'
    UNION ALL SELECT 'Dụng cụ văn phòng', 'Hồ dán khô UHU 8g', 'Băng keo & hồ dán'
) original_product ON BINARY original_product.category_name = BINARY c.name
    AND BINARY original_product.name = BINARY p.name
SET p.product_type = original_product.product_type
WHERE p.product_type IS NULL OR TRIM(p.product_type) = '';

-- Sửa định lượng của bản mẫu Copy Plus đã nạp từ phiên bản trước.
UPDATE products
SET name = 'Giấy in A4 Copy Plus PP-003 70 gsm, 500 tờ',
    description = CASE
        WHEN description = 'Một ram giấy A4 định lượng 80 gsm.' THEN 'Một ram giấy A4 định lượng 70 gsm.'
        ELSE description
    END
WHERE name = 'Giấy in A4 Copy Plus 80 gsm, 500 tờ'
  AND brand = 'Copy Plus' AND product_type = 'Giấy in A4';

UPDATE products p
JOIN categories c ON c.id = p.category_id
JOIN catalog_expansion_seed sample ON BINARY sample.name = BINARY p.name
    AND BINARY sample.category = BINARY c.name
    AND BINARY sample.brand = BINARY p.brand AND BINARY sample.product_type = BINARY p.product_type
SET p.image_url = sample.image_url
WHERE p.image_url IS NULL OR p.image_url = '';

INSERT INTO products (category_id, name, brand, product_type, description, price, quantity, image_url, status)
SELECT c.id, sample.name, sample.brand, sample.product_type, sample.description, sample.price, sample.quantity, sample.image_url, TRUE
FROM catalog_expansion_seed sample
JOIN categories c ON BINARY c.name = BINARY sample.category
WHERE NOT EXISTS (SELECT 1 FROM products p WHERE BINARY p.name = BINARY sample.name);

-- Sản phẩm khuyến mãi vẫn xuất hiện trong danh mục tương ứng.
INSERT INTO products (category_id, name, product_type, description, price, original_price, quantity, image_url, status)
SELECT c.id, promo.name, promo.product_type, promo.description, promo.price, promo.original_price, promo.quantity, promo.image_url, TRUE
FROM (
    SELECT 'Bút viết' AS category, 'Bộ 5 bút gel bấm pastel' AS name, 'Bút gel' AS product_type,
           'Bộ 5 bút gel dạng bấm với thân màu xanh mint, xanh dương, hồng, tím và vàng pastel.' AS description,
           39000 AS price, 59000 AS original_price, 32 AS quantity, '/products/khuyen-mai/but-gel-pastel.webp' AS image_url
    UNION ALL SELECT 'Vở - Sổ tay', 'Sổ lò xo A5 bìa xanh sage', 'Sổ lò xo',
           'Sổ khổ A5 với bìa xanh sage, gáy lò xo kim loại và giấy màu kem.', 49000, 69000, 24, '/products/khuyen-mai/so-lo-xo-a5.webp'
    UNION ALL SELECT 'Giấy', 'Bộ 4 xấp giấy ghi chú pastel', 'Giấy ghi chú',
           'Bốn xấp giấy ghi chú vuông có keo dán, gồm xanh mint, hồng, xanh dương và tím nhạt.', 25000, 35000, 40, '/products/khuyen-mai/giay-ghi-chu-pastel.webp'
    UNION ALL SELECT 'Dụng cụ học tập', 'Hộp bút vải canvas xanh nhạt', 'Hộp bút',
           'Hộp bút vải canvas xanh nhạt có khóa kéo, dùng đựng bút và đồ dùng học tập nhỏ.', 59000, 89000, 20, '/products/khuyen-mai/hop-but-vai.webp'
    UNION ALL SELECT 'Dụng cụ văn phòng', 'Bộ 6 kẹp bướm pastel', 'Kẹp giấy',
           'Bộ sáu kẹp bướm thép với tay cầm gập, gồm các màu xanh mint, hồng và vàng.', 19000, 25000, 45, '/products/khuyen-mai/kep-giay-pastel.webp'
) promo
JOIN categories c ON BINARY c.name = BINARY promo.category
WHERE NOT EXISTS (
    SELECT 1 FROM products p WHERE p.category_id = c.id AND BINARY p.name = BINARY promo.name
);

COMMIT;
DROP TEMPORARY TABLE catalog_expansion_seed;
