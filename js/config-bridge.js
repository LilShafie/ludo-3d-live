const urlParams = new URLSearchParams(window.location.search);
    const VIEW_MODE = (urlParams.get('mode') || 'vertical').toLowerCase();
    const IS_ADMIN_WINDOW = VIEW_MODE === 'admin';
    const IS_HORIZONTAL_MODE = VIEW_MODE === 'horizontal';
    const AUTO_WS_URL = urlParams.get('ws') || '';
    let activeRoomCode = (urlParams.get('room') || 'ludo-live-room').trim() || 'ludo-live-room';

    let syncChannel = null;
    try { syncChannel = new BroadcastChannel(`ludo_3d_tiktok_sync_${activeRoomCode}`); } catch (e) {}
    const LS_CMD_KEY = `ludo_3d_cmd_${activeRoomCode}`;
    const LS_STATE_KEY = `ludo_3d_state_${activeRoomCode}`;
    const seenPacketIds = new Set();

    function markSeenPacket(packet) {
      if (!packet || !packet._pid) return false;
      if (seenPacketIds.has(packet._pid)) return true;
      seenPacketIds.add(packet._pid);
      if (seenPacketIds.size > 400) seenPacketIds.clear();
      return false;
    }

    function emitSyncPacket(payload) {
      const packet = Object.assign({}, payload, {
        _pid: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        _ts: Date.now()
      });
      markSeenPacket(packet);
      if (syncChannel) {
        try { syncChannel.postMessage(packet); } catch (e) {}
      }
      try {
        const key = packet.type === 'ADMIN_CMD' ? LS_CMD_KEY : LS_STATE_KEY;
        localStorage.setItem(key, JSON.stringify(packet));
      } catch (e) {}
    }

    function openRoomTab(targetMode) {
      const u = new URL(window.location.href);
      u.searchParams.set('mode', targetMode);
      u.searchParams.set('room', activeRoomCode);
      window.open(u.toString(), `ludo_room_${targetMode}`);
    }

    // Parser Universal IndoFinity (:62024), TikFinity (:21213), & TikTok Live Connector
    function extractTikTokEventsUniversal(rawPacket) {
      const results = [];
      const visited = new Set();

      const pickName = (obj) => {
        if (!obj || typeof obj !== 'object') return '';
        const userObj = (obj.user && typeof obj.user === 'object') ? obj.user : null;
        return String(
          obj.nickname || obj.uniqueId || obj.displayName || obj.username || obj.senderName ||
          (userObj && (userObj.nickname || userObj.uniqueId || userObj.displayName)) || ''
        ).trim();
      };

      const walk = (node, parentEventHint = '') => {
        if (!node || typeof node !== 'object' || visited.has(node)) return;
        visited.add(node);

        if (Array.isArray(node)) {
          node.forEach(item => walk(item, parentEventHint));
          return;
        }

        const evType = String(node.event || node.type || node.eventType || node.method || parentEventHint || '').toLowerCase();
        const sender = pickName(node);

        const chatText = node.comment ?? node.chatMessage ?? node.message ?? node.msg ?? node.content ?? node.text;
        if (sender && typeof chatText === 'string' && chatText.trim()) {
          if (!evType || evType.includes('chat') || evType.includes('comment') || evType.includes('msg') || evType.includes('message')) {
            results.push({ kind: 'CHAT', user: sender, msg: chatText.trim() });
          }
        }

        if (sender && (evType.includes('like') || typeof node.likeCount === 'number' || typeof node.totalLikeCount === 'number')) {
          results.push({ kind: 'LIKE', user: sender, count: Number(node.likeCount) || 1 });
        }

        if (sender && (evType.includes('gift') || node.giftName || node.diamondCount)) {
          results.push({
            kind: 'GIFT',
            user: sender,
            giftName: String(node.giftName || 'Gift'),
            coins: Number(node.diamondCount || node.coins || 1),
            count: Number(node.repeatCount || node.count || 1)
          });
        }

        for (const k of Object.keys(node)) {
          if (node[k] && typeof node[k] === 'object') {
            walk(node[k], evType);
          }
        }
      };

      walk(rawPacket);
      return results;
    }