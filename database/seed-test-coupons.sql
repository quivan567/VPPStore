-- Dữ liệu kiểm thử coupon cho database local.
-- Chạy lại giữ nguyên hạn dùng và số lượt của mã đã tạo.
INSERT INTO coupons (code, type, value, min_order, expires_at, active, usage_limit, used_count)
VALUES
    ('TEST7NGAY',     'PERCENT',    10,  50000, DATE_ADD(NOW(), INTERVAL  7 DAY), TRUE, 10, 0),
    ('TEST15NGAY',    'FIXED',     15000, 100000, DATE_ADD(NOW(), INTERVAL 15 DAY), TRUE, 10, 0),
    ('TEST30NGAY10K', 'FIXED',     10000,      0, DATE_ADD(NOW(), INTERVAL 30 DAY), TRUE, 10, 0),
    ('TEST30NGAY15',  'PERCENT',    15, 150000, DATE_ADD(NOW(), INTERVAL 30 DAY), TRUE, 10, 0)
ON DUPLICATE KEY UPDATE code = coupons.code;
