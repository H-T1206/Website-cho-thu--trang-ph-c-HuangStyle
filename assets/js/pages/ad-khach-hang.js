/* Quản lý khách hàng (UC28–UC31). Nhân viên và chủ cửa hàng; hạn chế thuê chỉ chủ cửa hàng. */
HS.adm.boot({
  active: 'khach-hang',
  roles: null,
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u, $p) {
    var A = HS.adm,
      D = HS.d,
      R = HS.rules,
      db = HS.db,
      owner = u.vaiTro === A.OWNER,
      st = { q: '', hc: '' },
      khach = null; // khách đang thao tác trong hộp thoại
    var mauHang = $('#tplHang'),
      mauLichSu = $('#tplLichSu');

    // Vẽ lại bảng khách hàng theo bộ lọc: mỗi khách là một bản sao của mẫu #tplHang
    function list() {
      var q = A.norm(st.q.trim());
      var l = db.all('khachhang').filter(function (k) {
        return (
          (!q || A.norm(k.hoTen).indexOf(q) >= 0 || k.soDienThoai.indexOf(st.q.trim()) >= 0) && (!st.hc || k.biHanChe)
        );
      });
      $('#rows').empty();
      l.forEach(function (k) {
        var tk = db.find('taikhoan', 'maTK', k.maTK);
        var $tr = mauHang.children().first().clone();
        $tr.find('.ma').text(k.maKH);
        $tr.find('.ten').text(k.hoTen);
        $tr.find('.sdt').text(k.soDienThoai);
        $tr.find('.tk').text(tk ? tk.tenDangNhap : '');
        $tr.find('.so-don').text(db.where('donthue', 'maKH', k.maKH).length);
        $tr.find('.ghi-chu').text(k.ghiChu == null ? '' : k.ghiChu);
        if (k.biHanChe) {
          A.setPill($tr.find('.pill'), 'Bị hạn chế thuê', 'p-bad');
          $tr.find('.ly').text(k.lyDoHanChe);
        } else {
          A.setPill($tr.find('.pill'), 'Bình thường', 'p-ok');
          $tr.find('.ly').remove();
        }
        $tr.find('.btn-ls').attr('data-h', k.maKH);
        $tr.find('.btn-gc').attr('data-g', k.maKH);
        $tr.find('.btn-bo').attr('data-b', k.maKH);
        $tr.find('.btn-han').attr('data-r', k.maKH);
        // chỉ chủ cửa hàng được hạn chế / bỏ hạn chế
        if (!owner) $tr.find('.btn-bo, .btn-han').remove();
        else if (k.biHanChe) $tr.find('.btn-han').remove();
        else $tr.find('.btn-bo').remove();
        $('#rows').append($tr);
      });
      $('#none .empty').toggleClass('d-none', l.length > 0);
    }

    // Gõ vào ô tìm kiếm thì lọc lại bảng ngay
    $('#q').on('input', function () {
      st.q = this.value;
      list();
    });
    // Lọc khách theo tình trạng hạn chế thuê
    $('#hc').on('change', function () {
      st.hc = this.value;
      list();
    });

    // UC29: lịch sử thuê
    $p.on('click', '[data-h]', function () {
      var k = db.find('khachhang', 'maKH', $(this).data('h')),
        l = R.myOrders(k.maKH);
      $('#mLichSu .modal-title').text('Lịch sử thuê · ' + k.hoTen);
      $('#lsRows').empty();
      l.forEach(function (o) {
        var $tr = mauLichSu.children().first().clone();
        $tr.find('.ma').text(o.maDon);
        $tr.find('.tp').text(o.tp.tenTP);
        $tr.find('.ngay').text(D.fmt(o.ngayNhan) + ' → ' + D.fmt(o.ngayTra));
        HS.ui.setStatus($tr.find('.status'), o.trangThai);
        $tr.find('.tien').text(HS.money(o.tienThue + R.phiGiao(o)));
        $('#lsRows').append($tr);
      });
      $('#mLichSu .tblw').toggleClass('d-none', !l.length);
      $('#mLichSu .empty').toggleClass('d-none', l.length > 0);
      A.open('#mLichSu');
    });

    // UC30: ghi chú
    A.bindForm('#mGhiChu', {
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        db.update('khachhang', 'maKH', khach.maKH, { ghiChu: v.gc });
        HS.ui.toast('Đã lưu ghi chú');
        list();
      }
    });
    $p.on('click', '[data-g]', function () {
      khach = db.find('khachhang', 'maKH', $(this).data('g'));
      A.openForm('#mGhiChu', 'Ghi chú · ' + khach.hoTen, { gc: khach.ghiChu });
    });

    // UC31: hạn chế thuê cần có lý do
    A.bindForm('#mHanChe', {
      required: [['ly', 'Lý do hạn chế', 'Vui lòng nhập lý do hạn chế']],
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        db.update('khachhang', 'maKH', khach.maKH, { biHanChe: true, lyDoHanChe: v.ly });
        HS.ui.toast('Đã hạn chế thuê khách ' + khach.hoTen);
        list();
      }
    });
    $p.on('click', '[data-r]', function () {
      khach = db.find('khachhang', 'maKH', $(this).data('r'));
      A.openForm('#mHanChe', 'Hạn chế thuê · ' + khach.hoTen);
    });

    // Bỏ hạn chế
    $('#mBoHanChe .cf-ok').on('click', function () {
      db.update('khachhang', 'maKH', khach.maKH, { biHanChe: false, lyDoHanChe: '' });
      HS.ui.toast('Đã bỏ hạn chế');
      list();
      A.close('#mBoHanChe');
    });
    $p.on('click', '[data-b]', function () {
      khach = db.find('khachhang', 'maKH', $(this).data('b'));
      $('#mBoHanChe .ten').text(khach.hoTen);
      A.open('#mBoHanChe');
    });

    list();
  }
});
