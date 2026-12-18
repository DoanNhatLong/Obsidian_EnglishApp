---
type: log
tags: [db, log]
---
# DB Log

Nhật ký thay đổi database, cũ nhất ở trên. Claude tự làm và tự ghi (không có AI nào tham gia), xem `docs/DB Workflow.md`.

## 2026-12-18 - Tạo database `english_app` cho Level 2

- **Thay đổi:** thêm `init.sql` (bảng `Words`, `Level2Sentences`, khóa ngoại cascade, unique, CHECK đúng một chỗ trống `___`, dữ liệu mẫu 20 từ Unit 2 và 5 câu `compulsory`); thêm `docker-compose.yml` (container `english_mysql`, cổng 127.0.0.1:3307) và `.env.example`.
- **Vì sao:** Level 2 lấy ngẫu nhiên 10 câu qua API nên nội dung chuyển từ JSON sang DB.
- **Đã thử:** MySQL 8.4.7 tạm (chạy 2 lần, mỗi ràng buộc từ chối đúng, cascade) rồi container MySQL 8.0.46 (nạp lần đầu, khởi động lại 2 lần, dữ liệu còn).
- **Áp lên `english_mysql`:** có (khởi tạo lần đầu, volume mới).
