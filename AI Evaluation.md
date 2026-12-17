# AI Evaluation

Mỗi lần người dùng giao một việc code, Claude ghi vào đây: các AI đã làm gì, mắc bao nhiêu lỗi, Claude đã sửa gì, và chấm điểm theo thang 10 (một chữ số thập phân, ví dụ 7.8/10). Mới nhất nằm cuối file. Số liệu thời gian và token lấy từ `AI Log.md`.

## Thang điểm
Điểm là đánh giá của Claude, không phải số đo chính xác. Mỗi điểm dựa trên kết quả thật khi chạy và kiểm tra, không dựa vào lời tự nhận xét của AI.

| Điểm | Ý nghĩa |
|---|---|
| 9.0 - 10 | Đúng ngay lần đầu, không cần sửa |
| 7.0 - 8.9 | Dùng được, lỗi nhỏ hoặc đúng sau một vòng sửa |
| 5.0 - 6.9 | Có lỗi chặn hoặc nhiều lỗi, cần gửi lại để sửa |
| 3.0 - 4.9 | Sai nhiều, gần như phải làm lại, hoặc bỏ sót lỗi quan trọng khi kiểm tra |
| 0 - 2.9 | Không dùng được |

Với AI viết code: chấm theo việc code chạy đúng yêu cầu, số và mức độ lỗi. Với AI kiểm tra (review): chấm theo lỗi thật tìm được, lỗi quan trọng bỏ sót và nhận xét sai. Với Claude: chấm theo cách giao việc, kiểm tra và sửa.

---

## 2026-12-17 - Script đọc vault ra JSON (`scripts/build-data.mjs`)

**Yêu cầu:** script Node đọc ghi chú Vocabulary trong vault và ghi ra JSON để web đọc. Phương án đầy đủ: OpenRouter viết, Gemini rà.
**Kết quả cuối:** đạt. Chạy trên vault thật ra đúng 20 từ, 4 ca lỗi trên vault giả đều báo đúng. Log: MINOR.

| Bước | AI | Việc | Thời gian | Token | Kết quả |
|---|---|---|---|---|---|
| 1 | OpenRouter | Viết script lần đầu (146 dòng) | 45s | 3551 | Chạy thất bại trên ghi chú thật |
| 2 | Gemini | Rà từng hàm | 4s | 4010 | Tìm được 2 lỗi, bỏ sót lỗi chặn |
| 3 | OpenRouter | Sửa theo danh sách lỗi cụ thể | 61s | 5365 | Sửa đủ 6 lỗi, còn 1 lỗi nhỏ |
| 4 | Claude | Chạy thử, sửa lỗi nhỏ, thử 4 ca lỗi | - | - | Đạt |

### Lỗi theo từng AI
**OpenRouter, bản đầu: 6 lỗi**
1. Lỗi chặn: dòng phân cách `|---|` bị đếm thành một từ, nên báo "9 hàng thay vì 8". Nguyên nhân: tưởng bảng bắt đầu ngay sau tiêu đề, nhưng thực tế có một dòng trống.
2. Hàng không đủ 5 ô bị bỏ qua im lặng, trái yêu cầu "fail loudly".
3. Ghi file từng Unit ngay trong vòng lặp, nên một Unit lỗi vẫn để lại file của Unit trước (ghi dở).
4. Phần `## Notes` chưa thực sự bị loại khỏi vùng phân tích.
5. Dòng log ghi cứng "20 words".
6. Kiểm tra "bảng chồng lấn" không có ý nghĩa.

**Gemini: tìm được 2 lỗi thật, bỏ sót 3, nhận xét sai 3**
- Tìm đúng: ghi file dở dang (lỗi 3) và `## Notes` chưa cắt (lỗi 4).
- Bỏ sót lỗi chặn số 1 và hai lỗi 2, 5.
- Nhận xét sai: ghi `parseTable` là "OK", yêu cầu 7 (bỏ dòng phân cách) và yêu cầu 9 (kiểm tra số hàng) là PASS, trong khi đúng hàm đó làm script sập trên ghi chú thật.
- Điểm mạnh: nhanh (4s), trình bày từng hàm và từng yêu cầu rõ ràng, nhưng thiếu việc chạy thử trên dữ liệu thật.

**OpenRouter, vòng sửa: sửa đủ 6 lỗi, còn 1 lỗi nhỏ**
- Lỗi còn lại: hàng có hơn 5 ô bị cắt ngầm vì bộ lọc `idx < 6`. Lỗi này có từ bản đầu và chưa nằm trong danh sách gửi đi.

### Claude đã làm
- Viết file nhiệm vụ gồm cả đặc tả JSON, giới hạn, quy tắc kiểm tra.
- Chạy script, phát hiện lỗi chặn mà bước review không thấy, rồi gửi lại cho OpenRouter kèm toàn bộ lỗi cụ thể (6 điểm) thay vì chỉ nói "sai".
- Tự sửa lỗi nhỏ: thêm hàm `splitRow`, thay hai chỗ chia cột, để hàng có hơn 5 ô báo lỗi thay vì bị cắt (khoảng 6 dòng).
- Kiểm tra: đối chiếu 20 từ trong JSON với ghi chú gốc, và thử 4 ca (hàng 6 ô, sai thứ tự `#`, thiếu một từ, hai Unit hợp lệ) trên vault giả trong thư mục tạm, không đụng vault thật.

### Điểm
| Bên | Điểm | Lý do ngắn |
|---|---|---|
| OpenRouter, bản đầu | **5.5/10** | Cấu trúc và JSON đúng, nhưng sập trên ghi chú thật và có 6 lỗi |
| Gemini, review | **4.5/10** | Nhanh và có cấu trúc, nhưng bỏ sót lỗi chặn và khen đúng hàm bị lỗi |
| OpenRouter, vòng sửa | **8.3/10** | Sửa đủ 6 lỗi đúng chỗ, còn 1 lỗi nhỏ từ trước |
| Claude | **7.8/10** | Bắt được lỗi bằng cách chạy thật và gửi lỗi cụ thể, nhưng đặc tả ban đầu không nói rõ có dòng trống sau tiêu đề, và để review chạy trước khi tự chạy thử |
| **Cả tác vụ** | **7.5/10** | Kết quả cuối đúng, cần một vòng sửa và một chỉnh nhỏ |

### Rút ra cho lần sau
- Chạy thử script trên dữ liệu thật **trước** khi giao Gemini rà, để lỗi chặn không lọt vào bước review.
- Khi mô tả định dạng bảng, nêu rõ cả dòng trống và cấu trúc dòng giữa tiêu đề và bảng.
- Với yêu cầu "fail loudly", ghi rõ từng tình huống phải báo lỗi (hàng thiếu ô, hàng thừa ô) thay vì chỉ nói chung.
- Review của Gemini chỉ đáng tin khi kèm yêu cầu truy vết bằng tay trên một dòng dữ liệu cụ thể, và khi đã có kết quả chạy thật.
