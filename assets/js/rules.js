/* Quy tắc nghiệp vụ: ngày, tính tiền, kiểm tra còn trống, đặt thuê, hủy đơn, dọn đơn quá hạn. */
window.HS = window.HS || {};
(function ($) {
  var DAY = 86400000;
  // Thêm số 0 phía trước cho đủ 2 chữ số
  function pad(n) {
    return String(n).padStart(2, '0');
  }
  var d = (HS.d = {
    // Date thành chuỗi yyyy-mm-dd
    iso: function (x) {
      return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
    },
    // Chuỗi yyyy-mm-dd thành Date
    parse: function (s) {
      var p = String(s).slice(0, 10).split('-');
      return new Date(+p[0], +p[1] - 1, +p[2]);
    },
    // Ngày hôm nay (0 giờ)
    today: function () {
      var t = new Date();
      t.setHours(0, 0, 0, 0);
      return t;
    },
    // Cộng n ngày vào một ngày
    add: function (s, n) {
      var x = d.parse(s);
      x.setDate(x.getDate() + n);
      return d.iso(x);
    },
    // Số ngày từ ngày a đến ngày b
    diff: function (a, b) {
      return Math.round((d.parse(b) - d.parse(a)) / DAY);
    }, // b - a (ngày)
    // Hiển thị ngày dạng dd/mm/yyyy
    fmt: function (s) {
      if (!s) return '';
      var p = String(s).slice(0, 10).split('-');
      return p[2] + '/' + p[1] + '/' + p[0];
    },
    // Hiển thị ngày giờ dạng dd/mm/yyyy hh:mm
    fmtDT: function (s) {
      if (!s) return '';
      var x = new Date(s);
      return pad(x.getHours()) + ':' + pad(x.getMinutes()) + ' ' + d.fmt(d.iso(x));
    },
    // Tên thứ trong tuần
    dow: function (s) {
      return ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][d.parse(s).getDay()];
    }
  });
  // Định dạng tiền Việt, ví dụ 180000 thành 180.000đ
  HS.money = function (n) {
    return (Math.round(n) || 0).toLocaleString('vi-VN') + 'đ';
  };

  var R = (HS.rules = {
    MAX_DAYS: 7,
    MAX_AHEAD: 60,
    PHI_GIAO: 30000,
    COC_RATE: 0.3,
    FULL_DAYS: 3,
    DISCOUNT: 0.7,
    LATE_RATE: 0.5,
    COC_HOURS: 24,
    TT: ['Chờ xác nhận', 'Đã xác nhận', 'Đã đặt cọc', 'Đang thuê', 'Quá hạn', 'Đã trả', 'Hoàn tất', 'Đã hủy'],
    HOLD: ['Chờ xác nhận', 'Đã xác nhận', 'Đã đặt cọc', 'Đang thuê', 'Quá hạn'],
    CANCELABLE: ['Chờ xác nhận', 'Đã xác nhận', 'Đã đặt cọc'],
    CLS: {
      'Chờ xác nhận': 'st-cho',
      'Đã xác nhận': 'st-xn',
      'Đã đặt cọc': 'st-coc',
      'Đang thuê': 'st-thue',
      'Quá hạn': 'st-qua',
      'Đã trả': 'st-tra',
      'Hoàn tất': 'st-xong',
      'Đã hủy': 'st-huy'
    },
    // Ngày nhận sớm nhất: ngày mai
    minDate: function () {
      return d.add(d.iso(d.today()), 1);
    },
    // Ngày nhận muộn nhất: hôm nay + 60 ngày
    maxDate: function () {
      return d.add(d.iso(d.today()), R.MAX_AHEAD);
    },

    /* Số ngày thuê tính cả ngày nhận và ngày trả. */
    soNgay: function (nhan, tra) {
      return d.diff(nhan, tra) + 1;
    },
    // Tiền thuê: 3 ngày đầu đủ giá, từ ngày thứ 4 tính 70%
    tienThue: function (tp, n) {
      return (
        Math.round((tp.giaThueNgay * (Math.min(n, R.FULL_DAYS) + R.DISCOUNT * Math.max(0, n - R.FULL_DAYS))) / 1000) *
        1000
      );
    },
    // Tiền cọc: 30% giá trị bộ đồ
    tienCoc: function (tp) {
      return Math.round((tp.giaTriBoDo * R.COC_RATE) / 1000) * 1000;
    },
    // Chi tiết các khoản tiền của một lần thuê (dùng cho khung tóm tắt)
    breakdown: function (tp, nhan, tra, giao) {
      var n = R.soNgay(nhan, tra),
        thue = R.tienThue(tp, n),
        phi = giao ? R.PHI_GIAO : 0;
      return {
        soNgay: n,
        tienThue: thue,
        phiGiao: phi,
        tienCoc: R.tienCoc(tp),
        phaiTra: thue + phi,
        ngayDu: Math.min(n, R.FULL_DAYS),
        ngayGiam: Math.max(0, n - R.FULL_DAYS)
      };
    },

    /* ----- Kiểm tra ngày ----- */
    validateDates: function (nhan, tra) {
      if (!nhan || !tra) return 'Vui lòng chọn ngày nhận và ngày trả';
      if (tra < nhan) return 'Ngày trả phải sau hoặc cùng ngày nhận';
      if (nhan < R.minDate()) return 'Ngày nhận phải từ ngày mai trở đi';
      if (nhan > R.maxDate() || tra > d.add(R.maxDate(), R.MAX_DAYS))
        return 'Chỉ nhận đặt trước tối đa ' + R.MAX_AHEAD + ' ngày';
      if (R.soNgay(nhan, tra) > R.MAX_DAYS) return 'Thời gian thuê tối đa ' + R.MAX_DAYS + ' ngày';
      return null;
    },
    /* Khoảng bị chiếm của một đơn: từ ngày nhận đến 1 ngày sau ngày trả (ngày đệm để giặt, kiểm tra). */
    occ: function (o) {
      var end = o.ngayTra;
      if (o.trangThai === 'Quá hạn' && d.iso(d.today()) > end) end = d.iso(d.today());
      return [o.ngayNhan, d.add(end, 1)];
    },
    // Các đơn đang giữ chỗ một trang phục
    holding: function (maTP, excludeMaDon) {
      return HS.db.where('donthue', 'maTP', maTP).filter(function (o) {
        return R.HOLD.indexOf(o.trangThai) >= 0 && o.maDon !== excludeMaDon;
      });
    },
    /* Cache tạm cho một lượt vẽ lịch. */
    usage: function (tp, from, to, excludeMaDon) {
      var map = {},
        list = R.holding(tp.maTP, excludeMaDon);
      for (var s = from; s <= to; s = d.add(s, 1)) {
        var c = 0;
        for (var i = 0; i < list.length; i++) {
          var r = R.occ(list[i]);
          if (s >= r[0] && s <= r[1]) c++;
        }
        map[s] = c;
      }
      return map;
    },
    // Trang phục còn bộ rảnh trong ngày đó không (true/false)
    freeOn: function (tp, day, excludeMaDon) {
      return R.usage(tp, day, day, excludeMaDon)[day] < tp.soBo;
    },
    /* Khoảng [nhan, tra] đặt được khi mọi ngày từ nhận đến trả + 1 ngày đệm còn bộ trống. */
    rangeFree: function (tp, nhan, tra, excludeMaDon) {
      var u = R.usage(tp, nhan, d.add(tra, 1), excludeMaDon);
      return Object.keys(u).every(function (k) {
        return u[k] < tp.soBo;
      });
    },
    /* Trang phục có trống trong khoảng ngày (dùng cho lọc theo ngày). */
    availableIn: function (tp, nhan, tra) {
      return tp.trangThai === 'Đang cho thuê' && R.rangeFree(tp, nhan, tra);
    },
    /* Ngày hết bộ trong tháng cho khoảng hiển thị lịch. */
    check: function (tp, nhan, tra, excludeMaDon) {
      var m = R.validateDates(nhan, tra);
      if (m) return { ok: false, msg: m };
      if (!R.rangeFree(tp, nhan, tra, excludeMaDon))
        return { ok: false, msg: 'Trang phục đã hết trong khoảng ngày này' };
      return { ok: true };
    },

    /* ----- Đặt thuê ----- */
    createOrder: function (p) {
      var u = HS.auth.current();
      if (!u || !u.maKH) return { ok: false, msg: 'Bạn cần đăng nhập bằng tài khoản khách hàng' };
      if (u.biHanChe) return { ok: false, msg: 'Tài khoản của bạn đang bị hạn chế thuê' };
      var tp = HS.db.find('trangphuc', 'maTP', p.maTP);
      if (!tp || tp.trangThai !== 'Đang cho thuê')
        return { ok: false, msg: 'Trang phục không còn cho thuê', field: 'tp' };
      if (!p.kichCo || tp.kichCo.indexOf(p.kichCo) < 0)
        return { ok: false, msg: 'Vui lòng chọn kích cỡ', field: 'size' };
      var c = R.check(tp, p.ngayNhan, p.ngayTra);
      if (!c.ok) return { ok: false, msg: c.msg, field: 'date' };
      var giao = p.hinhThucNhan === 'Giao tận nơi';
      if (giao) {
        if (!String(p.diaChiGiao || '').trim())
          return { ok: false, msg: 'Vui lòng nhập địa chỉ giao hàng', field: 'dc' };
        if (!/^(0|\+84)\d{9}$/.test(String(p.soDienThoaiNhan || '').trim()))
          return { ok: false, msg: 'Số điện thoại người nhận không hợp lệ', field: 'sdt' };
      }
      var b = R.breakdown(tp, p.ngayNhan, p.ngayTra, giao),
        ma = HS.db.nextId('donthue', 'maDon', 'D', 3);
      var don = {
        maDon: ma,
        maKH: u.maKH,
        maTP: tp.maTP,
        kichCo: p.kichCo,
        ngayDat: d.iso(d.today()),
        ngayNhan: p.ngayNhan,
        ngayTra: p.ngayTra,
        hinhThucNhan: giao ? 'Giao tận nơi' : 'Nhận tại cửa hàng',
        tienThue: b.tienThue,
        trangThai: 'Chờ xác nhận',
        maTKXuLy: null,
        ghiChuNoiBo: ''
      };
      HS.db.insert('donthue', don);
      HS.db.insert('datcoc', {
        maDC: 'DC' + ma.slice(1),
        maDon: ma,
        tienCoc: b.tienCoc,
        hanDatCoc: null,
        daBaoChuyenCoc: false,
        tienHoanCoc: 0
      });
      if (giao)
        HS.db.insert('giaohang', {
          maGH: 'GH' + ma.slice(1),
          maDon: ma,
          diaChiGiao: p.diaChiGiao.trim(),
          soDienThoaiNhan: p.soDienThoaiNhan.trim(),
          phiGiao: R.PHI_GIAO
        });
      return { ok: true, don: don };
    },

    full: function (o) {
      return $.extend({}, o, {
        tp: HS.db.find('trangphuc', 'maTP', o.maTP),
        coc: HS.db.find('datcoc', 'maDon', o.maDon),
        giao: HS.db.find('giaohang', 'maDon', o.maDon),
        huy: HS.db.find('huydon', 'maDon', o.maDon),
        tra: HS.db.find('tratrangphuc', 'maDon', o.maDon)
      });
    },
    // Các đơn của khách đang đăng nhập
    myOrders: function (maKH) {
      return HS.db
        .where('donthue', 'maKH', maKH)
        .map(R.full)
        .sort(function (a, b) {
          return a.maDon < b.maDon ? 1 : -1;
        });
    },
    // Số ngày thuê của một đơn
    soNgayDon: function (o) {
      return R.soNgay(o.ngayNhan, o.ngayTra);
    },
    // Phí giao: 30.000đ nếu giao tận nơi
    phiGiao: function (o) {
      return o.giao ? o.giao.phiGiao : 0;
    },
    // Đơn đã đặt cọc chưa
    daCoc: function (o) {
      return (
        o.trangThai === 'Đã đặt cọc' ||
        o.trangThai === 'Đang thuê' ||
        o.trangThai === 'Quá hạn' ||
        o.trangThai === 'Đã trả' ||
        o.trangThai === 'Hoàn tất' ||
        (o.trangThai === 'Đã xác nhận' && o.coc && o.coc.daBaoChuyenCoc)
      );
    },
    // Số ngày trả muộn và phí trả muộn (50% giá thuê mỗi ngày muộn)
    lateInfo: function (o) {
      var today = d.iso(d.today());
      var n = Math.max(0, d.diff(o.ngayTra, o.tra ? d.iso(d.parse(o.tra.ngayTraThucTe)) : today));
      return { days: n, fee: Math.round((n * R.LATE_RATE * o.tp.giaThueNgay) / 1000) * 1000 };
    },
    /* Hoàn cọc khi khách hủy: ≥3 ngày trước ngày nhận hoàn 100%, 1–2 ngày hoàn 50%, trong ngày không hoàn. */
    refund: function (o) {
      var before = d.diff(d.iso(d.today()), o.ngayNhan), // số ngày còn lại đến ngày nhận
        rate = 0;
      if (before >= 3) rate = 1; // hủy trước từ 3 ngày: hoàn 100%
      else if (before >= 1) rate = 0.5; // hủy trước 1–2 ngày: hoàn 50%
      var paid = o.trangThai === 'Đã đặt cọc' || (o.trangThai === 'Đã xác nhận' && o.coc && o.coc.daBaoChuyenCoc);
      var coc = o.coc ? o.coc.tienCoc : 0;
      return {
        before: before,
        rate: rate,
        paid: paid,
        coc: coc,
        amount: paid ? Math.round((coc * rate) / 1000) * 1000 : 0
      };
    },
    // Khách hủy đơn: kiểm tra trạng thái, đổi sang Đã hủy, tính tiền hoàn cọc
    cancelByCustomer: function (maDon, ly) {
      var u = HS.auth.current(),
        o = HS.db.find('donthue', 'maDon', maDon);
      if (!u || !o || o.maKH !== u.maKH) return { ok: false, msg: 'Không tìm thấy đơn thuê' };
      if (R.CANCELABLE.indexOf(o.trangThai) < 0)
        return { ok: false, msg: 'Đơn ở trạng thái "' + o.trangThai + '" không thể hủy' };
      var rf = R.refund(R.full(o));
      HS.db.update('donthue', 'maDon', maDon, { trangThai: 'Đã hủy' });
      HS.db.update('datcoc', 'maDon', maDon, { tienHoanCoc: rf.amount });
      HS.db.insert('huydon', {
        maHuy: 'H' + maDon.slice(1),
        maDon: maDon,
        ngayHuy: d.iso(d.today()),
        benHuy: 'Khách hàng',
        lyDoHuy: ly || 'Không nêu lý do'
      });
      return { ok: true, refund: rf };
    },
    // Khách báo đã chuyển tiền cọc
    reportPaid: function (maDon) {
      var o = HS.db.find('donthue', 'maDon', maDon);
      HS.db.update('datcoc', 'maDon', maDon, { daBaoChuyenCoc: true });
      return o;
    },

    /* Dọn đơn: tự hủy đơn quá 24h chưa đặt cọc; đơn đang thuê quá ngày trả chuyển sang Quá hạn. */
    sweep: function () {
      var now = Date.now(),
        today = d.iso(d.today()),
        changed = 0;
      HS.db.all('donthue').forEach(function (o) {
        if (o.trangThai === 'Đã xác nhận') {
          var c = HS.db.find('datcoc', 'maDon', o.maDon);
          if (c && c.hanDatCoc && !c.daBaoChuyenCoc && new Date(c.hanDatCoc).getTime() < now) {
            HS.db.update('donthue', 'maDon', o.maDon, { trangThai: 'Đã hủy' });
            if (!HS.db.find('huydon', 'maDon', o.maDon))
              HS.db.insert('huydon', {
                maHuy: 'H' + o.maDon.slice(1),
                maDon: o.maDon,
                ngayHuy: today,
                benHuy: 'Hệ thống',
                lyDoHuy: 'Quá hạn đặt cọc'
              });
            changed++;
          }
        } else if (o.trangThai === 'Đang thuê' && o.ngayTra < today) {
          HS.db.update('donthue', 'maDon', o.maDon, { trangThai: 'Quá hạn' });
          changed++;
        }
      });
      return changed;
    }
  });
})(jQuery);