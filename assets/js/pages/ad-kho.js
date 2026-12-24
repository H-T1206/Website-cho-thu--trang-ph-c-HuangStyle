/* Quản lý kho (UC15–UC17): nhập kho, xuất kho, tìm lịch sử kho, tồn kho. Chỉ chủ cửa hàng.
   Giao diện (bảng, hộp thoại nhập/xuất, mẫu dòng) nằm trong admin/kho.html; file này chỉ xử lý dữ liệu và sự kiện. */
HS.adm.boot({
  active: 'kho',
  roles: [HS.adm.OWNER],
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u, $p) {
    var A = HS.adm,
      D = HS.d,
      db = HS.db,
      st = { tp: '', loai: '', tu: '', den: '' },
      mauLs = $('#tplLs'),
      mauTon = $('#tplTon');

    // Danh sách tất cả trang phục
    function tps() {
      return db.all('trangphuc');
    }
    // Đổ các lựa chọn [giá trị, chữ] vào ô <select> (xóa lựa chọn cũ, giữ lại `giu` lựa chọn đầu)
    function doOption($sel, list, giu) {
      $sel.find('option').slice(giu || 0).remove();
      list.forEach(function (o) {
        $sel[0].add(new Option(o[1], o[0]));
      });
    }
    // Điền các trang phục vào danh sách chọn
    function tpOpts(chiDangThue) {
      return tps()
        .filter(function (t) {
          return !chiDangThue || t.trangThai === 'Đang cho thuê';
        })
        .map(function (t) {
          return [t.maTP, t.maTP + ' · ' + t.tenTP];
        });
    }
    doOption($('#ftp'), tpOpts(), 1); // giữ lại dòng "Tất cả trang phục"

    /* ----- Lịch sử nhập xuất và tồn kho ----- */
    function history() {
      var ncc = {},
        tpn = {};
      db.all('nhacungcap').forEach(function (n) {
        ncc[n.maNCC] = n.tenNCC;
      });
      tps().forEach(function (t) {
        tpn[t.maTP] = t.tenTP;
      });
      var l = db
        .all('phieunhap')
        .map(function (p) {
          return {
            ngay: p.ngayNhap,
            loai: 'N',
            ma: p.maPN,
            tp: p.maTP,
            ht: p.loaiNhap,
            ncc: ncc[p.maNCC] || '',
            sl: p.soLuong
          };
        })
        .concat(
          db.all('phieuxuat').map(function (p) {
            return { ngay: p.ngayXuat, loai: 'X', ma: p.maPX, tp: p.maTP, ht: p.loaiXuat, ncc: '', sl: p.soLuong };
          })
        )
        .filter(function (r) {
          return (
            (!st.tp || r.tp === st.tp) &&
            (!st.loai || r.loai === st.loai) &&
            (!st.tu || r.ngay >= st.tu) &&
            (!st.den || r.ngay <= st.den)
          );
        })
        .sort(function (a, b) {
          // ngày mới nhất lên đầu; cùng ngày thì mã phiếu lớn hơn lên đầu
          if (a.ngay !== b.ngay) return a.ngay < b.ngay ? 1 : -1;
          return a.ma < b.ma ? 1 : -1;
        });
      $('#rows').empty();
      l.forEach(function (r) {
        var $r = mauLs.children().first().clone();
        $r.find('.ngay').text(D.fmt(r.ngay));
        A.setPill($r.find('.pill'), r.loai === 'N' ? 'Nhập' : 'Xuất', r.loai === 'N' ? 'p-ok' : 'p-warn');
        $r.find('.ma').text(r.ma);
        $r.find('.tp').text(tpn[r.tp] || r.tp);
        $r.find('.ht').text(r.ht);
        $r.find('.ncc').text(r.ncc || '—');
        $r.find('.sl').text(r.sl);
        $('#rows').append($r);
      });
      $('#none').toggleClass('d-none', l.length > 0);

      $('#rowsTon').empty();
      tps().forEach(function (t) {
        var r = A.ranh(t),
          ngung = t.trangThai === 'Ngừng',
          $r = mauTon.children().first().clone();
        $r.find('.ma').text(t.maTP);
        $r.find('.ten').text(t.tenTP);
        $r.find('.tong').text(t.soBo);
        $r.find('.thue').text(t.soBo - r);
        $r.find('.ranh').text(r);
        A.setPill($r.find('.pill'), ngung ? 'Ngừng' : 'Đang cho thuê', ngung ? 'p-mut' : 'p-ok');
        $('#rowsTon').append($r);
      });
    }
    // Lọc lịch sử theo trang phục
    $('#ftp').on('change', function () {
      st.tp = this.value;
      history();
    });
    // Lọc theo loại phiếu nhập hoặc xuất
    $('#floai').on('change', function () {
      st.loai = this.value;
      history();
    });
    // Lọc theo khoảng ngày
    $('#ftu,#fden').on('change', function () {
      st.tu = $('#ftu').val();
      st.den = $('#fden').val();
      $('#errD').text(A.dateRangeOk(st.tu, st.den) ? '' : 'Khoảng thời gian không hợp lệ');
      if (A.dateRangeOk(st.tu, st.den)) history();
    });
    // Nút "Xóa lọc": đưa các ô lọc về mặc định
    $('#clr').on('click', function () {
      st = { tp: '', loai: '', tu: '', den: '' };
      $('#ftp,#floai,#ftu,#fden').val('');
      $('#errD').text('');
      history();
    });
    // Chuyển tab: Lịch sử / Tồn kho
    $('#tabs').on('click', '[data-t]', function () {
      var tab = $(this).data('t');
      $('#tabs .nav-link').removeClass('active');
      $(this).addClass('active');
      $('#pLs').toggleClass('d-none', tab !== 'ls');
      $('#pTon').toggleClass('d-none', tab !== 'ton');
    });

    /* ----- UC15: nhập kho ----- */
    A.bindForm('#mNhap', {
      required: [
        ['sl', 'Số lượng'],
        ['ngay', 'Ngày nhập']
      ],
      // Kiểm tra dữ liệu nhập thêm (ngoài các ô bắt buộc); trả về {tênÔ: "câu báo lỗi"}
      validate: function (v) {
        var e = {};
        if (v.sl && !/^[1-9]\d*$/.test(v.sl)) e.sl = 'Số lượng phải là số nguyên lớn hơn 0';
        if (v.ngay && v.ngay > A.today()) e.ngay = 'Ngày nhập không được ở tương lai';
        if (!v.maNCC) e.maNCC = 'Chưa có nhà cung cấp nào đang hợp tác';
        return e;
      },
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        var tp = db.find('trangphuc', 'maTP', v.maTP);
        db.insert('phieunhap', {
          maPN: db.nextId('phieunhap', 'maPN', 'PN', 2),
          maTP: v.maTP,
          maNCC: v.maNCC,
          loaiNhap: v.loai,
          ngayNhap: v.ngay,
          soLuong: +v.sl,
          donGia: +(v.gia || 0)
        });
        db.update('trangphuc', 'maTP', v.maTP, { soBo: tp.soBo + +v.sl });
        HS.ui.toast('Đã nhập ' + v.sl + ' bộ ' + tp.tenTP);
        history();
      }
    });
    // Mở hộp nhập kho
    $('#nhap').on('click', function () {
      var ncc = db
        .all('nhacungcap')
        .filter(function (n) {
          return n.trangThai === 'Đang hợp tác';
        })
        .map(function (n) {
          return [n.maNCC, n.tenNCC];
        });
      doOption($('#f_maTP'), tpOpts(true));
      doOption($('#f_maNCC'), ncc);
      A.openForm('#mNhap', 'Nhập kho', { sl: 1, ngay: A.today(), gia: 0 });
    });

    /* ----- UC16: xuất kho, không cho xuất vượt số bộ đang rảnh ----- */
    A.bindForm('#mXuat', {
      required: [
        ['sl', 'Số lượng'],
        ['ngay', 'Ngày xuất']
      ],
      // Kiểm tra dữ liệu nhập thêm (ngoài các ô bắt buộc); trả về {tênÔ: "câu báo lỗi"}
      validate: function (v) {
        var e = {};
        if (v.sl && !/^[1-9]\d*$/.test(v.sl)) e.sl = 'Số lượng phải là số nguyên lớn hơn 0';
        else if (v.sl) {
          var r = A.ranh(db.find('trangphuc', 'maTP', v.maTP));
          if (+v.sl > r) e.sl = 'Chỉ còn ' + r + ' bộ rảnh';
        }
        if (v.ngay && v.ngay > A.today()) e.ngay = 'Ngày xuất không được ở tương lai';
        return e;
      },
      // Dữ liệu hợp lệ: lưu vào localStorage, đóng hộp thoại, vẽ lại bảng
      onSubmit: function (v) {
        var tp = db.find('trangphuc', 'maTP', v.maTP);
        db.insert('phieuxuat', {
          maPX: db.nextId('phieuxuat', 'maPX', 'PX', 2),
          maTP: v.maTP,
          loaiXuat: v.loai,
          ngayXuat: v.ngay,
          soLuong: +v.sl
        });
        db.update('trangphuc', 'maTP', v.maTP, { soBo: tp.soBo - +v.sl });
        HS.ui.toast('Đã xuất ' + v.sl + ' bộ ' + tp.tenTP);
        history();
      }
    });
    // Mở hộp xuất kho
    $('#xuat').on('click', function () {
      doOption(
        $('#fx_maTP'),
        tps().map(function (t) {
          return [t.maTP, t.maTP + ' · ' + t.tenTP + ' (rảnh ' + A.ranh(t) + ')'];
        })
      );
      A.openForm('#mXuat', 'Xuất kho', { sl: 1, ngay: A.today() });
    });

    history();
  }
});
