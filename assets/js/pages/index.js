/* Trang chủ: tìm bộ còn trống theo ngày, hiện số bộ của từng danh mục và các bộ được thuê nhiều.
   Toàn bộ giao diện nằm trong index.html. File này chỉ lấy dữ liệu, điền vào HTML và xử lý sự kiện. */
HS.ui.boot('home', function () {
  var D = HS.d,
    R = HS.rules;
  var dsTrangPhuc = HS.db.all('trangphuc').filter(function (t) {
    return t.trangThai === 'Đang cho thuê';
  });

  // ---------- 1. Ô tìm bộ còn trống ----------
  $('#fNhan').attr({ min: R.minDate(), max: R.maxDate() });
  $('#fTra').attr({ min: R.minDate() });

  // Chọn ngày nhận thì giới hạn ngày trả trong 7 ngày
  $('#fNhan').on('change', function () {
    var nhan = this.value;
    if (!nhan) return;
    $('#fTra').attr({ min: nhan, max: D.add(nhan, R.MAX_DAYS - 1) });
    if (!$('#fTra').val() || $('#fTra').val() < nhan) $('#fTra').val(nhan);
  });

  $('#finder').on('submit', function (e) {
    e.preventDefault();
    var nhan = $('#fNhan').val(),
      tra = $('#fTra').val(),
      loi = R.validateDates(nhan, tra);
    if (loi) {
      $('#fErr').text(loi);
      return;
    }
    location.href = 'trang-phuc.html?nhan=' + nhan + '&tra=' + tra;
  });

  // ---------- 2. Dải chữ chạy: nhân bản các mục đã viết sẵn để chạy liền mạch ----------
  var cacMuc = $('#marq').children();
  for (var i = 0; i < 3; i++) $('#marq').append(cacMuc.clone());

  // ---------- 3. Số bộ của từng danh mục (các ô danh mục đã viết sẵn trong HTML) ----------
  $('.cat-count').each(function () {
    var ten = $(this).data('dm');
    var soBo = dsTrangPhuc.filter(function (t) {
      return t.danhMuc === ten;
    }).length;
    $(this).text(soBo + ' bộ');
  });
  $('#countAll').text(dsTrangPhuc.length + ' trang phục');

  // ---------- 4. Các bộ được thuê nhiều nhất ----------
  // Đếm số đơn của từng bộ
  var soDon = {};
  HS.db.all('donthue').forEach(function (o) {
    soDon[o.maTP] = (soDon[o.maTP] || 0) + 1;
  });
  // Sắp xếp theo số đơn giảm dần, bằng nhau thì theo mã
  var sapXep = dsTrangPhuc.slice().sort(function (a, b) {
    return (soDon[b.maTP] || 0) - (soDon[a.maTP] || 0) || (a.maTP < b.maTP ? -1 : 1);
  });
  // Mỗi danh mục lấy 1 bộ nhiều nhất, sau đó lấy thêm cho đủ 9 bộ
  var chon = [];
  Object.keys(HS.ui.CAT).forEach(function (danhMuc) {
    var bo = sapXep.filter(function (t) {
      return t.danhMuc === danhMuc;
    })[0];
    if (bo) chon.push(bo);
  });
  sapXep.forEach(function (t) {
    if (chon.length < 9 && chon.indexOf(t) < 0) chon.push(t);
  });

  // Mỗi bộ: HS.ui.card nhân bản thẻ mẫu ẩn #tplCard rồi điền dữ liệu
  chon.slice(0, 8).forEach(function (tp) {
    $('#featured').append(HS.ui.card(tp, 'tplCard'));
  });

  // ---------- 5. Banner trang phục nổi bật: mỗi lần trượt hiện 1 bộ ----------
  chon.slice(0, 5).forEach(function (tp, i) {
    var bn = $('#tplHeroGroup').children().first().clone();
    var $i = $('#tplHeroItem').children().first().clone();
    $i.attr('href', 'chi-tiet.html?id=' + tp.maTP);
    $i.find('.hs-img').attr({ src: HS.ui.img(tp, 1), alt: tp.tenTP });
    $i.find('.hs-ten').text(tp.tenTP);
    $i.find('.hs-gia').text(HS.money(tp.giaThueNgay) + ' / ngày');
    bn.find('.hb-row').append($i);
    if (i === 0) bn.addClass('active');
    $('#heroItems').append(bn);
  });
});