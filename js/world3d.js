let scene, camera, renderer, boardGroup, envGroup, diceGroup, diceMesh, diceAuraRing, overlay2D, stage, centerGemMesh, ambientOrbs = [];
    let hemiLight, keyLight, rimLight;
    let boardOuterRimMesh, boardMainDeckMesh, boardInnerTrayMesh;
    let mainTrackCoords = [], homeStretchCoords = [[], [], [], []], baseSlotCoords = [[], [], [], []];
    let currentThemeIndex = -1;
    let animatedEnvProps = [];

    // Palet Warna Next-Gen High-Contrast (Vibrant & Jelas di Layar HP/PC)
    const TEAMS = [
      { id: 0, name: 'Merah', hex: '#ff2a5f', color: 0xff2a5f, lightColor: 0xff8fa3, startIdx: 0 },
      { id: 1, name: 'Biru', hex: '#0080ff', color: 0x0080ff, lightColor: 0x60a5fa, startIdx: 13 },
      { id: 2, name: 'Hijau', hex: '#00d26a', color: 0x00d26a, lightColor: 0x69f0ae, startIdx: 26 },
      { id: 3, name: 'Kuning', hex: '#ffb703', color: 0xffb703, lightColor: 0xffe57f, startIdx: 39 }
    ];

    // Daftar 5 Tema Latar & Papan Dinamis Setiap Match (Ngaruh ke Background & Material Papan Ludo)
    const ARENA_THEMES = [
      {
        id: 'beach',
        badge: '🏖️ Pantai Tropis',
        skyTop: '#0369a1',
        skyMid: '#38bdf8',
        skyBot: '#fde047',
        fogColor: 0x7dd3fc,
        hemiSky: 0xffffff,
        hemiGround: 0xfde047,
        keyColor: 0xfffbeb,
        rimColor: 0x06b6d4,
        boardRim: 0xd97706,   // Bingkai Kayu Tropis Hangat
        boardDeck: 0xfffbeb,  // Dek Pasir Putih Cerah
        boardTray: 0xfde68a   // Tray Pasir Pantai Keemasan
      },
      {
        id: 'city',
        badge: '🏙️ Kota Metropolitan',
        skyTop: '#090d16',
        skyMid: '#1e1b4b',
        skyBot: '#db2777',
        fogColor: 0x1e1b4b,
        hemiSky: 0xe0e7ff,
        hemiGround: 0x0f172a,
        keyColor: 0xf8fafc,
        rimColor: 0x38bdf8,
        boardRim: 0x0284c7,   // Bingkai Baja & Neon Cyan Kota
        boardDeck: 0xf8fafc,  // Dek Marmer Gedung Putih Bersih
        boardTray: 0x94a3b8   // Tray Aspal / Beton Kota
      },
      {
        id: 'station',
        badge: '🚉 Stasiun Kereta',
        skyTop: '#1e3a8a',
        skyMid: '#3b82f6',
        skyBot: '#bae6fd',
        fogColor: 0x93c5fd,
        hemiSky: 0xffffff,
        hemiGround: 0x475569,
        keyColor: 0xfff7ed,
        rimColor: 0xf97316,
        boardRim: 0xea580c,   // Bingkai Rel & Peron Oranye-Baja
        boardDeck: 0xf1f5f9,  // Dek Keramik Peron Terang
        boardTray: 0xcbd5e1   // Tray Baja Stasiun
      },
      {
        id: 'sakura',
        badge: '🌸 Taman Sakura',
        skyTop: '#831843',
        skyMid: '#f472b6',
        skyBot: '#fce7f3',
        fogColor: 0xfbcfe8,
        hemiSky: 0xfff1f2,
        hemiGround: 0xf472b6,
        keyColor: 0xffffff,
        rimColor: 0xf43f5e,
        boardRim: 0xdb2777,   // Bingkai Kayu Lacquer Sakura
        boardDeck: 0xfff1f2,  // Dek Putih Merah Muda Lembut
        boardTray: 0xfbcfe8   // Tray Kelopak Sakura
      },
      {
        id: 'sky',
        badge: '✨ Taman Langit',
        skyTop: '#311042',
        skyMid: '#6d28d9',
        skyBot: '#c4b5fd',
        fogColor: 0x5b21b6,
        hemiSky: 0xf5f3ff,
        hemiGround: 0x4c1d95,
        keyColor: 0xffffff,
        rimColor: 0x34d399,
        boardRim: 0xfacc15,   // Bingkai Emas Istana Awan
        boardDeck: 0xffffff,  // Dek Awan Putih Mengilap
        boardTray: 0xddd6fe   // Tray Kristal Langit
      }
    ];

    const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
    const TILE_SIZE = 1.32;

    // Pemetaan Orientasi Dadu Presisi Tinggi (BoxGeometry face order: +X=1, -X=6, +Y=2, -Y=5, +Z=3, -Z=4)
    const DICE_FACE_ROTATIONS = {
      1: { x: 0, z: Math.PI / 2 },    // +X menghadap +Y (atas)
      6: { x: 0, z: -Math.PI / 2 },   // -X menghadap +Y (atas)
      2: { x: 0, z: 0 },              // +Y menghadap +Y (atas)
      5: { x: Math.PI, z: 0 },        // -Y menghadap +Y (atas)
      3: { x: -Math.PI / 2, z: 0 },   // +Z menghadap +Y (atas)
      4: { x: Math.PI / 2, z: 0 }     // -Z menghadap +Y (atas)
    };

    function gridToWorld(gx, gz) {
      return new THREE.Vector3((gx - 7) * TILE_SIZE, 0.16, (gz - 7) * TILE_SIZE);
    }

    function createRoundedRectShape(width, height, radius) {
      const shape = new THREE.Shape();
      const x = -width / 2, y = -height / 2;
      shape.moveTo(x, y + radius);
      shape.lineTo(x, y + height - radius);
      shape.quadraticCurveTo(x, y + height, x + radius, y + height);
      shape.lineTo(x + width - radius, y + height);
      shape.quadraticCurveTo(x + width, y + height, x + width, y + height - radius);
      shape.lineTo(x + width, y + radius);
      shape.quadraticCurveTo(x + width, y, x + width - radius, y);
      shape.lineTo(x + radius, y);
      shape.quadraticCurveTo(x, y, x, y + radius);
      return shape;
    }

    function createBeveledTileMesh(size, height, radius, colorHex, roughness = 0.22, metalness = 0.08) {
      const shape = createRoundedRectShape(size, size, radius);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.048,
        bevelThickness: 0.048
      });
      geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness, metalness });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

    function createGradientSkyTexture(topHex, midHex, botHex) {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0.0, topHex);
      grad.addColorStop(0.55, midHex);
      grad.addColorStop(1.0, botHex);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
      return new THREE.CanvasTexture(canvas);
    }

    // Membangun Lingkungan 3D Stylized di Sekeliling Papan Sesuai Tema Match
    function buildEnvironmentPropsForTheme(themeId) {
      while (envGroup.children.length > 0) envGroup.remove(envGroup.children[0]);
      animatedEnvProps = [];

      if (themeId === 'beach') {
        // Lautan Biru Tosca + Pulau Pasir + Pohon Kelapa & Payung Pantai
        const ocean = new THREE.Mesh(
          new THREE.CylinderGeometry(80, 80, 1, 48),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.12, metalness: 0.25 })
        );
        ocean.position.y = -2.4;
        envGroup.add(ocean);

        const foamRing = new THREE.Mesh(
          new THREE.TorusGeometry(19.2, 0.35, 10, 64),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })
        );
        foamRing.rotation.x = Math.PI / 2;
        foamRing.position.y = -1.85;
        envGroup.add(foamRing);
        animatedEnvProps.push({ mesh: foamRing, type: 'pulseRing' });

        const sandIsland = new THREE.Mesh(
          new THREE.CylinderGeometry(18.8, 22.5, 1.4, 48),
          new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.65 })
        );
        sandIsland.position.y = -1.7;
        sandIsland.receiveShadow = true;
        envGroup.add(sandIsland);

        const treeSpots = [[-14.2, -13.2], [14.2, -13.2], [-14.2, 13.2], [14.2, 13.2]];
        treeSpots.forEach(([tx, tz]) => {
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.58, 5.4, 10),
            new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 })
          );
          trunk.position.set(tx, 0.9, tz);
          trunk.rotation.z = tx < 0 ? -0.16 : 0.16;
          envGroup.add(trunk);

          for (let l = 0; l < 6; l++) {
            const leaf = new THREE.Mesh(
              new THREE.ConeGeometry(1.35, 3.4, 6),
              new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 })
            );
            const ang = (l / 6) * Math.PI * 2;
            leaf.position.set(tx + Math.cos(ang) * 1.15, 3.5, tz + Math.sin(ang) * 1.15);
            leaf.rotation.z = Math.cos(ang) * 1.12;
            leaf.rotation.x = Math.sin(ang) * 1.12;
            envGroup.add(leaf);
          }
        });
      } else if (themeId === 'city') {
        // Plaza Kota Modern + Gedung Pencakar Langit dengan Lampu Neon & Helipad
        const plaza = new THREE.Mesh(
          new THREE.CylinderGeometry(52, 52, 1.2, 48),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
        );
        plaza.position.y = -2.1;
        envGroup.add(plaza);

        const buildingColors = [0x334155, 0x475569, 0x1e1b4b, 0x312e81];
        for (let i = 0; i < 18; i++) {
          const ang = (i / 18) * Math.PI * 2;
          const dist = 19.5 + (i % 3) * 3.8;
          const h = 7.5 + (i % 5) * 3.4;
          const bldg = new THREE.Mesh(
            new THREE.BoxGeometry(3.6, h, 3.6),
            new THREE.MeshStandardMaterial({ color: buildingColors[i % buildingColors.length], roughness: 0.25, metalness: 0.45 })
          );
          bldg.position.set(Math.cos(ang) * dist, h / 2 - 2.1, Math.sin(ang) * dist);
          envGroup.add(bldg);

          const roofNeon = new THREE.Mesh(
            new THREE.BoxGeometry(3.7, 0.28, 3.7),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xf43f5e })
          );
          roofNeon.position.set(bldg.position.x, h - 2.0, bldg.position.z);
          envGroup.add(roofNeon);
        }
      } else if (themeId === 'station') {
        // Stasiun Kereta Ekspres + Rel Ganda + 2 Rangkaian Kereta Bergerak
        const stationDeck = new THREE.Mesh(
          new THREE.CylinderGeometry(48, 48, 1.2, 48),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 })
        );
        stationDeck.position.y = -2.1;
        envGroup.add(stationDeck);

        [-15.5, 15.5].forEach((rz, idx) => {
          const railBed = new THREE.Mesh(
            new THREE.BoxGeometry(70, 0.32, 3.4),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
          );
          railBed.position.set(0, -1.4, rz);
          envGroup.add(railBed);

          const train = new THREE.Group();
          const body = new THREE.Mesh(
            new THREE.BoxGeometry(18, 2.7, 2.5),
            new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xf97316 : 0x0284c7, roughness: 0.22 })
          );
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(18.1, 0.55, 2.55),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          const headlight = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 10, 10),
            new THREE.MeshBasicMaterial({ color: 0xfef08a })
          );
          headlight.position.set(idx === 0 ? 9.05 : -9.05, -0.3, 0);
          train.add(body, stripe, headlight);
          train.position.set(idx === 0 ? -12 : 12, 0.15, rz);
          envGroup.add(train);
          animatedEnvProps.push({ mesh: train, type: 'train', dir: idx === 0 ? 1 : -1 });
        });
      } else if (themeId === 'sakura') {
        // Taman Sakura Jepang dengan Pohon Bunga Pink & Jembatan Lengkung
        const gardenFloor = new THREE.Mesh(
          new THREE.CylinderGeometry(44, 44, 1.2, 48),
          new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.6 })
        );
        gardenFloor.position.y = -2.1;
        envGroup.add(gardenFloor);

        const sakuraSpots = [[-14.5, -13], [14.5, -13], [-14.5, 13], [14.5, 13]];
        sakuraSpots.forEach(([sx, sz]) => {
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.38, 0.62, 4.6, 10),
            new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.8 })
          );
          trunk.position.set(sx, 0.4, sz);
          envGroup.add(trunk);

          const crown = new THREE.Mesh(
            new THREE.DodecahedronGeometry(2.6, 1),
            new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.35 })
          );
          crown.position.set(sx, 3.2, sz);
          envGroup.add(crown);
        });
      } else {
        // Taman Langit: Pulau Awan & Cincin Kristal Emas Berputar
        const cloudBase = new THREE.Mesh(
          new THREE.CylinderGeometry(24, 30, 1.4, 48),
          new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.45 })
        );
        cloudBase.position.y = -2.1;
        envGroup.add(cloudBase);

        const crystalRing = new THREE.Mesh(
          new THREE.TorusGeometry(17.2, 0.18, 12, 64),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72 })
        );
        crystalRing.rotation.x = Math.PI / 2;
        crystalRing.position.y = -1.35;
        envGroup.add(crystalRing);
        animatedEnvProps.push({ mesh: crystalRing, type: 'spinRing' });
      }
    }

    function applyRandomArenaTheme() {
      let nextIdx = Math.floor(Math.random() * ARENA_THEMES.length);
      if (nextIdx === currentThemeIndex) nextIdx = (nextIdx + 1) % ARENA_THEMES.length;
      currentThemeIndex = nextIdx;
      const theme = ARENA_THEMES[currentThemeIndex];

      scene.background = createGradientSkyTexture(theme.skyTop, theme.skyMid, theme.skyBot);
      scene.fog = new THREE.FogExp2(theme.fogColor, 0.007);

      if (hemiLight) {
        hemiLight.color.setHex(theme.hemiSky);
        hemiLight.groundColor.setHex(theme.hemiGround);
      }
      if (keyLight) keyLight.color.setHex(theme.keyColor);
      if (rimLight) rimLight.color.setHex(theme.rimColor);

      // Ubah warna & material papan Ludo mengikuti tema match
      if (boardOuterRimMesh) boardOuterRimMesh.material.color.setHex(theme.boardRim);
      if (boardMainDeckMesh) boardMainDeckMesh.material.color.setHex(theme.boardDeck);
      if (boardInnerTrayMesh) boardInnerTrayMesh.material.color.setHex(theme.boardTray);

      buildEnvironmentPropsForTheme(theme.id);

      const badge = document.getElementById('scene-badge');
      if (badge) badge.textContent = theme.badge;
      return theme;
    }

    function initThreeWorld() {
      stage = document.getElementById('stream-stage');
      overlay2D = document.getElementById('overlay-2d');
      if (IS_HORIZONTAL_MODE) stage.classList.add('mode-horizontal');

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(IS_HORIZONTAL_MODE ? 39 : 43, IS_HORIZONTAL_MODE ? 16 / 9 : 9 / 16, 0.5, 500);
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      const threeHost = document.getElementById('three-container');
      threeHost.innerHTML = ''; // pastikan tidak ada canvas lama/dobel
      threeHost.appendChild(renderer.domElement);

      const onResize = () => {
        const rect = stage.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          camera.aspect = rect.width / rect.height;
          camera.updateProjectionMatrix();
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
          renderer.setSize(rect.width, rect.height);
        }
      };
      window.addEventListener('resize', onResize);
      onResize();

      hemiLight = new THREE.HemisphereLight(0xffffff, 0x312e81, 0.92);
      scene.add(hemiLight);

      keyLight = new THREE.DirectionalLight(0xfffbeb, 1.12);
      keyLight.position.set(16, 36, 20);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 2048;
      keyLight.shadow.mapSize.height = 2048;
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
      rimLight.position.set(-22, 18, -20);
      scene.add(rimLight);

      envGroup = new THREE.Group();
      scene.add(envGroup);

      ambientOrbs = [];
      const orbGeo = new THREE.SphereGeometry(0.22, 12, 12);
      const orbColors = [0xfacc15, 0x38bdf8, 0xf472b6, 0x34d399];
      for (let i = 0; i < 20; i++) {
        const orb = new THREE.Mesh(
          orbGeo,
          new THREE.MeshBasicMaterial({ color: orbColors[i % orbColors.length], transparent: true, opacity: 0.72 })
        );
        const angle = (i / 20) * Math.PI * 2;
        const radius = 14 + (i % 5) * 3.5;
        orb.position.set(Math.cos(angle) * radius, 1.5 + (i % 6) * 2.0, Math.sin(angle) * radius);
        scene.add(orb);
        ambientOrbs.push({ mesh: orb, baseY: orb.position.y, speed: 0.8 + (i % 4) * 0.3, phase: i });
      }

      boardGroup = new THREE.Group();
      scene.add(boardGroup);
      buildModernStylizedLudoBoard();
      applyRandomArenaTheme();

      // Dadu 3D Modern Anti-Bug (Mesh Tunggal dengan Tekstur Tajam & Cincin Sorot)
      diceGroup = new THREE.Group();
      diceGroup.position.set(0, 3.8, 0);
      scene.add(diceGroup);

      const diceMats = [1, 6, 2, 5, 3, 4].map(v => new THREE.MeshStandardMaterial({
        map: makeModernDiceFaceTex(v),
        roughness: 0.14,
        metalness: 0.04
      }));
      diceMesh = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75), diceMats);
      diceMesh.castShadow = true;
      diceGroup.add(diceMesh);

      diceAuraRing = new THREE.Mesh(
        new THREE.RingGeometry(1.0, 1.38, 32),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      diceAuraRing.rotation.x = -Math.PI / 2;
      diceAuraRing.position.set(0, 0.36, 0);
      scene.add(diceAuraRing);
    }

    function makeModernDiceFaceTex(val) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');

      const bgGrad = ctx.createLinearGradient(0, 0, 256, 256);
      bgGrad.addColorStop(0, '#ffffff');
      bgGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 16;
      ctx.strokeRect(8, 8, 240, 240);

      const pips = {
        1: [[128, 128]], 2: [[72, 72], [184, 184]], 3: [[68, 68], [128, 128], [188, 188]],
        4: [[72, 72], [184, 72], [72, 184], [184, 184]], 5: [[72, 72], [184, 72], [128, 128], [72, 184], [184, 184]],
        6: [[76, 60], [180, 60], [76, 128], [180, 128], [76, 196], [180, 196]]
      };

      const isSpecial = val === 6 || val === 1;
      (pips[val] || []).forEach(([px, py]) => {
        const r = val === 1 ? 42 : 26;
        ctx.beginPath();
        ctx.arc(px, py + 4, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fill();

        const pipGrad = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, 2, px, py, r);
        if (isSpecial) {
          pipGrad.addColorStop(0, '#ff4d6d');
          pipGrad.addColorStop(1, '#c9184a');
        } else {
          pipGrad.addColorStop(0, '#1e293b');
          pipGrad.addColorStop(1, '#020617');
        }
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = pipGrad;
        ctx.fill();
      });
      return new THREE.CanvasTexture(c);
    }

    function buildModernStylizedLudoBoard() {
      const boardSize = 15 * TILE_SIZE + 0.65;

      // 3 Lapis Papan Modern (Bingkai Luar Metalik/Tema, Dek Utama Rounded, & Inner Tray)
      boardOuterRimMesh = createBeveledTileMesh(boardSize + 1.05, 0.48, 1.4, 0xf59e0b, 0.22, 0.55);
      boardOuterRimMesh.position.y = -0.08;

      boardMainDeckMesh = createBeveledTileMesh(boardSize + 0.3, 0.42, 1.18, 0xffffff, 0.28, 0.04);
      boardMainDeckMesh.position.y = 0.06;

      boardInnerTrayMesh = createBeveledTileMesh(boardSize - 0.32, 0.18, 0.96, 0xe2e8f0, 0.45, 0.02);
      boardInnerTrayMesh.position.y = 0.14;

      boardGroup.add(boardOuterRimMesh, boardMainDeckMesh, boardInnerTrayMesh);

      const pathGrid = [
        [1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],
        [8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],
        [13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14],
        [6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6]
      ];
      mainTrackCoords = pathGrid.map(([gx, gz]) => gridToWorld(gx, gz));

      mainTrackCoords.forEach((pos, idx) => {
        let col = 0xffffff;
        if (idx === 0) col = TEAMS[0].color;
        else if (idx === 13) col = TEAMS[1].color;
        else if (idx === 26) col = TEAMS[2].color;
        else if (idx === 39) col = TEAMS[3].color;
        else if (SAFE_INDICES.has(idx)) col = 0xfef08a;

        const tile = createBeveledTileMesh(TILE_SIZE * 0.86, 0.16, 0.26, col, 0.18, 0.06);
        tile.position.set(pos.x, 0.22, pos.z);
        boardGroup.add(tile);

        if (SAFE_INDICES.has(idx)) {
          const isStart = [0, 13, 26, 39].includes(idx);
          const starBadge = new THREE.Mesh(
            new THREE.CylinderGeometry(0.36, 0.36, 0.06, 5),
            new THREE.MeshStandardMaterial({
              color: isStart ? 0xffffff : 0xf59e0b,
              roughness: 0.18,
              metalness: isStart ? 0.1 : 0.45
            })
          );
          starBadge.position.set(pos.x, 0.28, pos.z);
          boardGroup.add(starBadge);
        }
      });

      const homeGrids = [
        [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]], [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
        [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]], [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]
      ];
      homeGrids.forEach((coords, tIdx) => {
        homeStretchCoords[tIdx] = coords.map(([gx, gz], stepIdx) => {
          const pos = gridToWorld(gx, gz);
          if (stepIdx < 5) {
            const tile = createBeveledTileMesh(TILE_SIZE * 0.86, 0.16, 0.26, TEAMS[tIdx].color, 0.16, 0.08);
            tile.position.set(pos.x, 0.23, pos.z);
            boardGroup.add(tile);
          }
          return pos;
        });
      });

      // 4 Rumah Base Modern dengan Bantalan Putih Mengilap & Cincin Emas
      [{ tIdx: 0, gx: 2.5, gz: 2.5 }, { tIdx: 1, gx: 11.5, gz: 2.5 }, { tIdx: 2, gx: 11.5, gz: 11.5 }, { tIdx: 3, gx: 2.5, gz: 11.5 }].forEach(({ tIdx, gx, gz }) => {
        const center = gridToWorld(gx, gz);
        const yardSize = 5.75 * TILE_SIZE;

        const yardOuter = createBeveledTileMesh(yardSize, 0.20, 0.85, TEAMS[tIdx].color, 0.18, 0.06);
        yardOuter.position.set(center.x, 0.24, center.z);

        const yardCushion = createBeveledTileMesh(yardSize * 0.72, 0.18, 0.68, 0xffffff, 0.22, 0.02);
        yardCushion.position.set(center.x, 0.32, center.z);

        boardGroup.add(yardOuter, yardCushion);

        baseSlotCoords[tIdx] = [[-1.12, -1.12], [1.12, 1.12]].map(([ox, oz]) => {
          const pPos = new THREE.Vector3(center.x + ox, 0.36, center.z + oz);

          const goldRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.68, 0.075, 12, 32),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.18 })
          );
          goldRing.rotation.x = Math.PI / 2;
          goldRing.position.set(pPos.x, 0.35, pPos.z);

          const pad = new THREE.Mesh(
            new THREE.CylinderGeometry(0.64, 0.67, 0.08, 28),
            new THREE.MeshStandardMaterial({ color: TEAMS[tIdx].color, roughness: 0.18 })
          );
          pad.position.set(pPos.x, 0.34, pPos.z);

          boardGroup.add(goldRing, pad);
          return pPos;
        });
      });

      // Pusat Kemenangan Ludo 3x3 Asli (4 Segitiga Warna Vibrant + Medali Emas + Permata Berputar)
      const centerZoneSize = 2.86 * TILE_SIZE;
      const centerCanvas = document.createElement('canvas');
      centerCanvas.width = 512; centerCanvas.height = 512;
      const cctx = centerCanvas.getContext('2d');

      const drawModernTri = (p1, p2, c1, c2) => {
        const grad = cctx.createLinearGradient(256, 256, (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2);
        grad.addColorStop(0, c1);
        grad.addColorStop(1, c2);
        cctx.beginPath();
        cctx.moveTo(256, 256);
        cctx.lineTo(p1[0], p1[1]);
        cctx.lineTo(p2[0], p2[1]);
        cctx.closePath();
        cctx.fillStyle = grad;
        cctx.fill();
        cctx.strokeStyle = '#ffffff';
        cctx.lineWidth = 10;
        cctx.stroke();
      };
      drawModernTri([0, 0], [0, 512], '#ff5c7c', '#ff2a5f');     // Kiri - Merah
      drawModernTri([0, 0], [512, 0], '#38bdf8', '#0080ff');     // Atas - Biru
      drawModernTri([512, 0], [512, 512], '#4ade80', '#00d26a'); // Kanan - Hijau
      drawModernTri([0, 512], [512, 512], '#fde047', '#ffb703'); // Bawah - Kuning

      cctx.beginPath();
      cctx.arc(256, 256, 94, 0, Math.PI * 2);
      cctx.fillStyle = '#facc15';
      cctx.fill();
      cctx.lineWidth = 14;
      cctx.strokeStyle = '#ffffff';
      cctx.stroke();

      const centerTex = new THREE.CanvasTexture(centerCanvas);
      const centerSquare = new THREE.Mesh(
        new THREE.BoxGeometry(centerZoneSize, 0.22, centerZoneSize),
        [
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.2 }),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.2 }),
          new THREE.MeshStandardMaterial({ map: centerTex, roughness: 0.2 }),
          new THREE.MeshStandardMaterial({ color: 0xfacc15 }),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.2 }),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.2 })
        ]
      );
      centerSquare.position.set(0, 0.22, 0);
      centerSquare.receiveShadow = true;

      const centerMedalRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.74, 0.09, 14, 36),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.7, roughness: 0.15 })
      );
      centerMedalRing.rotation.x = Math.PI / 2;
      centerMedalRing.position.set(0, 0.35, 0);

      centerGemMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.46, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfacc15, emissiveIntensity: 0.55, roughness: 0.1 })
      );
      centerGemMesh.position.set(0, 0.88, 0);

      boardGroup.add(centerSquare, centerMedalRing, centerGemMesh);
    }

    function createPawnMesh(teamColorHex) {
      const grp = new THREE.Group();
      const vinylMat = new THREE.MeshStandardMaterial({
        color: teamColorHex,
        roughness: 0.15,
        metalness: 0.1
      });
      const whiteGlossMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.14,
        metalness: 0.08
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.2,
        metalness: 0.65
      });

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.60, 0.16, 28), whiteGlossMat);
      plinth.position.y = 0.08;
      plinth.castShadow = true;

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.52, 0.90, 28), vinylMat);
      body.position.y = 0.58;
      body.castShadow = true;

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.068, 12, 28), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.00;

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 28), vinylMat);
      head.position.y = 1.38;
      head.castShadow = true;

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      [-0.14, 0.14].forEach(ex => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), eyeMat);
        eye.position.set(ex, 1.42, 0.37);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeHighlightMat);
        glint.position.set(ex + 0.02, 1.44, 0.42);
        grp.add(eye, glint);
      });

      const crest = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), goldMat);
      crest.position.set(0, 1.82, 0);

      grp.add(plinth, body, collar, head, crest);
      return grp;
    }