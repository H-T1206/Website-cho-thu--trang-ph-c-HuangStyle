/* Trang chi tiết trang phục: thông tin, ảnh, chọn size, lịch trống, thuê ngay / thêm giỏ. Giao diện nằm sẵn trong chi-tiet.html. */
HS.ui.boot('tp', function () {
  var D = HS.d,
    R = HS.rules,
    id = HS.ui.param('id');
  var tp = HS.db.find('trangphuc', 'maTP', id);
  $('#dangTai').remove();

  // Không tìm thấy hoặc ngừng cho thuê: báo rồi quay về danh sách
  if (!tp || tp.trangThai !== 'Đang cho thuê') {
    HS.ui.toast('Trang phục không còn cho thuê', 'warn');
    setTimeout(function () {
      location.href = 'trang-phuc.html';
    }, 1400);
    $('#khongCon').removeClass('d-none');
    return;
  }
  document.title = tp.tenTP + ' – HuangStyle';

  // Đường dẫn: Trang chủ / Trang phục / Danh mục / Tên bộ
  $('#crumbDm').removeClass('d-none').find('a').attr('href', 'trang-phuc.html?dm=' + encodeURIComponent(tp.danhMuc)).text(tp.danhMuc);
  $('#crumbTen').removeClass('d-none').text(tp.tenTP);

  var coc = R.tienCoc(tp),
    size = HS.ui.param('size') || '',
    nhan = HS.ui.param('nhan') || '',
    tra = HS.ui.param('tra') || '';
  if (tp.kichCo.indexOf(size) < 0) size = '';

  // Điền thông tin vào các ô có sẵn
  $('#mainImg').attr({ src: HS.ui.img(tp, 1), alt: tp.tenTP });
  $('#dm').text(tp.danhMuc);
  $('#ten').text(tp.tenTP);
  $('#moTa').text(tp.moTa);
  $('#gia').text(HS.money(tp.giaThueNgay));
  $('#coc').text(HS.money(coc));
  $('#xemBoKhac').attr('href', 'trang-phuc.html?dm=' + encodeURIComponent(tp.danhMuc));
  // bảng cách tính tiền
  $('#g3').text(HS.money(tp.giaThueNgay) + '/ngày');
  $('#g4').text(HS.money(Math.round((tp.giaThueNgay * 0.7) / 1000) * 1000) + '/ngày (70%)');
  $('#vd3').text(HS.money(R.tienThue(tp, 3)));
  $('#vd5').text(HS.money(R.tienThue(tp, 5)));
  $('#chiTiet,#related').removeClass('d-none');

  // Ô chọn kích cỡ: nhân bản từ mẫu #tplSize
  tp.kichCo.forEach(function (s) {
    var o = $('#tplSize').children().first().clone();
    o.find('input').val(s).prop('checked', s === size);
    o.find('.chip').text(s);
    $('#sizes').append(o);
  });

  // Ảnh: lấy danh sách ảnh từ thuộc tính hinhAnh của trang phục, ảnh đầu là ảnh lớn, nhiều hơn một ảnh thì hiện ảnh nhỏ
  var list = HS.ui.dsAnh(tp);
  $('.thumbs').empty();
  if (list.length > 1)
    list.forEach(function (u, i) {
      var b = $('#tplThumb').children().first().clone();
      b.toggleClass('on', i === 0);
      b.attr({ 'data-u': u, 'aria-label': 'Xem ảnh ' + (i + 1) });
      b.find('img').attr('src', u);
      $('.thumbs').append(b);
    });
  // bấm ảnh nhỏ thì đổi ảnh lớn
  $('.thumbs').on('click', 'button', function () {
    $('.thumbs button').removeClass('on');
    $(this).addClass('on');
    var im = $('#mainImg'),
      src = $(this).data('u');
    im.addClass('swap');
    setTimeout(function () {
      im.attr('src', src).removeClass('swap');
    }, 220);
  });
  // phóng to ảnh theo vị trí chuột
  $('.gallery .main').on('mousemove', function (e) {
    var r = this.getBoundingClientRect();
    this.style.setProperty('--zx', ((e.clientX - r.left) / r.width) * 100 + '%');
    this.style.setProperty('--zy', ((e.clientY - r.top) / r.height) * 100 + '%');
  });

  // Hiện kết quả kiểm tra còn trống (một trong ba ô thông báo)
  function showResult(n, t) {
    $('#result .notice').addClass('d-none');
    if (!n && !t) return;
    if (!n || !t) {
      $('#rInfo').removeClass('d-none');
      return;
    }
    var c = R.check(tp, n, t);
    if (!c.ok) {
      $('#rBadMsg').text(c.msg);
      $('#rBad').removeClass('d-none');
      return false;
    }
    var b = R.breakdown(tp, n, t, false);
    $('#rOkTieuDe').text('Còn trống từ ' + D.fmt(n) + ' đến ' + D.fmt(t) + ' (' + b.soNgay + ' ngày)');
    $('#rOkDong').text(
      'Tiền thuê ' + HS.money(b.tienThue) + ' · Tiền cọc ' + HS.money(b.tienCoc) + (b.soNgay > 3 ? ' · Đã giảm 30% từ ngày thứ 4' : '')
    );
    $('#rOk').removeClass('d-none');
    return true;
  }
  function setInputs(n, t) {
    $('#dNhan').val(n || '');
    $('#dTra').val(t || '');
    if (n) $('#dTra').attr({ min: n, max: D.add(n, R.MAX_DAYS - 1) });
  }
  $('#dNhan,#dTra').attr({ min: R.minDate(), max: D.add(R.maxDate(), R.MAX_DAYS) });
  $('#dNhan').attr('max', R.maxDate());

  // Lịch chọn ngày (xem ui.Calendar trong ui.js)
  var cal = HS.ui.Calendar($('#cal'), {
    tp: tp,
    nhan: nhan || null,
    tra: tra || null,
    onChange: function (n, t) {
      setInputs(n, t);
      showResult(n, t);
    }
  });
  setInputs(nhan, tra);
  if (nhan && tra) showResult(nhan, tra);
  $('#dNhan').on('change', function () {
    var n = this.value,
      t = $('#dTra').val();
    if (!n) return;
    if (!t || t < n || D.diff(n, t) >= R.MAX_DAYS) t = n;
    setInputs(n, t);
    cal.set(n, t);
    showResult(n, t);
  });
  $('#dTra').on('change', function () {
    var n = $('#dNhan').val(),
      t = this.value;
    if (!n) {
      $('#dNhan').focus();
      return;
    }
    cal.set(n, t);
    showResult(n, t);
  });

  // Kiểm tra size và ngày trước khi thuê / thêm giỏ. Trả về {s, g} nếu hợp lệ, ngược lại null.
  function kiemTra() {
    var s = $('input[name=size]:checked').val(),
      g = cal.get();
    $('#eSize').text('');
    if (!s) {
      $('#eSize').text('Vui lòng chọn kích cỡ');
      $('#sizes')[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
      return null;
    }
    if (!g.nhan || !g.tra) {
      showResult(g.nhan, g.tra);
      HS.ui.toast('Vui lòng chọn ngày nhận và ngày trả trên lịch', 'warn');
      return null;
    }
    if (showResult(g.nhan, g.tra) === false) return null;
    return { s: s, g: g };
  }

  // Thuê ngay: chuyển sang trang đặt thuê
  $('#rent').on('submit', function (e) {
    e.preventDefault();
    var k = kiemTra();
    if (!k) return;
    location.href =
      'dat-thue.html?id=' + tp.maTP + '&size=' + encodeURIComponent(k.s) + '&nhan=' + k.g.nhan + '&tra=' + k.g.tra;
  });

  // Thêm vào giỏ thuê (cùng kiểm tra như nút Thuê ngay)
  $('#btnCart').on('click', function () {
    var k = kiemTra();
    if (!k) return;
    var u = HS.auth.current();
    if (!u || !u.maKH) {
      location.href = 'dang-nhap.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
      return;
    }
    var r = HS.cart.add({ maTP: tp.maTP, kichCo: k.s, ngayNhan: k.g.nhan, ngayTra: k.g.tra });
    HS.ui.toast(r.msg, r.ok ? 'ok' : 'warn');
    HS.ui.cartBadge();
  });

  // Gợi ý các bộ cùng danh mục
  var rel = HS.db
    .all('trangphuc')
    .filter(function (t) {
      return t.danhMuc === tp.danhMuc && t.maTP !== tp.maTP && t.trangThai === 'Đang cho thuê';
    })
    .slice(0, 4);
  if (rel.length) {
    $('#relDm').text(tp.danhMuc);
    rel.forEach(function (t) {
      $('#relGrid').append(HS.ui.card(t, 'tplCard'));
    });
    $('#relBox').removeClass('d-none');
  }
});