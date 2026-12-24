/* Trang danh sách trang phục: lọc, tìm kiếm, sắp xếp. Toàn bộ giao diện nằm sẵn trong trang-phuc.html. */
HS.ui.boot('tp', function () {
  var D = HS.d,
    R = HS.rules,
    PER = 12,
    shown = PER;
  // chỉ lấy những bộ đang cho thuê
  var all = HS.db.all('trangphuc').filter(function (t) {
    return t.trangThai === 'Đang cho thuê';
  });
  // bộ lọc đang chọn
  var st = { q: '', dm: [], size: [], price: '', nhan: '', tra: '', sort: '' };

  $('#fNhan').attr({ min: R.minDate(), max: R.maxDate() });
  $('#fTra').attr({ min: R.minDate() });

  // Đọc bộ lọc từ địa chỉ trang (ví dụ ?dm=Áo dài&nhan=...)
  var P = new URLSearchParams(location.search);
  st.q = P.get('q') || '';
  st.dm = P.getAll('dm');
  st.size = P.getAll('size');
  st.price = P.get('price') || '';
  st.nhan = P.get('nhan') || '';
  st.tra = P.get('tra') || '';
  st.sort = P.get('sort') || '';

  // Đưa trạng thái bộ lọc lên các ô nhập
  function sync() {
    $('#fQ').val(st.q);
    $('#fSort').val(st.sort);
    $('#fNhan').val(st.nhan);
    $('#fTra').val(st.tra);
    $('input[name=dm]').each(function () {
      this.checked = st.dm.indexOf(this.value) >= 0;
    });
    $('input[name=size]').each(function () {
      this.checked = st.size.indexOf(this.value) >= 0;
    });
    $('input[name=price]').each(function () {
      this.checked = this.value === st.price;
    });
  }
  // Bỏ dấu tiếng Việt để tìm "ao dai" ra "Áo dài":
  // normalize('NFD') tách chữ "á" thành "a" + dấu sắc, sau đó xóa các dấu (mã \u0300 đến \u036f), đổi đ thành d.
  function norm(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }
  // Tạo một thẻ lọc đang bật từ mẫu #tplTag
  function themThe(key, chu) {
    var the = $('#tplTag').children().first().clone();
    the.attr('data-k', key);
    the.find('.chu').text(chu);
    $('#active').append(the);
  }

  function render() {
    var dateOn = false,
      dateErr = '';
    if (st.nhan || st.tra) {
      dateErr = R.validateDates(st.nhan, st.tra) || '';
      dateOn = !dateErr;
    }
    $('#fErr').text(dateErr);
    var list = all.filter(function (t) {
      if (st.q && norm(t.tenTP).indexOf(norm(st.q.trim())) < 0) return false;
      if (st.dm.length && st.dm.indexOf(t.danhMuc) < 0) return false;
      if (
        st.size.length &&
        !st.size.some(function (s) {
          return t.kichCo.indexOf(s) >= 0;
        })
      )
        return false;
      if (st.price) {
        var r = st.price.split('-'),
          lo = +r[0] * 1000,
          hi = r[1] ? +r[1] * 1000 : Infinity;
        if (t.giaThueNgay < lo || t.giaThueNgay >= hi) return false;
      }
      if (dateOn && !R.availableIn(t, st.nhan, st.tra)) return false;
      return true;
    });
    if (st.sort === 'gia-tang')
      list.sort(function (a, b) {
        return a.giaThueNgay - b.giaThueNgay;
      });
    if (st.sort === 'gia-giam')
      list.sort(function (a, b) {
        return b.giaThueNgay - a.giaThueNgay;
      });
    if (st.sort === 'ten')
      list.sort(function (a, b) {
        return a.tenTP.localeCompare(b.tenTP, 'vi');
      });
    $('#count').text(list.length + ' trang phục');

    // các thẻ bộ lọc đang bật (bấm vào để bỏ)
    $('#active').empty();
    if (st.q) themThe('q', 'Từ khóa: ' + st.q);
    st.dm.forEach(function (x) {
      themThe('dm:' + x, x);
    });
    st.size.forEach(function (x) {
      themThe('size:' + x, 'Size ' + x);
    });
    if (st.price) themThe('price', $('input[name=price]:checked').next('label').text());
    if (dateOn) themThe('date', 'Trống ' + D.fmt(st.nhan) + ' – ' + D.fmt(st.tra));

    // xóa các thẻ cũ, giữ lại khối #trong
    $('#grid > :not(#trong)').remove();
    if (!list.length) {
      var m = dateOn
        ? 'Không có trang phục còn trống trong khoảng ngày này'
        : st.q && !st.dm.length && !st.size.length && !st.price
          ? 'Không tìm thấy trang phục phù hợp'
          : 'Không có trang phục phù hợp với bộ lọc';
      $('#trongTieuDe').text(m);
      $('#trong').removeClass('d-none');
      $('#more').addClass('d-none');
      return;
    }
    $('#trong').addClass('d-none');
    list.slice(0, shown).forEach(function (t) {
      $('#grid').append(HS.ui.card(t, 'tplCard'));
    });
    $('#more')
      .toggleClass('d-none', list.length <= shown)
      .text('Xem thêm (' + (list.length - shown) + ' bộ)');
  }
  // Mỗi lần đổi bộ lọc: quay về 12 bộ đầu rồi vẽ lại danh sách
  function locLai() {
    shown = PER;
    render();
  }
  function clear() {
    st = { q: '', dm: [], size: [], price: '', nhan: '', tra: '', sort: st.sort };
    sync();
    locLai();
  }

  $('#sForm').on('submit', function (e) {
    e.preventDefault();
    st.q = $('#fQ').val();
    locLai();
  });
  $('#fSort').on('change', function () {
    st.sort = this.value;
    locLai();
  });
  $('input[name=dm]').on('change', function () {
    st.dm = $('input[name=dm]:checked')
      .map(function () {
        return this.value;
      })
      .get();
    locLai();
  });
  $('input[name=size]').on('change', function () {
    st.size = $('input[name=size]:checked')
      .map(function () {
        return this.value;
      })
      .get();
    locLai();
  });
  $('input[name=price]').on('change', function () {
    st.price = this.value;
    locLai();
  });
  $('#fNhan').on('change', function () {
    st.nhan = this.value;
    if (st.nhan) {
      $('#fTra').attr({ min: st.nhan, max: D.add(st.nhan, R.MAX_DAYS - 1) });
      if (!st.tra || st.tra < st.nhan) {
        st.tra = st.nhan;
        $('#fTra').val(st.tra);
      }
    }
    locLai();
  });
  $('#fTra').on('change', function () {
    st.tra = this.value;
    locLai();
  });
  $('#fClear').on('click', clear);
  $('#fClear2').on('click', clear);
  $('#more').on('click', function () {
    shown += PER;
    render();
  });
  // bấm vào thẻ lọc để bỏ riêng bộ lọc đó
  $('#active').on('click', '.tagx', function () {
    var k = String($(this).data('k')).split(':');
    if (k[0] === 'q') st.q = '';
    else if (k[0] === 'dm')
      st.dm = st.dm.filter(function (x) {
        return x !== k[1];
      });
    else if (k[0] === 'size')
      st.size = st.size.filter(function (x) {
        return x !== k[1];
      });
    else if (k[0] === 'price') st.price = '';
    else if (k[0] === 'date') {
      st.nhan = '';
      st.tra = '';
    }
    sync();
    locLai();
  });
  sync();
  render();
});