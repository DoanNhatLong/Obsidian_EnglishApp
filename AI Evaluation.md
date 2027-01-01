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

---

## 2026-12-17 - Khung app React (trang chủ, trang Unit, thẻ bài tập)

**Yêu cầu:** dựng app React + TypeScript + Vite: trang chủ 10 mục, trang Unit 4 phần, thẻ bài tập ở cuối trang dẫn sang trang bài tập, Review và Test là trang trống. Đọc JSON đã sinh. Phương án rẻ hơn: bộ khung `npm create vite`, Groq viết file ngắn, OpenRouter viết hook, `UnitPage`, `App`, bỏ bước Gemini.
**Kết quả cuối:** đạt. Lint và build sạch, `npm run check` qua, render thử các trang đúng (10 thẻ, 20 từ, thẻ bài tập đúng link). Log: MINOR.

| Bước | AI | Việc | Thời gian | Token | Kết quả |
|---|---|---|---|---|---|
| 1, 2, 4-8, 11, 12 | Groq | 9 file: dữ liệu, `HomePage`, `VocabularyTable`, `ExercisesCard`, `ExercisesPage`, `PlaceholderPage`, CSS, script kiểm tra route | 2s đến 85s mỗi file | 2.730 đến 4.732 mỗi file | 8 file đạt ngay, CSS có 1 lỗi |
| 3, 9, 10 | OpenRouter | `useHashRoute`, `UnitPage`, `App` | 15s, 13s, 10s | 3.598, 4.135, 4.646 | `App.tsx` lỗi build, 2 file còn lại đạt |
| - | Claude | Dựng khung, viết đặc tả, build, kiểm tra, sửa lỗi nhỏ | - | - | Đạt |

Groq gặp HTTP 429 (quá giới hạn lượt gọi) ở 4 bước, công cụ tự thử lại và đều thành công, nhưng tốn thêm khoảng 4 phút.

### Lỗi theo từng AI
**OpenRouter: 4 lỗi, cùng nằm trong `App.tsx`, build không qua**
- Hai đường dẫn import sai (`../hooks/...`, `../data/...` trong khi file nằm ở `src/`).
- Import tên `{ useHashRoute }` trong khi file xuất default.
- Import `React` thừa, vi phạm quy tắc "không import thừa".
- `useHashRoute` và `UnitPage` đúng ngay: route check 12 ca đều qua.

**Groq: 1 lỗi thật, 2 lỗi nhỏ**
- Lỗi thật (CSS): khối `@media (max-width: 360px)` đặt `overflow-x: hidden` cho `.table-scroll`, làm bảng từ vựng bị cắt thay vì cuộn đúng ở 360px.
- Nhỏ: `siteText.ts` dùng dấu gạch nối đặc biệt (U+2011) trong "self-study".
- Nhỏ: `VocabularyTable` import không có đuôi `.ts`, `UnitPage` dùng dấu `!` thừa. Cả hai vẫn chạy, tôi không sửa.

### Claude đã làm
- Dựng khung từ bộ khung chính thức, chỉ chép file cấu hình, thêm `predev`, `prebuild`, `check` vào `package.json`.
- Viết đặc tả chung `tasks/app-spec.md` (route, tên export, props, tên class, text) để các AI viết khớp nhau. Lỗi import duy nhất nằm ở chỗ AI không bám đặc tả, không phải do đặc tả thiếu.
- Tự sửa 4 lỗi trong `App.tsx` (3 dòng), xóa khối CSS gây lỗi, đổi dấu gạch nối.
- Kiểm tra: lint, build, route check, và render phía server từng trang với dữ liệu thật.
- **Chưa kiểm tra:** giao diện thật trong trình duyệt ở 360px, thao tác bấm chuyển trang và focus bằng bàn phím.
- Bỏ bước Gemini rà theo phương án rẻ hơn. Kiểm tra bằng chạy thật đã đủ để bắt các lỗi trên.

### Điểm
| Bên | Điểm | Lý do ngắn |
|---|---|---|
| Groq | **7.5/10** | 9 file, 8 file đạt ngay, nhanh, nhưng CSS có lỗi làm bảng bị cắt ở 360px |
| OpenRouter | **7.0/10** | Hook và `UnitPage` đúng ngay, nhưng `App.tsx` sai 4 chỗ làm build hỏng dù có đặc tả rõ |
| Claude | **8.0/10** | Đặc tả chung giúp các file khớp nhau, kiểm tra bằng chạy thật. Trừ điểm vì chưa xem được giao diện thật ở 360px |
| **Cả tác vụ** | **7.7/10** | Kết quả cuối đạt, chỉ cần vài chỉnh nhỏ, không phải gửi lại cho AI |

### Rút ra cho lần sau
- Đặc tả chung trong `tasks/app-spec.md` làm các file khớp nhau, nên giữ cách này cho tác vụ nhiều file.
- File ở vị trí khác nhau dễ sai đường dẫn import: trong prompt nên ghi sẵn đường dẫn của file đang viết (ví dụ "file này nằm ở `src/App.tsx`, nên import `./data/...`").
- Yêu cầu CSS nên nói rõ "không bao giờ đặt `overflow-x: hidden` cho `.table-scroll`".

---

## 2026-12-17 - Giao diện nền tối, mỗi trang một kiểu

**Yêu cầu:** đổi UI sang nền tối nhiều màu hơn, và để trang chủ, trang học tập (Unit), trang bài tập nhìn khác nhau rõ rệt. Phương án đầy đủ: sửa 5 component, viết lại CSS, Gemini rà.
**Kết quả cuối:** đạt về kỹ thuật (lint, build, route check, render thử, độ tương phản). **Chưa xem được giao diện thật trong trình duyệt**, cần người dùng nhận xét màu. Log: MINOR.

| Bước | AI | Việc | Thời gian | Token | Kết quả |
|---|---|---|---|---|---|
| 1, 2, 4, 5 | Groq | `HomePage`, `VocabularyTable`, `ExercisesPage`, `PlaceholderPage` | 3s đến 83s | 4.684 đến 5.654 | Đúng đặc tả, không lỗi |
| 3 | OpenRouter | `UnitPage` | 21s | 6.044 | Đúng đặc tả, đã bỏ dấu `!` thừa |
| 6 | OpenRouter | Viết lại `index.css` (437 dòng) | 81s | 10.508 | Chạy được, 2 chỗ lệch đặc tả |
| 7 | Gemini | Rà CSS so với markup | 6s | 10.271 | Nhận xét sai số liệu |
| - | Claude | Đặc tả, kiểm tra, sửa selector | - | - | Đạt |

