/* Quản lý đơn thuê (UC02–UC10): tìm kiếm, xác nhận đơn và cọc, giao, nhận trả, phí trả muộn, hư hỏng, hủy đơn, hoàn cọc, ghi chú.
   Giao diện (bảng, hộp thoại) nằm hết trong admin/don-thue.html; file này chỉ lấy dữ liệu, điền chữ và xử lý sự kiện. */
HS.adm.boot({
  active: 'don-thue',
  roles: null,
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u, $p) {
    var A = HS.adm,
      D = HS.d,
      R = HS.rules,
      db = HS.db,
      cur = null; // đơn đang được xử lý trong hộp thoại (đã gộp đủ thông tin bằng R.full)

    // Thêm số 0 phía trước cho đủ 2 chữ số
    function p2(n) {
      return String(n).padStart(2, '0');
    }
    // Thời điểm hiện tại (cộng thêm ms nếu có) dạng yyyy-mm-ddThh:mm:ss
    function isoNow(addMs) {
      var x = new Date(Date.now() + (addMs || 0));
      return D.iso(x) + 'T' + p2(x.getHours()) + ':' + p2(x.getMinutes()) + ':' + p2(x.getSeconds());
    }
    // Ngày hôm nay dạng yyyy-mm-dd
    function today() {
      return D.iso(D.today());
    }
    // Đổi mã tài khoản thành tên người xử lý để hiển thị
    function nameOfTK(maTK) {
      if (!maTK) return 'Chưa có';
      var nv = db.find('nhanvien', 'maTK', maTK),
        tk = db.find('taikhoan', 'maTK', maTK);
      if (nv) return nv.hoTen; // ưu tiên tên nhân viên
      if (tk) return tk.tenDangNhap; // không có hồ sơ nhân viên thì lấy tên đăng nhập
      return maTK;
    }
    // Đơn đã xác nhận và khách đã báo chuyển tiền cọc chưa
    function daBaoCoc(o) {
      return o.coc && o.coc.daBaoChuyenCoc;
    }

    /* Việc tiếp theo của từng trạng thái, hiện ở cột "Việc cần làm" */
    function hint(o) {
      var t = today();
      switch (o.trangThai) {
        case 'Chờ xác nhận':
          return ['Xác nhận đơn', 'p-warn'];
        case 'Đã xác nhận':
          return daBaoCoc(o) ? ['Kiểm tra và xác nhận cọc', 'p-warn'] : ['Chờ khách chuyển cọc', 'p-mut'];
        case 'Đã đặt cọc':
          return o.ngayNhan <= t ? ['Giao trang phục', 'p-warn'] : ['Giao ngày ' + D.fmt(o.ngayNhan), 'p-info'];
        case 'Đang thuê':
          return o.ngayTra <= t ? ['Nhận trả hôm nay', 'p-warn'] : ['Khách trả ngày ' + D.fmt(o.ngayTra), 'p-info'];
        case 'Quá hạn':
          return ['Quá hạn ' + R.lateInfo(R.full(o)).days + ' ngày, nhận trả', 'p-bad'];
        case 'Đã trả':
          return ['Tất toán cọc', 'p-warn'];
        default:
          return ['', ''];
      }
    }
    // Đơn có việc nhân viên phải làm ngay không
    function needAction(o) {
      var h = hint(o);
      return h[1] === 'p-warn' || h[1] === 'p-bad';
    }

    /* ----- Danh sách + tìm kiếm (UC02) ----- */
    var st = { q: '', tt: HS.ui.param('tt') || '' };
    $('#tt').val(st.tt);

    // Lấy danh sách đơn theo ô tìm và bộ lọc rồi vẽ lại bảng
    function list() {
      var kh = {},
        tp = {};
      db.all('khachhang').forEach(function (k) {
        kh[k.maKH] = k;
      });
      db.all('trangphuc').forEach(function (t) {
        tp[t.maTP] = t;
      });
      var q = A.norm(st.q.trim());
      var l = db
        .all('donthue')
        .filter(function (o) {
          if (st.tt === '_viec') {
            if (!needAction(R.full(o))) return false;
          } else if (st.tt && o.trangThai !== st.tt) return false;
          if (q && A.norm(o.maDon).indexOf(q) < 0 && A.norm((kh[o.maKH] || {}).hoTen).indexOf(q) < 0) return false;
          return true;
        })
        .sort(function (a, b) {
          return a.maDon < b.maDon ? 1 : -1;
        });
      var mau = $('#tplRow');
      $('#rows').empty();
      l.forEach(function (o) {
        var h = hint(R.full(o)),
          $r = mau.children().first().clone();
        $r.find('.ma').text(o.maDon);
        $r.find('.kh').text((kh[o.maKH] || {}).hoTen || '');
        $r.find('.tp').text((tp[o.maTP] || {}).tenTP || '');
        $r.find('.size').text('(' + o.kichCo + ')');
        $r.find('.ngay').text(D.fmt(o.ngayNhan) + ' → ' + D.fmt(o.ngayTra));
        $r.find('.tien').text(HS.money(o.tienThue));
        HS.ui.setStatus($r.find('.status'), o.trangThai);
        if (h[0]) A.setPill($r.find('.pill'), h[0], h[1]);
        else $r.find('.pill').remove();
        $r.find('[data-id]').attr('data-id', o.maDon);
        $('#rows').append($r);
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
    // Nút "Xóa lọc": đưa các ô lọc về mặc định
    $('#clr').on('click', function () {
      st = { q: '', tt: '' };
      $('#q').val('');
      $('#tt').val('');
      list();
    });
    // Bấm "Xem và xử lý" ở một dòng thì mở hộp chi tiết của đơn đó
    $('#rows').on('click', '[data-id]', function () {
      detail($(this).attr('data-id'));
    });

    /* ----- Chi tiết đơn ----- */
    var $d = $('#mDetail');

    // Đóng hộp chi tiết rồi mới mở hộp khác (tránh hai hộp chồng nhau)
    function chuyen(mo) {
      $d.one('hidden.bs.modal', mo);
      A.close($d);
    }

    // Điền thông tin một đơn vào hộp chi tiết và chỉ hiện các nút hợp với trạng thái đơn
    function detail(maDon) {
      var o0 = db.find('donthue', 'maDon', maDon);
      if (!o0) {
        HS.ui.toast('Không tìm thấy đơn thuê', 'bad');
        return;
      }
      var o = R.full(o0),
        kh = db.find('khachhang', 'maKH', o.maKH) || {},
        n = R.soNgayDon(o),
        phi = R.phiGiao(o),
        coc = o.coc ? o.coc.tienCoc : 0;
      cur = o;

      $d.find('.modal-title').text('Đơn ' + o.maDon);
      HS.ui.setStatus($('#dStatus'), o.trangThai);
      $('#dKhach').text((kh.hoTen || '') + ' · ' + (kh.soDienThoai || ''));
      $('#dTp').text(o.tp.tenTP + ' (size ' + o.kichCo + ')');
      $('#dThoiGian').text(D.fmt(o.ngayNhan) + ' → ' + D.fmt(o.ngayTra) + ' (' + n + ' ngày)');
      $('#dHinhThuc').text(o.hinhThucNhan);
      $('#dGiao').toggleClass('d-none', !o.giao);
      if (o.giao) {
        $('#dDiaChi').text(o.giao.diaChiGiao);
        $('#dSdtNhan').text(o.giao.soDienThoaiNhan);
      }
      $('#dTienThue').text(HS.money(o.tienThue));
      $d.find('[data-r=phiGiao]').toggleClass('d-none', !phi);
      $('#dPhiGiao').text(HS.money(phi));

      // tiền cọc + nhãn nhỏ cạnh số tiền
      $('#dCoc').text(HS.money(coc));
      var cho = o.trangThai === 'Đã xác nhận';
      if (daBaoCoc(o) || R.daCoc(o)) {
        $('#dCocPill').removeClass('d-none');
        A.setPill($('#dCocPill .pill'), cho ? 'Khách báo đã chuyển, chờ xác nhận' : 'Đã nhận cọc', cho ? 'p-warn' : 'p-ok');
      } else if (cho) {
        $('#dCocPill').removeClass('d-none');
        A.setPill($('#dCocPill .pill'), 'Chờ khách chuyển', 'p-mut');
      } else $('#dCocPill').addClass('d-none');

      var coHan = !!(o.coc && o.coc.hanDatCoc && cho);
      $d.find('[data-r=han]').toggleClass('d-none', !coHan);
      if (coHan) $('#dHan').text(D.fmtDT(o.coc.hanDatCoc));
      $('#dNgayDat').text(D.fmt(o.ngayDat));
      $('#dNhanVien').text(nameOfTK(o.maTKXuLy));

      // thông tin hủy đơn
      $d.find('[data-r=huy]').toggleClass('d-none', !o.huy);
      $d.find('[data-r=hoanHuy]').toggleClass('d-none', !(o.huy && o.coc));
      if (o.huy) {
        $('#dBenHuy').text(o.huy.benHuy);
        $('#dNgayHuy').text(D.fmt(o.huy.ngayHuy));
        $('#dLyDo').text(o.huy.lyDoHuy);
        if (o.coc) $('#dHoanHuy').text(HS.money(o.coc.tienHoanCoc));
      }

      // thông tin trả đồ
      $d.find('[data-r=tra]').toggleClass('d-none', !o.tra);
      if (o.tra) {
        $('#dNgayTra').text(D.fmt(o.tra.ngayTraThucTe));
        $('#dPhiMuon').text(HS.money(o.tra.phiTraMuon));
        var khongHu = o.tra.mucHuHong === 'Không';
        $('#dHhKhong').toggleClass('d-none', !khongHu);
        $('#dHhCo').toggleClass('d-none', khongHu);
        if (!khongHu) {
          $('#dHhMuc').text(o.tra.mucHuHong);
          $('#dHhTien').text(HS.money(o.tra.tienPhatHuHong));
          $('#dHhMoTa').text(o.tra.moTaHuHong);
        }
        var hoan = coc - o.tra.phiTraMuon - o.tra.tienPhatHuHong,
          xong = o.trangThai === 'Hoàn tất';
        $('#dHoanTen').text(xong ? 'Đã hoàn cọc' : 'Cọc hoàn lại');
        if (hoan < 0) $('#dHoanGiaTri').text('Khách thanh toán thêm ' + HS.money(-hoan));
        else if (xong) $('#dHoanGiaTri').text(HS.money(o.coc.tienHoanCoc));
        else $('#dHoanGiaTri').text(HS.money(hoan));
      }

      // ghi chú nội bộ
      $('#ghiChu').val(o.ghiChuNoiBo || '');
      $('#eNote').text('');

      // các nút theo trạng thái
      var show = {
        'Chờ xác nhận': ['xn', 'huy'],
        'Đã xác nhận': [daBaoCoc(o) ? 'nhanCoc' : 'chuaBao', 'huy'],
        'Đã đặt cọc': ['giao', 'huy'],
        'Đang thuê': ['tra'],
        'Quá hạn': ['tra'],
        'Đã trả': ['tatToan']
      }[o.trangThai] || [];
      $('#dFoot').children().addClass('d-none');
      show.forEach(function (id) {
        $('#' + id).removeClass('d-none');
      });
      $('#dFoot').toggleClass('d-none', !show.length);

      A.open($d);
    }

    // UC10: lưu ghi chú nội bộ
    $('#luuGhiChu').on('click', function () {
      var v = $('#ghiChu').val().trim();
      if (!v) {
        $('#eNote').text('Vui lòng nhập nội dung ghi chú');
        return;
      }
      db.update('donthue', 'maDon', cur.maDon, { ghiChuNoiBo: v });
      HS.ui.toast('Đã lưu ghi chú đơn ' + cur.maDon);
    });

    // UC03: xác nhận đơn, bắt đầu 24 giờ đặt cọc
    $('#xn').on('click', function () {
      var o = cur;
      db.update('donthue', 'maDon', o.maDon, { trangThai: 'Đã xác nhận', maTKXuLy: u.maTK });
      if (!db.find('datcoc', 'maDon', o.maDon))
        db.insert('datcoc', {
          maDC: 'DC' + o.maDon.slice(1),
          maDon: o.maDon,
          tienCoc: R.tienCoc(o.tp),
          hanDatCoc: null,
          daBaoChuyenCoc: false,
          tienHoanCoc: 0
        });
      db.update('datcoc', 'maDon', o.maDon, { hanDatCoc: isoNow(R.COC_HOURS * 3600000) });
      done('Đã xác nhận đơn ' + o.maDon + '. Khách có 24 giờ để đặt cọc.', $d);
    });

    // UC03: xác nhận đã nhận cọc
    $('#nhanCoc').on('click', function () {
      var o = cur,
        kh = db.find('khachhang', 'maKH', o.maKH) || {};
      $('#ncTien').text(HS.money(o.coc ? o.coc.tienCoc : 0));
      $('#ncKhach').text(kh.hoTen || '');
      chuyen(function () {
        A.open('#mNhanCoc');
      });
    });
    // Xác nhận đã nhận cọc: đơn chuyển sang "Đã đặt cọc"
    $('#okNhanCoc').on('click', function () {
      var o = cur;
      db.update('donthue', 'maDon', o.maDon, { trangThai: 'Đã đặt cọc', maTKXuLy: u.maTK });
      db.update('datcoc', 'maDon', o.maDon, { daBaoChuyenCoc: true });
      done('Đã ghi nhận cọc đơn ' + o.maDon, '#mNhanCoc');
    });

    // UC04: chỉ giao khi đã đến ngày nhận
    $('#giao').on('click', function () {
      var o = cur;
      if (o.ngayNhan > today()) {
        HS.ui.toast('Chưa đến ngày nhận (' + D.fmt(o.ngayNhan) + '), chưa thể giao trang phục', 'warn');
        return;
      }
      $('#gHinhThuc').text(o.hinhThucNhan.toLowerCase());
      chuyen(function () {
        A.open('#mGiao');
      });
    });
    // Xác nhận đã giao: đơn chuyển sang "Đang thuê"
    $('#okGiao').on('click', function () {
      var o = cur;
      db.update('donthue', 'maDon', o.maDon, { trangThai: 'Đang thuê', maTKXuLy: u.maTK });
      done('Đơn ' + o.maDon + ' chuyển sang Đang thuê', '#mGiao');
    });

    // UC05 bước 5-6: hoàn cọc và hoàn tất đơn
    $('#tatToan').on('click', function () {
      var o = cur,
        coc = o.coc ? o.coc.tienCoc : 0,
        hoan = coc - o.tra.phiTraMuon - o.tra.tienPhatHuHong;
      $('#ttHoan').toggleClass('d-none', hoan < 0);
      $('#ttThem').toggleClass('d-none', hoan >= 0);
      if (hoan >= 0) {
        $('#ttHoanTien').text(HS.money(hoan));
        $('#ttCoc').text(HS.money(coc));
        $('#ttMuon').text(HS.money(o.tra.phiTraMuon));
        $('#ttPhat').text(HS.money(o.tra.tienPhatHuHong));
      } else $('#ttThemTien').text(HS.money(-hoan));
      chuyen(function () {
        A.open('#mTatToan');
      });
    });
    // Hoàn cọc xong: đơn chuyển sang "Hoàn tất"
    $('#okTatToan').on('click', function () {
      var o = cur,
        coc = o.coc ? o.coc.tienCoc : 0,
        hoan = coc - o.tra.phiTraMuon - o.tra.tienPhatHuHong;
      db.update('donthue', 'maDon', o.maDon, { trangThai: 'Hoàn tất' });
      db.update('datcoc', 'maDon', o.maDon, { tienHoanCoc: Math.max(0, hoan) });
      done('Đơn ' + o.maDon + ' đã hoàn tất', '#mTatToan');
    });

    // Sau mỗi thao tác: báo, vẽ lại bảng, đóng hộp thoại đang mở, cập nhật số việc chờ
    function done(msg, sel) {
      HS.ui.toast(msg);
      list();
      A.close(sel);
      refreshBadge();
    }
    // Cập nhật số đơn đang chờ trên thanh bên
    function refreshBadge() {
      var n = A.cho(),
        $mi = $('#side a.mi.on'),
        $b = $mi.find('.badge-n');
      if (!$b.length && n) {
        $b = $('#tplBadge').children().first().clone();
        $mi.append($b);
      }
      if (n) $b.text(n);
      else $b.remove();
    }

    /* ----- Nhận trả trang phục + phí trả muộn + hư hỏng (UC05, UC06, UC07) ----- */
    var $tra = $('#mTra'),
      traInfo = null; // {L: thông tin trả muộn, coc: tiền cọc}

    // Tính tiền phạt hư hỏng và tiền hoàn cọc theo mức hư hỏng
    function tinhTra(level) {
      var coc = traInfo.coc,
        phat = 0; // không hư hỏng: không phạt
      if (level === 'Nhẹ') phat = Math.round((coc * 0.2) / 1000) * 1000; // hư hỏng nhẹ: phạt 20% tiền cọc
      if (level === 'Nặng') phat = coc; // hư hỏng nặng: phạt toàn bộ tiền cọc
      return { phat: phat, hoan: coc - traInfo.L.fee - phat };
    }
    // Dòng tính tiền ở cuối hộp thoại, đổi theo mức hư hỏng đang chọn
    function capNhatTong() {
      var c = tinhTra($('#f_mucHuHong').val());
      $('#stCoc').text(HS.money(traInfo.coc));
      $('#stMuon').text(HS.money(traInfo.L.fee));
      $('#stPhat').text(HS.money(c.phat));
      $('#stKq').text(c.hoan >= 0 ? 'hoàn lại ' + HS.money(c.hoan) : 'khách thanh toán thêm ' + HS.money(-c.hoan));
    }
    // Đổi mức hư hỏng thì tính lại dòng tiền hoàn
    $('#f_mucHuHong').on('change', capNhatTong);

    // Mở hộp "Nhận trả" và tính sẵn phí trả muộn
    $('#tra').on('click', function () {
      var o = cur,
        L = R.lateInfo(R.full(o));
      traInfo = { L: L, coc: o.coc ? o.coc.tienCoc : 0 };
      $('#traMuon').toggleClass('d-none', !L.days);
      $('#traDung').toggleClass('d-none', !!L.days);
      $('#tmNgay').text(L.days);
      $('#tmPhi').text(HS.money(L.fee));
      chuyen(function () {
        A.openForm('#mTra', 'Nhận trả đơn ' + o.maDon, { ngay: D.fmt(today()), mucHuHong: 'Không', moTa: '' });
        capNhatTong();
      });
    });
    A.bindForm('#mTra', {
      // Kiểm tra dữ liệu nhập thêm (ngoài các ô bắt buộc); trả về {tênÔ: "câu báo lỗi"}
      validate: function (v) {
        var e = {};
        if (v.mucHuHong !== 'Không' && !v.moTa) e.moTa = 'Vui lòng nhập mô tả hư hỏng';
        return e;
      },
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        var o = cur,
          c = tinhTra(v.mucHuHong),
          ma = 'TT' + o.maDon.slice(1);
        db.update('donthue', 'maDon', o.maDon, { trangThai: 'Đã trả', maTKXuLy: u.maTK });
        db.save(
          'tratrangphuc',
          db.all('tratrangphuc').filter(function (x) {
            return x.maDon !== o.maDon;
          })
        );
        db.insert('tratrangphuc', {
          maTra: ma,
          maDon: o.maDon,
          ngayTraThucTe: today(),
          phiTraMuon: traInfo.L.fee,
          mucHuHong: v.mucHuHong,
          moTaHuHong: v.mucHuHong === 'Không' ? '' : v.moTa,
          tienPhatHuHong: c.phat
        });
        if (v.mucHuHong === 'Nặng') {
          // UC07: hư hỏng nặng thì ghi xuất kho
          db.insert('phieuxuat', {
            maPX: db.nextId('phieuxuat', 'maPX', 'PX', 2),
            maTP: o.maTP,
            loaiXuat: 'Hư hỏng nặng',
            ngayXuat: today(),
            soLuong: 1
          });
          var tp = db.find('trangphuc', 'maTP', o.maTP);
          db.update('trangphuc', 'maTP', o.maTP, { soBo: Math.max(0, tp.soBo - 1) });
        }
        HS.ui.toast(
          'Đã ghi nhận trả đơn ' +
            o.maDon +
            (c.hoan < 0 ? '. Khách thanh toán thêm ' + HS.money(-c.hoan) : '. Cọc hoàn lại ' + HS.money(c.hoan)),
          c.hoan < 0 ? 'warn' : 'ok'
        );
        list();
        // đóng hộp nhận trả xong thì mở lại chi tiết đơn để xem kết quả
        $tra.one('hidden.bs.modal', function () {
          detail(o.maDon);
        });
        return { ok: true };
      }
    });

    /* ----- Hủy đơn (UC08) + tính hoàn cọc (UC09): nhân viên hủy thì hoàn 100% cọc ----- */
    var hoanHuy = 0;
    // Mở hộp hủy đơn
    $('#huy').on('click', function () {
      var o = cur,
        rf = R.refund(o);
      hoanHuy = rf.paid ? rf.coc : 0;
      $('#huyNotice').attr('class', 'notice ' + (rf.paid ? 'info' : 'warn') + ' mb-3');
      $('#huyDaCoc').toggleClass('d-none', !rf.paid);
      $('#huyChuaCoc').toggleClass('d-none', rf.paid);
      $('#huyTien').text(HS.money(hoanHuy));
      chuyen(function () {
        A.openForm('#mHuy', 'Hủy đơn ' + o.maDon, { ly: '' });
      });
    });
    A.bindForm('#mHuy', {
      required: [['ly', 'Lý do hủy', 'Vui lòng nhập lý do hủy']],
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        var o = cur;
        db.update('donthue', 'maDon', o.maDon, { trangThai: 'Đã hủy', maTKXuLy: u.maTK });
        db.update('datcoc', 'maDon', o.maDon, { tienHoanCoc: hoanHuy });
        db.save(
          'huydon',
          db.all('huydon').filter(function (x) {
            return x.maDon !== o.maDon;
          })
        );
        db.insert('huydon', {
          maHuy: 'H' + o.maDon.slice(1),
          maDon: o.maDon,
          ngayHuy: today(),
          benHuy: 'Nhân viên',
          lyDoHuy: v.ly
        });
        HS.ui.toast('Đã hủy đơn ' + o.maDon + (hoanHuy ? '. Hoàn cọc ' + HS.money(hoanHuy) : ''));
        list();
        refreshBadge();
        return { ok: true };
      }
    });

    list();
    var id = HS.ui.param('id');
    if (id) detail(id);
  }
});
