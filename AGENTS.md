# Bàn giao dự án Color Mix

Cả hai agent dùng file này làm báo cáo chung. Đọc **Trạng thái hiện tại** và các mục mới nhất trong **Nhật ký bàn giao** trước khi sửa code.

## Cách cập nhật mỗi lần sửa code

1. Trước khi sửa, thêm một mục **Đang làm** ở cuối nhật ký. Ghi giờ Việt Nam (UTC+7), tên hoặc mã phiên của mình, mục tiêu và file hoặc hàm sẽ sửa. Nếu agent kia đang sửa cùng file HTML, ghi rõ phần mình phụ trách để tránh ghi đè.
2. Ngay sau mỗi lần sửa có ý nghĩa, cập nhật mục của mình trong cùng lượt làm việc. Ghi thay đổi thực tế, kết quả kiểm tra và phần còn lại. Nếu chưa kiểm tra, ghi rõ. Khi xong, đổi trạng thái thành **Đã xong**. Nếu cần người khác tiếp quản, dùng **Cần tiếp nối** và ghi bước tiếp theo cụ thể.
3. Đọc lại bản mới nhất trên đĩa trước khi ghi. Chỉ sửa mục của mình và những dòng trạng thái chung bị ảnh hưởng. Giữ lịch sử của agent kia. Khi đường dẫn, cách chạy hoặc hành vi game thay đổi, cập nhật cả **Trạng thái hiện tại**.

## Trạng thái hiện tại

- Hai trang HTML độc lập dùng cùng thanh chuyển chế độ, kiểu khay, nút và chiều rộng desktop. Khi sửa giao diện chung, cập nhật các khối CSS “Shared studio frame” và “Shared paint samples and result cards” trong cả hai file. Khay pha hiển thị tên lọ và số giọt cùng kiểu; thẻ kết quả dùng mẫu sơn nổi, tên màu và nút HEX.

- Sau khi chấm trong Match, vùng lọ sơn hiển thị công thức màu đích cạnh công thức người chơi. Mỗi cột ghi số giọt từng màu, bước bỏ nửa nếu có và độ khớp. Màu thừa được tô cam ở cột người chơi, màu thiếu tô xanh ở cột tham chiếu, kèm số giọt lệch tính trên lượng còn lại. Chế độ Cứu màu hiển thị phần cần thêm, còn chuỗi ba đích hiển thị các bước tới chặng vừa chấm. Chỉ dùng công thức đạt 100% theo cách chấm Match. HEX tự chọn chỉ mở được khi tìm thấy công thức đạt 100%; đề lưu cũ được kiểm tra khi tải.

- **Một hỗn hợp, ba đích** trong [match.html](./match.html) hiển thị trước ba màu. Sang đích tiếp giữ nguyên hỗn hợp thực tế, kể cả khi pha lệch. Người chơi được thêm sơn hoặc bỏ một nửa; điểm chuỗi là trung bình ba lần chấm và được tính riêng với Match thường.

- Trong [match.html](./match.html), **Ca phục chế** dùng hai tranh canvas ngoại tuyến: Đồi chiều và Cánh buồm. Pha màu cho mảng khuyết rồi chấm để mở thanh so bản vá/tranh gốc. Điểm được tính riêng với Match thường.

