HS.ui.boot('', function () {
  if (HS.auth.current()) {
    location.href = 'index.html';
    return;
  }
  $('#f').on('submit', function (e) {
    e.preventDefault();
    var f = {};
    ['hoTen', 'soDienThoai', 'tenDangNhap', 'matKhau', 'nhapLai'].forEach(function (k) {
      f[k] = $('#' + k).val();
    });
    var r = HS.auth.register(f);
    $('#f .form-control').removeClass('is-invalid');
    if (!r.ok) {
      Object.keys(r.errors).forEach(function (k) {
        $('#' + k)
          .addClass('is-invalid')
          .siblings('.invalid-feedback')
          .text(r.errors[k]);
      });
      $('#f .is-invalid').first().focus();
      return;
    }
    location.href = 'dang-nhap.html?dk=1';
  });
});