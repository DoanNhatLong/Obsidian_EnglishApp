# AI Workflow

Cách Claude điều phối các AI khác trong dự án này. File này dành cho Claude và người dùng, không gửi cho các AI.

**Phạm vi: chỉ frontend (`src/`).** Backend xem `docs/AI Workflow - BE.md`, database xem `docs/DB Workflow.md` (phần DB do Claude tự làm, không gọi AI). Log frontend ghi vào `AI Log.md` và `AI Evaluation.md`.

## Ai làm gì

| AI | Hợp với việc | Lưu ý từ dự án `learn-dotnet` |
|---|---|---|
| Groq | File ngắn, sửa nhỏ | Nhanh, nhưng câu trả lời dài hay bị cắt |
| OpenRouter | Code dài, logic khó | Chậm hơn, có 50 lượt miễn phí mỗi ngày |
| Gemini | Kiểm tra nội dung | Phải bắt xét từng câu, hỏi chung chung thì hay bỏ sót lỗi |
| Claude | Giao việc, kiểm tra, viết quy tắc | Không tự viết code của app |

## Các bước
Khi người dùng yêu cầu code, luôn làm theo thứ tự này.

1. **Hiểu yêu cầu.** Đọc yêu cầu, các ghi chú liên quan trong `D:\0 CS\English` và 3 file bắt buộc (`Code Rules.md`, file này, `Context.md`). Nếu việc có thể tốn hơn khoảng 10.000 token: nói trước việc sẽ làm, ước tính, một phương án rẻ hơn, rồi chờ người dùng đồng ý. Chưa đồng ý thì chưa làm tiếp.
2. **Viết file nhiệm vụ** `tasks/<name>.toml`, chia thành các việc nhỏ, mỗi bước giao cho một AI (xem bảng "Ai làm gì" và "Mẫu file nhiệm vụ").
3. **Chạy công cụ** trong chính `english-app` (thư mục gốc `D:\0 CS\english-app`):
   `python tools/ai_task.py "tasks/<name>.toml"`
   Công cụ gọi từng AI và ghi code vào đường dẫn `save`. Code mới do các AI viết, không phải Claude.
4. **Kiểm tra:** build, lint, chạy thử với dữ liệu thật, đọc lại code và nội dung theo `Code Rules.md`. Không chỉ dựa vào nhận xét của AI. Có thể giao Gemini rà từng hàm, nhưng kết luận cuối là của Claude.
5. **Sửa nếu sai.** Lỗi lớn: gửi lại cho AI đã viết file hiện tại kèm lỗi cụ thể. Lỗi nhỏ: Claude tự sửa (xem mục "Khi kết quả của AI có lỗi nhỏ"). Sau đó quay lại bước 4.
6. **Ghi kết luận**, cũng từ `english-app`:
   `python tools/ai_log.py --verdict PASS|MINOR|FAIL --chosen "..." --edits "..."`
7. **Ghi đánh giá** vào `AI Evaluation.md` ở thư mục gốc `english-app` (thêm một mục mới ở cuối file): mỗi AI làm gì, mắc bao nhiêu lỗi và lỗi gì, Claude đã sửa gì, điểm theo thang 10 (một chữ số thập phân, ví dụ 7.8/10) cho từng AI, cho Claude và cho cả tác vụ. Số liệu thời gian và token lấy từ `AI Log.md`. File này được commit, không đưa vào `.gitignore`.
8. **Báo người dùng bằng tiếng Việt:** AI nào làm gì, đã sửa gì, kiểm tra ra sao, và AI nào đã phải thay thế (nếu có).

Chỉ commit hoặc push khi người dùng yêu cầu.

## Khi một AI không hoạt động
Mỗi bước bắt buộc phải có người làm xong. Không chờ lâu, không bỏ dở.

