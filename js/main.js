window.onload = function () {
  if (IS_ADMIN_WINDOW) {
    initAdminWindow();
  } else {
    if (typeof THREE === 'undefined') {
      document.body.insertAdjacentHTML('beforeend',
        '<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#0b1020;color:#fff;font:700 16px sans-serif;text-align:center;padding:24px;z-index:99999">' +
        'Three.js gagal dimuat (cek koneksi internet / CDN diblokir).<br>Muat ulang halaman ini.</div>');
      return;
    }
    initThreeWorld();
    initMatch();
    if (syncChannel) {
      syncChannel.onmessage = (ev) => {
        if (!markSeenPacket(ev.data) && ev.data && ev.data.type === 'ADMIN_CMD') {
          if (ev.data.cmd === 'CHAT') handleViewerChat(ev.data.data.user, ev.data.data.msg);
          if (ev.data.cmd === 'LIKE') triggerPawnBackflip(ev.data.data.user);
          if (ev.data.cmd === 'RESET_MATCH') initMatch();
        }
      };
    }
    if (AUTO_WS_URL) connectAutoTikTokBridge(AUTO_WS_URL);
    else {
      connectAutoTikTokBridge('ws://localhost:62024/');
      connectAutoTikTokBridge('ws://localhost:21213/');
    }
    let lastT = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      updateViewerLoop(dt);
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
};