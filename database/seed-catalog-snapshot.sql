-- Danh mục và sản phẩm VPP Store xuất ngày 02/12/2026.
-- Nạp sau schema.sql vào database có danh mục trống.
DELIMITER //
BEGIN NOT ATOMIC
    DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
    START TRANSACTION;
    IF EXISTS (SELECT 1 FROM categories) OR EXISTS (SELECT 1 FROM brands) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Catalog snapshot requires an empty catalog';
    END IF;

    INSERT INTO categories (id, name, description, status, created_at, updated_at) VALUES
        (1, 'Bút viết', 'Bút bi, bút gel, bút chì, bút lông, bút dạ quang và các loại bút khác', 1, '2026-11-29 02:42:50', '2026-11-29 02:42:50'),
        (2, 'Vở - Sổ tay', 'Vở học sinh, sổ tay, sổ ghi chú các loại', 1, '2026-11-29 02:42:50', '2026-11-29 02:42:50'),
        (3, 'Giấy', 'Giấy in, giấy note, giấy decal và các loại giấy văn phòng', 1, '2026-11-29 02:42:50', '2026-11-29 02:42:50'),
        (4, 'Dụng cụ học tập', 'Thước, compa, tẩy, gọt bút chì, hộp bút, màu vẽ', 1, '2026-11-29 02:42:50', '2026-11-29 02:42:50'),
        (5, 'Dụng cụ văn phòng', 'Kẹp, ghim, bấm kim, băng keo, kéo, file hồ sơ', 1, '2026-11-29 02:42:50', '2026-11-29 02:42:50');

    INSERT INTO subcategories (id, category_id, name) VALUES
        (1, 1, 'Bút bi'),
        (2, 1, 'Bút gel'),
        (3, 1, 'Bút chì'),
        (4, 1, 'Bút lông bảng'),
        (5, 1, 'Bút dạ quang'),
        (6, 1, 'Bút máy'),
        (7, 1, 'Bút xóa'),
        (8, 2, 'Vở kẻ ngang'),
        (9, 2, 'Vở ô ly'),
        (10, 2, 'Sổ lò xo'),
        (11, 2, 'Sổ bìa da'),
        (12, 2, 'Sổ ghi chú'),
        (13, 3, 'Giấy ghi chú'),
        (14, 3, 'Giấy in A4'),
        (15, 3, 'Giấy decal'),
        (16, 3, 'Giấy kiểm tra'),
        (17, 4, 'Màu sáp'),
        (18, 4, 'Thước kẻ'),
        (19, 4, 'Compa'),
        (20, 4, 'Tẩy bút chì'),
        (21, 4, 'Gọt bút chì'),
        (22, 4, 'Hộp bút'),
        (23, 5, 'Kẹp giấy'),
        (24, 5, 'Bấm kim & ghim bấm'),
        (25, 5, 'Băng keo & hồ dán'),
        (26, 5, 'Kéo văn phòng'),
        (27, 5, 'Bìa hồ sơ'),
        (28, 3, 'Giấy in A3'),
        (29, 3, 'Giấy in A5'),
        (30, 4, 'Máy tính cầm tay');

    INSERT INTO brands (id, name) VALUES
        (1, 'Pentel'),
        (2, 'Faber-Castell'),
        (3, 'Pilot'),
        (4, 'Thiên Long'),
        (5, 'IK Copy'),
        (6, 'Copy Plus'),
        (7, 'Double A'),
        (8, 'Plus'),
        (9, 'Deli'),
        (10, 'Flexio');

    INSERT INTO subcategory_brands (subcategory_id, brand_id) VALUES
        (1, 4),
        (2, 3),
        (3, 1),
        (3, 2),
        (6, 3),
        (6, 4),
        (14, 5),
        (14, 6),
        (18, 9),
        (27, 8),
        (28, 7),
        (29, 5),
        (30, 10);

    INSERT INTO products (id, category_id, subcategory_id, brand_id, name, brand, product_type, description, price, original_price, quantity, image_url, status, created_at, updated_at) VALUES
        (1, 1, 1, NULL, 'Bút bi Thiên Long TL-027 xanh', NULL, 'Bút bi', 'Bút bi nét 0.5mm, mực xanh ra đều, khô nhanh, thân nhựa nhẹ. Phù hợp học sinh, sinh viên viết hằng ngày.', 5000, NULL, 200, '/products/p01.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (2, 1, 2, NULL, 'Bút gel Uni-ball Signo 0.5 đen', NULL, 'Bút gel', 'Bút gel mực đen đậm, nét 0.5mm, viết êm không lem. Phù hợp ghi chép và ký tên.', 22000, NULL, 120, '/products/p02.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (3, 1, 3, NULL, 'Bút chì gỗ 2B Staedtler', NULL, 'Bút chì', 'Bút chì 2B đậm nét, ruột chống gãy. Dùng cho học sinh làm bài trắc nghiệm và vẽ phác thảo.', 6000, NULL, 300, '/products/p03.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (4, 1, 4, NULL, 'Bút lông bảng Thiên Long WB-03 xanh', NULL, 'Bút lông bảng', 'Mực xanh, dễ lau sạch trên bảng trắng. Dùng cho lớp học và phòng họp.', 12000, NULL, 150, '/products/p04.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (5, 1, 5, NULL, 'Bút dạ quang Stabilo Boss (bộ 4 màu)', NULL, 'Bút dạ quang', 'Bộ 4 màu vàng, hồng, xanh lá, cam. Mực sáng không thấm qua giấy, tiện đánh dấu ý chính khi học.', 65000, NULL, 80, '/products/p05.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (6, 1, 6, NULL, 'Bút máy học sinh Ink Pen', NULL, 'Bút máy', 'Ngòi êm, giúp luyện chữ đẹp, kèm 1 ống mực xanh. Phù hợp học sinh tiểu học và cấp 2.', 45000, NULL, 60, '/products/p06.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (7, 1, 7, NULL, 'Bút xóa kéo Plus 5mm', NULL, 'Bút xóa', 'Bút xóa kéo băng 5mm, xóa sạch ngay lập tức, không cần chờ khô.', 18000, NULL, 90, '/products/p07.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (8, 2, 8, NULL, 'Vở kẻ ngang 96 trang Hồng Hà', NULL, 'Vở kẻ ngang', 'Giấy trắng định lượng 70gsm, kẻ ngang rõ nét, chống lem mực, bìa cứng cáp.', 9000, NULL, 400, '/products/p08.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:09:23'),
        (9, 2, 9, NULL, 'Vở ô ly 200 trang Campus', NULL, 'Vở ô ly', 'Vở ô ly 200 trang, giấy dày mịn, bìa họa tiết đẹp. Dành cho học sinh cấp 2, cấp 3.', 18000, NULL, 250, '/products/p09.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:09:23'),
        (10, 2, 10, NULL, 'Sổ tay lò xo A5 kẻ ngang', NULL, 'Sổ lò xo', 'Sổ lò xo gập 360 độ, 160 trang, giấy dày. Phù hợp ghi chú công việc và học tập.', 35000, NULL, 100, '/products/p10.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:09:23'),
        (11, 2, 11, NULL, 'Sổ tay bìa da A5 có dây đóng', NULL, 'Sổ bìa da', 'Bìa giả da sang trọng, có dây đóng và dây đánh dấu trang, 200 trang. Thích hợp làm quà tặng.', 85000, NULL, 40, '/products/p11.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:09:23'),
        (12, 2, 12, NULL, 'Sổ ghi chú bỏ túi A6', NULL, 'Sổ ghi chú', 'Sổ A6 nhỏ gọn, 80 trang, dễ mang theo. Ghi nhanh lịch hẹn và ý tưởng.', 15000, NULL, 178, '/products/p12.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 08:15:45'),
        (13, 3, 13, NULL, 'Giấy note vàng 3x3 Pronoto', NULL, 'Giấy ghi chú', 'Giấy ghi chú có keo dính, 100 tờ mỗi xấp. Dán lên màn hình hoặc sách vở để nhắc việc.', 12000, NULL, 220, '/products/p13.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (14, 3, 14, NULL, 'Giấy in A4 Double A 70gsm (ram 500 tờ)', NULL, 'Giấy in A4', 'Giấy trắng sáng, định lượng 70gsm, chạy máy in và photocopy êm, ít kẹt giấy.', 78000, NULL, 100, '/products/p14.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (15, 3, 14, NULL, 'Giấy in A4 Excel 80gsm (ram 500 tờ)', NULL, 'Giấy in A4', 'Giấy A4 định lượng 80gsm dày dặn, in hai mặt không lộ chữ. Dùng cho tài liệu quan trọng.', 92000, NULL, 80, '/products/p15.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (16, 3, 15, NULL, 'Giấy decal A4 (xấp 50 tờ)', NULL, 'Giấy decal', 'Giấy decal A4 dán sẵn, in nhãn, tem, sticker bằng máy in laser và máy in phun.', 55000, NULL, 59, '/products/p16.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 08:15:45'),
        (17, 3, 16, NULL, 'Giấy kiểm tra kẻ ngang (xấp 20 tờ)', NULL, 'Giấy kiểm tra', 'Giấy kiểm tra kẻ ngang, có ô ghi họ tên và điểm. Dùng cho bài kiểm tra trên lớp.', 8000, NULL, 149, '/products/p17.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 08:15:45'),
        (18, 4, 17, NULL, 'Hộp bút màu sáp 12 màu Thiên Long', NULL, 'Màu sáp', 'Bút màu sáp 12 màu tươi sáng, không độc hại, dễ tô. Phù hợp học sinh tiểu học.', 28000, NULL, 130, '/products/p18.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (19, 4, 18, NULL, 'Thước kẻ nhựa 20cm Deli', NULL, 'Thước kẻ', 'Thước nhựa trong suốt 20cm, vạch chia rõ ràng, bền, không cong vênh.', 5000, NULL, 250, '/products/p19.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (20, 4, 19, NULL, 'Compa học sinh kim loại', NULL, 'Compa', 'Compa kim loại chắc chắn, vẽ đường tròn chính xác. Dùng cho môn Toán và Vẽ kỹ thuật. (Tạm hết hàng)', 25000, NULL, 0, '/products/p20.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (21, 4, 20, NULL, 'Tẩy bút chì Pentel Hi-Polymer', NULL, 'Tẩy bút chì', 'Tẩy trắng mềm, xóa sạch nét chì không làm rách giấy, ít vụn.', 8000, NULL, 200, '/products/p21.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (22, 4, 21, NULL, 'Gọt bút chì có hộp đựng', NULL, 'Gọt bút chì', 'Gọt bút chì lưỡi thép, có hộp hứng phoi gọn gàng, an toàn cho trẻ nhỏ.', 7000, NULL, 180, '/products/p22.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (23, 4, 22, NULL, 'Hộp bút vải Oxford khóa kéo', NULL, 'Hộp bút', 'Hộp bút vải Oxford chống nước, khóa kéo êm, sức chứa lớn. Nhiều màu để chọn.', 40000, NULL, 73, '/products/p23.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 08:15:45'),
        (24, 5, 23, NULL, 'Kẹp bướm đen 32mm (hộp 12 cái)', NULL, 'Kẹp giấy', 'Kẹp bướm kim loại sơn đen 32mm, kẹp chắc tập tài liệu dày đến 1cm.', 14000, NULL, 140, '/products/p24.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (25, 5, 24, NULL, 'Ghim bấm số 10 (hộp 1000 cái)', NULL, 'Bấm kim & ghim bấm', 'Ghim bấm số 10 dùng cho bấm kim mini, mạ chống gỉ.', 6000, NULL, 200, '/products/p25.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (26, 5, 24, NULL, 'Bấm kim Deli số 10', NULL, 'Bấm kim & ghim bấm', 'Bấm kim số 10 nhỏ gọn, bấm được 12 tờ, lò xo bền. Tiện cho bàn làm việc.', 32000, NULL, 60, '/products/p26.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (27, 5, 25, NULL, 'Băng keo trong 2cm x 50m', NULL, 'Băng keo & hồ dán', 'Băng keo trong suốt khổ 2cm, độ dính cao, dùng dán giấy và đóng gói nhỏ.', 9000, NULL, 200, '/products/p27.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (28, 5, 26, NULL, 'Kéo văn phòng Deli 17cm', NULL, 'Kéo văn phòng', 'Kéo lưỡi thép không gỉ, tay cầm êm, cắt giấy gọn. Phù hợp văn phòng và học sinh.', 22000, NULL, 88, '/products/p28.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (29, 5, 27, NULL, 'File còng bìa 7cm khổ A4', NULL, 'Bìa hồ sơ', 'File còng bìa cứng bản 7cm, chứa nhiều tài liệu, có túi để tên nhãn ở gáy.', 38000, NULL, 99, '/products/p29.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 08:15:45'),
        (30, 5, 27, NULL, 'Bìa nhựa trong A4 (xấp 10 cái)', NULL, 'Bìa hồ sơ', 'Bìa nhựa trong suốt A4 đựng tài liệu, bảo vệ giấy khỏi bụi và nước.', 20000, NULL, 117, '/products/p30.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (31, 5, 25, NULL, 'Hồ dán khô UHU 8g', NULL, 'Băng keo & hồ dán', 'Hồ khô dạng thỏi, dán giấy chắc, không nhăn giấy, không độc hại.', 15000, NULL, 109, '/products/p31.jpg', 1, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (32, 1, 1, NULL, 'Bút bi Pilot cũ (ngừng kinh doanh)', NULL, 'Bút bi', 'Sản phẩm đã ngừng kinh doanh - dùng để demo chức năng ẩn sản phẩm của Admin.', 10000, NULL, 5, '/products/p32.jpg', 0, '2026-11-29 02:42:50', '2026-12-02 06:11:38'),
        (33, 1, 3, 1, 'Bút chì bấm Pentel GraphGear 500 0.5 mm', 'Pentel', 'Bút chì', 'Bút chì kim dùng để ghi chép và phác thảo.', 139000, NULL, 22, '/products/pentel-graphgear-500.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (34, 1, 3, 2, 'Bút chì gỗ Faber-Castell 9000 HB', 'Faber-Castell', 'Bút chì', 'Bút chì gỗ ngòi HB dùng cho học tập và phác thảo.', 18000, NULL, 64, '/products/faber-castell-9000-hb.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (35, 1, 6, 3, 'Bút máy Pilot Kakuno ngòi F', 'Pilot', 'Bút máy', 'Bút mực ngòi nhỏ dùng để luyện chữ và viết hằng ngày.', 249000, NULL, 16, '/products/pilot-kakuno-f.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (36, 1, 6, 4, 'Bút máy Thiên Long FTC-02', 'Thiên Long', 'Bút máy', 'Bút mực dành cho học sinh luyện viết.', 37000, NULL, 37, '/products/thien-long-ftc-02.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (37, 1, 2, 3, 'Bút gel Pilot G2 0.7 mm đen', 'Pilot', 'Bút gel', 'Mực gel đen dùng để ghi chép và ký tên.', 36000, NULL, 48, '/products/pilot-g2-07-den.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (38, 1, 1, 4, 'Bút bi Thiên Long TL-08 đỏ', 'Thiên Long', 'Bút bi', 'Bút bi mực đỏ dùng để ghi chú và đánh dấu.', 6500, NULL, 90, '/products/thien-long-tl-08-do.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (39, 3, 14, 5, 'Giấy in A4 IK Copy 70 gsm, 500 tờ', 'IK Copy', 'Giấy in A4', 'Giấy A4 dùng cho tài liệu và bản in hằng ngày.', 78000, NULL, 36, '/products/ik-copy-a4-70.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (40, 3, 14, 6, 'Giấy in A4 Copy Plus PP-003 70 gsm, 500 tờ', 'Copy Plus', 'Giấy in A4', 'Một ram giấy A4 định lượng 70 gsm.', 95000, NULL, 52, '/products/copy-plus-a4-70.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (41, 3, 28, 7, 'Giấy in A3 Double A 80 gsm, 500 tờ', 'Double A', 'Giấy in A3', 'Giấy khổ A3 dùng để in bảng biểu và sơ đồ.', 185000, NULL, 24, '/products/double-a-a3-80.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (42, 3, 29, 5, 'Giấy in A5 IK Copy 70 gsm, 500 tờ', 'IK Copy', 'Giấy in A5', 'Giấy khổ A5 dùng cho phiếu và tài liệu nhỏ.', 46000, NULL, 0, '/products/ik-copy-a5-70.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (43, 5, 27, 8, 'Bìa lá Plus A4 trong suốt, bộ 10 cái', 'Plus', 'Bìa hồ sơ', 'Bìa nhựa trong để phân loại và giữ phẳng tài liệu.', 29000, NULL, 40, '/products/plus-bia-la-a4-10.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (44, 4, 18, 9, 'Thước kẻ Deli 30 cm trong suốt', 'Deli', 'Thước kẻ', 'Thước nhựa có vạch chia milimét.', 12000, NULL, 75, '/products/deli-thuoc-30cm.jpg', 1, '2026-12-02 05:36:23', '2026-12-02 05:53:42'),
        (48, 4, 30, 10, 'Máy tính khoa học Flexio Fx-509VN', 'Flexio', 'Máy tính cầm tay', 'Máy tính khoa học 244 chức năng, phù hợp cho học tập và tính toán hằng ngày.', 389000, NULL, 25, '/products/may-tinh/artboard_1_copy_a8c9d709215c4c6585c2cd8ca198f43f_master.webp', 1, '2026-12-02 06:02:52', '2026-12-02 06:02:52'),
        (49, 4, 30, 10, 'Máy tính khoa học Flexio Fx-799VN', 'Flexio', 'Máy tính cầm tay', 'Máy tính khoa học có màn hình hiển thị biểu thức và hỗ trợ tính toán hình học.', 699000, NULL, 18, '/products/may-tinh/artboard_1_copy_ec54543338d34f5c9f19ae8b6d9c2142_master.jpg', 1, '2026-12-02 06:02:52', '2026-12-02 06:02:52'),
        (51, 1, 2, NULL, 'Bộ 5 bút gel bấm pastel', NULL, 'Bút gel', 'Bộ 5 bút gel dạng bấm với thân màu xanh mint, xanh dương, hồng, tím và vàng pastel.', 39000, 59000, 32, '/products/khuyen-mai/but-gel-pastel.webp', 1, '2026-12-02 06:23:18', '2026-12-02 06:23:18'),
        (52, 4, 22, NULL, 'Hộp bút vải canvas xanh nhạt', NULL, 'Hộp bút', 'Hộp bút vải canvas xanh nhạt có khóa kéo, dùng đựng bút và đồ dùng học tập nhỏ.', 59000, 89000, 20, '/products/khuyen-mai/hop-but-vai.webp', 1, '2026-12-02 06:23:18', '2026-12-02 06:23:18'),
        (53, 5, 23, NULL, 'Bộ 6 kẹp bướm pastel', NULL, 'Kẹp giấy', 'Bộ sáu kẹp bướm thép với tay cầm gập, gồm các màu xanh mint, hồng và vàng.', 19000, 25000, 44, '/products/khuyen-mai/kep-giay-pastel.webp', 1, '2026-12-02 06:23:18', '2026-12-02 08:38:18'),
        (54, 3, 13, NULL, 'Bộ 4 xấp giấy ghi chú pastel', NULL, 'Giấy ghi chú', 'Bốn xấp giấy ghi chú vuông có keo dán, gồm xanh mint, hồng, xanh dương và tím nhạt.', 25000, 35000, 38, '/products/khuyen-mai/giay-ghi-chu-pastel.webp', 1, '2026-12-02 06:23:18', '2026-12-02 08:38:18'),
        (55, 2, 10, NULL, 'Sổ lò xo A5 bìa xanh sage', NULL, 'Sổ lò xo', 'Sổ khổ A5 với bìa xanh sage, gáy lò xo kim loại và giấy màu kem.', 49000, 69000, 24, '/products/khuyen-mai/so-lo-xo-a5.webp', 1, '2026-12-02 06:23:18', '2026-12-02 06:23:18');

    COMMIT;
END//
DELIMITER ;
