/* Lớp dữ liệu: localStorage + nạp JSON bằng Ajax (jQuery).
   - Lần đầu mở web: nạp 12 tệp JSON trong thư mục data bằng $.getJSON rồi lưu vào localStorage.
   - Những lần sau: đọc thẳng từ localStorage (dữ liệu khách vừa đặt, admin vừa sửa vẫn còn).*/
window.HS = window.HS || {};
(function ($) {
  var P = 'hs_'; // tiền tố tên khóa trong localStorage, ví dụ hs_trangphuc
  // Tên khóa lưu phiên đăng nhập (trang khách và trang quản trị lưu riêng)
  function SK() {
    return P + (/\/admin\/[^\/]*$/.test(location.pathname) ? 'session_admin' : 'session');
  }
  var NAMES = [
    'taikhoan',
    'khachhang',
    'nhanvien',
    'trangphuc',
    'nhacungcap',
    'phieunhap',
    'phieuxuat',
    'donthue',
    'datcoc',
    'giaohang',
    'huydon',
    'tratrangphuc'
  ];
  var mem = {};
  var cs = document.currentScript;
  // Đường dẫn tới thư mục gốc của website, lấy từ địa chỉ của chính tệp store.js.
  // Nhờ vậy trang khách (ở gốc) và trang quản trị (trong thư mục admin) đều tìm đúng thư mục data, assets.
  HS.root = cs ? cs.src.replace(/assets\/js\/store\.js.*$/, '') : '';

  // Đọc một khóa trong localStorage
  function lsGet(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return mem[k] || null;
    }
  }
  // Ghi một khóa vào localStorage
  function lsSet(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {
      mem[k] = v;
    }
  }
  // Xóa một khóa khỏi localStorage
  function lsDel(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {
      delete mem[k];
    }
  }

  var db = (HS.db = {
    // Lấy toàn bộ bản ghi của một bảng
    all: function (n) {
      try {
        return JSON.parse(lsGet(P + n) || '[]');
      } catch (e) {
        return [];
      }
    },
    // Ghi đè toàn bộ một bảng
    save: function (n, arr) {
      lsSet(P + n, JSON.stringify(arr));
    },
    // Tìm bản ghi đầu tiên có trường bằng giá trị cho trước
    find: function (n, key, val) {
      return (
        db.all(n).filter(function (x) {
          return x[key] === val;
        })[0] || null
      );
    },
    // Lọc các bản ghi thỏa điều kiện
    where: function (n, key, val) {
      return db.all(n).filter(function (x) {
        return x[key] === val;
      });
    },
    // Thêm một bản ghi vào bảng
    insert: function (n, obj) {
      var a = db.all(n);
      a.push(obj);
      db.save(n, a);
      return obj;
    },
    // Sửa một số trường của bản ghi có khóa bằng giá trị cho trước
    update: function (n, key, val, patch) {
      var a = db.all(n),
        r = null;
      a.forEach(function (x) {
        if (x[key] === val) {
          $.extend(x, patch);
          r = x;
        }
      });
      db.save(n, a);
      return r;
    },
    // Sinh mã mới: lấy số lớn nhất hiện có cộng 1, ví dụ TP54 thành TP55
    nextId: function (n, key, prefix, width) {
      var max = 0;
      db.all(n).forEach(function (x) {
        var m = parseInt(String(x[key]).replace(/\D/g, ''), 10);
        if (m > max) max = m;
      });
      return prefix + String(max + 1).padStart(width || 3, '0');
    }
  });
  HS.lsGet = lsGet;
  HS.lsSet = lsSet;
  HS.lsDel = lsDel;

  /* Quy đổi mốc "lệch ngày" trong dữ liệu mẫu thành ngày thật theo hôm nay. */
  function pad(n) {
    return String(n).padStart(2, '0');
  }
  // Đổi đối tượng Date thành chuỗi yyyy-mm-dd
  function isoDay(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  // Đổi Date thành chuỗi yyyy-mm-ddThh:mm:ss
  function isoDT(d) {
    return isoDay(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  // Dữ liệu mẫu ghi ngày dạng "lệch so với hôm nay"; hàm này đổi thành ngày thật
  function resolve(data) {
    var t = new Date();
    t.setHours(0, 0, 0, 0);
    // Ngày hôm nay cộng n ngày
    function off(n) {
      var d = new Date(t);
      d.setDate(d.getDate() + n);
      return isoDay(d);
    }
    data.donthue.forEach(function (d) {
      d.ngayDat = off(d._off[0]);
      d.ngayNhan = off(d._off[1]);
      d.ngayTra = off(d._off[2]);
      delete d._off;
    });
    data.datcoc.forEach(function (c) {
      c.hanDatCoc =
        c._hanGio === null || c._hanGio === undefined ? null : isoDT(new Date(Date.now() + c._hanGio * 3600000));
      delete c._hanGio;
    });
    data.huydon.forEach(function (h) {
      h.ngayHuy = off(h._ngay);
      delete h._ngay;
    });
    data.tratrangphuc.forEach(function (x) {
      x.ngayTraThucTe = off(x._ngay);
      delete x._ngay;
    });
    return data;
  }

  /* Nạp 12 tệp JSON bằng Ajax. Mỗi tệp nạp xong thì tăng biến đếm,
     khi đã đủ 12 tệp mới gọi hàm xong(data). */
  function napDuLieuMau(xong) {
    var data = {},
      daNap = 0;
    NAMES.forEach(function (ten) {
      $.getJSON(HS.root + 'data/' + ten + '.json')
        .done(function (ds) {
          data[ten] = ds;
          daNap++;
          if (daNap === NAMES.length) xong(data);
        })
        .fail(function () {
          alert('Không đọc được tệp data/' + ten + '.json. Hãy mở website bằng Live Server (Go Live).');
        });
    });
  }

  /* Kiểm tra localStorage đã có đủ 12 bảng dữ liệu chưa. */
  function daCoDuLieu() {
    return NAMES.every(function (ten) {
      return lsGet(P + ten) !== null;
    });
  }

  /* Mọi trang gọi HS.ready(function () { ... }) để chắc chắn dữ liệu đã sẵn sàng rồi mới chạy.
     - Đã có dữ liệu trong localStorage: chạy luôn.
     - Chưa có: nạp JSON bằng Ajax, đổi các mốc ngày mẫu thành ngày thật, lưu vào localStorage rồi mới chạy.
     Trước khi chạy trang, HS.rules.sweep() tự hủy đơn quá hạn đặt cọc và chuyển đơn trả muộn sang "Quá hạn". */
  HS.ready = function (chayTrang) {
    if (daCoDuLieu()) {
      HS.rules.sweep();
      chayTrang();
      return;
    }
    napDuLieuMau(function (data) {
      data = resolve(data);
      NAMES.forEach(function (ten) {
        db.save(ten, data[ten]);
      });
      HS.rules.sweep();
      chayTrang();
    });
  };

  /* ---------- Tài khoản ---------- */
  /* Băm mật khẩu: biến "tên đăng nhập + mật khẩu" thành một mã 8 ký tự (thuật toán FNV-1a).
     Dữ liệu chỉ lưu mã băm, không lưu mật khẩu gốc. Khi đăng nhập, băm mật khẩu vừa nhập rồi so với mã đã lưu. */
  HS.hash = function (user, pw) {
    var s = 'hs$' + user + '$' + pw,
      h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
  };
  HS.auth = {
    // Tài khoản đang đăng nhập (null nếu chưa đăng nhập)
    current: function () {
      var s;
      try {
        s = JSON.parse(lsGet(SK()) || 'null');
      } catch (e) {
        s = null;
      }
      if (!s) return null;
      var tk = db.find('taikhoan', 'maTK', s.maTK);
      if (!tk || tk.trangThai !== 'Hoạt động') {
        lsDel(SK());
        return null;
      }
      var u = { maTK: tk.maTK, tenDangNhap: tk.tenDangNhap, vaiTro: tk.vaiTro, hoTen: tk.tenDangNhap };
      if (tk.vaiTro === 'Khách hàng') {
        var kh = db.find('khachhang', 'maTK', tk.maTK);
        if (kh) {
          u.maKH = kh.maKH;
          u.hoTen = kh.hoTen;
          u.soDienThoai = kh.soDienThoai;
          u.biHanChe = kh.biHanChe;
          u.lyDoHanChe = kh.lyDoHanChe;
        }
      } else {
        var nv = db.find('nhanvien', 'maTK', tk.maTK);
        if (nv) u.hoTen = nv.hoTen;
      }
      return u;
    },
    /* scope: 'khach' (cổng khách hàng) hoặc 'admin' (cổng quản trị: nhân viên, chủ cửa hàng) */
    login: function (user, pw, scope) {
      var tk = db.all('taikhoan').filter(function (x) {
        return x.tenDangNhap.toLowerCase() === String(user).trim().toLowerCase();
      })[0];
      if (!tk || tk.matKhau !== HS.hash(tk.tenDangNhap, pw))
        return { ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu' };
      if (scope && (scope === 'admin') === (tk.vaiTro === 'Khách hàng'))
        return { ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu' };
      if (tk.trangThai !== 'Hoạt động') return { ok: false, msg: 'Tài khoản đã bị khóa, hãy liên hệ cửa hàng' };
      lsSet(SK(), JSON.stringify({ maTK: tk.maTK }));
      return { ok: true, vaiTro: tk.vaiTro };
    },
    // Đăng xuất: xóa phiên đăng nhập
    logout: function () {
      lsDel(SK());
    },
    // Đăng ký: kiểm tra từng ô, hợp lệ thì tạo tài khoản và khách hàng mới
    register: function (f) {
      var e = {};
      ['hoTen', 'soDienThoai', 'tenDangNhap', 'matKhau', 'nhapLai'].forEach(function (k) {
        if (!String(f[k] || '').trim()) e[k] = 'Vui lòng nhập đầy đủ thông tin';
      });
      if (!e.soDienThoai && !/^(0|\+84)\d{9}$/.test(f.soDienThoai.trim())) e.soDienThoai = 'Số điện thoại không hợp lệ';
      if (!e.tenDangNhap && !/^[A-Za-z0-9_.]{4,20}$/.test(f.tenDangNhap.trim()))
        e.tenDangNhap = 'Tên đăng nhập gồm 4–20 ký tự chữ, số, dấu _ hoặc .';
      if (!e.matKhau && f.matKhau.length < 6) e.matKhau = 'Mật khẩu cần ít nhất 6 ký tự';
      if (!e.nhapLai && f.matKhau !== f.nhapLai) e.nhapLai = 'Mật khẩu nhập lại không khớp';
      if (
        !e.tenDangNhap &&
        db.all('taikhoan').some(function (x) {
          return x.tenDangNhap.toLowerCase() === f.tenDangNhap.trim().toLowerCase();
        })
      )
        e.tenDangNhap = 'Tên đăng nhập đã được sử dụng';
      if (
        !e.soDienThoai &&
        db.all('khachhang').some(function (x) {
          return x.soDienThoai === f.soDienThoai.trim();
        })
      )
        e.soDienThoai = 'Số điện thoại đã được đăng ký cho tài khoản khác';
      if (Object.keys(e).length) return { ok: false, errors: e };
      var u = f.tenDangNhap.trim(),
        maTK = db.nextId('taikhoan', 'maTK', 'TK', 2),
        maKH = db.nextId('khachhang', 'maKH', 'KH', 2);
      db.insert('taikhoan', {
        maTK: maTK,
        tenDangNhap: u,
        matKhau: HS.hash(u, f.matKhau),
        vaiTro: 'Khách hàng',
        trangThai: 'Hoạt động'
      });
      db.insert('khachhang', {
        maKH: maKH,
        maTK: maTK,
        hoTen: f.hoTen.trim(),
        soDienThoai: f.soDienThoai.trim(),
        ghiChu: '',
        biHanChe: false,
        lyDoHanChe: ''
      });
      return { ok: true };
    }
  };

  /* ---------- Giỏ thuê: mỗi khách một giỏ, lưu trong localStorage ----------
     Mỗi mục: { maTP, kichCo, ngayNhan, ngayTra }. Khi đặt, mỗi mục tạo một đơn riêng. */
  HS.cart = {
    // Tên khóa giỏ thuê của khách đang đăng nhập
    key: function () {
      var u = HS.auth.current();
      return u && u.maKH ? P + 'cart_' + u.maKH : null;
    },
    // Lấy toàn bộ bản ghi của một bảng
    all: function () {
      var k = HS.cart.key();
      if (!k) return [];
      try {
        return JSON.parse(lsGet(k) || '[]');
      } catch (e) {
        return [];
      }
    },
    // Ghi đè toàn bộ một bảng
    save: function (arr) {
      var k = HS.cart.key();
      if (k) lsSet(k, JSON.stringify(arr));
    },
    // Số bộ trong giỏ
    count: function () {
      return HS.cart.all().length;
    },
    /* Cùng một bộ mà ngày thuê trùng hoặc sát nhau (kể cả ngày đệm) thì không thêm lần nữa. */
    add: function (it) {
      if (!HS.cart.key()) return { ok: false, msg: 'Bạn cần đăng nhập bằng tài khoản khách hàng' };
      var a = HS.cart.all(),
        D = HS.d;
      var dup = a.some(function (x) {
        return x.maTP === it.maTP && x.ngayNhan <= D.add(it.ngayTra, 1) && it.ngayNhan <= D.add(x.ngayTra, 1);
      });
      if (dup) return { ok: false, msg: 'Bộ này đã có trong giỏ với ngày thuê trùng nhau' };
      a.push({ maTP: it.maTP, kichCo: it.kichCo, ngayNhan: it.ngayNhan, ngayTra: it.ngayTra });
      HS.cart.save(a);
      return { ok: true, msg: 'Đã thêm vào giỏ thuê' };
    },
    // Bỏ một bộ khỏi giỏ
    remove: function (i) {
      var a = HS.cart.all();
      a.splice(i, 1);
      HS.cart.save(a);
    }
  };
})(jQuery);