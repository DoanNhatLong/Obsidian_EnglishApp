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

## 2026-12-18 - Nạp 100 câu Level 2 của Unit 2 vào `english_app`

- **Thay đổi:** thêm `db/seed-level2.sql` (sinh bởi `scripts/seed-level2.mjs` từ vault: `INSERT IGNORE` 20 từ, xóa rồi nạp lại câu của unit trong một giao dịch). Bỏ dữ liệu mẫu (20 từ và 5 câu) khỏi `init.sql`, vì seed là nguồn dữ liệu duy nhất.
- **Vì sao:** `GET round` đọc từ DB; với 5 câu mẫu chỉ ra 1 câu mỗi lượt.
- **Đã thử:** MySQL tạm (init rồi seed: 0 dòng rồi 20 từ, 100 câu) và container thật (nạp 2 lần: vẫn 20 từ, 100 câu, mỗi từ đúng 5 câu). `GET round` trả 10 câu khác nhau mỗi lượt.
- **Áp lên `english_mysql`:** có (người dùng đồng ý làm phần B). Dữ liệu cũ bị thay: 5 câu mẫu `compulsory` (cùng nội dung đã nằm trong 100 câu mới).

## 2026-12-21 - Thêm bảng và 60 câu Grammar của Unit 2

- **Thay đổi:** thêm vào `init.sql` hai bảng `GrammarWords` (Unit, Word, Pair) và `GrammarSentences`; thêm `scripts/seed-grammar.mjs` sinh `db/seed-grammar.sql` từ vault (6 từ, mỗi từ 10 câu).
- **Vì sao:** Level 2 Grammar lấy ngẫu nhiên 18 câu (mỗi từ 3). Tách bảng để 6 từ này không lọt vào lượt Vocabulary và nạp lại bên này không xóa bên kia.
- **Đã thử:** MySQL 8.0 tạm (init 2 lần, seed 2 lần, mỗi từ 10 câu, CHECK chặn câu không có chỗ trống), đã xóa container tạm.
- **Áp lên `english_mysql`:** có, chỉ chạy 2 lệnh `CREATE TABLE` mới và seed; dữ liệu Vocabulary giữ nguyên.

## 2026-12-29 - Đổi từ precious thành previous (Unit 2)
- Vault đổi (theo yêu cầu người dùng): từ 18 của Vocabulary, `Words\previous.md`, 5 câu 86-90 của Vocabulary Exercises viết lại cho nghĩa "trước đó".
- `db/seed-level2.sql` tạo lại bằng `scripts/seed-level2.mjs` (20 từ, 100 câu).
- Chưa nạp vào `english_mysql` vì Kiri chưa chạy. Còn phải xóa dòng từ cũ: `DELETE FROM Words WHERE Unit = 2 AND Word = 'precious'` sau khi nạp seed.
- Đã nạp `db/seed-level2.sql` vào `english_mysql` và xóa dòng `precious` (Unit 2) cũ. Kết quả: Unit 2 có 20 từ, 100 câu, `previous` có 5 câu, không còn `precious`.