- Bản làm việc ngày 16/12/2026 gồm [index.html](./index.html) cho pha màu tự do và [match.html](./match.html) cho Match. Hai file chứa cả giao diện và JavaScript. [match/index.html](./match/index.html) chuyển người chơi sang cùng bản Match, giữ tham số URL và fragment.
- Trong Pha tự do và Match, dao giữ tại điểm thả cả trong lẫn ngoài khay. Trong Match, kéo dao từ khay lên ô màu đích hoặc xuống các lọ để so trực tiếp màu đang pha. Thả tay sẽ giữ dao và màu sơn tại điểm thả. Khi đầu dao ra ngoài khay, thao tác kéo tạm dừng khuấy cho tới khi trở vào.
- Trong Match, người chơi có thể nhập màu đích bằng HEX. Khi trộn đủ, nút chấm điểm được bật. Thẻ kết quả chỉ xuất hiện sau khi bấm nút. Khi chỉnh luồng này, tìm hàm `revealResult` và trình xử lý click của `doneBtn` trong `match.html`.
- Cả [index.html](./index.html) và [match.html](./match.html) đều có nút **Trộn tự động** (`#autoMixBtn`, điều khiển bởi `startAutoMix` / `cancelAutoMix`, cấu hình qua `CONFIG.autoMix` và `CONFIG.match.autoMix`). Nút này tự xoay dao trộn sơn trên canvas cho đến khi `stirP = 1`; trong `index.html` sau đó sẽ mở thẻ kết quả (`reveal`), còn trong `match.html` chỉ làm mượt màu và bật nút `halfBtn` / `doneBtn` (không tự mở thẻ kết quả). Tự động hủy nếu người chơi chạm kéo thủ công, thêm màu hoặc bấm Hoàn tác / Xóa.
- Trong [match.html](./match.html), **Cứu màu pha sai** mở từ hàng chọn mùa. Mỗi đề có sẵn hỗn hợp 2 giọt và một màu đích tạo từ đúng 3 giọt bổ sung. Hoàn tác trả lại giọt, Chơi lại giữ đề, Màn tiếp tạo đề cứu mới. Điểm cứu màu được hiển thị riêng, ngoài bảng xếp hạng Match thường.
- Trong [match.html](./match.html), thẻ mục tiêu `#mTarget` có nút **Gợi ý** (`#hintBtn`, thanh thông báo `#hintMsg`, cấu hình `CONFIG.match.hint: true`). Khi bấm, `computeBestHint()` / `showHint()` tính màu sơn cần thêm để tăng độ khớp (hỗ trợ cả Match thường — kể cả gợi ý `Bỏ một nửa + thêm màu` khi cần — lẫn tìm tổ hợp tối ưu trong số giọt còn lại của **Cứu màu pha sai**), phát sáng lọ sơn gợi ý (`.jar.hint`) kèm chuông nhẹ (`hintSound`). Tự xóa gợi ý khi thêm sơn, Hoàn tác, Xóa bàn, Bỏ nửa, đổi màn hoặc chấm điểm.
- Giới hạn số lượng màu đã được bỏ ở chế độ tự do và Match thường: trong [index.html](./index.html) đặt `CONFIG.maxDistinctColors: 0` (chọn bao nhiêu màu khác nhau tùy ý, thanh `#jars` cuộn ngang gọn); trong [match.html](./match.html) đặt `CONFIG.match.maxDabs: 0` (thả không giới hạn phần sơn ở Match thường, riêng chế độ **Cứu màu pha sai** vẫn giữ `rescueLimit = 3`).
- Cả [index.html](./index.html) và [match.html](./match.html) đều có nút bật/tắt bóng phần trộn màu (`#glossBtn` ở góc phải trên `#dishBox`, cấu hình `CONFIG.mixGlossToggle` / `CONFIG.match.mixGlossToggle`, lưu chung qua `localStorage` khóa `cm_mix_gloss`). Khi tắt bóng (`renderer.setGloss(false)`), khay trộn bỏ bóng đổ nền (`sa`), đổ sáng/phản chiếu 3D (`lightPx`), viền tối (`ed`) và bóng khung `#dish` (`.no-gloss`) để hiển thị màu pha phẳng đúng sắc độ thực; dữ liệu nét khuấy vẫn được giữ nguyên khi bật lại.
- Cả [index.html](./index.html) và [match.html](./match.html) đều có nút **Sửa lại** (`#editBtn`, cấu hình `CONFIG.editAfterDone` / `CONFIG.match.editAfterDone`, nhãn 15 ngôn ngữ `EDIT_LABELS`) sau khi làm xong: trong [match.html](./match.html), bấm `✏️ Sửa lại` (`editCurrentMix`) mở khóa bàn pha ngay trên mảng sơn hiện tại (giữ nguyên sơn trên khay, số giọt và lịch sử Hoàn tác; tương thích Match thường, HEX tự chọn, **Cứu màu pha sai**, **Ca phục chế** và **Một hỗn hợp, ba đích**); trong [index.html](./index.html), bấm `✏️ Sửa lại` (`onEditMix`) quay lại màn hình chọn màu mà vẫn giữ nguyên bộ màu gốc và công thức `state.sel` / `state.selOrder` vừa pha.
- Bảng xếp hạng Match dùng Google Sheets khi CONFIG.match.rankingScriptUrl có URL /exec, hoặc API cùng máy chủ /api/match-ranking khi để trống. Mã triển khai ở [Code.gs](./apps-script/Code.gs); bản hướng dẫn README.md được giữ cục bộ. Bảng hạng ghi tỉ lệ trung bình và số vòng Match thường của từng người. Bấm tiêu đề cột để sắp xếp các dòng đang hiển thị; bấm lần nữa để đảo chiều. Mỗi đề thường tính một lần. Mở file HTML trực tiếp để chơi offline.
- Workspace hiện không có `src/`, `server/`, `package.json` hoặc `dist/`. Các lượt trước từng dùng cấu trúc Vite đó. Nếu source module được đưa trở lại, ghi rõ file nào là nguồn chỉnh sửa và lệnh nào tạo lại HTML.

## Nhật ký bàn giao

**2026-12-16 01:35 UTC+7 · Codex · Đã xong · Khởi tạo bàn giao**

- Đã đối chiếu ba file HTML hiện có. Hai liên kết Match trong trang chính cùng trỏ tới `./match.html`. Đã xác nhận trang Match chứa phần nhập HEX, lời gọi API xếp hạng và chỗ gọi `revealResult()` từ nút chấm điểm.
- Lượt tích hợp trước đã thử trộn, chấm điểm và pha lại trên trình duyệt với bản Vite và bản HTML trong `dist/` lúc đó. Lượt lập báo cáo này chỉ đọc mã trong snapshot hiện tại, chưa chạy lại các thao tác chơi.
- Lượt này chỉ thêm `AGENTS.md`. Khi tiếp nhận một thay đổi mới, thêm mục theo mẫu dưới đây.