Groq gặp HTTP 429 ở 3 bước, tự thử lại thành công, tốn thêm khoảng 2 phút.

### Lỗi theo từng bên
**Claude (đặc tả): 1 lỗi thật.** Đặc tả bảo tô màu thẻ bằng `.card--unit:nth-child(n)`, nhưng mỗi thẻ là con duy nhất trong `<li>` nên cả 10 thẻ đều khớp `:nth-child(1)`: toàn bộ thẻ cùng màu Unit 1, Review và Test không có màu. OpenRouter làm đúng theo đặc tả.

**OpenRouter (CSS): 2 lệch đặc tả.**
- Một hiệu ứng `transform` khi hover nằm ngoài `@media (prefers-reduced-motion: no-preference)`.
- File dài 437 dòng, vượt giới hạn 330 dòng của đặc tả (nhiều quy tắc lặp theo từng Unit).
- `UnitPage` đúng ngay.

**Groq: 0 lỗi** trên 4 component.

**Gemini: nhận xét sai.**
- Báo "326 dòng, đạt giới hạn 330" trong khi file có 437 dòng, và trích dẫn số dòng không đúng.
- Bỏ sót việc vượt giới hạn dòng và lỗi transform (lúc rà đã có sửa transform, nhưng vẫn xác nhận sai số dòng).
- Lỗi duy nhất báo (`.exercises-card` khai báo hai chỗ) là vấn đề bảo trì nhỏ, không phải lỗi thật.
- Phần liệt kê class nào có rule là đúng và hữu ích.

### Claude đã làm
- Viết `tasks/ui-spec.md` (bảng màu, markup, quy tắc), thêm 3 text mới vào `siteText.ts`.
- Đọc CSS, phát hiện lỗi `nth-child`, sửa 18 selector bằng thay thế máy móc, xóa 1 dòng hover.
- Tính độ tương phản bằng công thức cho 29 cặp màu: tất cả từ 5.47:1 trở lên (ngưỡng 4.5).
- Chạy lint, build, route check, render từng trang để xác nhận 8 thẻ Unit, 2 thẻ Other, header và chip.
- **Chưa kiểm tra:** giao diện thật, 360px, viền focus trên nền tối, và cảm nhận màu.
- Không sửa CSS dài hơn giới hạn, vì nó hoạt động đúng.

### Điểm
| Bên | Điểm | Lý do ngắn |
|---|---|---|
| Groq | **8.5/10** | 4 component đúng ngay, không lỗi |
| OpenRouter | **7.5/10** | Component đúng, CSS chạy được nhưng lệch 2 điểm đặc tả |
| Gemini | **4.0/10** | Liệt kê class hữu ích, nhưng báo sai số dòng và bỏ sót vượt giới hạn |
| Claude | **7.0/10** | Đặc tả sai selector gây lỗi thật, bắt được khi đọc CSS và kiểm tra tương phản bằng tính toán |
| **Cả tác vụ** | **7.3/10** | Đúng kỹ thuật, còn chờ ý kiến người dùng về màu |

### Rút ra cho lần sau
- Khi đặc tả selector theo vị trí, nêu rõ cấu trúc DOM (ví dụ "thẻ nằm trong `li`, nên chọn bằng `li:nth-child`") hoặc dùng biến CSS gán theo `li`.
- Với Gemini, không nhờ báo số dòng hay đếm: tự `wc -l` và đưa số cho nó.
- Giới hạn dòng nên là yêu cầu mềm cho CSS nhiều quy tắc lặp, hoặc nói rõ cách rút gọn (gom bằng biến CSS).

---

## 2026-12-17 - Bài tập cấp 1: điền 8 thẻ từ vào 8 ô trống (Unit 2 Vocabulary)

**Yêu cầu:** cấp độ 1 cho Unit 2 Vocabulary: 8 thẻ key words đặt vào 8 câu có chỗ trống, chọn xong thẻ bị gạch, có hoàn tác, Check theo 8 thẻ, chỉ hiện cấp 1. Phương án đầy đủ (có Gemini rà). Claude tạo file `Unit 2 - Vocabulary Exercises.md` trong vault theo yêu cầu người dùng.
**Kết quả cuối:** đạt. Lint, build, 2 script kiểm tra qua, 8 ca đọc vault, và 24 kiểm tra trong Chrome thật ở 360px đều đạt. Log: MINOR.

| Bước | AI | Việc | Thời gian | Token | Kết quả |
|---|---|---|---|---|---|
| 1 | OpenRouter | Mở rộng `build-data.mjs` (đọc file bài tập) | 57s | 8.926 | Không chạy được (lỗi cú pháp) |
| 2, 4, 5, 8, 9 | Groq | `exercises.ts`, `WordBank`, `SentenceCard`, CSS, script kiểm tra | 2s đến 24s | 3.368 đến 7.795 | Đúng, có lỗi nhỏ |
| 3 | OpenRouter | `fillBlank.ts` (logic thuần) | 13s | 3.498 | Đúng ngay |
| 6, 7 | OpenRouter | `FillBlankExercise`, `ExercisesPage` | 29s, 40s | 5.978, 5.168 | Chạy đúng, 1 lỗi kiểu, thiếu `key` |
| 10 | Gemini | Rà logic và accessibility | 3s | 5.723 | 1 lỗi đúng, 1 điểm nhận ra nhưng ghi PASS |
| - | Claude | Đặc tả, tạo file vault, kiểm tra, sửa | - | - | Đạt |

Groq gặp HTTP 429 ở 2 bước, tự thử lại thành công.

### Lỗi theo từng bên
**OpenRouter: 4 lỗi**
- `build-data.mjs`: thiếu một dấu `)` nên script không chạy được. Đây là lỗi chặn.
- `build-data.mjs`: vòng thứ hai chỉ duyệt các Unit đã có Vocabulary, nên kiểm tra "có file bài tập nhưng không có file Vocabulary" không bao giờ chạy tới (kiểm tra chết).
- `build-data.mjs`: một dòng chết gán lại biến `const` (lint cảnh báo, sẽ lỗi nếu chạy tới).
- `FillBlankExercise.tsx`: `results` có thể `null` (build lỗi). `ExercisesPage` thiếu `key`, nên đổi Unit hoặc kỹ năng sẽ giữ lại trạng thái cũ (lỗi tiềm ẩn).
- `fillBlank.ts` (logic chính) đúng ngay và qua cả bài assert.

