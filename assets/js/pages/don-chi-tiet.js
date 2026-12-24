/* Trang chi tiết đơn thuê: thông tin đơn, chi phí, tiến trình và hủy đơn.
   Giao diện nằm sẵn trong don-chi-tiet.html; file này chỉ điền dữ liệu, bật/tắt khối và xử lý sự kiện. */
HS.ui.boot('don', function () {
  var u = HS.ui.needCustomer();
  if (!u) return;
  var D = HS.d,
    R = HS.rules,
    id = HS.ui.param('id');
  var raw = HS.db.find('donthue', 'maDon', id);
  if (!raw || raw.maKH !== u.maKH) {
    $('#title').text('Không tìm thấy đơn thuê');
    $('#viewKhongThay').removeClass('d-none');
    return;
  }
  var o = R.full(raw),
    tp = o.tp,
    b = R.breakdown(tp, o.ngayNhan, o.ngayTra, !!o.giao),
    tt = o.trangThai;
  $('#bc').text(o.maDon);
  $('#title').text('Đơn ' + o.maDon);
  HS.ui.setStatus($('#sttBadge').removeClass('d-none'), tt);
  document.title = 'Đơn ' + o.maDon + ' – HuangStyle';
  $('#viewDon').removeClass('d-none');

  // ----- Thông báo theo trạng thái: bỏ d-none ở đúng một khối -----
  if (tt === 'Chờ xác nhận') $('#msgCho').removeClass('d-none');
  if (tt === 'Đã xác nhận') {
    if (o.coc.daBaoChuyenCoc) $('#msgBao').removeClass('d-none');
    else {
      $('#mHan').text(D.fmtDT(o.coc.hanDatCoc));
      $('#msgCoc').removeClass('d-none');
    }
  }
  if (tt === 'Đã đặt cọc') {
    $('#mCach').text(o.giao ? 'chờ cửa hàng giao đồ' : 'đến cửa hàng nhận đồ');
    $('#mNgayNhan').text(D.fmt(o.ngayNhan));
    $('#msgDaCoc').removeClass('d-none');
  }
  if (tt === 'Quá hạn') {
    var L = R.lateInfo(o);
    $('#mSoNgay').text(L.days);
    $('#mPhi').text(HS.money(L.fee));
    $('#msgQuaHan').removeClass('d-none');
  }
  if (tt === 'Đã hủy' && o.huy) {
    $('#hTieuDe').text(o.huy.benHuy === 'Hệ thống' ? 'Đơn đã bị hủy do quá hạn đặt cọc' : 'Đơn đã được hủy');
    $('#hBen').text(o.huy.benHuy.toLowerCase());
    $('#hNgay').text(D.fmt(o.huy.ngayHuy));
    $('#hLyDo').text(o.huy.lyDoHuy);
    var coHoan = !!(o.coc && o.coc.tienHoanCoc);
    $('#hHoan').toggleClass('d-none', !coHoan);
    if (coHoan) $('#hTien').text(HS.money(o.coc.tienHoanCoc));
    $('#msgHuy').removeClass('d-none');
  }

  // ----- Thông tin đơn -----
  $('#tpImg').attr('src', HS.ui.img(tp, 1));
  $('#tpTen').text(tp.tenTP);
  $('#tpPhu').text('Size ' + o.kichCo + ' · ' + D.fmt(o.ngayNhan) + ' → ' + D.fmt(o.ngayTra));
  $('#iTp')
    .text(tp.tenTP)
    .attr('href', 'chi-tiet.html?id=' + tp.maTP);
  $('#iDm').text(tp.danhMuc);
  $('#iSize').text(o.kichCo);
  $('#iNhan').text(D.dow(o.ngayNhan) + ', ' + D.fmt(o.ngayNhan));
  $('#iTra').text(D.dow(o.ngayTra) + ', ' + D.fmt(o.ngayTra) + ' (' + b.soNgay + ' ngày)');
  $('#iHinh').text(o.hinhThucNhan);
  $('.r-giao').toggleClass('d-none', !o.giao);
  if (o.giao) {
    $('#iDiaChi').text(o.giao.diaChiGiao);
    $('#iSdt').text(o.giao.soDienThoaiNhan);
  }
  $('#iNgayDat').text(D.fmt(o.ngayDat));
  var coHan = !!(o.coc && o.coc.hanDatCoc && tt === 'Đã xác nhận');
  $('.r-han').toggleClass('d-none', !coHan);
  if (coHan) $('#iHan').text(D.fmtDT(o.coc.hanDatCoc));
  $('.r-tra').toggleClass('d-none', !o.tra);
  if (o.tra) {
    $('#iTraTT').text(D.fmt(o.tra.ngayTraThucTe));
    $('#iHuHong').text(o.tra.mucHuHong + (o.tra.moTaHuHong ? ' – ' + o.tra.moTaHuHong : ''));
  }

  // ----- Dòng thời gian (nhân bản từ mẫu #tplStep) -----
  var seq = ['Chờ xác nhận', 'Đã xác nhận', 'Đã đặt cọc', 'Đang thuê', 'Đã trả', 'Hoàn tất'],
    idx = seq.indexOf(tt === 'Quá hạn' ? 'Đang thuê' : tt),
    mauBuoc = $('#tplStep');
  if (tt !== 'Đã hủy') {
    seq.forEach(function (s, i) {
      var $li = mauBuoc.children().first().clone();
      if (i < idx) $li.addClass('done'); // bước đã qua
      if (i === idx) $li.addClass('now'); // bước hiện tại
      $li.text(i === idx && tt === 'Quá hạn' ? 'Đang thuê – quá hạn trả' : s);
      $('#tl').append($li);
    });
    $('#cardTl').removeClass('d-none');
  }

  // ----- Chi phí -----
  $('#kNgay').text(b.soNgay);
  $('#kThue').text(HS.money(o.tienThue));
  $('#kGiao').text(o.giao ? HS.money(o.giao.phiGiao) : 'Miễn phí');
  $('#kTong').text(HS.money(o.tienThue + (o.giao ? o.giao.phiGiao : 0)));
  $('#kCocTT').text(R.daCoc(o) ? 'Đã đặt cọc' : 'Chưa đặt cọc');
  $('#kCoc').text(HS.money(o.coc ? o.coc.tienCoc : 0));
  var coPhat = !!(o.tra && o.tra.tienPhatHuHong);
  $('#kPhatBox').toggleClass('d-none', !coPhat);
  if (coPhat) $('#kPhat').text(HS.money(o.tra.tienPhatHuHong));
  var coHoanCoc = tt === 'Hoàn tất' && !!o.coc;
  $('#kHoanBox').toggleClass('d-none', !coHoanCoc);
  if (coHoanCoc) $('#kHoan').text(HS.money(o.coc.tienHoanCoc));

  // ----- Các nút hành động -----
  var datCoc = tt === 'Đã xác nhận' && !o.coc.daBaoChuyenCoc,
    huyDuoc = R.CANCELABLE.indexOf(tt) >= 0,
    thueLai = tt === 'Đã hủy' || tt === 'Hoàn tất';
  $('#btnDatCoc')
    .toggleClass('d-none', !datCoc)
    .attr('href', 'dat-coc.html?don=' + o.maDon);
  $('#btnCancel').toggleClass('d-none', !huyDuoc);
  $('#btnThueLai')
    .toggleClass('d-none', !thueLai)
    .attr('href', 'chi-tiet.html?id=' + tp.maTP);
  $('#act').toggleClass('d-none', !(datCoc || huyDuoc || thueLai));

  // ----- Hủy đơn -----
  var modal = null;
  $('#btnCancel').on('click', function () {
    var rf = R.refund(o);
    $('#cMa').text(o.maDon);
    $('#cTen').text(tp.tenTP);
    $('#cDaCoc').toggleClass('d-none', !rf.paid);
    $('#cChuaCoc').toggleClass('d-none', rf.paid);
    if (rf.paid) {
      $('#cDaCoc')
        .toggleClass('warn', !!rf.rate)
        .toggleClass('bad', !rf.rate);
      $('#cNgay').text(Math.max(0, rf.before));
      $('#cTyLe').text(Math.round(rf.rate * 100) + '%');
      $('#cTien').text(HS.money(rf.amount));
      $('#cCoc').text(HS.money(rf.coc));
    }
    modal = modal || new bootstrap.Modal('#mCancel');
    modal.show();
  });
  $('#doCancel').on('click', function () {
    var r = R.cancelByCustomer(o.maDon, $('#lyDo').val().trim());
    if (!r.ok) {
      HS.ui.toast(r.msg, 'bad');
      return;
    }
    modal.hide();
    HS.ui.toast('Đã hủy đơn' + (r.refund.amount ? ', hoàn cọc ' + HS.money(r.refund.amount) : ''));
    setTimeout(function () {
      location.reload();
    }, 900);
  });
});
