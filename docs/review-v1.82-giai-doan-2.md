# PHỤC YÊU AI — Review hệ thống (v1.82) & hướng giai đoạn 2

Ngày review: 09/12/2026 · Nhánh `feat/linh-thu-thu-bong-v1.61` · khoảng 9.400 dòng JS.
Số liệu bên dưới lấy trực tiếp từ code hiện tại.

---

## 1. Pipeline người chơi hiện tại

```
Màn đăng nhập (ảnh âm dương)
  → Màn nạp âm dương vỡ tung (tối đa 5 giây)
  → [Lần đầu] Truyền thuyết 11 cảnh (chữ đánh máy, hoạt cảnh, âm thanh)
  → [Lần đầu] Hướng dẫn trực quan 17 bước (bấm từng nút thật)
  → Ghép Ngũ Hành Bội (5 mảnh) → linh thú đầu tiên vào vòng ra trận
  → VÒNG LẶP CHÍNH:
       chạm lưỡng nghi → vào bí cảnh → đi theo mũi đỏ → yêu hiện (gầm)
       → xoay máy khóa yêu vào vòng âm dương → chọn thú trong vòng bán cầu
       → chạm thú ra trận (tốn ⚡15) → tung xúc xắc tỉ lệ bắt
           ├ Thắng: yêu bị hút vào Bát Quái (chết) → XP +100,
           │        yêu vật + quẻ ấn + đồ ăn + cơ hội mảnh ngọc văng ra quanh gương
           └ Trượt: XP −30, yêu trốn (tối đa 3 lần rồi biến mất), 30% rơi Yêu Đan Phàm
       → hết 5 yêu/khu vực: đợi 1 giờ hoặc đi xa 50 m
  → VÒNG PHỤ: cho ăn uống / vuốt ve · thắp hào Trận Pháp · blind-box mắt · hoàn ngọc
```

**Nhận xét:** phần mở đầu từ đăng nhập đến lúc bắt con yêu đầu tiên giờ rất chỉn chu. Vòng lặp chính rõ ràng, chỉ có một thao tác. Điểm yếu nằm ở **giữa và cuối game**, xem mục 4 và 5.

---

## 2. Cốt truyện

| Có trong truyện | Có trong gameplay? |
|---|---|
| Thái Cực → Bát Quái → 64 quẻ | ✅ Trận Pháp 8 quẻ trên × quẻ bản mệnh, đủ 64 quẻ |
| Ngũ Hành sinh khắc | ⚠️ Chỉ có **khắc** (+25% / −10%). Vòng **sinh** chưa có tác dụng gì |
| Thiên Cơ La Kinh vỡ, phải ghép lại | ⚠️ Có bộ đếm "La Kinh x/64" nhưng **không có phần thưởng hay mốc kết** |
| Yêu thú mang quẻ loạn | ✅ Phong ấn được Quẻ ấn của yêu |
| Yêu tàn phá làng | ❌ Chưa có (không có sự kiện, không có làng bị đe dọa) |
| Nữ Oa vá trời, linh thú từ vải trời | ✅ Ngũ Hành Bội ghép mảnh ngọc → linh thú; linh thú không bắt được |
| Thăng Long tứ trấn | ❌ Chỉ có trong truyện. Chưa gắn với địa điểm thật hay boss |
| Truyền nhân cuối cùng | ✅ Cảnh giới người chơi (Luyện Khí → Tiên Nhân) |

**Kết luận:** truyện đặt ra 3 lời hứa mà gameplay chưa trả: **ghép lại La Kinh**, **tứ trấn Thăng Long** và **vòng sinh**. Đây là nguyên liệu sẵn có, rất hợp để làm giai đoạn 2.

---

## 3. Sinh – diệt

**Sinh yêu thú**
- `generateCreature`: chọn loài có `minLvl ≤ cấp người chơi + 5` và `maxLvl ≥ cấp − 2`. Cấp yêu = cấp người chơi −3 đến +4.
- Mỗi khu vực có 5 yêu. Hồi lại sau 1 giờ hoặc khi đi xa 50 m.
- Yêu trốn tối đa 3 lần rồi biến mất hẳn.
- Bộ dữ liệu chỉ có **15 loài**: mỗi hệ 3 con (thường Lv1–10, hiếm Lv15–35, huyền thoại Lv40–80).

**Diệt yêu thú**
- Bắt thành công thì yêu bị giam vào Bát Quái và **chết**, không thành thú cưng. Điều này nhất quán với truyện.

**Sinh linh thú** (nguồn duy nhất là Ngũ Hành Bội)
- 5 mảnh ngọc ghép thành 1 linh thú Lv1.
- Mảnh ngọc rơi khi bắt yêu cùng hệ: yêu thường 30%, hiếm 50%, huyền thoại 100%.
- Độ hiếm khi ghép:
  - đủ 5 hệ khác nhau: Thường 55%, Hiếm 37%, Huyền thoại 8%;
  - có hệ trùng nhau: 80% / 17% / 3%.
