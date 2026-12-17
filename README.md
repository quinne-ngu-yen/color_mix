# Color Mix

Mở `index.html` để pha tự do hoặc `match.html` để chơi Match. Hai trang chạy trực tiếp từ HTML.

## Bảng xếp hạng Match trên GitHub Pages

Game chạy trên GitHub Pages. Một web app Google Apps Script nhận điểm và ghi vào Google Sheet riêng của bạn. Mỗi người chơi dùng một mã lưu trong trình duyệt. Sau **3 đề Match thường**, người chơi được xếp theo điểm trung bình. Mỗi đề chỉ ghi lần chấm đầu tiên. Khi bằng điểm, người có nhiều lượt hơn đứng trước. Game hiển thị 50 người đầu và hạng cá nhân.

### 1. Tạo Google Sheet

1. Tạo một bảng tính trống trong Google Drive, ví dụ **Color Mix – Bảng điểm**. Giữ quyền chia sẻ bảng tính ở **Bị hạn chế / Restricted**.
2. Trong bảng tính, mở **Tiện ích mở rộng → Apps Script**. Thay nội dung `Code.gs` bằng toàn bộ mã trong [apps-script/Code.gs](./apps-script/Code.gs), rồi lưu.
3. Chọn hàm **setupRanking** và bấm **Run / Chạy**. Đăng nhập và cấp quyền cho script của bạn truy cập bảng tính. Quay lại Sheet, kiểm tra tab **MatchScores** có hàng tiêu đề `Time, Player, Name, Score ID, Percent`. Giữ nguyên tên tab và thứ tự cột. Dòng có ô điểm trống ghi nhận việc đặt hoặc đổi tên.

### 2. Triển khai Apps Script

1. Trong Apps Script, chọn **Deploy → New deployment → Select type → Web app**.
2. Đặt **Execute as → Me** và **Who has access → Anyone** để khách trên GitHub Pages có thể chơi. Nếu tài khoản Google Workspace chỉ cho phép truy cập nội bộ, cần dùng tài khoản cho phép triển khai công khai hoặc nhờ quản trị viên mở quyền.
3. Bấm **Deploy**. Sao chép **Web app URL** kết thúc bằng `/exec`.
4. Mở URL đó trong cửa sổ ẩn danh. Với Sheet mới, kết quả phải là JSON có `"items":[]`, `"me":null` và `"ack":[]`. Nếu được yêu cầu đăng nhập, kiểm tra lại quyền truy cập web app. Nếu thấy `Ranking unavailable`, chạy lại `setupRanking` từ trình soạn thảo gắn với Sheet.

Hướng dẫn triển khai và cập nhật web app của Google. [Apps Script Web Apps](https://developers.google.com/apps-script/guides/web)

### 3. Kết nối game

1. Trong [match.html](./match.html), tìm **rankingScriptUrl** và dán URL vừa sao chép vào giữa hai dấu ngoặc kép. Ví dụ:

   ```js
   rankingScriptUrl: "https://script.google.com/macros/s/MA_TRIEN_KHAI_CUA_BAN/exec",
   ```

2. Commit và push thay đổi lên nhánh xuất bản. Trong repo GitHub, chọn **Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save** nếu chưa bật Pages.
3. Chờ GitHub thông báo triển khai thành công, rồi mở [Match trên GitHub Pages](https://tchnit.github.io/color_mix/match.html). Chỉ cần đặt URL một lần cho cả người chơi.
4. Nhập tên, chơi và chấm **3 đề thường khác nhau** bằng nút **Màn tiếp**. Mở **Bảng xếp hạng**, đối chiếu tên và điểm trung bình với 3 dòng có điểm trong Sheet. Mở game ở trình duyệt khác để kiểm tra bảng chung. Các chế độ HEX, Cứu màu, Ca phục chế và Ba đích có điểm riêng.

### Khi cần kiểm tra kết nối

- Nếu Sheet chưa có điểm, kiểm tra URL trong **bản match.html đã xuất bản**. Để trống `rankingScriptUrl` sẽ dùng API cùng máy chủ `/api/match-ranking` cho những bản tự host đang có API đó.
- Khi mất mạng, điểm chờ trong trình duyệt. Mở lại bảng xếp hạng khi có mạng để gửi lại. Mỗi lượt có mã riêng nên gửi lại chỉ tính một lần. Bản mở bằng `file://` chỉ chơi cục bộ.
- Khi sửa mã `Code.gs`, chọn **Deploy → Manage deployments → Edit → New version → Deploy** để cập nhật cùng URL. Push mã lên GitHub chỉ cập nhật phần game.
- Điểm do trình duyệt gửi lên. Bảng này phù hợp để chơi vui; xóa dữ liệu trình duyệt sẽ tạo danh tính mới. Apps Script có giới hạn lượt thực thi. [Hạn mức của Google](https://developers.google.com/apps-script/guides/services/quotas)