**2026-12-16 01:36 UTC+7 · Antigravity · Đã xong · Đọc bàn giao và ghi nhận tiến độ chuyển sang bản thuần HTML**

- Phạm vi và thay đổi thực tế — Đã đọc `AGENTS.md` và đối chiếu trạng thái hiện tại. Ở lượt trước (01:34), Antigravity đã xuất bản không minify từ cấu trúc Vite/src (gồm phần Colormixing, Colormatching và các tích hợp sẵn trong workspace như `matchTools` / nhập HEX / API `/api/match-ranking`) thành 2 file thuần HTML chạy offline tại [index.html](./index.html) (`:root` dòng 12, `CONFIG` dòng 2542) và [match.html](./match.html) (`:root` dòng 12, `CONFIG` dòng 3072), giữ nguyên [match/index.html](./match/index.html), và dọn bỏ `node_modules/`, `package.json`, `package-lock.json`, `vite.config.js`, `src/`, `dist/`, `server/`, `test/` theo yêu cầu chỉ giữ bản HTML thuần.
- Kiểm tra — Đã kiểm tra tự động bằng Node đối với cả `index.html` và `match.html` ở thư mục gốc: xác nhận không còn `<script src>` / `<link href>` / `type="module"`, CSS và JS đã nhúng nội tuyến và vượt qua kiểm tra cú pháp (`new Function`). Trước khi dọn `src/`, đã kiểm thử logic pha màu trừ sáng, sinh đề 4 mùa và giải ngược HEX trong Node. Chưa chạy kiểm thử thao tác trực tiếp trên trình duyệt với bản HTML sau khi đưa ra thư mục gốc.
- Bàn giao — Đã hoàn tất cập nhật sổ bàn giao; các lượt sửa code tiếp theo sẽ tuân thủ quy trình ghi mục **Đang làm** trước khi sửa và cập nhật **Đã xong** / **Cần tiếp nối** ngay sau khi sửa.

**2026-12-16 01:40 UTC+7 · Antigravity · Đã xong · Thêm tính năng mix tự động (Auto-Mix)**

- Phạm vi và thay đổi thực tế —
  - [index.html](./index.html): thêm cờ `CONFIG.autoMix: true`, nhãn 15 ngôn ngữ `AUTO_MIX_LABELS`, CSS cho `#autoMixBtn` (có xoay icon `.amIco`), nút `#autoMixBtn` trong `#controls`, cùng `startAutoMix()` / `cancelAutoMix()` trong `createMixScreen`. Trước đây phải kéo chuột/tay thủ công trên canvas để tăng `stirP` lên 1; nay có thể bấm `🌀 Trộn tự động` để dao tự khuấy theo quỹ đạo xoắn/số 8 qua vùng sơn thực tế (`field2.smudge`, `knife2.state.ov`, âm thanh ASMR) rồi tự mở thẻ tên màu (`reveal`). Chạm canvas hoặc bấm chọn màu khác sẽ hủy khuấy tự động ngay lập tức.
  - [match.html](./match.html): thêm cờ `CONFIG.match.autoMix: true`, `AUTO_MIX_LABELS`, CSS gọn cho 5 nút `#controls` (tương thích màn hình hẹp `<= 420px`), nút biểu tượng `#autoMixBtn` (`🌀`) sau `#washBtn`, cùng `startAutoMix()` / `cancelAutoMix()` trong `createMatchScreen`. Khi bấm sẽ lưu snapshot Undo, tự khuấy sơn tới `stirP = 1`, gọi `renderer2.startSettle` để làm mịn màu và mở khóa `#halfBtn` / `#doneBtn` (không tự gọi `revealResult`). Hủy sạch khi kéo thủ công, thả thêm màu, Undo, Xóa bàn hoặc đổi mùa.
- Kiểm tra — Chạy script Node kiểm tra cả `index.html` (`304.3 KB`) và `match.html` (`380.2 KB`): xác nhận không có thẻ `<script src>` / `<link href>` / `type="module"`, cú pháp JS nội tuyến hợp lệ (`new Function`), tồn tại `#autoMixBtn`, `startAutoMix`, `cancelAutoMix`, và xác nhận `startAutoMix` trong `match.html` không gọi `revealResult`. Chưa chạy thao tác bấm trực tiếp trên trình duyệt thật.
- Bàn giao — Đã hoàn tất. Nếu cần kiểm thử trực quan chuyển động dao và bố cục nút trên màn hình điện thoại, có thể mở trực tiếp `index.html` và `match.html` trên trình duyệt.

### Mẫu mục mới

**YYYY-MM-DD HH:mm UTC+7 · Tên agent hoặc mã phiên · Đang làm / Đã xong / Cần tiếp nối · Mục tiêu**

- Phạm vi và thay đổi thực tế — file, hàm, hành vi trước và sau.
- Kiểm tra — lệnh hoặc thao tác đã chạy, kết quả quan sát được.
- Bàn giao — phần còn lại, người phụ trách nếu đã biết, hoặc “Đã hoàn tất”.

**2026-12-16 01:40 UTC+7 · Codex · Đã xong · Cứu màu pha sai**

