/* Giao diện dùng chung: header/footer, toast, thẻ trang phục, lịch chọn ngày. */
window.HS = window.HS || {};
(function ($) {
  var R = function () {
      return HS.rules;
    },
    D = HS.d;
  var ui = (HS.ui = {});
  // Đổi ký tự đặc biệt (<, >, &...) để chèn chữ vào HTML an toàn
  ui.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  // Lấy một tham số trên địa chỉ trang, ví dụ ?id=TP01
  ui.param = function (k) {
    return new URLSearchParams(location.search).get(k);
  };
  // Tạo đường dẫn tính từ thư mục gốc của website
  ui.url = function (p) {
    return HS.root + p;
  };
  /* Ảnh trang phục: tên ảnh nằm ngay trong dữ liệu, thuộc tính hinhAnh là một mảng,
     ví dụ "hinhAnh": ["TP01-1.jpg", "TP01-2.jpg", "TP01-3.jpg"] (ảnh để trong assets/img/products).
     Ảnh do quản trị tải lên (anhData, anhData2, anhData3) được ưu tiên ở đúng vị trí đó. */
  var KHONG_ANH = function () {
    return HS.root + 'assets/img/products/placeholder.svg';
  };
  ui.dsAnh = function (tp) {
    var ten = [].concat(tp.hinhAnh || []),
      out = [];
    [1, 2, 3].forEach(function (n) {
      var up = n === 1 ? tp.anhData : tp['anhData' + n],
        url = up || (ten[n - 1] ? HS.root + 'assets/img/products/' + ten[n - 1] : '');
      if (url) out.push(url);
    });
    return out;
  };
  // Lấy đường dẫn ảnh thứ n của trang phục
  ui.img = function (tp, n) {
    var ds = ui.dsAnh(tp);
    return ds[(n || 1) - 1] || ds[0] || KHONG_ANH(); // bộ chưa có ảnh thì hiện ảnh trống
  };
  document.addEventListener(
    'error',
    function (e) {
      var t = e.target;
      // ảnh trang phục bị lỗi (sai tên, thiếu file) thì thay bằng ảnh trống
      if (t && t.tagName === 'IMG' && /\/products\//.test(t.src) && !/placeholder\.svg/.test(t.src)) t.src = KHONG_ANH();
    },
    true
  );
  ui.CAT = {
    'Áo dài': { ic: 'fa-person-dress', bg: '#ffece7', fg: '#d23a1c', d: 'Áo dài truyền thống, cách tân, nam nữ' },
    'Cổ trang': { ic: 'fa-scroll', bg: '#fff6dc', fg: '#a87500', d: 'Hán phục, long bào, quan phục, nhật bình' },
    'Váy cưới': { ic: 'fa-ring', bg: '#fdeaf2', fg: '#d6336c', d: 'Công chúa, ren, đuôi cá, tối giản' },
    'Vest': {
      ic: 'fa-user-tie',
      bg: '#e6effb',
      fg: '#2f6fbf',
      d: 'Vest chú rể, phù rể, tuxedo, vest dự tiệc'
    },
    'Đầm dạ hội': { ic: 'fa-gem', bg: '#efecff', fg: '#5b4bdb', d: 'Đầm tiệc, gala, phù dâu, tốt nghiệp' },
    'Halloween': {
      ic: 'fa-mask',
      bg: '#e8f6f2',
      fg: '#12806a',
      d: 'Phù thủy, ma cà rồng, công chúa, samurai, hóa trang'
    },
    'Trang phục biểu diễn': {
      ic: 'fa-masks-theater',
      bg: '#fff0e0',
      fg: '#c76a00',
      d: 'Múa, ca nhạc, văn nghệ, sân khấu'
    }
  };
  /* Nhãn trạng thái đơn: trang đã có sẵn <span class="status">, hàm này chỉ điền chữ và màu */
  ui.setStatus = function ($el, tt) {
    $el.text(tt).attr('class', 'status ' + R().CLS[tt]);
  };

  /* Thông báo nhỏ góc màn hình. Trang có sẵn <div class="toast-wrap"> và thẻ mẫu ẩn <div id="tplToast" class="d-none"> */
  var TOAST_ICON = { ok: 'fa-circle-check', bad: 'fa-circle-exclamation', warn: 'fa-triangle-exclamation' };
  // Hiện thông báo nhỏ ở góc màn hình rồi tự ẩn
  ui.toast = function (msg, type) {
    type = type || 'ok';
    var t = $('#tplToast').children().first().clone();
    t.addClass(type);
    t.find('i').addClass(TOAST_ICON[type]);
    t.find('span').text(msg);
    t.appendTo('.toast-wrap');
    setTimeout(function () {
      t.fadeOut(250, function () {
        t.remove();
      });
    }, 3600);
  };

  /* ----- Header / Footer ----- */
  ui.header = function (active) {
    var u = HS.auth.current(),
      r = HS.root;
    var nav = [
      ['index.html', 'Trang chủ', 'home'],
      ['trang-phuc.html', 'Trang phục', 'tp'],
      ['index.html#cach-thue', 'Cách thuê', 'how'],
      ['don-cua-toi.html', 'Đơn của tôi', 'don']
    ];
    var catItems = Object.keys(ui.CAT)
      .map(function (c) {
        return (
          '<li><a class="dropdown-item" href="' +
          r +
          'trang-phuc.html?dm=' +
          encodeURIComponent(c) +
          '">' +
          c +
          '</a></li>'
        );
      })
      .join('');
    var catMenu =
      '<li class="nav-item dropdown"><a class="nav-link" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Danh mục <i class="fa-solid fa-chevron-down small ms-1"></i></a><ul class="dropdown-menu">' +
      catItems +
      '</ul></li>';
    var links = nav
      .map(function (n) {
        return (
          '<li class="nav-item"><a class="nav-link' +
          (active === n[2] ? ' active" aria-current="page' : '') +
          '" href="' +
          r +
          n[0] +
          '">' +
          n[1] +
          '</a></li>' +
          (n[2] === 'tp' ? catMenu : '')
        );
      })
      .join('');
    var cartBtn =
      '<a class="cart-btn' +
      (active === 'cart' ? ' active' : '') +
      '" href="' +
      r +
      'gio-thue.html" aria-label="Giỏ thuê" title="Giỏ thuê"><i class="fa-solid fa-cart-shopping"></i><span class="cart-n">' +
      (HS.cart.count() || '') +
      '</span></a>';
    var right;
    if (u) {
      var admin = u.vaiTro !== 'Khách hàng';
      right =
        cartBtn +
        '<div class="dropdown"><button class="btn btn-line d-flex align-items-center gap-2 px-2 py-1" data-bs-toggle="dropdown" aria-expanded="false"><span class="avatar">' +
        ui.esc(u.hoTen.trim().split(' ').pop().charAt(0).toUpperCase()) +
        '</span><span class="d-none d-md-inline">' +
        ui.esc(u.hoTen) +
        '</span><i class="fa-solid fa-chevron-down small"></i></button>' +
        '<ul class="dropdown-menu dropdown-menu-end">' +
        (admin
          ? '<li><a class="dropdown-item" href="' +
            r +
            'admin/index.html"><i class="fa-solid fa-gauge me-2"></i>Trang quản trị</a></li>'
          : '<li><a class="dropdown-item" href="' +
            r +
            'don-cua-toi.html"><i class="fa-solid fa-receipt me-2"></i>Đơn thuê của tôi</a></li>') +
        '<li><hr class="dropdown-divider"></li><li><button class="dropdown-item" id="btnLogout"><i class="fa-solid fa-right-from-bracket me-2"></i>Đăng xuất</button></li></ul></div>';
    } else {
      right =
        cartBtn +
        '<a class="btn btn-line btn-sm" href="' +
        r +
        'dang-nhap.html">Đăng nhập</a><a class="btn btn-son btn-sm" href="' +
        r +
        'dang-ky.html">Đăng ký</a>';
    }
    return (
      '<a class="skip" href="#main">Bỏ qua điều hướng</a>' +
      '<div class="topbar"><div class="container"><span><i class="fa-solid fa-truck-fast"></i>Giao tận nơi chỉ 30.000đ<span class="d-none d-md-inline"> · Nhận tại cửa hàng miễn phí · Hoàn cọc đến 100%</span></span><span class="d-none d-md-inline"><i class="fa-solid fa-phone"></i>Hotline 0901 000 001</span></div></div>' +
      '<header class="site-header"><nav class="navbar navbar-expand-xl"><div class="container">' +
      '<a class="brand" href="' +
      r +
      'index.html"><img src="' +
      r +
      'assets/img/logo.svg" alt=""><span>Huang<b>Style</b></span></a>' +
      '<div class="d-flex align-items-center gap-2 order-xl-3">' +
      right +
      '<button class="navbar-toggler border-0 ms-1" data-bs-toggle="collapse" data-bs-target="#nav" aria-label="Mở menu"><i class="fa-solid fa-bars"></i></button></div>' +
      '<div class="collapse navbar-collapse order-xl-2" id="nav"><ul class="navbar-nav mx-xl-auto my-3 my-xl-0">' +
      links +
      '</ul>' +
      '<form class="hsearch" role="search" action="' +
      r +
      'trang-phuc.html"><i class="fa-solid fa-magnifying-glass"></i><input class="form-control form-control-sm" type="search" name="q" placeholder="Tìm trang phục" aria-label="Tìm trang phục theo tên"></form></div>' +
      '</div></nav></header>'
    );
  };
  /* Cập nhật số bộ trong giỏ trên menu */
  ui.cartBadge = function () {
    $('.cart-n').text(HS.cart.count() || '');
  };
  // Tạo HTML chân trang (dùng chung mọi trang)
  ui.footer = function () {
    var r = HS.root,
      cats = Object.keys(ui.CAT)
        .map(function (c) {
          return '<li><a href="' + r + 'trang-phuc.html?dm=' + encodeURIComponent(c) + '">' + c + '</a></li>';
        })
        .join('');
    // Tạo một liên kết trong menu
    function lk(h, t) {
      return '<li><a href="' + r + h + '">' + t + '</a></li>';
    }
    return (
      '<footer class="site-footer"><div class="container">' +
      '<div class="cta-bar"><div><b>Chưa biết chọn bộ nào?</b><div class="small">Gọi cửa hàng để được tư vấn kích cỡ và kiểm tra lịch trống.</div></div><a class="btn" href="tel:0901000001"><i class="fa-solid fa-phone me-2"></i>0901 000 001</a></div>' +
      '<div class="f-top"><div class="row g-4">' +
      '<div class="col-lg-4"><a class="brand mb-2" href="' +
      r +
      'index.html"><img src="' +
      r +
      'assets/img/logo.svg" alt=""><span>Huang<b>Style</b></span></a>' +
      '<ul class="contact list-unstyled mt-3 mb-0"><li><i class="fa-solid fa-location-dot"></i><span>Đại Đồng, Hưng Yên</span></li><li><i class="fa-solid fa-phone"></i><a href="tel:0901000001">0901 000 001</a></li><li><i class="fa-solid fa-envelope"></i><a href="mailto:hotro@huangstyle.vn">hotro@huangstyle.vn</a></li><li><i class="fa-solid fa-clock"></i><span>8:00 – 21:00 hằng ngày, kể cả lễ Tết</span></li></ul>' +
      '<div class="social"><a href="#" aria-label="Facebook"><i class="fa-brands fa-facebook-f"></i></a><a href="#" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a><a href="#" aria-label="TikTok"><i class="fa-brands fa-tiktok"></i></a><a href="#" aria-label="Zalo"><i class="fa-solid fa-comment-dots"></i></a></div></div>' +
      '<div class="col-6 col-lg-3"><h5>Danh mục</h5><ul class="list-unstyled">' +
      cats +
      '</ul></div>' +
      '<div class="col-6 col-lg-3"><h5>Hướng dẫn thuê</h5><ul class="list-unstyled">' +
      lk('chinh-sach.html#cach-thue', 'Cách thuê trang phục') +
      lk('chinh-sach.html#bang-gia', 'Bảng giá và cách tính tiền') +
      lk('chinh-sach.html#dat-coc', 'Đặt cọc') +
      lk('chinh-sach.html#huy-don', 'Hủy đơn và hoàn cọc') +
      lk('chinh-sach.html#tra-do', 'Trả đồ và phí trả muộn') +
      lk('chinh-sach.html#chon-size', 'Hướng dẫn chọn size') +
      '</ul></div>' +
      '<div class="col-lg-2"><h5>Tài khoản</h5><ul class="list-unstyled">' +
      lk('dang-nhap.html', 'Đăng nhập') +
      lk('dang-ky.html', 'Đăng ký') +
      lk('don-cua-toi.html', 'Đơn thuê của tôi') +
      '</ul>' +
      '<h5 class="mt-3">Thanh toán</h5><div class="pay"><span><i class="fa-solid fa-qrcode"></i>Chuyển khoản QR</span><span><i class="fa-solid fa-money-bill-wave"></i>Tiền mặt khi nhận</span></div></div>' +
      '</div></div>' +
      '<div class="copy"><span>© 2026 HuangStyle. Bảo lưu mọi quyền.</span><span><a href="' +
      r +
      'chinh-sach.html">Chính sách thuê</a> · <a href="' +
      r +
      'chinh-sach.html#lien-he">Liên hệ</a></span></div></div></footer>'
    );
  };

  // Khởi động trang khách: đợi dữ liệu, chèn menu và chân trang, rồi chạy hàm fn của trang
  ui.boot = function (active, fn) {
    $(function () {
      HS.ready(function () {
        $('#hdr').html(ui.header(active));
        $('#ftr').html(ui.footer());
        // Đăng xuất
        $('#btnLogout').on('click', function () {
          var cu = HS.auth.current();
          HS.auth.logout();
          location.href = HS.root + (cu && !cu.maKH ? 'admin/dang-nhap.html' : 'index.html');
        });
        fn && fn();
      });
    });
  };
  /* Bắt buộc đăng nhập khách hàng. Trả về user hoặc null (đã chuyển trang). */
  ui.needCustomer = function () {
    var u = HS.auth.current();
    if (!u) {
      location.href =
        HS.root + 'dang-nhap.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
      return null;
    }
    if (!u.maKH) {
      location.href = HS.root + 'admin/index.html';
      return null;
    }
    return u;
  };


  /* ----- Thẻ trang phục (nhãn giá treo) -----
     Thẻ mẫu ẩn nằm trong HTML của trang: <div id="tplCard" class="d-none">. Hàm này dùng .clone() của jQuery
     để nhân bản thẻ mẫu rồi điền dữ liệu. */
  ui.card = function (tp, tplId) {
    var $c = $('#' + (tplId || 'tplCard')).children().first().clone();
    $c.find('.img-main').attr({ src: ui.img(tp, 1), alt: tp.tenTP });
    $c.find('.tagcat').text(tp.danhMuc);
    $c.find('.ten').text(tp.tenTP).attr('href', HS.root + 'chi-tiet.html?id=' + tp.maTP);
    var $mau = $c.find('.sizes span').first();
    tp.kichCo.forEach(function (s) {
      $mau.clone().text(s).appendTo($c.find('.sizes'));
    });
    $mau.remove();
    $c.find('.gia').text(HS.money(tp.giaThueNgay));
    return $c;
  };

  /* ----- Lịch chọn ngày ----- */
  var MN = [
    'Tháng 1',
    'Tháng 2',
    'Tháng 3',
    'Tháng 4',
    'Tháng 5',
    'Tháng 6',
    'Tháng 7',
    'Tháng 8',
    'Tháng 9',
    'Tháng 10',
    'Tháng 11',
    'Tháng 12'
  ];
  /* Lịch chọn ngày. Trang có sẵn: <div id="cal"> chứa .cal-months, chú thích và .cal-msg,
     cùng các thẻ mẫu ẩn #tplCalMonth, #tplCalDay, #tplCalBlank. */
  ui.Calendar = function ($box, opt) {
    var R_ = HS.rules,
      self = {},
      tp = opt.tp,
      nhan = opt.nhan || null,
      tra = opt.tra || null;
    var base = D.parse(D.iso(D.today()));
    base.setDate(1);
    var lastMonth = D.parse(D.add(R_.maxDate(), 0));
    lastMonth.setDate(1);
    var show = new Date(base);
    if (nhan) {
      show = D.parse(nhan);
      show.setDate(1);
    }
    function mau(id) {
      return $('#' + id).children().first().clone(); // nhân bản thẻ mẫu ẩn
    }
    // Vẽ một tháng của lịch: ô trống đầu tháng rồi các ngày
    function addMonth(first, usage) {
      var y = first.getFullYear(),
        m = first.getMonth(),
        days = new Date(y, m + 1, 0).getDate(),
        lead = (first.getDay() + 6) % 7;
      var $m = mau('tplCalMonth');
      $m.find('.mname').text(MN[m] + ' ' + y);
      var $grid = $m.find('.cal-grid');
      for (var i = 0; i < lead; i++) $grid.append(mau('tplCalBlank'));
      for (var dd = 1; dd <= days; dd++) {
        var s = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0'),
          cls = 'cal-day',
          off = false,
          full = false;
        if (s < R_.minDate() || s > R_.maxDate()) {
          cls += ' off';
          off = true;
        } else if (usage[s] >= tp.soBo) {
          cls += ' full';
          full = true;
        } else cls += ' ok';
        if (s === D.iso(D.today())) cls += ' today';
        if (nhan && s === nhan) cls += ' start';
        if (tra && s === tra) cls += ' end';
        if (nhan && tra && s > nhan && s < tra) cls += ' in';
        var tinhTrang = ', còn trống';
        if (full) tinhTrang = ', đã hết';
        else if (off) tinhTrang = ', không đặt được';
        var lab = D.dow(s) + ' ' + D.fmt(s) + tinhTrang;
        var $d = mau('tplCalDay');
        $d.attr({ class: cls, 'data-d': s, 'aria-label': lab }).text(dd);
        if (off) $d.prop('disabled', true);
        else if (full) $d.attr('aria-disabled', 'true');
        $grid.append($d);
      }
      $box.find('.cal-months').append($m);
    }
    // Vẽ lại lịch hai tháng và tô màu khoảng ngày đang chọn
    function render() {
      var second = new Date(show.getFullYear(), show.getMonth() + 1, 1),
        end = new Date(second.getFullYear(), second.getMonth() + 1, 0);
      var usage = R_.usage(tp, D.iso(show), D.iso(end), opt.excludeMaDon);
      $box.find('.cal-months').empty();
      addMonth(show, usage);
      addMonth(second, usage);
      $box.find('.cal-msg').attr('class', 'cal-msg small mt-2').text('');
      $box
        .find('.prev')
        .prop('disabled', show <= base)
        .on('click', function () {
          show.setMonth(show.getMonth() - 1);
          render();
        });
      $box
        .find('.next')
        .prop('disabled', show >= lastMonth)
        .on('click', function () {
          show.setMonth(show.getMonth() + 1);
          render();
        });
      $box.find('.cal-day[data-d]').on('click', function () {
        pick($(this).data('d'));
      });
    }
    // Dòng thông báo dưới lịch (còn trống, đã hết, lỗi ngày)
    function msg(t, cls) {
      $box
        .find('.cal-msg')
        .attr('class', 'cal-msg small mt-2 ' + (cls || 'text-danger'))
        .text(t || '');
    }
    // Xử lý khi bấm một ngày: lần đầu chọn ngày nhận, lần sau chọn ngày trả
    function pick(s) {
      var tpFull = R_.usage(tp, s, s, opt.excludeMaDon)[s] >= tp.soBo;
      if (tpFull) {
        msg('Trang phục đã hết vào ngày này');
        return;
      }
      if (!nhan || (nhan && tra) || s < nhan) {
        nhan = s;
        tra = null;
        render();
        msg('Chọn tiếp ngày trả (tối đa ' + R_.MAX_DAYS + ' ngày)', 'text-muted2');
        opt.onChange && opt.onChange(nhan, null);
        return;
      }
      var c = R_.check(tp, nhan, s, opt.excludeMaDon);
      if (!c.ok) {
        msg(c.msg);
        return;
      }
      tra = s;
      render();
      opt.onChange && opt.onChange(nhan, tra);
    }
    // Đặt khoảng ngày từ bên ngoài
    self.set = function (n, t) {
      nhan = n;
      tra = t;
      if (n) {
        show = D.parse(n);
        show.setDate(1);
      }
      render();
    };
    // Lấy khoảng ngày đang chọn
    self.get = function () {
      return { nhan: nhan, tra: tra };
    };
    render();
    return self;
  };
})(jQuery);