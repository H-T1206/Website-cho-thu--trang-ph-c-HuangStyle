/* Quản lý tài khoản và phân quyền (UC32–UC37). Chỉ chủ cửa hàng; chỉ tài khoản của nhân viên và chủ cửa hàng. */
HS.adm.boot({
  active: 'tai-khoan',
  roles: [HS.adm.OWNER],
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u, $p) {
    var A = HS.adm,
      db = HS.db,
      st = { q: '', vt: '', tt: '' },
      tk = null; // tài khoản đang thao tác
    var mauTK = $('#tplTK');

    // Tìm hồ sơ nhân viên gắn với tài khoản
    function nvOf(t) {
      return db.find('nhanvien', 'maTK', t.maTK);
    }

    // Vẽ lại bảng tài khoản theo bộ lọc
    function list() {
      var q = A.norm(st.q.trim());
      var l = db.all('taikhoan').filter(function (t) {
        if (t.vaiTro === 'Khách hàng') return false;
        var nv = nvOf(t);
        return (
          (!q || A.norm(t.tenDangNhap).indexOf(q) >= 0 || (nv && A.norm(nv.hoTen).indexOf(q) >= 0)) &&
          (!st.vt || t.vaiTro === st.vt) &&
          (!st.tt || t.trangThai === st.tt)
        );
      });
      $('#rows').empty();
      l.forEach(function (t) {
        var nv = nvOf(t),
          on = t.trangThai === 'Hoạt động';
        var $tr = mauTK.children().first().clone();
        $tr.find('.ma').text(t.maTK);
        $tr.find('.ten').text(t.tenDangNhap);
        if (t.maTK !== u.maTK) $tr.find('.ban').remove(); // nhãn "Bạn" chỉ ở tài khoản đang đăng nhập
        $tr.find('.nv').text(nv ? nv.hoTen : '—');
        A.setPill($tr.find('.vai-tro'), t.vaiTro, t.vaiTro === A.OWNER ? 'p-warn' : 'p-info');
        A.setPill($tr.find('.tt'), on ? 'Hoạt động' : 'Bị khóa', on ? 'p-ok' : 'p-bad');
        $tr.find('.btn-quyen').attr('data-p', t.maTK);
        $tr.find('.btn-mk').attr('data-m', t.maTK);
        $tr.find('.btn-khoa').attr('data-k', t.maTK);
        $tr.find('.btn-mo').attr('data-o', t.maTK);
        if (on) $tr.find('.btn-mo').remove();
        else $tr.find('.btn-khoa').remove();
        $('#rows').append($tr);
      });
      $('#none .empty').toggleClass('d-none', l.length > 0);
    }

    // Gõ vào ô tìm kiếm thì lọc lại bảng ngay
    $('#q').on('input', function () {
      st.q = this.value;
      list();
    });
    // Lọc theo vai trò
    $('#vt').on('change', function () {
      st.vt = this.value;
      list();
    });
    // Đổi bộ lọc trạng thái thì lọc lại bảng
    $('#tt').on('change', function () {
      st.tt = this.value;
      list();
    });

    // UC33: cấp tài khoản cho nhân viên chưa có tài khoản
    A.bindForm('#mCap', {
      required: [
        ['ten', 'Tên đăng nhập'],
        ['mk', 'Mật khẩu ban đầu']
      ],
      // Kiểm tra dữ liệu nhập thêm (ngoài các ô bắt buộc); trả về {tênÔ: "câu báo lỗi"}
      validate: function (v) {
        var e = {};
        if (v.ten && !/^[A-Za-z0-9_.]{4,20}$/.test(v.ten)) e.ten = 'Tên đăng nhập gồm 4–20 ký tự chữ, số, dấu _ hoặc .';
        else if (
          v.ten &&
          db.all('taikhoan').some(function (x) {
            return x.tenDangNhap.toLowerCase() === v.ten.toLowerCase();
          })
        )
          e.ten = 'Tên đăng nhập đã tồn tại';
        if (v.mk && v.mk.length < 6) e.mk = 'Mật khẩu cần ít nhất 6 ký tự';
        return e;
      },
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        var ma = db.nextId('taikhoan', 'maTK', 'TK', 2);
        db.insert('taikhoan', {
          maTK: ma,
          tenDangNhap: v.ten,
          matKhau: HS.hash(v.ten, v.mk),
          vaiTro: v.vt,
          trangThai: 'Hoạt động'
        });
        db.update('nhanvien', 'maNV', v.nv, { maTK: ma });
        HS.ui.toast('Đã tạo tài khoản ' + v.ten);
        list();
      }
    });
    // Nút "Thêm": mở hộp thoại với biểu mẫu trống
    $('#add').on('click', function () {
      var free = db.all('nhanvien').filter(function (n) {
        return n.trangThai === 'Đang làm' && !n.maTK;
      });
      if (!free.length) {
        HS.ui.toast('Tất cả nhân viên đã có tài khoản', 'warn');
        return;
      }
      // danh sách hồ sơ: nhân bản option mẫu (#tplOptNV) cho từng nhân viên chưa có tài khoản
      $('#mCap_nv').empty();
      free.forEach(function (n) {
        var $o = $('#tplOptNV').children().first().clone();
        $o.val(n.maNV).text(n.maNV + ' · ' + n.hoTen);
        $('#mCap_nv').append($o);
      });
      A.openForm('#mCap', 'Cấp tài khoản cho nhân viên');
    });

    // UC34: phân quyền
    A.bindForm('#mQuyen', {
      // Kiểm tra dữ liệu nhập thêm (ngoài các ô bắt buộc); trả về {tênÔ: "câu báo lỗi"}
      validate: function (v) {
        var e = {};
        if (v.vt === tk.vaiTro) e.vt = 'Vai trò không thay đổi';
        else if (tk.maTK === u.maTK) e.vt = 'Không thể đổi vai trò tài khoản đang sử dụng';
        return e;
      },
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        db.update('taikhoan', 'maTK', tk.maTK, { vaiTro: v.vt });
        HS.ui.toast('Đã đổi vai trò ' + tk.tenDangNhap + ' thành ' + v.vt);
        list();
      }
    });
    $p.on('click', '[data-p]', function () {
      tk = db.find('taikhoan', 'maTK', $(this).data('p'));
      A.openForm('#mQuyen', 'Phân quyền · ' + tk.tenDangNhap, { vt: tk.vaiTro });
    });

    // UC35: khóa tài khoản
    $('#mKhoa .cf-ok').on('click', function () {
      db.update('taikhoan', 'maTK', tk.maTK, { trangThai: 'Bị khóa' });
      HS.ui.toast('Đã khóa ' + tk.tenDangNhap);
      list();
      A.close('#mKhoa');
    });
    $p.on('click', '[data-k]', function () {
      tk = db.find('taikhoan', 'maTK', $(this).data('k'));
      if (tk.maTK === u.maTK) {
        HS.ui.toast('Không thể khóa tài khoản đang sử dụng', 'warn');
        return;
      }
      $('#mKhoa .ten').text(tk.tenDangNhap);
      A.open('#mKhoa');
    });

    // UC36: mở lại tài khoản
    $('#mMo .cf-ok').on('click', function () {
      db.update('taikhoan', 'maTK', tk.maTK, { trangThai: 'Hoạt động' });
      HS.ui.toast('Đã mở ' + tk.tenDangNhap);
      list();
      A.close('#mMo');
    });
    $p.on('click', '[data-o]', function () {
      tk = db.find('taikhoan', 'maTK', $(this).data('o'));
      var nv = nvOf(tk);
      if (nv && nv.trangThai === 'Nghỉ việc') {
        HS.ui.toast('Nhân viên đã nghỉ việc, không mở lại được tài khoản', 'warn');
        return;
      }
      $('#mMo .ten').text(tk.tenDangNhap);
      A.open('#mMo');
    });

    // UC37: đặt lại mật khẩu
    A.bindForm('#mMatKhau', {
      required: [['mk', 'Mật khẩu mới', 'Vui lòng nhập mật khẩu mới']],
      // Kiểm tra dữ liệu nhập thêm (ngoài các ô bắt buộc); trả về {tênÔ: "câu báo lỗi"}
      validate: function (v) {
        var e = {};
        if (v.mk && v.mk.length < 6) e.mk = 'Mật khẩu cần ít nhất 6 ký tự';
        return e;
      },
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        db.update('taikhoan', 'maTK', tk.maTK, { matKhau: HS.hash(tk.tenDangNhap, v.mk) });
        HS.ui.toast('Đã đặt lại mật khẩu cho ' + tk.tenDangNhap);
      }
    });
    $p.on('click', '[data-m]', function () {
      tk = db.find('taikhoan', 'maTK', $(this).data('m'));
      A.openForm('#mMatKhau', 'Đặt lại mật khẩu · ' + tk.tenDangNhap);
    });

    list();
  }
});