- Phạm vi: chế độ Match trong `match.html`, gồm đề có lời giải 3 giọt, giới hạn lượt thêm sơn và thẻ điểm trước/sau. Các điểm tích hợp chính là generateRescue, newRound, updateCounts, addPaint và revealResult.
- Đã thêm công thức sinh đề từ hỗn hợp 2 giọt + 3 giọt sửa, bộ đếm, giới hạn thêm sơn và so sánh điểm. Chơi lại giữ đề; Màn tiếp tạo đề cứu mới. Đã kiểm tra trên Brave với bản sao HTML offline, giao diện tiếng Việt, khung 375 × 780.
- Kiểm tra hồi quy: vào Cứu màu, thêm rồi hoàn tác để nhận lại 3/3 giọt; bấm liên tiếp 4 lần thì chỉ nhận 3. Dùng công thức đã biết và Trộn tự động, thẻ kết quả vẫn ẩn tới lúc bấm Chấm điểm. Quan sát **93% → 100%**, số lượt Match thường giữ nguyên. Đã thử Chơi lại, Màn tiếp và trở về đúng màu đích của Match thường. Trình duyệt không báo lỗi JavaScript.
- Bàn giao: hoàn tất. Thay đổi giới hạn lượt ở `rescueLimit` trong `createMatchScreen`; khi sửa Auto-Mix hoặc Undo, thử lại quy trình trên.

**2026-12-16 01:44 UTC+7 · Antigravity · Đã xong · Bỏ giới hạn số lượng màu được chọn / thả**

- Phạm vi và thay đổi thực tế —
  - [index.html](./index.html): đổi `CONFIG.maxDistinctColors` từ `4` sang `0` (không giới hạn), cập nhật `onJarClick` chỉ chặn khi `CONFIG.maxDistinctColors > 0`, cập nhật `randBtn` vẫn chọn ngẫu nhiên 2–4 màu khi không giới hạn, cho thanh `#jars` cuộn ngang mượt (`overflow-x: auto; justify-content: safe center; flex: 0 0 54px`), và giới hạn sàn `field2.dabScale >= 0.42` trong `startMix` để pha nhiều màu không làm giọt bị thu quá nhỏ.
  - [match.html](./match.html): đổi `CONFIG.match.maxDabs` từ `10` sang `0` (không giới hạn) và cập nhật `addPaint` chỉ kiểm tra `maxDabs` khi `CONFIG.match.maxDabs > 0`. Giữ nguyên giới hạn 3 giọt (`rescueLimit = 3`) của chế độ **Cứu màu pha sai** do Codex vừa hoàn thiện.
- Kiểm tra — Chạy script Node kiểm tra cả `index.html` (`304.5 KB`) và `match.html` (`384.9 KB`): xác nhận không còn thẻ `<script src>` / `<link href>` / `type="module"`, cú pháp JS nội tuyến hợp lệ (`new Function`), `maxDistinctColors: 0`, `maxDabs: 0` và `rescueLimit = 3` nguyên vẹn. Chưa chạy kiểm thử tương tác trực tiếp trên trình duyệt thật.
- Bàn giao — Đã hoàn tất. Nếu muốn đặt lại giới hạn số màu khác nhau (`index.html`) hoặc số giọt tối đa (`match.html`), chỉ cần sửa số dương cho `CONFIG.maxDistinctColors` hoặc `CONFIG.match.maxDabs`.

**2026-12-16 01:49 UTC+7 · Antigravity · Đã xong · Thêm nút gợi ý màu cần pha thêm trong Match**

- Phạm vi và thay đổi thực tế — [match.html](./match.html):
  - Thêm cờ `CONFIG.match.hint: true`, bảng dịch 15 ngôn ngữ `HINT_LABELS`, âm thanh `hintSound()` trong `createAudioEngine`, CSS cho `#hintBtn`, thanh `#hintMsg` và hiệu ứng phát sáng `.jar.hint` / `#halfBtn.hint` / `#doneBtn.hint`.
  - Gắn nút `💡 Gợi ý` (`#hintBtn`) vào bên phải thẻ `#mTarget` (không làm chật hàng 5 nút `#controls` trên màn hình hẹp) và thanh `#hintMsg` ngay dưới `#mTarget`.
  - Thêm `computeBestHint()`, `showHint()`, `clearHint()`, `applyHintMark()` trong `createMatchScreen`:
    - Nếu bàn trống: gợi ý màu khởi đầu gần đích nhất.
    - Ở Match thường: thử cộng `+1` giọt cho cả 9 màu; nếu tăng độ khớp thì báo tên màu + mức tăng `%` và làm phát sáng lọ màu tương ứng. Nếu đã đạt 100% thì nhắc bấm Chấm điểm (`#doneBtn.hint`). Nếu cộng trực tiếp không cải thiện, tự thử `Bỏ một nửa + thêm 1 màu` và gợi ý khi có cải thiện rõ.
    - Ở chế độ **Cứu màu pha sai**: duyệt tổ hợp tối ưu trong số giọt còn lại (`dropsLeft() <= 3`) để gợi ý màu tiếp theo dẫn đúng về đích, giữ nguyên `rescueLimit = 3`.
    - Tự xóa gợi ý (`clearHint()`) khi thêm sơn, Hoàn tác, Xóa bàn, Bỏ một nửa, qua màn mới hoặc chấm điểm; giữ nguyên luồng `doneBtn` / `revealResult` và phần kéo dao so màu của Codex.