**Groq: 2 lỗi nhỏ**
- `SentenceCard.tsx` import `React` thừa (build lỗi).
- CSS dài 179 dòng, vượt giới hạn 140 dòng của đặc tả. Script kiểm tra 66 dòng, vượt giới hạn 50. Cả hai vẫn chạy đúng nên không sửa.

**Claude (đặc tả): 1 lỗi.** Tôi vừa yêu cầu `<ol>` (tự đánh số) vừa yêu cầu `SentenceCard` in số, nên câu bị đánh số hai lần ("1. 1. Many students…"). Phát hiện khi xem ảnh chụp, sửa bằng `list-style: none`.

**Gemini: 1 lỗi đúng, 1 điểm tự nhận ra nhưng ghi PASS**
- Đúng: nút Check bị tắt nhưng gợi ý chưa liên kết với nó bằng `aria-describedby`.
- Nhận ra cần `key={unit}` ở trang cha nhưng ghi "PASS" và không đưa vào danh sách lỗi. Lần này nó không đếm dòng hay đoán số, nên không có số liệu sai.

### Claude đã làm
- Tạo file vault `Unit 2 - Vocabulary Exercises.md` theo yêu cầu, đổi câu 3 thành "as a player" để `attend` không khớp nhầm. Viết đặc tả `tasks/exercise-spec.md`, thêm 12 text vào `siteText.ts`.
- Sửa lỗi cú pháp và kiểm tra chết trong `build-data.mjs` (viết lại vòng thứ hai, khoảng 10 dòng), cùng 5 sửa nhỏ khác.
- Kiểm tra: 8 ca đọc vault trên vault giả (đáp án sai, hai chỗ trống, đáp án trùng, thiếu hàng, thừa ô, thiếu Vocabulary, không có file bài tập, ca hợp lệ), 24 kiểm tra trong Chrome thật bằng Playwright ở 360px (chọn, đặt, gạch bỏ, hoàn tác, Check 8/8 và 6/8, Reset, không cuộn ngang, focus), xem ảnh chụp ở 360px và 1280px.
- Một kiểm tra của tôi lúc đầu viết ẩu: ca "chấm sai" cho qua cả khi không có điểm hiện ra. Tôi phát hiện và viết lại cho đúng (6/8, 2 ghi chú đáp án đúng).
- **Chưa kiểm tra:** thao tác bằng bàn phím trọn vẹn (Tab qua các thẻ), trình đọc màn hình thật, và cảm nhận của người dùng về giao diện.
- Dev server của người dùng chưa nhận file CSS mới sau khi tôi sửa. Tôi kiểm tra trên bản build ở cổng riêng rồi tắt nó đi.

### Điểm
| Bên | Điểm | Lý do ngắn |
|---|---|---|
| OpenRouter | **6.0/10** | Logic chính và component đúng, nhưng script đọc vault không chạy được và có kiểm tra chết |
| Groq | **7.8/10** | 5 file, đúng gần hết, chỉ 1 import thừa, vượt giới hạn dòng |
| Gemini | **6.5/10** | Rà đúng trọng tâm, tìm được lỗi accessibility, nhưng ghi PASS cho lỗi `key` mà chính nó đã nhận ra |
| Claude | **7.5/10** | Đặc tả sai chỗ đánh số, một kiểm tra ẩu, nhưng chạy Chrome thật bắt được lỗi giao diện và logic |
| **Cả tác vụ** | **7.0/10** | Đạt, cần nhiều sửa nhỏ nhưng không phải gửi lại cho AI |

### Rút ra cho lần sau
- Sau khi AI sửa file lớn, chạy `node` và `lint` ngay, vì lỗi cú pháp nhỏ làm cả script hỏng.
- Khi đặc tả danh sách có số thứ tự, chỉ chọn một nơi đánh số (thẻ hoặc `<ol>`).
- Dùng Playwright thật ngay từ đầu cho giao diện tương tác, thay vì chỉ render phía server. Nó bắt được lỗi đánh số và xác nhận hành vi.
- Dùng kiểm tra tường minh: không viết điều kiện "hoặc không có gì" trong khẳng định, vì nó cho qua cả khi tính năng không chạy.

---

## 2026-12-17 - Kéo thả, thẻ một màu, nút Go to Level 2

**Yêu cầu:** (1) thẻ từ kéo thả vào ô trống, mỗi từ một màu, (2) nút Go to Level 2 luôn có ở cuối nhưng chỉ bấm được khi đúng cả 8, (3) sau đó đổi ý: tất cả thẻ một màu, nút Level 2 nổi bật và nằm bên phải. Cách kéo A: kéo thả có sẵn của trình duyệt, giữ cách bấm làm dự phòng. Phương án đầy đủ.
**Kết quả cuối:** đạt. Lint, build sạch ngay lần đầu ở cả hai đợt. 29 kiểm tra trong Chrome thật đều đạt (hai "FAIL" lúc đầu chỉ là đo trong lúc hiệu ứng chuyển, đã đo lại sau khi chờ). Log: PASS.

| Đợt | AI | Việc | Thời gian | Token | Kết quả |
|---|---|---|---|---|---|
| 1 | Groq | `WordBank`: kéo, màu theo từ | 3s | 5.958 | Đúng ngay |
| 1 | OpenRouter | `SentenceCard` (ô nhận thả), `FillBlankExercise`, `ExercisesPage` (state cấp độ), CSS | 16s đến 48s | 6.170 đến 10.436 | Đúng ngay, build sạch |
| 1 | Gemini | Rà kéo thả | 1s, rồi 32s | 5.328, 6.673 | Lần 1 chỉ trả "PASS", lần 2 bị cắt cụt |
| 2 | Groq | `WordBank`, `FillBlankExercise`: xóa màu theo từ | 2s, 4s | 2.982, 5.437 | Đúng |
| 2 | OpenRouter | `SentenceCard` (xóa màu, sửa dragleave), CSS (một màu, nút Level 2 bên phải) | 22s, 36s | 3.588, 7.954 | Đúng |

### Lỗi theo từng bên
**Groq và OpenRouter: 0 lỗi build.** Cả 9 lần sửa file đều qua lint và build ngay, không có import thừa hay lỗi kiểu.

**Lỗi thật còn sót: 1.** `SentenceCard`: `dragleave` nổi lên từ nút con trong ô, làm hiệu ứng làm sáng ô nhấp nháy khi kéo qua. Gemini xác nhận ở lần trả lời bị cắt. Gộp việc sửa vào đợt 2 và đã kiểm tra bằng sự kiện giả lập.

