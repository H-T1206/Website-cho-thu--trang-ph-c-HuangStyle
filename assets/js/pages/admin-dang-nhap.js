$(function () {
  HS.ready(function () {
    var cu = HS.auth.current();
    if (cu) {
      location.href = cu.maKH ? HS.root + 'index.html' : HS.root + 'admin/index.html';
      return;
    }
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
      var r = HS.auth.login(u, p, 'admin');
      if (!r.ok) {
        bad(r.msg);
        return;
      }
      location.href = 'index.html';
    });
  });
});