- Kiểm tra — Chạy script Node kiểm tra [match.html](./match.html) (`400.4 KB`, `13236` dòng): xác nhận không có tài nguyên ngoài / `type="module"`, cú pháp JS hợp lệ (`new Function`), toàn bộ biểu tượng Hint + `rescueLimit = 3` + `tipFrom` (Codex) nguyên vẹn; chạy mô phỏng thuật toán gợi ý trong Node (`Vàng 41%` so với đích `Vàng + Coban` → gợi ý chính xác `Coban` nâng lên `100%`). Chưa chạy thao tác bấm trực tiếp trên trình duyệt thật.
- Bàn giao — Đã hoàn tất. Có thể bật/tắt nút gợi ý bằng `CONFIG.match.hint` trong `match.html`.

**2026-12-16 01:47 UTC+7 · Codex · Đã xong · Đưa dao lên ô màu đích**

- Sửa giới hạn tọa độ lưỡi dao và xử lý kéo ra/vào canvas trong `match.html`. Agent kia đang làm nút gợi ý trong thẻ mục tiêu.
- Đã cho đầu dao bám vị trí chuột/ngón tay khi qua mép khay, hiển thị màu pha trên lưỡi khi so bên ngoài. Tạm dừng tính khuấy khi rời khay và đặt lại điểm bắt đầu khi quay vào. Đã thử trên trình duyệt.
- Kiểm tra — Brave với chuột (1100 px) và sự kiện cảm ứng giả lập (375 px): kéo từ khay qua ô đích, xuống lọ màu, quay lên rồi trở vào khay. Đầu dao trùng điểm so trong sai số dưới 2 px; lớp sơn đục khi so, số giọt giữ nguyên, thẻ kết quả vẫn ẩn. Đã hoàn tất.

**2026-12-16 01:50 UTC+7 · Codex · Đã xong · Giữ dao tại điểm thả trong Match**

- Điều chỉnh tư thế dao lúc thả và lúc cầm lại trên ô màu đích trong `match.html`.
- Đã giữ tọa độ, góc lưỡi và lớp màu sau khi thả. Đã kiểm tra trên Brave bằng chuột và cảm ứng giả lập: thả trên ô màu, chờ, cầm lại và thả trong khay. Tọa độ giữ nguyên trong sai số dưới 0,01 px ở khay, màu trên ô mẫu vẫn hiện rõ.

**2026-12-16 02:07 UTC+7 · Antigravity · Đã xong · Thêm nút bật tắt bóng của phần trộn màu**

- Phạm vi và thay đổi thực tế —
  - [index.html](./index.html) và [match.html](./match.html):
    - Thêm cờ `CONFIG.mixGlossToggle: true` (`index.html`) / `CONFIG.match.mixGlossToggle: true` (`match.html`) và bảng dịch 15 ngôn ngữ `GLOSS_LABELS` (tiếng Việt: `✨ Bóng` / `○ Tắt bóng`).
    - Đặt nút bật/tắt `#glossBtn` vào góc phải trên của `#dishBox` (ở `index.html`, tự trượt xuống góc dưới phải khi `#nameCard.show` xuất hiện để không bị che; `document.addEventListener("pointerdown")` bỏ qua `button` nên bấm nút không kích hoạt kéo dao).
    - Thêm `gloss` và `setGloss(on)` vào `createRenderer`: khi bật (`true`) giữ nguyên đồ họa impasto 3D (`lightPx`, bóng đổ `sa`, viền tối `ed`); khi tắt (`false`) bỏ qua tính gradient độ cao, bóng đổ trên nền giấy, đổ sáng/phản chiếu 3D và viền tối để vẽ màu phẳng đúng sắc độ thực `(cr, cg, cb)`, đồng thời gắn `.no-gloss` cho `#dish` (bỏ đổ bóng khung kính ở `match.html`, giữ viền 1px). Khi đổi trạng thái, gọi `cancelSettle()`, `field.paperFill = true` và `field.markFull()` để vẽ lại ngay mà không mất nét sơn đang pha.
    - Lưu đồng bộ giữa 2 trang qua `store.set("cm_mix_gloss", mixGloss)` (mặc định `true`), cập nhật nhãn nút trong `applyLang()`. Giữ nguyên luồng `doneBtn` / `revealResult`, `rescueLimit = 3`, `computeBestHint`, Auto-Mix và phần kéo/giữ dao của Codex.