- Hoàn ngọc: cứ 20 cấp linh thú đổi được 1 mảnh.

**Lỗ hổng phát hiện**
1. `CONFIG.ESCAPE_MIN/MAX` và `escapeChances` vẫn được tạo cho mỗi yêu nhưng không còn dùng. Đây là code thừa.
2. Linh thú ghép ra luôn ở Lv1, kể cả khi người chơi đã Lv30. Thú mới gần như vô dụng nếu không cày hào.
3. Với 15 loài, người chơi gặp lại cùng con yêu rất nhanh, nên cảm giác khám phá yếu.

---

## 4. Hệ thống nâng cấp

| Đối tượng | Cách lên | Trần | Ghi chú |
|---|---|---|---|
| Người chơi | XP +100 khi bắt, −30 khi trượt. Cần `100 × 1,15^(cấp−1)` XP | Lv100 trên danh nghĩa | Xem bảng tường XP bên dưới |
| Linh thú (cấp) | **Chỉ** qua thắp hào Trận Pháp: +1 mỗi hào, thành trận +2 | Thực tế **Lv65** (48 hào + 8 trận × 2) | Mỗi hào tốn 1 Quẻ ấn + 1 Yêu Đan đúng phẩm |
| Linh thú (chỉ số) | +1 mọi chỉ số mỗi hào (vui vẻ thì +2) | 100 | **Chỉ số chưa ảnh hưởng gì đến trận đấu** |
| Hiệu ứng trận | 6 loại: Dưỡng, Tụ, Hợp, Công, Thủ, Tuyệt | Tối đa 8 trận/thú | Tuyệt trận +8% tỉ lệ bắt là mạnh nhất |
| Mắt (ngoại hình) | Blind-box tốn 1 Yêu Nhãn | 6 bậc, Thần 0,5% | Có thể ra mắt xấu hơn; không có cơ chế bảo hiểm |

**Tường XP của người chơi** (mỗi lần bắt thành công +100 XP):

| Lên cấp | XP cần | Số lần bắt |
|---|---|---|
| 10 | 352 | ~4 |
| 20 | 1.423 | ~14 |
| 30 | 5.757 | ~58 |
| 35 | 11.578 | ~116 |
| 40 | 23.288 | ~233 |
| 50 | 94.231 | ~942 |

Tổng từ Lv1 lên Lv35 cần khoảng **765 lần bắt**. Mỗi khu vực chỉ có 5 yêu mỗi giờ, nên mất **hơn 150 giờ đi ngoài trời**.

**Hệ quả**
- Yêu **huyền thoại** (Lv40+, chỉ xuất hiện khi người chơi ≥ Lv35) gần như không ai gặp.
- Cảnh giới Hóa Thần → Tiên Nhân (Lv41–91) chỉ có trên giấy.

**Lỗi phát hiện**
1. `careTrainMod()` trả về `rate: −15` khi thú đói, khát, buồn hoặc mệt, nhưng `getRate()` **không cộng giá trị này**. Chăm sóc kém hiện không làm giảm tỉ lệ bắt; chỉ trường hợp ngủ đông là bị chặn ra trận.
2. Trong `getRate()`, tỉ lệ gốc bị kẹp vào khoảng [5%, 90%] **trước** khi cộng các bonus. Vì vậy chênh lệch cấp lớn hơn khoảng 15 cấp không còn bị phạt thêm.

---

## 5. Chạy đua sức mạnh

**Mô hình hiện tại:** tỉ lệ bắt được tính như sau:

```
35% + 2% × (cấp thú − cấp yêu)  [kẹp 5–90%]
+ độ chính xác khi căn giữa (0–20%)
+ khắc hệ (+25%) hoặc bị khắc (−10%)
+ hiệu ứng trận
```

Kết quả cuối kẹp trong khoảng 3–97%.

- **Đầu game:** thú Lv1 đánh yêu Lv1–5 có tỉ lệ khoảng 50–80%. Dễ, đúng ý đồ.
- **Giữa game:** người chơi Lv20 nhưng thú mới ghép chỉ Lv1, nên tỉ lệ gốc chạm đáy 5%. Phải nhờ khắc hệ và căn giữa mới lên được khoảng 30–50%. Người chơi buộc phải cày hào. Đây là áp lực tốt, nhưng không được giải thích cho người chơi.
- **Cuối game:** thú tối đa Lv65 gặp yêu huyền thoại Lv80. Khắc hệ, căn giữa và Tuyệt trận vẫn cho khoảng 55%. Như vậy không có trần cứng, nhưng cũng không có mục tiêu sức mạnh nào sau Lv65.

