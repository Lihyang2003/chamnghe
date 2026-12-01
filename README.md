# Chạm Nghề

Website đặt buổi làm thử nghề thủ công cùng nghệ nhân ở các làng nghề miền Tây (Vĩnh Long, Đồng Tháp, Cần Thơ, An Giang), đi về trong ngày từ TP.HCM.

Giao diện dựng theo bản thiết kế Figma của nhóm (trang "06 · UI mới"). Web chạy hoàn toàn trên trình duyệt, không có máy chủ: tài khoản, mục đã lưu và chỗ đã đặt được giữ trong `localStorage`, nên mỗi máy, mỗi trình duyệt có dữ liệu riêng.

## Xem trên máy

Cần Node.js 20 trở lên.

```bash
npm install          # chỉ cần cho công cụ đổi ảnh (sharp)
npm run build        # ghép trang từ src/ ra docs/
npm run serve        # mở http://localhost:5173/
```

## Cấu trúc

```
src/pages/<trang>.html     Nội dung từng trang (phần <main>), đầu file có khối <!--meta ... -->
src/partials/header.html   Header, menu điện thoại, dải "chuyến đi sắp tới"
src/partials/footer.html   Footer
src/partials/ui-*.html     Lớp phủ dùng chung (tìm kiếm, ngôn ngữ, menu tài khoản, hộp thoại...)
docs/                      Bản web hoàn chỉnh, GitHub Pages phục vụ thư mục này
docs/assets/css/tokens.css Màu, khoảng cách, bo góc lấy từ biến Figma
docs/assets/css/base.css   Chữ, nút, thẻ, ô nhập, header, footer, lớp phủ
docs/assets/css/p-*.css    CSS riêng của từng trang
docs/assets/js/site.js     Lõi tương tác: đăng nhập giả lập, lưu, đặt chỗ, thông báo, lớp phủ
docs/assets/js/data-*.js   Dữ liệu trải nghiệm, nghề, làng nghề, câu chuyện
docs/assets/js/p-*.js      Tương tác riêng của từng trang
tools/build.mjs            Ghép trang
tools/figma-assets.mjs     Tải ảnh, icon từ Figma về docs/assets (ảnh đổi sang WebP)
tools/photo-credits.mjs    Tạo trang Nguồn ảnh từ tools/photo-credits.json (ảnh wm-* lấy từ Wikimedia Commons)
tools/check-links.mjs      Kiểm tra link, ảnh, #neo hỏng
```

Sửa nội dung trang: sửa `src/pages/...` rồi chạy `npm run build`. Không sửa trực tiếp các file `.html` trong `docs/` vì sẽ bị ghi đè.

## Đăng lên GitHub Pages

Repo đặt Pages ở nhánh `main`, thư mục `/docs`. Mỗi lần đẩy code lên `main`, trang web tự cập nhật sau khoảng một phút.

## Ảnh minh hoạ

Ảnh có tên `wm-*.webp` là ảnh minh hoạ lấy từ Wikimedia Commons (CC BY, CC BY-SA, CC0), dùng tạm cho các làng nghề chưa có ảnh riêng. Tác giả và giấy phép từng ảnh ghi ở trang `nguon-anh.html`. Khi thay bằng ảnh tự chụp, xoá ảnh cũ rồi chạy `node tools/photo-credits.mjs && npm run build`.