- Kiểm tra — Chạy script Node kiểm tra cả [index.html](./index.html) (`309.2 KB`, `10485` dòng) và [match.html](./match.html) (`405.3 KB`, `13353` dòng): xác nhận không có `<script src>` / `<link href>` / `type="module"`, cú pháp JS nội tuyến hợp lệ (`new Function`), đủ toàn bộ biểu tượng `#glossBtn` / `GLOSS_LABELS` / `cm_mix_gloss` / `setGloss` / `applyMixGloss` / `no-gloss`, và còn nguyên `startAutoMix`, `maxDistinctColors: 0`, `maxDabs: 0`, `rescueLimit = 3`, `computeBestHint`, `tipFrom`, `pointer.parked`. Chưa chạy thao tác bấm trực tiếp trên trình duyệt thật.
- Bàn giao — Đã hoàn tất. Có thể ẩn nút này nếu cần bằng cách đặt `mixGlossToggle: false` trong `CONFIG` (`index.html`) hoặc `CONFIG.match` (`match.html`).

**2026-12-16 02:49 UTC+7 · Codex · Đã xong · Ca phục chế**

- Phạm vi: thêm tranh khuyết, chấm bản vá và thanh so sánh tranh gốc trong `match.html`. Dùng lại bàn pha và giữ điểm phục chế riêng.
- Đã tích hợp hai tranh vẽ trên canvas, mỗi đề có công thức pha được từ bảng hiện tại. Sau khi chấm, thanh trượt chuyển phần khuyết giữa màu đã pha và màu gốc. Đã kiểm tra luồng offline.
- Kiểm tra trên Brave: khung 375 × 780, cả hai tranh, công thức đạt 100%, màu pha sai, hai đầu và điểm giữa của thanh trượt. Chơi lại giữ tranh và màu đích; màn tiếp đổi tranh; trở về đúng đề Match thường, bộ đếm xếp hạng giữ nguyên. Ở 780 × 500 đã kiểm tra chú thích, khay trộn và hàng sơn không chồng lên nhau.
- Bàn giao: hoàn tất. Các hàm chính là `createRestoration` (tạo màu), `drawRestoration` (vẽ tranh và lớp vá), `renderRestoration` (trạng thái chơi/chấm).

**2026-12-16 02:57 UTC+7 · Antigravity · Đã xong · Thêm nút sửa lại sau khi làm xong**

- Phạm vi và thay đổi thực tế —
  - [match.html](./match.html):
    - Thêm cờ `CONFIG.match.editAfterDone: true`, bảng dịch 15 ngôn ngữ `EDIT_LABELS` (tiếng Việt: `Sửa lại`), CSS cân đối cho 3 nút sau khi chấm điểm (`#editBtn`, `#retryBtn`, `#nextBtn`, co chữ `13.5px` ở `<= 420px`), và nút `<button id="editBtn">` trước `#retryBtn` trong `#controls`.
    - Thêm `editCurrentMix()` trong `createMatchScreen` và quản lý `revealFxTimer` trong `hideResult()` / `revealResult()` (tránh hiệu ứng/âm thanh trễ `720ms` bật lên sau khi người chơi đã bấm Sửa lại; gọi `updateButtonsState()` ngay khi `busy` kết thúc để mở khóa `#editBtn`).
    - Khi bấm `✏️ Sửa lại`: mở khóa khay pha (`hideResult()`), giữ nguyên sơn trên canvas, `state.counts`, `state.totalDabs`, `state.meanRGB`, `state.stirP` và stack Hoàn tác `history` (khác với `🔁 Làm lại` xóa trắng khay). Hỗ trợ đầy đủ cả 5 chế độ: Match thường, HEX tự chọn, **Cứu màu pha sai** (có thể Hoàn tác để đổi lại giọt), **Ca phục chế** (ẩn thanh so sánh tranh và bố cục lại khay mà không mất mảng sơn) và **Một hỗn hợp, ba đích** của Codex (xóa điểm chặng hiện tại `chain.scores.length = chain.leg` để chỉnh rồi chấm lại).
  - [index.html](./index.html):
    - Thêm cờ `CONFIG.editAfterDone: true`, `EDIT_LABELS`, nút `#editBtn` (`✏️ Sửa lại`) xuất hiện cạnh `#washBtn` sau khi `reveal()` (chỉ ở chế độ pha tự do `autoReveal`).
    - Khi bấm `✏️ Sửa lại`: gọi `onEditMix()` quay về `#selScreen` mà không gọi `rollBase()` và không xóa `state.sel` / `state.selOrder`, giúp người chơi tăng/giảm phần sơn ngay trên công thức vừa pha.
- Kiểm tra — Chạy script Node kiểm tra cả [index.html](./index.html) (`310.3 KB`, `10527` dòng) và [match.html](./match.html) (`421.9 KB`, `13671` dòng): xác nhận không có tài nguyên ngoài / `type="module"`, cú pháp JS nội tuyến hợp lệ (`new Function`), đủ toàn bộ biểu tượng mới (`#editBtn`, `EDIT_LABELS`, `editAfterDone`, `editCurrentMix`, `onEditMix`, `revealFxTimer`) và toàn bộ tính năng hiện có của cả hai agent (`glossBtn`, `startAutoMix`, `computeBestHint`, `rescueLimit = 3`, `renderRestoration`, `chain.scores`, `pointer.parked`) đều nguyên vẹn. Chưa chạy thao tác bấm trực tiếp trên trình duyệt thật.
- Bàn giao — Đã hoàn tất. Có thể ẩn nút này nếu cần bằng cách đặt `editAfterDone: false` trong `CONFIG` (`index.html`) hoặc `CONFIG.match` (`match.html`).

