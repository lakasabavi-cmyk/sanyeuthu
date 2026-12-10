# THIÊN SƯ PHỤC YÊU — Review toàn bộ mã & khả năng lên Google Play

Ngày review: 10/12/2026 · commit `de29d81` (nhánh `main`) · khoảng 20.500 dòng (JS + HTML + CSS + worker).

## 1. Kết luận nhanh

**Đưa lên Google Play được**, nhưng chưa nên nộp ngay. Có **3 việc bắt buộc phải làm trước** (thiếu là bị từ chối hoặc mất dữ liệu người chơi) và vài việc nên làm để không bị đánh giá thấp:

| Mức | Việc | Vì sao |
|---|---|---|
| ✅ Đã vá | Vá lỗ hổng chèn mã qua tên linh thú / tên người chơi (mục 3.1) | Người xấu đặt tên linh thú là đoạn mã → chạy trên máy người chơi khác, lấy được phiên đăng nhập |
| 🔴 Bắt buộc | Lưu tiến trình lên máy chủ (mục 3.2) | Hiện chỉ lưu trong trình duyệt: gỡ app, đổi máy, xóa dữ liệu Chrome là mất sạch; sửa tay cũng dễ |
| 🔴 Bắt buộc | Chính sách Google Play: nút **xóa tài khoản**, **chính sách quyền riêng tư**, khai **An toàn dữ liệu** (mục 5) | Thiếu là bị từ chối khi duyệt |
| 🔴 Bắt buộc | Tắt chế độ thử: `CONFIG.TEST_FILL = false`, làm rỗng Hồ Lô các tài khoản đã thử | Đang nạp 999 mỗi vật phẩm mỗi lần vào game |
| 🟠 Nên làm | Giấy phép trò chơi trực tuyến tại Việt Nam (mục 6) | Game có đấu người – người, đánh boss nhiều người: thuộc loại cần giấy phép |
| 🟠 Nên làm | Màn báo mất mạng, thử trên máy Android yếu, ghi công OpenStreetMap | Chất lượng & điều khoản dùng bản đồ |

Thời gian ước tính đến lúc phát hành chính thức: **khoảng 4–6 tuần**. Trong đó tài khoản nhà phát triển cá nhân mới bắt buộc chạy **thử nghiệm kín với ít nhất 12 người trong 14 ngày** trước khi được phát hành rộng.

## 2. Hiện trạng mã nguồn

- **Kiểu ứng dụng:** web thuần (HTML + JS không qua bước đóng gói), chạy trên GitHub Pages; có `manifest.json` (cài như ứng dụng web), **chưa có service worker**.
- **Dữ liệu:** toàn bộ tiến trình người chơi nằm trong `localStorage` của trình duyệt (`yeuthu_v2:<uid>`).
- **Đăng nhập:** Supabase (email + mật khẩu, Google, Apple).
- **Máy chủ:** Cloudflare Worker + Durable Objects: Đấu trường (`ArenaRoom`, `Lobby`), sổ linh thú (`DevLedger`), vùng săn boss (`Zone`). Máy chủ giữ sổ linh thú để chống gian lận khi đấu.
- **Thư viện:** three.js 608 KB, supabase-js 218 KB, lunar-javascript 445 KB (đều giấy phép MIT, dùng thương mại được). Tổng JS khoảng 2,2 MB, tải một lần.
- **Thiết bị dùng tới:** camera sau (AR), GPS (chỉ khi đang mở game), la bàn/con quay, rung, giữ màn hình sáng (chế độ tự bắt quái).
- **Dịch vụ ngoài:** Supabase, Cloudflare Worker, Overpass API (OpenStreetMap) để nhận biết công viên, jsDelivr (dự phòng thư viện).

**Điểm tốt:**
- Máy chủ là trọng tài cho Đấu trường; sổ linh thú có kiểm tra trần chỉ số, tốc độ lên cấp và linh thú mới bất thường (3 lần vi phạm thì khóa đấu).
- Vùng săn boss chỉ gửi mã ô khoảng 1 km, không gửi tọa độ chính xác.
- Ảnh linh thú gửi qua phòng đấu có kiểm tra định dạng ảnh và giới hạn 20 KB.
- `DEV_FAKE = "0"` trên bản thật; khóa Supabase trong mã là khóa công khai (publishable), được phép để lộ; khóa bí mật nằm trong Cloudflare Secret.

**Điểm yếu chung:**
- Không có bộ kiểm thử tự động. Các lần kiểm tra trước đều là script chạy tay.
- Mọi thứ là biến toàn cục, nạp theo thứ tự thẻ `<script>`, nên dễ đụng tên. Lần làm boss đã gặp: hai hàm cùng tên `b3Basic` đè nhau.
- Không thu nhỏ (minify) mã, không có bước build.

## 3. Lỗi và rủi ro cần sửa

### 3.1 ✅ Chèn mã qua tên (stored XSS) — đã vá 10/12/2026

> Đã vá: máy chủ lọc tên khi lưu và khi gửi đi (kể cả tên độc đã nằm sẵn trong sổ); game lọc mọi dữ liệu nhận về (WebSocket, API, kênh Supabase) bằng `cleanIn()` trước khi hiển thị.

