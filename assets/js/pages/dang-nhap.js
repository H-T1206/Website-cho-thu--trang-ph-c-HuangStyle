HS.ui.boot('', function () {
  var cu = HS.auth.current();
  if (cu) {
    location.href = cu.maKH ? 'index.html' : 'admin/index.html';
    return;
  }
  var P = new URLSearchParams(location.search);
  if (P.get('dk')) $('#okMsg').removeClass('d-none');
  else if (P.get('next')) $('#needMsg').removeClass('d-none');
  $('#eye').on('click', function () {
    var i = $('#p'),
      show = i.attr('type') === 'password';
    i.attr('type', show ? 'text' : 'password');
    $(this).find('i').toggleClass('fa-eye fa-eye-slash');
  });
  $('#f').on('submit', function (e) {
    e.preventDefault();
    var u = $('#u').val().trim(),
      p = $('#p').val();
    function bad(m) {
      $('#err').removeClass('d-none').find('div').text(m);
    }
    if (!u || !p) {
      bad('Vui lòng nhập tên đăng nhập và mật khẩu');
      return;
    }
    var r = HS.auth.login(u, p, 'khach');
    if (!r.ok) {
      bad(r.msg);
      return;
    }
    var next = P.get('next');
    location.href = next && /^[\w\-.]+\.html/.test(next) ? next : 'index.html';
  });
});