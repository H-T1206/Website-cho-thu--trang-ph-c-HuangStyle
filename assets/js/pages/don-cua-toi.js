/* Trang "Đơn của tôi": danh sách đơn thuê, lọc theo trạng thái.
   Mẫu nút lọc (#tplTab) và mẫu thẻ đơn (#tplOrder) nằm sẵn trong don-cua-toi.html. */
HS.ui.boot('don', function () {
  var u = HS.ui.needCustomer();
  if (!u) return;
  var D = HS.d,
    R = HS.rules,
    cur = HS.ui.param('tt') || '';
  var mauTab = $('#tplTab'),
    mauDon = $('#tplOrder');

  // Tài khoản bị hạn chế: hiện dòng cảnh báo
  $('#hanChe').toggleClass('d-none', !u.biHanChe);

  var orders = R.myOrders(u.maKH);

  // Các nút lọc: "Tất cả" + từng trạng thái, kèm số đơn
  [''].concat(R.TT).forEach(function (t) {
    var n = t
      ? orders.filter(function (o) {
          return o.trangThai === t;
        }).length
      : orders.length;
    var $b = mauTab.children().first().clone();
    $b.attr({ 'data-t': t, 'aria-selected': String(t === cur) }).toggleClass('on', t === cur);
    $b.find('.lb').text(t || 'Tất cả');
    $b.find('.n').text(n);
    $('#tabs').append($b);
  });

  // Vẽ danh sách đơn theo trạng thái đang lọc
  function render() {
    $('#list .ocard').remove();
    var l = cur
      ? orders.filter(function (o) {
          return o.trangThai === cur;
        })
      : orders;
    $('#empty').toggleClass('d-none', l.length > 0);
    if (!l.length) {
      $('#emptyT').text(orders.length ? 'Chưa có đơn thuê ở trạng thái này' : 'Bạn chưa có đơn thuê nào');
      return;
    }
    l.forEach(function (o) {
      var b = R.breakdown(o.tp, o.ngayNhan, o.ngayTra, !!o.giao),
        $c = mauDon.children().first().clone();
      $c.find('img').attr('src', HS.ui.img(o.tp, 1));
      $c.find('.ma').text(o.maDon + ' · đặt ngày ' + D.fmt(o.ngayDat));
      $c.find('.ten').text(o.tp.tenTP);
      $c.find('.chiTiet').text(
        'Size ' +
          o.kichCo +
          ' · ' +
          D.fmt(o.ngayNhan) +
          ' → ' +
          D.fmt(o.ngayTra) +
          ' (' +
          b.soNgay +
          ' ngày) · ' +
          o.hinhThucNhan
      );
      // Dòng gợi ý theo trạng thái: bỏ d-none ở đúng dòng cần hiện
      if (o.trangThai === 'Chờ xác nhận') $c.find('.h-cho').removeClass('d-none');
      if (o.trangThai === 'Đã xác nhận') {
        if (o.coc.daBaoChuyenCoc) $c.find('.h-baochuyen').removeClass('d-none');
        else {
          $c.find('.h-coc').removeClass('d-none').find('.han').text(D.fmtDT(o.coc.hanDatCoc));
          $c.find('.cta').removeClass('d-none').attr('href', 'dat-coc.html?don=' + o.maDon);
        }
      }
      if (o.trangThai === 'Quá hạn') $c.find('.h-quahan').removeClass('d-none').find('.soNgay').text(R.lateInfo(o).days);
      if (o.trangThai === 'Đã hủy' && o.huy)
        $c.find('.h-huy').removeClass('d-none').text('Hủy bởi ' + o.huy.benHuy.toLowerCase() + ' · ' + o.huy.lyDoHuy);
      HS.ui.setStatus($c.find('.status'), o.trangThai);
      $c.find('.price').text(HS.money(o.tienThue + (o.giao ? o.giao.phiGiao : 0)));
      $c.find('.xem').attr('href', 'don-chi-tiet.html?id=' + o.maDon);
      $('#list').append($c);
    });
  }

  $('#tabs').on('click', 'button', function () {
    cur = $(this).attr('data-t');
    $('#tabs button').removeClass('on').attr('aria-selected', 'false');
    $(this).addClass('on').attr('aria-selected', 'true');
    render();
  });
  render();
});