**Điểm yếu cốt lõi:** "chiến đấu" hiện chỉ là **một lần tung xúc xắc**.
- Chỉ số, kỹ năng (`skills.js`) và tính cách thú không tạo ra khác biệt.
- Người chơi không có lựa chọn chiến thuật nào ngoài việc chọn đúng hệ khắc.

---

## 6. Ảnh đẹp / ngoại hình

**Đã có**
- Linh thú 3D (`creature-3d.js`, `creature-fabric.js`): chất liệu vải, dáng theo hệ.
- Blind-box mắt 6 bậc, 8 màu tròng mắt.
- Màn đăng nhập và màn nạp dùng ảnh mực tàu.
- Bộ icon PWA hình thái cực.

**Đánh giá:** chiều "đẹp" mới có **đôi mắt**, nên quá mỏng để giữ chân nhóm người chơi thích sưu tầm.

**Phát hiện:** `worker/index.js` đã có API tạo ảnh FLUX.1 (Cloudflare Workers AI, quota 3 ảnh/người/ngày, 180 ảnh/ngày toàn hệ thống). Tuy nhiên **không có chỗ nào trong client gọi `/api/`**. Hạ tầng đã có sẵn nhưng đang bỏ không.

---

## 7. Nền tảng kỹ thuật

| Vấn đề | Mức độ | Ghi chú |
|---|---|---|
| **Lưu tiến trình chỉ ở localStorage** | 🔴 Cao | Xóa dữ liệu trình duyệt, đổi máy, hoặc cài PWA trên iOS (bộ nhớ riêng) là **mất hết**. Đăng nhập Supabase mới chỉ dùng cho xác thực |
| Gian lận | 🟠 Trung bình | Toàn bộ logic chạy ở client, sửa `GS` là có mọi thứ. Chưa quan trọng khi chưa có xếp hạng hay giao dịch |
| Code thừa | 🟢 Thấp | Trường escape, `alchemy.js` chỉ còn 2 hàm, API ảnh AI chưa dùng |
| Âm thanh | 🟢 Thấp | 19 âm tổng hợp mới, chưa nghe thử trên máy thật |

---

## 8. Giai đoạn 2 — Lộ trình đề xuất

Thứ tự ưu tiên: **giữ dữ liệu → trả lời truyện → chiều sâu chiến đấu → sưu tầm & đẹp → xã hội**.

### 2.0 · Nền móng (bắt buộc trước khi mở rộng người chơi)
1. **Lưu đám mây:** tạo bảng Supabase `saves(user_id, data jsonb, updated_at)`.
   - Tự đồng bộ khi `saveState()` (giới hạn tần suất).
   - Lúc đăng nhập, gộp dữ liệu theo `updated_at`.
   - Sửa luôn được rủi ro iOS PWA mất dữ liệu.
2. **Sửa cân bằng nhanh:**
   - Áp dụng `careTrainMod().rate` vào `getRate()`.
   - Bỏ kẹp trước khi cộng bonus.
   - Linh thú ghép ra bắt đầu ở `max(1, cấp người chơi − 10)`, hoặc ghép càng hiếm càng cao.
3. **Hạ tường XP:** đổi công thức thành `100 × 1,08^(cấp−1)` hoặc bậc thang theo cảnh giới. Khi đó lên Lv35 mất khoảng 250 lần bắt thay vì 765. Thưởng XP theo độ hiếm yêu: thường 100, hiếm 250, huyền thoại 800.
4. Dọn code thừa (escape, `alchemy.js`).

### 2.1 · Trả nợ cốt truyện
1. **Ghép lại Thiên Cơ La Kinh** (mục tiêu cuối game đã có sẵn bộ đếm 64):
   - Mốc 8 / 16 / 32 / 48 / 64 quẻ, mỗi mốc mở khóa một **mảnh La Kinh**.
   - Mỗi mảnh cho hiệu ứng toàn đội: thêm ô vòng ra trận, giảm thể lực, tăng tỉ lệ rơi.
   - Đủ 64 quẻ thì ra cảnh kết truyện (dùng lại bộ hoạt cảnh của `story.js`).
2. **Thăng Long tứ trấn — Boss theo địa điểm thật**:
   - Đứng trong bán kính ~200 m quanh đền Quán Thánh, Bạch Mã, Kim Liên hoặc Voi Phục thì xuất hiện **Trấn yêu** theo hệ tương ứng: Thủy, Mộc, Hỏa, Kim. Hoàng thành Thăng Long ứng với Thổ.
   - Boss có thanh máu, đánh nhiều lượt, mỗi tuần một lần.
   - Rơi **Thần ấn** để mở trận đặc biệt.
   - Ngoài Hà Nội: dùng ngôi đền hoặc chùa gần nhất (OpenStreetMap `amenity=place_of_worship`).
