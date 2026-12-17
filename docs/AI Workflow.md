# AI Workflow

Cách Claude điều phối các AI khác trong dự án này. File này dành cho Claude và người dùng, không gửi cho các AI.

## Ai làm gì

| AI | Hợp với việc | Lưu ý từ dự án `learn-dotnet` |
|---|---|---|
| Groq | File ngắn, sửa nhỏ | Nhanh, nhưng câu trả lời dài hay bị cắt |
| OpenRouter | Code dài, logic khó | Chậm hơn, có 50 lượt miễn phí mỗi ngày |
| Gemini | Kiểm tra nội dung | Phải bắt xét từng câu, hỏi chung chung thì hay bỏ sót lỗi |
| Claude | Giao việc, kiểm tra, viết quy tắc | Không tự viết code của app |

## Các bước
1. Đọc yêu cầu và các ghi chú liên quan trong `D:\0 CS\English`.
2. Viết file nhiệm vụ `tasks/<name>.toml`, chia thành các việc nhỏ.
3. Chạy công cụ dùng chung từ `D:\0 CS\Obsidian`:
   `python tools/ai_task.py "D:/0 CS/english-app/tasks/<name>.toml"`
4. Kiểm tra: build, lint, chạy thử, đọc lại nội dung. Không chỉ dựa vào nhận xét của AI.
5. Nếu sai, gửi lại file hiện tại kèm lỗi cụ thể.
6. Ghi kết luận, cũng từ `D:\0 CS\Obsidian`:
   `python tools/ai_log.py --verdict PASS|MINOR|FAIL --chosen "..." --edits "..."`
7. Báo người dùng bằng tiếng Việt: AI nào làm gì, đã sửa gì, kiểm tra ra sao.

Nếu một AI lỗi hoặc hết lượt, báo người dùng. Không tự viết code thay.

## Mẫu file nhiệm vụ

Luôn dùng **đường dẫn đầy đủ**. Đường dẫn ngắn sẽ bị hiểu là nằm trong `D:\0 CS\Obsidian`.

~~~toml
title = "English app: <feature>"
request = "<what the user asked for>"
output = "`D:/0 CS/english-app/src/...`"

[[steps]]
ai = "openrouter"
task = "<short name>"
save = "D:/0 CS/english-app/src/<file>"
inputs = ["D:/0 CS/english-app/docs/Code Rules.md"]
prompt = '''
<full instructions in English>
Output only the code.
'''
~~~

## Giúp AI hiểu context

Các AI không nhớ lần gọi trước. Mỗi lời giao việc cần có:
- File cần viết và người dùng của nó.
- `Code Rules.md` trong `inputs` của mọi bước viết, sửa hoặc kiểm tra code.
- File mẫu hoặc file liên quan trong `inputs`.
- Giới hạn độ dài, lỗi cũ cần tránh, và phần phải giữ nguyên.

Chỉ gửi ghi chú mà việc đó cần, vì nội dung gửi đi sẽ tới dịch vụ bên ngoài. Không gửi API key hay thông tin cá nhân.

## Nhật ký và API key
- Mọi lần gọi được ghi vào `D:\0 CS\Obsidian\AI Log.md`, chung với dự án cũ. Tiêu đề bắt đầu bằng "English app:" để dễ tìm.
- API key chỉ nằm trong `D:\0 CS\Obsidian\.env`. Không chép sang đây.
