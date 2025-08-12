-- Test data for Vote Show integration based on vote-master-show data
-- This inserts sample data to test the voting system functionality

-- Insert test acts (based on real Vote Show data)
INSERT INTO vote_acts (id, name, description, created_at, updated_at) VALUES 
('c9351aca-df24-44e6-9819-c937356dd416', 'Thế giới Bling Bling', 'Ngọc, Duy, Long, Thùy, Ân', '2025-08-08T07:06:00.674637+00:00', '2025-08-10T10:47:48.709022+00:00'),
('6403917a-fc04-4764-aaf1-529764034340', 'Phi Thường', 'Nhi, Châu, Dung', '2025-08-08T07:06:00.674637+00:00', '2025-08-10T11:39:42.792666+00:00'),
('7d5d139c-0de9-4b25-b944-2424221a00c1', 'Người lặng thầm', 'Thu, Vũ, Hiền, Ngọc', '2025-08-08T07:06:00.674637+00:00', '2025-08-10T11:40:02.583639+00:00'),
('a329ac21-c451-4bcb-92d5-f0b762acae54', 'Zumba chachacha', 'Tuẩn, Vi, Thành, Hân, Tài, Vân', '2025-08-08T07:06:00.674637+00:00', '2025-08-10T11:40:42.061659+00:00'),
('2b254449-9b86-4a90-911d-39b4978b9402', 'Em nên dừng lại', 'Kho', '2025-08-08T07:06:00.674637+00:00', '2025-08-10T11:41:13.790375+00:00');

-- Insert test judges (based on real Vote Show data)
INSERT INTO vote_judges (id, name, genlink, created_at, updated_at) VALUES 
('5e36898a-0624-4472-87f4-9ad5e5ac613b', 'Mrs. Nguyễn Ngọc Như', 'judge-nhu-001', '2025-08-09T12:31:08.7147+00:00', '2025-08-09T12:31:33.980041+00:00'),
('13965e23-c2c3-40cf-8770-f753ff5eed78', 'Mr. Trần Thanh Tâm', 'judge-tam-002', '2025-08-09T12:31:18.449102+00:00', '2025-08-09T12:31:35.983676+00:00'),
('a550592e-b34a-466f-806e-7e2aa3d0faff', 'Mr. Trần Tuấn Tú', 'judge-tu-003', '2025-08-09T12:31:26.105406+00:00', '2025-08-09T12:31:37.583631+00:00'),
('01da4618-3aa8-4727-9a07-3f1094c72f07', 'Mrs. Ngụy Kim Thanh', 'judge-thanh-004', '2025-08-09T12:30:47.578794+00:00', '2025-08-12T05:02:39.809516+00:00');