Một số tên do người chơi đặt được đưa thẳng vào `innerHTML` trên máy người chơi khác mà không lọc ký tự `< > & "`:

| Nơi hiển thị | Dữ liệu | Nguồn |
|---|---|---|
| `js/zone.js:159` (bí cảnh Ngũ Tinh, ngay trong game chính) | tên linh thú của người khác (`s.pet`) | sổ linh thú — `worker/index.js:103` chỉ cắt 40 ký tự, không lọc |
| `sim/arena-sim.html` (bảng Ngũ Hành, dòng kết quả `res.names`) | tên linh thú / tên người chơi đối thủ | `worker/index.js:227` (ArenaRoom lấy tên không qua `clean()`), `:274` (tên linh thú từ sổ) |

**Cách khai thác:** người xấu gọi thẳng API đồng bộ với tên linh thú như `<img src=x onerror=...>` (dưới 40 ký tự). Khi người khác vào cùng bí cảnh hoặc đấu với họ, đoạn mã chạy trên trang game, đọc được phiên đăng nhập Supabase trong `localStorage`.

**Cách sửa:**
- Máy chủ: lọc mọi tên trước khi lưu hoặc gửi đi, dùng `clean()` ở `syncPets` và `ArenaRoom`.
- Máy khách: thoát ký tự ở mọi chỗ ghép tên vào HTML.

Việc này nên làm ngay, kể cả khi chưa lên Play.

### 3.2 🔴 Tiến trình chỉ nằm trên máy

- Bản đóng gói Play (TWA) dùng chung kho lưu của Chrome. Người chơi xóa dữ liệu Chrome, gỡ app hay đổi máy là mất hết.
- Ai biết mở công cụ trình duyệt là sửa được cấp, vật phẩm, linh thú.
  - Sổ máy chủ chỉ chặn khi mang ra Đấu trường hoặc đánh boss.
  - Phần chơi một mình, cùng các vật phẩm như Hồ Lô, ngọc, thẻ đổi tên, thì không có gì chặn.
- **Cách sửa đề xuất:** thêm bảng lưu tiến trình theo tài khoản (Supabase hoặc Durable Object).
  - Lưu khi có thay đổi và tải lại khi đăng nhập trên máy mới.
  - Về lâu dài, chuyển các phép tính quan trọng (rơi đồ, mở hộp, lên cấp) sang máy chủ.

### 3.3 🟠 Lỗi khác

- `scanCreatures3D` báo lỗi `Cannot read properties of undefined (reading 'observe')` lúc mở game.
  - Lỗi này đã có từ trước.
  - Bộ theo dõi hiển thị 3D được gọi trước khi khởi tạo.
  - Hậu quả: có thể khiến vài mô hình 3D không tự hiện.
- Lưu `localStorage` có thể đầy. Đã có xử lý gỡ ảnh đại diện, nhưng bộ ảnh linh thú cho Đấu trường (`yt_thumbs`, mỗi ảnh tới 20 KB × số linh thú) cũng dùng chung hạn mức khoảng 5 MB.
- Trang thử `sim/boss-demo.html` đang công khai trên GitHub Pages: không hại, nhưng nên ẩn hoặc bỏ khi phát hành.

## 4. Hiệu năng & pin

- Game vừa bật camera, GPS, cảm biến, vừa vẽ 3D. Trên máy tầm trung, thấp sẽ nóng và tụt pin nhanh.
- Trận boss 3D vẽ toàn màn hình rồi chép sang khung hiển thị mỗi khung hình.
  - Mật độ điểm ảnh đang giới hạn 1.6.
  - Nên có tùy chọn "đồ họa thấp" (1.0, bớt hạt hiệu ứng) và tự hạ khi khung hình dưới 30.
- Tự bắt quái giữ màn hình sáng (màn đen) suốt thời gian chơi. Google cho phép vì người dùng chủ động bật, nhưng nên nhắc về pin và tự tắt sau một thời gian.
- Lần mở đầu tải khoảng 2,5 MB. Không có service worker nên lần sau vẫn phải tải lại khi bộ nhớ đệm hết hạn.

## 5. Google Play — cách đóng gói và các yêu cầu

### 5.1 Cách đóng gói (khuyến nghị TWA)

| Cách | Ưu | Nhược |
|---|---|---|
| **TWA** (Trusted Web Activity — Bubblewrap / PWABuilder) — **khuyến nghị** | Dùng nguyên web hiện tại; đăng nhập Google chạy được (vì chạy bằng Chrome); cập nhật game không cần nộp lại app | Cần chứng minh sở hữu tên miền (`/.well-known/assetlinks.json` ở **gốc tên miền**). `lakasabavi-cmyk.github.io/sanyeuthu` là thư mục con → cần **tên miền riêng** (vd. `phucyeu.vn`) hoặc repo `lakasabavi-cmyk.github.io` |
| Capacitor (WebView) | Truy cập quyền máy sâu hơn, chạy không cần mạng | **Google chặn đăng nhập Google trong WebView** → phải đổi sang gói đăng nhập gốc; phải thêm nguồn gốc mới vào danh sách CORS của worker; mỗi lần sửa game phải nộp lại |

