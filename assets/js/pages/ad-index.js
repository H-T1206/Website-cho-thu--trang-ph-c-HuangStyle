/* Tổng quan quản trị: việc cần xử lý, lịch giao trả sắp tới, số liệu nhanh cho chủ cửa hàng. */
HS.adm.boot({
  active: 'index',
  roles: null,
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u) {
    var A = HS.adm,
      D = HS.d,
      R = HS.rules,
      db = HS.db,
      t = D.iso(D.today());
    var orders = db.all('donthue').map(R.full),
      kh = {};
    db.all('khachhang').forEach(function (k) {
      kh[k.maKH] = k.hoTen;
    });
    // Lọc các đơn thỏa điều kiện f
    function by(f) {
      return orders.filter(f);
    }
    var cho = by(function (o) {
        return o.trangThai === 'Chờ xác nhận';
      }),
      coc = by(function (o) {
        return o.trangThai === 'Đã xác nhận' && o.coc && o.coc.daBaoChuyenCoc;
      }),
      giao = by(function (o) {
        return o.trangThai === 'Đã đặt cọc' && o.ngayNhan <= t;
      }),
      tra = by(function (o) {
        return o.trangThai === 'Đang thuê' && o.ngayTra <= t;
      }),
      qua = by(function (o) {
        return o.trangThai === 'Quá hạn';
      }),
      tat = by(function (o) {
        return o.trangThai === 'Đã trả';
      });

    // Lời chào
    $('#ten').text(u.hoTen);
    $('#homNay').text('Hôm nay là ' + D.dow(t).toLowerCase() + ', ' + D.fmt(t) + '.');

    // 5 thẻ số liệu việc cần làm: điền số và liên kết sang trang đơn thuê theo trạng thái
    function stat(id, trangThai, n) {
      $(id)
        .attr('href', 'don-thue.html?tt=' + encodeURIComponent(trangThai))
        .find('.v')
        .text(n);
    }
    stat('#stCho', 'Chờ xác nhận', cho.length);
    stat('#stCoc', 'Đã xác nhận', coc.length);
    stat('#stGiao', 'Đã đặt cọc', giao.length);
    stat('#stTra', 'Đang thuê', tra.length);
    stat('#stQua', 'Quá hạn', qua.length);

    // Số liệu riêng cho chủ cửa hàng
    if (u.vaiTro === A.OWNER) {
      var m0 = t.slice(0, 8) + '01',
        dt = 0;
      orders.forEach(function (o) {
        if (o.trangThai === 'Hoàn tất' && o.tra && o.tra.ngayTraThucTe >= m0)
          dt += o.tienThue + R.phiGiao(o) + o.tra.phiTraMuon + o.tra.tienPhatHuHong;
      });
      $('#vDoanhThu').text(HS.money(dt));
      $('#vTrangPhuc').text(
        db.all('trangphuc').filter(function (x) {
          return x.trangThai === 'Đang cho thuê';
        }).length
      );
      $('#vKhach').text(db.all('khachhang').length);
    } else {
      $('#soLieu').remove();
    }

    // Việc cần xử lý (tối đa 8 dòng)
    var todo = [].concat(
      cho.map(function (o) {
        return [o, 'Xác nhận đơn'];
      }),
      coc.map(function (o) {
        return [o, 'Kiểm tra và xác nhận cọc'];
      }),
      giao.map(function (o) {
        return [o, 'Giao trang phục'];
      }),
      qua.map(function (o) {
        return [o, 'Quá hạn ' + R.lateInfo(o).days + ' ngày, nhận trả'];
      }),
      tra.map(function (o) {
        return [o, 'Nhận trả hôm nay'];
      }),
      tat.map(function (o) {
        return [o, 'Tất toán cọc'];
      })
    );
    var mauViec = $('#tplViec');
    todo.slice(0, 8).forEach(function (x) {
      var o = x[0],
        $r = mauViec.children().first().clone();
      $r.find('.ma').text(o.maDon);
      $r.find('.kh').text(kh[o.maKH]);
      $r.find('.tp').text(o.tp.tenTP);
      A.setPill($r.find('.pill'), x[1], x[1].indexOf('Quá') === 0 ? 'p-bad' : 'p-warn');
      $r.find('.xuly').attr('href', 'don-thue.html?id=' + o.maDon);
      $('#dsViec').append($r);
    });
    $('#coViec').toggle(todo.length > 0);
    $('#khongViec').toggle(todo.length === 0);
    $('#conViec')
      .toggle(todo.length > 8)
      .text('Còn ' + (todo.length - 8) + ' việc khác trong mục Đơn thuê.');

    // Giao và nhận trả trong 7 ngày tới
    var soon = [];
    orders.forEach(function (o) {
      if (o.trangThai === 'Đã đặt cọc' && o.ngayNhan >= t && o.ngayNhan <= D.add(t, 7))
        soon.push([o.ngayNhan, 'Giao', o]);
      if (o.trangThai === 'Đang thuê' && o.ngayTra >= t && o.ngayTra <= D.add(t, 7))
        soon.push([o.ngayTra, 'Nhận trả', o]);
    });
    soon.sort(function (a, b) {
      return a[0] < b[0] ? -1 : 1;
    });
    var mauSoon = $('#tplSoon');
    soon.forEach(function (x) {
      var $r = mauSoon.children().first().clone();
      $r.find('.ma').text(x[2].maDon);
      $r.find('.tp').text(x[2].tp.tenTP);
      $r.find('.kh').text(kh[x[2].maKH]);
      A.setPill($r.find('.pill'), x[1], x[1] === 'Giao' ? 'p-info' : 'p-ok');
      $r.find('.ngay').text(D.fmt(x[0]));
      $('#dsSoon').append($r);
    });
    $('#dsSoon').toggle(soon.length > 0);
    $('#khongSoon').toggle(soon.length === 0);
  }
});