3. **Vòng sinh có tác dụng:** khi 2 thú liền kề trong vòng ra trận có quan hệ tương sinh (Mộc → Hỏa…), thú ra trận nhận "trợ sinh" +5%. Vòng sinh trong truyện có ý nghĩa ngay, và việc xếp đội thành chiến thuật.
4. **Làng bị yêu đe dọa** (sự kiện hằng ngày): một khu vực trên bản đồ "bốc cháy". Bắt đủ N yêu ở đó trong ngày thì "cứu làng", nhận quà. Gắn với cảnh 7 của truyện.

### 2.2 · Chiều sâu chiến đấu ("chạy đua sức mạnh" thực sự)
1. **Trận đấu 3 lượt** thay cho một lần tung xúc xắc:
   - Yêu có thanh **yêu khí** (máu), thú có **sát khí** từ chỉ số.
   - Mỗi lượt người chơi chọn 1 trong 2–3 kỹ năng: tấn công, phong ấn, phòng thủ. Tận dụng `skills.js` đang có.
   - Yêu khí xuống dưới 30% thì chạm để phong ấn, với tỉ lệ cao.
   - Thời lượng mỗi trận 10–15 giây, vẫn hợp với game đi bộ.
2. **Chỉ số có ý nghĩa:** Công làm tăng sát thương, Thủ giảm phản đòn, Tốc quyết định ai đi trước, Linh làm tăng tỉ lệ phong ấn.
3. **Đột phá cảnh giới cho linh thú:** đến Lv20, 40, 60, 80 cần một "Đan đột phá" (ghép 10 Yêu Đan cùng phẩm + 1 Thần ấn). Đây là thêm một nút ra quyết định cho Yêu Đan.
4. **Phá trần Lv65:** sau khi đủ 8 trận, mở "Trận Pháp tầng 2", mỗi hào tốn Yêu Đan Thiên phẩm. Mục tiêu cuối là Lv100.

### 2.3 · Sưu tầm & đẹp
1. **Bảo hiểm blind-box (pity):** 30 lần mở không ra bậc Hiếm thì lần tiếp theo chắc chắn Hiếm trở lên. Có thể **khóa mắt cũ** bằng 1 Yêu Nhãn cao hơn. Mục đích là giảm cảm giác bị lừa nhưng vẫn giữ sự đánh đổi giữa khỏe và đẹp.
2. **Thêm bộ ngoại hình:** sừng/tai, hoa văn lông theo quẻ bản mệnh, hào quang theo trận đã thành, phụ kiện (lục lạc, khăn).
3. **Chân dung AI** (dùng API FLUX đã có):
   - Mỗi ngày 3 lượt "Họa sư vẽ chân dung" linh thú theo hệ, quẻ, mắt và tên.
   - Lưu vào **Sổ Linh Thú** để chia sẻ.
4. **Sổ Linh Thú / Yêu phổ:** ghi lại loài đã gặp và đã phong ấn. Mở rộng lên **40–60 loài**: mỗi hệ 8–12 loài, mỗi quẻ có loài riêng. Loài mới mở theo cảnh giới.

### 2.4 · Xã hội & giữ chân
1. Nhiệm vụ hằng ngày (3 việc) và chuỗi đăng nhập 7 ngày.
2. Bảng xếp hạng tuần theo khu vực: số yêu phong ấn, hoặc boss tứ trấn nhanh nhất. Cần lưu đám mây và kiểm tra phía server cơ bản.
3. Khoe linh thú: ảnh thẻ (mắt, trận, chân dung AI) và chia sẻ link.
4. Đánh boss tứ trấn theo nhóm khi nhiều người cùng có mặt ở đền (giai đoạn 3).

---

## 9. Đề xuất thứ tự làm (sprint)

| Sprint | Nội dung | Lý do |
|---|---|---|
| S1 | Lưu đám mây + 3 sửa cân bằng nhanh + hạ tường XP | Không mất dữ liệu; giữa game hết bế tắc |
| S2 | Mốc La Kinh + vòng sinh + thú ghép theo cấp | Trả lời truyện, chi phí thấp (dùng code sẵn có) |
| S3 | Trận đấu 3 lượt + chỉ số có ý nghĩa | Thay đổi lớn nhất về cảm giác chơi |
| S4 | Boss tứ trấn theo địa điểm thật | Điểm nhấn AR khác biệt, gắn văn hóa Việt |
| S5 | Pity blind-box + bộ ngoại hình + chân dung AI + Yêu phổ 40 loài | Chiều sưu tầm và đẹp |
| S6 | Nhiệm vụ ngày + xếp hạng + chia sẻ | Giữ chân và lan truyền |
