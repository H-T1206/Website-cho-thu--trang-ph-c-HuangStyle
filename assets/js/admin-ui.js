/* Khung giao diện quản trị: thanh bên theo vai trò, hộp thoại, biểu mẫu có kiểm tra dữ liệu. */
window.HS = window.HS || {};
(function ($) {
  var A = (HS.adm = {}),
    // Viết tắt của HS.ui.esc: đổi ký tự đặc biệt trước khi chèn chữ vào HTML
    E = function (s) {
      return HS.ui.esc(s);
    };
  var OWNER = (A.OWNER = 'Chủ cửa hàng'),
    STAFF = (A.STAFF = 'Nhân viên');


  A.esc = E;
  /* Nhãn nhỏ (pill): trang đã có sẵn <span class="pill">, hàm này chỉ điền chữ và màu */
  A.setPill = function ($el, t, cls) {
    $el.text(t).attr('class', 'pill ' + (cls || 'p-mut'));
  };
  // Bỏ dấu tiếng Việt và viết thường để tìm kiếm
  A.norm = function (s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd');
  };
  // Số đơn đang chờ xử lý (hiện trên thanh bên)
  A.cho = function () {
    // số việc đang chờ nhân viên xử lý (hiện trên thanh bên)
    return HS.db.all('donthue').filter(function (o) {
      if (o.trangThai === 'Chờ xác nhận') return true;
      if (o.trangThai === 'Đã xác nhận') {
        var c = HS.db.find('datcoc', 'maDon', o.maDon);
        return c && c.daBaoChuyenCoc;
      }
      return false;
    }).length;
  };

  /* ----- Hộp thoại: mọi hộp thoại là một khối <div class="modal"> có sẵn trong HTML của trang ----- */
  A.open = function (sel) {
    var $m = $(sel);
    bootstrap.Modal.getOrCreateInstance($m[0]).show();
    return $m;
  };
  // Đóng hộp thoại Bootstrap
  A.close = function (sel) {
    var $m = $(sel);
    if ($m.length) bootstrap.Modal.getOrCreateInstance($m[0]).hide();
  };

  /* Hộp xác nhận dùng chung (#mConfirm có sẵn trong trang): o = {title, body (chữ thường), ok, cls, onOk} */
  A.confirm = function (o) {
    var $m = $('#mConfirm');
    $m.find('.modal-title').text(o.title || 'Xác nhận');
    $m.find('.cf-body').text(o.body || '');
    $m.find('.cf-ok')
      .text(o.ok || 'Đồng ý')
      .attr('class', 'btn cf-ok ' + (o.cls || 'btn-son'))
      .off('click')
      .on('click', function () {
        var r = o.onOk && o.onOk();
        if (r !== false) A.close($m);
      });
    A.open($m);
  };

  /* ----- Biểu mẫu trong hộp thoại -----
     Mỗi ô nhập nằm trong HTML. Ô báo lỗi của trường x là <div class="fld-err" data-err="x">, lỗi chung là data-err="_". */
  A.setErrors = function ($m, errs) {
    $m.find('.fld-err').text('');
    $m.find('.is-invalid').removeClass('is-invalid');
    var first = null;
    Object.keys(errs).forEach(function (k) {
      $m.find('[data-err="' + k + '"]').text(errs[k]);
      var $i = $m.find('[name="' + k + '"]').addClass('is-invalid');
      if (!first && $i.length) first = $i;
    });
    if (first) first.trigger('focus');
  };
  /* Đọc giá trị biểu mẫu thành object {tên: giá trị}; nhiều ô cùng tên (checkbox) nối bằng dấu phẩy */
  A.readForm = function ($form) {
    var v = {};
    $form.serializeArray().forEach(function (p) {
      v[p.name] = v[p.name] !== undefined ? v[p.name] + ',' + p.value.trim() : p.value.trim();
    });
    return v;
  };
  /* Mở hộp thoại biểu mẫu: đặt tiêu đề, xóa lỗi, điền giá trị ban đầu rồi hiện.
     values = {tên: giá trị}; ô checkbox nhận chuỗi nối bằng dấu phẩy. */
  A.openForm = function (sel, title, values) {
    var $m = $(sel),
      $f = $m.find('form');
    values = values || {};
    $m.find('.modal-title').text(title);
    $f[0].reset();
    $f.find('[name]').each(function () {
      var v = values[this.name];
      if (this.type === 'checkbox') this.checked = String(v == null ? '' : v).split(',').indexOf(this.value) >= 0;
      else if (this.type === 'file') return;
      else if (v != null) this.value = v;
    });
    A.setErrors($m, {});
    A.open($m);
    setTimeout(function () {
      $m.find('input:not([readonly]):not([type=hidden]),select,textarea').first().trigger('focus');
    }, 350);
    return $m;
  };
  /* Gắn xử lý "Lưu" cho hộp thoại biểu mẫu (gọi một lần khi trang khởi động).
     o = {required:[[tên, nhãn, thông báo riêng?]], validate(v, errs)->{tên: lỗi}, onSubmit(v)->{ok, msg, errors}} */
  A.bindForm = function (sel, o) {
    var $m = $(sel);
    $m.find('form')
      .off('submit')
      .on('submit', function (e) {
        e.preventDefault();
        var v = A.readForm($(this)),
          errs = {};
        $(this)
          .find('[name]')
          .each(function () {
            if (v[this.name] === undefined) v[this.name] = '';
          });
        (o.required || []).forEach(function (f) {
          if (!v[f[0]]) errs[f[0]] = f[2] || 'Vui lòng nhập ' + f[1].toLowerCase();
        });
        if (o.validate) $.extend(errs, o.validate(v, errs));
        if (Object.keys(errs).length) {
          A.setErrors($m, errs);
          return;
        }
        var r = o.onSubmit(v) || { ok: true };
        if (r.ok === false) {
          A.setErrors($m, r.errors || { _: r.msg || 'Không lưu được' });
          return;
        }
        A.close($m);
      });
  };

  // Khoảng ngày hợp lệ khi ngày bắt đầu không sau ngày kết thúc
  A.dateRangeOk = function (from, to) {
    return !from || !to || from <= to;
  };

  /* Khởi tạo trang quản trị.
     opts = {active, title, roles, page(fn)}; roles = những vai trò được vào trang. */
  /* Khởi tạo trang quản trị. Khung (thanh bên, thanh trên) đã có sẵn trong HTML của từng trang.
     opts = {active, roles, page(u, $page)}; roles = những vai trò được vào trang (null = mọi vai trò quản trị). */
  A.boot = function (opts) {
    $(function () {
      HS.ready(function () {
        var u = HS.auth.current();
        if (!u) {
          location.href = HS.root + 'admin/dang-nhap.html';
          return;
        }
        if (u.maKH) {
          location.href = HS.root + 'index.html';
          return;
        }
        var allowed = !opts.roles || opts.roles.indexOf(u.vaiTro) >= 0;
        // thanh bên: bỏ mục không thuộc vai trò, đánh dấu mục đang mở, điền số việc chờ
        $('#side [data-roles]').each(function () {
          if ($(this).data('roles').split(',').indexOf(u.vaiTro) < 0) $(this).remove();
        });
        $('#side .mi[data-id="' + opts.active + '"]')
          .addClass('on')
          .attr('aria-current', 'page');
        var n = A.cho(),
          $b = $('#side .badge-n');
        if (n) $b.text(n);
        else $b.remove();
        $('#aName').text(u.hoTen);
        $('#aRole').text(u.vaiTro);
        $('#aRoleTag').text(u.vaiTro).toggleClass('owner', u.vaiTro === OWNER);
        $('#aNm').text(u.hoTen);
        $('#aAv').text((u.hoTen || '?').trim().split(/\s+/).pop().charAt(0).toUpperCase());
        // Đăng xuất rồi về trang đăng nhập quản trị
        $('#aLogout').on('click', function () {
          HS.auth.logout();
          location.href = HS.root + 'admin/dang-nhap.html';
        });
        // Màn hình nhỏ: bấm nút ba gạch để mở thanh bên
        $('#aBurger').on('click', function () {
          $('body').toggleClass('menu-open');
        });
        // Bấm ra ngoài để đóng thanh bên
        $('#aScrim').on('click', function () {
          $('body').removeClass('menu-open');
        });
        if (!allowed) {
          $('#page > :not(#noQuyen)').remove();
          $('#noQuyen').removeClass('d-none');
          return;
        }
        opts.page(u, $('#page'));
      });
    });
  };
})(jQuery);

