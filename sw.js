// Nhận thông báo nhắc chấm công (Google gửi không kèm nội dung, chọn câu theo giờ).
// [19/12 Sếp] Android: thông báo có nút "Chấm VÀO/RA cho mình" - bấm là ghi luôn, không cần mở app.
// Điện thoại nhớ mã máy trong Cache 'cc' (trang chấm công ghi mỗi lần mở); iPhone không có nút, bấm vào thông báo thì mở app.
var API = 'https://script.google.com/macros/s/AKfycbz7ZG1IcL81NasGFqv80vuVHfdL1qo6XQis-NPKzHyZY1-jSLtO11OvN08K7XLhVBanqQ/exec';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

function mocTheoGio() {   // 0 vào sáng, 1 ra trưa, 3 ra chiều (cùng mốc nhắc với Google); -1 = ngoài giờ nhắc (thông báo thử)
  var h = new Date().getHours();
  return h >= 7 && h < 9 ? 0 : h >= 12 && h < 13 ? 1 : h >= 17 && h < 19 ? 3 : -1;
}
function layMay() {
  return self.caches.open('cc').then(function (c) { return c.match('may'); }).then(function (r) { return r ? r.text() : ''; }).catch(function () { return ''; });
}
function goi(y) {
  return fetch(API, { method: 'POST', body: JSON.stringify(y), credentials: 'omit', cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
}

self.addEventListener('push', function (e) {
  var moc = mocTheoGio();
  var noi = moc === 0 ? 'Chưa đủ chấm công VÀO sáng nay. Bấm nút để ghi, hoặc mở app.'
    : moc === 1 ? 'Chưa đủ chấm công RA trưa. Bấm nút để ghi, hoặc mở app.'
    : moc === 3 ? 'Chưa đủ chấm công RA chiều. Bấm nút để ghi, hoặc mở app.'
    : 'Thông báo thử: điện thoại đã nhận được nhắc chấm công.';
  var tuyChon = { body: noi, tag: 'chamcong', renotify: true, requireInteraction: true, vibrate: [400, 200, 400, 200, 400], data: { moc: moc } };
  if (moc >= 0) tuyChon.actions = [{ action: 'cham', title: moc === 0 ? '✅ Chấm VÀO cho mình' : '✅ Chấm RA cho mình' }];
  e.waitUntil(self.registration.showNotification('⏰ Chấm công', tuyChon));
});

// Hiện kết quả rồi tự tắt sau vài giây.
function baoKetQua(chu) {
  return self.registration.showNotification('⏰ Chấm công', { body: chu, tag: 'chamcong', renotify: true, requireInteraction: false })
    .then(function () { return new Promise(function (xong) { setTimeout(xong, 6000); }); })
    .then(function () { return self.registration.getNotifications({ tag: 'chamcong' }); })
    .then(function (ds) { ds.forEach(function (n) { n.close(); }); });
}

function chamNgay(moc) {
  return layMay().then(function (may) {
    if (!may) return baoKetQua('Chưa ghi được: hãy mở app chấm công một lần rồi thử lại.');
    // Xem trạng thái trước: đã chấm mốc này rồi thì không ghi đè (giữ giờ BS Thái đã ghi).
    return goi({ dt: 'tt', may: may }).then(function (dl) {
      if (!dl || !dl.toi || dl.bikhoa) return baoKetQua('Chưa ghi được: tài khoản chưa đăng nhập hoặc đang khóa. Hãy mở app.');
      var cua = dl.chiMinh ? dl.daCham : ((dl.nv || []).filter(function (n) { return n.ten === dl.toi; })[0] || {}).daCham || [];
      var vao = moc === 0 ? [0, 2] : [1, 3];
      if (cua.some(function (x) { return x.da && vao.indexOf(x.moc) >= 0; })) return baoKetQua('✅ ' + dl.toi + ': đã chấm lượt này rồi.');
      return goi({ dt: 'cham', may: may, ten: dl.toi, moc: moc, da: true, gio: '' }).then(function (j) {
        return baoKetQua(j && j.thongBao ? j.thongBao : 'Chưa chắc đã ghi, hãy mở app kiểm tra.');
      });
    });
  }).catch(function () { return baoKetQua('⚠️ CHƯA ghi được (mất mạng hoặc Google lỗi). Hãy mở app để ghi.'); });
}

self.addEventListener('notificationclick', function (e) {
  var moc = e.notification.data ? e.notification.data.moc : -1;
  if (e.action === 'cham' && moc >= 0) { e.waitUntil(chamNgay(moc)); return; }
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (ds) { return ds.length ? ds[0].focus() : self.clients.openWindow('./'); }));
});