-- Insert scoring criteria (based on real Vote Show data)
INSERT INTO vote_scoring_criteria (id, name, description, min_score, max_score, weight, display_order, created_at, updated_at) VALUES 
('f73de4a1-36d3-4eb6-8008-9a10ba603749', 'Chạm vào tương lai', 'Thể hiện rõ hình ảnh bộ phận trong tương lai. Có sự gắn kết với tầm nhìn & chiến lược KTT. Làm khán giả "nhìn thấy" tương lai qua tiết mục.', 1, 25, 1.0, 1, '2025-08-09T13:48:58.442845+00:00', '2025-08-09T13:48:58.442845+00:00'),
('e1b6c63d-7d92-4962-b706-24d8928fc25b', 'Dấu ấn sáng tạo', 'Ý tưởng mới mẻ, khác biệt, "không trộn lẫn" với đội khác. Cách dẫn dắt câu chuyện cuốn hút, bất ngờ. Khéo léo lồng ghép bản sắc bộ phận.', 1, 20, 1.0, 2, '2025-08-09T13:48:58.442845+00:00', '2025-08-09T15:28:09.019725+00:00'),
('6549c8be-54de-44e1-aca3-4a07ec6458e6', 'Năng lượng đồng đội', 'Số lượng thành viên tham gia. Phối hợp ăn ý. Thể hiện được tinh thần We are one.', 1, 15, 1.0, 3, '2025-08-09T13:48:58.442845+00:00', '2025-08-09T14:14:58.24054+00:00'),
('7a576bf2-e3a0-42a3-b627-6314a48cefaf', 'Ma thuật sân khấu', 'Khai thác tối đa LED, âm thanh, ánh sáng, đạo cụ. Đồng bộ trang phục – màu sắc – hiệu ứng. Màn trình diễn sôi động, lôi cuốn.', 1, 15, 1.0, 4, '2025-08-09T13:48:58.442845+00:00', '2025-08-09T13:48:58.442845+00:00'),
('1e09a11c-79ca-4d86-8421-199696852f60', 'Cảm xúc đọng lại', 'Gây ấn tượng mạnh với khán giả. Tạo cảm xúc tích cực: hào hứng, tự hào, truyền cảm hứng. Kết thúc đọng lại thông điệp sâu sắc.', 1, 15, 1.0, 5, '2025-08-09T13:48:58.442845+00:00', '2025-08-09T13:48:58.442845+00:00'),
('bdce3eba-9f72-46be-bd67-721782b25e47', 'Kỹ thuật biểu diễn', 'Thời lượng đúng quy định, nhịp tiết tấu hợp lý. Không bị lỗi kỹ thuật gây gián đoạn.', 1, 10, 1.0, 6, '2025-08-09T13:48:58.442845+00:00', '2025-08-09T13:48:58.442845+00:00');

-- Insert some sample scores for testing
INSERT INTO vote_scores (judge_id, act_id, score, created_at, updated_at) VALUES 
('5e36898a-0624-4472-87f4-9ad5e5ac613b', 'c9351aca-df24-44e6-9819-c937356dd416', 85.5, now(), now()),
('5e36898a-0624-4472-87f4-9ad5e5ac613b', '6403917a-fc04-4764-aaf1-529764034340', 78.0, now(), now()),
('13965e23-c2c3-40cf-8770-f753ff5eed78', 'c9351aca-df24-44e6-9819-c937356dd416', 82.0, now(), now()),
('13965e23-c2c3-40cf-8770-f753ff5eed78', '7d5d139c-0de9-4b25-b944-2424221a00c1', 90.5, now(), now());

-- Insert detailed scores (sample)
INSERT INTO vote_detailed_scores (judge_id, act_id, criteria_id, score, notes, created_at, updated_at) VALUES 
('5e36898a-0624-4472-87f4-9ad5e5ac613b', 'c9351aca-df24-44e6-9819-c937356dd416', 'f73de4a1-36d3-4eb6-8008-9a10ba603749', 20, 'Tương lai rõ ràng, gắn kết tốt', now(), now()),
('5e36898a-0624-4472-87f4-9ad5e5ac613b', 'c9351aca-df24-44e6-9819-c937356dd416', 'e1b6c63d-7d92-4962-b706-24d8928fc25b', 18, 'Ý tưởng sáng tạo', now(), now()),
('5e36898a-0624-4472-87f4-9ad5e5ac613b', 'c9351aca-df24-44e6-9819-c937356dd416', '6549c8be-54de-44e1-aca3-4a07ec6458e6', 13, 'Đội hình đông, phối hợp tốt', now(), now()),
('5e36898a-0624-4472-87f4-9ad5e5ac613b', 'c9351aca-df24-44e6-9819-c937356dd416', '7a576bf2-e3a0-42a3-b627-6314a48cefaf', 12, 'Hiệu ứng đẹp', now(), now()),
('5e36898a-0624-4472-87f4-9ad5e5ac613b', 'c9351aca-df24-44e6-9819-c937356dd416', '1e09a11c-79ca-4d86-8421-199696852f60', 14, 'Cảm xúc tốt', now(), now()),
('5e36898a-0624-4472-87f4-9ad5e5ac613b', 'c9351aca-df24-44e6-9819-c937356dd416', 'bdce3eba-9f72-46be-bd67-721782b25e47', 8, 'Kỹ thuật ổn', now(), now());