/* Tiện ích nghiệp vụ dùng chung giữa các trang quản trị */
(function ($) {
  var A = HS.adm,
    D = HS.d,
    R = HS.rules;
  // Ngày hôm nay dạng yyyy-mm-dd
  A.today = function () {
    return D.iso(D.today());
  };
  /* Số bộ đang rảnh hôm nay = tổng số bộ trừ số bộ đang bị đơn giữ */
  A.ranh = function (tp) {
    var t = A.today();
    return Math.max(0, tp.soBo - R.usage(tp, t, t)[t]);
  };
  // Số điện thoại hợp lệ: bắt đầu bằng 0 hoặc +84, theo sau 9–10 chữ số
  A.phone = function (s) {
    return /^(0|\+84)\d{9,10}$/.test(String(s || '').trim());
  };
  /* Đọc ảnh người dùng chọn thành chuỗi data URL (dạng base64) để lưu vào localStorage.
     Giới hạn 500 KB vì localStorage của trình duyệt chỉ chứa được khoảng 5 MB. */
  A.readImage = function (file, cb, bad) {
    if (!file) return cb(null); // không chọn ảnh thì bỏ qua
    if (file.type.indexOf('image/') !== 0) return bad('Vui lòng chọn một tệp ảnh');
    if (file.size > 500 * 1024) return bad('Ảnh quá lớn, tối đa 500 KB');
    var reader = new FileReader();
    reader.onload = function () {
      cb(reader.result); // reader.result là chuỗi "data:image/jpeg;base64,..."
    };
    reader.readAsDataURL(file);
  };
})(jQuery);