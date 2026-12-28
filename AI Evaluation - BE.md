# AI Evaluation - Backend

Đánh giá các AI khi làm backend (`server/`). Cách ghi và thang điểm giống `AI Evaluation.md`: mỗi lần giao việc thêm một mục ở cuối, nêu mỗi AI làm gì, lỗi gì, Claude sửa gì, điểm theo thang 10 (một chữ số thập phân) cho từng AI, Claude và cả tác vụ. Số liệu thời gian và token lấy từ `AI Log - BE.md`.

---

## 2026-12-18 - Endpoint `GET /api/units/{unit}/level2/round` (server/, .NET 8 + FastEndpoints)

Mức đầy đủ: 3 file viết bằng OpenRouter, rà bằng Gemini, một vòng sửa. Kiểm tra bằng `dotnet build`, `dotnet test` (6 test, DB thật), `curl` vào server thật (200, 400, 404, 500 khi tắt DB).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| OpenRouter | `Program.cs`, `GetRoundEndpoint.cs`, `RoundEndpointTests.cs`; sau đó sửa lại hình dạng phản hồi | Lần đầu: thuộc tính `[FromRoute]` không tồn tại trong FastEndpoints (không build được, Claude xóa 2 dòng). Phản hồi lỗi kèm `words: []` và `questions: []`, phản hồi 200 kèm `"error": null`, cảnh báo CS0108. Sau vòng sửa: không còn lỗi, còn 1 cảnh báo xUnit2013 (không ảnh hưởng) | 7.8/10 |
| Gemini | Rà 7 mục theo `Code Rules - BE.md` | Báo PASS 7/7 nhưng bỏ sót lỗi hình dạng phản hồi (đã thấy qua `curl`); nêu một "lỗi" sai (test xáo trộn có thể trùng ngẫu nhiên, thực tế xác suất không đáng kể). Bỏ qua host và user viết cứng dù quy tắc lúc đó cấm | 5.0/10 |
| Claude | Viết quy tắc, khung project, task, chạy `curl` và thử tắt DB, gửi lỗi lại | Quy tắc tự mâu thuẫn (cấm host/user trong code nhưng prompt bắt dùng), đã sửa quy tắc | 7.5/10 |
| Cả tác vụ | Endpoint đúng yêu cầu, có test | | 7.7/10 |

## 2026-12-18 - `words` của round chỉ gồm 10 từ đáp án (sửa `GetRoundEndpoint`)

Yêu cầu của người dùng: thẻ từ ở Level 2 chỉ là 10 từ tương ứng 10 câu, không còn 20. Một task, hai file, OpenRouter. Kiểm tra bằng 7 test trên bản sao trong thư mục tạm (server đang chạy của người dùng khóa thư mục build), chưa kiểm tra trên server thật.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| OpenRouter | Đổi SQL để trả cả từ của từng câu, `words` = từ của các câu đã chọn (xáo riêng), kiểm tra tồn tại unit bằng `COUNT(*)`; viết lại test (test mới: lượt chơi ngẫu nhiên, câu không chứa từ đáp án; thay `Assert.Equal` bằng `Assert.Single` ở chỗ cần) | Không có lỗi. Còn 1 cảnh báo xUnit2013 ở chỗ kiểm tra "đúng một thuộc tính" của thân lỗi (cố ý, không sửa) | 9.2/10 |
| Claude | Giao việc rõ (không gửi từ cùng câu), kiểm tra trên bản sao | Chưa kiểm tra trên server thật | 8.0/10 |
| Cả tác vụ | | | 8.8/10 |

## 2026-12-21 - API lượt Grammar Level 2

Không viết test (theo yêu cầu). Kiểm tra: build, gọi 20 lượt với DB thật và đối chiếu vault (18 câu, mỗi từ 3, gặp đủ 60 câu), đầu vào sai 400/404, API Vocabulary vẫn 200.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| OpenRouter | Viết endpoint | HTTP 400, không ra gì | 0.0/10 |
| Gemini | Viết endpoint (thay OpenRouter) | Một `using` thừa | 9.0/10 |
| Groq | Rà soát | 2 trong 3 ý sai (đòi dùng bảng Vocabulary; cho rằng `RAND()` trong cửa sổ không chạy được) | 3.0/10 |
| Claude | Giao việc, kiểm tra | Không | 8.5/10 |
| Cả tác vụ | | | 8.5/10 |

## 2026-12-21 - Gộp API lượt Level 2, thêm `count`

Không viết test mới. Kiểm tra: build BE và FE, 7 test cũ qua, gọi thật cả hai phần với nhiều `count` (mỗi loại 10 lượt, câu chia đều theo từ), đầu vào sai 400/404.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Gemini | Gộp endpoint (một lần 503, tự thử lại) | Để lại câu SQL thừa không dùng, join lặp, một `using` thừa; chạy đúng | 7.0/10 |
| Groq | Rà soát | Một ý (400 thay cho 404 khi sai `skill`), không áp dụng vì đề bài yêu cầu 404 | 6.0/10 |
| Claude | Giao việc, dọn code, sửa địa chỉ, kiểm tra | Script kiểm tra viết sai một lần, sửa rồi chạy lại | 8.5/10 |
| Cả tác vụ | | | 8.0/10 |

## 2026-12-24 - API gợi ý câu tiếp theo (Writing live)

`POST /api/writing/suggest` cho Groq hoặc Gemini gợi ý 3 câu cho bước 1 đến 8 của bài agree/disagree. Không viết test mới. Kiểm tra: build, gọi thật cả hai AI (bước 1 rỗng, bước 3, bước 8), 4 đầu vào sai trả 400, log server không có khóa.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `AiJson.cs` (hàm gọi AI dùng chung) | 4 `using` thừa | 8.5/10 |
| Gemini | `SuggestSentenceEndpoint.cs` | Tên `Roles` che thành viên của lớp cha (cảnh báo build) | 8.5/10 |
| Claude | Giao việc, sửa 2 chỗ nhỏ, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 8.6/10 |

## 2026-12-25 - API chấm vai trò từng câu (Structure check, phần B)

`POST /api/writing/structure-check`: FE gửi chủ đề và danh sách câu, Groq hoặc Gemini chấm câu i có đúng vai trò câu i của mẫu 2-5-1 không. Không viết test mới. Kiểm tra: build, bài đúng (cả hai AI đều cho 8/8 đúng), bài sai (Groq bắt đúng câu 1, 5, 6), bài 3 câu và 11 câu, 6 đầu vào sai trả 400.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Gemini | `StructureCheckEndpoint.cs` | Không có lỗi (không bỏ qua phần tử `null` trong kết quả AI, rơi vào 502 chung) | 9.0/10 |
| Claude | Giao việc, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 9.0/10 |
