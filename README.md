# HuangStyle – Website cho thuê trang phục (khách hàng + quản trị)

Website cho thuê trang phục (HTML, CSS, JavaScript, Bootstrap 5, jQuery + Ajax, Font Awesome). Không cần backend.

## Chạy thử
Website nạp dữ liệu bằng Ajax (`$.getJSON`) từ thư mục `data/`, nên phải chạy qua máy chủ web, không mở trực tiếp tệp HTML:
- Visual Studio Code: cài tiện ích Live Server, bấm "Go Live" rồi mở http://127.0.0.1:5500/index.html.
- Hoặc chạy `python3 -m http.server 8000` trong thư mục này rồi mở http://localhost:8000.

Lần đầu mở, dữ liệu trong `data/*.json` được lưu vào localStorage. 

## Tài khoản dùng thử (mật khẩu 123456)
| Tên đăng nhập | Vai trò |
|---|---|
| lan01 | Khách hàng, có đơn ở đủ các trạng thái |
| tuan03 | Khách hàng bị hạn chế thuê |
| minh02, hoa04 | Khách hàng (đơn của họ làm kín lịch một số bộ) |
| nv_minh | Nhân viên |
| chucuahang | Chủ cửa hàng |

Để thử trọn luồng đơn: khách đặt thuê ở trang khách hàng, rồi nhân viên vào `admin/dang-nhap.html` xác nhận đơn, nhận cọc, giao đồ, nhận trả, hoàn cọc. `dat-lai-du-lieu.html` xóa dữ liệu đã tạo và trả về dữ liệu mẫu.

## Trang quản trị (thư mục `admin/`)
Đăng nhập ở `admin/dang-nhap.html` (tách riêng với đăng nhập khách hàng). Nhân viên thấy Tổng quan, Đơn thuê, Khách hàng. Chủ cửa hàng thấy thêm Trang phục, Kho, Nhà cung cấp, Nhân viên, Tài khoản và phân quyền, Báo cáo thống kê (Chart.js). Mỗi chức năng bám theo ca sử dụng UC02–UC40 trong báo cáo.

## Cấu trúc
Mỗi trang có 3 file riêng:
- `<trang>.html`: toàn bộ giao diện của trang, kể cả các khối chỉ hiện khi cần (ẩn bằng `d-none`), hộp thoại và các mẫu lặp lại trong thẻ `<template>` (thẻ trang phục, dòng bảng, ô size...).
- `assets/css/pages/<trang>.css`: kiểu riêng của trang (trang quản trị: `pages/ad-<trang>.css`). Kiểu dùng chung ở `style.css`; trang quản trị thêm `admin.css`; lịch chọn ngày ở `calendar.css` (chi-tiet, dat-thue); đăng nhập/đăng ký chung `auth.css`.
- `assets/js/pages/<trang>.js` (quản trị: `ad-<trang>.js`): chỉ lấy dữ liệu, nhân bản `<template>` rồi điền chữ bằng `.text()`/`.attr()`, ẩn hiện khối và xử lý sự kiện. Không nối chuỗi HTML.

Phần dùng chung:
- `assets/js/store.js`: localStorage + nạp JSON (Ajax); `rules.js`: quy tắc nghiệp vụ; `ui.js`: header/footer, thẻ trang phục, lịch, thông báo (nhân bản mẫu có sẵn trong trang); `admin-ui.js`: hộp thoại và biểu mẫu của trang quản trị (hộp thoại là khối `modal` có sẵn trong HTML).
- `data/*.json`: 12 thực thể theo báo cáo.
- Ảnh thật: chép `TPxx-1.jpg`, `TPxx-2.jpg`, `TPxx-3.jpg` vào `assets/img/products/`, web tự nhận. Trang quản trị cho tải lên tối đa 3 ảnh mỗi trang phục.

## Danh mục
Áo dài, Cổ trang, Váy cưới, Vest, Đầm dạ hội, Halloween, Trang phục biểu diễn (40 bộ mẫu).

## Quy tắc nghiệp vụ đã cài
- Thuê 1–7 ngày (tính cả ngày nhận và ngày trả), đặt trước tối đa 60 ngày, ngày nhận từ ngày mai.
- Tiền thuê = giá/ngày × (3 ngày đầu đủ giá + các ngày sau 70%). Cọc = 30% giá trị bộ đồ. Giao tận nơi 30.000đ.
- Còn trống: số đơn đang giữ bộ trong ngày < số bộ; mỗi đơn giữ thêm 1 ngày đệm sau ngày trả.
- Đơn được xác nhận có 24 giờ đặt cọc, quá hạn tự hủy (bên hủy là Hệ thống, không hoàn).
- Khách hủy được khi đơn ở Chờ xác nhận, Đã xác nhận, Đã đặt cọc. Hoàn cọc 100% (trước ≥3 ngày), 50% (1–2 ngày), 0% (trong ngày nhận).
- Trả muộn: 50% giá thuê một ngày cho mỗi ngày.
- Khách bị hạn chế vẫn đăng nhập, xem được nhưng không đặt thuê.

## Giới hạn
Dữ liệu chỉ nằm trong trình duyệt của từng máy. Tồn kho tính theo tổng số bộ của mỗi trang phục, không tách theo kích cỡ. Phân quyền chỉ ở phía trình duyệt, mật khẩu chỉ băm đơn giản (không phải bảo mật thật). Ảnh trang phục thêm từ trang quản trị được thu nhỏ và lưu trong trình duyệt.
