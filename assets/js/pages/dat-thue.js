/* Trang đặt thuê: chọn size, ngày, hình thức nhận rồi gửi đơn.
   Toàn bộ giao diện nằm sẵn trong dat-thue.html; file này chỉ điền dữ liệu và xử lý sự kiện. */
HS.ui.boot('tp', function () {
  var u = HS.ui.needCustomer();
  if (!u) return;
  var D = HS.d,
    R = HS.rules,
    P = HS.ui.param;
  var tp = HS.db.find('trangphuc', 'maTP', P('id'));
  if (!tp || tp.trangThai !== 'Đang cho thuê') {
    HS.ui.toast('Trang phục không còn cho thuê', 'warn');
    setTimeout(function () {
      location.href = 'trang-phuc.html';
    }, 1200);
    return;
  }
  // Tài khoản bị hạn chế: chỉ hiện thông báo
  if (u.biHanChe) {
    $('#viewHanChe').removeClass('d-none');
    return;
  }
  $('#viewForm').removeClass('d-none');

  var st = { size: P('size') || '', nhan: P('nhan') || '', tra: P('tra') || '', hinh: 'Nhận tại cửa hàng' };
  if (tp.kichCo.indexOf(st.size) < 0) st.size = '';

  // Thông tin bộ đồ
  $('#tpImg').attr('src', HS.ui.img(tp, 1));
  $('#tpTen')
    .text(tp.tenTP)
    .attr('href', 'chi-tiet.html?id=' + tp.maTP);
  $('#tpPhu').text(tp.danhMuc + ' · ' + HS.money(tp.giaThueNgay) + '/ngày');
  $('#tienCoc').text(HS.money(R.tienCoc(tp)));
  $('#sdt').val(u.soDienThoai || '');

  // Các nút chọn size: nhân bản từ mẫu #tplSize
  var mauSize = $('#tplSize');
  tp.kichCo.forEach(function (s) {
    var $s = mauSize.children().first().clone();
    $s.find('input').val(s).prop('checked', s === st.size);
    $s.find('.chip').text(s);
    $('#sizes').append($s);
  });

  var cal = HS.ui.Calendar($('#cal'), {
    tp: tp,
    nhan: st.nhan || null,
    tra: st.tra || null,
    onChange: function (n, t) {
      st.nhan = n || '';
      st.tra = t || '';
      syncInputs();
      sum();
    }
  });
  $('#dNhan').attr({ min: R.minDate(), max: R.maxDate() });
  $('#dTra').attr({ min: R.minDate() });
  function syncInputs() {
    $('#dNhan').val(st.nhan);
    $('#dTra').val(st.tra);
    if (st.nhan) $('#dTra').attr({ min: st.nhan, max: D.add(st.nhan, R.MAX_DAYS - 1) });
  }
  syncInputs();
  $('#dNhan').on('change', function () {
    var n = this.value;
    if (!n) return;
    var t = $('#dTra').val();
    if (!t || t < n || D.diff(n, t) >= R.MAX_DAYS) t = n;
    st.nhan = n;
    st.tra = t;
    cal.set(n, t);
    syncInputs();
    sum();
  });
  $('#dTra').on('change', function () {
    if (!st.nhan) {
      $('#dNhan').focus();
      return;
    }
    st.tra = this.value;
    cal.set(st.nhan, st.tra);
    sum();
  });
  $('input[name=size]').on('change', function () {
    st.size = this.value;
    $('#eSize').text('');
    sum();
  });
  $('input[name=hinh]').on('change', function () {
    st.hinh = this.value;
    $('#giao').toggleClass('d-none', st.hinh !== 'Giao tận nơi');
    sum();
  });

  // Cập nhật khung "Tóm tắt đơn"
  function sum() {
    var giao = st.hinh === 'Giao tận nơi',
      c = st.nhan && st.tra ? R.check(tp, st.nhan, st.tra) : null;
    $('#eDate').text(c && !c.ok ? c.msg : '');
    $('#sSize').text(st.size);
    $('#sSizeNo').toggleClass('d-none', !!st.size);
    var coNgay = !!(c && c.ok);
    $('#sumOk').toggleClass('d-none', !coNgay);
    $('#sumNo').toggleClass('d-none', coNgay);
    if (!coNgay) return;
    var b = R.breakdown(tp, st.nhan, st.tra, giao);
    $('#sNhan').text(D.fmt(st.nhan));
    $('#sTra').text(D.fmt(st.tra));
    $('#sSoNgay').text(b.soNgay + ' ngày');
    $('#sGiamBox').toggleClass('d-none', !b.ngayGiam);
    $('#sGiam').text(b.ngayDu + ' ngày đủ giá + ' + b.ngayGiam + ' ngày giá 70%');
    $('#sTienThue').text(HS.money(b.tienThue));
    $('#sPhiGiao').text(giao ? HS.money(b.phiGiao) : 'Miễn phí');
    $('#sPhaiTra').text(HS.money(b.phaiTra));
    $('#sCoc').text(HS.money(b.tienCoc));
  }
  sum();

  // Gửi đơn
  $('#submit').on('click', function () {
    $('#eTop').text('');
    $('#giao .form-control').removeClass('is-invalid');
    var r = HS.rules.createOrder({
      maTP: tp.maTP,
      kichCo: st.size,
      ngayNhan: st.nhan,
      ngayTra: st.tra,
      hinhThucNhan: st.hinh,
      diaChiGiao: $('#dc').val(),
      soDienThoaiNhan: $('#sdt').val()
    });
    if (!r.ok) {
      if (r.field === 'size') {
        $('#eSize').text(r.msg);
        $('#eSize')[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
      } else if (r.field === 'dc')
        $('#dc').addClass('is-invalid').siblings('.invalid-feedback').text(r.msg).end().focus();
      else if (r.field === 'sdt')
        $('#sdt').addClass('is-invalid').siblings('.invalid-feedback').text(r.msg).end().focus();
      else if (r.field === 'date') {
        $('#eDate').text(r.msg);
        cal.set(null, null);
        st.nhan = st.tra = '';
        syncInputs();
        sum();
        $('#cal')[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
      } else $('#eTop').text(r.msg);
      return;
    }
    // Thành công: ẩn biểu mẫu, hiện thông báo đã gửi
    var o = r.don;
    $('#viewForm').addClass('d-none');
    $('#xongTieuDe').text('Đơn ' + o.maDon + ' đã được gửi');
    $('#xongXem').attr('href', 'don-chi-tiet.html?id=' + o.maDon);
    $('#viewXong').removeClass('d-none');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});