### 5.2 Yêu cầu chính sách

1. **Xóa tài khoản:**
   - App có tạo tài khoản thì phải có nút xóa tài khoản ngay trong game.
   - Phải có thêm một trang web để yêu cầu xóa.
   - Xóa luôn dữ liệu ở Supabase, sổ linh thú và lịch sử đấu.
   - Hiện chưa có.
2. **Chính sách quyền riêng tư:** cần một trang công khai, liệt kê dữ liệu thu thập: email, tên hiển thị, ảnh đại diện (lưu trên máy), vị trí (gần đúng ô khoảng 1 km gửi lên máy chủ; vị trí chính xác chỉ gửi tới OpenStreetMap để nhận biết công viên), ngày sinh và giới tính (tính năng Reo quẻ, hiện lưu trên máy), camera (không lưu, không gửi).
3. **An toàn dữ liệu (Data safety):** khai khớp với chính sách trên. Lưu ý vị trí chính xác có gửi ra ngoài (Overpass).
4. **Phân loại độ tuổi (IARC):**
   - Có yêu quái, đánh nhau dạng hoạt hình, xem quẻ.
   - Thường ra mức 7+ đến 12+.
   - Có tương tác giữa người chơi qua tên và đấu, cần khai.
5. **Vật phẩm ngẫu nhiên:**
   - Hiện không bán bằng tiền thật nên không bắt buộc công bố tỉ lệ.
   - Nếu sau này bán Hộp Yêu Nhãn, thẻ đổi tên… bằng tiền thì **bắt buộc** dùng Google Play Billing và công bố tỉ lệ rơi.
6. **Tài khoản nhà phát triển:**
   - Phí 25 USD và xác minh danh tính.
   - Tài khoản cá nhân mới phải chạy **thử nghiệm kín ≥ 12 người, liên tục 14 ngày** mới được xin phát hành chính thức.
7. **Phiên bản Android mục tiêu:** Bubblewrap/PWABuilder bản mới tự đặt đúng mức Google yêu cầu (API 35 trở lên); cần đóng gói lại hằng năm khi Google nâng mức.
8. **Quyền máy cần khai:**
   - Camera, vị trí khi đang dùng app (không xin vị trí nền), rung.
   - Nếu chỉ dùng vị trí lúc mở game thì không phải khai "vị trí nền".

### 5.3 Chất lượng để được duyệt và giữ đánh giá tốt
- Thêm service worker có trang "Mất kết nối" riêng thay cho màn khủng long của Chrome.
- Biểu tượng thích ứng (maskable) đã có; cần ảnh chụp màn hình, ảnh bìa 1024×500, video ngắn cho trang cửa hàng.
- Ghi công bản đồ "© OpenStreetMap contributors" trong game (điều khoản ODbL).
- Overpass API công cộng giới hạn khoảng 10.000 truy vấn/ngày và không dành cho ứng dụng tải nặng. Khi đông người chơi cần bộ nhớ đệm phía máy chủ (gom theo ô 1 km) hoặc máy chủ Overpass riêng.

## 6. Pháp lý tại Việt Nam (cần kiểm chứng với luật sư)

- Nghị định 147/2024/NĐ-CP (hiệu lực 25/12/2024) phân loại trò chơi điện tử.
  - Game có **người chơi tương tác với nhau qua máy chủ** (Đấu trường, đánh boss nhóm, bảng tin) thường thuộc loại **G1**.
  - Loại G1 cần **giấy phép** và **quyết định phê duyệt nội dung** trước khi phát hành cho người dùng Việt Nam.
- Nghị định này còn có yêu cầu xác thực tài khoản và giới hạn giờ chơi với người dưới 18 tuổi. Cần xem điều khoản cụ thể.
- Google Play có thể yêu cầu cung cấp giấy phép này khi phát hành game ở Việt Nam.
- **Phương án tạm:**
  - Phát hành trước ở dạng chỉ chơi một mình.
  - Hoặc mở thử nghiệm kín, chưa thương mại, trong lúc làm hồ sơ.

## 7. Lộ trình đề xuất

| Tuần | Việc |
|---|---|
| 1 | Vá XSS (3.1) · tắt TEST_FILL · sửa lỗi `observe` · thêm ghi công OSM |
| 1–2 | Lưu tiến trình lên máy chủ (3.2) · nút xóa tài khoản + trang yêu cầu xóa · trang chính sách quyền riêng tư |
| 2 | Tên miền riêng + `assetlinks.json` · service worker + trang mất mạng · tùy chọn đồ họa thấp |
| 2 | Đóng gói TWA bằng Bubblewrap · tạo tài khoản Play Console · khai Data safety, IARC |
| 3–4 | Thử nghiệm kín ≥ 12 người × 14 ngày (thử luôn trên máy Android yếu, đo pin, đo nhiệt) · đồng thời hỏi hồ sơ giấy phép G1 |
| 5–6 | Xin phát hành chính thức · theo dõi lỗi, đánh giá |