**Gemini: không dùng được.** Lần 1 trả đúng một chữ "PASS" và bỏ qua 7 mục yêu cầu (1 giây). Lần 2 gửi lại có nhắc lỗi, bị 503 một lần, rồi trả lời bị cắt giữa mục 1. Chỉ có 1 mục (mục 1) có giá trị. Tôi định chuyển bước rà cho OpenRouter theo quy tắc, nhưng người dùng ngắt lệnh đó nên không chạy.

### Claude đã làm
- Viết `tasks/exercise-spec-v2.md` (kéo thả, màu, nút Level 2) và thêm 6 text vào `siteText.ts`, thêm `key` ở `App.tsx`.
- Dựng bản preview ở cổng riêng và thử trong Chrome thật bằng Playwright: kéo thả, thả vào ô đã điền bị bỏ qua, thẻ đã dùng không kéo lại được, cách bấm vẫn chạy, nút Level 2 tắt khi sai và mở khi 8/8, màn hình Level 2, vị trí nút (bên phải), độ nổi bật (xanh, 18px, có viền sáng), dragleave giả lập. Tính tương phản 16 cặp màu của bản 8 màu: tất cả từ 5.59:1.
- Hai bài thử đầu tôi viết ẩu: đo màu đúng lúc hiệu ứng chuyển (2 "FAIL" giả), và màn hình thử 800px cao làm các lần kéo xuống câu 3, 4, 7, 8 không thành. Tôi nhận ra nguyên nhân và chạy lại với màn hình cao và có chờ.
- Tôi tắt máy chủ preview mình bật sau mỗi lần thử, không đụng vào dev server của người dùng.
- **Chưa kiểm tra:** kéo thả trên điện thoại hoặc màn hình cảm ứng, Firefox và Safari (nút `draggable` trong Firefox có thể không kéo được), và việc phải cuộn khi kéo xuống các câu thấp ở màn hình 360px (cách bấm là phương án dự phòng).

### Điểm
| Bên | Điểm | Lý do ngắn |
|---|---|---|
| Groq | **8.5/10** | Mọi file đúng ngay, nhanh, không lỗi |
| OpenRouter | **8.5/10** | Nhận ô thả, CSS, state cấp độ đều chạy ngay, sửa dragleave đúng |
| Gemini | **3.5/10** | Một chữ "PASS", rồi bị cắt cụt, chỉ 1 mục có ích |
| Claude | **7.5/10** | Kiểm tra kỹ bằng Chrome thật, nhưng hai bài thử đầu ẩu và không tự bắt lỗi dragleave trước |
| **Cả tác vụ** | **7.9/10** | Đạt, các AI viết code tốt, phần review bằng Gemini kém |

### Rút ra cho lần sau
- Bước review của Gemini không ổn định khi prompt dài nhiều mục: chia thành các mục ngắn hoặc dùng OpenRouter làm người rà chính.
- Kiểm tra trong Chrome thật cần: màn hình đủ cao, chờ hiệu ứng chuyển xong trước khi đo style.
- Kéo thả có sẵn của trình duyệt cần kiểm tra thêm trên cảm ứng nếu app dùng trên điện thoại.

## 2026-12-18 - Script nạp Level 2 từ vault ra SQL (`scripts/seed-level2.mjs`)

OpenRouter viết script (305 dòng), một vòng sửa. Không dùng Gemini rà (Claude tự thử 8 trường hợp lỗi trên vault tạm). Việc nạp vào `english_mysql` và sửa `init.sql` là phần DB do Claude tự làm.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| OpenRouter | Viết script đọc vault, kiểm tra, tạo `db/seed-level2.sql` | Lỗi logic: `parseTable` bỏ dòng tiêu đề nhưng hàm gọi lại coi dòng dữ liệu đầu là tiêu đề, nên vault đúng cũng bị báo sai (đã gửi lại, sửa 3 dòng). Còn lại: chỉ báo lỗi đầu tiên của mỗi unit (đề bài yêu cầu gom hết), tiền tố "Unit 2: Unit 2:" bị lặp, lỗi thiếu note Vocabulary báo nhầm thành "Word not in vocabulary" | 7.0/10 |
| Claude | Giao việc, thử 8 trường hợp lỗi, nạp DB hai lần (vẫn 100 câu), thử luồng init rồi seed trên DB tạm | Không để ý đề bài "gom hết lỗi" chưa được kiểm tra | 8.0/10 |
| Cả tác vụ | Seed đúng 20 từ, 100 câu, chạy lại không nhân đôi; round trả đủ 10 câu | | 7.4/10 |

## 2026-12-18 - Màn Level 2 gọi API round (`Level2Exercise`, `round.ts`, proxy `/api`)

Mức đầy đủ: 6 file do Groq và OpenRouter viết, Gemini rà, một vòng sửa. Kiểm tra bằng lint, build, `check-route`, `check-fillblank` và bộ test Chrome thật (Playwright) ở 360px và 1280px với API và DB thật: 100 câu, 18 kiểm tra mỗi cỡ màn hình, tất cả qua.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `vite.config.ts` (proxy dev và preview), `round.ts`, `Level2Exercise.css` | CSS: viền lỗi `#b91c1c` tương phản chỉ 2.57:1 (đã gửi lại, nay 6.02:1); `margin-left` thừa làm nút New round lệch ở 360px (Claude xóa, 3 dòng) | 7.5/10 |
| OpenRouter | `siteText.ts` (6 khóa), `Level2Exercise.tsx`, `ExercisesPage.tsx` | Cảnh báo lint `set-state-in-effect` (đặt `loading` ngay trong effect), đã gửi lại và sửa đúng. Logic tải, hủy, thử lại, kéo thả, New round đều đúng ngay lần đầu | 8.0/10 |
| Gemini | Rà 7 mục | 6/7 mục đúng. Báo "FAIL" ở mục chạy đua giữa các request, nhưng sai: `abort()` làm `fetch` bị từ chối nên `.then` của request cũ không chạy (Chrome thật, bấm New round liên tục vẫn ra màn hình nhất quán). Không phát hiện cảnh báo lint hay lỗi màu | 5.5/10 |
| Claude | Giao việc, tự chọn mặc định cho 3 câu bạn chưa trả lời, kiểm tra bằng Chrome thật, tính tương phản màu | Lỗi thử nghiệm của chính mình (dùng `127.0.0.1` thay vì `localhost` cho preview, đếm lỗi console do mình chặn mạng) | 8.0/10 |
| Cả tác vụ | Level 2 hoạt động đầy đủ trừ chấm bài | | 7.6/10 |

