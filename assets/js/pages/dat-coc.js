/* Trang đặt cọc: hiện thông tin chuyển khoản, mã QR và đồng hồ đếm ngược.
   Giao diện nằm sẵn trong dat-coc.html; file này chỉ điền dữ liệu và xử lý sự kiện. */
HS.ui.boot('don', function () {
  var u = HS.ui.needCustomer();
  if (!u) return;
  var D = HS.d,
    R = HS.rules,
    id = HS.ui.param('don');
  var raw = HS.db.find('donthue', 'maDon', id);
  if (!raw || raw.maKH !== u.maKH) {
    $('#viewKhongThay').removeClass('d-none');
    return;
  }
  var o = R.full(raw);
  $('.xemDon').attr('href', 'don-chi-tiet.html?id=' + o.maDon);

  // Hiện khối thông báo (cls: màu, ic: biểu tượng, t: tiêu đề, sub: dòng phụ)
  function note(cls, ic, t, sub) {
    $('#noteBox').addClass(cls);
    $('#noteIc').addClass(ic);
    $('#noteT').text(t);
    $('#noteSub').text(sub);
    $('#viewNote').removeClass('d-none');
  }
  if (o.trangThai === 'Chờ xác nhận')
    return note(
      'warn',
      'fa-hourglass-half',
      'Đơn đang chờ cửa hàng xác nhận',
      'Khi cửa hàng xác nhận, bạn sẽ có 24 giờ để đặt cọc tại trang này.'
    );
  if (o.trangThai === 'Đã hủy')
    return note(
      'bad',
      'fa-circle-xmark',
      o.huy && o.huy.benHuy === 'Hệ thống' ? 'Đơn đã bị hủy do quá hạn đặt cọc' : 'Đơn đã bị hủy',
      'Bạn có thể đặt lại trang phục này nếu còn trống.'
    );
  if (o.trangThai !== 'Đã xác nhận')
    return note('ok', 'fa-circle-check', 'Đơn đã được đặt cọc', 'Không cần chuyển thêm tiền cọc cho đơn này.');
  if (o.coc.daBaoChuyenCoc)
    return note(
      'info',
      'fa-clock',
      'Đã ghi nhận bạn chuyển cọc',
      'Cửa hàng sẽ kiểm tra và xác nhận. Đơn chuyển sang "Đã đặt cọc" khi cửa hàng xác nhận.'
    );

  // Đơn đã xác nhận, chưa chuyển cọc: hiện trang chuyển khoản
  var noi = 'HS ' + o.maDon + ' ' + (u.soDienThoai || '').slice(-4);
  $('#han').text(D.fmtDT(o.coc.hanDatCoc));
  $('#cocTien').text(HS.money(o.coc.tienCoc));
  $('#bSoTien').text(HS.money(o.coc.tienCoc));
  $('#bSoTienCopy').attr('data-c', String(o.coc.tienCoc));
  $('#bNoiDung').text(noi);
  $('#bNoiDungCopy').attr('data-c', noi);
  $('#tpImg').attr('src', HS.ui.img(o.tp, 1));
  $('#tpTen').text(o.tp.tenTP);
  $('#tpPhu').text('Size ' + o.kichCo + ' · ' + D.fmt(o.ngayNhan) + ' → ' + D.fmt(o.ngayTra));
  $('#viewCoc').removeClass('d-none');

  // Nút sao chép: ghi nội dung trong thuộc tính data-c vào bộ nhớ tạm (clipboard)
  $('.copy-btn').on('click', function () {
    var noiDung = $(this).attr('data-c');
    navigator.clipboard.writeText(noiDung);
    HS.ui.toast('Đã sao chép: ' + noiDung);
  });

  // Đồng hồ đếm ngược
  function tick() {
    var left = Math.floor((new Date(o.coc.hanDatCoc).getTime() - Date.now()) / 1000);
    if (left <= 0) {
      HS.rules.sweep();
      location.reload();
      return;
    }
    var h = Math.floor(left / 3600),
      m = Math.floor((left % 3600) / 60),
      s = left % 60,
      p = function (x) {
        return String(x).padStart(2, '0');
      };
    $('#cd')
      .text(p(h) + ':' + p(m) + ':' + p(s))
      .toggleClass('late', left < 3600);
  }
  tick();
  setInterval(tick, 1000);

  // Khách báo đã chuyển cọc
  $('#paid').on('click', function () {
    R.reportPaid(o.maDon);
    HS.ui.toast('Đã ghi nhận. Cửa hàng sẽ xác nhận tiền cọc.');
    setTimeout(function () {
      location.href = 'don-chi-tiet.html?id=' + o.maDon;
    }, 900);
  });
});
