# DB Workflow

Cách làm việc với **database** (`init.sql`, `docker-compose.yml`, container `english_mysql`). File này dành cho Claude và người dùng.

## Quy tắc chính
**Mọi việc liên quan tới DB do Claude tự làm. Không gọi agent hay AI nào** (Groq, OpenRouter, Gemini, Agent tool). Khác với frontend và backend. Lý do: DB giữ dữ liệu thật và mật khẩu, không đưa ra dịch vụ bên ngoài. Vì vậy phần này **không có** `tasks/*.toml`, không chạy `ai_task.py`, không có `AI Evaluation`.

## Các bước
1. **Hiểu yêu cầu.** Việc lớn hơn khoảng 10.000 token thì báo trước như thường lệ.
2. **Sửa `init.sql`** (hoặc compose) theo quy ước dưới đây.
3. **Thử trên bản tạm trước:** MySQL tạm trong thư mục scratchpad (cổng khác 3307), chạy `init.sql` hai lần (phải chạy lại được), thử từng ràng buộc bị từ chối đúng, thử cascade. Xong thì tắt đúng tiến trình mình đã bật.
4. **Áp dụng lên `english_mysql`** chỉ khi người dùng đồng ý, vì `init.sql` chỉ tự chạy khi volume còn trống. Áp lên DB đang có dữ liệu nghĩa là xóa bảng: nói rõ dữ liệu nào sẽ mất rồi hỏi. `kiri compose down -v` xóa cả dữ liệu, không tự chạy.
5. **Kiểm tra** bên trong container (`kiri exec english_mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ...'`): bảng, số dòng, ràng buộc, charset.
6. **Ghi vào `DB Log.md`** (thêm mục mới ở cuối): ngày, thay đổi gì, vì sao, đã thử ở đâu, kết quả, có áp lên `english_mysql` chưa.
7. **Báo người dùng bằng tiếng Việt**, luôn nêu: đường dẫn `init.sql`, đã thêm/sửa/xóa gì (bảng, cột, index, dữ liệu mẫu), và vì sao.

Nếu thay đổi cấu trúc bảng làm hỏng endpoint backend, báo người dùng và xử lý endpoint theo `AI Workflow - BE.md`.

## Nạp nội dung từ vault
`init.sql` chỉ tạo cấu trúc. Nội dung Level 2 nằm trong vault và được nạp bằng:
1. `node scripts/seed-level2.mjs` (kiểm tra vault, tạo `db/seed-level2.sql`, sai thì không ghi file).
2. Nạp vào container: `kiri exec -i english_mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4' < db/seed-level2.sql`.
Chạy lại bao nhiêu lần cũng được (xóa rồi nạp lại câu của unit đó trong một giao dịch), nhưng `Id` của câu thay đổi mỗi lần.

## Quy ước schema (theo `project_ticket`)
- MySQL 8, InnoDB, `utf8mb4` / `utf8mb4_unicode_ci`.
- Tên bảng và cột PascalCase, khóa chính `Id INT AUTO_INCREMENT`, khóa ngoại đặt tên `FK_<Bang>_<Ten>`, unique `UQ_...`, check `CK_...`.
- Ràng buộc đặt ở DB bất cứ khi nào có thể (khóa ngoại, unique, CHECK). Quy tắc DB không ép được (ví dụ đúng 5 câu mỗi từ) thì ghi chú trong `init.sql` và để script nhập vault kiểm tra.
- `init.sql` chạy lại được: `DROP TABLE IF EXISTS` rồi tạo lại.
- Tên bảng phân biệt hoa thường trong container.

## Bí mật và an toàn
- Mật khẩu chỉ ở `.env`. Không đọc `.env`, không in mật khẩu ra, không đưa vào log.
- Không gửi nội dung DB hay `init.sql` cho AI nào.
- Không đụng tới `train_mysql` hay bất kỳ container nào của `project_ticket`.