## 2026-12-18 - Level 2 có địa chỉ riêng (`#/unit-N/<skill>/exercises/level-2`)

Yêu cầu của người dùng: bấm Go to Level 2 đổi địa chỉ, F5 vẫn ở Level 2 và lấy 10 câu mới. 4 file, Groq (3 file nhỏ) và OpenRouter (`ExercisesPage`), một vòng sửa. Kiểm tra bằng lint, build, `check-route` (16 trường hợp) và 13 kiểm tra trong Chrome thật (đổi địa chỉ, F5, nút Back và Forward của trình duyệt, mở thẳng địa chỉ, 360px, địa chỉ sai, không lỗi console). Phần "10 thẻ" cần server mới nên chưa thấy được trong Chrome.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `useHashRoute.ts` (thêm `level`), `check-route.mjs` (thêm 4 trường hợp), `App.tsx` | Không có lỗi | 9.3/10 |
| OpenRouter | `ExercisesPage.tsx`: lấy level từ route thay vì state | Lần đầu chép nguyên phần header 3 lần (64 dòng), trái quy tắc "Minimal code"; gửi lại, còn một header và 84 dòng | 7.0/10 |
| Claude | Giao việc, thử bằng Chrome thật, sửa trực tiếp dòng chữ hướng dẫn (1 chuỗi) | Không phát hiện lỗi lặp header ngay từ đầu bằng prompt (chỉ nhận ra khi đọc diff) | 8.0/10 |
| Cả tác vụ | | | 8.0/10 |

## 2026-12-18 - Liên kết Obsidian cho cột Word (`[[từ]]`) và 20 ghi chú từ

Yêu cầu của người dùng: mỗi từ một ghi chú, cột Word của bảng Level 2 thành liên kết để Obsidian hiện Backlinks. Claude tạo 20 ghi chú `Unit 2/Words/*.md` và đổi 100 ô bằng script tạm (nội dung vault, không phải code ứng dụng). OpenRouter sửa `seed-level2.mjs` để bỏ dấu `[[ ]]`.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| OpenRouter | Thêm một hàm nhỏ bỏ `[[ ]]` (+8/-1 dòng) | Không có lỗi: SQL sinh ra giống từng byte so với trước (cùng md5), link gõ nhầm vẫn bị báo lỗi với từ thật | 9.5/10 |
| Claude | Sao lưu, tạo ghi chú, thử script cũ trên vault mới (xác nhận nó hỏng trước khi sửa), mô phỏng Backlinks bằng máy (20 ghi chú, mỗi cái đúng 5), thử 3 biến thể link | Đề xuất ban đầu nhắc dạng bí danh `[[a|b]]` mà không lường trước nó hỏng trong bảng Markdown | 8.0/10 |
| Cả tác vụ | | | 8.8/10 |

## 2026-12-21 - Unit 2 Reading: bảng 20 từ và Level 1 (20 câu)

Claude viết hai note trong vault. Code do Gemini và Groq (OpenRouter trả HTTP 400 hai lần nên bị thay). Kiểm tra: lint, build, `check-route`, `check-fillblank`, 5 trường hợp lỗi của `build-data` trên vault tạm, 10 kiểm tra Chrome thật ở 360px và 1280px.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| OpenRouter | Được giao 3 bước | HTTP 400, không tạo ra gì | Không chấm |
| Gemini | `build-data.mjs`, `FillBlankExercise.tsx`, rà soát | Trả `ExercisesPage.tsx` bị cắt cụt (file không build được); một lần HTTP 503. Script đúng ngay lần đầu. Rà soát nêu đúng file bị cắt | 7.0/10 |
| Groq | `vocabulary.ts`, `VocabularyTable.tsx`, `UnitPage.tsx`, `ExercisesPage.tsx` | Không có lỗi | 9.3/10 |
| Claude | Viết note, giao việc, khôi phục file hỏng, kiểm tra | Bước rà soát chạy khi một file đã hỏng, đáng lẽ phải build trước khi rà | 8.0/10 |
| Cả tác vụ | | | 8.2/10 |

## 2026-12-21 - Reading Level 2: chọn đồng ý/phản đối, xem 3 câu mở bài

Claude viết đề và 6 câu trong vault. Gemini và Groq viết code. Kiểm tra: build, lint, `check-route`, 16 kiểm tra Chrome thật (360px và 1280px), một trường hợp dữ liệu sai.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Gemini | `build-data.mjs`, `siteText.ts`, một vòng sửa | Chèn dòng `=== FILE` và `=== END FILE` vào file (không build được); phần đọc Level 2 chạy cả trên file Vocabulary và đặt `opinion` sai chỗ. Sau vòng sửa: đúng | 6.0/10 |
| Groq | `exercises.ts`, `OpinionExercise.tsx`, CSS, `ExercisesPage.tsx` | Không có lỗi (có đổi định dạng vài nút không liên quan) | 9.0/10 |
| Claude | Viết nội dung, giao việc, kiểm tra, xóa dòng thừa | Lời giao việc không nói rõ "chỉ file Reading", góp phần gây lỗi của Gemini | 7.5/10 |
| Cả tác vụ | | | 7.8/10 |

## 2026-12-21 - Grammar Level 1 trên app