**2026-12-16 02:54 UTC+7 · Codex · Đã xong · Một hỗn hợp, ba đích**

- Phạm vi: chế độ Match trong `match.html`, giữ sơn giữa ba lần chấm, cho xem ba đích, điểm từng chặng và điểm chung. Đang tích hợp với Bỏ một nửa và Hoàn tác.
- Đã thêm chuỗi có công thức tích lũy, ba ô mục tiêu, điểm mỗi đích và trung bình cuối chuỗi. Sang chặng giữ trường sơn thật, tỉ lệ sơn và lượng còn lại; Chơi lại cả chuỗi giữ nguyên bộ đích. Đã kiểm tra offline.
- Kiểm tra hồi quy trên Brave ở 375 × 780: với lượt bốc lọ đầu tiên mỗi lần, pha 1 giọt lọ thứ nhất + 1 giọt lọ thứ hai, thêm 2 giọt lọ thứ ba ở đích hai, bỏ một nửa rồi thêm 2 giọt lọ thứ tư ở đích ba. Kết quả 100% cả ba chặng và trung bình 100,0%. Đã thử mang hỗn hợp sai sang chặng sau, hoàn tác tại ranh giới chặng, chơi lại cùng đề, tạo chuỗi mới và trở về đích thường; bộ đếm xếp hạng thường giữ nguyên.
- Bàn giao: hoàn tất. `createChain` sinh ba đích, `renderChain` hiển thị tiến độ, nhánh `chain` trong `slideRound` chuyển chặng ngay trên khay hiện có.

**2026-12-17 20:21 UTC+7 · Codex · Đã xong · Công thức tham chiếu sau khi chấm Match**

- Kiểm tra bộ sinh đề, bộ giải HEX và màn kết quả của từng chế độ trong `match.html`.
- Đã giữ công thức sinh đề của Match thường, mùa, HEX và các thử thách; phần kết quả dùng tên màu, số giọt và bước bỏ nửa khi cần. Đã kiểm tra điểm của công thức và việc ẩn lại khi Sửa lại.
- Kiểm tra offline trên Brave ở 375 × 780: Match thường, 3 giọt cộng thêm ở Cứu màu, Ca phục chế, cả ba chặng của chuỗi, nhập HEX mới và tải lại đề cũ thiếu công thức. Với #E8456B hiển thị công thức 100% có bước bỏ nửa; #FF0000 hiển thị công thức gần đúng 81%. Công thức nằm phía trên hàng điều khiển và ẩn lại sau Sửa lại. JS nội tuyến hợp lệ.
- Bàn giao: hoàn tất. Bộ sinh đề giữ `rec` theo chỉ số lọ sơn; `renderReferenceRecipe` dùng cùng phép trộn và chấm điểm với trò chơi.

**2026-12-17 20:26 UTC+7 · Codex · Đã xong · So sánh công thức sau chấm**

- Phạm vi: hai cột công thức, ghi lại màu đã thêm và bước bỏ nửa trong Match; kiểm tra Hoàn tác và Sửa lại.
- Đã đặt hai công thức cạnh nhau với điểm riêng, dùng cùng thứ tự lọ trong từng nhóm nguyên liệu. Lịch sử thao tác giữ các bước bỏ nửa và chuyển chặng, cắt lại đúng vị trí khi hoàn tác.
- Đã kiểm tra trên Brave ở 375 × 780: hai cột nằm cạnh nhau sau khi chấm, ẩn khi Sửa lại; thêm giọt, bỏ nửa và hoàn tác cập nhật đúng. Đã thử cả Cứu màu, Ca phục chế, ba chặng liên tiếp, HEX và đề lưu cũ; không có lỗi JavaScript.

**2026-12-17 20:28 UTC+7 · Codex · Đã xong · Tô nổi số giọt pha lệch**

- Phạm vi: vùng kết quả của renderReferenceRecipe trong match.html, so lượng sơn còn lại của từng màu sau khi chấm.
- Đã thêm nhãn thừa vào cột người chơi, thiếu vào cột tham chiếu theo số giọt thực còn trên khay. Đã kiểm tra trên Brave ở 375 × 780 trong chế độ ba đích: thiếu 1 giọt, sửa lại pha đúng hết, thêm thừa 1 giọt, bỏ nửa rồi chấm lại thấy hai màu thiếu 0,5 và một màu thừa 0,5 giọt.

**2026-12-17 20:30 UTC+7 · Codex · Đã xong · Đồng bộ giao diện hai trang**

- Phạm vi: đầu trang, chuyển chế độ, khung khay và nút điều khiển trong index.html và match.html.
- Đã đồng bộ thanh chuyển chế độ, nhóm nút, khung khay, khoảng cách và chiều rộng desktop; nhãn công cụ thu gọn trên điện thoại.
- Đã kiểm tra trên Brave ở 320 × 660, 375 × 780 và 1280 × 850: chọn màu, mở bàn pha, chuyển sang Match, mở bảng điểm và quay lại. Thanh đầu trang cao 44 px ở cả ba màn, các nút nằm trong khung, không có lỗi JavaScript.

