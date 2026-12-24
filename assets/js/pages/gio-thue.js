/* Giỏ thuê: gom nhiều bộ trang phục, đặt một lượt. Mỗi bộ vẫn tạo một đơn thuê riêng (có tiền cọc riêng).
   Giao diện nằm sẵn trong gio-thue.html, JS chỉ điền số liệu và xử lý nút bấm. */
HS.ui.boot('cart', function () {
  var u = HS.ui.needCustomer();
  if (!u) return;
  var D = HS.d,
    R = HS.rules;
  var st = { hinh: 'Nhận tại cửa hàng', dc: '', sdt: u.soDienThoai || '' };
  var notes = {}; // lỗi khi đặt, theo từng mục trong giỏ

  // Khách bị hạn chế thuê: chỉ hiện thông báo
  if (u.biHanChe) {
    $('#blkHanChe').removeClass('d-none');
    return;
  }

  $('#ghiChuPhi').text(', có tiền cọc riêng. Phí giao tận nơi ' + HS.money(R.PHI_GIAO) + ' tính cho mỗi đơn.');
  $('#phiMoiDon').text('Phí giao ' + HS.money(R.PHI_GIAO) + ' mỗi đơn');
  $('#dc').val(st.dc);
  $('#sdt').val(st.sdt);

  function keyOf(it) {
    return it.maTP + '|' + it.ngayNhan + '|' + it.ngayTra;
  }

  /* Gắn thông tin trang phục và kiểm tra lại còn đặt được không (ngày có thể đã trôi qua hoặc bộ đã hết) */
  function rows() {
    return HS.cart.all().map(function (it, i) {
      var tp = HS.db.find('trangphuc', 'maTP', it.maTP);
      var c =
        tp && tp.trangThai === 'Đang cho thuê'
          ? R.check(tp, it.ngayNhan, it.ngayTra)
          : { ok: false, msg: 'Trang phục không còn cho thuê' };
      return { i: i, it: it, tp: tp, c: c, key: keyOf(it) };
    });
  }

  // Tạo thẻ cho một bộ trong giỏ: nhân bản thẻ mẫu #tplItem rồi điền dữ liệu
  function taoThe(r) {
    var $i = $('#tplItem').children().first().clone();
    var ten = r.tp ? r.tp.tenTP : r.it.maTP;
    var b = r.c.ok ? R.breakdown(r.tp, r.it.ngayNhan, r.it.ngayTra, false) : null;
    var err = r.c.ok ? notes[r.key] : r.c.msg;
    $i.find('.anh').attr('src', r.tp ? HS.ui.img(r.tp, 1) : HS.root + 'assets/img/products/placeholder.svg');
    $i.find('.ten').text(ten).attr('href', 'chi-tiet.html?id=' + r.it.maTP);
    $i.find('.thongtin').text(
      'Size ' +
        r.it.kichCo +
        ' · ' +
        D.fmt(r.it.ngayNhan) +
        ' → ' +
        D.fmt(r.it.ngayTra) +
        ' (' +
        R.soNgay(r.it.ngayNhan, r.it.ngayTra) +
        ' ngày)'
    );
    // chưa kiểm tra được thì không có dòng tiền; không có lỗi thì bỏ dòng lỗi
    if (b) {
      $i.find('.thue').text(HS.money(b.tienThue));
      $i.find('.coc').text(HS.money(b.tienCoc));
    } else $i.find('.tien').remove();
    if (err) $i.find('.loi-chu').text(err + (r.c.ok ? '' : '. Hãy xóa bộ này khỏi giỏ.'));
    else $i.find('.loi').remove();
    $i.find('.xoa').attr('data-rm', r.i);
    return $i;
  }

  function render() {
    var list = rows(),
      ok = list.filter(function (r) {
        return r.c.ok;
      }),
      giao = st.hinh === 'Giao tận nơi';
    // giỏ trống: chỉ hiện khối báo trống
    $('#blkTrong').toggleClass('d-none', list.length > 0);
    $('#blkGio').toggleClass('d-none', !list.length);
    if (!list.length) return;

    var thue = 0,
      coc = 0;
    ok.forEach(function (r) {
      var b = R.breakdown(r.tp, r.it.ngayNhan, r.it.ngayTra, false);
      thue += b.tienThue;
      coc += b.tienCoc;
    });
    var phi = giao ? ok.length * R.PHI_GIAO : 0;

    $('#soBo').text(list.length);
    // Hiển thị lại danh sách: xóa hết thẻ cũ trong khung #dsGio rồi thêm thẻ mới cho từng bộ
    $('#dsGio').empty();
    list.forEach(function (r) {
      $('#dsGio').append(taoThe(r));
    });

    $('#h1').prop('checked', !giao);
    $('#h2').prop('checked', giao);
    $('#giao').toggleClass('d-none', !giao).find('.form-control').removeClass('is-invalid');
    $('#giao .invalid-feedback').text('');
    $('#sDon').text(ok.length);
    $('#sThue').text(HS.money(thue));
    $('#sPhi').text(giao ? HS.money(phi) : 'Miễn phí');
    $('#sTong').text(HS.money(thue + phi));
    $('#sCoc').text(HS.money(coc));
    $('#eTop').text('');
    $('#btnOrder')
      .prop('disabled', !ok.length)
      .text('Đặt thuê ' + (ok.length ? ok.length + ' bộ' : ''));
  }

  // Xóa một bộ khỏi giỏ
  $('#blkGio').on('click', '.xoa', function () {
    HS.cart.remove(+$(this).data('rm'));
    notes = {};
    HS.ui.cartBadge();
    render();
  });
  // Đổi cách nhận đồ
  $('input[name=hinh]').on('change', function () {
    st.hinh = this.value;
    render();
  });
  $('#dc').on('input', function () {
    st.dc = this.value;
  });
  $('#sdt').on('input', function () {
    st.sdt = this.value;
  });

  // Đặt thuê: tạo một đơn cho mỗi bộ đặt được
  $('#btnOrder').on('click', function () {
    $('#eTop').text('');
    $('#giao .form-control').removeClass('is-invalid');
    var ok = rows().filter(function (r) {
        return r.c.ok;
      }),
      giao = st.hinh === 'Giao tận nơi';
    if (!ok.length) {
      $('#eTop').text('Không có bộ nào đặt được trong giỏ');
      return;
    }
    if (giao && !st.dc.trim()) {
      $('#dc').addClass('is-invalid').siblings('.invalid-feedback').text('Vui lòng nhập địa chỉ giao hàng');
      $('#dc').focus();
      return;
    }
    if (giao && !/^(0|\+84)\d{9}$/.test(st.sdt.trim())) {
      $('#sdt').addClass('is-invalid').siblings('.invalid-feedback').text('Số điện thoại người nhận không hợp lệ');
      $('#sdt').focus();
      return;
    }
    notes = {};
    var made = [],
      done = {};
    ok.forEach(function (r) {
      var res = R.createOrder({
        maTP: r.it.maTP,
        kichCo: r.it.kichCo,
        ngayNhan: r.it.ngayNhan,
        ngayTra: r.it.ngayTra,
        hinhThucNhan: st.hinh,
        diaChiGiao: st.dc,
        soDienThoaiNhan: st.sdt
      });
      if (res.ok) {
        made.push(res.don.maDon);
        done[r.key] = true;
      } else notes[r.key] = res.msg;
    });
    // bỏ khỏi giỏ những bộ đã đặt thành công
    HS.cart.save(
      HS.cart.all().filter(function (it) {
        return !done[keyOf(it)];
      })
    );
    HS.ui.cartBadge();
    if (made.length && !HS.cart.count()) {
      HS.ui.toast('Đã gửi ' + made.length + ' đơn thuê: ' + made.join(', '));
      setTimeout(function () {
        location.href = 'don-cua-toi.html';
      }, 1000);
      return;
    }
    HS.ui.toast(
      made.length
        ? 'Đã gửi ' + made.length + ' đơn. Còn bộ chưa đặt được, xem trong giỏ.'
        : 'Chưa đặt được. Xem lý do bên dưới từng bộ.',
      'warn'
    );
    render();
  });

  render();
});