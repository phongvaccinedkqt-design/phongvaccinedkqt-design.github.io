// Nhận thông báo nhắc chấm công (Google gửi không kèm nội dung, chọn câu theo giờ).
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var h = new Date().getHours();
  var noi = h >= 7 && h < 9 ? 'Còn người chưa được ghi chấm công VÀO sáng nay.'
    : h >= 12 && h < 13 ? 'Còn người nghỉ chiều chưa được ghi chấm công RA trưa.'
    : h >= 17 && h < 19 ? 'Còn người chưa được ghi chấm công RA chiều.'
    : 'Thông báo thử: điện thoại đã nhận được nhắc chấm công.';
  e.waitUntil(self.registration.showNotification('⏰ Chấm công', { body: noi, tag: 'chamcong', renotify: true, requireInteraction: true, vibrate: [400, 200, 400, 200, 400] }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (ds) { return ds.length ? ds[0].focus() : self.clients.openWindow('./'); }));
});
