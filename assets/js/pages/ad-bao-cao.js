/* Báo cáo thống kê (UC38–UC40): doanh thu, trang phục thuê nhiều, tỷ lệ hủy đơn. Chỉ chủ cửa hàng. */
HS.adm.boot({
  active: 'bao-cao',
  roles: [HS.adm.OWNER],
  // Hàm chạy khi trang quản trị đã sẵn sàng: u là tài khoản đang đăng nhập, $p là phần thân trang
  page: function (u, $p) {
    var A = HS.adm,
      D = HS.d,
      R = HS.rules,
      db = HS.db,
      charts = {};
    var t = A.today();
    $('#tu').val(D.add(t, -120));
    $('#den').val(t);

    // Vẽ biểu đồ Chart.js vào thẻ <canvas> có id; hủy biểu đồ cũ trước để không vẽ chồng
    function draw(id, cfg) {
      if (charts[id]) charts[id].destroy();
      charts[id] = new Chart(document.getElementById(id), cfg);
    }
    var C = ['#dd5236', '#5b4bdb', '#d99a0b', '#1f8a70', '#c8416a', '#2f6fbf', '#8a5a2b', '#6a6b8c'];
    // Định dạng số tiền cho nhãn biểu đồ
    function money(v) {
      return HS.money(v);
    }

    // Tính và vẽ cả ba báo cáo theo khoảng ngày đang chọn
    function run() {
      var tu = $('#tu').val(),
        den = $('#den').val();
      if (!tu || !den) {
        $('#err').text('Vui lòng chọn từ ngày và đến ngày');
        return;
      }
      if (!A.dateRangeOk(tu, den)) {
        $('#err').text('Khoảng thời gian không hợp lệ');
        return;
      }
      $('#err').text('');
      var orders = db.all('donthue').map(R.full),
        tpn = {};
      db.all('trangphuc').forEach(function (x) {
        tpn[x.maTP] = x.tenTP;
      });

      /* UC38 doanh thu */
      var done = orders.filter(function (o) {
        return o.trangThai === 'Hoàn tất' && o.tra && o.tra.ngayTraThucTe >= tu && o.tra.ngayTraThucTe <= den;
      });
      // Doanh thu của một đơn = tiền thuê + phí giao + phí trả muộn + tiền phạt hư hỏng
      function rev(o) {
        return o.tienThue + R.phiGiao(o) + o.tra.phiTraMuon + o.tra.tienPhatHuHong;
      }
      var total = done.reduce(function (s, o) {
          return s + rev(o);
        }, 0),
        byDay = D.diff(tu, den) <= 31,
        g = {};
      done.forEach(function (o) {
        var k = byDay ? o.tra.ngayTraThucTe : o.tra.ngayTraThucTe.slice(0, 7);
        g[k] = (g[k] || 0) + rev(o);
      });
      var keys = Object.keys(g).sort();
      $('#dt').text(money(total));
      $('#dtSub').text(done.length + ' đơn hoàn tất');
      $('#dtNone .notice').toggleClass('d-none', done.length > 0);
      $('#dtBox').toggle(done.length > 0);
      if (done.length)
        draw('cDt', {
          type: 'bar',
          data: {
            labels: keys.map(function (k) {
              return byDay ? D.fmt(k).slice(0, 5) : 'Tháng ' + k.slice(5) + '/' + k.slice(0, 4);
            }),
            datasets: [
              {
                label: 'Doanh thu',
                data: keys.map(function (k) {
                  return g[k];
                }),
                backgroundColor: C[0],
                borderRadius: 6,
                maxBarThickness: 56
              }
            ]
          },
          options: {
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  // Nội dung chú thích khi rê chuột vào cột biểu đồ
                  label: function (c) {
                    return money(c.parsed.y);
                  }
                }
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  // Hiện số tiền trên trục dọc
                  callback: function (v) {
                    return v >= 1000000 ? (v / 1000000).toLocaleString('vi-VN') + ' triệu' : v / 1000 + 'k';
                  }
                }
              }
            }
          }
        });

      /* UC39 thuê nhiều */
      var cnt = {};
      orders.forEach(function (o) {
        if (o.trangThai !== 'Đã hủy' && o.ngayNhan >= tu && o.ngayNhan <= den) cnt[o.maTP] = (cnt[o.maTP] || 0) + 1;
      });
      var top = Object.keys(cnt)
        .map(function (k) {
          return [k, cnt[k]];
        })
        .sort(function (a, b) {
          return b[1] - a[1] || (a[0] < b[0] ? -1 : 1);
        })
        .slice(0, 8);
      $('#topNone .notice').toggleClass('d-none', top.length > 0);
      $('#topBox').toggle(top.length > 0);
      if (top.length) {
        draw('cTop', {
          type: 'bar',
          data: {
            labels: top.map(function (x) {
              return tpn[x[0]];
            }),
            datasets: [
              {
                label: 'Số lần thuê',
                data: top.map(function (x) {
                  return x[1];
                }),
                backgroundColor: C[1],
                borderRadius: 6
              }
            ]
          },
          options: {
            indexAxis: 'y',
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
          }
        });
        var mau = $('#tplRank');
        $('#topList').empty();
        top.slice(0, 5).forEach(function (x, i) {
          var $r = mau.children().first().clone();
          $r.find('.n').text(i + 1);
          $r.find('.ten').text(tpn[x[0]]);
          $r.find('.so').text(x[1] + ' lần');
          $('#topList').append($r);
        });
      }

      /* UC40 tỷ lệ hủy */
      var all = orders.filter(function (o) {
          return o.ngayDat >= tu && o.ngayDat <= den;
        }),
        hu = all.filter(function (o) {
          return o.trangThai === 'Đã hủy';
        }).length;
      $('#huyNone .notice').toggleClass('d-none', all.length > 0);
      $('#huyBox').toggle(all.length > 0);
      $('#huyPct').text(all.length ? ((hu / all.length) * 100).toFixed(1).replace('.', ',') + '%' : '0%');
      $('#huySub').text(hu + ' đơn hủy trên tổng ' + all.length + ' đơn');
      if (all.length)
        draw('cHuy', {
          type: 'doughnut',
          data: {
            labels: ['Đơn đã hủy', 'Đơn còn lại'],
            datasets: [{ data: [hu, all.length - hu], backgroundColor: [C[0], '#e8e4f5'], borderWidth: 0 }]
          },
          options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom' } } }
        });
    }
    // Bấm "Xem": chặn tải lại trang rồi tính lại báo cáo
    $('#f').on('submit', function (e) {
      e.preventDefault();
      run();
    });
    run();
  }
});