Màn hình điền từ dùng lại nguyên, chỉ thêm script đọc vault. Kiểm tra: build, lint, `check-route`, Chrome thật 360px và 1280px (điền đủ 6 câu, 6/6, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| OpenRouter | Sửa `build-data.mjs` | HTTP 400, không ra gì | 0.0/10 |
| Gemini | Sửa `build-data.mjs` (thay) | HTTP 503 ba lần | 0.0/10 |
| Groq | Lần 1 sửa file dài; lần 2 viết script ngắn | Lần 1 bị cắt. Lần 2 lấy tiêu đề làm câu hướng dẫn, bỏ qua im lặng khi thiếu file, một khoảng trắng lạ | 6.5/10 |
| Claude | Chia nhỏ việc, sửa lỗi, kiểm tra | Viết sót dòng hướng dẫn trong vault trước đó | 8.0/10 |
| Cả tác vụ | | | 7.5/10 |

## 2026-12-21 - Grammar Level 2 (2 nút mỗi câu)

BE trả thêm `options` cho câu Grammar, FE có màn hình chọn. Không viết test. Kiểm tra: build BE/FE, lint, `check-route`, gọi API cả hai phần, Chrome thật 360px và 1280px (từ Level 1 sang, chọn 18 câu, Reset, New round, F5).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| OpenRouter (model mới) | Endpoint, `GrammarRoundExercise.tsx` | Chậm (khoảng 5 phút mỗi file). `[property:]` làm `JsonIgnore` vô hiệu, lỗi build TS, thừa dấu `$`, thiếu số câu | 6.5/10 |
| Groq | `round.ts`, `siteText.ts`, CSS, `ExercisesPage.tsx` | Hover trông giống đã chọn | 8.5/10 |
| Claude | Giao việc, sửa lỗi nhỏ, kiểm tra | Không | 8.5/10 |
| Cả tác vụ | | | 7.8/10 |

## 2026-12-21 - Chấm đúng sai Level 2 (Vocabulary và Grammar)

API `POST .../level2/check`, nút Check ở hai màn hình. Không viết test mới. Kiểm tra: build, lint, `check-route`, test cũ, gọi API (đúng hết, một câu sai, hoa thường, 9 đầu vào sai), Chrome thật 360px và 1280px.

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Gemini | Endpoint (lần đầu), hai màn hình (vài lần 503) | File endpoint bị cắt cụt mà không báo lỗi. Hai màn hình đúng | 6.5/10 |
| Groq | Endpoint (làm lại), `round.ts`, `siteText.ts`, CSS | Trả lại từ người học gửi thay vì đáp án đúng; một cảnh báo tên, một `using` thừa | 7.0/10 |
| Claude | Giao việc, sửa lỗi, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 7.8/10 |

## 2026-12-22 - Nút nghe từ và Writing Unit 2 (Level 1)

Hai việc: nút 🔊 đọc từ trong bảng (Web Speech) và Writing (bảng 20 từ, Level 1 8 câu). Kiểm tra: build, lint, `check-route`, 2 trường hợp dữ liệu sai (đáp án lạ, thiếu một từ), Chrome thật 360px và 1280px (bảng 20 từ, 20 nút nghe, nút gọi đúng từ và giọng en-GB, điền 8/8, Vocabulary và Reading vẫn đúng).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | Nút nghe (3 file), `vocabulary.ts` | Không có lỗi | 9.5/10 |
| Groq | Script Writing, lần đầu | Bị cắt vì quá giới hạn đầu ra | 0.0/10 |
| OpenRouter | Script Writing (thay Groq), mất 6,5 phút | Sai tên hàm import (không chạy được), chỉ xuất 8/20 từ, Unit không có file Writing thì báo lỗi, biến `catch` thừa | 5.0/10 |
| Claude | Giao việc, sửa 4 lỗi, kiểm tra | Không | 8.0/10 |
| Cả tác vụ | | | 7.0/10 |

## 2026-12-24 - Soát ngữ pháp Writing (nút Groq và nút Gemini)

BE `POST /api/writing/grammar-check` gọi Groq hoặc Gemini theo nút bấm, FE có ô nhập và hai nút. Không viết test. Kiểm tra: build BE/FE, lint, `check-route`, gọi API với cả hai AI (3 lỗi cài sẵn, câu đúng, 7 đầu vào sai), log không lộ khóa, Chrome thật 360px và 1280px (nút mặc định, bấm cả hai nút, tô lỗi, báo khi ô trống, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Gemini | Endpoint BE, `GrammarCheck.tsx` | Endpoint đặt tên `HttpMethod` trùng thuộc tính FastEndpoints (không build được); component dùng `JSX` toàn cục (lỗi kiểu ở React 19). Còn lại đúng, có lọc lỗi bịa | 7.5/10 |
| Groq | `grammarCheck.ts`, `siteText.ts`, CSS, `UnitPage.tsx` (một lần 429, tự thử lại) | Không có lỗi | 9.5/10 |
| Claude | Giao việc, so sánh hai AI trước khi chọn, sửa 2 lỗi, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 8.6/10 |

## 2026-12-24 - Trang Writing live (10 chủ đề và soát ngữ pháp)

Trang riêng `#/unit-N/writing/live`: chọn chủ đề (danh sách hoặc ngẫu nhiên) và khung Grammar check chuyển vào đó. Không viết test mới. Kiểm tra: build, lint, `check-route` (có thêm 3 ca), 2 trường hợp dữ liệu sai (thiếu số 3, trùng chủ đề), Chrome thật 360px và 1280px (thẻ Writing live, 10 chủ đề, chọn ngẫu nhiên, F5, bấm Check with Groq ra 3 lỗi, trang Writing chính không còn khung check, `reading/live` là Page not found, bài tập Level 1 vẫn 8 câu, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | Script đọc chủ đề, route, 3 file dữ liệu và chữ, CSS, `App.tsx`, `UnitPage.tsx` (ba lần 429, tự thử lại) | Không có lỗi | 9.5/10 |
| Gemini | `WritingLivePage.tsx` | Không có lỗi | 9.5/10 |
| Claude | Giao việc, nối script, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 9.3/10 |

## 2026-12-24 - Nút Save progress ở Writing live

Lưu chủ đề và bài đang viết vào `localStorage` (không dùng DB), vào lại trang thì hiện lại. Không viết test mới. Kiểm tra: build, lint, `check-route`, Chrome thật 360px và 1280px (lưu, tải lại giữ đúng chủ đề và văn bản, phần sửa chưa lưu không bị lưu, dữ liệu lưu hỏng thì trang vẫn chạy, trình duyệt chặn lưu thì báo lỗi, nút Check vẫn chạy, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `writingDraft.ts`, `siteText.ts` | `writingDraft.ts` tự nhập kiểu của chính nó ở dòng đầu (không build được) | 7.5/10 |
| Gemini | `GrammarCheck.tsx`, `WritingLivePage.tsx` | Không có lỗi | 9.5/10 |
| Claude | Giao việc, xóa dòng thừa, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 8.7/10 |

## 2026-12-24 - Gợi ý câu tiếp theo ở Writing live

App đếm số câu đã viết, gợi ý 3 câu cho câu kế tiếp (Groq mặc định, nút Gemini), bấm một câu thì nối vào cuối bài; bấm gợi ý thì tự lưu trước. Không viết test mới. Kiểm tra: build, lint, `check-route`, đếm câu bằng assert, Chrome thật 360px và 1280px (gợi ý, nối câu, đổi sang bước sau, đủ 8 câu, không tràn ngang, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `sentences.ts`, `suggest.ts`, `siteText.ts` (một lần 429 không có) | Không có lỗi | 9.5/10 |
| Gemini | `SentenceSuggest.tsx` + CSS, `WritingLivePage.tsx` (một lần 503, tự thử lại) | Gộp CSS vào cuối file TSX sau dòng đánh dấu (công cụ chỉ lưu một file mỗi bước) | 8.5/10 |
| Claude | Giao việc, tách CSS, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 9.0/10 |

## 2026-12-25 - Structure check ở Writing live (phần A bằng code, phần B bằng AI)

Nút Check structure kiểm bằng code: đủ 8 câu, câu 1 khách quan, câu 2 có ý kiến và lý do, câu 5 có ví dụ, câu 8 mở bằng In conclusion. Hai nút Check meaning (Groq, Gemini) thêm cột chấm vai trò từng câu. Bài chưa đủ 8 câu chỉ kiểm các câu đã viết. Không viết test mới (có script `check-structure.mjs` kèm theo, chạy qua). Kiểm tra: build, lint, `check-structure`, Chrome thật 360px và 1280px (bài đúng 8/8, bài sai 4 dòng Problem, bài 11 câu báo thừa, cột AI hiện sau khi bấm, kết quả AI mất khi bấm kiểm lại bằng code, không tràn ngang, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `sentences.ts`, `structure.ts`, `check-structure.mjs`, `structureCheck.ts`, `siteText.ts` (một lần 429, tự thử lại) | Không có lỗi | 9.5/10 |
| Gemini | `StructureCheck.tsx` + CSS, `WritingLivePage.tsx` | In cả mảng nhãn vai trò vào ô tiêu đề cột; CSS gộp sau dòng đánh dấu | 8.0/10 |
| Claude | Giao việc, tách CSS, sửa tiêu đề cột, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 8.8/10 |

## 2026-12-28 - Script build chấp nhận ghi chú Grammar của Unit 3 (mục Structures)

Script `build-grammar.mjs` chỉ đọc mục `## Words`, nên file Unit 3 mới làm hỏng `npm run dev`. Sửa để đọc `## Words` hoặc `## Structures` và bỏ kiểm tra "đáp án nằm trong bảng" cho Structures (đáp án là cụm từ). Không viết test mới. Kiểm tra: Unit 2 vẫn ra 6 câu như cũ, Unit 3 ra 6 câu, build qua, Chrome thật 360px (6 thẻ cụm, 6 ô, điền đúng cả 6 câu hiện Correct, không tràn ngang).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | Sửa `build-grammar.mjs` | Không có lỗi | 9.5/10 |
| Claude | Ghi vault, giao việc, kiểm tra | Ghi vault làm hỏng script cũ trước khi sửa script (đã sửa ngay) | 8.5/10 |
| Cả tác vụ | | | 9.0/10 |

## 2026-12-28 - Bảng cấu trúc và phần giải thích trên trang Grammar (Unit 3)

Script `build-grammar-note.mjs` đọc `## Structures`, `## Usage`, `## Notes` của ghi chú Grammar thành `unit-N-grammar-note.json` (dữ liệu sai thì lỗi và không ghi file nào); trang Grammar của unit hiện bảng 6 cấu trúc, 6 phần cách dùng và ghi chú. Không viết test mới. Kiểm tra: dữ liệu sai (số thứ tự lệch, thiếu một hàng) bị từ chối, build, lint, `check-route`, Chrome thật 360px và 1280px (6 hàng, 6 phần, 30 dòng, 3 ghi chú, bảng cuộn ngang trong khung, trang không tràn ngang, Unit 2 Grammar và Vocabulary không đổi, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `build-grammar-note.mjs`, `grammarNote.ts`, `siteText.ts` (một lần 429, tự thử lại) | Không có lỗi | 9.5/10 |
| Gemini | `GrammarNote.tsx` + CSS, `UnitPage.tsx` | Ô tiêu đề đầu tiên ghi sai chữ (biểu thức `replace` thừa); CSS gộp sau dòng đánh dấu | 8.0/10 |
| Claude | Giao việc, nối script vào `predev`/`prebuild`, tách CSS, sửa tiêu đề, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 8.8/10 |

## 2026-12-29 - Quiz Unit 2 (60 câu) trên trang chủ

Thẻ "Quiz: Unit 2" ở trang chủ, route `#/unit-2/quiz`. 60 từ (Vocabulary, Reading, Writing) chia ngẫu nhiên 20 chọn nghĩa, 20 gõ từ, 20 điền chỗ trống; chấm, hiện điểm từng phần và đáp án đúng của câu sai. Logic trong `src/lib/quiz.ts` có `scripts/check-quiz.mjs` (assert). Kiểm tra: `check-quiz`, `check-route`, lint, build, Chrome thật 360px và 1280px (60 câu, 160 nút chọn, 20 ô gõ, bỏ trống ra 0/60, điền thử ra điểm đúng từng phần, không tràn ngang, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `lib/quiz.ts`, `check-quiz.mjs`, `data/quiz.ts`, `siteText.ts`, `useHashRoute.ts`, `check-route.mjs`, `App.tsx`, `HomePage.tsx` (vài lần 429, tự thử lại) | `import type {} from "none"` làm build hỏng; thừa một dấu `)` trong `useHashRoute.ts`; script `.mjs` viết bằng cú pháp TypeScript (phải chạy lại một bước); import thừa | 7.5/10 |
| Gemini | `QuizPage.tsx` + CSS | Chạy đúng; 3 khối câu hỏi lặp gần giống nhau (dài 280 dòng); CSS gộp sau dòng đánh dấu | 8.0/10 |
| Claude | Giao việc, sửa 3 lỗi nhỏ, tách CSS, kiểm tra | Không | 8.8/10 |
| Cả tác vụ | | | 8.0/10 |

## 2026-12-29 - 3 thẻ Test 1/2/3 bên phải trang Quiz Unit 2

`buildQuiz` nhận thêm `variant` (1, 2, 3): mỗi từ có dạng câu hỏi cố định theo vòng xoay `(vị trí + variant) % 3` (từ không điền chỗ trống được thì hoán đổi), nên cùng 60 từ nhưng mỗi test hỏi một dạng khác. Trang có cột bên phải với thẻ Test 1, Test 2, Test 3 và thẻ "Random mix" (quay lại kiểu ngẫu nhiên cũ). Kiểm tra: `check-quiz.mjs` (mỗi test 20/20/20, hai test khác nhau ít nhất 50 từ), lint, build, Chrome thật 360px và 1280px (cột phải ở 1280px, xếp trên đầu ở 360px, 4 thẻ, mỗi test 60 câu, không tràn ngang, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `check-quiz.mjs`, `siteText.ts`; bước `lib/quiz.ts` bị cắt do giới hạn đầu ra nên chuyển sang Gemini | `as const` (cú pháp TypeScript) trong file `.mjs` | 7.5/10 |
| Gemini | `lib/quiz.ts`, `QuizPage.tsx` + CSS | In thêm dòng `=== FILE:` vào đầu file; CSS gộp sau dòng đánh dấu | 8.0/10 |
| Claude | Giao việc, đổi AI khi bị cắt, sửa 2 lỗi nhỏ, tách CSS, kiểm tra | Không | 8.8/10 |
| Cả tác vụ | | | 8.1/10 |

## 2026-12-29 - Quiz hiện rõ đáp án đã chọn sau khi chấm

Sau "Check answers" các nút chọn bị khóa và mờ nên khó thấy đáp án đã chọn. Giờ ô đã chọn có viền sáng và nhãn "Your answer", ô đúng có viền xanh và nhãn "Correct answer" (không chỉ dùng màu). Không viết test mới. Kiểm tra: lint, build, `check-quiz`, `check-route`, Chrome thật 360px và 1280px (40 câu chọn đều có ô đã chọn và ô đúng, nhãn hiện đủ, độ mờ 1, không tràn ngang, không lỗi console, đã xem ảnh chụp).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Gemini | `QuizPage.tsx` + CSS | CSS gộp sau dòng đánh dấu (Claude tách); chấm tròn của nút chọn vẫn hơi mờ, nhưng viền và nhãn đã rõ | 8.5/10 |
| Claude | Giao việc, tách CSS, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 8.7/10 |

## 2026-12-31 - Thẻ "Quiz: Reading Test 1" (bài Knighthood)

Script `build-reading-quiz.mjs` đọc `Test/Quiz Reading N.md` của vault thành `quiz-reading-N.json` (sai định dạng thì lỗi và không ghi file), nối vào `predev`/`prebuild`. Trang `#/reading-test-1`: bài đọc một cột, câu hỏi một cột (hai cột cuộn riêng từ 56rem), 13 câu: True/False/Not Given, điền tóm tắt (chấp nhận nhiều cách viết, không phân biệt hoa/thường), chọn 3 chữ cái (tối đa 3 ô, chấm từng chữ đúng). Chấm trong `lib/readingQuiz.ts` có `check-reading-quiz.mjs`. Kiểm tra: dữ liệu sai bị từ chối, `check-reading-quiz`, `check-route`, lint, build, Chrome thật 360px và 1280px (điền đúng hết 13/13; trả lời sai ra 2/13 đúng như tính; ô thứ 4 của câu chọn bị khóa; không tràn ngang; không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `check-reading-quiz.mjs`, `data/readingQuiz.ts`, `siteText.ts`, `useHashRoute.ts`, `check-route.mjs`, `App.tsx`, `HomePage.tsx` (script build bị cắt do giới hạn đầu ra nên chuyển Gemini) | Không có lỗi | 9.0/10 |
| Gemini | `build-reading-quiz.mjs`, `lib/readingQuiz.ts`, `ReadingQuizPage.tsx` + CSS | Điều kiện `while` viết lạ (luôn đúng ở vế trái, lint cảnh báo); CSS gộp sau dòng đánh dấu | 8.5/10 |
| Claude | Ghi vault theo yêu cầu, giao việc, đổi AI khi bị cắt, sửa 1 dòng, tách CSS, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 8.8/10 |

## 2026-12-31 - Nút Explain cho từng câu Reading Test 1

Mục `## Explanations` trong `Test/Quiz Reading 1.md` (Claude viết theo yêu cầu: 13 câu, mỗi câu có Why / Where / Tip bằng tiếng Việt) được script đọc vào `quiz-reading-1.json` (thiếu hoặc sai số thứ tự thì lỗi, không ghi file). Sau khi bấm "Check answers", dưới từng câu (13 câu, kể cả 11–13) có nút "Explain" mở/đóng phần giải thích. Không viết test mới. Kiểm tra: dữ liệu sai bị từ chối, `check-reading-quiz`, lint, build, Chrome thật 360px và 1280px (13 nút, mở/đóng đúng, aria-expanded, "Try again" xóa hết, nội dung tiếng Việt hiện đúng, không tràn ngang, không lỗi console, đã xem ảnh chụp).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `siteText.ts` | Không có lỗi | 9.5/10 |
| Gemini | `build-reading-quiz.mjs`, `lib/readingQuiz.ts`, `ReadingQuizPage.tsx` + CSS | CSS gộp sau dòng đánh dấu | 9.0/10 |
| Claude | Viết 13 lời giải trong vault, giao việc, tách CSS, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 9.1/10 |

## 2027-01-01 - Thẻ "Quiz: Reading Test 2" (bài Just Do It)

Thêm hai dạng câu hỏi mới (nối người: câu 19–25 chọn A/B/C từ danh sách thả xuống; chọn một đáp án A–D: câu 26) và số câu hỏi không còn bắt buộc bắt đầu từ 1 (bài này 14–26). Script `build-reading-quiz.mjs` đọc `Test/Quiz Reading 2.md` (đáp án, 13 lời giải tiếng Việt), bài 1 vẫn ra đúng file cũ (so sánh byte). Kiểm tra: `check-reading-quiz` (thêm các ca của bài mới), `check-route`, lint, build, Chrome thật 360px và 1280px (2 thẻ ở trang chủ, 5 đoạn, 7 ô chọn, 19 nút radio, danh sách đánh số từ 14 và 19, điền đúng hết ra 13/13, sai một ô ra 0/13 khi các ô khác để trống, 13 nút Explain mở đúng lời giải câu 26, bài 1 không đổi, không tràn ngang, không lỗi console).

| Bên | Làm gì | Lỗi | Điểm |
|---|---|---|---|
| Groq | `check-reading-quiz.mjs`, `siteText.ts`, `HomePage.tsx` (một lần 429, tự thử lại) | Không có lỗi | 9.5/10 |
| Gemini | `build-reading-quiz.mjs`, `lib/readingQuiz.ts`, `ReadingQuizPage.tsx` + CSS | CSS gộp sau dòng đánh dấu | 9.0/10 |
| Claude | Ghi vault (bài, đáp án, lời giải), giao việc, tách CSS, kiểm tra | Không | 9.0/10 |
| Cả tác vụ | | | 9.2/10 |
