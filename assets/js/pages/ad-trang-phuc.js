/* Quản lý trang phục (UC11–UC14): thêm, sửa, ngừng cho thuê, tìm kiếm. Chỉ chủ cửa hàng.
   Giao diện (bảng, hộp thoại, mẫu dòng) nằm trong admin/trang-phuc.html; file này chỉ xử lý dữ liệu và sự kiện. */
HS.adm.boot({
  active: 'trang-phuc',
  roles: [HS.adm.OWNER],
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u, $p) {
    var A = HS.adm,
      R = HS.rules,
      db = HS.db,
      SIZES = ['S', 'M', 'L', 'XL'],
      st = { q: '', dm: '', tt: '' },
      $mau = $('#tplRow');

    /* ----- Danh sách ----- */
    function list() {
      var q = A.norm(st.q.trim());
      var l = db.all('trangphuc').filter(function (t) {
        return (
          (!q || A.norm(t.tenTP).indexOf(q) >= 0 || A.norm(t.maTP).indexOf(q) >= 0) &&
          (!st.dm || t.danhMuc === st.dm) &&
          (!st.tt || t.trangThai === st.tt)
        );
      });
      $('#rows').empty();
      l.forEach(function (t) {
        var on = t.trangThai === 'Đang cho thuê',
          $r = $mau.children().first().clone();
        $r.attr('data-ma', t.maTP);
        $r.find('.thumb').attr('src', HS.ui.img(t, 1));
        $r.find('.ma').text(t.maTP);
        $r.find('.ten').text(t.tenTP);
        $r.find('.dm').text(t.danhMuc);
        $r.find('.size').text(t.kichCo.join(', '));
        $r.find('.gia').text(HS.money(t.giaThueNgay));
        $r.find('.giatri').text(HS.money(t.giaTriBoDo));
        $r.find('.sobo').text(t.soBo);
        $r.find('.ranh').text('(rảnh ' + A.ranh(t) + ')');
        A.setPill($r.find('.pill'), on ? 'Đang cho thuê' : 'Ngừng', on ? 'p-ok' : 'p-mut');
        if (!on) $r.find('.btn-ngung').remove();
        $('#rows').append($r);
      });
      $('#none').toggleClass('d-none', l.length > 0);
    }
    // Gõ vào ô tìm kiếm thì lọc lại bảng ngay
    $('#q').on('input', function () {
      st.q = this.value;
      list();
    });
    // Lọc theo danh mục
    $('#dm').on('change', function () {
      st.dm = this.value;
      list();
    });
    // Đổi bộ lọc trạng thái thì lọc lại bảng
    $('#tt').on('change', function () {
      st.tt = this.value;
      list();
    });

    /* ----- Thêm / sửa ----- */
    var $form = $('#mTP');
    var editing = null; // trang phục đang sửa (null = thêm mới)

    // Dữ liệu ảnh đang lưu của từng vị trí: ảnh 1 = anhData, ảnh 2 = anhData2, ảnh 3 = anhData3
    function anhCu(t, n) {
      return t ? t[n === 1 ? 'anhData' : 'anhData' + n] : '';
    }
    // Xem trước: ảnh vừa chọn (nếu có), không thì ảnh đã lưu
    function xemTruoc(n, src) {
      $('#xem' + n)
        .attr('src', src || '')
        .toggleClass('d-none', !src);
    }
    [1, 2, 3].forEach(function (n) {
      $('#f_anh' + n).on('change', function () {
        var $thongBao = $form.find('[data-err=anh]'),
          f = this.files[0];
        $thongBao.text('');
        if (!f) return xemTruoc(n, anhCu(editing, n));
        A.readImage(
          f,
          function (data) {
            xemTruoc(n, data);
          },
          function (msg) {
            $thongBao.text(msg);
          }
        );
      });
    });

    // Kiểm tra giá, kích cỡ và tên trùng; trả về {tênÔ: "câu báo lỗi"}
    function kiemTra(v) {
      var e = {},
        self = editing && editing.maTP;
      if (!v.kichCo) e.kichCo = 'Vui lòng chọn ít nhất một kích cỡ';
      ['giaThueNgay', 'giaTriBoDo'].forEach(function (k) {
        if (v[k] && !(/^\d+$/.test(v[k]) && +v[k] > 0)) e[k] = 'Giá phải là số lớn hơn 0';
      });
      if (
        v.tenTP &&
        db.all('trangphuc').some(function (x) {
          return x.maTP !== self && A.norm(x.tenTP) === A.norm(v.tenTP);
        })
      )
        e.tenTP = 'Trang phục đã tồn tại, vui lòng đổi tên';
      // Kiểm tra 3 ô ảnh trước khi lưu: phải là tệp ảnh và không quá 500 KB
      [1, 2, 3].forEach(function (n) {
        var f = $('#f_anh' + n)[0].files[0];
        if (!f) return;
        if (f.type.indexOf('image/') !== 0) e.anh = 'Ảnh ' + n + ': vui lòng chọn một tệp ảnh';
        else if (f.size > 500 * 1024) e.anh = 'Ảnh ' + n + ' quá lớn, tối đa 500 KB';
      });
      return e;
    }

    // Đọc lần lượt các ảnh đã chọn (tối đa 3); xong thì gọi xong({anhData, anhData2, anhData3}) chỉ gồm ảnh mới chọn
    function docAnh(xong) {
      var kq = {},
        n = 1;
      // Đọc lần lượt 3 ô ảnh rồi mới lưu
      function tiep() {
        if (n > 3) return xong(kq);
        var f = $('#f_anh' + n)[0].files[0],
          khoa = n === 1 ? 'anhData' : 'anhData' + n;
        A.readImage(
          f,
          function (data) {
            if (data) kq[khoa] = data;
            n++;
            tiep();
          },
          function (msg) {
            $form.find('[data-err=anh]').text(msg);
          }
        );
      }
      tiep();
    }

    A.bindForm('#mTP', {
      required: [
        ['tenTP', 'Tên trang phục'],
        ['giaThueNgay', 'Giá thuê một ngày (đ)'],
        ['giaTriBoDo', 'Giá trị bộ đồ (đ)'],
        ['moTa', 'Mô tả']
      ],
      validate: kiemTra,
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        var sizes = v.kichCo
          .split(',')
          .filter(Boolean)
          .sort(function (a, b) {
            return SIZES.indexOf(a) - SIZES.indexOf(b);
          });
        docAnh(function (anh) {
          var data = $.extend(
            {
              tenTP: v.tenTP,
              danhMuc: v.danhMuc,
              kichCo: sizes,
              giaThueNgay: +v.giaThueNgay,
              giaTriBoDo: +v.giaTriBoDo,
              moTa: v.moTa
            },
            anh
          );
          if (editing) {
            db.update('trangphuc', 'maTP', editing.maTP, data);
            HS.ui.toast('Đã cập nhật ' + editing.maTP + '. Các đơn đã đặt giữ nguyên giá cũ.');
          } else {
            var ma = db.nextId('trangphuc', 'maTP', 'TP', 2);
            db.insert(
              'trangphuc',
              $.extend({ maTP: ma, hinhAnh: [], soBo: 0, trangThai: 'Đang cho thuê' }, data)
            );
            HS.ui.toast('Đã thêm ' + ma + '. Hãy nhập kho để có bộ cho thuê.');
          }
          list();
          A.close('#mTP');
        });
        return { ok: false, errors: {} }; // chờ đọc ảnh xong mới đóng hộp thoại
      }
    });

    // Mở hộp thêm hoặc sửa; có trang phục thì điền sẵn dữ liệu
    function moForm(t) {
      editing = t;
      var v = {}; // thêm mới: các ô để trống, danh mục mặc định là mục đầu tiên
      if (t)
        v = {
          tenTP: t.tenTP,
          danhMuc: t.danhMuc,
          kichCo: t.kichCo.join(','),
          giaThueNgay: t.giaThueNgay,
          giaTriBoDo: t.giaTriBoDo,
          moTa: t.moTa
        };
      A.openForm('#mTP', t ? 'Sửa trang phục ' + t.maTP : 'Thêm trang phục', v);
      $('#tpIntro').toggleClass('d-none', !!t);
      $('#anhHelp').text(
        t ? 'Chọn ảnh mới nếu muốn thay ảnh hiện tại.' : 'Ảnh JPG hoặc PNG, tự thu nhỏ để lưu trên trình duyệt.'
      );
      [1, 2, 3].forEach(function (n) {
        xemTruoc(n, anhCu(t, n));
      });
    }
    // Nút "Thêm": mở hộp thoại với biểu mẫu trống
    $('#add').on('click', function () {
      moForm(null);
    });
    $p.on('click', '.btn-sua', function () {
      moForm(db.find('trangphuc', 'maTP', $(this).closest('tr').attr('data-ma')));
    });

    /* ----- Ngừng cho thuê (UC13) ----- */
    var dangNgung = null;
    $p.on('click', '.btn-ngung', function () {
      dangNgung = db.find('trangphuc', 'maTP', $(this).closest('tr').attr('data-ma'));
      var n = R.holding(dangNgung.maTP).length;
      $('#mNgung .ng-ten').text(dangNgung.tenTP);
      $('#mNgung .ng-so').text(n);
      $('#ngCanhBao').toggleClass('d-none', !n);
      A.open('#mNgung');
    });
    // Đồng ý ngừng cho thuê: chỉ đổi trạng thái, không xóa dữ liệu
    $('#ngOk').on('click', function () {
      db.update('trangphuc', 'maTP', dangNgung.maTP, { trangThai: 'Ngừng' });
      HS.ui.toast('Đã ngừng cho thuê ' + dangNgung.maTP);
      list();
      A.close('#mNgung');
    });

    list();
  }
});