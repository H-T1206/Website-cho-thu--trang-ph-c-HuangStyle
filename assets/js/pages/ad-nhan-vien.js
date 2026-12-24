/* Quản lý nhân viên (UC23–UC27). Chỉ chủ cửa hàng. */
HS.adm.boot({
  active: 'nhan-vien',
  roles: [HS.adm.OWNER],
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u, $p) {
    var A = HS.adm,
      D = HS.d,
      db = HS.db,
      st = { q: '', tt: '' },
      nv = null; // nhân viên đang sửa / đang thao tác (null = đang thêm mới)
    var mauNV = $('#tplNV');

    // Vẽ lại bảng nhân viên theo bộ lọc
    function list() {
      var q = A.norm(st.q.trim());
      var l = db.all('nhanvien').filter(function (n) {
        return (
          (!q || A.norm(n.hoTen).indexOf(q) >= 0 || n.soDienThoai.indexOf(st.q.trim()) >= 0) &&
          (!st.tt || n.trangThai === st.tt)
        );
      });
      $('#rows').empty();
      l.forEach(function (n) {
        var tk = n.maTK && db.find('taikhoan', 'maTK', n.maTK),
          on = n.trangThai === 'Đang làm';
        var $tr = mauNV.children().first().clone();
        $tr.find('.ma').text(n.maNV);
        $tr.find('.ten').text(n.hoTen);
        $tr.find('.sdt').text(n.soDienThoai);
        $tr.find('.dc').text(n.diaChi);
        $tr.find('.ngay').text(D.fmt(n.ngayVaoLam));
        if (tk) {
          $tr.find('.tk').text(tk.tenDangNhap);
          $tr.find('.chua-tk').remove();
        } else {
          $tr.find('.tk').remove();
        }
        A.setPill($tr.find('.pill'), n.trangThai, on ? 'p-ok' : 'p-mut');
        $tr.find('.btn-so').attr('data-c', n.maNV);
        $tr.find('.btn-sua').attr('data-e', n.maNV);
        $tr.find('.btn-nghi').attr('data-s', n.maNV);
        if (!on) $tr.find('.btn-nghi').remove(); // đã nghỉ việc thì không còn nút cho nghỉ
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

    // Thêm / sửa hồ sơ nhân viên (cùng một hộp thoại #mNV)
    A.bindForm('#mNV', {
      required: [
        ['ten', 'Họ tên'],
        ['sdt', 'Số điện thoại'],
        ['ngay', 'Ngày vào làm'],
        ['dc', 'Địa chỉ']
      ],
      // Kiểm tra dữ liệu nhập thêm (ngoài các ô bắt buộc); trả về {tênÔ: "câu báo lỗi"}
      validate: function (v) {
        var e = {};
        if (v.sdt && !A.phone(v.sdt)) e.sdt = 'Số điện thoại không hợp lệ';
        else if (
          v.sdt &&
          db.all('nhanvien').some(function (x) {
            return (!nv || x.maNV !== nv.maNV) && x.soDienThoai === v.sdt;
          })
        )
          e.sdt = 'Hồ sơ đã tồn tại (trùng số điện thoại)';
        return e;
      },
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        if (nv) {
          db.update('nhanvien', 'maNV', nv.maNV, {
            hoTen: v.ten,
            soDienThoai: v.sdt,
            diaChi: v.dc,
            ngayVaoLam: v.ngay
          });
          HS.ui.toast('Đã cập nhật hồ sơ ' + nv.maNV);
        } else {
          db.insert('nhanvien', {
            maNV: db.nextId('nhanvien', 'maNV', 'NV', 2),
            maTK: null,
            hoTen: v.ten,
            soDienThoai: v.sdt,
            diaChi: v.dc,
            ngayVaoLam: v.ngay,
            trangThai: 'Đang làm'
          });
          HS.ui.toast('Đã thêm hồ sơ nhân viên. Hãy cấp tài khoản ở mục Tài khoản.');
        }
        list();
      }
    });
    // Nút "Thêm": mở hộp thoại với biểu mẫu trống
    $('#add').on('click', function () {
      nv = null;
      A.openForm('#mNV', 'Thêm hồ sơ nhân viên', { ngay: A.today() });
    });
    $p.on('click', '[data-e]', function () {
      nv = db.find('nhanvien', 'maNV', $(this).data('e'));
      A.openForm('#mNV', 'Sửa hồ sơ ' + nv.maNV, {
        ten: nv.hoTen,
        sdt: nv.soDienThoai,
        ngay: nv.ngayVaoLam,
        dc: nv.diaChi
      });
    });

    // UC27: số đơn đã xử lý
    $p.on('click', '[data-c]', function () {
      var n = db.find('nhanvien', 'maNV', $(this).data('c')),
        c = n.maTK ? db.where('donthue', 'maTKXuLy', n.maTK).length : 0;
      $('#mSoDon .so').text(c);
      $('#mSoDon .ten').text(n.hoTen);
      A.open('#mSoDon');
    });

    // UC25: cho nghỉ việc
    $('#mNghi .cf-ok').on('click', function () {
      db.update('nhanvien', 'maNV', nv.maNV, { trangThai: 'Nghỉ việc' });
      if (nv.maTK) db.update('taikhoan', 'maTK', nv.maTK, { trangThai: 'Bị khóa' });
      HS.ui.toast('Đã cho ' + nv.hoTen + ' nghỉ việc');
      list();
      A.close('#mNghi');
    });
    $p.on('click', '[data-s]', function () {
      nv = db.find('nhanvien', 'maNV', $(this).data('s'));
      if (nv.maTK === u.maTK) {
        HS.ui.toast('Không thể cho nghỉ việc tài khoản đang sử dụng', 'warn');
        return;
      }
      $('#mNghi .ten').text(nv.hoTen);
      $('#mNghi .co-tk').toggleClass('d-none', !nv.maTK);
      $('#mNghi .chua-tk').toggleClass('d-none', !!nv.maTK);
      A.open('#mNghi');
    });

    list();
  }
});