**2026-12-17 20:33 UTC+7 · Codex · Đã xong · Đồng bộ lọ sơn và thẻ màu**

- Phạm vi: kiểu lọ sơn, tên màu, huy hiệu số giọt và thành phần kết quả trong index.html và match.html.
- Đã thêm tên lọ vào khay Match, thống nhất mẫu sơn, bộ đếm, tên màu, nút HEX và khung thẻ; Match giữ hai mẫu song song và điểm.
- Brave ở 375 × 780 và 1280 × 850: chọn sơn và trộn tự động ở hai trang, so kiểu nhãn lọ và khung thẻ, xác nhận đủ chín tên lọ ở Match. Thẻ Match chỉ mở sau khi chấm, hiển thị hai ảnh và hai nút HEX, ẩn khi Sửa lại. Không có lỗi JavaScript.

**2026-12-17 20:36 UTC+7 · Codex · Đã xong · Giữ dao khi so màu trong Pha tự do và chỉ dùng công thức 100% trong Match**

- Phạm vi: bộ điều khiển dao trong index.html, kiểm tra đề HEX và công thức hiển thị của match.html.
- Đã tích hợp kéo dao ngoài khay, giữ tư thế sau thả và bỏ qua khuấy khi qua mép. Match kiểm tra công thức bằng mixColors và scoreOf trước khi nhận HEX, phục hồi đề cũ hoặc tạo đề cùng màn khi không có lời giải.
- Đề HEX cũ thiếu công thức được thử tạo lại bảng sơn cho chính mã đó trước khi chuyển về đề thường. Đã thử dao bằng chuột và cảm ứng trên Brave; đã xác nhận #FF0000 bị chặn cả khi nhấn Enter, còn #E8456B pha theo công thức (gồm bước bỏ nửa) được chấm 100%. Đề lưu cũ không có lời giải đã chuyển sang đề có công thức đạt 100%.

**2026-12-17 20:42 UTC+7 · Codex · Đã xong · Cầm lại dao tại điểm thả ngoài khay**

- Kiểm tra vị trí đầu dao khi nhấc tay và khi cầm lại ở cán trong index.html.
- Đã dùng tọa độ pointerup làm điểm thả cuối và giữ độ lệch điểm cầm khi nhấn vào cán dao đã thả. Đã thử trên Brave bằng chuột và cảm ứng giả lập: kéo qua lọ sơn, thả trên đầu trang, cầm cán và kéo tiếp. Đầu dao giữ đúng vị trí trong sai số dưới 2 px khi thả và cầm lại.

**2026-12-17 20:50 UTC+7 · Codex · Đã xong · Bảng xếp hạng Google Sheets**

- Phạm vi: đồng bộ bảng hạng trong match.html, web app Apps Script và hướng dẫn GitHub Pages trong README.md.
- Đã thêm endpoint cấu hình, POST text/plain, kiểm tra xác nhận trước khi dọn hàng đợi; Apps Script ghi theo lô có khóa, bỏ lượt trùng, tính hạng từ ba lượt.
- Đã lưu cờ ranked cho đề thường để Sửa lại/Làm lại không tăng số lượt, thêm các bước triển khai, kiểm tra ẩn danh và đối chiếu ba đề trên Pages vào README.md.
- Đã kiểm tra bằng Node với dịch vụ Sheets và fetch giả lập: tạo sheet hai lần, loại điểm ngoài khoảng, ngưỡng ba lượt, điểm trung bình, đổi tên, hạng giữa hai người, giữ hàng đợi khi thiếu xác nhận và gửi lại không trùng. Chưa kiểm tra dịch vụ thật; chủ Sheet cần triển khai và điền URL /exec.

**2026-12-17 21:23 UTC+7 · Codex · Đã xong · Hai cột thống kê bảng xếp hạng**

- Phạm vi: số vòng từ Apps Script, bảng thống kê từng người và thống kê cá nhân trong match.html.
- Đã thêm rounds vào items/me và hai cột trong hộp bảng hạng. Bản API cũ thiếu rounds hiển thị dấu gạch. Đã kiểm tra bằng Node với Sheets và DOM giả lập: 70%, 80%, 90% cho hàng 80,0% / 3 vòng, gửi lại không tăng số vòng. Cần cập nhật cả Pages và bản triển khai Apps Script để hiện số vòng trên trang công khai.

**2026-12-17 21:29 UTC+7 · Codex · Đã xong · Sắp xếp các dòng BXH**

- Phạm vi: nút tiêu đề, trạng thái sắp xếp và thứ tự các dòng trong drawBoard ở match.html.
- Đã thêm sắp xếp số hai chiều, mũi tên, aria-sort và giữ focus bàn phím. Thứ hạng gốc làm tiêu chí phụ khi bằng nhau. Đã thử trên Brave với dữ liệu giả lập: hai chiều ở cả hai cột, số vòng bằng nhau, số vòng còn thiếu, phím Enter và giữ focus sau khi sắp xếp.