1. **Retry có giới hạn:** tối đa **3 lần** thử lại cho cùng một AI, và **chỉ khi AI không phản hồi** (hết thời gian chờ, mất kết nối, HTTP 502 hoặc 503). Mỗi lần gọi chờ tối đa 300 giây. Nếu AI có phản hồi nhưng báo lỗi (sai key, hết hạn mức trong ngày, từ chối yêu cầu) thì không thử lại, chuyển ngay sang bước 2.
2. **Đổi AI:** nếu vẫn lỗi sau lần thử lại cuối, giao đúng bước đó cho một AI khác, với cùng prompt và cùng `inputs`. Thứ tự ưu tiên:

| Bước đang làm | AI bị lỗi | Thay bằng (lần lượt) |
|---|---|---|
| Viết code ngắn, sửa nhỏ | Groq | OpenRouter, rồi Gemini |
| Viết code dài, logic khó | OpenRouter | Gemini, rồi Groq |
| Kiểm tra nội dung | Gemini | OpenRouter, rồi Groq |

3. **Mỗi AI thay thế cũng được thử theo cùng quy tắc** (tối đa 3 lần thử lại, chỉ khi không phản hồi), rồi mới sang AI kế tiếp.
4. **Khi một bước không có AI nào chạy được, Claude không tự viết code thay.** Việc viết code mới luôn thuộc về AI khác.
5. **Chỉ khi cả 3 AI đều không làm được** thì Claude dừng và báo người dùng, kèm lỗi của từng AI.
6. **Ghi lại:** trong `ai_log.py`, mục `--edits` nêu rõ AI nào lỗi, vì sao, và AI nào làm thay. Báo cáo cuối cho người dùng cũng nêu điều này.

Lưu ý: `tools/ai_task.py` hiện chỉ thử lại 2 lần (20 giây, 60 giây) và cả với HTTP 429, nên **chưa khớp** với quy tắc 3 lần ở trên. Công cụ cũng **chưa tự đổi sang AI khác**. Cho tới khi công cụ được sửa, Claude đổi AI bằng cách sửa trường `ai` của bước đó trong file `.toml` rồi chạy lại bước đó.

## Khi kết quả của AI có lỗi nhỏ
Ở bước 5, nếu lỗi nhỏ và rõ ràng thì **Claude được tự sửa trực tiếp**, không cần gửi lại cho AI.
- Lỗi nhỏ là lỗi sửa được trong vài dòng của một file mà không đổi logic hay cấu trúc: import thừa hoặc thiếu, lỗi chính tả, sai tên biến, thiếu dấu, sai kiểu dữ liệu đơn giản, text nằm sai chỗ.
- Lỗi lớn (sai logic, thiếu cả một chức năng, phải viết lại một phần đáng kể, hoặc sửa xong vẫn không build được) thì gửi lại cho AI theo bước 5 như bình thường.
- Sau khi tự sửa, Claude chạy lại bước 4 (build, lint, chạy thử).
- Ghi trong `--edits` của `ai_log.py` và trong báo cáo cho người dùng chính xác Claude đã sửa gì ở file nào.
- Claude vẫn không viết mới cả file hay một chức năng mới.

## Mẫu file nhiệm vụ

Đường dẫn ngắn được hiểu là nằm trong `english-app` (ví dụ `src/App.tsx`). Với ghi chú trong vault `D:\0 CS\English`, luôn dùng **đường dẫn đầy đủ**.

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
- Công cụ nằm trong `tools/` của `english-app` (copy từ `D:\0 CS\Obsidian\tools`, chạy độc lập, không cần qua bên Obsidian).
- Mọi lần gọi được ghi vào `AI Log.md` ở thư mục gốc `english-app`.
- API key nằm trong `.env` ở thư mục gốc của `english-app` (đã có trong `.gitignore`, không bao giờ commit). `D:\0 CS\Obsidian\.env` là bản gốc của dự án cũ.
- Không dán key vào file nhiệm vụ, ghi chú, log hay lời giao việc cho AI.
