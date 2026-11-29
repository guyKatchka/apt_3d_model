  // --- Scene, Renderer & Sky Daylight Setup ---
  const container = document.getElementById('canvas-container');
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: window.location.search.includes('static=1')
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const fogDayColor = new THREE.Color(0xdce8f0);
  const fogNightColor = new THREE.Color(0x0b1220);
  scene.fog = new THREE.FogExp2(0xdce8f0, 0.0019);

  // Dynamic Day <-> Night Sky Gradient Dome (smoothly blends from clear park daylight to starry night sky)
  const skyCanvas = makeCanvas(128, 256);
  const sctx = skyCanvas.getContext('2d');
  const skyStars = (function() {
    let sd = 7731;
    const rnd = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };
    const arr = [];
    for (let i = 0; i < 42; i++) {
      arr.push([rnd() * 128, rnd() * 145, 0.6 + rnd() * 1.1, 0.35 + rnd() * 0.60]);
    }
    return arr;
  })();
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;

  function lerpHexColor(c1, c2, t) {
    const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
    const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
    const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function updateSkyTexture(nightT) {
    const t = Math.max(0, Math.min(1, nightT));
    const skyGrad = sctx.createLinearGradient(0, 0, 0, 256);
    skyGrad.addColorStop(0.00, lerpHexColor('#6ba4d8', '#050913', t));
    skyGrad.addColorStop(0.44, lerpHexColor('#b8d7ef', '#0c1628', t));
    skyGrad.addColorStop(0.68, lerpHexColor('#e5eef4', '#16233a', t));
    skyGrad.addColorStop(0.82, lerpHexColor('#d8e3cf', '#111924', t));
    skyGrad.addColorStop(1.00, lerpHexColor('#8ba878', '#0b1215', t));
    sctx.fillStyle = skyGrad;
    sctx.fillRect(0, 0, 128, 256);
    if (t > 0.30) {
      const sa = (t - 0.30) / 0.70;
      for (let i = 0; i < skyStars.length; i++) {
        const [sx, sy, sr, baseA] = skyStars[i];
        sctx.fillStyle = `rgba(240,246,255,${(sa * baseA).toFixed(3)})`;
        sctx.beginPath();
        sctx.arc(sx, sy, sr, 0, Math.PI * 2);
        sctx.fill();
      }
    }
    skyTex.needsUpdate = true;
  }
  updateSkyTexture(0);
  scene.background = skyTex;

  // Dual Procedural ArchViz PMREM Environment Maps:
  // - envMapDay: bright neutral warm studio bounce for daytime
  // - envMapNight: dim warm 2800K indoor bounce so mirrors/metals/stone look authentic at night & with closed shutters
  let envMapDay = null, envMapNight = null;
  (function buildPMREMEnvs() {
    const pmrem = new THREE.PMREMGenerator(renderer);

    function makeEnv(domeHex, floorHex, panelHex) {
      const envScene = new THREE.Scene();
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(20, 20, 14),
        new THREE.MeshBasicMaterial({ color: domeHex, side: THREE.BackSide })
      );
      envScene.add(dome);
      const floorBounce = new THREE.Mesh(
        new THREE.CircleGeometry(18, 24),
        new THREE.MeshBasicMaterial({ color: floorHex, side: THREE.DoubleSide })
      );
      floorBounce.rotation.x = -Math.PI / 2;
      floorBounce.position.y = -3;
      envScene.add(floorBounce);
      for (const [wx, wy, wz] of [[0, 4, -12], [-12, 4, 0], [10, 5, -8]]) {
        const panel = new THREE.Mesh(
          new THREE.PlaneGeometry(8, 5),
          new THREE.MeshBasicMaterial({ color: panelHex, side: THREE.DoubleSide })
        );
        panel.position.set(wx, wy, wz);
        panel.lookAt(0, 0, 0);
        envScene.add(panel);
      }
      return pmrem.fromScene(envScene, 0.04).texture;
    }

    envMapDay = makeEnv(0xf0ebe2, 0xdfd5c5, 0xfffcf7);
    envMapNight = makeEnv(0x282019, 0x1e1812, 0x4a3928);
    scene.environment = envMapDay;
    pmrem.dispose();
  })();

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.08, 360);

  // Groups
  const worldGroup = new THREE.Group();
  const ceilingGroup = new THREE.Group();  // Hidden in Dollhouse mode
  const wallCapsGroup = new THREE.Group(); // Shown ONLY in Dollhouse mode (prevents ceiling seam lines!)
  wallCapsGroup.visible = false;
  const wallColliders = []; // Array of {minX, maxX, minZ, maxZ}
  const interactiveDoors = [];
  scene.add(worldGroup);
  scene.add(ceilingGroup);
  scene.add(wallCapsGroup);

  const exteriorDayCompMats = []; // Outdoor park materials kept sunny in Day + Closed Shutters
  const nightParkFadeMats = [];   // Lit windows & promenade path glows faded in during Night Mode
  const nightParkGroup = new THREE.Group();
  nightParkGroup.visible = false;

  // --- Exterior Flat Park Scenery with Pedestrian Promenade & Opposite Buildings ---
  (function buildParkScenery() {
    const parkGrp = new THREE.Group();
    const groundY = -14.0; // Flat urban park level below Floor 7

    // 1. Flat expansive green park lawn (no hills!)
    const parkGround = new THREE.Mesh(new THREE.CircleGeometry(290, 64), MAT.parkGrass);
    parkGround.rotation.x = -Math.PI / 2;
    parkGround.position.set(6.0, groundY, 5.0);
    parkGrp.add(parkGround);

    // 2. Central Paved Pedestrian Promenade (טיילת הולכי רגל רחבה) + Connecting Park Walkways
    const promMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.85, envMapIntensity: 0.12 });
    const promBorderMat = new THREE.MeshStandardMaterial({ color: 0xcfc5b6, roughness: 0.88 });
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x9b7650, roughness: 0.72 });

    // Wide main East-West pedestrian promenade across the North park (Z = -48, width 6.5m)
    const mainPromBorder = new THREE.Mesh(new THREE.PlaneGeometry(240, 7.6), promBorderMat);
    mainPromBorder.rotation.x = -Math.PI / 2;
    mainPromBorder.position.set(8, groundY + 0.04, -48);
    parkGrp.add(mainPromBorder);

    const mainProm = new THREE.Mesh(new THREE.PlaneGeometry(240, 6.2), promMat);
    mainProm.rotation.x = -Math.PI / 2;
    mainProm.position.set(8, groundY + 0.07, -48);
    parkGrp.add(mainProm);

    // Secondary North-South & West pedestrian walkways
    const nsWalk = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 95), promMat);
    nsWalk.rotation.x = -Math.PI / 2;
    nsWalk.position.set(-4, groundY + 0.06, -68);
    parkGrp.add(nsWalk);

    const westProm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 210), promMat);
    westProm.rotation.x = -Math.PI / 2;
    westProm.position.set(-34, groundY + 0.06, 8);
    parkGrp.add(westProm);

    // Wooden benches & pergolas along the pedestrian promenade
    for (let bx = -44; bx <= 56; bx += 16) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.65), benchMat);
      b1.position.set(bx, groundY + 0.32, -44.4);
      parkGrp.add(b1);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.65), benchMat);
      b2.position.set(bx + 8, groundY + 0.32, -51.6);
      parkGrp.add(b2);
    }
    for (const [px, pz] of [[12, -48], [-22, -48], [-34, 4]]) {
      const pg = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.20, 3.6), benchMat);
      pg.position.set(px, groundY + 3.0, pz);
      parkGrp.add(pg);
    }

    // 3. Lush Park Trees on the Flat Lawn (avoiding promenade pavement & building footprint)
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 1, 7);
    const canopyGeo = new THREE.SphereGeometry(1, 10, 8);
    const shadowGeo = new THREE.CircleGeometry(1, 12);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b533e, roughness: 0.9 });
    const treeShadMat = new THREE.MeshBasicMaterial({ color: 0x344e28, transparent: true, opacity: 0.30, depthWrite: false });
    const foliageMats = [
      new THREE.MeshStandardMaterial({ color: 0x4f7d3b, roughness: 0.84, envMapIntensity: 0.14 }),
      new THREE.MeshStandardMaterial({ color: 0x639048, roughness: 0.84, envMapIntensity: 0.14 }),
      new THREE.MeshStandardMaterial({ color: 0x3e6832, roughness: 0.86, envMapIntensity: 0.12 }),
      new THREE.MeshStandardMaterial({ color: 0x769e54, roughness: 0.82, envMapIntensity: 0.15 })
    ];

    function addParkTree(tx, ty, tz, h, spread, matIdx, cypress) {
      const tg = new THREE.Group();
      tg.position.set(tx, ty, tz);
      const tr = new THREE.Mesh(trunkGeo, trunkMat);
      tr.scale.set(1, h * 0.45, 1);
      tr.position.y = h * 0.225;
      tg.add(tr);

      const fm = foliageMats[matIdx % foliageMats.length];
      if (cypress) {
        const c1 = new THREE.Mesh(canopyGeo, foliageMats[2]);
        c1.scale.set(spread * 0.45, h * 0.52, spread * 0.45);
        c1.position.y = h * 0.62;
        tg.add(c1);
      } else {
        const puffs = [[0, h * 0.68, 0, 1.0], [-0.42, h * 0.58, 0.28, 0.78], [0.45, h * 0.60, -0.25, 0.82], [0.12, h * 0.56, 0.42, 0.74]];
        for (const [ox, oy, oz, sc] of puffs) {
          const p = new THREE.Mesh(canopyGeo, fm);
          p.scale.set(spread * sc, spread * sc * 0.78, spread * sc);
          p.position.set(ox * spread, oy, oz * spread);
          tg.add(p);
        }
      }
      const sh = new THREE.Mesh(shadowGeo, treeShadMat);
      sh.rotation.x = -Math.PI / 2;
      sh.scale.setScalar(spread * 1.25);
      sh.position.y = 0.05;
      tg.add(sh);
      parkGrp.add(tg);
    }

    let tSeed = 2026;
    const trnd = () => { tSeed = (tSeed * 1664525 + 1013904223) % 4294967296; return tSeed / 4294967296; };
    for (let i = 0; i < 92; i++) {
      const ang = (i / 92) * Math.PI * 2 + (trnd() - 0.5) * 0.12;
      const dist = 22 + Math.pow(trnd(), 0.78) * 92;
      const tx = 6 + Math.cos(ang) * dist;
      const tz = 5 + Math.sin(ang) * dist;
      if (Math.abs(tz + 48) < 5.2 || Math.abs(tx + 34) < 3.8) continue; // Keep walkways clear!
      const th = 7.5 + trnd() * 6.5;
      const sp = 2.5 + trnd() * 2.2;
      addParkTree(tx, groundY, tz, th, sp, i % 4, i % 10 === 0);
    }

    // 4. Residential Buildings Opposite the Park (clean flat horizon at 118-150m) + Warm Night Windows!
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.78, envMapIntensity: 0.18 });
    const bldgBalcMat = new THREE.MeshStandardMaterial({ color: 0xc2ccd4, roughness: 0.45, metalness: 0.25 });
    const nightWinWarmMat = new THREE.MeshBasicMaterial({ color: 0xffe2ac, transparent: true, opacity: 0, depthWrite: false });
    const nightWinSoftMat = new THREE.MeshBasicMaterial({ color: 0xffcf86, transparent: true, opacity: 0, depthWrite: false });
    nightParkFadeMats.push({ mat: nightWinWarmMat, maxOp: 0.90 }, { mat: nightWinSoftMat, maxOp: 0.78 });
    const winGeoH = new THREE.PlaneGeometry(2.1, 1.35);

    const towers = [
      [-78, -125, 22, 36, 18], [-22, -134, 26, 40, 20], [38, -128, 24, 38, 18], [96, -122, 22, 34, 18],
      [-128, -48, 20, 35, 22], [-132, 24, 22, 38, 20], [-124, 88, 22, 34, 18]
    ];
    let wSeed = 5150;
    const wrnd = () => { wSeed = (wSeed * 1664525 + 1013904223) % 4294967296; return wSeed / 4294967296; };
    for (const [bx, bz, bw, bh, bd] of towers) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bldgMat);
      b.position.set(bx, groundY + bh / 2, bz);
      parkGrp.add(b);
      const faceEast = bx < -100;
      for (let fy = 4; fy < bh - 2; fy += 3.3) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.85, bd + 0.6), bldgBalcMat);
        band.position.set(bx, groundY + fy, bz);
        parkGrp.add(band);
        // Scattered warm lit apartment windows at night facing our apartment
        const cols = 4;
        for (let ci = 0; ci < cols; ci++) {
          if (wrnd() > 0.42) continue;
          const wm = new THREE.Mesh(winGeoH, wrnd() > 0.45 ? nightWinWarmMat : nightWinSoftMat);
          const offset = ((ci + 0.5) / cols - 0.5) * ((faceEast ? bd : bw) - 4.0);
          if (faceEast) {
            wm.rotation.y = Math.PI / 2;
            wm.position.set(bx + bw / 2 + 0.12, groundY + fy + 1.45, bz + offset);
          } else {
            wm.position.set(bx + offset, groundY + fy + 1.45, bz + bd / 2 + 0.12);
          }
          nightParkGroup.add(wm);
        }
      }
    }

    // Warm Night Promenade Path Lamps & Soft Ground Glow Pools along Park Walkways
    const pathPoolCanvas = makeCanvas(64, 64);
    const ppCtx = pathPoolCanvas.getContext('2d');
    const ppGrad = ppCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    ppGrad.addColorStop(0, 'rgba(255,222,162,0.58)');
    ppGrad.addColorStop(1, 'rgba(255,222,162,0)');
    ppCtx.fillStyle = ppGrad;
    ppCtx.fillRect(0, 0, 64, 64);
    const pathPoolMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(pathPoolCanvas), transparent: true, opacity: 0, depthWrite: false
    });
    const bollardBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8ba, transparent: true, opacity: 0 });
    nightParkFadeMats.push({ mat: pathPoolMat, maxOp: 0.85 }, { mat: bollardBulbMat, maxOp: 0.95 });
    const bollardPostGeo = new THREE.CylinderGeometry(0.10, 0.12, 3.2, 8);
    const bollardHeadGeo = new THREE.SphereGeometry(0.24, 10, 8);
    const poolGeo = new THREE.PlaneGeometry(8.5, 8.5);
    const bollardPostMat = new THREE.MeshStandardMaterial({ color: 0x2d323a, roughness: 0.5 });

    const lampCoords = [];
    for (let lx = -56; lx <= 68; lx += 18) lampCoords.push([lx, -44.2], [lx + 9, -51.8]);
    for (let lz = -36; lz <= 44; lz += 20) lampCoords.push([-31.4, lz]);
    for (const [lx, lz] of lampCoords) {
      const post = new THREE.Mesh(bollardPostGeo, bollardPostMat);
      post.position.set(lx, groundY + 1.6, lz);
      parkGrp.add(post);
      const bulb = new THREE.Mesh(bollardHeadGeo, bollardBulbMat);
      bulb.position.set(lx, groundY + 3.28, lz);
      nightParkGroup.add(bulb);
      const pool = new THREE.Mesh(poolGeo, pathPoolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lx, groundY + 0.11, lz);
      nightParkGroup.add(pool);
    }

    // Immediate Building Podium / Surrounding Plaza below Floor 7
    const podiumMat = new THREE.MeshStandardMaterial({ color: 0xded9cf, roughness: 0.85 });
    const podium = new THREE.Mesh(new THREE.BoxGeometry(14.5, 15.4, 16.0), podiumMat);
    podium.position.set(5.8, -7.75, 5.8);
    parkGrp.add(podium);

    // Register exterior park materials so Day + Closed Shutters keeps the outside park bright & sunny!
    for (const [m, hex] of [
      [MAT.parkGrass, 0x5c8444], [promMat, 0xe6ddd0], [promBorderMat, 0xcfc5b6],
      [benchMat, 0x9b7650], [trunkMat, 0x6b533e], [bldgMat, 0xe6e2da],
      [bldgBalcMat, 0xc2ccd4], [podiumMat, 0xded9cf], [MAT.floorBalconyDeck, 0xa4866a],
      [foliageMats[0], 0x4f7d3b], [foliageMats[1], 0x639048], [foliageMats[2], 0x3e6832], [foliageMats[3], 0x769e54]
    ]) {
      exteriorDayCompMats.push({ mat: m, col: new THREE.Color(hex) });
    }

    parkGrp.add(nightParkGroup);
    scene.add(parkGrp);
  })();

  // Building floor slab underneath apartment so Dollhouse view sits on a clean architectural plinth
  function makePlinthSlab(x1, z1, x2, z2, yTop, thickness, mat) {
    const g = new THREE.BoxGeometry(x2 - x1, thickness, z2 - z1);
    const m = new THREE.Mesh(g, mat);
    m.position.set((x1 + x2) / 2, yTop - thickness / 2, (z1 + z2) / 2);
    m.receiveShadow = true;
    worldGroup.add(m);
    return m;
  }
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xd5cfc5, roughness: 0.85 });
  exteriorDayCompMats.push({ mat: slabMat, col: new THREE.Color(0xd5cfc5) });
  makePlinthSlab(-0.36, -0.36, 5.28, 11.40, -0.005, 0.22, slabMat);
  makePlinthSlab(5.10, -1.34, 10.85, 1.96, -0.015, 0.22, slabMat);
  makePlinthSlab(4.90, 1.56, 12.67, 8.07, -0.005, 0.22, slabMat);
  makePlinthSlab(5.13, 7.80, 8.62, 13.45, -0.005, 0.22, slabMat);

  // --- Soft Natural Daylight + Structured Home Lighting Circuits (Ready for Individual Switches!) ---
  const hemiDaySky = new THREE.Color(0xeef5fc), hemiDayGround = new THREE.Color(0xd8ccb8);
  const hemiNightSky = new THREE.Color(0x1b263d), hemiNightGround = new THREE.Color(0x1c1712);
  const hemiLight = new THREE.HemisphereLight(0xeef5fc, 0xd8ccb8, 1.15);
  hemiLight.position.set(6, 12, 5);
  scene.add(hemiLight);

  // Primary soft daylight entering from North / North-West windows & balcony vitrine
  const sunLight = new THREE.DirectionalLight(0xfff7ea, 1.55);
  sunLight.position.set(-4.5, 13.5, -8.5);
  sunLight.target.position.set(6.2, 0.5, 6.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 38;
  sunLight.shadow.camera.left = -11;
  sunLight.shadow.camera.right = 12;
  sunLight.shadow.camera.top = 12;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Secondary sky bounce from West bedroom windows
  const westSkyFill = new THREE.DirectionalLight(0xdcebf7, 0.55);
  westSkyFill.position.set(-12, 7, 5.5);
  westSkyFill.target.position.set(4, 1, 5.5);
  scene.add(westSkyFill);
  scene.add(westSkyFill.target);

  // Named Home Lighting Circuits Registry (all ON by default; modularized for upcoming per-room switches!)
  const HOME_CIRCUITS = [];
  function registerCircuit(id, nameHe, x, y, z, dayInt, nightInt, dayDist, nightDist, color) {
    const pt = new THREE.PointLight(color || 0xffe8c8, dayInt, dayDist, 1.55);
    pt.position.set(x, y, z);
    worldGroup.add(pt);
    const entry = { id, nameHe, light: pt, dayInt, nightInt, dayDist, nightDist, on: true };
    HOME_CIRCUITS.push(entry);
    return pt;
  }
  registerCircuit('kitchen_island', 'תאורת אי מטבח', 7.10, 2.15, 3.80, 0.70, 1.48, 7.5, 9.2, 0xffebd2);
  registerCircuit('kitchen_sink', 'תאורת משטח כיור', 5.38, 1.48, 3.35, 0.62, 1.05, 4.2, 5.4, 0xfff4e4);
  registerCircuit('living_room', 'תאורת סלון', 10.95, 2.38, 3.92, 0.88, 1.72, 8.8, 10.8, 0xfff0dc);
  registerCircuit('entry_closet', 'תאורת מבואת כניסה', 9.10, 2.05, 7.15, 0.65, 1.28, 5.5, 7.2, 0xffebd0);
  registerCircuit('master_bedroom', 'תאורת חדר הורים', 1.45, 2.35, 1.75, 0.75, 1.42, 6.0, 7.6, 0xffeed6);
  registerCircuit('master_bathroom', 'תאורת רחצה הורים', 3.75, 2.30, 1.35, 0.65, 1.25, 4.2, 5.4, 0xfff3e4);
  registerCircuit('study_2', 'תאורת חדר עבודה 2', 1.50, 2.45, 4.90, 0.65, 1.32, 5.5, 7.0, 0xfff2df);
  registerCircuit('bedroom_3', 'תאורת חדר שינה 3', 1.50, 2.45, 7.90, 0.65, 1.32, 5.5, 7.0, 0xfff2df);
  registerCircuit('general_bathroom', 'תאורת רחצה כללית', 4.15, 2.10, 8.60, 0.65, 1.25, 4.5, 5.6, 0xfff5ea);
  registerCircuit('laundry_room', 'תאורת חדר שירות', 4.00, 2.15, 10.30, 0.55, 1.05, 4.2, 5.0, 0xfff5ea);
  registerCircuit('corridor', 'תאורת מסדרון', 3.85, 2.05, 6.85, 0.50, 1.08, 5.0, 6.5, 0xffeed6);
  registerCircuit('internal_storage', 'תאורת מחסן', 7.39, 2.40, 8.79, 0.45, 0.96, 4.0, 4.8, 0xfff2df);
  registerCircuit('mamad_4', 'תאורת ממ"ד / חדר תינוק', 6.85, 2.45, 11.55, 0.75, 1.42, 6.0, 7.4, 0xffeed8);
  registerCircuit('sun_balcony', 'תאורת מרפסת שמש', 7.98, 2.48, 0.25, 0.00, 1.42, 6.5, 9.0, 0xffe4bc);

  // --- Floor Builder with Continuous World-Space Tile UVs (Zero Seams or Chopped Strips!) ---
  function addFloorRect(x1, z1, x2, z2, y, mat, tileW, tileD) {
    const w = x2 - x1, d = z2 - z1;
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const g = new THREE.PlaneGeometry(w, d);
    const pos = g.attributes.position, uv = g.attributes.uv;
    const tw = tileW || 1.0, td = tileD || tw;
    for (let i = 0; i < pos.count; i++) {
      const wx = cx + pos.getX(i);
      const wz = cz - pos.getY(i);
      // Laser-aligned to X=4.90 (kitchen wall) & Z=1.95 (north wall) -> 100% continuous 1.00×1.00m grid everywhere!
      uv.setXY(i, (wx + 0.10) / tw, (wz + 0.05) / td);
    }
    const mesh = new THREE.Mesh(g, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, y, cz);
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    return mesh;
  }

  // 1. Public Zone, Corridor & Storage: Continuous 100×100 cm (1.00m × 1.00m) Columbia Pearl Grid!
  addFloorRect(4.90, 1.95, 12.38, 6.60, 0.0, MAT.floorPearl, 1.00, 1.00); // Kitchen + Living
  addFloorRect(4.60, 5.30, 4.90, 6.35, 0.0, MAT.floorPearl, 1.00, 1.00);  // Fridge deep niche
  addFloorRect(5.50, 6.60, 12.38, 7.80, 0.0, MAT.floorPearl, 1.00, 1.00); // Entry & Dining
  addFloorRect(3.10, 5.20, 4.50, 7.65, 0.0, MAT.floorPearl, 1.00, 1.00);  // Bedroom Corridor N-S
  addFloorRect(4.50, 6.60, 5.50, 7.65, 0.0, MAT.floorPearl, 1.00, 1.00);  // Corridor junction
  addFloorRect(5.45, 7.65, 6.45, 9.80, 0.0, MAT.floorPearl, 1.00, 1.00);  // Mamad/Storage vestibule
  addFloorRect(6.45, 7.90, 8.28, 9.68, 0.0, MAT.floorPearl, 1.00, 1.00);  // Internal Storage (מחסן)

  // 2. Four Bedrooms: Continuous Wood-Look Porcelain Planks (דמוי פרקט) flush at y=0.0
  addFloorRect(0.00, 0.00, 2.64, 3.35, 0.0, MAT.floorParquet, 1.35, 1.05); // Master Bed main
  addFloorRect(2.64, 2.30, 4.80, 3.35, 0.0, MAT.floorParquet, 1.35, 1.05); // Master Bed passage
  addFloorRect(3.10, 3.35, 4.80, 5.25, 0.0, MAT.floorParquet, 1.35, 1.05); // Master Wardrobe hall
  addFloorRect(0.00, 3.45, 3.05, 6.35, 0.0, MAT.floorParquet, 1.35, 1.05); // Study 2
  addFloorRect(0.00, 6.45, 3.05, 9.35, 0.0, MAT.floorParquet, 1.35, 1.05); // Bedroom 3
  addFloorRect(5.42, 9.80, 8.28, 13.16, 0.0, MAT.floorParquet, 1.35, 1.05); // Mamad / Nursery 4

  // 3. Wet Rooms (60×60 cm continuous tiles) & Sun Balcony
  addFloorRect(2.74, 0.00, 4.62, 2.30, -0.004, MAT.tileMasterAshFloor, 0.60, 0.60); // Master Bath 60×60
  addFloorRect(3.10, 7.65, 5.35, 9.53, -0.004, MAT.tileDolomitFloor, 0.60, 0.60);   // General Bath 60×60
  addFloorRect(3.10, 9.53, 4.90, 11.05, -0.004, MAT.tileDolomitFloor, 0.60, 0.60);  // Laundry Room 60×60
  addFloorRect(0.00, 9.62, 3.05, 11.12, -0.01, slabMat, 1.00, 1.00);                // Mechanical Shaft
  addFloorRect(5.27, -1.17, 10.68, 1.72, -0.01, MAT.floorBalconyDeck, 1.20, 1.20);  // Sun Balcony 14.34 m2 (15×60cm planks)

  // Soft sunlit floor glow patches near North vitrine & windows (fade smoothly when shutters close or in Night Mode)
  const sunlightMeshes = [];
  function addSunlightPatch(x, z, w, d, rotY, op) {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 50, 6, 64, 64, 62);
    g.addColorStop(0, `rgba(255,250,236,${op || 0.24})`);
    g.addColorStop(1, 'rgba(255,250,236,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1.0, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    if (rotY) m.rotation.z = rotY;
    m.position.set(x, 0.003, z);
    worldGroup.add(m);
    sunlightMeshes.push({ mesh: m });
  }
  addSunlightPatch(9.18, 2.85, 3.4, 2.2, 0, 0.28);
  addSunlightPatch(6.05, 2.65, 1.4, 1.6, 0, 0.20);
  addSunlightPatch(0.85, 0.95, 1.8, 1.8, 0, 0.22);
  addSunlightPatch(0.85, 5.35, 1.7, 1.6, 0, 0.20);
  addSunlightPatch(0.85, 7.40, 1.7, 1.6, 0, 0.20);

  // --- Wall Construction Engine with Exact Window & Door Cutouts ---
  function addBoxSegment(x1, x2, y1, y2, z1, z2, mat, addCap, addCol) {
    const w = x2 - x1, h = y2 - y1, d = z2 - z1;
    if (w <= 0.002 || h <= 0.002 || d <= 0.002) return;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || MAT.wallWhite);
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);

    if (addCap) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.002, 0.012, d + 0.002), MAT.wallCap);
      cap.position.set((x1 + x2) / 2, y2 + 0.004, (z1 + z2) / 2);
      wallCapsGroup.add(cap);
    }
    if (addCol && y1 < 1.75) {
      wallColliders.push({ minX: x1, maxX: x2, minZ: z1, maxZ: z2 });
    }
    return mesh;
  }

  // Horizontal wall along X (thickness z1..z2), openings sorted by a..b in X
  function buildWallH(x1, x2, z1, z2, h, openings, mat) {
    const ops = (openings || []).slice().sort((p, q) => p.a - q.a);
    let cur = x1;
    for (const op of ops) {
      const a = Math.max(cur, op.a), b = Math.min(x2, op.b);
      if (a > cur + 0.005) {
        addBoxSegment(cur, a, 0, h, z1, z2, mat, true, true);
      }
      if (b > a + 0.005) {
        // Sill below window
        if (op.y0 > 0.01) {
          addBoxSegment(a, b, 0, op.y0, z1, z2, mat, false, true);
        }
        // Lintel above door/window (no floor collider if walkable doorway!)
        if (op.y1 < h - 0.01) {
          addBoxSegment(a, b, op.y1, h, z1, z2, mat, true, !op.walkable && op.y0 > 0.01);
        }
      }
      cur = Math.max(cur, b);
    }
    if (x2 > cur + 0.005) {
      addBoxSegment(cur, x2, 0, h, z1, z2, mat, true, true);
    }
  }

  // Vertical wall along Z (thickness x1..x2), openings sorted by a..b in Z
  function buildWallV(x1, x2, z1, z2, h, openings, mat) {
    const ops = (openings || []).slice().sort((p, q) => p.a - q.a);
    let cur = z1;
    for (const op of ops) {
      const a = Math.max(cur, op.a), b = Math.min(z2, op.b);
      if (a > cur + 0.005) {
        addBoxSegment(x1, x2, 0, h, cur, a, mat, true, true);
      }
      if (b > a + 0.005) {
        if (op.y0 > 0.01) {
          addBoxSegment(x1, x2, 0, op.y0, a, b, mat, false, true);
        }
        if (op.y1 < h - 0.01) {
          addBoxSegment(x1, x2, op.y1, h, a, b, mat, true, !op.walkable && op.y0 > 0.01);
        }
      }
      cur = Math.max(cur, b);
    }
    if (z2 > cur + 0.005) {
      addBoxSegment(x1, x2, 0, h, cur, z2, mat, true, true);
    }
  }

  // --- Construct All Exterior & Interior Walls Exactly to Scale ---
  // Exterior North: Master Bed + Master Bath (W1 full UK=0.20..2.20, W3 shower UK=0.60..2.30)
  buildWallH(-0.34, 5.27, -0.34, 0.00, 2.70, [
    { a: 0.23, b: 1.63, y0: 0.20, y1: 2.20 }, // W1 Master Bed North (full window)
    { a: 3.67, b: 4.27, y0: 0.60, y1: 2.30 }  // W3 Master Shower frosted window
  ], MAT.wallWhite);

  // Exterior step wall East of Master Bath
  buildWallV(4.80, 5.27, 0.00, 1.48, 2.70, [], MAT.wallWhite);

  // Exterior North: Kitchen + Living Room (W4 Kitchen, W5 300cm Balcony Vitrine, W6 Living NE)
  buildWallH(4.90, 10.68, 1.48, 1.95, 2.70, [
    { a: 5.60, b: 6.50, y0: 0.20, y1: 2.20 },              // W4 Kitchen window
    { a: 7.68, b: 10.68, y0: 0.00, y1: 2.20, walkable: true } // W5 Balcony Vitrine
  ], MAT.wallWhite);
  buildWallH(10.68, 12.65, 1.58, 1.95, 2.70, [
    { a: 11.25, b: 12.15, y0: 0.20, y1: 2.20 }             // W6 Living NE window
  ], MAT.wallWhite);

  // Kitchen structural column/shaft behind island (100×28 cm at X=6.60..7.60, 100% flush with Island!)
  addBoxSegment(6.60, 7.60, 0, 2.70, 1.95, 2.23, MAT.wallWhite, true, true);

  // Sun Balcony Glass & Aluminum Railings (H = 1.10m)
  function addGlassRailing(x1, z1, x2, z2) {
    addBoxSegment(x1, x2, -0.01, 0.14, z1, z2, MAT.wallExterior, false, true); // Curb
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.02, x2 - x1 - 0.06), 0.94, Math.max(0.02, z2 - z1 - 0.06)),
      MAT.glassClear
    );
    glass.position.set((x1 + x2) / 2, 0.61, (z1 + z2) / 2);
    worldGroup.add(glass);
    // Top handrail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.04, z2 - z1), MAT.aluGraphite);
    rail.position.set((x1 + x2) / 2, 1.10, (z1 + z2) / 2);
    worldGroup.add(rail);
  }
  addGlassRailing(5.12, -1.32, 5.27, 1.48);   // Balcony West rail
  addGlassRailing(5.12, -1.32, 10.83, -1.17); // Balcony North front rail
  addGlassRailing(10.68, -1.32, 10.83, 1.58); // Balcony East rail

  // Living Room East Party Wall (with mineral sandy-beige plaster skin inside!)
  buildWallV(12.38, 12.65, 1.95, 8.05, 2.70, [], MAT.wallWhite);
  const tvPlasterSkin = new THREE.Mesh(new THREE.PlaneGeometry(5.85, 2.70), MAT.tvPlasterWall);
  tvPlasterSkin.rotation.y = -Math.PI / 2;
  tvPlasterSkin.position.set(12.376, 1.35, 4.875);
  tvPlasterSkin.receiveShadow = true;
  worldGroup.add(tvPlasterSkin);

  // Entry South Wall (Main Entrance Door D1: 95x210 cm)
  buildWallH(8.28, 12.65, 7.80, 8.05, 2.70, [
    { a: 11.40, b: 12.35, y0: 0.00, y1: 2.10, walkable: false } // Closed exterior entrance door
  ], MAT.wallWhite);
  // Keep entrance door closed to outside lobby
  wallColliders.push({ minX: 11.35, maxX: 12.40, minZ: 7.78, maxZ: 8.05 });

  // Storage & Mamad Walls
  buildWallH(6.40, 8.28, 7.80, 7.90, 2.70, [], MAT.wallWhite); // Between Entry Closet & Storage
  buildWallV(6.40, 6.50, 7.80, 9.68, 2.70, [
    { a: 8.83, b: 9.53, y0: 0.00, y1: 2.20, walkable: true } // D8 Storage door
  ], MAT.wallWhite);
  buildWallV(8.28, 8.60, 7.90, 13.43, 2.70, [], MAT.wallWhite); // East concrete wall
  buildWallH(5.35, 8.28, 9.68, 9.93, 2.70, [
    { a: 5.60, b: 6.30, y0: 0.00, y1: 2.00, walkable: true } // D9 Mamad blast door
  ], MAT.wallWhite);
  buildWallH(5.15, 8.60, 13.16, 13.43, 2.70, [], MAT.wallWhite); // Mamad South wall
  buildWallV(4.90, 5.42, 9.58, 11.38, 2.70, [], MAT.wallWhite);  // Thick concrete between Laundry & Mamad
  buildWallV(5.15, 5.42, 11.38, 13.43, 2.70, [
    { a: 11.98, b: 12.98, y0: 1.07, y1: 2.07 } // W10 Mamad blast window
  ], MAT.wallWhite);

  // Laundry & Shaft South + West Exterior Walls
  buildWallH(-0.27, 4.90, 11.05, 11.38, 2.70, [], MAT.wallWhite);
  buildWallV(-0.34, 0.00, -0.34, 1.65, 2.70, [
    { a: 0.23, b: 1.63, y0: 0.20, y1: 2.20 } // W2 Master Bed West window
  ], MAT.wallWhite);
  buildWallV(-0.27, 0.00, 1.65, 11.05, 2.70, [
    { a: 4.70, b: 6.10, y0: 0.20, y1: 2.20 }, // W7 Study 2 West window
    { a: 6.70, b: 8.10, y0: 0.20, y1: 2.20 }, // W8 Bedroom 3 West window
    { a: 9.62, b: 10.92, y0: 0.10, y1: 2.50 } // W9B Shaft exterior louver
  ], MAT.wallWhite);

  // Interior Partitions & World-Space 60×120cm Wall Tile Helpers
  function applyWorldTileUVs(geo, cx, cy, cz, rotY, tileW, tileH) {
    const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv;
    const tw = tileW || 1.20, th = tileH || 0.60;
    const cosY = Math.cos(rotY || 0), sinY = Math.sin(rotY || 0);
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
      const wx = cx + lx * cosY + lz * sinY;
      const wy = cy + ly;
      const wz = cz - lx * sinY + lz * cosY;
      const nx = nrm.getX(i) * cosY + nrm.getZ(i) * sinY;
      const ny = nrm.getY(i);
      if (Math.abs(ny) > 0.7) {
        uv.setXY(i, wx / tw, wz / th);
      } else if (Math.abs(nx) > 0.7) {
        uv.setXY(i, wz / tw, wy / th);
      } else {
        uv.setXY(i, wx / tw, wy / th);
      }
    }
  }

  function addTiledBox(x1, x2, y1, y2, z1, z2, mat, addCap, addCol, tileW, tileH) {
    const mesh = addBoxSegment(x1, x2, y1, y2, z1, z2, mat, addCap, addCol);
    if (mesh) applyWorldTileUVs(mesh.geometry, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, 0, tileW || 1.20, tileH || 0.60);
    return mesh;
  }

  function addWallTileSkin(w, h, x, y, z, rotY, mat, tileW, tileH) {
    const g = new THREE.PlaneGeometry(w, h);
    applyWorldTileUVs(g, x, y, z, rotY, tileW || 1.20, tileH || 0.60);
    const m = new THREE.Mesh(g, mat);
    m.rotation.y = rotY;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    worldGroup.add(m);
  }

  // Master Bath walls + bottle niche + H=120 cistern wall (uniform smooth warm Boost Natural Ash 60×120!)
  buildWallV(2.64, 2.74, 0.00, 2.35, 2.70, [], MAT.wallWhite);
  addTiledBox(2.74, 2.92, 0.00, 2.50, 0.00, 0.18, MAT.tileMasterAshWall, true, true);
  addTiledBox(2.74, 2.92, 0.00, 1.20, 0.18, 0.78, MAT.tileMasterAshWall, false, true);
  addTiledBox(2.74, 2.92, 1.60, 2.50, 0.18, 0.78, MAT.tileMasterAshWall, true, false);
  addTiledBox(2.74, 2.92, 0.00, 2.50, 0.78, 0.95, MAT.tileMasterAshWall, true, true);
  addTiledBox(2.74, 2.78, 1.20, 1.60, 0.18, 0.78, MAT.tileMasterAshWall, false, false);
  addTiledBox(4.62, 4.80, 0.00, 2.50, 0.00, 0.95, MAT.tileMasterAshWall, true, true);
  addTiledBox(4.62, 4.80, 0.00, 1.20, 0.95, 2.25, MAT.tileMasterAshWall, false, true);
  buildWallH(2.64, 4.80, 2.25, 2.35, 2.70, [
    { a: 3.38, b: 4.08, y0: 0.00, y1: 2.20, walkable: true }
  ], MAT.wallWhite);
  // Master Bath 4-wall cladding up to H=2.50m
  addWallTileSkin(1.30, 2.50, 2.744, 1.25, 1.60, Math.PI / 2, MAT.tileMasterAshWall);
  addWallTileSkin(1.30, 1.30, 4.796, 1.85, 1.60, -Math.PI / 2, MAT.tileMasterAshWall);
  addWallTileSkin(1.70, 0.60, 3.77, 0.30, 0.004, 0, MAT.tileMasterAshWall);
  addWallTileSkin(0.75, 1.90, 3.295, 1.55, 0.004, 0, MAT.tileMasterAshWall);
  addWallTileSkin(0.35, 1.90, 4.445, 1.55, 0.004, 0, MAT.tileMasterAshWall);
  addWallTileSkin(0.60, 0.20, 3.97, 2.40, 0.004, 0, MAT.tileMasterAshWall);
  addTiledBox(3.67, 4.27, 0.585, 0.605, -0.16, 0.005, MAT.tileMasterAshWall, false, false);
  addTiledBox(3.665, 3.68, 0.60, 2.30, -0.16, 0.005, MAT.tileMasterAshWall, false, false);
  addTiledBox(4.26, 4.275, 0.60, 2.30, -0.16, 0.005, MAT.tileMasterAshWall, false, false);
  addWallTileSkin(0.64, 2.50, 3.06, 1.25, 2.246, Math.PI, MAT.tileMasterAshWall);
  addWallTileSkin(0.72, 2.50, 4.44, 1.25, 2.246, Math.PI, MAT.tileMasterAshWall);
  addWallTileSkin(0.70, 0.30, 3.73, 2.35, 2.246, Math.PI, MAT.tileMasterAshWall);

  // Kitchen West partition + Master Suite Entry South wall (D2: 80x220 cm) + Fridge Niche
  buildWallV(4.80, 4.90, 1.95, 5.39, 2.70, [], MAT.wallWhite);
  buildWallH(3.10, 4.90, 5.20, 5.30, 2.70, [
    { a: 3.25, b: 4.05, y0: 0.00, y1: 2.20, walkable: true } // D2 Master Suite door
  ], MAT.wallWhite);
  buildWallH(4.50, 4.90, 5.30, 5.39, 2.70, [], MAT.wallWhite); // Step-back wall into Fridge Niche
  buildWallV(4.50, 4.60, 5.30, 6.60, 2.70, [], MAT.wallWhite); // Fridge back wall
  buildWallH(4.60, 5.50, 6.35, 6.60, 2.70, [], MAT.wallWhite); // Electrical cabinet pier

  // Study 2 & Bedroom 3 Partitions (D4, D5)
  buildWallH(0.00, 3.10, 3.35, 3.45, 2.70, [], MAT.wallWhite);
  buildWallV(3.00, 3.10, 3.45, 6.35, 2.70, [
    { a: 5.45, b: 6.25, y0: 0.00, y1: 2.20, walkable: true } // D4 Study 2
  ], MAT.wallWhite);
  buildWallH(0.00, 3.10, 6.35, 6.45, 2.70, [], MAT.wallWhite);
  buildWallV(3.00, 3.10, 6.45, 9.48, 2.70, [
    { a: 6.55, b: 7.35, y0: 0.00, y1: 2.20, walkable: true } // D5 Bedroom 3
  ], MAT.wallWhite);
  buildWallH(0.00, 3.10, 9.35, 9.62, 2.70, [], MAT.wallWhite);

  // General Bathroom & Laundry Room Walls
  buildWallH(3.10, 5.45, 7.60, 7.70, 2.70, [
    { a: 3.75, b: 4.55, y0: 0.00, y1: 2.20, walkable: true } // D6 General Bath
  ], MAT.wallWhite);
  buildWallV(5.35, 5.45, 7.60, 9.68, 2.70, [], MAT.wallWhite);
  // General Bath H=120 concealed cistern wall + H=50 tiled bathtub shelf (in smooth Volta warm-cream!)
  addTiledBox(3.10, 3.25, 0.00, 1.20, 8.56, 9.48, MAT.tileVoltaSmooth, false, true);
  addTiledBox(4.65, 5.35, 0.00, 0.50, 7.70, 8.06, MAT.tileVoltaSmooth, false, true);
  // Combed decor tile (Volta Crema) on East bathtub wall + matching SMOOTH warm-cream tiles on other 3 walls!
  addWallTileSkin(1.78, 2.25, 5.346, 1.125, 8.59, -Math.PI / 2, MAT.tileVoltaCombed, 0.60, 0.60);
  addWallTileSkin(1.78, 2.25, 3.104, 1.125, 8.59, Math.PI / 2, MAT.tileVoltaSmooth);
  addWallTileSkin(0.65, 2.25, 3.425, 1.125, 7.704, 0, MAT.tileVoltaSmooth);
  addWallTileSkin(0.80, 2.25, 4.95, 1.125, 7.704, 0, MAT.tileVoltaSmooth);
  addWallTileSkin(0.80, 0.05, 4.15, 2.225, 7.704, 0, MAT.tileVoltaSmooth);
  addWallTileSkin(0.70, 2.25, 3.45, 1.125, 9.476, Math.PI, MAT.tileVoltaSmooth);
  addWallTileSkin(0.75, 2.25, 4.975, 1.125, 9.476, Math.PI, MAT.tileVoltaSmooth);

  // Partition between General Bath & Laundry Room: OPEN 80cm PORTAL (D7 - no glass door per user feedback!)
  buildWallH(3.10, 5.35, 9.48, 9.58, 2.70, [
    { a: 3.80, b: 4.60, y0: 0.00, y1: 2.25, walkable: true } // D7 Open Portal
  ], MAT.wallWhite);

  // Wall between Laundry Room & Mechanical Shaft (W9A above UK=1.05m)
  buildWallV(3.00, 3.10, 9.58, 11.05, 2.70, [
    { a: 9.68, b: 10.93, y0: 1.05, y1: 2.20 }
  ], MAT.wallWhite);

  // Laundry / Service Room: Full 4-Wall Cladding in the SAME Smooth Warm-Cream Tile (MAT.tileVoltaSmooth) up to H=2.35m!
  addWallTileSkin(0.70, 2.35, 3.45, 1.175, 9.584, 0, MAT.tileVoltaSmooth);            // North wall left of portal
  addWallTileSkin(0.30, 2.35, 4.75, 1.175, 9.584, 0, MAT.tileVoltaSmooth);            // North wall right of portal
  addWallTileSkin(0.80, 0.10, 4.20, 2.30, 9.584, 0, MAT.tileVoltaSmooth);             // North wall lintel above portal
  addWallTileSkin(1.80, 2.35, 4.00, 1.175, 11.046, Math.PI, MAT.tileVoltaSmooth);     // South wall behind washer/cabinet
  addWallTileSkin(1.47, 2.35, 4.896, 1.175, 10.315, -Math.PI / 2, MAT.tileVoltaSmooth); // East wall
  addWallTileSkin(1.47, 1.05, 3.104, 0.525, 10.315, Math.PI / 2, MAT.tileVoltaSmooth);  // West wall below W9A window
  addWallTileSkin(0.10, 1.30, 3.104, 1.70, 9.63, Math.PI / 2, MAT.tileVoltaSmooth);     // West wall left pier
  addWallTileSkin(0.12, 1.30, 3.104, 1.70, 10.99, Math.PI / 2, MAT.tileVoltaSmooth);    // West wall right pier
  addWallTileSkin(1.25, 0.15, 3.104, 2.275, 10.305, Math.PI / 2, MAT.tileVoltaSmooth);  // West wall lintel above W9A
  addTiledBox(3.00, 3.108, 1.04, 1.06, 9.68, 10.93, MAT.tileVoltaSmooth, false, false); // Tiled W9A window sill

  // --- Windows, Motorized Roller Shutters (תריסי גלילה חשמליים), Interactive Curtains & Blinds ---
  const windowShutters = [];
  const interactiveCurtains = [];
  const curtainHitTargets = [];
  const _curtainHitProxyMat = new THREE.MeshBasicMaterial({
    transparent: true, opacity: 0.0, depthWrite: false, colorWrite: false, side: THREE.DoubleSide
  });

  function addWindowAssembly(x1, z1, x2, z2, y0, y1, opts) {
    const isH = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const len = isH ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, cy = (y0 + y1) / 2, h = y1 - y0;
    const grp = new THREE.Group();
    grp.position.set(cx, cy, cz);
    if (!isH) grp.rotation.y = Math.PI / 2;

    // Outer graphite frame
    const ft = 0.045, fd = 0.10;
    const topF = new THREE.Mesh(new THREE.BoxGeometry(len, ft, fd), MAT.aluGraphite);
    topF.position.y = h / 2 - ft / 2; grp.add(topF);
    const botF = new THREE.Mesh(new THREE.BoxGeometry(len, ft, fd + 0.04), MAT.aluGraphite);
    botF.position.y = -h / 2 + ft / 2; grp.add(botF);
    const lF = new THREE.Mesh(new THREE.BoxGeometry(ft, h, fd), MAT.aluGraphite);
    lF.position.x = -len / 2 + ft / 2; grp.add(lF);
    const rF = new THREE.Mesh(new THREE.BoxGeometry(ft, h, fd), MAT.aluGraphite);
    rF.position.x = len / 2 - ft / 2; grp.add(rF);

    const panels = opts.panels || 2;
    if (opts.vitrineOpen) {
      // 3-panel balcony sliding door with left/center slid open for walkthrough!
      const pw = len / 3;
      for (let i = 0; i < 3; i++) {
        if (i === 0) continue; // Open passage at x=7.68..8.68!
        const pg = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.02, h - 0.08, 0.016), MAT.glassClear);
        pg.position.set(-len / 2 + pw * (i + 0.5), 0, (i - 1) * 0.025);
        grp.add(pg);
        const mull = new THREE.Mesh(new THREE.BoxGeometry(0.035, h - 0.04, 0.04), MAT.aluGraphite);
        mull.position.set(-len / 2 + pw * i, 0, 0);
        grp.add(mull);
      }
    } else {
      const glassMat = opts.frosted ? MAT.glassFrosted : MAT.glassClear;
      const gl = new THREE.Mesh(new THREE.BoxGeometry(len - 0.08, h - 0.08, 0.016), glassMat);
      grp.add(gl);
      if (panels === 2) {
        const mull = new THREE.Mesh(new THREE.BoxGeometry(0.032, h - 0.06, 0.045), MAT.aluGraphite);
        grp.add(mull);
      }
      // Horizontal safety transom bar for tall UK=0.20 windows
      if (y0 <= 0.25 && h >= 1.8) {
        const trans = new THREE.Mesh(new THREE.BoxGeometry(len - 0.06, 0.032, 0.045), MAT.aluGraphite);
        trans.position.y = -h / 2 + 0.85;
        grp.add(trans);
      }
    }

    // Motorized Exterior Roller Shutter (מסילות צד + ארגז סמוי עליון + שלבי אלומיניום בגלילה)
    const outZ = -opts.inwardSign * 0.044;
    const guideL = new THREE.Mesh(new THREE.BoxGeometry(0.028, h - 0.04, 0.030), MAT.aluGraphite);
    guideL.position.set(-len / 2 + 0.024, 0, outZ);
    grp.add(guideL);
    const guideR = new THREE.Mesh(new THREE.BoxGeometry(0.028, h - 0.04, 0.030), MAT.aluGraphite);
    guideR.position.set(len / 2 - 0.024, 0, outZ);
    grp.add(guideR);
    const slotLip = new THREE.Mesh(new THREE.BoxGeometry(len - 0.03, 0.032, 0.036), MAT.aluGraphite);
    slotLip.position.set(0, h / 2 - 0.034, outZ);
    grp.add(slotLip);

    const shMatObj = createWindowShutterMaterial();
    const shWidth = Math.max(0.10, len - 0.056);
    const topY = h / 2 - 0.046;
    const fullH = Math.max(0.15, h - 0.092);
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(shWidth, 1.0, 0.016), shMatObj.mat);
    curtain.position.set(0, topY - 0.01, outZ);
    curtain.castShadow = true;
    curtain.receiveShadow = true;
    curtain.visible = false;
    grp.add(curtain);

    const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(shWidth + 0.008, 0.030, 0.024), MAT.aluGraphite);
    bottomBar.position.set(0, topY - 0.025, outZ);
    bottomBar.castShadow = true;
    bottomBar.visible = false;
    grp.add(bottomBar);

    windowShutters.push({
      curtain,
      bottomBar,
      map: shMatObj.map,
      bump: shMatObj.bump,
      repX: Math.max(1, shWidth / 0.50),
      topY,
      fullH
    });

    // Interactive Pleated Roman Blind (click/tap to lower & raise smoothly!)
    if (opts.romanBlind) {
      const openBH = Math.max(0.24, h * 0.26);
      const closedBH = Math.max(openBH + 0.10, h - 0.065);
      const bw = len - 0.03;
      const bz = opts.inwardSign * 0.11;
      const topAnchorY = h / 2 - 0.035;

      const headrail = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.02, 0.034, 0.040), MAT.doorInteriorWhite);
      headrail.position.set(0, h / 2 - 0.018, bz);
      grp.add(headrail);

      const folds = 5;
      const rGeo = new THREE.PlaneGeometry(bw, 1.0, 1, folds * 6);
      rGeo.translate(0, -0.5, 0); // Anchored at top (y=0) down to y=-1
      const rPos = rGeo.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        const vNorm = -rPos.getY(i); // 0 at top .. 1 at bottom
        const pleat = Math.abs(Math.sin(vNorm * Math.PI * folds)) * 0.020;
        rPos.setZ(i, opts.inwardSign * pleat);
      }
      rGeo.computeVertexNormals();
      const blindMesh = new THREE.Mesh(rGeo, MAT.romanBlindLinen);
      blindMesh.position.set(0, topAnchorY, bz);
      grp.add(blindMesh);

      const ribs = [];
      for (let f = 1; f <= folds; f++) {
        const isBottom = f === folds;
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(bw, isBottom ? 0.014 : 0.006, isBottom ? 0.012 : 0.007),
          isBottom ? MAT.doorInteriorWhite : MAT.cabinetCashmere
        );
        grp.add(rib);
        ribs.push(rib);
      }

      const hitProxy = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.08, 1.0, 0.18), _curtainHitProxyMat);
      grp.add(hitProxy);

      const entry = {
        kind: 'roman',
        target: 0,
        progress: 0,
        applyProgress(p) {
          const ep = p * p * (3 - 2 * p);
          const curBH = openBH + (closedBH - openBH) * ep;
          blindMesh.scale.set(1, curBH, 1 - 0.62 * ep);
          for (let fi = 0; fi < ribs.length; fi++) {
            ribs[fi].position.set(0, topAnchorY - (curBH * (fi + 1)) / folds, bz + opts.inwardSign * (0.005 * (1 - 0.5 * ep)));
          }
          hitProxy.scale.set(1, curBH + 0.12, 1);
          hitProxy.position.set(0, topAnchorY - (curBH - 0.02) / 2, bz);
        }
      };
      entry.applyProgress(0);
      for (const hm of [headrail, blindMesh, hitProxy, ...ribs]) {
        hm.userData.curtainEntry = entry;
        curtainHitTargets.push(hm);
      }
      interactiveCurtains.push(entry);
    }

    // Interactive Floor-to-Ceiling Wave-Pleated Sheer Side Curtains (click/tap to draw closed & open!)
    if (opts.sheerDrape) {
      const dz = opts.inwardSign * (opts.drapeOffset || 0.225);
      const totalSpan = len + 0.12;
      const cwOpen = Math.min(0.54, len * 0.22);
      const cwClosed = totalSpan / 2;
      const ch = 2.66;

      const track = new THREE.Mesh(new THREE.BoxGeometry(totalSpan + 0.04, 0.020, 0.036), MAT.doorInteriorWhite);
      track.position.set(0, 2.690 - cy, dz);
      grp.add(track);
      const trackHit = new THREE.Mesh(new THREE.BoxGeometry(totalSpan + 0.10, 0.16, 0.18), _curtainHitProxyMat);
      trackHit.position.set(0, 2.65 - cy, dz);
      grp.add(trackHit);

      const panelsArr = [];
      for (const side of [-1, 1]) {
        const dGeo = new THREE.PlaneGeometry(1.0, ch, 32, 1);
        const dPos = dGeo.attributes.position;
        for (let i = 0; i < dPos.count; i++) {
          const u = dPos.getX(i) + 0.5; // 0..1 across curtain panel
          const wave = Math.sin(u * Math.PI * 9.0) * 0.022;
          dPos.setZ(i, wave);
        }
        dGeo.computeVertexNormals();
        const drape = new THREE.Mesh(dGeo, MAT.sheerCurtain);
        drape.position.set(0, 1.35 - cy, dz);
        grp.add(drape);

        const drapeHit = new THREE.Mesh(new THREE.BoxGeometry(1.0, ch, 0.18), _curtainHitProxyMat);
        drapeHit.position.set(0, 1.35 - cy, dz);
        grp.add(drapeHit);

        panelsArr.push({ side, drape, hit: drapeHit });
      }

      const entry = {
        kind: 'sheer',
        target: 0,
        progress: 0,
        applyProgress(p) {
          const ep = p * p * (3 - 2 * p);
          const curW = cwOpen + (cwClosed - cwOpen) * ep;
          const waveDepth = 1.0 - 0.38 * ep;
          for (let si = 0; si < panelsArr.length; si++) {
            const item = panelsArr[si];
            const cxLocal = item.side * (totalSpan / 2 - curW / 2);
            item.drape.scale.set(curW, 1, waveDepth);
            item.drape.position.x = cxLocal;
            item.hit.scale.set(curW + 0.14, 1, 1);
            item.hit.position.x = cxLocal;
          }
        }
      };
      entry.applyProgress(0);
      for (const hm of [track, trackHit, ...panelsArr.map(x => x.drape), ...panelsArr.map(x => x.hit)]) {
        hm.userData.curtainEntry = entry;
        curtainHitTargets.push(hm);
      }
      interactiveCurtains.push(entry);
    }
    worldGroup.add(grp);
  }

  addWindowAssembly(0.23, -0.17, 1.63, -0.17, 0.20, 2.20, { panels: 2, romanBlind: true, inwardSign: 1 });   // W1 Master N
  addWindowAssembly(-0.17, 0.23, -0.17, 1.63, 0.20, 2.20, { panels: 2, sheerDrape: true, drapeOffset: 0.225, inwardSign: 1 }); // W2 Master W
  addWindowAssembly(3.67, -0.17, 4.27, -0.17, 0.60, 2.30, { panels: 1, frosted: true, inwardSign: 1 });      // W3 Master Bath
  addWindowAssembly(5.60, 1.72, 6.50, 1.72, 0.20, 2.20, { panels: 1, romanBlind: true, inwardSign: 1 });     // W4 Kitchen
  addWindowAssembly(7.68, 1.72, 10.68, 1.72, 0.00, 2.20, { vitrineOpen: true, sheerDrape: true, drapeOffset: 0.285, inwardSign: 1 }); // W5 Vitrine
  addWindowAssembly(11.25, 1.76, 12.15, 1.76, 0.20, 2.20, { panels: 1, romanBlind: true, inwardSign: 1 });   // W6 Living NE
  addWindowAssembly(-0.14, 4.70, -0.14, 6.10, 0.20, 2.20, { panels: 2, romanBlind: true, inwardSign: 1 });   // W7 Study 2
  addWindowAssembly(-0.14, 6.70, -0.14, 8.10, 0.20, 2.20, { panels: 2, romanBlind: true, inwardSign: 1 });   // W8 Bed 3
  addWindowAssembly(3.05, 9.68, 3.05, 10.93, 1.05, 2.20, { panels: 2, frosted: true, inwardSign: 1 });       // W9A Laundry
  addWindowAssembly(5.28, 11.98, 5.28, 12.98, 1.07, 2.07, { panels: 2, romanBlind: true, inwardSign: 1 });   // W10 Mamad

  // Aluminum louvers on exterior of Laundry Shaft (W9B)
  for (let ly = 0.20; ly <= 2.45; ly += 0.12) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 1.28), MAT.aluGraphite);
    slat.position.set(-0.14, ly, 10.27);
    slat.rotation.z = 0.35;
    worldGroup.add(slat);
  }

  // --- Doors (White Interior Doors, Graphite Main Entrance Door, Mamad Door) ---
  function addDoorAssembly(opts) {
    const { x1, z1, x2, z2, h, hingeX, hingeZ, closedAngle, openAngle, startOpen, mat, handleMat } = opts;
    const isH = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const width = isH ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const frameDepth = opts.frameDepth || 0.12;
    const frameMat = opts.frameMat || MAT.doorInteriorWhite;

    // Door Frame Jambs & Header
    const fGrp = new THREE.Group();
    fGrp.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2);
    if (!isH) fGrp.rotation.y = Math.PI / 2;
    const jL = new THREE.Mesh(new THREE.BoxGeometry(0.035, h, frameDepth), frameMat);
    jL.position.x = -width / 2 + 0.017; fGrp.add(jL);
    const jR = new THREE.Mesh(new THREE.BoxGeometry(0.035, h, frameDepth), frameMat);
    jR.position.x = width / 2 - 0.017; fGrp.add(jR);
    const jT = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.04, frameDepth), frameMat);
    jT.position.y = h / 2 - 0.02; fGrp.add(jT);
    worldGroup.add(fGrp);

    // Hinged Leaf Pivot
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, 0, hingeZ);
    const leafW = width - 0.04;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, h - 0.03, 0.042), mat || MAT.doorInteriorWhite);
    leaf.position.set(leafW / 2, (h - 0.03) / 2, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);

    // Door Handles on both sides
    const hMat = handleMat || MAT.brushedNickel;
    for (const side of [-1, 1]) {
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.02), hMat);
      lever.position.set(leafW - 0.09, 1.02, side * 0.038);
      pivot.add(lever);
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 16), hMat);
      rose.rotation.x = Math.PI / 2;
      rose.position.set(leafW - 0.05, 1.02, side * 0.025);
      pivot.add(rose);
    }

    pivot.rotation.y = startOpen ? openAngle : closedAngle;
    worldGroup.add(pivot);
    interactiveDoors.push({ pivot, leaf, isOpen: !!startOpen, closedAngle, openAngle });
  }

  // D1 Main Entrance Door (closed, dark graphite interior face per approved render!)
  addDoorAssembly({
    x1: 11.40, z1: 7.86, x2: 12.35, z2: 7.86, h: 2.10,
    hingeX: 12.33, hingeZ: 7.86, closedAngle: Math.PI, openAngle: Math.PI / 2 + 0.12,
    startOpen: false, mat: MAT.doorEntryGraphite, frameMat: MAT.doorEntryGraphite, handleMat: MAT.matteBlack, frameDepth: 0.22
  });
  // D2 Master Suite Entry (open inward North so corridor->master is walkable)
  addDoorAssembly({
    x1: 3.25, z1: 5.25, x2: 4.05, z2: 5.25, h: 2.20,
    hingeX: 3.27, hingeZ: 5.23, closedAngle: 0, openAngle: Math.PI * 0.47, startOpen: true
  });
  // D3 Master Bath (open inward North)
  addDoorAssembly({
    x1: 3.38, z1: 2.30, x2: 4.08, z2: 2.30, h: 2.20,
    hingeX: 3.40, hingeZ: 2.28, closedAngle: 0, openAngle: Math.PI * 0.46, startOpen: true
  });
  // D4 Study 2 (open inward West along z=6.25)
  addDoorAssembly({
    x1: 3.05, z1: 5.45, x2: 3.05, z2: 6.25, h: 2.20,
    hingeX: 3.03, hingeZ: 6.23, closedAngle: Math.PI / 2, openAngle: Math.PI * 0.96, startOpen: true
  });
  // D5 Bedroom 3 (open inward West along z=6.55)
  addDoorAssembly({
    x1: 3.05, z1: 6.55, x2: 3.05, z2: 7.35, h: 2.20,
    hingeX: 3.03, hingeZ: 6.57, closedAngle: -Math.PI / 2, openAngle: -Math.PI * 0.96, startOpen: true
  });
  // D6 General Bath (open inward South along tub)
  addDoorAssembly({
    x1: 3.75, z1: 7.65, x2: 4.55, z2: 7.65, h: 2.20,
    hingeX: 4.53, hingeZ: 7.68, closedAngle: Math.PI, openAngle: -Math.PI * 0.48, startOpen: true
  });
  // D7 Laundry Portal: clean white cased frame (NO door leaf per user instruction!)
  const d7Frame = new THREE.Group();
  d7Frame.position.set(4.20, 1.125, 9.53);
  const d7L = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.25, 0.12), MAT.doorInteriorWhite); d7L.position.x = -0.39; d7Frame.add(d7L);
  const d7R = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.25, 0.12), MAT.doorInteriorWhite); d7R.position.x = 0.39; d7Frame.add(d7R);
  const d7T = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.035, 0.12), MAT.doorInteriorWhite); d7T.position.y = 1.11; d7Frame.add(d7T);
  worldGroup.add(d7Frame);

  // D8 Internal Storage (open inward East)
  addDoorAssembly({
    x1: 6.45, z1: 8.83, x2: 6.45, z2: 9.53, h: 2.20,
    hingeX: 6.48, hingeZ: 9.51, closedAngle: Math.PI / 2, openAngle: 0.06, startOpen: true
  });
  // D9 Mamad Blast Door (opens outward North into vestibule recess against x=5.45 wall!)
  addDoorAssembly({
    x1: 5.60, z1: 9.80, x2: 6.30, z2: 9.80, h: 2.00,
    hingeX: 5.58, hingeZ: 9.69, closedAngle: 0, openAngle: Math.PI * 0.48, startOpen: true, frameDepth: 0.25
  });

  // --- Ceilings & Gypsum Dropped Soffits (in ceilingGroup so Dollhouse hides them cleanly!) ---
  function addCeilingBox(x1, z1, x2, z2, yBot, yTop) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(x2 - x1, yTop - yBot, z2 - z1),
      MAT.ceilingWhite
    );
    m.position.set((x1 + x2) / 2, (yBot + yTop) / 2, (z1 + z2) / 2);
    m.receiveShadow = true;
    ceilingGroup.add(m);
    return m;
  }
  // Main 2.70m ceilings
  addCeilingBox(0.00, 0.00, 2.64, 3.35, 2.70, 2.82);   // Master Bed
  addCeilingBox(2.64, 2.35, 4.20, 5.20, 2.70, 2.82);   // Master Hall main
  addCeilingBox(0.00, 3.45, 3.00, 6.35, 2.70, 2.82);   // Study 2
  addCeilingBox(0.00, 6.45, 3.00, 9.35, 2.70, 2.82);   // Bedroom 3
  addCeilingBox(4.90, 1.95, 12.38, 7.20, 2.70, 2.82);  // Living + Kitchen + Dining
  addCeilingBox(11.40, 7.20, 12.38, 7.80, 2.70, 2.82); // Entry foyer
  addCeilingBox(6.50, 7.90, 8.28, 9.68, 2.70, 2.82);   // Storage
  addCeilingBox(5.42, 9.93, 8.28, 13.16, 2.70, 2.82);  // Mamad 4

  // Covered Sun Balcony Ceiling (underside of Floor 8's stacked balcony above + perimeter drip fascia & 1f ceiling lamp)
  (function addCoveredBalconyCeiling() {
    addCeilingBox(5.12, -1.32, 10.83, 1.95, 2.70, 2.94); // Main balcony overhead soffit slab
    const fasciaSegs = [
      [5.09, -1.35, 10.86, -1.29], // North front fascia + drip lip (אף מים)
      [5.09, -1.35, 5.15, 1.50],   // West fascia + drip lip
      [10.80, -1.35, 10.86, 1.60]  // East fascia + drip lip
    ];
    for (const [fx1, fz1, fx2, fz2] of fasciaSegs) {
      const fm = new THREE.Mesh(
        new THREE.BoxGeometry(fx2 - fx1, 0.34, fz2 - fz1),
        MAT.wallExterior
      );
      fm.position.set((fx1 + fx2) / 2, 2.83, (fz1 + fz2) / 2);
      fm.receiveShadow = true;
      ceilingGroup.add(fm);
    }
    // Centered waterproof exterior ceiling light fixture `1f` (per electrical plan p.5)
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.032, 24), MAT.aluGraphite);
    bezel.position.set(7.98, 2.684, 0.15);
    ceilingGroup.add(bezel);
    const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 24), MAT.lampGlow);
    diffuser.position.set(7.98, 2.668, 0.15);
    ceilingGroup.add(diffuser);
  })();

  // Dropped Gypsum Ceilings (exact per architectural & bathroom elevations!)
  addCeilingBox(5.50, 7.05, 11.40, 7.80, 2.20, 2.82);  // Entry Closet AC Soffit (H=2.20m)
  addCeilingBox(3.10, 5.20, 4.60, 6.60, 2.20, 2.82);   // Corridor AC Soffit West of Fridge Niche (H=2.20m)
  addCeilingBox(3.10, 6.60, 5.50, 7.65, 2.20, 2.82);   // Corridor AC Soffit South of Fridge Niche (H=2.20m)
  addCeilingBox(5.45, 7.65, 6.45, 9.80, 2.20, 2.82);   // Mamad vestibule Soffit (H=2.20m)
  addCeilingBox(3.10, 7.70, 5.35, 9.53, 2.25, 2.82);   // General Bath (H=2.25m)
  addCeilingBox(3.10, 9.53, 4.90, 11.05, 2.35, 2.82);  // Laundry Room (H=2.35m)
  addCeilingBox(2.74, 0.00, 4.80, 2.30, 2.50, 2.82);   // Master Bath (H=2.50m)
  addCeilingBox(4.20, 2.35, 4.80, 5.20, 2.50, 2.82);   // Master Vestibule wardrobe soffit (H=2.50m)
  addCeilingBox(4.80, 4.79, 5.53, 5.39, 2.52, 2.82);   // Bulkhead above 60cm Oven/Microwave column
  addCeilingBox(4.60, 5.39, 5.53, 6.35, 2.52, 2.82);   // Bulkhead above 96cm Fridge niche
  registerCircuit('master_vestibule', 'תאורת מבואת ארון הורים', 3.65, 2.35, 3.80, 0.55, 1.02, 4.5, 5.5, 0xfff0dc);

  // 4.00m White/Black Linear AC Slot Diffuser on Entry Soffit face (z=7.048, y=2.45)
  const acGrille = new THREE.Mesh(new THREE.BoxGeometry(4.00, 0.13, 0.02), MAT.matteBlack);
  acGrille.position.set(8.65, 2.46, 7.05);
  ceilingGroup.add(acGrille);
  for (let s = -1; s <= 1; s++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(3.94, 0.015, 0.026), MAT.doorInteriorWhite);
    louver.position.set(8.65, 2.46 + s * 0.032, 7.05);
    ceilingGroup.add(louver);
  }
  // Paired Recessed Spotlights along Entry Closet Soffit, Corridor & Master Vestibule
  for (const sx of [6.9, 7.2, 8.5, 8.8, 10.1, 10.4]) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 16), MAT.lampGlow);
    sp.position.set(sx, 2.195, 7.22);
    ceilingGroup.add(sp);
  }
  for (const sz of [5.6, 6.4, 7.2, 8.4]) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 16), MAT.lampGlow);
    sp.position.set(3.80, 2.195, sz);
    ceilingGroup.add(sp);
  }
  for (const sz of [3.10, 4.45]) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 16), MAT.lampGlow);
    sp.position.set(3.68, 2.695, sz);
    ceilingGroup.add(sp);
  }

  // --- Real-Time Shutters & Day/Night Lighting Engine ---
  let _lastSkyNight = -1;
  function updateEnvironmentLighting(shutterP, nightP) {
    const s = Math.max(0, Math.min(1, shutterP));
    const n = Math.max(0, Math.min(1, nightP));

    // 1. Animate motorized roller shutters on all apartment windows (W1..W10)
    for (let i = 0; i < windowShutters.length; i++) {
      const sh = windowShutters[i];
      if (s <= 0.004) {
        sh.curtain.visible = false;
        sh.bottomBar.visible = false;
      } else {
        sh.curtain.visible = true;
        sh.bottomBar.visible = true;
        const dropH = Math.max(0.025, sh.fullH * s);
        sh.curtain.scale.y = dropH;
        sh.curtain.position.y = sh.topY - dropH / 2;
        sh.bottomBar.position.y = sh.topY - dropH - 0.014;
        const repY = dropH / 0.192; // 4 slats per 19.2 cm -> exact 4.8 cm physical slat height!
        sh.map.repeat.set(sh.repX, repY);
        sh.bump.repeat.set(sh.repX, repY);
      }
    }

    // 2. Sky dome, horizon fog & outdoor night park lights (controlled by Night Mode `n`)
    if (Math.abs(n - _lastSkyNight) > 0.002) {
      updateSkyTexture(n);
      _lastSkyNight = n;
    }
    scene.fog.color.copy(fogDayColor).lerp(fogNightColor, n);
    nightParkGroup.visible = n > 0.015;
    if (nightParkGroup.visible) {
      const nightGlow = Math.pow(n, 1.25);
      for (let i = 0; i < nightParkFadeMats.length; i++) {
        nightParkFadeMats[i].mat.opacity = nightParkFadeMats[i].maxOp * nightGlow;
      }
    }

    // 3. Natural Daylight entering apartment (ZERO sun in Night Mode; ~91% blocked when Shutters close!)
    const sunFactor = (1.0 - n) * (1.0 - 0.91 * s);
    sunLight.intensity = 1.55 * sunFactor;
    sunLight.castShadow = sunLight.intensity > 0.03;
    westSkyFill.intensity = 0.55 * (1.0 - n) * (1.0 - 0.92 * s);

    const dayIndoorHemi = 1.15 * (1.0 - 0.78 * s);
    const nightIndoorHemi = 0.16 * (1.0 - 0.25 * s);
    hemiLight.intensity = dayIndoorHemi * (1.0 - n) + nightIndoorHemi * n;
    hemiLight.color.copy(hemiDaySky).lerp(hemiNightSky, Math.max(n, s * 0.55));
    hemiLight.groundColor.copy(hemiDayGround).lerp(hemiNightGround, Math.max(n, s * 0.55));

    // Fade floor sunlit glow patches as shutters roll down or night falls
    const patchFactor = (1.0 - n) * Math.pow(1.0 - s, 1.65);
    for (let i = 0; i < sunlightMeshes.length; i++) {
      const sm = sunlightMeshes[i];
      sm.mesh.visible = patchFactor > 0.01;
      sm.mesh.material.opacity = patchFactor;
    }

    // Keep outdoor park bright & sunny during Day + Closed Shutters even while indoor sunLight dims
    const outdoorDayComp = (1.0 - n) * s * 0.42;
    for (let i = 0; i < exteriorDayCompMats.length; i++) {
      const em = exteriorDayCompMats[i];
      if (outdoorDayComp > 0.005) {
        em.mat.emissive.copy(em.col);
        em.mat.emissiveIntensity = outdoorDayComp;
      } else {
        em.mat.emissiveIntensity = 0;
      }
    }

    // 4. Home Interior Lighting Circuits & PMREM Reflection Swap
    const indoorDarkness = Math.max(n, s * 0.82);
    scene.environment = (indoorDarkness > 0.52) ? envMapNight : envMapDay;
    MAT.tajMahal.emissiveIntensity = 0.04 * (1.0 - 0.72 * indoorDarkness);
    MAT.lampGlow.emissiveIntensity = 1.20 + 1.25 * indoorDarkness;

    for (let i = 0; i < HOME_CIRCUITS.length; i++) {
      const c = HOME_CIRCUITS[i];
      if (!c.on) {
        c.light.intensity = 0;
        continue;
      }
      const boostT = (c.id === 'sun_balcony') ? n : indoorDarkness;
      c.light.intensity = c.dayInt + (c.nightInt - c.dayInt) * boostT;
      c.light.distance = c.dayDist + (c.nightDist - c.dayDist) * boostT;
    }
  }

