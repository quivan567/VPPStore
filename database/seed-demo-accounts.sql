-- Tài khoản demo từ seed.sql. Giữ nguyên bản ghi nếu email đã tồn tại.

INSERT INTO users (full_name, email, password, phone, address, role, status, created_at, updated_at) VALUES ('Quản trị viên', 'admin@vpp.vn', '$2b$10$m9CnEdcYOoJ0R4LTnct1Gey.TCh02FB9zqJWEPWwBDszIntD.v0GS', '0900000001', '1 Võ Văn Ngân, Thủ Đức, TP.HCM', 'ADMIN', TRUE, NOW(), NOW())
ON DUPLICATE KEY UPDATE id = users.id;

INSERT INTO users (full_name, email, password, phone, address, role, status, created_at, updated_at) VALUES ('Nguyễn Văn An', 'an@gmail.com', '$2b$10$63El1Au4mzRGqOZA.hvyUOedHjgGDLH/nQ9SbfwOEHDvn2PXiB1b2', '0912345678', '12 Nguyễn Huệ, Quận 1, TP.HCM', 'CUSTOMER', TRUE, NOW(), NOW())
ON DUPLICATE KEY UPDATE id = users.id;

INSERT INTO users (full_name, email, password, phone, address, role, status, created_at, updated_at) VALUES ('Trần Thị Bình', 'binh@gmail.com', '$2b$10$63El1Au4mzRGqOZA.hvyUOedHjgGDLH/nQ9SbfwOEHDvn2PXiB1b2', '0987654321', '45 Lê Lợi, Quận 3, TP.HCM', 'CUSTOMER', TRUE, NOW(), NOW())
ON DUPLICATE KEY UPDATE id = users.id;
