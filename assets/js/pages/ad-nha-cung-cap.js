/* Quản lý nhà cung cấp (UC18–UC22). Chỉ chủ cửa hàng. */
HS.adm.boot({
  active: 'nha-cung-cap',
  roles: [HS.adm.OWNER],
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u, $p) {
    var A = HS.adm,
      D = HS.d,
      db = HS.db,
      st = { q: '', tt: '' },
      ncc = null; // nhà cung cấp đang sửa (null = đang thêm mới)
    var mauNCC = $('#tplNCC'),
      mauNhap = $('#tplLsNhap');

    // Vẽ lại bảng nhà cung cấp theo bộ lọc
    function list() {
      var q = A.norm(st.q.trim());
      var l = db.all('nhacungcap').filter(function (n) {
        return (
          (!q || A.norm(n.tenNCC).indexOf(q) >= 0 || n.soDienThoai.indexOf(st.q.trim()) >= 0) &&
          (!st.tt || n.trangThai === st.tt)
        );
      });
      $('#rows').empty();
      l.forEach(function (n) {
        var on = n.trangThai === 'Đang hợp tác';
        var $tr = mauNCC.children().first().clone();
        $tr.find('.ma').text(n.maNCC);
        $tr.find('.ten').text(n.tenNCC);
        $tr.find('.sdt').text(n.soDienThoai);
        $tr.find('.dc').text(n.diaChi);
        A.setPill($tr.find('.pill'), n.trangThai, on ? 'p-ok' : 'p-mut');
        $tr.find('.btn-ls').attr('data-h', n.maNCC);
        $tr.find('.btn-sua').attr('data-e', n.maNCC);
        $tr.find('.btn-ngung').attr('data-s', n.maNCC);
        if (!on) $tr.find('.btn-ngung').remove(); // đã ngừng hợp tác thì không còn nút ngừng
        $('#rows').append($tr);
      });
      $('#none .empty').toggleClass('d-none', l.length > 0);
    }

    // Gõ vào ô tìm kiếm thì lọc lại bảng ngay
    $('#q').on('input', function () {
      st.q = this.value;
      list();
    });
    // Đổi bộ lọc trạng thái thì lọc lại bảng
    $('#tt').on('change', function () {
      st.tt = this.value;
      list();
    });

    // Thêm / sửa nhà cung cấp (cùng một hộp thoại #mNCC)
    A.bindForm('#mNCC', {
      required: [
        ['ten', 'Tên nhà cung cấp'],
        ['sdt', 'Số điện thoại'],
        ['dc', 'Địa chỉ']
      ],
      // Kiểm tra dữ liệu nhập thêm (ngoài các ô bắt buộc); trả về {tênÔ: "câu báo lỗi"}
      validate: function (v) {
        var e = {};
        if (v.sdt && !A.phone(v.sdt)) e.sdt = 'Số điện thoại không hợp lệ';
        if (
          v.ten &&
          db.all('nhacungcap').some(function (x) {
            return (!ncc || x.maNCC !== ncc.maNCC) && A.norm(x.tenNCC) === A.norm(v.ten);
          })
        )
          e.ten = 'Nhà cung cấp đã tồn tại';
        return e;
      },
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        if (ncc) {
          db.update('nhacungcap', 'maNCC', ncc.maNCC, { tenNCC: v.ten, soDienThoai: v.sdt, diaChi: v.dc });
          HS.ui.toast('Đã cập nhật ' + ncc.maNCC);
        } else {
          db.insert('nhacungcap', {
            maNCC: db.nextId('nhacungcap', 'maNCC', 'NCC', 2),
            tenNCC: v.ten,
            soDienThoai: v.sdt,
            diaChi: v.dc,
            trangThai: 'Đang hợp tác'
          });
          HS.ui.toast('Đã thêm nhà cung cấp');
        }
        list();
      }
    });
    // Nút "Thêm": mở hộp thoại với biểu mẫu trống
    $('#add').on('click', function () {
      ncc = null;
      A.openForm('#mNCC', 'Thêm nhà cung cấp');
    });
    $p.on('click', '[data-e]', function () {
      ncc = db.find('nhacungcap', 'maNCC', $(this).data('e'));
      A.openForm('#mNCC', 'Sửa nhà cung cấp ' + ncc.maNCC, {
        ten: ncc.tenNCC,
        sdt: ncc.soDienThoai,
        dc: ncc.diaChi
      });
    });

    // UC20: ngừng hợp tác
    $('#mNgung .cf-ok').on('click', function () {
      db.update('nhacungcap', 'maNCC', ncc.maNCC, { trangThai: 'Ngừng hợp tác' });
      HS.ui.toast('Đã ngừng hợp tác với ' + ncc.tenNCC);
      list();
      A.close('#mNgung');
    });
    $p.on('click', '[data-s]', function () {
      ncc = db.find('nhacungcap', 'maNCC', $(this).data('s'));
      $('#mNgung .ten').text(ncc.tenNCC);
      A.open('#mNgung');
    });

    // UC22: lịch sử nhập hàng
    $p.on('click', '[data-h]', function () {
      var n = db.find('nhacungcap', 'maNCC', $(this).data('h')),
        tpn = {};
      db.all('trangphuc').forEach(function (t) {
        tpn[t.maTP] = t.tenTP;
      });
      var l = db.where('phieunhap', 'maNCC', n.maNCC).sort(function (a, b) {
        return a.ngayNhap < b.ngayNhap ? 1 : -1;
      });
      $('#mLsNhap .modal-title').text('Lịch sử nhập hàng · ' + n.tenNCC);
      $('#nhapRows').empty();
      l.forEach(function (p) {
        var $tr = mauNhap.children().first().clone();
        $tr.find('.ngay').text(D.fmt(p.ngayNhap));
        $tr.find('.tp').text(tpn[p.maTP] || p.maTP);
        $tr.find('.loai').text(p.loaiNhap);
        $tr.find('.sl').text(p.soLuong);
        $('#nhapRows').append($tr);
      });
      $('#mLsNhap .tblw').toggleClass('d-none', !l.length);
      $('#mLsNhap .empty').toggleClass('d-none', l.length > 0);
      A.open('#mLsNhap');
    });

    list();
  }
});
