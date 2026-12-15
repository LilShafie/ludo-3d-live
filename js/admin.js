let adminWs = null;

    function getAdminUser() {
      const inp = document.getElementById('admin-sim-user');
      return (inp && inp.value.trim()) || 'Budi Gaming';
    }

    function sendAdminCmd(cmd, data = {}) {
      emitSyncPacket({ type: 'ADMIN_CMD', cmd, data });
      appendAdminLog(`📤 Perintah dikirim: ${cmd} ${data.user ? `(${data.user})` : ''}`);
    }

    function appendAdminLog(text) {
      const list = document.getElementById('admin-log-list');
      if (!list) return;
      const item = document.createElement('div');
      item.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
      list.prepend(item);
      while (list.children.length > 40) list.removeChild(list.lastChild);
    }

    function renderAdminState(state) {
      if (!state) return;
      const turnEl = document.getElementById('admin-turn-info');
      if (turnEl) turnEl.textContent = state.turnText || '-';

      const scoreBox = document.getElementById('admin-team-scores');
      if (scoreBox && Array.isArray(state.teamScores)) {
        const names = ['Merah', 'Biru', 'Hijau', 'Kuning'];
        const cols = ['bg-rose-600', 'bg-sky-600', 'bg-emerald-600', 'bg-amber-500 text-black'];
        scoreBox.innerHTML = state.teamScores.map((sc, i) => `
          <div class="${cols[i]} rounded-xl p-1.5 text-center font-black text-[10px]">
            <div>${names[i]}</div>
            <div class="text-sm">${sc}</div>
          </div>`).join('');
      }

      const pList = document.getElementById('admin-player-list');
      if (pList && Array.isArray(state.players)) {
        pList.innerHTML = state.players.map((p, idx) => `
          <div class="bg-white/5 border border-white/10 rounded-lg px-2 py-1 flex items-center justify-between">
            <span class="truncate font-bold">P${idx + 1}: ${p.name}</span>
            <span class="text-cyan-300 font-black">${p.isBot ? 'BOT' : `⚡${p.rollCharges}`}</span>
          </div>`).join('');
      }
    }

    function connectAdminWebSocket(url) {
      const badge = document.getElementById('admin-ws-badge');
      const status = document.getElementById('admin-ws-status');
      if (adminWs) { try { adminWs.close(); } catch (e) {} }
      try {
        adminWs = new WebSocket(url);
        if (status) status.textContent = `Status: Menghubungkan ke ${url}...`;
        adminWs.onopen = () => {
          if (badge) { badge.textContent = 'Connected'; badge.className = 'text-[9px] px-2 py-0.5 rounded bg-emerald-600 text-white font-bold'; }
          if (status) status.textContent = `Status: Terhubung ke ${url}`;
          appendAdminLog(`🔌 WebSocket terhubung ke ${url}`);
        };
        adminWs.onmessage = (ev) => {
          try {
            const events = extractTikTokEventsUniversal(JSON.parse(ev.data));
            events.forEach(item => {
              if (item.kind === 'CHAT') sendAdminCmd('CHAT', { user: item.user, msg: item.msg });
              else if (item.kind === 'LIKE') sendAdminCmd('LIKE', { user: item.user });
            });
          } catch (e) {}
        };
        adminWs.onclose = () => {
          if (badge) { badge.textContent = 'Offline'; badge.className = 'text-[9px] px-2 py-0.5 rounded bg-gray-700 text-gray-300 font-bold'; }
          if (status) status.textContent = 'Status: Terputus dari server WebSocket.';
        };
      } catch (e) {
        if (status) status.textContent = `Error: ${e.message}`;
      }
    }

    function initAdminWindow() {
      document.getElementById('stream-stage').classList.add('hidden');
      document.getElementById('admin-dashboard').classList.remove('hidden');

      const syncBadge = document.getElementById('admin-sync-badge');
      const bridgeStatus = document.getElementById('admin-bridge-status');
      if (syncBadge) syncBadge.textContent = `Room: ${activeRoomCode}`;
      if (bridgeStatus) bridgeStatus.textContent = 'Siap Sinkron';

      const form = document.getElementById('admin-chat-form');
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const msgInp = document.getElementById('admin-sim-msg');
          if (msgInp && msgInp.value.trim()) {
            sendAdminCmd('CHAT', { user: getAdminUser(), msg: msgInp.value.trim() });
            msgInp.value = '';
          }
        };
      }

      const btnWs = document.getElementById('admin-btn-ws');
      if (btnWs) {
        btnWs.onclick = () => {
          const u = document.getElementById('admin-ws-url').value.trim();
          if (u) connectAdminWebSocket(u);
        };
      }

      const btnRoom = document.getElementById('admin-btn-room');
      if (btnRoom) {
        btnRoom.onclick = () => {
          const val = document.getElementById('admin-room-code').value.trim();
          if (val) {
            const u = new URL(window.location.href);
            u.searchParams.set('room', val);
            window.location.href = u.toString();
          }
        };
      }

      if (syncChannel) {
        syncChannel.onmessage = (ev) => {
          if (ev.data && ev.data.type === 'STATE_SYNC') renderAdminState(ev.data.state);
          if (ev.data && ev.data.type === 'LOG_EVENT') appendAdminLog(ev.data.text);
        };
      }
    }