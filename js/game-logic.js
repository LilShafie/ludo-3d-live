const BOT_NAMES = ['Bot Merah', 'Bot Biru', 'Bot Hijau', 'Bot Kuning', 'Bot Oren', 'Bot Ungu', 'Bot Tosca', 'Bot Pink'];
    let players = [];
    let teamScores = [0, 0, 0, 0];
    let topWinnersMap = new Map();
    let currentTurnIndex = 0;
    let turnPhase = 'WAITING_FOR_ROLL';
    let phaseTimer = 1.2;
    let winnerCountdown = 5.0;
    let diceValue = 1;
    let moveStepsLeft = 0;
    let hopProgress = 0;
    let diceBouncePhase = 0;
    let particles3D = [];
    const hopStartPos = new THREE.Vector3();
    const hopEndPos = new THREE.Vector3();

    function isBotName(name) {
      const l = String(name || '').toLowerCase();
      return BOT_NAMES.some(b => b.toLowerCase() === l) || l.startsWith('bot ');
    }

    function formatActorTag(p) {
      if (!p) return 'Penonton';
      const idx = players.findIndex(pl => pl.id === p.id);
      const hex = (TEAMS[p.teamId] && TEAMS[p.teamId].hex) || '#ff2a5f';
      return `<span class="px-2 py-0.5 rounded font-black text-white mr-1" style="background:${hex}">P${idx + 1}</span><span class="font-black text-white">${p.name}</span>`;
    }

    function spawnConfettiBurst3D(originPos, colorHex = 0xfacc15, count = 18) {
      const colors = [colorHex, 0xffffff, 0x38bdf8, 0xff2a5f, 0x00d26a];
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.24, 0.08),
          new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
        );
        mesh.position.set(originPos.x, originPos.y + 1.2, originPos.z);
        scene.add(mesh);
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.2 + Math.random() * 3.5;
        particles3D.push({
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 4.5 + Math.random() * 4.5,
          vz: Math.sin(angle) * speed,
          life: 1.25
        });
      }
    }

    function showFlashBanner(text, gradClass = 'from-emerald-600 via-teal-500 to-emerald-600') {
      const slot = document.getElementById('flash-banner-slot');
      if (slot) slot.innerHTML = `<div class="flash-banner bg-gradient-to-r ${gradClass} text-white font-black text-[clamp(14px,1.7vh,28px)] px-4 py-2 rounded-2xl shadow-xl border border-white/40 text-center">${text}</div>`;
    }

    function showCenterSpotlight(kicker, titleHtml, subText, borderHex = '#facc15') {
      const slot = document.getElementById('center-spotlight-slot');
      if (slot) slot.innerHTML = `<div class="center-spotlight-card rounded-3xl px-6 py-4 text-center" style="border-color:${borderHex}">
        <div class="text-xs font-black uppercase tracking-widest text-amber-300">${kicker}</div>
        <div class="font-game text-2xl font-bold text-white mt-1">${titleHtml}</div>
        <div class="text-sm font-extrabold text-slate-200 mt-1">${subText}</div>
      </div>`;
    }

    function pushActivityFeed(icon, htmlMsg, borderClass = 'border-white/20', bgRgba = 'rgba(15, 23, 42, 0.90)') {
      const stack = document.getElementById('activity-feed-stack');
      if (!stack) return;
      const card = document.createElement('div');
      card.className = `activity-toast rounded-xl px-3.5 py-2 border ${borderClass} text-sm font-extrabold text-white shadow-lg flex items-center gap-2.5`;
      card.style.background = bgRgba;
      card.innerHTML = `<span>${icon}</span><span>${htmlMsg}</span>`;
      stack.prepend(card);
      while (stack.children.length > 3) stack.removeChild(stack.lastChild);
      setTimeout(() => { if (card.parentNode) card.remove(); }, 4600);
    }

    function updateTopWinnersUI(highlightName = '') {
      const list = document.getElementById('top-winners-list');
      if (!list) return;
      const sorted = Array.from(topWinnersMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4);
      if (sorted.length === 0) {
        list.innerHTML = `<div class="text-[clamp(11px,1.25vh,19px)] text-white/60 italic">Belum ada pemenang</div>`;
        return;
      }
      const medals = ['🥇', '🥈', '🥉', '4️⃣'];
      list.innerHTML = sorted.map(([name, wins], idx) => `
        <div class="flex items-center justify-between gap-2 ${highlightName === name ? 'lb-new-highlight' : ''}">
          <span class="truncate">${medals[idx]} ${name}</span>
          <span class="text-amber-300 font-black">${wins}x</span>
        </div>`).join('');
    }

    function getStepWorldPosition(teamId, steps) {
      if (steps < 0) return baseSlotCoords[teamId][0].clone();
      if (steps <= 50) return mainTrackCoords[(TEAMS[teamId].startIdx + steps) % 52].clone();
      return homeStretchCoords[teamId][Math.min(5, steps - 51)].clone();
    }

    function updateTileClusters() {
      players.forEach(p => {
        if (!p.pawn || !p.pawn.mesh) return;
        if (p.pawn.steps < 0) {
          const members = players.filter(m => m.teamId === p.teamId);
          const pos = baseSlotCoords[p.teamId][Math.min(1, Math.max(0, members.indexOf(p)))];
          p.pawn.mesh.position.set(pos.x, 0.18, pos.z);
        } else {
          const pos = getStepWorldPosition(p.teamId, p.pawn.steps);
          p.pawn.mesh.position.set(pos.x, 0.18, pos.z);
        }
      });
    }

    function updatePlayerRosterStrip() {
      const strip = document.getElementById('player-roster-strip');
      if (!strip) return;
      strip.innerHTML = players.map((p, idx) => `
        <div class="glass-slim rounded-xl px-2.5 py-1 flex items-center gap-1.5 text-xs font-black text-white ${idx === currentTurnIndex ? 'ring-2 ring-white scale-105' : ''}">
          <span class="px-1.5 py-0.5 rounded" style="background:${TEAMS[p.teamId].hex}">P${idx + 1}</span>
          <span class="truncate max-w-[100px]">${p.name}</span>
          <span class="text-cyan-200">${p.isBot ? 'BOT' : `⚡${p.rollCharges}/6`}</span>
        </div>`).join('');
    }

    function broadcastStateToAdmin() {
      const curr = players[currentTurnIndex];
      emitSyncPacket({
        type: 'STATE_SYNC',
        state: {
          turnText: curr ? `Giliran: P${currentTurnIndex + 1} - ${curr.name}` : '-',
          hazardCount: 0,
          turnsUntilEvent: 10,
          teamScores: [...teamScores],
          players: players.map(p => ({ id: p.id, name: p.name, teamId: p.teamId, isBot: p.isBot, rollCharges: p.rollCharges }))
        }
      });
    }

    function triggerPawnBackflip(senderName) {
      const norm = String(senderName || '').trim().toLowerCase();
      if (!norm) return;
      const player = players.find(p => !p.isBot && p.normName === norm);
      if (!player || !player.pawn || !player.pawn.mesh) return;

      player.backflipTimer = 0.72;
      player.backflipDuration = 0.72;
      sfx.playBackflip();
      spawnConfettiBurst3D(player.pawn.mesh.position, TEAMS[player.teamId].color, 14);
      pushActivityFeed('🤸', `${formatActorTag(player)} melakukan <span class="text-pink-300 font-extrabold">BACKFLIP 360°</span> dari Like!`, 'border-pink-400/80', 'rgba(54, 14, 42, 0.90)');
    }

    function joinViewerToMatch(rawName) {
      const clean = String(rawName || '').trim().slice(0, 16);
      if (!clean || isBotName(clean)) return null;
      const norm = clean.toLowerCase();

      const existing = players.find(p => !p.isBot && p.normName === norm);
      if (existing) {
        existing.missedRolls = 0;
        triggerPawnBackflip(clean);
        showFlashBanner(`👋 ${clean.toUpperCase()} SUDAH BERGABUNG DI MATCH INI!`, 'from-sky-600 via-cyan-500 to-sky-600');
        return existing;
      }

      const botIdx = players.findIndex(p => p.isBot);
      if (botIdx !== -1) {
        const oldBot = players[botIdx];
        if (oldBot.pawn && oldBot.pawn.mesh) scene.remove(oldBot.pawn.mesh);
        if (oldBot.tagEl && oldBot.tagEl.parentNode) oldBot.tagEl.remove();

        const mesh = createPawnMesh(TEAMS[oldBot.teamId].color);
        scene.add(mesh);
        const tagEl = document.createElement('div');
        tagEl.className = 'pawn-tag';
        tagEl.style.background = TEAMS[oldBot.teamId].hex;
        tagEl.style.color = '#ffffff';
        overlay2D.appendChild(tagEl);

        const newPlayer = {
          id: Math.random().toString(36).slice(2, 9),
          name: clean,
          normName: norm,
          teamId: oldBot.teamId,
          isBot: false,
          rollCharges: 3,
          missedRolls: 0,
          backflipTimer: 0.72,
          backflipDuration: 0.72,
          pawn: { steps: -1, mesh },
          tagEl
        };
        players[botIdx] = newPlayer;
        updateTileClusters();
        updatePlayerRosterStrip();
        broadcastStateToAdmin();
        sfx.playJoin();
        spawnConfettiBurst3D(mesh.position, TEAMS[newPlayer.teamId].color, 22);

        showFlashBanner(`🎮 ${clean.toUpperCase()} BERGABUNG DI TIM ${TEAMS[newPlayer.teamId].name.toUpperCase()}!`, 'from-emerald-600 via-teal-500 to-emerald-600');
        showCenterSpotlight('PEMAIN BARU BERGABUNG!', `${formatActorTag(newPlayer)}`, `${clean} bergabung di Tim ${TEAMS[newPlayer.teamId].name} (+3 Charge Dadu)`, TEAMS[newPlayer.teamId].hex);
        pushActivityFeed('🎮', `${formatActorTag(newPlayer)} <span class="text-emerald-300 font-extrabold">bergabung</span> ke <span class="font-extrabold">Tim ${TEAMS[newPlayer.teamId].name}</span>!`, 'border-emerald-400/80', 'rgba(10, 46, 36, 0.90)');
        emitSyncPacket({ type: 'LOG_EVENT', text: `🎮 P${botIdx + 1} - ${clean} bergabung di Tim ${TEAMS[newPlayer.teamId].name}.` });
        return newPlayer;
      }
      return null;
    }

    function handleViewerChat(senderName, rawMsg) {
      const sender = String(senderName || '').trim();
      const msg = String(rawMsg || '').trim();
      if (!sender || !msg || isBotName(sender)) return;
      const lower = msg.toLowerCase();

      if (/\b(join|ikut|main|gas|masuk)\b/i.test(lower)) {
        joinViewerToMatch(sender);
        return;
      }
      if (/\b(r|roll|acak|kocok|dadu)\b/i.test(lower)) {
        let p = players.find(pl => !pl.isBot && pl.normName === sender.toLowerCase());
        if (!p) p = joinViewerToMatch(sender);
        if (p) {
          p.rollCharges = Math.min(6, p.rollCharges + 3);
          sfx.playCharge();
          updatePlayerRosterStrip();
          broadcastStateToAdmin();
        }
      }
    }

    // MEMULAI MATCH BARU: GANTI LATAR/PAPAN + RESET TOTAL SEMUA PEMAIN KE BOT (PENONTON WAJIB KETIK JOIN/IKUT LAGI)
    function initMatch(isNextRound = false) {
      const overlayWin = document.getElementById('winner-overlay');
      if (overlayWin) overlayWin.classList.add('hidden');

      const newTheme = applyRandomArenaTheme();

      players.forEach(p => {
        if (p.pawn && p.pawn.mesh) scene.remove(p.pawn.mesh);
        if (p.tagEl) p.tagEl.remove();
      });
      players = [];
      currentTurnIndex = 0;
      turnPhase = 'WAITING_FOR_ROLL';
      phaseTimer = 1.2;
      moveStepsLeft = 0;
      hopProgress = 0;
      diceValue = 1;

      if (diceMesh) {
        diceMesh.rotation.set(DICE_FACE_ROTATIONS[1].x, 0, DICE_FACE_ROTATIONS[1].z);
        diceMesh.scale.set(1, 1, 1);
      }

      for (let i = 0; i < 4; i++) {
        const mesh = createPawnMesh(TEAMS[i].color);
        scene.add(mesh);
        const tagEl = document.createElement('div');
        tagEl.className = 'pawn-tag';
        tagEl.style.background = TEAMS[i].hex;
        tagEl.style.color = '#ffffff';
        overlay2D.appendChild(tagEl);
        players.push({
          id: `bot_${i}_${Date.now()}`,
          name: BOT_NAMES[i],
          normName: BOT_NAMES[i].toLowerCase(),
          teamId: i,
          isBot: true,
          rollCharges: 99,
          missedRolls: 0,
          backflipTimer: 0,
          backflipDuration: 0.72,
          pawn: { steps: -1, mesh },
          tagEl
        });
      }

      updateTileClusters();
      updatePlayerRosterStrip();
      broadcastStateToAdmin();

      if (isNextRound) {
        showFlashBanner(`🔄 MATCH BARU (${newTheme.badge.toUpperCase()})! KETIK JOIN / IKUT LAGI!`, 'from-indigo-600 via-purple-600 to-indigo-600');
        showCenterSpotlight('MATCH BARU DIMULAI!', `Arena: ${newTheme.badge}`, 'Semua slot di-reset! Penonton wajib ketik JOIN atau IKUT lagi untuk bermain.', '#38bdf8');
        pushActivityFeed('🔄', `Match baru dimulai di <span class="text-cyan-300 font-extrabold">${newTheme.badge}</span>! Semua pemain di-reset, ketik <span class="text-emerald-300 font-extrabold">JOIN / IKUT</span> lagi!`, 'border-cyan-400/80', 'rgba(15, 23, 42, 0.92)');
        emitSyncPacket({ type: 'LOG_EVENT', text: `🔄 Match baru (${newTheme.badge}): Semua pemain di-reset total.` });
      }
    }

    function triggerMatchWin(winnerPlayer) {
      turnPhase = 'WINNER_CELEBRATION';
      winnerCountdown = 5.0;
      teamScores[winnerPlayer.teamId] = (teamScores[winnerPlayer.teamId] || 0) + 1;

      if (!winnerPlayer.isBot) {
        const prevWins = topWinnersMap.get(winnerPlayer.name) || 0;
        topWinnersMap.set(winnerPlayer.name, prevWins + 1);
        updateTopWinnersUI(winnerPlayer.name);
      }

      sfx.playWin();
      spawnConfettiBurst3D(winnerPlayer.pawn.mesh.position, TEAMS[winnerPlayer.teamId].color, 45);

      const overlayWin = document.getElementById('winner-overlay');
      if (overlayWin) {
        document.getElementById('winner-team-badge').textContent = `TIM ${TEAMS[winnerPlayer.teamId].name.toUpperCase()} JUARA!`;
        document.getElementById('winner-name').textContent = winnerPlayer.name;
        document.getElementById('winner-bonus-text').textContent = winnerPlayer.isBot
          ? 'Bot Memenangkan Ronde! Ketik JOIN / IKUT di ronde berikutnya!'
          : '+1 Poin Kemenangan! Ketik JOIN / IKUT lagi di match berikutnya.';
        document.getElementById('restart-countdown').textContent = '5';
        overlayWin.classList.remove('hidden');
      }
      broadcastStateToAdmin();
    }

    function updateViewerLoop(dt) {
      const nowSec = performance.now() * 0.001;
      const curr = players[currentTurnIndex];
      if (!curr) return;
      document.getElementById('active-turn-pill').textContent = `Giliran: P${currentTurnIndex + 1} - ${curr.name}`;

      if (centerGemMesh) {
        centerGemMesh.rotation.y += dt * 2.2;
        centerGemMesh.position.y = 0.88 + Math.sin(nowSec * 3.5) * 0.12;
      }

      // Animasi Properti Lingkungan Tema (Ombak Pantai, Kereta Stasiun, Cincin Langit)
      animatedEnvProps.forEach(item => {
        if (!item.mesh) return;
        if (item.type === 'pulseRing') {
          const s = 1 + Math.sin(nowSec * 2.4) * 0.03;
          item.mesh.scale.set(s, s, 1);
        } else if (item.type === 'train') {
          item.mesh.position.x += item.dir * dt * 6.5;
          if (item.dir > 0 && item.mesh.position.x > 34) item.mesh.position.x = -34;
          if (item.dir < 0 && item.mesh.position.x < -34) item.mesh.position.x = 34;
        } else if (item.type === 'spinRing') {
          item.mesh.rotation.z += dt * 0.45;
        }
      });

      for (let i = particles3D.length - 1; i >= 0; i--) {
        const pt = particles3D[i];
        pt.life -= dt;
        pt.vy -= 14 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.rotation.x += dt * 10;
        pt.mesh.rotation.y += dt * 12;
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          particles3D.splice(i, 1);
        }
      }

      players.forEach((p, idx) => {
        if (!p.pawn || !p.pawn.mesh) return;
        const m = p.pawn.mesh;
        if (p.backflipTimer > 0) {
          p.backflipTimer = Math.max(0, p.backflipTimer - dt);
          const t = 1 - (p.backflipTimer / p.backflipDuration);
          const jumpArc = Math.sin(t * Math.PI) * 2.5;
          m.position.y = 0.18 + jumpArc;
          m.rotation.x = -t * Math.PI * 2;
          const stretch = 1 + Math.sin(t * Math.PI) * 0.18;
          m.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
          if (p.backflipTimer === 0) {
            m.rotation.x = 0;
            m.position.y = 0.18;
            m.scale.set(1, 1, 1);
          }
        } else if (turnPhase !== 'MOVING' || idx !== currentTurnIndex) {
          const pulse = 1 + Math.sin(nowSec * 4.5 + idx) * 0.045;
          m.scale.set(1 / Math.sqrt(pulse), pulse, 1 / Math.sqrt(pulse));
        }
      });

      // Warna Cincin Dadu Mengikuti Tim yang Sedang Jalan
      if (diceAuraRing && TEAMS[curr.teamId]) {
        diceAuraRing.material.color.setHex(TEAMS[curr.teamId].color);
      }

      if (turnPhase === 'WINNER_CELEBRATION') {
        winnerCountdown -= dt;
        const cdEl = document.getElementById('restart-countdown');
        if (cdEl) cdEl.textContent = String(Math.max(1, Math.ceil(winnerCountdown)));
        if (winnerCountdown <= 0) {
          initMatch(true);
        }
      } else if (turnPhase === 'WAITING_FOR_ROLL') {
        diceGroup.position.y = 3.55 + Math.sin(nowSec * 3.8) * 0.22;
        phaseTimer -= dt;
        if (phaseTimer <= 0) {
          // Penentuan angka dadu yang adil & pasti valid (1..6)
          if (curr.pawn.steps < 0 && Math.random() < 0.45) {
            diceValue = 6;
          } else {
            diceValue = Math.floor(Math.random() * 6) + 1;
          }
          turnPhase = 'ROLLING';
          phaseTimer = 0.9;
          diceBouncePhase = 0;
        }
      } else if (turnPhase === 'ROLLING') {
        phaseTimer -= dt;
        diceBouncePhase += dt * 11;
        diceGroup.position.y = 3.6 + Math.abs(Math.sin(diceBouncePhase)) * 1.45;
        diceMesh.rotation.x += dt * 18;
        diceMesh.rotation.y += dt * 22;
        diceMesh.rotation.z += dt * 14;

        if (phaseTimer <= 0) {
          // Kunci orientasi dadu tepat ke angka hasil (anti-miring / anti-bug visual)
          diceGroup.position.y = 3.6;
          const rot = DICE_FACE_ROTATIONS[diceValue] || { x: 0, z: 0 };
          diceMesh.rotation.set(rot.x, 0, rot.z);

          if (diceValue === 6) sfx.playSix();

          if (curr.pawn.steps < 0 && diceValue === 6) {
            moveStepsLeft = 1;
            hopProgress = 0;
            hopStartPos.copy(curr.pawn.mesh.position);
            hopEndPos.copy(getStepWorldPosition(curr.teamId, 0));
            turnPhase = 'MOVING';
          } else if (curr.pawn.steps >= 0 && curr.pawn.steps + diceValue <= 56) {
            moveStepsLeft = diceValue;
            hopProgress = 0;
            hopStartPos.copy(curr.pawn.mesh.position);
            hopEndPos.copy(getStepWorldPosition(curr.teamId, curr.pawn.steps + 1));
            turnPhase = 'MOVING';
          } else {
            // Jika melebihi kotak finish 56 atau masih di base dan tidak dapat 6 -> ganti giliran
            currentTurnIndex = (currentTurnIndex + 1) % players.length;
            updatePlayerRosterStrip();
            turnPhase = 'WAITING_FOR_ROLL';
            phaseTimer = 1.05;
          }
        }
      } else if (turnPhase === 'MOVING') {
        hopProgress += dt * 3.6;
        if (hopProgress < 1) {
          const ease = hopProgress * hopProgress * (3 - 2 * hopProgress);
          curr.pawn.mesh.position.lerpVectors(hopStartPos, hopEndPos, ease);
          curr.pawn.mesh.position.y = 0.18 + Math.sin(hopProgress * Math.PI) * 1.05;
          const squash = 1 + Math.sin(hopProgress * Math.PI) * 0.22;
          curr.pawn.mesh.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
        } else {
          curr.pawn.mesh.position.copy(hopEndPos);
          curr.pawn.mesh.position.y = 0.18;
          curr.pawn.mesh.scale.set(1, 1, 1);
          sfx.playHop();
          curr.pawn.steps = curr.pawn.steps < 0 ? 0 : curr.pawn.steps + 1;
          moveStepsLeft--;

          // Cek apakah pion sudah mencapai pusat kemenangan (step 56)
          if (curr.pawn.steps >= 56) {
            triggerMatchWin(curr);
            return;
          }

          if (moveStepsLeft > 0) {
            hopProgress = 0;
            hopStartPos.copy(curr.pawn.mesh.position);
            hopEndPos.copy(getStepWorldPosition(curr.teamId, curr.pawn.steps + 1));
          } else {
            // Cek makan pion lawan di lintasan umum (step 0..50 di luar petak bintang)
            if (curr.pawn.steps <= 50) {
              const myGlobalIdx = (TEAMS[curr.teamId].startIdx + curr.pawn.steps) % 52;
              if (!SAFE_INDICES.has(myGlobalIdx)) {
                players.forEach(other => {
                  if (other.id !== curr.id && other.pawn.steps >= 0 && other.pawn.steps <= 50) {
                    const otherGlobalIdx = (TEAMS[other.teamId].startIdx + other.pawn.steps) % 52;
                    if (otherGlobalIdx === myGlobalIdx) {
                      other.pawn.steps = -1;
                      sfx.playKick();
                      spawnConfettiBurst3D(curr.pawn.mesh.position, 0xff2a5f, 16);
                      pushActivityFeed('💥', `${formatActorTag(curr)} menendang ${formatActorTag(other)} pulang ke Base!`, 'border-rose-400/80', 'rgba(60, 12, 24, 0.90)');
                    }
                  }
                });
              }
            }

            if (diceValue !== 6) currentTurnIndex = (currentTurnIndex + 1) % players.length;
            updateTileClusters();
            updatePlayerRosterStrip();
            turnPhase = 'WAITING_FOR_ROLL';
            phaseTimer = 1.05;
          }
        }
      }

      camera.position.set(0, 21.5, 19.5);
      camera.lookAt(0, 0, 0.8);

      const rect = stage.getBoundingClientRect();
      const v = new THREE.Vector3();
      players.forEach((p, idx) => {
        p.tagEl.textContent = `P${idx + 1} - ${p.name}`;
        v.copy(p.pawn.mesh.position);
        v.y += 1.85;
        v.project(camera);
        p.tagEl.style.left = `${(v.x * 0.5 + 0.5) * rect.width}px`;
        p.tagEl.style.top = `${(-(v.y * 0.5) + 0.5) * rect.height}px`;
      });
    }

    function connectAutoTikTokBridge(wsUrl) {
      try {
        const ws = new WebSocket(wsUrl);
        ws.onopen = () => {
          pushActivityFeed('🔌', `Terhubung otomatis ke <span class="text-emerald-300 font-extrabold">TikTok LIVE Bridge</span> (${wsUrl})!`, 'border-emerald-400/80', 'rgba(10, 46, 36, 0.90)');
        };
        ws.onmessage = (ev) => {
          try {
            const events = extractTikTokEventsUniversal(JSON.parse(ev.data));
            events.forEach(item => {
              if (item.kind === 'CHAT') handleViewerChat(item.user, item.msg);
              else if (item.kind === 'LIKE') triggerPawnBackflip(item.user);
            });
          } catch (e) {}
        };
        ws.onclose = () => setTimeout(() => connectAutoTikTokBridge(wsUrl), 4000);
      } catch (e) {}
    }