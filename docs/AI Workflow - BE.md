# AI Workflow - Backend

Cách Claude điều phối các AI khi làm **backend** (thư mục `server/`, .NET 8 + FastEndpoints). File này dành cho Claude và người dùng, không gửi cho các AI.

Ba phần làm việc tách biệt, mỗi phần có tài liệu và log riêng:

| Phần | Ai làm | Quy trình | Log |
|---|---|---|---|
| Frontend (`src/`) | Các AI, Claude kiểm tra | `docs/AI Workflow.md` | `AI Log.md`, `AI Evaluation.md` |
| **Backend (`server/`)** | **Các AI, Claude kiểm tra** | **file này** | **`AI Log - BE.md`, `AI Evaluation - BE.md`** |
| Database (`init.sql`, compose) | **Chỉ Claude, không gọi AI nào** | `docs/DB Workflow.md` | `DB Log.md` |

Khi làm phần nào thì chỉ ghi log của phần đó.

## Các bước
Giống `AI Workflow.md` (mục "Các bước"), khác ở các điểm sau.

1. **Hiểu yêu cầu.** Đọc `docs/Code Rules - BE.md`, file này và `init.sql` (cấu trúc bảng thật). Việc có thể tốn hơn khoảng 10.000 token: nói trước việc sẽ làm, ước tính, một phương án rẻ hơn, rồi chờ người dùng đồng ý.
2. **Viết file nhiệm vụ** `tasks/be-<name>.toml`. Mọi bước viết hoặc rà code có `docs/Code Rules - BE.md` và `init.sql` trong `inputs`. Không bao giờ đưa `.env` vào `inputs` hay vào prompt.
3. **Chạy công cụ** với `--area be` để log vào đúng file:
   `python tools/ai_task.py "tasks/be-<name>.toml" --area be`
4. **Kiểm tra:** `dotnet build` không lỗi, chạy server thật với DB `english_mysql` đang chạy, gọi endpoint bằng `curl` và so kết quả với dữ liệu trong DB, thử cả trường hợp lỗi (đầu vào sai, DB tắt). Đọc lại code theo `Code Rules - BE.md`.
5. **Sửa nếu sai:** lỗi lớn gửi lại cho AI, lỗi nhỏ Claude tự sửa (cùng định nghĩa như `AI Workflow.md`). Thay đổi cấu trúc bảng **không** làm ở đây: chuyển sang quy trình DB, Claude tự làm.
6. **Ghi kết luận:**
   `python tools/ai_log.py --area be --verdict PASS|MINOR|FAIL --chosen "..." --edits "..."`
7. **Ghi đánh giá** vào `AI Evaluation - BE.md` (cùng thang điểm 10 như `AI Evaluation.md`).
8. **Báo người dùng bằng tiếng Việt.**

Chỉ commit hoặc push khi người dùng yêu cầu.

## Quy tắc dùng chung
Phần "Khi một AI không hoạt động" và "Khi kết quả của AI có lỗi nhỏ" trong `AI Workflow.md` áp dụng y nguyên cho backend (retry 3 lần chỉ khi không phản hồi, đổi AI, Claude không viết code mới thay AI).

Gợi ý chọn AI cho backend: OpenRouter cho endpoint và truy vấn SQL (logic dài), Groq cho file nhỏ (`.csproj`, cấu hình), Gemini để rà từng endpoint.

## Bí mật
- Thông tin DB (host, user, mật khẩu) chỉ nằm trong `.env`. Không có trong mã nguồn, file nhiệm vụ, log hay prompt.
- Khi thử DB, Claude chạy lệnh bên trong container (`kiri exec english_mysql ...`) để không phải gõ mật khẩu.
