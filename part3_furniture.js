  // --- High-Poly ArchViz & IKEA-Style Sculpted Geometry Engine ---
  const _rboxCache = new Map();
  function createRoundedBoxGeo(w, h, d, r, segs) {
    const rad = Math.min(r || 0.012, w * 0.45, h * 0.45, d * 0.45);
    const s = segs || 3;
    const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${rad.toFixed(3)}_${s}`;
    if (_rboxCache.has(key)) return _rboxCache.get(key);

    const geo = new THREE.BoxGeometry(w, h, d, s * 2 + 2, s * 2 + 2, s * 2 + 2);
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const hx = Math.max(0.0001, w * 0.5 - rad);
    const hy = Math.max(0.0001, h * 0.5 - rad);
    const hz = Math.max(0.0001, d * 0.5 - rad);
    const v = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      c.set(
        Math.max(-hx, Math.min(hx, v.x)),
        Math.max(-hy, Math.min(hy, v.y)),
        Math.max(-hz, Math.min(hz, v.z))
      );
      n.subVectors(v, c);
      if (n.lengthSq() > 1e-8) {
        n.normalize();
        pos.setXYZ(i, c.x + n.x * rad, c.y + n.y * rad, c.z + n.z * rad);
        norm.setXYZ(i, n.x, n.y, n.z);
      }
    }
    _rboxCache.set(key, geo);
    return geo;
  }

  function rbox(w, h, d, r, mat, x, y, z, parent, segs) {
    const m = new THREE.Mesh(createRoundedBoxGeo(w, h, d, r, segs || 3), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || worldGroup).add(m);
    return m;
  }

  function pillow(w, h, d, mat, x, y, z, parent, puff) {
    const pf = puff !== undefined ? puff : 1.0;
    const geo = new THREE.BoxGeometry(w, h, d, 14, 8, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const nx = px / (w * 0.5), ny = py / (h * 0.5), nz = pz / (d * 0.5);
      const dome = Math.cos(nx * Math.PI * 0.48) * Math.cos(nz * Math.PI * 0.48);
      const edgePinch = 0.80 + 0.20 * Math.pow(Math.max(0, dome), 0.5);
      const cornerRound = 1.0 - 0.08 * Math.pow(nx * nx * nz * nz, 0.7);
      const waist = (1.0 - 0.04 * (1 - ny * ny) * (1 - dome)) * cornerRound;
      pos.setXYZ(
        i,
        px * waist,
        py * edgePinch + ny * h * 0.09 * dome * pf,
        pz * waist
      );
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || worldGroup).add(m);
    return m;
  }

  function drapedDuvet(w, thick, d, drop, mat, x, y, z, parent) {
    const geo = new THREE.BoxGeometry(w + drop * 1.6, thick, d + drop * 0.8, 22, 5, 20);
    const pos = geo.attributes.position;
    const halfCoreW = w * 0.5, halfCoreD = d * 0.5;
    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const overX = Math.max(0, Math.abs(px) - halfCoreW * 0.92) / Math.max(0.05, drop);
      const overZ = Math.max(0, pz - halfCoreD * 0.88) / Math.max(0.05, drop);
      const drape = Math.min(1.25, Math.hypot(overX, overZ));
      const ripple = Math.sin(pz * 14 + px * 7) * 0.006 * (1 - drape * 0.4);
      const loft = Math.cos((px / (w * 0.6)) * 1.1) * 0.028 * (py > 0 ? 1 : 0.2);
      py = py * (1 - drape * 0.25) - Math.pow(drape, 1.55) * drop * 0.92 + loft + ripple;
      px *= (1 - Math.pow(overX, 1.4) * 0.14);
      pos.setXYZ(i, px, py, pz);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || worldGroup).add(m);
    return m;
  }

  const _aoShadowTex = (function() {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(18,16,14,0.44)');
    g.addColorStop(0.55, 'rgba(18,16,14,0.20)');
    g.addColorStop(1.0, 'rgba(18,16,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();

  function addContactShadow(x, z, w, d, opacity, parent) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: _aoShadowTex, transparent: true, opacity: opacity || 0.55, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.0025, z);
    (parent || worldGroup).add(m);
    return m;
  }

  function makeVase(profilePts, mat, x, y, z, parent) {
    const pts = profilePts.map(p => new THREE.Vector2(p[0], p[1]));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    (parent || worldGroup).add(m);
    return m;
  }

  function box(w, h, d, mat, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || worldGroup).add(m);
    return m;
  }

  function cyl(rt, rb, h, seg, mat, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    (parent || worldGroup).add(m);
    return m;
  }

  function addCollider(x1, z1, x2, z2) {
    wallColliders.push({
      minX: Math.min(x1, x2), maxX: Math.max(x1, x2),
      minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2)
    });
  }

  function addGlobeSconce(x, y, z, nx, nz) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    rbox(0.032, 0.14, 0.032, 0.008, MAT.matteBlack, 0, 0, 0, g);
    cyl(0.01, 0.01, 0.08, 12, MAT.matteBlack, nx * 0.04, 0.02, nz * 0.04, g).rotation.x = nz ? Math.PI / 2 : 0;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 22, 18), MAT.lampGlow);
    bulb.position.set(nx * 0.09, 0.01, nz * 0.09);
    g.add(bulb);
    worldGroup.add(g);
  }

  // Curved botanical leaf geometry for realistic indoor plants
  const _leafGeo = (function() {
    const g = new THREE.PlaneGeometry(0.18, 0.30, 5, 8);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = Math.max(0, pos.getY(i) + 0.15); // 0..0.30 along blade
      const u = Math.max(0, Math.min(1, ly / 0.30));
      const widthScale = Math.sin(Math.pow(u, 0.65) * Math.PI);
      const archZ = -Math.pow(u, 1.8) * 0.09 + Math.abs(lx) * 0.18;
      pos.setXYZ(i, lx * widthScale, ly, archZ);
    }
    g.computeVertexNormals();
    return g;
  })();

  // Heart-shaped pothos leaf geometry for trailing shelf plants (base at origin so leaves attach directly to vine stems!)
  const _vineLeafGeo = (function() {
    const g = new THREE.PlaneGeometry(0.068, 0.088, 5, 6);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), ly = Math.max(0, pos.getY(i) + 0.044); // 0 (stem base) .. 0.088 (pointed tip)
      const u = Math.max(0, Math.min(1, ly / 0.088));
      const heartWidth = Math.sin(Math.pow(u, 0.55) * Math.PI) * (u < 0.28 ? 1.12 : 1.0);
      const cupZ = -Math.pow(u, 1.65) * 0.022 + Math.abs(lx) * 0.16;
      pos.setXYZ(i, lx * heartWidth, ly, cupZ);
    }
    g.computeVertexNormals();
    return g;
  })();

  const _vineStemMat = new THREE.MeshStandardMaterial({ color: 0x38612f, roughness: 0.62, envMapIntensity: 0.18 });
  const _soilDarkMat = new THREE.MeshStandardMaterial({ color: 0x352920, roughness: 0.95 });

  // Realistic Compact Upright Shelf Potted Plant (ceramic pot + grounding shadow + connected multi-tier leafy crown, NO hanging vines!)
  function addShelfPottedPlant(x, y, z, scale) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const s = scale || 1.0;

    // Grounding soft shadow right on the shelf surface
    addContactShadow(0, 0, 0.25 * s, 0.25 * s, 0.36, g);

    // Sculpted matte-white ceramic planter pot (11.2cm tall) + rich dark soil disc
    makeVase([
      [0, 0], [0.076 * s, 0], [0.094 * s, 0.048 * s],
      [0.096 * s, 0.106 * s], [0.088 * s, 0.114 * s], [0.080 * s, 0.100 * s]
    ], MAT.ceramicWhite, 0, 0, 0, g);
    cyl(0.082 * s, 0.082 * s, 0.018 * s, 18, _soilDarkMat, 0, 0.100 * s, 0, g);

    // 22 connected arched green petioles & glossy heart/oval leaves in 3 natural upright tiers (total height ~29cm, zero trailing!)
    const totalLeaves = 22;
    for (let i = 0; i < totalLeaves; i++) {
      const ang = i * 2.39996 + 0.35; // Golden-angle botanical spiral
      const tier = i / (totalLeaves - 1); // 0 = outer collar, 1 = upright center crown
      const reach = (0.098 - tier * 0.066) * s;
      const tipY = (0.142 + tier * 0.132 + (i % 3) * 0.008) * s;
      const baseR = (0.022 - tier * 0.016) * s;
      const bx = Math.cos(ang) * baseR, bz = Math.sin(ang) * baseR;
      const ex = Math.cos(ang) * reach, ez = Math.sin(ang) * reach;

      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 0.098 * s, bz),
        new THREE.Vector3((bx + ex) * 0.48, tipY - 0.012 * s, (bz + ez) * 0.48),
        new THREE.Vector3(ex, tipY, ez)
      ]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 6, 0.0034 * s, 5, false), _vineStemMat);
      stem.castShadow = true;
      g.add(stem);

      const leafMat = (i % 3 === 0 || tier > 0.72) ? MAT.plantLeafLight : MAT.plantLeaf;
      const lf = new THREE.Mesh(_vineLeafGeo, leafMat);
      lf.position.set(ex, tipY, ez);
      lf.rotation.order = 'YXZ';
      lf.rotation.y = Math.atan2(ex, ez) + Math.sin(i * 1.9) * 0.12;
      lf.rotation.x = 1.16 - tier * 0.76; // Outer leaves arch gently outward (~66°), inner leaves stand upright (~23°)!
      lf.scale.setScalar((1.16 - tier * 0.20) * s);
      lf.castShadow = true;
      g.add(lf);
    }

    worldGroup.add(g);
    return g;
  }

  function addPottedPlant(x, y, z, scale, trailing) {
    if (trailing) return addShelfPottedPlant(x, y, z, scale || 0.95);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const s = scale || 1.0;
    // Sculpted rounded ceramic pot + dark soil disc
    makeVase([[0, 0], [0.12 * s, 0], [0.155 * s, 0.12 * s], [0.16 * s, 0.28 * s], [0.145 * s, 0.30 * s], [0.135 * s, 0.27 * s]], MAT.cabinetCashmere, 0, 0, 0, g);
    cyl(0.135 * s, 0.135 * s, 0.02 * s, 18, _soilDarkMat, 0, 0.27 * s, 0, g);
    if (y < 0.05) addContactShadow(x, z, 0.44 * s, 0.44 * s, 0.45);

    // Sculpted Fiddle-Leaf Fig / Monstera with central woody trunk & connected arched branches
    cyl(0.018 * s, 0.026 * s, 0.58 * s, 10, new THREE.MeshStandardMaterial({ color: 0x5d4736, roughness: 0.85 }), 0, 0.48 * s, 0, g);
    for (let i = 0; i < 16; i++) {
      const ang = i * 2.39996; // Golden angle spiral!
      const tier = i / 16;
      const h = (0.34 + tier * 0.60) * s;
      const reach = (0.14 + (1 - tier * 0.35) * 0.07) * s;
      const bx = Math.cos(ang) * reach, bz = Math.sin(ang) * reach;
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, (0.24 + tier * 0.48) * s, 0),
        new THREE.Vector3(bx * 0.55, h - 0.02 * s, bz * 0.55),
        new THREE.Vector3(bx, h, bz)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 7, 0.0065 * s, 6, false), _vineStemMat));
      const leaf = new THREE.Mesh(_leafGeo, i % 3 === 0 ? MAT.plantLeafLight : MAT.plantLeaf);
      leaf.scale.setScalar((0.86 + (1 - tier) * 0.34) * s);
      leaf.position.set(bx, h, bz);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.atan2(bx, bz);
      leaf.rotation.x = 0.62 + (1 - tier) * 0.42;
      g.add(leaf);
    }
    worldGroup.add(g);
    return g;
  }

  // =========================================================================
  // 1. ENTRY FOYER: 460cm Custom Millwork Closet + Fluted Console Niche
  // =========================================================================
  (function buildEntryCloset() {
    addCollider(6.55, 7.34, 11.22, 7.80);
    addContactShadow(8.88, 7.52, 4.75, 0.65, 0.48);

    // West Section: 3 chamfered cashmere doors (X = 6.55 .. 8.05)
    for (let i = 0; i < 3; i++) {
      tagColorZone(rbox(0.494, 2.18, 0.42, 0.008, MAT.entryDoorsCab, 6.80 + i * 0.50, 1.10, 7.58), 'entryDoors');
    }
    rbox(1.50, 0.014, 0.432, 0.004, MAT.matteBlack, 7.30, 0.90, 7.58); // Sleek shadow-line handle groove

    // Center Fluted Console Niche (X = 8.05 .. 9.55) with OPEN upper oak shelves
    tagColorZone(rbox(1.50, 0.028, 0.40, 0.005, MAT.entryNicheWood, 8.80, 1.82, 7.58), 'entryNiche');
    tagColorZone(rbox(1.50, 0.028, 0.42, 0.005, MAT.entryNicheWood, 8.80, 2.185, 7.58), 'entryNiche');
    tagColorZone(box(1.46, 0.36, 0.022, MAT.entryNicheWood, 8.80, 2.00, 7.775), 'entryNiche');
    tagColorZone(rbox(0.024, 0.35, 0.38, 0.004, MAT.entryNicheWood, 8.80, 2.00, 7.58), 'entryNiche');
    tagColorZone(rbox(0.03, 2.20, 0.42, 0.005, MAT.entryNicheWood, 8.065, 1.10, 7.58), 'entryNiche');
    tagColorZone(rbox(0.03, 2.20, 0.42, 0.005, MAT.entryNicheWood, 9.535, 1.10, 7.58), 'entryNiche');
    const fluted = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.82), MAT.flutedEntryPanel);
    fluted.rotation.y = Math.PI;
    fluted.position.set(8.80, 0.91, 7.77);
    worldGroup.add(fluted);

    // Articulated Extendable Console-to-6-or-10-Seat Dining Table (92×43×78cm -> 147×92×78cm [6] -> 251×92×78cm [10]!)
    const consoleRoot = new THREE.Group();
    consoleRoot.position.set(8.80, 0, 7.545); // Tucked inside Entry Closet Niche at everyday rest
    worldGroup.add(consoleRoot);

    // Dedicated interactive oak material with gentle warm-gold "wink" highlight pulse!
    const consoleOakMat = MAT.lightNaturalOak.clone();
    consoleOakMat.emissive = new THREE.Color(0xf5cb86);
    consoleOakMat.emissiveIntensity = 0.12;

    const consoleHitTargets = [];
    const consoleBodyTargets = [];
    function tagConsoleHit(mesh, isButton) {
      consoleHitTargets.push(mesh);
      if (!isButton) {
        consoleBodyTargets.push(mesh);
        tagColorZone(mesh, 'consoleTable');
      }
      return mesh;
    }

    // Dynamic floor contact shadow + subtle warm interactive floor glow rim around console
    const tableShadow = addContactShadow(0, 0, 1.04, 0.54, 0.44, consoleRoot);
    const glowRimCanvas = makeCanvas(128, 128);
    const grCtx = glowRimCanvas.getContext('2d');
    grCtx.strokeStyle = 'rgba(242, 198, 126, 0.85)';
    grCtx.lineWidth = 7;
    grCtx.strokeRect(12, 12, 104, 104);
    const consoleGlowRimMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(glowRimCanvas), transparent: true, opacity: 0.45, depthWrite: false
    });
    const consoleGlowRim = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.54), consoleGlowRimMat);
    consoleGlowRim.rotation.x = -Math.PI / 2;
    consoleGlowRim.position.y = 0.004;
    consoleRoot.add(consoleGlowRim);

    // Two Stacked Floating 3D Interactive Callout Pill Buttons (6 Diners & 10 Diners / Fold)
    function makeBadgeTex(label, accent) {
      const c = makeCanvas(576, 120);
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 576, 120);
      const x = 16, y = 16, w = 544, h = 88, r = 44;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
      ctx.fillStyle = accent ? 'rgba(32, 27, 22, 0.90)' : 'rgba(20, 24, 31, 0.88)';
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = accent ? 'rgba(244, 202, 132, 0.96)' : 'rgba(212, 184, 142, 0.82)';
      ctx.stroke();
      ctx.font = 'bold 25px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillStyle = '#fff8eb';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';
      ctx.fillText(label, 288, 61);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    const badgeOpen6Tex  = makeBadgeTex('✨ פתיחה ל-6 סועדים (147×92)', true);
    const badgeOpen10Tex = makeBadgeTex('✨ פתיחה ל-10 סועדים (251×92)', true);
    const badgeExpand10Tex = makeBadgeTex('✨ הרחבה ל-10 סועדים', true);
    const badgeShrink6Tex  = makeBadgeTex('✨ הקטנה ל-6 סועדים', true);
    const badgeFoldTex   = makeBadgeTex('↺ קיפול השולחן לנישה', false);

    const btnTopMat = new THREE.SpriteMaterial({ map: badgeOpen6Tex, transparent: true, opacity: 0.95, depthWrite: false });
    const consoleBtnTop = new THREE.Sprite(btnTopMat);
    consoleBtnTop.scale.set(0.76, 0.158, 1);
    consoleBtnTop.position.set(0, 1.21, -0.10);
    consoleRoot.add(consoleBtnTop);
    tagConsoleHit(consoleBtnTop, true);

    const btnBotMat = new THREE.SpriteMaterial({ map: badgeOpen10Tex, transparent: true, opacity: 0.95, depthWrite: false });
    const consoleBtnBot = new THREE.Sprite(btnBotMat);
    consoleBtnBot.scale.set(0.76, 0.158, 1);
    consoleBtnBot.position.set(0, 1.02, -0.10);
    consoleRoot.add(consoleBtnBot);
    tagConsoleHit(consoleBtnBot, true);

    // Generous invisible tap/click proxy inside consoleRoot so mobile taps register effortlessly
    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.82, 0.52),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitProxy.position.set(0, 0.41, 0);
    consoleRoot.add(hitProxy);
    tagConsoleHit(hitProxy, false);

    // 1. Sliding End-Frame -Z (pulls to -0.52m for 6 seats or -1.04m for 10 seats)
    const endNegGrp = new THREE.Group();
    consoleRoot.add(endNegGrp);
    tagConsoleHit(rbox(0.92, 0.034, 0.215, 0.006, consoleOakMat, 0, 0.763, -0.1075, endNegGrp));
    tagConsoleHit(rbox(0.90, 0.105, 0.042, 0.005, consoleOakMat, 0, 0.700, -0.190, endNegGrp));
    for (const sx of [-0.395, 0.395]) {
      tagConsoleHit(rbox(0.125, 0.746, 0.202, 0.006, consoleOakMat, sx, 0.373, -0.110, endNegGrp));
    }

    // 2. Sliding End-Frame +Z (pulls to +0.52m for 6 seats or +1.04m for 10 seats)
    const endPosGrp = new THREE.Group();
    consoleRoot.add(endPosGrp);
    tagConsoleHit(rbox(0.92, 0.034, 0.215, 0.006, consoleOakMat, 0, 0.763, 0.1075, endPosGrp));
    tagConsoleHit(rbox(0.90, 0.105, 0.042, 0.005, consoleOakMat, 0, 0.700, 0.190, endPosGrp));
    for (const sx of [-0.395, 0.395]) {
      tagConsoleHit(rbox(0.125, 0.746, 0.202, 0.006, consoleOakMat, sx, 0.373, 0.110, endPosGrp));
    }

    // 3. Telescopic Brushed-Steel Extension Rails + Drop-Down Central Support Leg
    const railL = box(0.028, 0.032, 1.0, MAT.kitchenFaucetSteel, -0.30, 0.726, 0, consoleRoot);
    const railR = box(0.028, 0.032, 1.0, MAT.kitchenFaucetSteel, 0.30, 0.726, 0, consoleRoot);
    railL.scale.z = 0.36; railR.scale.z = 0.36;
    const centerLeg = tagConsoleHit(rbox(0.105, 1.0, 0.105, 0.006, consoleOakMat, 0, 0.44, 0, consoleRoot));
    centerLeg.scale.y = 0.54; // Tucked up inside console bay when closed!

    // 4. Four 52cm Oak Extension Leaves stored vertically inside the console when closed!
    const extensionLeaves = [];
    const leafTargetZ = [-0.78, -0.26, 0.26, 0.78];
    const leafStoredZ = [-0.054, -0.018, 0.018, 0.054];
    for (let li = 0; li < 4; li++) {
      const lf = tagConsoleHit(rbox(0.92, 0.034, 0.518, 0.005, consoleOakMat, 0, 0.43, leafStoredZ[li], consoleRoot));
      lf.rotation.x = Math.PI / 2; // Stored upright inside the closed console!
      extensionLeaves.push({ mesh: lf, storedZ: leafStoredZ[li], targetZ: leafTargetZ[li] });
    }

    // Lathe-sculpted Terracotta & Cream Amphora Vases riding on the console/tabletop
    const terraVaseMat = new THREE.MeshStandardMaterial({ color: 0xb07c62, roughness: 0.55 });
    const consoleVaseA = tagConsoleHit(makeVase([[0, 0], [0.045, 0], [0.076, 0.08], [0.068, 0.17], [0.032, 0.22], [0.042, 0.25]], terraVaseMat, 0.26, 0.780, -0.02, consoleRoot));
    const consoleVaseB = tagConsoleHit(makeVase([[0, 0], [0.04, 0], [0.064, 0.07], [0.052, 0.15], [0.028, 0.20]], MAT.ceramicWhite, -0.26, 0.780, 0.02, consoleRoot));

    // Framed 3D Relief Wall Art + Upper Shelf Speaker & Upright Potted Plant inside Niche
    rbox(0.56, 0.56, 0.026, 0.008, MAT.lightNaturalOak, 8.80, 1.36, 7.75);
    rbox(0.51, 0.51, 0.030, 0.004, MAT.ceramicWhite, 8.80, 1.36, 7.746);
    for (let wv = -0.15; wv <= 0.15; wv += 0.075) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.009, 10, 24, Math.PI), MAT.cabinetCashmere);
      arc.position.set(8.80, 1.31 + wv * 0.5, 7.73);
      worldGroup.add(arc);
    }
    rbox(0.28, 0.16, 0.15, 0.018, MAT.matteBlack, 9.18, 1.915, 7.56); // Rounded tabletop speaker
    rbox(0.24, 0.11, 0.008, 0.004, MAT.fabricSand, 9.18, 1.91, 7.484);
    box(0.24, 0.022, 0.01, MAT.antiqueBrass, 9.18, 1.955, 7.482);
    addShelfPottedPlant(8.38, 1.834, 7.56, 1.00); // Regular upright potted plant on niche shelf

    // Export console references to diningHostingSystem (initialized below)
    window._diningConsoleParts = {
      consoleRoot, consoleOakMat, consoleGlowRim, consoleGlowRimMat,
      consoleBtnTop, btnTopMat, consoleBtnBot, btnBotMat,
      badgeOpen6Tex, badgeOpen10Tex, badgeExpand10Tex, badgeShrink6Tex, badgeFoldTex,
      hitProxy, tableShadow, endNegGrp, endPosGrp,
      railL, railR, centerLeg, extensionLeaves, consoleVaseA, consoleVaseB,
      consoleHitTargets, consoleBodyTargets
    };

    // East Section: 2 chamfered cashmere doors + Rounded Oak Display End
    tagColorZone(rbox(0.594, 2.18, 0.42, 0.008, MAT.entryDoorsCab, 9.85, 1.10, 7.58), 'entryDoors');
    tagColorZone(rbox(0.594, 2.18, 0.42, 0.008, MAT.entryDoorsCab, 10.45, 1.10, 7.58), 'entryDoors');
    rbox(1.20, 0.014, 0.432, 0.004, MAT.matteBlack, 10.15, 0.90, 7.58);
    tagColorZone(cyl(0.21, 0.21, 0.72, 24, MAT.entryNicheWood, 10.98, 0.36, 7.58), 'entryNiche');
    tagColorZone(rbox(0.24, 0.72, 0.42, 0.006, MAT.entryNicheWood, 10.87, 0.36, 7.58), 'entryNiche');
    tagColorZone(cyl(0.21, 0.21, 0.68, 24, MAT.entryNicheWood, 10.98, 1.86, 7.58), 'entryNiche');
    tagColorZone(rbox(0.24, 0.68, 0.42, 0.006, MAT.entryNicheWood, 10.87, 1.86, 7.58), 'entryNiche');
    tagColorZone(box(0.42, 0.80, 0.22, MAT.entryNicheWood, 10.96, 1.12, 7.68), 'entryNiche');
    tagColorZone(cyl(0.21, 0.21, 0.025, 24, MAT.entryNicheWood, 10.98, 1.12, 7.58), 'entryNiche');
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 14, 28, Math.PI), MAT.ceramicWhite);
    arch.position.set(10.96, 1.14, 7.54);
    worldGroup.add(arch);
  })();

  // =========================================================================
  // 2. KITCHEN: Interactive Cabinets, Drawers, Nested Inner Drawers & Appliances
  //    (Fridge, Oven, Microwave, Dishwasher with Opposite-Drawer Collision Bounce!)
  // =========================================================================
  const kitchenInteractiveSystem = (function buildKitchen() {
    addCollider(4.60, 5.35, 5.58, 6.35);
    addCollider(4.90, 1.95, 5.58, 5.35);
    addCollider(6.60, 2.23, 7.60, 5.41);
    addContactShadow(5.18, 4.10, 0.85, 4.40, 0.42);
    addContactShadow(7.10, 3.82, 1.25, 3.35, 0.48);

    const kitchenHitTargets = [];
    const animatedItems = [];
    const oppositeDishwasherDrawers = []; // Island drawers in Z = 2.28..3.58 facing the Dishwasher!

    function tagKitchenHit(rootOrMesh, itemObj) {
      rootOrMesh.traverse(o => {
        if (o.isMesh && !o.userData.kitchenItem) {
          o.userData.kitchenItem = itemObj;
          kitchenHitTargets.push(o);
        }
      });
    }

    function smoothStep01(t) {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    }

    // Helper: World-space Taj Mahal Quartzite slab (identical veining scale & tone on Island, Sink & Backsplash!)
    function addTajSlab(w, h, d, cx, cy, cz) {
      const g = new THREE.BoxGeometry(w, h, d);
      const pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const wx = cx + pos.getX(i), wy = cy + pos.getY(i), wz = cz + pos.getZ(i);
        const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
        if (ny > 0.7) uv.setXY(i, wx / 1.65, wz / 1.35);
        else if (nx > 0.7) uv.setXY(i, wz / 1.65, wy / 1.15);
        else uv.setXY(i, wx / 1.65, wy / 1.15);
      }
      const m = new THREE.Mesh(g, MAT.tajMahal);
      m.position.set(cx, cy, cz);
      m.castShadow = false;
      m.receiveShadow = false; // Prevents uneven shadow darkening between sink & island!
      worldGroup.add(m);
      return m;
    }

    const gRailMat = new THREE.MeshStandardMaterial({ color: 0x474542, roughness: 0.46, metalness: 0.28 });
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xbcb5aa, roughness: 0.55 });
    const carcassInMat = new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.52, envMapIntensity: 0.18 });
    const drawerMetalMat = new THREE.MeshStandardMaterial({ color: 0x52555a, roughness: 0.34, metalness: 0.52, envMapIntensity: 0.35 });
    const fridgeLinerMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.24, envMapIntensity: 0.30 });
    const glassShelfMat = new THREE.MeshPhysicalMaterial({ color: 0xd9eef7, transparent: true, opacity: 0.42, roughness: 0.08, depthWrite: false });
    const tubSteelMat = new THREE.MeshStandardMaterial({ color: 0xbec3c9, roughness: 0.26, metalness: 0.72, envMapIntensity: 0.48 });
    const wireRackMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.30, metalness: 0.78 });
    const potSteelMat = new THREE.MeshStandardMaterial({ color: 0xc8cdd2, roughness: 0.22, metalness: 0.82, envMapIntensity: 0.55 });
    const foodRedMat = new THREE.MeshStandardMaterial({ color: 0xc94e3a, roughness: 0.38 });
    const foodGreenMat = new THREE.MeshStandardMaterial({ color: 0x5f9445, roughness: 0.42 });
    const foodBlueMat = new THREE.MeshStandardMaterial({ color: 0x4b7ea8, roughness: 0.35 });
    const foodAmberMat = new THREE.MeshStandardMaterial({ color: 0xc48b37, roughness: 0.28 });

    function kBox(w, h, d, mat, x, y, z, parent, noShadow) {
      const m = box(w, h, d, mat, x, y, z, parent || worldGroup);
      if (noShadow) { m.castShadow = false; }
      return m;
    }

    // True 5-sided hollow cabinet interior carcass (open toward '+x' or '-x') + internal shelves!
    function addHollowCarcass(x1, x2, y1, y2, z1, z2, mat, openDir, shelvesY, opts) {
      const o = opts || {};
      const t = o.wallT || 0.018;
      const ns = !!o.noShadow;
      const w = x2 - x1, h = y2 - y1, d = z2 - z1;
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, cz = (z1 + z2) / 2;
      // Back wall
      if (openDir === '+x') kBox(t, h, d, mat, x1 + t / 2, cy, cz, worldGroup, ns);
      else kBox(t, h, d, mat, x2 - t / 2, cy, cz, worldGroup, ns);
      // Left (-Z) & Right (+Z) side cheeks
      kBox(w, h, t, mat, cx, cy, z1 + t / 2, worldGroup, ns);
      kBox(w, h, t, mat, cx, cy, z2 - t / 2, worldGroup, ns);
      // Bottom floor & optional Top ceiling
      kBox(w, t, d - t * 2, mat, cx, y1 + t / 2, cz, worldGroup, ns);
      if (!o.skipTop) kBox(w, t, d - t * 2, mat, cx, y2 - t / 2, cz, worldGroup, ns);
      // Internal shelves per signed kitchen plan!
      if (shelvesY && shelvesY.length) {
        const sw = w - 0.035;
        const scx = openDir === '+x' ? (x1 + t + sw / 2) : (x2 - t - sw / 2);
        for (const sy of shelvesY) {
          kBox(sw, 0.018, d - t * 2 - 0.004, o.shelfMat || mat, scx, sy, cz, worldGroup, ns);
        }
      }
    }

    // Hinged Cabinet / Appliance Door (rotates cleanly around vertical hinge on 'south' [+Z] or 'north' [-Z] edge)
    function addHingedDoor(opts) {
      const { frontX, cy, cz, thick, h, w, mat, hingeSide, maxAngle, noShadow, label, buildExtra, colorZone } = opts;
      const hingeZ = (hingeSide === 'south') ? (cz + w / 2 - 0.006) : (cz - w / 2 + 0.006);
      const leafZ = cz - hingeZ;
      const openRotY = (hingeSide === 'south') ? -(maxAngle || 1.50) : (maxAngle || 1.50);

      const pivot = new THREE.Group();
      pivot.position.set(frontX, cy, hingeZ);
      worldGroup.add(pivot);

      const leaf = rbox(thick || 0.024, h, w, 0.006, mat, 0, 0, leafZ, pivot);
      if (noShadow) leaf.castShadow = false;
      if (colorZone) tagColorZone(leaf, colorZone);
      if (buildExtra) buildExtra(pivot, leafZ);

      const item = {
        kind: 'hinged',
        label: label || 'דלת ארון',
        target: 0,
        progress: 0,
        speed: 1.85,
        apply(p) {
          pivot.rotation.y = openRotY * smoothStep01(p);
        }
      };
      tagKitchenHit(pivot, item);
      animatedItems.push(item);
      return item;
    }

    // Pull-Out Kitchen Drawer (+X on Sink/Oven wall, -X on Island) with Gallery Rails & Optional Nested Inner Drawer!
    function addPullOutDrawer(opts) {
      const {
        frontX, cy, cz, frontH, frontW, pullDir, pullDist, boxDepth,
        hasGalleryRails, hasInnerDrawer, isCutlery, isCargo40, overlapsDishwasher,
        label, populateFn
      } = opts;
      const dist = pullDist || 0.47;
      const bDepth = boxDepth || 0.46;
      const boxW = frontW - 0.036;
      const frontMat = opts.frontMat || (pullDir === 1 ? MAT.kitchenMainCab : MAT.kitchenIslandCab);
      const zoneId = opts.colorZone || (pullDir === 1 ? 'kitchenMainCab' : 'kitchenIslandCab');

      const drawerGrp = new THREE.Group();
      worldGroup.add(drawerGrp);

      // Front panel + subtle top beveled grip lip
      tagColorZone(rbox(0.024, frontH, frontW, 0.006, frontMat, frontX, cy, cz, drawerGrp), zoneId);
      kBox(0.016, 0.008, frontW - 0.008, gRailMat, frontX - pullDir * 0.008, cy + frontH / 2 - 0.003, cz, drawerGrp);

      const cxBox = frontX - pullDir * (bDepth / 2 + 0.010);
      const botY = cy - frontH / 2 + 0.018;

      if (isCargo40) {
        // 40cm Full-Height Bottle & Spice Pull-Out Cargo ("בקבוקון") — 2 metallic rail baskets!
        for (const tierY of [botY + 0.02, botY + 0.38]) {
          kBox(bDepth, 0.016, boxW, carcassInMat, cxBox, tierY, cz, drawerGrp);
          for (const sz of [-boxW / 2 + 0.01, boxW / 2 - 0.01]) {
            const rail = cyl(0.005, 0.005, bDepth - 0.02, 10, wireRackMat, cxBox, tierY + 0.075, cz + sz, drawerGrp);
            rail.rotation.z = Math.PI / 2;
          }
          kBox(0.010, 0.085, boxW, wireRackMat, cxBox - pullDir * (bDepth / 2 - 0.01), tierY + 0.045, cz, drawerGrp);
        }
        // Olive oil / vinegar bottles on bottom tier + spice jars on upper tier
        for (let bi = 0; bi < 3; bi++) {
          const bx = cxBox + (bi - 1) * 0.12;
          cyl(0.032, 0.034, 0.21, 14, bi === 1 ? foodGreenMat : foodAmberMat, bx, botY + 0.13, cz - 0.05, drawerGrp);
          cyl(0.012, 0.014, 0.05, 10, MAT.matteBlack, bx, botY + 0.25, cz - 0.05, drawerGrp);
        }
        for (let si = 0; si < 4; si++) {
          const sx = cxBox - 0.13 + si * 0.09;
          for (const sz of [-0.07, 0.07]) {
            cyl(0.024, 0.024, 0.085, 12, si % 2 === 0 ? foodRedMat : foodAmberMat, sx, botY + 0.43, cz + sz, drawerGrp);
            cyl(0.025, 0.025, 0.016, 12, MAT.lightNaturalOak, sx, botY + 0.478, cz + sz, drawerGrp);
          }
        }
      } else {
        // Standard Drawer Box: floor, back wall, sleek metallic side walls + optional Gallery Rods (מוט גלריה)
        const sideH = frontH > 0.24 ? 0.092 : 0.068;
        kBox(bDepth, 0.016, boxW, carcassInMat, cxBox, botY, cz, drawerGrp);
        kBox(0.016, sideH + (hasGalleryRails ? 0.08 : 0.01), boxW, drawerMetalMat, cxBox - pullDir * (bDepth / 2 - 0.008), botY + (sideH + (hasGalleryRails ? 0.08 : 0.01)) / 2, cz, drawerGrp);
        for (const sz of [-boxW / 2 + 0.008, boxW / 2 - 0.008]) {
          kBox(bDepth, sideH, 0.014, drawerMetalMat, cxBox, botY + sideH / 2, cz + sz, drawerGrp);
          if (hasGalleryRails) {
            const rod = cyl(0.0055, 0.0055, bDepth - 0.015, 10, wireRackMat, cxBox, botY + sideH + 0.062, cz + sz, drawerGrp);
            rod.rotation.z = Math.PI / 2;
          }
        }
        if (isCutlery) {
          // Partitioned Warm-Oak Cutlery Tray Organizer inside top half-height drawer
          kBox(bDepth - 0.03, 0.008, boxW - 0.03, MAT.lightNaturalOak, cxBox, botY + 0.012, cz, drawerGrp);
          for (let dv = -2; dv <= 2; dv++) {
            kBox(bDepth - 0.05, 0.038, 0.010, MAT.lightNaturalOak, cxBox, botY + 0.028, cz + dv * (boxW * 0.17), drawerGrp);
          }
          kBox(0.010, 0.038, boxW - 0.04, MAT.lightNaturalOak, cxBox - pullDir * 0.06, botY + 0.028, cz, drawerGrp);
          for (let ci = -1; ci <= 2; ci++) {
            kBox(0.18, 0.008, 0.026, MAT.brushedNickel, cxBox + pullDir * 0.07, botY + 0.020, cz + (ci - 0.5) * (boxW * 0.17), drawerGrp);
          }
        } else if (populateFn) {
          populateFn(drawerGrp, cxBox, botY + 0.010, cz, boxW);
        }
      }

      // Optional Nested Internal Pull-Out Drawer (מגירה פנימית per signed kitchen elevations!)
      let innerItem = null;
      if (hasInnerDrawer) {
        const innerGrp = new THREE.Group();
        worldGroup.add(innerGrp);
        const inDepth = bDepth - 0.035;
        const inW = boxW - 0.016;
        const inFrontX = frontX - pullDir * 0.032;
        const inCx = inFrontX - pullDir * (inDepth / 2);
        const inBotY = cy + 0.088;
        // Sleek metallic inner front fascia + horizontal grip bar + shallow top tray sides
        rbox(0.018, 0.068, inW, 0.004, drawerMetalMat, inFrontX, inBotY + 0.034, cz, innerGrp);
        rbox(0.022, 0.012, inW * 0.55, 0.004, MAT.brushedNickel, inFrontX + pullDir * 0.008, inBotY + 0.056, cz, innerGrp);
        kBox(inDepth, 0.012, inW, carcassInMat, inCx, inBotY, cz, innerGrp);
        kBox(0.014, 0.060, inW, drawerMetalMat, inCx - pullDir * (inDepth / 2 - 0.007), inBotY + 0.030, cz, innerGrp);
        for (const sz of [-inW / 2 + 0.007, inW / 2 - 0.007]) {
          kBox(inDepth, 0.058, 0.012, drawerMetalMat, inCx, inBotY + 0.029, cz + sz, innerGrp);
        }
        // Small bowls / utensil dividers inside the shallow top internal drawer
        kBox(inDepth - 0.04, 0.032, 0.010, MAT.lightNaturalOak, inCx, inBotY + 0.022, cz - inW * 0.18, innerGrp);
        kBox(inDepth - 0.04, 0.032, 0.010, MAT.lightNaturalOak, inCx, inBotY + 0.022, cz + inW * 0.18, innerGrp);
        cyl(0.052, 0.040, 0.036, 16, MAT.ceramicWhite, inCx + pullDir * 0.06, inBotY + 0.024, cz, innerGrp);
        kBox(0.16, 0.007, 0.028, MAT.brushedNickel, inCx + pullDir * 0.05, inBotY + 0.015, cz - inW * 0.32, innerGrp);

        innerItem = {
          kind: 'innerDrawer',
          label: 'מגירה פנימית',
          parentOuter: null,
          expanded: false, // false = showcase 54% peek when outer is open; true = 96% pulled all the way out
          target: 0,
          progress: 0,
          speed: 2.1,
          apply(p) {
            innerGrp.position.x = pullDir * dist * smoothStep01(p);
          }
        };
        tagKitchenHit(innerGrp, innerItem);
        animatedItems.push(innerItem);
      }

      const item = {
        kind: 'drawer',
        label: label || 'מגירת מטבח',
        pullDir,
        dist,
        overlapsDishwasher: !!overlapsDishwasher,
        innerItem,
        target: 0,
        progress: 0,
        nudgeX: 0,
        bounce: null,
        speed: 1.80,
        apply(p) {
          drawerGrp.position.x = pullDir * (dist * smoothStep01(p) + this.nudgeX);
        }
      };
      if (innerItem) innerItem.parentOuter = item;
      if (overlapsDishwasher) oppositeDishwasherDrawers.push(item);
      tagKitchenHit(drawerGrp, item);
      animatedItems.push(item);
      return item;
    }

    // Small helper to place stacked ceramic plates / stainless pots inside drawers & shelves
    function addPlatesStack(parent, x, y, z, radius, count) {
      for (let i = 0; i < count; i++) {
        cyl(radius, radius * 0.78, 0.014, 18, MAT.ceramicWhite, x, y + 0.008 + i * 0.015, z, parent);
      }
    }
    function addCookingPot(parent, x, y, z, r, h) {
      cyl(r, r * 0.96, h, 18, potSteelMat, x, y + h / 2, z, parent);
      cyl(r + 0.005, r + 0.005, 0.010, 18, potSteelMat, x, y + h + 0.005, z, parent);
      rbox(0.025, 0.014, r * 2 + 0.05, 0.004, MAT.matteBlack, x, y + h * 0.78, z, parent);
    }

    // =========================================================================
    // A. 96cm 4-Door French-Door Silver Refrigerator + Upper Touch Cabinet (Z = 5.39 .. 6.35)
    // =========================================================================
    // Hollow refrigerator insulated cabinet (X = 4.76..5.45, Y = 0.02..1.82, Z = 5.41..6.33)
    kBox(0.69, 0.04, 0.92, MAT.fridgeSilver, 5.105, 0.02, 5.87);  // Bottom base
    kBox(0.69, 0.04, 0.92, MAT.fridgeSilver, 5.105, 1.80, 5.87);  // Top roof
    kBox(0.04, 1.80, 0.92, MAT.fridgeSilver, 4.78,  0.91, 5.87);  // Back panel
    kBox(0.69, 1.80, 0.03, MAT.fridgeSilver, 5.105, 0.91, 5.425); // North side
    kBox(0.69, 1.80, 0.03, MAT.fridgeSilver, 5.105, 0.91, 6.315); // South side
    kBox(0.66, 0.04, 0.86, MAT.fridgeSilver, 5.11,  0.90, 5.87);  // Mullion between upper fridge & lower freezer
    // White interior liner + top glowing LED light panel inside fridge
    kBox(0.012, 0.84, 0.85, fridgeLinerMat, 4.81, 1.35, 5.87);
    kBox(0.56, 0.008, 0.72, MAT.lampGlow, 5.12, 1.772, 5.87);
    // 3 Glass Shelves + 2 Clear Crisper Bins + Groceries inside Upper Fridge!
    for (const sy of [1.16, 1.37, 1.57]) {
      kBox(0.54, 0.010, 0.84, glassShelfMat, 5.12, sy, 5.87);
      kBox(0.014, 0.014, 0.84, MAT.ceramicWhite, 5.39, sy, 5.87);
    }
    for (const czBin of [5.66, 6.08]) {
      rbox(0.48, 0.17, 0.39, 0.008, fridgeLinerMat, 5.12, 1.02, czBin);
      kBox(0.012, 0.14, 0.37, glassShelfMat, 5.365, 1.03, czBin);
    }
    kBox(0.09, 0.17, 0.09, foodBlueMat, 5.20, 1.66, 5.62); // Milk carton
    kBox(0.09, 0.16, 0.09, foodAmberMat, 5.20, 1.655, 5.75); // Juice carton
    cyl(0.08, 0.06, 0.07, 16, MAT.ceramicWhite, 5.18, 1.41, 6.02); // Chilled bowl
    for (let ai = 0; ai < 3; ai++) {
      const ap = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), ai === 1 ? foodGreenMat : foodRedMat);
      ap.position.set(5.22, 1.20, 5.65 + ai * 0.07);
      worldGroup.add(ap);
    }
    // Lower Freezer Interior: center vertical divider + 4 frosted freezer pull-out trays
    kBox(0.58, 0.82, 0.022, fridgeLinerMat, 5.12, 0.46, 5.87);
    for (const fz of [5.64, 6.10]) {
      for (const fy of [0.24, 0.62]) {
        rbox(0.50, 0.28, 0.38, 0.008, fridgeLinerMat, 5.14, fy, fz);
        kBox(0.014, 0.22, 0.36, glassShelfMat, 5.395, fy + 0.01, fz);
      }
    }
    // 4 Interactive Hinged Silver Fridge Doors (with interior door bins on upper pair!)
    for (const [dy, dh, isUpper] of [[1.37, 0.88, true], [0.45, 0.86, false]]) {
      for (const [dz, hSide] of [[5.635, 'north'], [6.105, 'south']]) {
        addHingedDoor({
          frontX: 5.48, cy: dy, cz: dz, thick: 0.052, h: dh, w: 0.452,
          mat: MAT.fridgeSilver, hingeSide: hSide, maxAngle: 1.56,
          label: isUpper ? 'דלת מקרר' : 'דלת מקפיא',
          buildExtra(piv, lz) {
            kBox(0.012, dh - 0.04, 0.41, fridgeLinerMat, -0.026, 0, lz, piv);
            if (isUpper) {
              for (const by of [-0.24, 0.08]) {
                kBox(0.09, 0.055, 0.37, fridgeLinerMat, -0.07, by, lz, piv);
              }
            }
          }
        });
      }
    }

    // Above-Fridge Deep Cashmere 2-Door Touch Cabinet (Y = 1.86 .. 2.52, 1 internal shelf per signed plan!)
    addHollowCarcass(4.90, 5.50, 1.86, 2.52, 5.39, 6.35, MAT.kitchenMainCab, '+x', [2.19]);
    addHingedDoor({ frontX: 5.51, cy: 2.19, cz: 5.63, thick: 0.024, h: 0.655, w: 0.472, mat: MAT.kitchenMainCab, hingeSide: 'north', label: 'ארון מעל מקרר', colorZone: 'kitchenMainCab' });
    addHingedDoor({ frontX: 5.51, cy: 2.19, cz: 6.11, thick: 0.024, h: 0.655, w: 0.472, mat: MAT.kitchenMainCab, hingeSide: 'south', label: 'ארון מעל מקרר', colorZone: 'kitchenMainCab' });

    // =========================================================================
    // B. 60cm Built-In Tall Column (Z = 4.79 .. 5.39):
    //    2 Compact Touch Drawers (Y=0.10..0.66) | Oven starting below countertop (Y=0.67..1.26) |
    //    Microwave (Y=1.27..1.63) | Closed-Door Shelf Bay (Y=1.64..1.85) | Upper Touch Cabinet (Y=1.86..2.52)
    // =========================================================================
    kBox(0.56, 0.10, 0.60, plinthMat, 5.18, 0.05, 5.09);
    tagColorZone(rbox(0.624, 2.42, 0.022, 0.004, MAT.kitchenMainCab, 5.212, 1.31, 4.801), 'kitchenMainCab'); // Full-depth North cheek facing sink!
    tagColorZone(kBox(0.60, 2.42, 0.018, MAT.kitchenMainCab, 5.20, 1.31, 5.381), 'kitchenMainCab');          // South cheek adjacent to fridge
    kBox(0.020, 2.42, 0.58, MAT.kitchenMainCab, 4.91, 1.31, 5.09);           // Back panel

    // 1) Lower 2 Compact Touch Drawers (Y = 0.10 .. 0.668 — ~27.4cm each so Oven starts ~23cm below Sink Countertop!)
    addHollowCarcass(4.91, 5.49, 0.10, 0.668, 4.81, 5.38, carcassInMat, '+x', []);
    addPullOutDrawer({
      frontX: 5.512, cy: 0.240, cz: 5.095, frontH: 0.274, frontW: 0.584,
      pullDir: 1, pullDist: 0.46, hasGalleryRails: true, hasInnerDrawer: false,
      label: 'מגירת UPBOX תחתונה',
      populateFn(grp, cx, y, cz) {
        rbox(0.32, 0.018, 0.42, 0.004, MAT.matteBlack, cx, y + 0.015, cz, grp); // Spare baking sheet
      }
    });
    addPullOutDrawer({
      frontX: 5.512, cy: 0.522, cz: 5.095, frontH: 0.274, frontW: 0.584,
      pullDir: 1, pullDist: 0.46, hasGalleryRails: true, hasInnerDrawer: false,
      label: 'מגירה מתחת לתנור',
      populateFn(grp, cx, y, cz) {
        addPlatesStack(grp, cx + 0.06, y, cz - 0.11, 0.095, 4);
        addPlatesStack(grp, cx + 0.06, y, cz + 0.11, 0.095, 4);
      }
    });

    // 2) Built-In 60cm Oven (Y = 0.672 .. 1.258 — starts below the Y=0.902 Sink Countertop per signed plan!)
    addHollowCarcass(4.94, 5.49, 0.674, 1.256, 4.815, 5.375, MAT.aluGraphite, '+x', []);
    kBox(0.38, 0.008, 0.38, MAT.lampGlow, 5.20, 1.155, 5.095); // Warm interior oven light
    cyl(0.075, 0.075, 0.012, 20, wireRackMat, 4.97, 0.935, 5.095).rotation.z = Math.PI / 2; // Convection fan grille
    for (const ry of [0.820, 0.975]) {
      kBox(0.44, 0.008, 0.51, wireRackMat, 5.22, ry, 5.095); // Chrome wire oven racks
    }
    rbox(0.34, 0.032, 0.40, 0.006, MAT.matteBlack, 5.22, 0.842, 5.095); // Roasting tray inside oven
    kBox(0.024, 0.018, 0.565, MAT.brushedNickel, 5.510, 0.676, 5.095);   // Lower stainless oven trim strip
    // Fixed upper brushed-steel oven control bar (Y = 1.174 .. 1.256)
    kBox(0.026, 0.082, 0.565, MAT.brushedNickel, 5.512, 1.215, 5.095);
    kBox(0.016, 0.026, 0.09, MAT.lampGlow, 5.526, 1.215, 5.095);
    for (const kz of [4.95, 5.24]) {
      cyl(0.014, 0.014, 0.016, 14, MAT.matteBlack, 5.526, 1.215, kz).rotation.z = Math.PI / 2;
    }
    // Bottom-hinged drop-down Glass Oven Door (Y = 0.686 .. 1.170)
    (function buildOvenDoor() {
      const ovPivot = new THREE.Group();
      ovPivot.position.set(5.502, 0.688, 5.095);
      worldGroup.add(ovPivot);
      rbox(0.028, 0.480, 0.565, 0.006, MAT.ovenGlass, 0.008, 0.240, 0, ovPivot);
      rbox(0.012, 0.34, 0.42, 0.004, glassShelfMat, 0.023, 0.23, 0, ovPivot);
      const hBar = cyl(0.009, 0.009, 0.49, 14, MAT.brushedNickel, 0.046, 0.432, 0, ovPivot);
      hBar.rotation.x = Math.PI / 2;
      for (const hz of [-0.21, 0.21]) {
        kBox(0.026, 0.014, 0.014, MAT.brushedNickel, 0.032, 0.432, hz, ovPivot);
      }
      const ovItem = {
        kind: 'hinged',
        label: 'דלת תנור אפייה',
        target: 0,
        progress: 0,
        speed: 1.55,
        apply(p) {
          ovPivot.rotation.z = -1.40 * smoothStep01(p);
        }
      };
      tagKitchenHit(ovPivot, ovItem);
      animatedItems.push(ovItem);
    })();

    // 3) Built-In Microwave (Y = 1.272 .. 1.628): Right touch control strip + South-hinged door + glass turntable!
    kBox(0.58, 0.016, 0.57, carcassInMat, 5.20, 1.264, 5.095); // Structural shelf between Oven & Microwave
    addHollowCarcass(5.04, 5.49, 1.274, 1.626, 4.94, 5.375, fridgeLinerMat, '+x', []);
    kBox(0.46, 0.352, 0.130, MAT.aluGraphite, 5.27, 1.450, 4.878); // Sealed dark housing behind right control module
    kBox(0.26, 0.006, 0.26, MAT.lampGlow, 5.26, 1.604, 5.155); // Cavity light
    cyl(0.135, 0.135, 0.008, 24, glassShelfMat, 5.26, 1.298, 5.155); // Glass turntable plate
    cyl(0.036, 0.030, 0.085, 16, MAT.ceramicWhite, 5.26, 1.346, 5.155); // Ceramic mug inside
    // Fixed North control strip (Z = 4.815 .. 4.94)
    rbox(0.028, 0.356, 0.122, 0.005, MAT.ovenGlass, 5.510, 1.450, 4.878);
    kBox(0.018, 0.022, 0.065, MAT.lampGlow, 5.524, 1.522, 4.878);
    cyl(0.013, 0.013, 0.014, 14, MAT.brushedNickel, 5.524, 1.368, 4.878).rotation.z = Math.PI / 2;
    // South-hinged Microwave Door (Z = 4.942 .. 5.375)
    addHingedDoor({
      frontX: 5.510, cy: 1.450, cz: 5.158, thick: 0.028, h: 0.356, w: 0.432,
      mat: MAT.ovenGlass, hingeSide: 'south', maxAngle: 1.46,
      label: 'דלת מיקרוגל בנוי',
      buildExtra(piv, lz) {
        rbox(0.032, 0.326, 0.405, 0.005, MAT.brushedNickel, 0.003, 0, lz, piv);
        rbox(0.036, 0.256, 0.335, 0.005, MAT.ovenGlass, 0.005, 0, lz, piv);
      }
    });

    // 4) Lift-Up Flap ("קלפה") Shelf Compartment Above Microwave (Y = 1.636 .. 1.854 — up to Fridge-top alignment line!)
    addHollowCarcass(4.91, 5.49, 1.636, 1.854, 4.81, 5.38, carcassInMat, '+x', []);
    addPlatesStack(worldGroup, 5.22, 1.654, 4.98, 0.095, 4);
    cyl(0.075, 0.055, 0.055, 16, MAT.ceramicWhite, 5.22, 1.682, 5.22); // Serving bowl inside shelf bay
    (function buildAboveMicroKlapa() {
      const klapaPivot = new THREE.Group();
      klapaPivot.position.set(5.502, 1.848, 5.095); // Top horizontal hinge line!
      worldGroup.add(klapaPivot);
      tagColorZone(rbox(0.024, 0.212, 0.584, 0.006, MAT.kitchenMainCab, 0.010, -0.103, 0, klapaPivot), 'kitchenMainCab');

      // Dual inner lift-mechanism side housings + dynamic gas-strut arms on North & South walls
      const strutArms = [];
      for (const sz of [4.832, 5.358]) {
        rbox(0.088, 0.036, 0.012, 0.003, MAT.brushedNickel, 5.385, 1.735, sz);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 0.009, 0.008), wireRackMat);
        arm.position.set(5.45, 1.744, sz);
        worldGroup.add(arm);
        strutArms.push({ arm, sz });
        // Small inner door bracket on back of flap
        kBox(0.010, 0.024, 0.012, MAT.brushedNickel, -0.003, -0.095, sz - 5.095, klapaPivot);
      }

      function updateKlapa(p) {
        const ang = 1.68 * smoothStep01(p); // Lifts smoothly ~96° upward & outward!
        klapaPivot.rotation.z = ang;
        const ax = 5.415, ay = 1.735;
        const bx = 5.502 + (-0.003) * Math.cos(ang) - (-0.095) * Math.sin(ang);
        const by = 1.848 + (-0.003) * Math.sin(ang) + (-0.095) * Math.cos(ang);
        const len = Math.max(0.04, Math.hypot(bx - ax, by - ay));
        const rot = Math.atan2(by - ay, bx - ax);
        for (let i = 0; i < strutArms.length; i++) {
          const sa = strutArms[i].arm;
          sa.position.set((ax + bx) * 0.5, (ay + by) * 0.5, strutArms[i].sz);
          sa.scale.x = len;
          sa.rotation.z = rot;
        }
      }
      updateKlapa(0);

      const klapaItem = {
        kind: 'hinged',
        label: 'קלפה מעל המיקרוגל',
        target: 0,
        progress: 0,
        speed: 1.75,
        apply: updateKlapa
      };
      tagKitchenHit(klapaPivot, klapaItem);
      animatedItems.push(klapaItem);
    })();

    // 5) Uppermost Cashmere Touch Cabinet (Y = 1.860 .. 2.520 — flush top, bottom & internal shelf with Above-Fridge Cabinet!)
    addHollowCarcass(4.91, 5.49, 1.860, 2.520, 4.81, 5.38, carcassInMat, '+x', [2.19]);
    addHingedDoor({
      frontX: 5.512, cy: 2.190, cz: 5.095, thick: 0.024, h: 0.655, w: 0.584,
      mat: MAT.kitchenMainCab, hingeSide: 'south', label: 'ארון עליון מעל הקלפה', colorZone: 'kitchenMainCab'
    });

    // =========================================================================
    // C. Sink Counter Run (Z = 1.95 .. 4.79 = 284 cm):
    //    South 60 (2 drawers + inner) | 100 Sink (2 doors) | 60 Silver Dishwasher | North 60 (2 drawers + inner)
    // =========================================================================
    kBox(0.54, 0.10, 0.64, plinthMat, 5.17, 0.05, 2.27); // North plinth (Z=1.95..2.59)
    kBox(0.54, 0.10, 1.60, plinthMat, 5.17, 0.05, 3.99); // Sink + South plinth (Z=3.19..4.79)
    tagColorZone(rbox(0.024, 0.752, 0.028, 0.003, MAT.kitchenMainCab, 5.495, 0.481, 1.965), 'kitchenMainCab'); // 3cm North wall filler
    // Continuous recessed G-rail channel strip under countertop (Y = 0.862..0.882) on drawer & sink modules
    kBox(0.026, 0.022, 0.61, gRailMat, 5.475, 0.870, 2.285);
    kBox(0.026, 0.022, 1.60, gRailMat, 5.475, 0.870, 3.99);

    // 1) South 60cm 2-Drawer Unit (Z = 4.19 .. 4.79) — Upper drawer has nested internal drawer!
    addHollowCarcass(4.91, 5.48, 0.10, 0.865, 4.19, 4.79, carcassInMat, '+x', []);
    addPullOutDrawer({
      frontX: 5.495, cy: 0.286, cz: 4.49, frontH: 0.362, frontW: 0.590,
      pullDir: 1, pullDist: 0.48, hasGalleryRails: true, hasInnerDrawer: false,
      label: 'מגירה תחתונה (משמאל לכיור)',
      populateFn(grp, cx, y, cz) {
        addCookingPot(grp, cx + 0.04, y, cz - 0.11, 0.105, 0.13);
        addCookingPot(grp, cx - 0.06, y, cz + 0.12, 0.085, 0.10);
      }
    });
    addPullOutDrawer({
      frontX: 5.495, cy: 0.676, cz: 4.49, frontH: 0.362, frontW: 0.590,
      pullDir: 1, pullDist: 0.48, hasGalleryRails: true, hasInnerDrawer: true,
      label: 'מגירה עליונה משמאל לכיור (כולל מגירה פנימית)',
      populateFn(grp, cx, y, cz) {
        addPlatesStack(grp, cx + 0.08, y, cz - 0.12, 0.105, 5);
        addPlatesStack(grp, cx + 0.08, y, cz + 0.12, 0.085, 4);
      }
    });

    // 2) 100cm 2-Door Under-Sink Cabinet (Z = 3.19 .. 4.19, skipTop=true so recessed sink bowl is visible inside!)
    addHollowCarcass(4.91, 5.48, 0.10, 0.865, 3.19, 4.19, carcassInMat, '+x', [], { skipTop: true });
    // Under-sink plumbing (siphon P-trap + hot/cold angle valves on back wall) & dual waste/recycling bins!
    cyl(0.022, 0.022, 0.16, 12, MAT.aluGraphite, 5.25, 0.61, 3.69); // Drain tailpiece below sink strainer
    cyl(0.024, 0.024, 0.26, 12, MAT.aluGraphite, 5.10, 0.53, 3.69).rotation.z = Math.PI / 2; // Horizontal waste arm to wall
    for (const vz of [3.58, 3.80]) {
      cyl(0.014, 0.014, 0.045, 12, MAT.brushedNickel, 4.945, 0.56, vz).rotation.z = Math.PI / 2; // Hot/cold wall valves
    }
    rbox(0.34, 0.34, 0.28, 0.012, drawerMetalMat, 5.22, 0.29, 3.48); // Grey waste bin
    rbox(0.34, 0.34, 0.28, 0.012, foodGreenMat,   5.22, 0.29, 3.80); // Green recycling bin
    cyl(0.032, 0.036, 0.20, 12, foodBlueMat, 5.18, 0.22, 4.04);      // Detergent bottle
    addHingedDoor({ frontX: 5.495, cy: 0.481, cz: 3.44, thick: 0.024, h: 0.752, w: 0.490, mat: MAT.kitchenMainCab, hingeSide: 'north', label: 'דלת ימין מתחת לכיור', colorZone: 'kitchenMainCab' });
    addHingedDoor({ frontX: 5.495, cy: 0.481, cz: 3.94, thick: 0.024, h: 0.752, w: 0.490, mat: MAT.kitchenMainCab, hingeSide: 'south', label: 'דלת שמאל מתחת לכיור', colorZone: 'kitchenMainCab' });

    // 3) 60cm Built-Under Silver/Stainless Dishwasher (Z = 2.59 .. 3.19 — with Opposite-Drawer Collision Bounce!)
    let dishwasherItem = null;
    (function buildInteractiveDishwasher() {
      kBox(0.030, 0.098, 0.592, MAT.aluGraphite, 5.455, 0.049, 2.89);   // Recessed dark toe-kick
      kBox(0.012, 0.008, 0.588, MAT.brushedNickel, 5.474, 0.100, 2.89); // Drip trim strip
      // Hollow stainless-steel dishwasher tub (X = 4.93..5.475, Y = 0.108..0.876, Z = 2.595..3.185)
      addHollowCarcass(4.93, 5.475, 0.108, 0.876, 2.595, 3.185, tubSteelMat, '+x', [], { wallT: 0.014 });
      // Bottom filter & S-spray arm
      cyl(0.048, 0.048, 0.012, 18, wireRackMat, 5.20, 0.128, 2.89);
      rbox(0.035, 0.010, 0.42, 0.004, wireRackMat, 5.20, 0.145, 2.89).rotation.y = 0.35;

      // Sliding Lower Dish Rack (plates + cutlery basket)
      const lowerRackGrp = new THREE.Group();
      worldGroup.add(lowerRackGrp);
      for (const rz of [2.64, 3.14]) {
        kBox(0.46, 0.010, 0.010, wireRackMat, 5.21, 0.22, rz, lowerRackGrp);
        kBox(0.46, 0.008, 0.008, wireRackMat, 5.21, 0.30, rz, lowerRackGrp);
      }
      for (let rx = 5.00; rx <= 5.42; rx += 0.07) {
        kBox(0.006, 0.006, 0.50, wireRackMat, rx, 0.22, 2.89, lowerRackGrp);
      }
      for (let pi = 0; pi < 6; pi++) {
        const pl = cyl(0.11, 0.11, 0.010, 20, MAT.ceramicWhite, 5.05 + pi * 0.055, 0.31, 2.79, lowerRackGrp);
        pl.rotation.z = Math.PI / 2 - 0.12;
      }
      rbox(0.14, 0.11, 0.14, 0.006, MAT.aluGraphite, 5.33, 0.275, 3.04, lowerRackGrp); // Cutlery basket

      // Upper Cup & Glass Rack (Y = 0.56)
      for (const rz of [2.64, 3.14]) {
        kBox(0.45, 0.010, 0.010, wireRackMat, 5.20, 0.55, rz);
        kBox(0.45, 0.008, 0.008, wireRackMat, 5.20, 0.62, rz);
      }
      for (let rx = 5.00; rx <= 5.40; rx += 0.08) {
        kBox(0.006, 0.006, 0.50, wireRackMat, rx, 0.55, 2.89);
      }
      for (const gz of [2.73, 2.89, 3.05]) {
        cyl(0.032, 0.036, 0.085, 14, MAT.ceramicWhite, 5.14, 0.60, gz);
        cyl(0.030, 0.026, 0.095, 14, glassShelfMat, 5.30, 0.605, gz);
      }

      // Bottom-Hinged Drop-Down Silver Dishwasher Door (pivot at X = 5.483, Y = 0.107, Z = 2.89)
      const dwPivot = new THREE.Group();
      dwPivot.position.set(5.483, 0.107, 2.89);
      worldGroup.add(dwPivot);

      rbox(0.024, 0.630, 0.586, 0.005, MAT.fridgeSilver, 0.012, 0.315, 0, dwPivot); // Main silver door (local Y=0..0.630)
      kBox(0.026, 0.006, 0.584, MAT.aluGraphite, 0.013, 0.633, 0, dwPivot);         // Seam groove
      rbox(0.024, 0.128, 0.586, 0.005, MAT.fridgeSilver, 0.012, 0.701, 0, dwPivot); // Upper control fascia (local Y=0.637..0.765)
      rbox(0.014, 0.030, 0.220, 0.004, MAT.aluGraphite, 0.020, 0.665, 0, dwPivot);  // Recessed pocket grip handle
      kBox(0.016, 0.006, 0.220, MAT.brushedNickel, 0.022, 0.681, 0, dwPivot);       // Handle top lip
      rbox(0.008, 0.030, 0.135, 0.003, MAT.ovenGlass, 0.023, 0.729, 0, dwPivot);    // Black digital cycle display
      kBox(0.010, 0.010, 0.036, MAT.lampGlow, 0.025, 0.729, 0, dwPivot);            // Timer readout glow
      for (const bz of [-0.23, -0.20, 0.20, 0.23]) {
        cyl(0.005, 0.005, 0.008, 10, MAT.brushedNickel, 0.023, 0.729, bz, dwPivot).rotation.z = Math.PI / 2;
      }
      // Inner stainless-steel door liner & detergent dispenser visible when door tilts down!
      kBox(0.008, 0.735, 0.560, tubSteelMat, -0.003, 0.380, 0, dwPivot);
      rbox(0.014, 0.11, 0.16, 0.004, MAT.aluGraphite, -0.008, 0.48, 0.05, dwPivot);

      const MAX_DW_ANGLE = 1.466; // 84° full drop-down opening
      dishwasherItem = {
        kind: 'dishwasher',
        label: 'מדיח כלים',
        target: 0,
        progress: 0,
        bounce: null, // { phase: 'opening'|'hold'|'closing', maxU, holdT, blocker }
        speed: 1.55,
        apply(p) {
          const ep = smoothStep01(p);
          dwPivot.rotation.z = -MAX_DW_ANGLE * ep;
          // Slide lower dish rack smoothly forward slightly only when past 70% open!
          const rackSlide = Math.max(0, (ep - 0.70) / 0.30) * 0.16;
          lowerRackGrp.position.x = rackSlide;
        }
      };
      tagKitchenHit(dwPivot, dishwasherItem);
      animatedItems.push(dishwasherItem);
    })();

    // 4) North 60cm 2-Drawer Unit (Z = 1.98 .. 2.59) — Upper drawer has nested internal drawer!
    addHollowCarcass(4.91, 5.48, 0.10, 0.865, 1.98, 2.59, carcassInMat, '+x', []);
    addPullOutDrawer({
      frontX: 5.495, cy: 0.286, cz: 2.285, frontH: 0.362, frontW: 0.596,
      pullDir: 1, pullDist: 0.48, hasGalleryRails: true, hasInnerDrawer: false,
      label: 'מגירה תחתונה (מימין למדיח)',
      populateFn(grp, cx, y, cz) {
        rbox(0.24, 0.10, 0.24, 0.015, MAT.ceramicWhite, cx + 0.04, y + 0.05, cz - 0.11, grp);
        rbox(0.20, 0.09, 0.20, 0.015, foodBlueMat, cx + 0.04, y + 0.045, cz + 0.13, grp);
      }
    });
    addPullOutDrawer({
      frontX: 5.495, cy: 0.676, cz: 2.285, frontH: 0.362, frontW: 0.596,
      pullDir: 1, pullDist: 0.48, hasGalleryRails: true, hasInnerDrawer: true,
      label: 'מגירה עליונה מימין למדיח (כולל מגירה פנימית)',
      populateFn(grp, cx, y, cz) {
        addPlatesStack(grp, cx + 0.08, y, cz - 0.12, 0.09, 4);
        cyl(0.065, 0.050, 0.065, 16, MAT.ceramicWhite, cx + 0.08, y + 0.035, cz + 0.12, grp);
      }
    });

    // Unified Taj Mahal Quartzite Countertop WITH true 38×60cm Cutout Opening (X = 5.06..5.44, Z = 3.39..3.99) + Backsplashes!
    addTajSlab(0.635,  0.022, 1.44, 5.215,   0.891, 2.67); // North countertop section (Z = 1.95..3.39)
    addTajSlab(0.635,  0.022, 0.80, 5.215,   0.891, 4.39); // South countertop section (Z = 3.99..4.79)
    addTajSlab(0.1625, 0.022, 0.60, 4.97875, 0.891, 3.69); // Back faucet stone bridge (X = 4.8975..5.06)
    addTajSlab(0.0925, 0.022, 0.60, 5.48625, 0.891, 3.69); // Front stone apron strip (X = 5.44..5.5325)
    addTajSlab(0.018, 0.65, 2.84, 4.91, 1.225, 3.37);
    addTajSlab(0.62, 0.65, 0.018, 5.21, 1.225, 1.96);      // North window-wall stone cladding
    addTajSlab(0.624, 0.65, 0.016, 5.212, 1.225, 4.782);   // South stone cladding on Oven/Microwave cabinet side!

    // Honed Taj Mahal stone cutout rim thickness around opening (Y = 0.880..0.902)
    const stoneRimMat = new THREE.MeshStandardMaterial({ color: 0xd5cdbe, roughness: 0.34, envMapIntensity: 0.25 });
    kBox(0.008, 0.022, 0.604, stoneRimMat, 5.060, 0.891, 3.69);
    kBox(0.008, 0.022, 0.604, stoneRimMat, 5.440, 0.891, 3.69);
    kBox(0.388, 0.022, 0.008, stoneRimMat, 5.250, 0.891, 3.39);
    kBox(0.388, 0.022, 0.008, stoneRimMat, 5.250, 0.891, 3.99);

    // True 21cm-Deep 3D Recessed White Granite Undermount Sink (X = 5.06..5.44, Z = 3.39..3.99, Y = 0.692..0.880!)
    (function buildRecessedKitchenSink() {
      const wc = makeCanvas(128, 128);
      const wctx = wc.getContext('2d');
      const vGrad = wctx.createLinearGradient(0, 0, 0, 128);
      vGrad.addColorStop(0.00, '#beb8ad');
      vGrad.addColorStop(0.14, '#dfdbd2');
      vGrad.addColorStop(0.55, '#ece9e2');
      vGrad.addColorStop(0.88, '#e2ded5');
      vGrad.addColorStop(1.00, '#ccc7bc');
      wctx.fillStyle = vGrad;
      wctx.fillRect(0, 0, 128, 128);
      const hGrad = wctx.createLinearGradient(0, 0, 128, 0);
      hGrad.addColorStop(0.00, 'rgba(70,64,56,0.16)');
      hGrad.addColorStop(0.14, 'rgba(70,64,56,0.00)');
      hGrad.addColorStop(0.86, 'rgba(70,64,56,0.00)');
      hGrad.addColorStop(1.00, 'rgba(70,64,56,0.16)');
      wctx.fillStyle = hGrad;
      wctx.fillRect(0, 0, 128, 128);
      const wallTex = new THREE.CanvasTexture(wc);
      wallTex.colorSpace = THREE.SRGBColorSpace;
      const sinkWallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.32, envMapIntensity: 0.22 });

      const fc = makeCanvas(256, 256);
      const fctx = fc.getContext('2d');
      fctx.fillStyle = '#eeece6';
      fctx.fillRect(0, 0, 256, 256);
      const rGrad = fctx.createRadialGradient(128, 128, 18, 128, 128, 175);
      rGrad.addColorStop(0.0, 'rgba(255,255,255,0.22)');
      rGrad.addColorStop(0.68, 'rgba(210,204,194,0.10)');
      rGrad.addColorStop(1.0, 'rgba(135,128,116,0.34)');
      fctx.fillStyle = rGrad;
      fctx.fillRect(0, 0, 256, 256);
      fctx.strokeStyle = 'rgba(150,144,134,0.22)';
      fctx.lineWidth = 2;
      for (const [x0, y0] of [[14, 14], [242, 14], [14, 242], [242, 242]]) {
        fctx.beginPath();
        fctx.moveTo(x0, y0);
        fctx.lineTo(128, 128);
        fctx.stroke();
      }
      const floorTex = new THREE.CanvasTexture(fc);
      floorTex.colorSpace = THREE.SRGBColorSpace;
      const sinkFloorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.30, envMapIntensity: 0.24 });

      kBox(0.012, 0.190, 0.604, sinkWallMat, 5.056, 0.787, 3.69);
      kBox(0.012, 0.190, 0.604, sinkWallMat, 5.444, 0.787, 3.69);
      kBox(0.396, 0.190, 0.012, sinkWallMat, 5.250, 0.787, 3.386);
      kBox(0.396, 0.190, 0.012, sinkWallMat, 5.250, 0.787, 3.994);
      kBox(0.396, 0.014, 0.608, sinkFloorMat, 5.250, 0.692, 3.69);

      cyl(0.044, 0.042, 0.005, 24, MAT.kitchenFaucetSteel, 5.250, 0.699, 3.69);
      cyl(0.033, 0.030, 0.006, 22, MAT.matteBlack,         5.250, 0.700, 3.69);
      cyl(0.026, 0.024, 0.007, 20, MAT.brushedNickel,      5.250, 0.701, 3.69);
      cyl(0.005, 0.005, 0.012, 10, MAT.kitchenFaucetSteel, 5.250, 0.704, 3.69);
      rbox(0.006, 0.022, 0.056, 0.003, MAT.brushedNickel, 5.063, 0.832, 3.69);
      kBox(0.007, 0.007, 0.036, MAT.matteBlack, 5.064, 0.832, 3.69);
    })();

    // Darker Silver MILAN Pull-Out Faucet (centered on 100cm sink cabinet Z = 3.69!)
    cyl(0.024, 0.026, 0.035, 18, MAT.kitchenFaucetSteel, 4.99, 0.916, 3.69);
    const faucetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.99, 0.92, 3.69),
      new THREE.Vector3(4.99, 1.14, 3.69),
      new THREE.Vector3(5.05, 1.25, 3.69),
      new THREE.Vector3(5.16, 1.24, 3.69),
      new THREE.Vector3(5.21, 1.14, 3.69),
      new THREE.Vector3(5.21, 1.07, 3.69)
    ]);
    const faucetMesh = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 28, 0.013, 14, false), MAT.kitchenFaucetSteel);
    faucetMesh.castShadow = true;
    worldGroup.add(faucetMesh);
    cyl(0.015, 0.014, 0.04, 14, MAT.kitchenFaucetSteel, 5.21, 1.055, 3.69);
    cyl(0.005, 0.005, 0.09, 10, MAT.kitchenFaucetSteel, 4.99, 0.98, 3.745);

    // =========================================================================
    // D. Upper Dark-Brown Wood Wall Cabinets (castShadow=false on ALL parts!)
    //    - South 3-Door Cabinet (Z = 3.19..4.79, H = 96cm -> 3 internal shelves!)
    //    - North 2-Door Cabinet (Z = 1.98..3.18, H = 60cm above Open Shelf -> 1 internal shelf!)
    // =========================================================================
    addHollowCarcass(4.90, 5.25, 1.55, 2.51, 3.19, 4.785, MAT.kitchenDarkOak, '+x', [1.79, 2.03, 2.27], { noShadow: true });
    addPlatesStack(worldGroup, 5.08, 1.57, 3.55, 0.095, 5);
    addPlatesStack(worldGroup, 5.08, 1.57, 4.35, 0.105, 4);
    for (const gz of [3.45, 3.62, 4.00, 4.16]) {
      const gl = cyl(0.030, 0.025, 0.095, 14, glassShelfMat, 5.10, 1.85, gz);
      gl.castShadow = false;
    }
    for (const [cz, cw, hSide] of [[3.45, 0.525, 'north'], [3.985, 0.525, 'south'], [4.52, 0.525, 'south']]) {
      addHingedDoor({
        frontX: 5.26, cy: 2.03, cz, thick: 0.022, h: 0.96, w: cw,
        mat: MAT.kitchenDarkOak, hingeSide: hSide, noShadow: true, label: 'ארון מטבח עליון', colorZone: 'kitchenUpper'
      });
    }

    addHollowCarcass(4.90, 5.25, 1.91, 2.51, 1.98, 3.175, MAT.kitchenDarkOak, '+x', [2.20], { noShadow: true });
    for (const [cz, hSide] of [[2.275, 'north'], [2.875, 'south']]) {
      addHingedDoor({
        frontX: 5.26, cy: 2.21, cz, thick: 0.022, h: 0.60, w: 0.59,
        mat: MAT.kitchenDarkOak, hingeSide: hSide, noShadow: true, label: 'ארון מטבח עליון', colorZone: 'kitchenUpper'
      });
    }
    const uShelf = tagColorZone(rbox(0.37, 0.025, 1.20, 0.005, MAT.kitchenDarkOak, 5.085, 1.562, 2.575), 'kitchenUpper'); uShelf.castShadow = false;
    const uSide = tagColorZone(rbox(0.022, 0.35, 0.37, 0.004, MAT.kitchenDarkOak, 5.085, 1.73, 1.98), 'kitchenUpper'); uSide.castShadow = false;
    const uBack = tagColorZone(kBox(0.02, 0.35, 1.20, MAT.kitchenDarkOak, 4.915, 1.73, 2.575, worldGroup, true), 'kitchenUpper');
    addShelfPottedPlant(5.10, 1.575, 2.30, 0.94);
    makeVase([[0, 0], [0.032, 0], [0.038, 0.05], [0.030, 0.09]], MAT.ceramicWhite, 5.12, 1.575, 2.82);
    makeVase([[0, 0], [0.028, 0], [0.034, 0.04], [0.026, 0.08]], MAT.cabinetCashmere, 5.12, 1.575, 2.95);
    kBox(0.02, 0.012, 2.78, MAT.lampGlow, 5.18, 1.545, 3.37, worldGroup, true);

    // =========================================================================
    // E. Kitchen Island (318×100 cm: X = 6.60..7.60, Z = 2.23..5.41!)
    //    - Inner Side (X = 6.60, facing -X): 5cm filler + 40 Cargo + 90 Cooktop (2) + 80 Middle (3) + 80 South (2 deep drawers)
    //    - Outer Side (X = 7.60, facing +X): 5cm filler + 100cm 2-Door Cabinet (2 shelves!) + 190cm Oak Knee Recess
    // =========================================================================
    kBox(0.58, 0.10, 2.94, plinthMat, 6.92, 0.05, 3.70);
    kBox(0.92, 0.10, 1.04, plinthMat, 7.10, 0.05, 2.75);
    kBox(0.026, 0.022, 2.90, gRailMat, 6.628, 0.870, 3.73); // Inner G-rail shadow channel under island stone
    tagColorZone(rbox(0.024, 0.752, 0.046, 0.003, MAT.kitchenIslandCab, 6.608, 0.481, 2.255), 'kitchenIslandCab'); // 5cm North filler

    // Hollow inner carcasses for the 4 island modules (X = 6.62..7.22, open toward '-x'!)
    addHollowCarcass(6.62, 7.22, 0.10, 0.865, 2.28, 2.68, carcassInMat, '-x', []);
    addHollowCarcass(6.62, 7.22, 0.10, 0.865, 2.68, 3.58, carcassInMat, '-x', []);
    addHollowCarcass(6.62, 7.22, 0.10, 0.865, 3.58, 4.38, carcassInMat, '-x', []);
    addHollowCarcass(6.62, 7.22, 0.10, 0.865, 4.38, 5.18, carcassInMat, '-x', []);

    // 1) 40cm Full-Height Spice & Bottle Pull-Out Cargo (Z = 2.28..2.68 — overlaps Dishwasher Z=2.59..2.68!)
    addPullOutDrawer({
      frontX: 6.608, cy: 0.481, cz: 2.48, frontH: 0.752, frontW: 0.390,
      pullDir: -1, pullDist: 0.47, isCargo40: true, overlapsDishwasher: true,
      label: 'יחידת בקבוקים ותבלינים נשלפת (40 ס"מ)'
    });

    // 2) 90cm Cooktop 2-Drawer Unit (Z = 2.68..3.58 — DIRECTLY OPPOSITE DISHWASHER Z=2.59..3.19!)
    addPullOutDrawer({
      frontX: 6.608, cy: 0.286, cz: 3.13, frontH: 0.362, frontW: 0.890,
      pullDir: -1, pullDist: 0.47, hasGalleryRails: true, overlapsDishwasher: true,
      label: 'מגירת סירים תחתונה באי (מול המדיח)',
      populateFn(grp, cx, y, cz) {
        addCookingPot(grp, cx - 0.04, y, cz - 0.20, 0.12, 0.14);
        addCookingPot(grp, cx - 0.02, y, cz + 0.18, 0.10, 0.11);
      }
    });
    addPullOutDrawer({
      frontX: 6.608, cy: 0.676, cz: 3.13, frontH: 0.362, frontW: 0.890,
      pullDir: -1, pullDist: 0.47, hasGalleryRails: true, overlapsDishwasher: true,
      label: 'מגירה עליונה מתחת לכיריים (מול המדיח)',
      populateFn(grp, cx, y, cz) {
        cyl(0.125, 0.115, 0.045, 20, MAT.matteBlack, cx - 0.04, y + 0.025, cz - 0.16, grp); // Frying pan
        kBox(0.03, 0.012, 0.18, MAT.matteBlack, cx - 0.04, y + 0.04, cz + 0.02, grp);
        addPlatesStack(grp, cx - 0.05, y, cz + 0.22, 0.095, 4);
      }
    });

    // 3) Middle 80cm 3-Drawer Unit (Z = 3.58..4.38: Bottom tall + Middle half-height + Top Cutlery!)
    addPullOutDrawer({
      frontX: 6.608, cy: 0.286, cz: 3.98, frontH: 0.362, frontW: 0.790,
      pullDir: -1, pullDist: 0.47, hasGalleryRails: true,
      label: 'מגירה תחתונה מרכזית באי',
      populateFn(grp, cx, y, cz) {
        cyl(0.11, 0.08, 0.10, 18, MAT.ceramicWhite, cx - 0.04, y + 0.05, cz - 0.16, grp);
        rbox(0.22, 0.09, 0.22, 0.012, foodGreenMat, cx - 0.04, y + 0.045, cz + 0.16, grp);
      }
    });
    addPullOutDrawer({
      frontX: 6.608, cy: 0.581, cz: 3.98, frontH: 0.172, frontW: 0.790,
      pullDir: -1, pullDist: 0.47, hasGalleryRails: false,
      label: 'מגירת ביניים באי',
      populateFn(grp, cx, y, cz) {
        addPlatesStack(grp, cx - 0.05, y, cz - 0.18, 0.085, 3);
        addPlatesStack(grp, cx - 0.05, y, cz + 0.16, 0.085, 3);
      }
    });
    addPullOutDrawer({
      frontX: 6.608, cy: 0.771, cz: 3.98, frontH: 0.172, frontW: 0.790,
      pullDir: -1, pullDist: 0.47, isCutlery: true,
      label: 'מגירת סכו"ם עליונה באי'
    });

    // 4) South 80cm 2-Drawer Unit (Z = 4.38..5.18 — Both are regular deep drawers with gallery rods per signed plan!)
    addPullOutDrawer({
      frontX: 6.608, cy: 0.286, cz: 4.78, frontH: 0.362, frontW: 0.790,
      pullDir: -1, pullDist: 0.47, hasGalleryRails: true,
      label: 'מגירה תחתונה דרומית באי',
      populateFn(grp, cx, y, cz) {
        addCookingPot(grp, cx - 0.04, y, cz - 0.16, 0.105, 0.12);
        rbox(0.22, 0.10, 0.24, 0.015, MAT.ceramicWhite, cx - 0.04, y + 0.05, cz + 0.16, grp);
      }
    });
    addPullOutDrawer({
      frontX: 6.608, cy: 0.676, cz: 4.78, frontH: 0.362, frontW: 0.790,
      pullDir: -1, pullDist: 0.47, hasGalleryRails: true, hasInnerDrawer: false,
      label: 'מגירה עליונה דרומית באי',
      populateFn(grp, cx, y, cz) {
        addPlatesStack(grp, cx - 0.06, y, cz - 0.16, 0.105, 4);
        addPlatesStack(grp, cx - 0.06, y, cz + 0.16, 0.105, 4);
      }
    });

    // Outer Island North End: 100cm 2-Door Cashmere Cabinet (Z = 2.28..3.28, 2 internal shelves per Page 4!)
    addHollowCarcass(7.23, 7.575, 0.10, 0.875, 2.28, 3.27, carcassInMat, '+x', [0.355, 0.615]);
    addPlatesStack(worldGroup, 7.40, 0.12, 2.55, 0.10, 4);
    addPlatesStack(worldGroup, 7.40, 0.375, 2.95, 0.09, 4);
    tagColorZone(rbox(0.024, 0.765, 0.046, 0.003, MAT.kitchenIslandCab, 7.588, 0.488, 2.255), 'kitchenIslandCab'); // 5cm filler
    addHingedDoor({ frontX: 7.588, cy: 0.488, cz: 2.53, thick: 0.024, h: 0.765, w: 0.490, mat: MAT.kitchenIslandCab, hingeSide: 'north', label: 'ארון אי חיצוני (דלת שמאל)', colorZone: 'kitchenIslandCab' });
    addHingedDoor({ frontX: 7.588, cy: 0.488, cz: 3.03, thick: 0.024, h: 0.765, w: 0.490, mat: MAT.kitchenIslandCab, hingeSide: 'south', label: 'ארון אי חיצוני (דלת ימין)', colorZone: 'kitchenIslandCab' });
    tagColorZone(rbox(0.35, 0.78, 0.022, 0.004, MAT.kitchenIslandCab, 7.415, 0.49, 3.272), 'kitchenIslandCab');    // Return side into seating recess

    // Outer Island Seating Knee-Space Recess (Z = 3.28..5.18 = 190cm) in Lighter Warm Natural Oak + South Side Panel
    tagColorZone(rbox(0.032, 0.87, 1.90, 0.006, MAT.islandSeatingWood, 7.24, 0.44, 4.23), 'islandSeating');
    tagColorZone(rbox(0.65, 0.78, 0.024, 0.005, MAT.kitchenIslandCab, 6.925, 0.49, 5.178), 'kitchenIslandCab');

    // Unified Taj Mahal 12mm Island Countertop + North Column Cladding (100% flush at X=6.60..7.60, cx=7.10!)
    addTajSlab(1.00, 0.024, 3.18, 7.10, 0.892, 3.82);
    addTajSlab(1.00, 0.65, 0.018, 7.10, 1.225, 2.24);

    // Sculpted ceramic fruit bowl + fresh apples/lemons on Island
    makeVase([[0, 0], [0.07, 0], [0.145, 0.045], [0.16, 0.085], [0.148, 0.085], [0.06, 0.015]], MAT.ceramicWhite, 7.08, 0.905, 4.35);
    const fruitCols = [0xc8523b, 0xe3b842, 0x7ea346, 0xd46a43];
    for (let f = 0; f < 4; f++) {
      const fr = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), new THREE.MeshStandardMaterial({ color: fruitCols[f], roughness: 0.35 }));
      fr.position.set(7.08 + Math.cos(f * 1.6) * 0.048, 0.945, 4.35 + Math.sin(f * 1.6) * 0.048);
      worldGroup.add(fr);
    }

    // 75cm Flush Black Induction Cooktop centered over the 90cm Island Drawer Unit (Z = 3.13!)
    rbox(0.52, 0.008, 0.76, 0.004, MAT.ovenGlass, 6.96, 0.906, 3.13);
    for (const [bx, bz, br] of [[6.84, 2.94, 0.08], [7.08, 2.94, 0.07], [6.84, 3.31, 0.07], [7.08, 3.31, 0.09]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(br - 0.008, br, 24), MAT.brushedNickel);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(bx, 0.912, bz);
      worldGroup.add(ring);
    }

    // 4 Light Designer Barstools (passable!)
    const curvedBackGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.14, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72);
    function addBarstool(x, z, rotY) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      addContactShadow(x, z, 0.52, 0.52, 0.36);

      for (const lx of [-0.165, 0.165]) {
        for (const lz of [-0.155, 0.155]) {
          const leg = cyl(0.014, 0.011, 0.64, 12, MAT.lightNaturalOak, lx, 0.32, lz, g);
          leg.rotation.z = lx > 0 ? 0.045 : -0.045;
          leg.rotation.x = lz > 0 ? -0.045 : 0.045;
        }
      }
      for (const lx of [-0.165, 0.165]) {
        const up = cyl(0.012, 0.014, 0.22, 12, MAT.lightNaturalOak, lx, 0.74, 0.16, g);
        up.rotation.x = 0.08;
      }
      cyl(0.008, 0.008, 0.34, 10, MAT.brushedNickel, 0, 0.22, -0.165, g).rotation.z = Math.PI / 2;
      cyl(0.008, 0.008, 0.32, 10, MAT.lightNaturalOak, -0.17, 0.22, 0, g).rotation.x = Math.PI / 2;
      cyl(0.008, 0.008, 0.32, 10, MAT.lightNaturalOak, 0.17, 0.22, 0, g).rotation.x = Math.PI / 2;

      rbox(0.38, 0.025, 0.36, 0.012, MAT.lightNaturalOak, 0, 0.635, 0, g);
      pillow(0.39, 0.055, 0.37, MAT.boucleCream, 0, 0.66, 0, g, 0.85);
      for (const dr of [-0.012, 0, 0.012]) {
        const bk = new THREE.Mesh(curvedBackGeo, dr === 0.012 ? MAT.lightNaturalOak : MAT.boucleCream);
        bk.scale.set(1 + dr * 3, 1, 0.92 + dr * 3);
        bk.position.set(0, 0.81, -0.01);
        bk.castShadow = true;
        g.add(bk);
      }
      g.traverse(o => { if (o.isMesh) o.userData.isPassableChair = true; });
      worldGroup.add(g);
    }
    addBarstool(7.64, 3.62, Math.PI / 2);
    addBarstool(7.64, 4.23, Math.PI / 2);
    addBarstool(7.64, 4.84, Math.PI / 2);
    addBarstool(7.10, 5.48, 0);

    // 3 Sculpted Ceramic Pendant Lamps over Island + Linear Track
    rbox(0.045, 0.035, 2.75, 0.008, MAT.doorInteriorWhite, 5.65, 2.68, 3.50, ceilingGroup);
    for (const pz of [3.10, 3.85, 4.60]) {
      cyl(0.004, 0.004, 0.72, 8, MAT.matteBlack, 7.10, 2.34, pz, ceilingGroup);
      makeVase([[0.01, 0.08], [0.06, 0.07], [0.145, 0.015], [0.15, 0.0], [0.135, 0.0], [0.05, 0.055]], MAT.ceramicWhite, 7.10, 1.94, pz, ceilingGroup);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 16), MAT.lampGlow);
      globe.position.set(7.10, 1.93, pz);
      ceilingGroup.add(globe);
    }

    // =========================================================================
    // F. Interactive Click Controller & Dishwasher <-> Island Drawer Collision Engine
    // =========================================================================
    function handleHit(hitMesh, notifyFn) {
      const item = hitMesh && hitMesh.userData && hitMesh.userData.kitchenItem;
      if (!item) return false;

      // 1. Nested Internal Pull-Out Drawer (מגירה פנימית)
      if (item.kind === 'innerDrawer') {
        if (item.parentOuter && item.parentOuter.target < 0.5) {
          // If outer drawer wasn't open yet, open the outer drawer!
          return handleHit({ userData: { kitchenItem: item.parentOuter } }, notifyFn);
        }
        item.expanded = !item.expanded;
        item.target = item.expanded ? 0.96 : 0.08;
        if (notifyFn) notifyFn(item.expanded ? '🗄️ שולף מגירה פנימית החוצה...' : '🗄️ מחזיר מגירה פנימית פנימה...');
        return true;
      }

      // 2. Dishwasher Click — Check Opposite Island Drawers (Z = 2.28..3.58)!
      if (item.kind === 'dishwasher') {
        if (item.bounce || item.target > 0.5 || item.progress > 0.35) {
          item.bounce = null;
          item.target = 0;
          if (notifyFn) notifyFn('🍽️ סוגר מדיח כלים...');
          return true;
        }
        // Find furthest extended opposite island drawer
        let blocker = null, maxB = 0;
        for (let i = 0; i < oppositeDishwasherDrawers.length; i++) {
          const d = oppositeDishwasherDrawers[i];
          const eff = Math.max(d.progress, d.target);
          if (eff > maxB) { maxB = eff; blocker = d; }
        }
        if (maxB > 0.16) {
          // Compute exact physical contact angle where dishwasher top edge touches open opposite drawer!
          const drawerFrontX = 6.608 - 0.47 * smoothStep01(maxB);
          const ratio = Math.max(0.18, Math.min(0.97, (drawerFrontX - 5.508) / 0.768));
          const hitAngle = Math.asin(ratio);
          const maxU = Math.max(0.24, Math.min(0.86, hitAngle / 1.466));
          item.bounce = { phase: 'opening', maxU, holdT: 0, blocker, notified: false };
          item.target = 0;
          return true;
        }
        item.target = 1;
        if (notifyFn) notifyFn('🍽️ פותח מדיח כלים...');
        return true;
      }

      // 3. Pull-Out Drawer Click (including reverse collision check if Dishwasher is already open!)
      if (item.kind === 'drawer') {
        if (item.bounce || item.target > 0.5) {
          item.bounce = null;
          item.target = 0;
          if (item.innerItem) {
            item.innerItem.expanded = false;
            item.innerItem.target = 0;
          }
          if (notifyFn) notifyFn(`🗄️ סוגר ${item.label}...`);
          return true;
        }
        // If this opposite island drawer is clicked while the Dishwasher is ALREADY open, collide & bounce back!
        if (item.overlapsDishwasher && dishwasherItem && (dishwasherItem.progress > 0.28 || dishwasherItem.target > 0.5)) {
          const dwEff = Math.max(dishwasherItem.progress, dishwasherItem.target);
          const dwTipX = 5.508 + 0.768 * Math.sin(1.466 * smoothStep01(dwEff));
          const availPull = Math.max(0.10, (6.600 - dwTipX));
          const maxU = Math.max(0.22, Math.min(0.86, availPull / item.dist));
          item.bounce = { phase: 'opening', maxU, holdT: 0, notified: false };
          item.target = 0;
          return true;
        }
        item.target = 1;
        if (item.innerItem) {
          item.innerItem.expanded = false;
          item.innerItem.target = 0.54; // Showcase nested internal drawer halfway so both tiers are visible!
        }
        if (notifyFn) notifyFn(`🗄️ פותח ${item.label}...`);
        return true;
      }

      // 4. Standard Hinged Cabinet / Fridge / Oven / Microwave Door
      item.target = item.target > 0.5 ? 0 : 1;
      if (notifyFn) notifyFn(`${item.target > 0.5 ? '🚪 פותח' : '🚪 סוגר'} ${item.label}...`);
      return true;
    }

    function tick(dt, notifyFn) {
      for (let i = 0; i < animatedItems.length; i++) {
        const it = animatedItems[i];
        if (it.bounce) {
          const b = it.bounce;
          if (b.phase === 'opening') {
            it.progress = Math.min(b.maxU, it.progress + dt * 1.55);
            it.apply(it.progress);
            if (it.progress >= b.maxU - 0.001) {
              b.phase = 'hold';
              b.holdT = 0;
              if (b.blocker) { b.blocker.nudgeX = -0.010; b.blocker.apply(b.blocker.progress); }
              if (!b.notified && notifyFn) {
                b.notified = true;
                notifyFn(it.kind === 'dishwasher'
                  ? '⚠️ המדיח פגע במגירה הפתוחה ממול ונסגר חזרה!'
                  : '⚠️ המגירה פגעה בדלת המדיח הפתוחה ונסגרה חזרה!');
              }
            }
          } else if (b.phase === 'hold') {
            b.holdT += dt;
            if (b.holdT >= 0.11) {
              if (b.blocker) { b.blocker.nudgeX = 0; b.blocker.apply(b.blocker.progress); }
              b.phase = 'closing';
            }
          } else {
            it.progress = Math.max(0, it.progress - dt * 1.85);
            it.apply(it.progress);
            if (it.progress <= 0.0005) {
              it.progress = 0;
              it.apply(0);
              it.bounce = null;
            }
          }
          continue;
        }
        if (Math.abs(it.progress - it.target) > 0.0004) {
          const step = dt * (it.speed || 1.8);
          if (it.progress < it.target) it.progress = Math.min(it.target, it.progress + step);
          else it.progress = Math.max(it.target, it.progress - step);
          it.apply(it.progress);
        }
      }
    }

    return {
      hitTargets: kitchenHitTargets,
      items: animatedItems,
      dishwasher: dishwasherItem,
      oppositeDrawers: oppositeDishwasherDrawers,
      handleHit,
      tick
    };
  })();

  // =========================================================================
  // 3. LIVING ROOM: Warm Beige L-Sofa + Plush Beige "American Comfort" Lounge
  //    Armchair + Existing 107×76×47 Coffee Table & 160×40×50 TV Console (aligned at Z = 3.92!)
  // =========================================================================
  (function buildLivingRoom() {
    const tvZ = 3.92;  // Unified center axis for 77" TV, 160cm TV Console, 107cm Coffee Table & Ceiling Light!
    const ctX = 10.95; // Centered between L-Sofa front (9.93) and 40cm TV Console front (11.976)

    // Positioned 28cm closer to the North balcony vitrine (leaving 22cm sheer-curtain clearance & 220cm dining zone!)
    addCollider(8.98, 2.08, 10.68, 5.17);               // L-Chaise Sofa
    addCollider(ctX - 0.39, tvZ - 0.54, ctX + 0.39, tvZ + 0.54); // 107×76cm Coffee Table
    addCollider(11.96, tvZ - 0.81, 12.38, tvZ + 0.81);  // 160×40cm TV Console

    // Dedicated materials matching user's existing Scandinavian Oak & Matte-White Living Set (IMG_6067 & IMG_6068)
    const scandiOakTopMat = new THREE.MeshStandardMaterial({
      map: createWoodGrainHorizontal('#b8956c', 'rgba(72,45,22,0.16)'),
      roughness: 0.42, envMapIntensity: 0.28
    });
    const scandiOakVertMat = new THREE.MeshStandardMaterial({
      map: createWoodGrainVertical('#b49066', 'rgba(72,45,22,0.16)'),
      roughness: 0.44, envMapIntensity: 0.26
    });
    const scandiLegOakMat = new THREE.MeshStandardMaterial({
      map: createWoodGrainVertical('#a67e50', 'rgba(66,38,16,0.18)'),
      roughness: 0.40, envMapIntensity: 0.28
    });
    const scandiDrawerWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf4f4f1, roughness: 0.32, envMapIntensity: 0.30
    });
    // procedural woven rattan/wicker texture for coffee-table storage baskets & tissue box
    const wickerMat = (function() {
      const c = makeCanvas(128, 128);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#b9966b';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 8) {
        for (let x = 0; x < 128; x += 16) {
          const shift = ((y / 8) % 2) * 8;
          ctx.fillStyle = ((x / 16) % 2 === 0) ? '#c7a67c' : '#a68258';
          ctx.fillRect((x + shift) % 128, y, 13, 6);
          ctx.fillStyle = 'rgba(58, 36, 16, 0.28)';
          ctx.fillRect((x + shift) % 128, y + 6, 16, 2);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 2);
      tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, envMapIntensity: 0.16 });
    })();

    // Soft beveled Area Rug (2.10 × 3.50m, centered on living room axis)
    rbox(2.10, 0.014, 3.50, 0.006, MAT.rugLiving, ctX, 0.007, tvZ);

    // Warm Beige Bouclé L-Chaise Designer Sofa (facing East +X toward TV!)
    addContactShadow(9.65, 3.67, 1.65, 3.25, 0.58);
    addContactShadow(10.25, 2.70, 1.10, 1.25, 0.50);
    const sofaGrp = new THREE.Group();
    sofaGrp.position.set(9.45, 0, 3.67);

    rbox(0.96, 0.25, 2.98, 0.045, MAT.sofaBeige, 0, 0.22, 0, sofaGrp, 4);
    rbox(0.22, 0.48, 2.98, 0.055, MAT.sofaBeige, -0.38, 0.54, 0, sofaGrp, 4);
    rbox(0.96, 0.42, 0.20, 0.055, MAT.sofaBeige, 0, 0.45, 1.40, sofaGrp, 4);
    rbox(1.58, 0.42, 0.20, 0.055, MAT.sofaBeige, 0.31, 0.45, -1.40, sofaGrp, 4);
    rbox(0.66, 0.25, 1.04, 0.045, MAT.sofaBeige, 0.78, 0.22, -0.97, sofaGrp, 4);

    for (const cz of [-0.90, 0.0, 0.88]) {
      pillow(0.75, 0.16, 0.88, MAT.sofaBeige, 0.09, 0.41, cz, sofaGrp, 0.9);
      const bk = pillow(0.21, 0.38, 0.86, MAT.sofaBeige, -0.21, 0.63, cz, sofaGrp, 1.05);
      bk.rotation.z = 0.14;
    }
    pillow(0.68, 0.16, 0.94, MAT.sofaBeige, 0.76, 0.41, -0.92, sofaGrp, 0.9);

    // Matching Light Cream & Soft Sand Throw Pillows + Draped Throw Blanket
    const tp1 = pillow(0.14, 0.38, 0.38, MAT.pillowLightCream, -0.06, 0.62, 1.12, sofaGrp, 1.2);
    tp1.rotation.set(0.18, 0.35, 0.22);
    const tp2 = pillow(0.13, 0.34, 0.34, MAT.fabricSand, 0.02, 0.59, 0.96, sofaGrp, 1.15);
    tp2.rotation.set(-0.10, 0.22, 0.28);
    const tp3 = pillow(0.14, 0.40, 0.40, MAT.pillowLightCream, -0.06, 0.62, -1.08, sofaGrp, 1.2);
    tp3.rotation.set(-0.16, -0.32, 0.22);
    const tp4 = pillow(0.13, 0.35, 0.35, MAT.boucleCream, 0.04, 0.58, -0.88, sofaGrp, 1.15);
    tp4.rotation.set(0.12, -0.18, 0.26);
    drapedDuvet(0.56, 0.03, 0.82, 0.16, MAT.pillowLightCream, 0.82, 0.50, -0.94, sofaGrp);

    for (const [lx, lz] of [[-0.42, -1.40], [1.05, -1.40], [-0.42, 1.40], [0.42, 1.40]]) {
      cyl(0.016, 0.011, 0.11, 12, MAT.brushedNickel, lx, 0.055, lz, sofaGrp);
    }
    tagColorZone(sofaGrp, 'livingSofa');
    worldGroup.add(sofaGrp);

    // -----------------------------------------------------------------------
    // A. User's Existing Coffee Table (107 cm length × 76 cm width × 47 cm height incl. legs, IMG_6068)
    //    Centered opposite TV & TV Console at (ctX = 10.95, tvZ = 3.92), symmetrical drawers on BOTH sides!
    // -----------------------------------------------------------------------
    (function buildExistingCoffeeTable() {
      const ctGrp = new THREE.Group();
      ctGrp.position.set(ctX, 0, tvZ);
      addContactShadow(ctX, tvZ, 0.86, 1.18, 0.46);

      // 4 splayed tapered solid-oak legs (Y = 0.00 .. 0.215m)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const leg = cyl(0.021, 0.013, 0.222, 14, scandiLegOakMat, sx * 0.305, 0.110, sz * 0.455, ctGrp);
          leg.rotation.z = -sx * 0.075;
          leg.rotation.x = sz * 0.065;
        }
      }

      // Oak carcass slabs: bottom panel (Y = 0.215..0.237) + top tabletop (Y = 0.442..0.470 -> exact 47.0cm total height!)
      rbox(0.76, 0.022, 1.07, 0.004, scandiOakTopMat, 0, 0.226, 0, ctGrp);
      rbox(0.76, 0.028, 1.07, 0.005, scandiOakTopMat, 0, 0.456, 0, ctGrp);

      // End cheeks (z = ±0.524)
      rbox(0.752, 0.205, 0.020, 0.003, scandiOakVertMat, 0, 0.340, -0.524, ctGrp);
      rbox(0.752, 0.205, 0.020, 0.003, scandiOakVertMat, 0, 0.340,  0.524, ctGrp);

      // Symmetrical Two-Sided Layout (180° rotational symmetry across both long sides, matching IMG_6068!):
      // Facing EITHER side (+X TV side or -X Sofa side), the white drawer is on the left and the open basket bay is on the right!
      for (const sideSign of [-1, 1]) {
        const dzSign = sideSign; // +X side -> drawer at +Z (left when facing -X); -X side -> drawer at -Z (left when facing +X)
        const halfX = sideSign * 0.188;
        const faceX = sideSign * 0.369;
        // Half-depth transverse divider (z = dzSign * 0.130) + oak back behind this side's drawer box
        rbox(0.376, 0.205, 0.020, 0.003, scandiOakVertMat, halfX, 0.340, dzSign * 0.130, ctGrp);
        box(0.016, 0.205, 0.394, scandiOakVertMat, sideSign * 0.008, 0.340, dzSign * 0.327, ctGrp);

        // Matte-white drawer front (37.0cm wide × 20.1cm high) + small brushed-silver cylindrical knob near top-center
        rbox(0.018, 0.201, 0.370, 0.004, scandiDrawerWhiteMat, faceX, 0.340, dzSign * 0.327, ctGrp);
        const stem = cyl(0.0055, 0.0055, 0.018, 12, MAT.brushedNickel, faceX + sideSign * 0.016, 0.398, dzSign * 0.327, ctGrp);
        stem.rotation.z = Math.PI / 2;
        const cap = cyl(0.0095, 0.0095, 0.005, 14, MAT.brushedNickel, faceX + sideSign * 0.026, 0.398, dzSign * 0.327, ctGrp);
        cap.rotation.z = Math.PI / 2;

        // Two neat woven wicker storage baskets with cream fabric liner in the open shelf bay on each side!
        for (const bzRel of [-0.360, -0.055]) {
          const bx = sideSign * 0.195;
          const bz = dzSign * bzRel;
          rbox(0.32, 0.125, 0.255, 0.008, wickerMat, bx, 0.300, bz, ctGrp);
          rbox(0.328, 0.028, 0.263, 0.006, MAT.pillowLightCream, bx, 0.368, bz, ctGrp);
        }
      }

      // Clean tabletop styling inspired by IMG_6068: woven rattan tissue box + warm wood oval tray with amber jar & bud vase
      rbox(0.16, 0.095, 0.24, 0.008, wickerMat, 0.04, 0.518, 0.25, ctGrp); // Woven tissue box
      const tissue = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.065, 7), MAT.ceramicWhite);
      tissue.position.set(0.04, 0.585, 0.25);
      tissue.rotation.set(0.18, 0.4, -0.15);
      ctGrp.add(tissue);

      rbox(0.19, 0.016, 0.30, 0.06, scandiLegOakMat, -0.02, 0.478, -0.12, ctGrp, 4); // Warm wood tray
      const amberGlass = new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.18, metalness: 0.05 });
      cyl(0.038, 0.038, 0.082, 18, amberGlass, -0.02, 0.527, -0.03, ctGrp);           // Amber candle jar
      cyl(0.039, 0.039, 0.010, 18, MAT.brushedNickel, -0.02, 0.572, -0.03, ctGrp);
      makeVase([[0, 0], [0.028, 0], [0.032, 0.07], [0.020, 0.12], [0.024, 0.15]], MAT.ceramicWhite, -0.02, 0.486, -0.19, ctGrp);

      worldGroup.add(ctGrp);
    })();

    // Plush Overstuffed Beige "American Comfort"-Style Recliner Armchair (nudges slightly inward during 10-diner hosting!)
    const armchairCollider = { minX: 10.38, maxX: 11.32, minZ: 5.12, maxZ: 6.00 };
    wallColliders.push(armchairCollider);
    const chair = new THREE.Group();
    chair.position.set(10.85, 0, 5.56);
    chair.rotation.y = -2.42; // Angled invitingly toward the sofa & TV
    addContactShadow(0, 0, 1.02, 1.02, 0.54, chair);
    // Low circular swivel/recliner base + upholstered chassis & padded front footrest apron
    cyl(0.36, 0.38, 0.04, 24, MAT.matteBlack, 0, 0.02, 0, chair);
    rbox(0.84, 0.26, 0.82, 0.06, MAT.livingArmchair, 0, 0.20, -0.02, chair, 4);
    const footRest = pillow(0.60, 0.22, 0.12, MAT.livingArmchair, 0, 0.23, 0.40, chair, 0.95);
    footRest.rotation.x = 0.18;
    const seatC = pillow(0.60, 0.19, 0.64, MAT.livingArmchair, 0, 0.41, 0.05, chair, 1.15);
    seatC.rotation.x = 0.05;
    for (const sx of [-0.36, 0.36]) {
      rbox(0.18, 0.34, 0.78, 0.065, MAT.livingArmchair, sx, 0.36, 0.0, chair, 4);
      const armPad = pillow(0.24, 0.15, 0.76, MAT.livingArmchair, sx * 0.98, 0.55, 0.03, chair, 1.25);
      armPad.rotation.z = sx > 0 ? -0.18 : 0.18;
    }
    const backFrame = rbox(0.72, 0.68, 0.18, 0.065, MAT.livingArmchair, 0, 0.68, -0.31, chair, 4);
    backFrame.rotation.x = -0.24;
    const lumbarP = pillow(0.62, 0.30, 0.20, MAT.livingArmchair, 0, 0.60, -0.20, chair, 1.22);
    lumbarP.rotation.x = -0.24;
    const headP = pillow(0.64, 0.32, 0.22, MAT.livingArmchair, 0, 0.89, -0.28, chair, 1.28);
    headP.rotation.x = -0.20;
    const accP = pillow(0.38, 0.24, 0.12, MAT.pillowLightCream, 0, 0.54, -0.08, chair, 1.15);
    accP.rotation.x = -0.32;
    tagColorZone(chair, 'livingArmchair');
    worldGroup.add(chair);

    // Sculpted Pedestal Side Table beside recliner (glides with recliner during hosting)
    const sideTableGrp = new THREE.Group();
    sideTableGrp.position.set(11.46, 0, 5.82);
    addContactShadow(0, 0, 0.48, 0.48, 0.42, sideTableGrp);
    makeVase([[0, 0], [0.18, 0], [0.14, 0.10], [0.08, 0.24], [0.16, 0.40], [0.21, 0.44], [0, 0.44]], MAT.cabinetCashmere, 0, 0, 0, sideTableGrp);
    worldGroup.add(sideTableGrp);

    window._diningLivingParts = { armchairGrp: chair, sideTableGrp, armchairCollider };

    // -----------------------------------------------------------------------
    // B. User's Existing TV Console (160 cm length × 40 cm depth × 50 cm height, IMG_6067)
    //    Centered directly beneath the 77" TV at (X = 12.176, tvZ = 3.92)!
    // -----------------------------------------------------------------------
    (function buildExistingTvConsole() {
      const tvStand = new THREE.Group();
      tvStand.position.set(12.176, 0, tvZ); // Flush against East TV wall (12.176 + 0.20 = 12.376)
      addContactShadow(12.17, tvZ, 0.48, 1.68, 0.38);

      // 4 angled tapered solid-oak legs (Y = 0.00 .. 0.220m)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const leg = cyl(0.020, 0.012, 0.228, 14, scandiLegOakMat, sx * 0.142, 0.112, sz * 0.70, tvStand);
          leg.rotation.z = -sx * 0.07;
          leg.rotation.x = sz * 0.065;
        }
      }

      // Oak carcass: bottom slab (0.220..0.242) + top slab (0.474..0.500 -> exact 50.0cm height!) + back panel
      rbox(0.40, 0.022, 1.60, 0.004, scandiOakTopMat, 0, 0.231, 0, tvStand);
      rbox(0.40, 0.026, 1.60, 0.005, scandiOakTopMat, 0, 0.487, 0, tvStand);
      box(0.014, 0.232, 1.56, scandiOakVertMat, 0.190, 0.358, 0, tvStand);

      // Outer side panels (z = ±0.790) + 2 inner vertical dividers (z = ±0.255) + center open media shelf (y = 0.358)
      for (const vz of [-0.790, -0.255, 0.255, 0.790]) {
        rbox(0.394, 0.232, 0.018, 0.003, scandiOakVertMat, 0.002, 0.358, vz, tvStand);
      }
      rbox(0.376, 0.016, 0.492, 0.003, scandiOakTopMat, 0.006, 0.358, 0, tvStand);

      // Left & Right Matte-White Drawers (z = ±0.522, each 51.6cm wide) + Brushed-Silver Knob Handles
      for (const dz of [-0.522, 0.522]) {
        rbox(0.018, 0.226, 0.514, 0.004, scandiDrawerWhiteMat, -0.190, 0.358, dz, tvStand);
        const stem = cyl(0.005, 0.005, 0.017, 12, MAT.brushedNickel, -0.205, 0.430, dz, tvStand);
        stem.rotation.z = Math.PI / 2;
        const cap = cyl(0.009, 0.009, 0.005, 14, MAT.brushedNickel, -0.214, 0.430, dz, tvStand);
        cap.rotation.z = Math.PI / 2;
      }

      // Neat books/game cases in the 2-tier center open niche + tasteful top decor from IMG_6067
      for (let gi = 0; gi < 4; gi++) {
        box(0.14, 0.013, 0.19, gi % 2 === 0 ? MAT.ceramicWhite : MAT.aluGraphite, -0.04, 0.373 + gi * 0.014, 0.12, tvStand);
      }
      rbox(0.24, 0.022, 0.34, 0.004, MAT.aluGraphite, -0.02, 0.254, 0.02, tvStand);

      // Miniature wooden digital LED clock block ("13:00") + round oak tray & ceramic bud vase on top
      const clkCanvas = makeCanvas(128, 56);
      const cctx = clkCanvas.getContext('2d');
      cctx.fillStyle = '#9c774d';
      cctx.fillRect(0, 0, 128, 56);
      cctx.font = 'bold 28px monospace';
      cctx.fillStyle = '#ffdf9e';
      cctx.textAlign = 'center';
      cctx.textBaseline = 'middle';
      cctx.fillText('13:00', 64, 29);
      const clkTex = new THREE.CanvasTexture(clkCanvas);
      clkTex.colorSpace = THREE.SRGBColorSpace;
      rbox(0.065, 0.062, 0.145, 0.006, scandiLegOakMat, -0.04, 0.531, 0.22, tvStand);
      const clkFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.132, 0.052),
        new THREE.MeshBasicMaterial({ map: clkTex })
      );
      clkFace.rotation.y = -Math.PI / 2;
      clkFace.position.set(-0.074, 0.531, 0.22);
      tvStand.add(clkFace);

      cyl(0.115, 0.115, 0.014, 24, scandiLegOakMat, -0.02, 0.507, 0.60, tvStand); // Round oak decor tray
      makeVase([[0, 0], [0.032, 0], [0.040, 0.06], [0.024, 0.12]], MAT.ceramicWhite, -0.02, 0.514, 0.60, tvStand);
      makeVase([[0, 0], [0.028, 0], [0.035, 0.07], [0.020, 0.11]], MAT.cabinetCashmere, -0.03, 0.500, -0.24, tvStand);

      worldGroup.add(tvStand);
    })();

    // Centered 77" Wall-Mounted OLED TV — Turned OFF (starts 20cm above the 50cm TV console: bottom Y=0.70m, center Y=1.20m!)
    rbox(0.032, 1.00, 1.74, 0.010, MAT.matteBlack, 12.35, 1.20, tvZ);
    box(0.008, 0.95, 1.69, MAT.tvScreen, 12.332, 1.20, tvZ);

    // Black-Framed Tall Pill/Oval Mirror on Right of TV Wall (Z = 6.32)
    const mirGrp = new THREE.Group();
    mirGrp.position.set(12.36, 1.32, 6.32);
    rbox(0.025, 1.56, 0.66, 0.32, MAT.matteBlack, 0, 0, 0, mirGrp, 6);
    rbox(0.012, 1.50, 0.60, 0.29, MAT.mirrorSurface, -0.012, 0, 0, mirGrp, 6);
    worldGroup.add(mirGrp);

    // Globe Sconces on TV wall + Lush Potted Fiddle-Leaf Fig by NE Window
    addGlobeSconce(12.36, 2.08, 2.48, -1, 0);
    addGlobeSconce(12.36, 2.08, 6.32, -1, 0);
    addPottedPlant(12.02, 0.0, 2.16, 1.18, false);

    // Central Living Room Ceiling Light Fixture (centered at ctX = 10.95, tvZ = 3.92 directly above the Coffee Table!)
    (function addLivingCeilingFixture() {
      const fg = new THREE.Group();
      fg.position.set(ctX, 2.70, tvZ);
      // Matte warm-champagne / brass ceiling canopy + slim suspension stems
      cyl(0.11, 0.11, 0.026, 28, MAT.antiqueBrass, 0, -0.013, 0, fg);
      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2;
        cyl(0.003, 0.003, 0.22, 8, MAT.antiqueBrass, Math.cos(ca) * 0.18, -0.12, Math.sin(ca) * 0.18, fg);
      }
      // Outer Ø62cm warm-brass sculptural ring + glowing opal inner diffuser halo (at Y = 2.48m)
      const outerBrass = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.014, 16, 48), MAT.antiqueBrass);
      outerBrass.rotation.x = Math.PI / 2;
      outerBrass.position.y = -0.22;
      fg.add(outerBrass);
      const outerGlow = new THREE.Mesh(new THREE.TorusGeometry(0.292, 0.013, 14, 48), MAT.lampGlow);
      outerGlow.rotation.x = Math.PI / 2;
      outerGlow.position.y = -0.224;
      fg.add(outerGlow);
      // Inner Ø38cm gently-tilted intersecting warm-brass ring + glowing opal halo
      const innerGrp = new THREE.Group();
      innerGrp.position.set(0, -0.255, 0);
      innerGrp.rotation.z = 0.11;
      const innerBrass = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 14, 40), MAT.antiqueBrass);
      innerBrass.rotation.x = Math.PI / 2;
      innerGrp.add(innerBrass);
      const innerGlow = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.011, 12, 40), MAT.lampGlow);
      innerGlow.rotation.x = Math.PI / 2;
      innerGlow.position.y = -0.004;
      innerGrp.add(innerGlow);
      fg.add(innerGrp);
      ceilingGroup.add(fg);
    })();
  })();

  // =========================================================================
  // 4. SUN BALCONY (14.34 m2): Outdoor Dining, Lounge Sofa, BBQ Grill & Planters
  // =========================================================================
  (function buildSunBalcony() {
    // Sleek Stainless & Graphite Gas BBQ Grill Station on West side
    addCollider(5.32, -0.40, 6.02, 0.95);
    addContactShadow(5.66, 0.28, 0.72, 1.35, 0.45);
    rbox(0.54, 0.84, 0.78, 0.014, MAT.aluGraphite, 5.66, 0.44, 0.28);
    rbox(0.52, 0.03, 1.24, 0.008, MAT.brushedNickel, 5.66, 0.87, 0.28); // Side prep shelves
    rbox(0.50, 0.25, 0.74, 0.035, MAT.brushedNickel, 5.66, 1.00, 0.28, worldGroup, 4); // Rounded grill hood
    cyl(0.01, 0.01, 0.56, 12, MAT.matteBlack, 5.93, 0.96, 0.28).rotation.x = Math.PI / 2;
    for (let kz = 0.02; kz <= 0.54; kz += 0.17) {
      cyl(0.016, 0.016, 0.02, 12, MAT.brushedNickel, 5.94, 0.80, kz).rotation.z = Math.PI / 2;
    }

    // Slatted Teak/Oak Outdoor Dining Table + 4 Curved-Back Outdoor Chairs
    addCollider(6.50, -0.50, 7.75, 0.70);
    addContactShadow(7.12, 0.10, 1.45, 1.50, 0.40);
    rbox(1.15, 0.038, 1.30, 0.014, MAT.lightNaturalOak, 7.12, 0.74, 0.10);
    for (const [lx, lz] of [[6.62, -0.48], [7.62, -0.48], [6.62, 0.68], [7.62, 0.68]]) {
      cyl(0.022, 0.016, 0.73, 12, MAT.aluGraphite, lx, 0.365, lz);
    }
    const outBackGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.20, 18, 1, true, -Math.PI * 0.38, Math.PI * 0.76);
    const outBackMat = new THREE.MeshStandardMaterial({ color: 0xd9cdbb, roughness: 0.82, side: THREE.DoubleSide });
    for (const [cx, cz, ry] of [[6.35, -0.16, -Math.PI / 2], [6.35, 0.38, -Math.PI / 2], [7.88, -0.16, Math.PI / 2], [7.88, 0.38, Math.PI / 2]]) {
      const ch = new THREE.Group(); ch.position.set(cx, 0, cz); ch.rotation.y = ry;
      pillow(0.42, 0.055, 0.42, MAT.boucleCream, 0, 0.45, 0, ch, 0.85);
      for (const dr of [-0.01, 0.01]) {
        const bk = new THREE.Mesh(outBackGeo, outBackMat);
        bk.scale.set(1 + dr * 2, 1, 1 + dr * 2);
        bk.position.set(0, 0.61, 0); ch.add(bk);
      }
      for (const sx of [-0.18, 0.18]) for (const sz of [-0.18, 0.18]) cyl(0.013, 0.010, 0.43, 10, MAT.aluGraphite, sx, 0.215, sz, ch);
      worldGroup.add(ch);
    }

    // Outdoor Lounge Sofa with Plush Cushions + Round Teak Coffee Table on East side
    addCollider(9.70, -0.70, 10.65, 1.15);
    addContactShadow(10.18, 0.22, 1.00, 1.90, 0.45);
    rbox(0.82, 0.22, 1.76, 0.025, MAT.lightNaturalOak, 10.18, 0.16, 0.22);
    pillow(0.76, 0.15, 0.82, MAT.boucleCream, 10.14, 0.34, -0.20, worldGroup, 0.9);
    pillow(0.76, 0.15, 0.82, MAT.boucleCream, 10.14, 0.34, 0.64, worldGroup, 0.9);
    pillow(0.18, 0.36, 0.80, MAT.boucleCream, 10.46, 0.54, -0.20, worldGroup, 1.0);
    pillow(0.18, 0.36, 0.80, MAT.boucleCream, 10.46, 0.54, 0.64, worldGroup, 1.0);
    pillow(0.13, 0.32, 0.32, MAT.pillowLightCream, 10.34, 0.52, -0.42, worldGroup, 1.15).rotation.z = -0.25;
    addContactShadow(9.25, 0.22, 0.72, 0.72, 0.38);
    cyl(0.33, 0.33, 0.032, 26, MAT.lightNaturalOak, 9.25, 0.36, 0.22);
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2;
      cyl(0.016, 0.012, 0.35, 10, MAT.lightNaturalOak, 9.25 + Math.cos(ang) * 0.22, 0.175, 0.22 + Math.sin(ang) * 0.22);
    }

    // Lush Balcony Corner Planters
    addPottedPlant(5.58, 0.0, -0.88, 1.05, false);
    addPottedPlant(10.35, 0.0, -0.88, 1.10, false);
  })();

  // =========================================================================
  // 5. MASTER BEDROOM 1: Centered Oak Headboard & Sculpted Bed (X = 1.32m),
  //    Split Makeup Vanity (40/90 H=75 + 40/130 H=90) & 2.85m Sliding Closet
  // =========================================================================
  (function buildMasterBedroom() {
    addCollider(0.02, 0.00, 2.62, 0.20);

    // A. Custom Oak Headboard Wall (H=116cm, centered at X=1.32m, partially screening North window W1)
    rbox(1.64, 1.16, 0.16, 0.008, MAT.lightNaturalOak, 1.32, 0.58, 0.09);
    rbox(0.08, 1.16, 0.16, 0.006, MAT.lightNaturalOak, 0.06, 0.58, 0.09);
    rbox(0.08, 1.16, 0.16, 0.006, MAT.lightNaturalOak, 2.58, 0.58, 0.09);

    for (const nx of [0.30, 2.34]) {
      rbox(0.40, 0.36, 0.16, 0.006, MAT.lightNaturalOak, nx, 0.18, 0.09);
      rbox(0.40, 0.24, 0.16, 0.006, MAT.lightNaturalOak, nx, 1.04, 0.09);
      box(0.40, 0.56, 0.03, MAT.lightNaturalOak, nx, 0.64, 0.025);
      rbox(0.38, 0.022, 0.15, 0.004, MAT.ceramicWhite, nx, 0.37, 0.10);
      rbox(0.38, 0.022, 0.15, 0.004, MAT.ceramicWhite, nx, 0.56, 0.10);
      rbox(0.12, 0.07, 0.01, 0.003, MAT.ceramicWhite, nx, 0.72, 0.045);
      rbox(0.14, 0.022, 0.10, 0.004, MAT.fabricSand, nx, 0.395, 0.10);
      addGlobeSconce(nx, 0.98, 0.17, 0, 1);
    }

    // B. Real Honey-Oak Platform Bed (IMG_6059.JPG) — Centered at X = 1.32m with Sculpted Bedding!
    addCollider(0.46, 0.17, 2.18, 2.22);
    addContactShadow(1.32, 1.19, 1.88, 2.20, 0.58);
    const bed = new THREE.Group();
    bed.position.set(1.32, 0, 1.19);

    rbox(1.68, 0.048, 2.04, 0.022, MAT.warmPlatformWood, 0, 0.24, 0.01, bed, 4);
    for (const [lx, lz] of [[-0.64, 0.80], [0.64, 0.80], [-0.64, -0.82], [0.64, -0.82]]) {
      rbox(0.14, 0.22, 0.14, 0.012, MAT.warmPlatformWood, lx, 0.11, lz, bed);
    }
    rbox(1.60, 0.26, 1.98, 0.045, MAT.beddingWhite, 0, 0.39, 0, bed, 5);
    rbox(1.61, 0.022, 1.99, 0.010, new THREE.MeshStandardMaterial({ color: 0x9ec23b, roughness: 0.7 }), 0, 0.285, 0, bed);

    drapedDuvet(1.58, 0.095, 1.42, 0.16, MAT.beddingLinenWarm, 0, 0.55, 0.26, bed);
    pillow(1.56, 0.06, 0.26, MAT.ceramicWhite, 0, 0.565, -0.38, bed, 0.65);
    for (const px of [-0.40, 0.40]) {
      const pBack = pillow(0.68, 0.19, 0.42, MAT.ceramicWhite, px, 0.61, -0.74, bed, 1.15);
      pBack.rotation.x = 0.30;
      const pFront = pillow(0.52, 0.15, 0.32, MAT.fabricSand, px, 0.59, -0.53, bed, 1.10);
      pFront.rotation.x = 0.22;
    }
    worldGroup.add(bed);

    // C. Split Makeup Vanity + Chest of Drawers (40/90 H=75 + 40/130 H=90)
    addCollider(0.02, 2.93, 2.22, 3.35);
    addContactShadow(1.57, 3.14, 1.38, 0.52, 0.48);

    tagColorZone(rbox(0.90, 0.12, 0.40, 0.008, MAT.masterVanityWood, 0.47, 0.69, 3.15), 'masterVanityWood');
    tagColorZone(rbox(0.86, 0.095, 0.02, 0.006, MAT.masterVanityFronts, 0.47, 0.685, 2.95), 'masterVanityFronts');
    cyl(0.012, 0.012, 0.016, 14, MAT.antiqueBrass, 0.47, 0.685, 2.935).rotation.x = Math.PI / 2;
    tagColorZone(rbox(0.028, 0.75, 0.40, 0.006, MAT.masterVanityWood, 0.034, 0.375, 3.15), 'masterVanityWood');

    const vChair = new THREE.Group();
    vChair.position.set(0.47, 0, 2.74);
    addContactShadow(0.47, 2.74, 0.52, 0.52, 0.38);
    pillow(0.42, 0.065, 0.42, MAT.boucleCream, 0, 0.44, 0, vChair, 0.95);
    const vBackGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.20, 20, 1, true, Math.PI * 0.62, Math.PI * 0.76);
    for (const dr of [-0.012, 0, 0.012]) {
      const vb = new THREE.Mesh(vBackGeo, MAT.boucleCream);
      vb.scale.set(1 + dr * 3, 1, 1 + dr * 3);
      vb.position.set(0, 0.60, 0);
      vChair.add(vb);
    }
    for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
      const leg = cyl(0.012, 0.009, 0.42, 10, MAT.lightNaturalOak, lx, 0.21, lz, vChair);
      leg.rotation.z = lx > 0 ? 0.06 : -0.06;
      leg.rotation.x = lz > 0 ? -0.06 : 0.06;
    }
    worldGroup.add(vChair);

    const mGlow = cyl(0.34, 0.34, 0.008, 32, MAT.lampGlow, 0.47, 1.24, 3.34);
    mGlow.rotation.x = Math.PI / 2;
    const vMirror = cyl(0.32, 0.32, 0.018, 32, MAT.mirrorSurface, 0.47, 1.24, 3.33);
    vMirror.rotation.x = Math.PI / 2;
    makeVase([[0, 0], [0.025, 0], [0.028, 0.06], [0.012, 0.085]], MAT.roseGoldPVD, 0.18, 0.75, 3.22);
    makeVase([[0, 0], [0.020, 0], [0.024, 0.05], [0.010, 0.07]], MAT.ceramicWhite, 0.25, 0.75, 3.24);

    tagColorZone(rbox(1.30, 0.875, 0.39, 0.008, MAT.masterVanityFronts, 1.57, 0.438, 3.155), 'masterVanityFronts');
    tagColorZone(rbox(1.31, 0.026, 0.405, 0.006, MAT.masterVanityWood, 1.57, 0.888, 3.15), 'masterVanityWood');
    for (const dy of [0.13, 0.335, 0.54, 0.745]) {
      for (const dx of [1.245, 1.895]) {
        tagColorZone(rbox(0.635, 0.19, 0.02, 0.006, MAT.masterVanityFronts, dx, dy, 2.952), 'masterVanityFronts');
        rbox(0.10, 0.010, 0.014, 0.003, MAT.antiqueBrass, dx, dy + 0.05, 2.94);
      }
    }
    rbox(1.18, 0.68, 0.028, 0.008, MAT.matteBlack, 1.57, 1.48, 3.33);
    box(1.13, 0.63, 0.008, MAT.tvScreen, 1.57, 1.48, 3.314);

    // D. Full-Length Master Suite Vestibule SLIDING Wardrobe (285×58 cm: X = 4.22..4.80, Z = 2.35..5.20)
    //    3 wide overlapping SLIDING doors on top & bottom aluminum tracks (NO hinged swing handles!)
    addCollider(4.20, 2.35, 4.80, 5.20);
    addContactShadow(4.46, 3.775, 0.74, 2.85, 0.48);
    tagColorZone(box(0.53, 2.49, 2.84, MAT.masterWardrobeCab, 4.535, 1.245, 3.775), 'masterWardrobe'); // Rear carcass
    box(0.06, 0.026, 2.84, MAT.aluSilverTrack, 4.245, 0.013, 3.775); // Bottom sliding track
    box(0.06, 0.028, 2.84, MAT.aluSilverTrack, 4.245, 2.485, 3.775); // Top sliding track
    // 3 overlapping sliding doors (~96cm each): North & South on rear track (X=4.252), Center on front track (X=4.226)
    const mSlideDoors = [
      [2.835, 4.252, 0.96],
      [3.775, 4.226, 0.97],
      [4.715, 4.252, 0.96]
    ];
    for (const [dz, dx, dw] of mSlideDoors) {
      tagColorZone(rbox(0.022, 2.44, dw, 0.004, MAT.masterWardrobeCab, dx, 1.25, dz), 'masterWardrobe');
      // Thin vertical brushed-aluminum sliding edge grip profiles on left & right of each sliding door!
      box(0.026, 2.44, 0.014, MAT.aluSilverTrack, dx - 0.002, 1.25, dz - dw / 2 + 0.007);
      box(0.026, 2.44, 0.014, MAT.aluSilverTrack, dx - 0.002, 1.25, dz + dw / 2 - 0.007);
      // Subtle horizontal decorative seam splits (4 panels per sliding door)
      for (const sy of [0.64, 1.25, 1.86]) {
        box(0.024, 0.006, dw - 0.02, MAT.aluSilverTrack, dx - 0.001, sy, dz);
      }
    }
  })();

  // =========================================================================
  // 6. MASTER BATHROOM: Carmel 122 Fluted Wood Vanity, Rose Gold PVD
  //    Fixtures, 4-Wall Spa Taupe Cladding, Walk-In Shower & Wall-Hung Toilet
  // =========================================================================
  function addSculptedWallToilet(x, z, rotY, buttonMetalMat) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const bowl = makeVase([[0, 0.14], [0.10, 0.14], [0.165, 0.22], [0.185, 0.34], [0.185, 0.40], [0.155, 0.40], [0.13, 0.28], [0, 0.26]], MAT.ceramicWhite, 0.05, 0, 0, g);
    bowl.scale.set(1.22, 1.0, 0.96);
    rbox(0.24, 0.26, 0.35, 0.04, MAT.ceramicWhite, -0.12, 0.27, 0, g, 4);
    const lid = rbox(0.44, 0.024, 0.355, 0.15, MAT.ceramicWhite, 0.02, 0.412, 0, g, 5);
    lid.castShadow = true;
    rbox(0.012, 0.16, 0.24, 0.012, MAT.ceramicWhite, -0.235, 1.02, 0, g);
    const bm = buttonMetalMat || MAT.roseGoldPVD;
    cyl(0.024, 0.024, 0.016, 18, bm, -0.232, 1.02, -0.04, g).rotation.z = Math.PI / 2;
    cyl(0.016, 0.016, 0.016, 18, bm, -0.232, 1.02, 0.04, g).rotation.z = Math.PI / 2;
    worldGroup.add(g);
  }

  (function buildMasterBathroom() {
    // 122×47 cm Single Wide Fluted Wood Floating Drawer Vanity ("כרמל תלוי מגירה 122 עץ")
    addCollider(2.74, 0.98, 3.24, 2.22);
    addContactShadow(2.98, 1.60, 0.56, 1.24, 0.32);
    rbox(0.44, 0.42, 1.20, 0.008, MAT.warmPlatformWood, 2.97, 0.64, 1.60);
    rbox(0.022, 0.40, 1.19, 0.006, MAT.flutedCarmelWood, 3.195, 0.64, 1.60); // Vertically fluted wood front!
    rbox(0.48, 0.032, 1.22, 0.008, MAT.ceramicWhite, 2.99, 0.868, 1.60);
    // Recessed ceramic sink basin + Rose Gold PVD arched faucet
    rbox(0.32, 0.014, 0.52, 0.08, new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.15 }), 3.01, 0.880, 1.60, worldGroup, 4);
    cyl(0.020, 0.022, 0.03, 16, MAT.roseGoldPVD, 2.85, 0.89, 1.60);
    const rgCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.85, 0.89, 1.60),
      new THREE.Vector3(2.85, 1.05, 1.60),
      new THREE.Vector3(2.95, 1.06, 1.60),
      new THREE.Vector3(2.98, 1.00, 1.60)
    ]);
    worldGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rgCurve, 20, 0.011, 12, false), MAT.roseGoldPVD));
    // Large Rose-Gold Framed Oval Mirror above 122cm vanity
    const mbMirRim = cyl(0.44, 0.44, 0.020, 36, MAT.roseGoldPVD, 2.76, 1.46, 1.60);
    mbMirRim.rotation.z = Math.PI / 2; mbMirRim.scale.set(1.0, 1.0, 1.22);
    const mbMirGlass = cyl(0.425, 0.425, 0.024, 36, MAT.mirrorSurface, 2.764, 1.46, 1.60);
    mbMirGlass.rotation.z = Math.PI / 2; mbMirGlass.scale.set(1.0, 1.0, 1.22);
    box(0.02, 0.015, 1.04, MAT.lampGlow, 2.755, 0.98, 1.60);

    // Sculpted Wall-Hung Pure White Toilet on H=120 Cistern Wall
    addCollider(4.18, 1.35, 4.62, 1.82);
    addSculptedWallToilet(4.38, 1.60, Math.PI, MAT.roseGoldPVD);

    // 170×95 cm Walk-In Glass Shower + Rose Gold PVD Rain Shower & DUO60 Chrome Drain
    box(1.08, 2.15, 0.016, MAT.glassShower, 3.46, 1.075, 0.95);
    addCollider(2.92, 0.93, 4.00, 0.98);
    // DUO60 60cm Linear Drain parallel & close to West rain-shower / mixer wall (X=2.92 -> drain at X=3.04, Z=0.18..0.78!)
    box(0.072, 0.005, 0.612, MAT.aluGraphite, 3.04, 0.0005, 0.48);    // Perimeter drainage slot
    box(0.056, 0.007, 0.596, MAT.brushedNickel, 3.04, 0.0015, 0.48);  // Brushed chrome DUO60 linear grate
    rbox(0.40, 0.018, 0.018, 0.005, MAT.roseGoldPVD, 3.12, 2.18, 0.48);
    cyl(0.125, 0.125, 0.012, 28, MAT.roseGoldPVD, 3.31, 2.15, 0.48);
    cyl(0.038, 0.038, 0.016, 18, MAT.roseGoldPVD, 2.93, 1.05, 0.38).rotation.z = Math.PI / 2;
    cyl(0.038, 0.038, 0.016, 18, MAT.roseGoldPVD, 2.93, 1.05, 0.56).rotation.z = Math.PI / 2;
    cyl(0.012, 0.012, 0.22, 14, MAT.roseGoldPVD, 2.95, 1.08, 0.72);
    makeVase([[0, 0], [0.028, 0], [0.030, 0.12], [0.012, 0.16]], MAT.matteBlack, 2.84, 1.21, 0.38);
    makeVase([[0, 0], [0.028, 0], [0.030, 0.12], [0.012, 0.16]], MAT.ceramicWhite, 2.84, 1.21, 0.48);
  })();

  // =========================================================================
  // 7. STUDY / ROOM 2 (300×290 cm) & BEDROOM 3 (300×290 cm)
  // =========================================================================
  (function buildStudyAndBedroom3() {
    addCollider(0.00, 3.45, 3.00, 4.06);
    addContactShadow(1.50, 3.75, 2.98, 0.72, 0.45);
    tagColorZone(box(2.96, 2.46, 0.58, MAT.studyWardrobeCab, 1.50, 1.23, 3.74), 'studyWardrobe');
    for (let i = 0; i < 5; i++) {
      const dx = 0.31 + i * 0.595;
      tagColorZone(rbox(0.584, 2.44, 0.024, 0.007, MAT.studyWardrobeCab, dx, 1.23, 4.045), 'studyWardrobe');
      rbox(0.016, 0.65, 0.018, 0.004, MAT.matteBlack, dx + (i % 2 === 0 ? 0.22 : -0.22), 1.15, 4.062);
    }

    addCollider(0.02, 5.45, 1.88, 6.32);
    addContactShadow(0.95, 5.88, 1.90, 0.90, 0.42);
    rbox(1.80, 0.038, 0.80, 0.014, MAT.lightNaturalOak, 0.95, 0.74, 5.88);
    rbox(0.045, 0.72, 0.74, 0.010, MAT.matteBlack, 0.12, 0.36, 5.88);
    rbox(0.045, 0.72, 0.74, 0.010, MAT.matteBlack, 1.78, 0.36, 5.88);
    for (const mx of [0.64, 1.26]) {
      rbox(0.56, 0.34, 0.018, 0.008, MAT.matteBlack, mx, 1.00, 6.12);
      box(0.53, 0.31, 0.006, MAT.tvScreen, mx, 1.00, 6.108);
      cyl(0.018, 0.022, 0.14, 12, MAT.brushedNickel, mx, 0.81, 6.15);
      rbox(0.14, 0.008, 0.10, 0.004, MAT.brushedNickel, mx, 0.762, 6.14);
    }
    rbox(0.34, 0.010, 0.12, 0.004, MAT.doorInteriorWhite, 0.95, 0.764, 5.76);

    const oChair = new THREE.Group();
    oChair.position.set(0.95, 0, 5.18);
    addContactShadow(0.95, 5.18, 0.62, 0.62, 0.42);
    cyl(0.024, 0.024, 0.38, 12, MAT.matteBlack, 0, 0.24, 0, oChair);
    for (let a = 0; a < 5; a++) {
      const ang = (a / 5) * Math.PI * 2;
      const leg = rbox(0.028, 0.022, 0.28, 0.008, MAT.matteBlack, Math.sin(ang) * 0.14, 0.06, Math.cos(ang) * 0.14, oChair);
      leg.rotation.y = ang;
      cyl(0.020, 0.020, 0.018, 10, MAT.matteBlack, Math.sin(ang) * 0.26, 0.022, Math.cos(ang) * 0.26, oChair).rotation.z = Math.PI / 2;
    }
    pillow(0.48, 0.075, 0.46, MAT.matteBlack, 0, 0.46, 0.02, oChair, 0.85);
    const oBack = rbox(0.44, 0.52, 0.045, 0.02, MAT.matteBlack, 0, 0.75, -0.21, oChair, 4);
    oBack.rotation.x = -0.14;
    for (const sx of [-0.25, 0.25]) {
      rbox(0.035, 0.18, 0.035, 0.008, MAT.matteBlack, sx, 0.54, 0, oChair);
      rbox(0.055, 0.022, 0.22, 0.008, MAT.matteBlack, sx, 0.63, 0.02, oChair);
    }
    worldGroup.add(oChair);

    addCollider(0.02, 6.48, 2.04, 7.46);
    addContactShadow(1.02, 6.96, 2.10, 1.08, 0.50);
    rbox(2.00, 0.22, 0.96, 0.018, MAT.lightNaturalOak, 1.02, 0.17, 6.96);
    rbox(0.07, 0.84, 0.96, 0.014, MAT.lightNaturalOak, 0.055, 0.42, 6.96);
    rbox(1.94, 0.20, 0.90, 0.038, MAT.beddingWhite, 1.03, 0.36, 6.96, worldGroup, 4);
    const blueDuvetMat = new THREE.MeshStandardMaterial({ color: 0xcbd8e2, roughness: 0.84, envMapIntensity: 0.18 });
    const sDuvet = drapedDuvet(0.88, 0.075, 1.38, 0.13, blueDuvetMat, 1.31, 0.49, 6.96);
    sDuvet.rotation.y = Math.PI / 2;
    const sp1 = pillow(0.40, 0.15, 0.66, MAT.ceramicWhite, 0.29, 0.51, 6.96, worldGroup, 1.15);
    sp1.rotation.z = -0.25;
    const sp2 = pillow(0.30, 0.13, 0.48, MAT.fabricSand, 0.48, 0.49, 6.96, worldGroup, 1.10);
    sp2.rotation.z = -0.18;

    addCollider(0.00, 8.72, 3.00, 9.35);
    addContactShadow(0.90, 9.05, 1.85, 0.70, 0.45);
    tagColorZone(box(1.78, 2.42, 0.58, MAT.bed3WardrobeCab, 0.90, 1.21, 9.06), 'bed3Wardrobe');
    for (let i = 0; i < 3; i++) {
      const dx = 0.31 + i * 0.59;
      tagColorZone(rbox(0.58, 2.40, 0.022, 0.007, MAT.bed3WardrobeCab, dx, 1.21, 8.76), 'bed3Wardrobe');
      rbox(0.016, 0.65, 0.016, 0.004, MAT.lightNaturalOak, dx + (i === 1 ? -0.22 : 0.22), 1.15, 8.745);
    }
    rbox(1.18, 0.036, 0.60, 0.012, MAT.lightNaturalOak, 2.40, 0.74, 9.05);
    rbox(0.038, 0.72, 0.56, 0.008, MAT.lightNaturalOak, 2.95, 0.36, 9.05);
    pillow(0.40, 0.06, 0.40, MAT.boucleCream, 2.40, 0.45, 8.52, worldGroup, 0.9);
    for (const [lx, lz] of [[2.26, 8.38], [2.54, 8.38], [2.26, 8.66], [2.54, 8.66]]) {
      cyl(0.012, 0.009, 0.43, 10, MAT.lightNaturalOak, lx, 0.215, lz);
    }
  })();

  // =========================================================================
  // 8. GENERAL BATHROOM (San 82 Fluted Stone Vanity) + LAUNDRY + STORAGE
  // =========================================================================
  (function buildGeneralBathAndLaundry() {
    addCollider(4.62, 8.04, 5.35, 9.48);
    box(0.70, 0.50, 1.40, MAT.tileVoltaCombed, 5.00, 0.25, 8.76);
    rbox(0.69, 0.032, 1.39, 0.012, MAT.ceramicWhite, 5.00, 0.505, 8.76);
    rbox(0.54, 0.018, 1.22, 0.14, new THREE.MeshStandardMaterial({ color: 0xe3edf2, roughness: 0.14, envMapIntensity: 0.5 }), 5.01, 0.514, 8.76, worldGroup, 5);
    cyl(0.038, 0.038, 0.016, 18, MAT.brushedNickel, 5.33, 0.82, 8.76).rotation.z = Math.PI / 2;
    rbox(0.14, 0.020, 0.026, 0.006, MAT.brushedNickel, 5.27, 0.62, 8.76);
    cyl(0.009, 0.009, 0.75, 12, MAT.brushedNickel, 5.32, 1.35, 8.35);
    cyl(0.055, 0.055, 0.014, 20, MAT.brushedNickel, 5.28, 1.62, 8.35);

    // Vertically Fluted Stone 2-Drawer Vanity ("סאן ארון תלוי 82/46 אבן 2 מגירות")
    addCollider(3.10, 7.72, 3.60, 8.55);
    addContactShadow(3.34, 8.13, 0.54, 0.84, 0.32);
    rbox(0.44, 0.48, 0.80, 0.008, MAT.cabinetCashmere, 3.33, 0.61, 8.13);
    rbox(0.022, 0.225, 0.79, 0.006, MAT.flutedSanStone, 3.555, 0.49, 8.13);
    rbox(0.022, 0.225, 0.79, 0.006, MAT.flutedSanStone, 3.555, 0.73, 8.13);
    rbox(0.018, 0.010, 0.18, 0.003, MAT.brushedNickel, 3.568, 0.59, 8.13);
    rbox(0.018, 0.010, 0.18, 0.003, MAT.brushedNickel, 3.568, 0.83, 8.13);
    rbox(0.48, 0.032, 0.82, 0.008, MAT.ceramicWhite, 3.35, 0.86, 8.13);
    // Subtle recessed ceramic basin bowl contour on General Bathroom vanity top
    rbox(0.30, 0.008, 0.48, 0.010, new THREE.MeshStandardMaterial({ color: 0xe3e0d8, roughness: 0.22 }), 3.36, 0.874, 8.13);
    cyl(0.022, 0.022, 0.006, 16, MAT.brushedNickel, 3.36, 0.876, 8.13);
    const bnCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.19, 0.87, 8.13),
      new THREE.Vector3(3.19, 1.02, 8.13),
      new THREE.Vector3(3.31, 1.03, 8.13),
      new THREE.Vector3(3.33, 0.98, 8.13)
    ]);
    worldGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bnCurve, 18, 0.011, 12, false), MAT.brushedNickel));

    // 80×78×15.5cm Wall-Mounted Mirrored Storage Cabinet ("ארון משולב מראה") above General Bathroom Sink (Z = 7.73..8.53, Y = 1.17..1.95)
    (function buildGeneralBathMirrorCabinet() {
      const mcZ = 8.13;
      // 15cm-deep Cashmere stone-tone upper cabinet carcass (Y = 1.320..1.950, leaving lower open shelf hollow!)
      rbox(0.150, 0.630, 0.80, 0.005, MAT.cabinetCashmere, 3.180, 1.635, mcZ);
      // Dark shadow reveal backing behind the 2 upper mirrored doors (Y = 1.325..1.942) so door thickness & center split read clearly!
      box(0.010, 0.616, 0.788, MAT.aluGraphite, 3.253, 1.633, mcZ);

      // Two hinged Mirrored Cabinet Doors (Left: Z=7.734..8.127, Right: Z=8.133..8.526, Y=1.326..1.944)
      for (const dz of [mcZ - 0.198, mcZ + 0.198]) {
        rbox(0.016, 0.618, 0.391, 0.004, MAT.cabinetCashmere, 3.261, 1.635, dz); // Door backing board
        rbox(0.008, 0.612, 0.386, 0.003, MAT.mirrorSurface,   3.270, 1.635, dz); // Beveled mirror front
      }
      // Subtle brushed-nickel finger-pull tabs at bottom center of the 2 mirror doors
      rbox(0.014, 0.006, 0.042, 0.002, MAT.brushedNickel, 3.268, 1.326, mcZ - 0.032);
      rbox(0.014, 0.006, 0.042, 0.002, MAT.brushedNickel, 3.268, 1.326, mcZ + 0.032);

      // Integrated Hollow Lower Open Shelf Niche (Y = 1.170..1.322, open toward +X!) in warm oak & cashmere
      box(0.016, 0.136, 0.772, MAT.lightNaturalOak, 3.116, 1.246, mcZ);             // Warm oak back panel of open shelf
      rbox(0.152, 0.148, 0.018, 0.003, MAT.cabinetCashmere, 3.181, 1.246, mcZ - 0.391); // Left outer cheek
      rbox(0.152, 0.148, 0.018, 0.003, MAT.cabinetCashmere, 3.181, 1.246, mcZ + 0.391); // Right outer cheek
      rbox(0.154, 0.018, 0.80,  0.003, MAT.cabinetCashmere, 3.182, 1.179, mcZ);     // Bottom shelf ledge
      rbox(0.152, 0.016, 0.796, 0.003, MAT.cabinetCashmere, 3.182, 1.314, mcZ);     // Shelf ceiling below mirror doors
      box(0.140, 0.120, 0.016, MAT.lightNaturalOak, 3.186, 1.246, mcZ);             // Center oak niche divider

      // Everyday bathroom essentials neatly styled inside the hollow open lower shelf (X = 3.20)
      cyl(0.024, 0.020, 0.075, 16, MAT.ceramicWhite, 3.205, 1.226, mcZ - 0.22);     // Ceramic cup
      const amberBottleMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1d, roughness: 0.20 });
      cyl(0.022, 0.022, 0.072, 16, amberBottleMat, 3.205, 1.224, mcZ - 0.13);       // Amber apothecary bottle
      cyl(0.006, 0.008, 0.020, 10, MAT.matteBlack, 3.205, 1.268, mcZ - 0.13);
      rbox(0.085, 0.032, 0.15, 0.010, MAT.ceramicWhite, 3.205, 1.204, mcZ + 0.19);  // Folded white hand towels
      rbox(0.080, 0.028, 0.14, 0.010, MAT.pillowLightCream, 3.205, 1.232, mcZ + 0.19);

      // Warm integrated under-cabinet LED task light strip washing down onto the sink
      box(0.018, 0.008, 0.72, MAT.lampGlow, 3.215, 1.168, mcZ);
    })();

    // Sculpted Wall-Hung Pure White Short Toilet
    addCollider(3.25, 8.78, 3.76, 9.22);
    addSculptedWallToilet(3.49, 9.00, 0, MAT.brushedNickel);

    // Laundry Room: Stacked Washer & Dryer + Utility Cabinet & SOLID Double-Walled Woven Basket!
    addCollider(3.10, 10.38, 4.90, 11.05);
    addContactShadow(4.10, 10.72, 1.75, 0.72, 0.45);
    for (const wy of [0.43, 1.29]) {
      rbox(0.62, 0.83, 0.60, 0.018, MAT.ceramicWhite, 4.54, wy, 10.73);
      const drum = cyl(0.20, 0.20, 0.03, 28, MAT.ovenGlass, 4.54, wy - 0.03, 10.425);
      drum.rotation.x = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.024, 14, 28), MAT.matteBlack);
      rim.position.set(4.54, wy - 0.03, 10.418);
      worldGroup.add(rim);
      cyl(0.018, 0.018, 0.016, 14, MAT.brushedNickel, 4.54, wy + 0.31, 10.425).rotation.x = Math.PI / 2;
      box(0.10, 0.026, 0.008, MAT.lampGlow, 4.68, wy + 0.31, 10.426);
    }
    rbox(0.63, 0.55, 0.61, 0.008, MAT.lightNaturalOak, 4.54, 2.02, 10.73);
    rbox(1.08, 0.88, 0.59, 0.008, MAT.lightNaturalOak, 3.66, 0.44, 10.73);
    rbox(1.10, 0.028, 0.61, 0.006, MAT.ceramicWhite, 3.66, 0.895, 10.73);
    // Solid thick-walled woven laundry basket (closed inner & outer profile + folded towels inside — zero transparency!)
    makeVase([[0, 0], [0.135, 0], [0.168, 0.25], [0.156, 0.265], [0.142, 0.25], [0.118, 0.03], [0, 0.03]], MAT.fabricSand, 3.55, 0.91, 10.73);
    pillow(0.22, 0.08, 0.22, MAT.ceramicWhite, 3.55, 1.11, 10.73, worldGroup, 1.1);

    // Mechanical Shaft AC Condenser & Solar Boiler
    rbox(0.53, 1.35, 1.10, 0.02, MAT.doorInteriorWhite, 0.42, 0.68, 10.35);
    cyl(0.26, 0.26, 1.25, 22, MAT.ceramicWhite, 2.15, 0.65, 10.65);

    // Internal Storage Room Shelving & Rounded Storage Bins
    addCollider(7.80, 7.90, 8.28, 9.68);
    for (const sy of [0.45, 0.95, 1.45, 1.95]) {
      rbox(0.42, 0.025, 1.68, 0.005, MAT.lightNaturalOak, 8.05, sy, 8.79);
    }
    for (const sz of [8.00, 8.80, 9.60]) {
      box(0.42, 2.10, 0.03, MAT.aluGraphite, 8.05, 1.05, sz);
    }
    rbox(0.32, 0.26, 0.38, 0.02, MAT.boucleCream, 8.05, 0.59, 8.45);
    rbox(0.32, 0.26, 0.38, 0.02, MAT.cabinetCashmere, 8.05, 1.09, 9.15);
  })();

  // =========================================================================
  // 9. MAMAD / BABY NURSERY 4: User's Real 181×62×230 Sliding Oak Wardrobe (IMG_6063)
  //    + 9-Drawer Shaker Dresser (IMG_6057) + Curved Sleigh Crib (IMG_6058)
  // =========================================================================
  (function buildNurseryMamad() {
    cyl(0.98, 0.98, 0.012, 36, MAT.rugLiving, 6.80, 0.006, 11.75);

    // A. User's Real 2-Door Sliding Horizontal-Oak Wardrobe (IMG_6063.JPG: 181×62×230 cm!)
    //    Fits comfortably in the 198cm North wall pier East of the Mamad door: X = 6.45..8.26, Z = 9.93..10.55, H = 2.30m!
    addCollider(6.44, 9.93, 8.27, 10.56);
    addContactShadow(7.355, 10.25, 1.88, 0.72, 0.48);
    const mw = new THREE.Group();
    mw.position.set(7.355, 0, 10.24); // Center of 1.81m width & 0.62m depth!
    // Solid Oak Outer Carcass & Pure Wood Side Panels (full 0.62m depth — zero silver overlap or Z-fighting on sides!)
    box(1.766, 2.30, 0.56, MAT.wardrobeHorizontalOak, 0, 1.15, -0.03, mw);     // Inner oak carcass
    box(0.022, 2.30, 0.62, MAT.wardrobeHorizontalOak, -0.894, 1.15, 0, mw);    // Left full-depth solid wood side panel!
    box(0.022, 2.30, 0.62, MAT.wardrobeHorizontalOak, 0.894, 1.15, 0, mw);     // Right full-depth solid wood side panel!
    box(1.81, 0.020, 0.62, MAT.wardrobeHorizontalOak, 0, 2.290, 0, mw);        // Solid wood top panel
    // Inset Front Silver Tracks (strictly between x = -0.883 .. +0.883 so sides stay 100% wood!)
    box(1.764, 0.022, 0.048, MAT.aluSilverTrack, 0, 0.011, 0.284, mw);
    box(1.764, 0.022, 0.048, MAT.aluSilverTrack, 0, 2.269, 0.284, mw);

    // 2 Wide Overlapping Sliding Doors (strictly inside wooden cheeks: -0.880 .. +0.880!)
    const mamadDoors = [
      [-0.436, 0.274], // Left sliding door
      [0.436, 0.296]   // Right sliding door (slightly forward like IMG_6063.JPG!)
    ];
    for (const [dx, dz] of mamadDoors) {
      for (let seg = 0; seg < 5; seg++) {
        const sy = 0.242 + seg * 0.448;
        rbox(0.864, 0.440, 0.020, 0.003, MAT.wardrobeHorizontalOak, dx, sy, dz, mw);
      }
      // Thin vertical brushed-silver handle profiles on the front face of each sliding door leaf
      box(0.014, 2.24, 0.024, MAT.aluSilverTrack, dx - 0.435, 1.14, dz + 0.002, mw);
      box(0.014, 2.24, 0.024, MAT.aluSilverTrack, dx + 0.435, 1.14, dz + 0.002, mw);
    }
    worldGroup.add(mw);

    // B. User's Real 9-Drawer Changing Dresser (IMG_6057.JPG) shifted toward West Window (X = 6.07m)!
    addCollider(5.45, 12.50, 6.70, 13.16);
    addContactShadow(6.07, 12.84, 1.34, 0.70, 0.52);
    const dr = new THREE.Group();
    dr.position.set(6.07, 0, 12.84);
    rbox(1.20, 0.80, 0.58, 0.010, MAT.nurseryDresserGreige, 0, 0.48, 0, dr);
    rbox(1.26, 0.042, 0.62, 0.012, MAT.nurseryDresserGreige, 0, 0.90, -0.01, dr); // Overhanging molded top
    rbox(0.14, 0.09, 0.58, 0.008, MAT.nurseryDresserGreige, -0.53, 0.045, 0, dr);
    rbox(0.14, 0.09, 0.58, 0.008, MAT.nurseryDresserGreige, 0.53, 0.045, 0, dr);
    rbox(0.94, 0.036, 0.56, 0.008, MAT.nurseryDresserGreige, 0, 0.078, 0, dr);

    function addShakerDrawer(cx, cy, dw, dh) {
      rbox(dw, dh, 0.022, 0.005, MAT.nurseryDresserGreige, cx, cy, -0.295, dr);
      rbox(dw - 0.012, 0.022, 0.008, 0.003, MAT.nurseryCribCream, cx, cy + dh / 2 - 0.014, -0.308, dr);
      rbox(dw - 0.012, 0.022, 0.008, 0.003, MAT.nurseryCribCream, cx, cy - dh / 2 + 0.014, -0.308, dr);
      rbox(0.022, dh - 0.012, 0.008, 0.003, MAT.nurseryCribCream, cx - dw / 2 + 0.014, cy, -0.308, dr);
      rbox(0.022, dh - 0.012, 0.008, 0.003, MAT.nurseryCribCream, cx + dw / 2 - 0.014, cy, -0.308, dr);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 12), MAT.antiqueBrass);
      knob.position.set(cx, cy, -0.324);
      dr.add(knob);
    }
    addShakerDrawer(-0.42, 0.77, 0.27, 0.16);
    addShakerDrawer(0.00, 0.77, 0.52, 0.16);
    addShakerDrawer(0.42, 0.77, 0.27, 0.16);
    for (const ry of [0.57, 0.38, 0.19]) {
      addShakerDrawer(-0.285, ry, 0.54, 0.17);
      addShakerDrawer(0.285, ry, 0.54, 0.17);
    }

    // Contoured 3-Sided Curved Foam Changing Mat (instead of a sharp white brick!)
    pillow(0.74, 0.036, 0.48, MAT.ceramicWhite, -0.04, 0.935, -0.01, dr, 0.6);
    pillow(0.11, 0.075, 0.47, MAT.ceramicWhite, -0.36, 0.958, -0.01, dr, 1.1); // Left raised bolster
    pillow(0.11, 0.075, 0.47, MAT.ceramicWhite, 0.28, 0.958, -0.01, dr, 1.1);  // Right raised bolster

    // Sculpted Plush Bunny Toy (with floppy ears, paws & belly from IMG_6057.JPG!)
    const plushMat = new THREE.MeshStandardMaterial({ color: 0xb69072, roughness: 0.92 });
    const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 14), plushMat);
    bBody.scale.set(0.95, 1.12, 0.9); bBody.position.set(-0.04, 1.01, 0.14); dr.add(bBody);
    const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), plushMat);
    bHead.position.set(-0.04, 1.10, 0.14); dr.add(bHead);
    for (const sgn of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), plushMat);
      ear.scale.set(0.7, 2.4, 0.45);
      ear.position.set(-0.04 + sgn * 0.032, 1.135, 0.14);
      ear.rotation.z = sgn * 0.48;
      dr.add(ear);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), plushMat);
      paw.position.set(-0.04 + sgn * 0.045, 0.97, 0.09);
      dr.add(paw);
    }
    worldGroup.add(dr);

    // C. User's Real Cream Sleigh Baby Crib (IMG_6058.JPG: Curved Sleigh Arches, Casters, Pocket & Gooseneck Mobile!)
    addCollider(7.48, 11.52, 8.28, 12.92);
    addContactShadow(7.88, 12.22, 0.82, 1.44, 0.48);
    const crib = new THREE.Group();
    crib.position.set(7.88, 0, 12.22);
    const cw = 0.70, cl = 1.32;

    // 4 Rounded Corner Posts + White Caster Wheels
    for (const sx of [-cw / 2 + 0.025, cw / 2 - 0.025]) {
      for (const sz of [-cl / 2 + 0.025, cl / 2 - 0.025]) {
        rbox(0.044, 0.94, 0.044, 0.010, MAT.nurseryCribCream, sx, 0.52, sz, crib);
        const wh = cyl(0.025, 0.025, 0.022, 16, MAT.ceramicWhite, sx, 0.028, sz, crib);
        wh.rotation.z = Math.PI / 2;
      }
    }
    // Smooth Outward-Curving Sleigh Top Rails on North & South Ends!
    for (const sgn of [-1, 1]) {
      const sCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-cw / 2 + 0.02, 0.97, sgn * (cl / 2 - 0.01)),
        new THREE.Vector3(-cw * 0.22, 1.03, sgn * (cl / 2 + 0.045)),
        new THREE.Vector3(cw * 0.22, 1.03, sgn * (cl / 2 + 0.045)),
        new THREE.Vector3(cw / 2 - 0.02, 0.97, sgn * (cl / 2 - 0.01))
      ]);
      const sArch = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 22, 0.026, 12, false), MAT.nurseryCribCream);
      sArch.castShadow = true;
      crib.add(sArch);
      rbox(cw, 0.036, 0.036, 0.008, MAT.nurseryCribCream, 0, 0.24, sgn * (cl / 2 - 0.02), crib);
      for (let bx = -cw / 2 + 0.08; bx <= cw / 2 - 0.08; bx += 0.085) {
        rbox(0.026, 0.74, 0.014, 0.005, MAT.nurseryCribCream, bx, 0.61, sgn * (cl / 2 - 0.01), crib);
      }
    }
    // Long West & East Side Rails + Rounded Slats
    for (const sx of [-cw / 2 + 0.02, cw / 2 - 0.02]) {
      rbox(0.034, 0.042, cl, 0.008, MAT.nurseryCribCream, sx, 0.94, 0, crib);
      rbox(0.034, 0.042, cl, 0.008, MAT.nurseryCribCream, sx, 0.24, 0, crib);
      for (let bz = -cl / 2 + 0.09; bz <= cl / 2 - 0.09; bz += 0.085) {
        rbox(0.014, 0.66, 0.028, 0.005, MAT.nurseryCribCream, sx, 0.585, bz, crib);
      }
    }
    // Plush Quilted Mattress + Soft Padded Crib Bumpers + Quilted Pocket Organizer!
    rbox(cw - 0.07, 0.12, cl - 0.07, 0.028, MAT.beddingPastelPink, 0, 0.34, 0, crib, 4);
    drapedDuvet(cw - 0.14, 0.045, 0.78, 0.04, MAT.ceramicWhite, 0, 0.42, 0.14, crib);
    pillow(cw - 0.10, 0.22, 0.045, MAT.ceramicWhite, 0, 0.50, -cl / 2 + 0.06, crib, 0.9); // Soft head bumper
    pillow(0.04, 0.20, cl - 0.12, MAT.ceramicWhite, cw / 2 - 0.05, 0.49, 0, crib, 0.8);   // Wall-side bumper
    // Quilted "Sweet Dreams" fabric pocket organizer on front rail
    pillow(0.028, 0.42, 0.32, MAT.beddingPastelPink, -cw / 2 - 0.008, 0.68, -0.34, crib, 0.7);
    pillow(0.032, 0.18, 0.30, MAT.ceramicWhite, -cw / 2 - 0.014, 0.58, -0.34, crib, 0.8);

    // Smooth Curved Gooseneck Baby Mobile Arm + Hanging Plush Toys!
    cyl(0.042, 0.042, 0.08, 18, MAT.ceramicWhite, -cw / 2 + 0.025, 0.96, -0.44, crib);
    const mobArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-cw / 2 + 0.025, 1.00, -0.44),
      new THREE.Vector3(-cw / 2 + 0.025, 1.32, -0.44),
      new THREE.Vector3(-0.22, 1.46, -0.44),
      new THREE.Vector3(-0.04, 1.44, -0.44)
    ]);
    crib.add(new THREE.Mesh(new THREE.TubeGeometry(mobArmCurve, 22, 0.011, 10, false), MAT.ceramicWhite));
    const crossRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.007, 10, 24), MAT.ceramicWhite);
    crossRing.rotation.x = Math.PI / 2;
    crossRing.position.set(-0.04, 1.42, -0.44);
    crib.add(crossRing);
    const toyColors = [0x14b8a6, 0xf97316, 0xfacc15, 0xec4899];
    for (let t = 0; t < 4; t++) {
      const ang = (t / 4) * Math.PI * 2;
      const tx = -0.04 + Math.cos(ang) * 0.11, tz = -0.44 + Math.sin(ang) * 0.11;
      cyl(0.002, 0.002, 0.11, 6, MAT.ceramicWhite, tx, 1.365, tz, crib);
      const toy = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 14), new THREE.MeshStandardMaterial({ color: toyColors[t], roughness: 0.55 }));
      toy.scale.set(1.15, 0.9, 1.0);
      toy.position.set(tx, 1.30, tz);
      crib.add(toy);
    }
    worldGroup.add(crib);
  })();

  // =========================================================================
  // 9B. INTERACTIVE 6-SEAT & 10-SEAT EXTENDABLE DINING CONSOLE + FOLDING CHAIRS
  //     (Stored in Internal Storage Room -> Glide Out & Unfold on Click!)
  // =========================================================================
  const diningHostingSystem = (function buildDiningHostingSystem() {
    const cp = window._diningConsoleParts;
    const lp = window._diningLivingParts;

    // Subtle wall bumper rail on North wall of Internal Storage Room where folded chairs lean
    box(1.12, 0.04, 0.025, MAT.cabinetOak, 7.10, 0.72, 7.915);

    // Dynamic collider strictly for the solid wooden dining tabletop (folding chairs remain passable!)
    const diningTableCollider = { minX: -99, maxX: -98, minZ: -99, maxZ: -98 };
    wallColliders.push(diningTableCollider);

    // Build a single articulated Oak & Cream-Bouclé Folding Dining Chair
    function createFoldingChair() {
      const root = new THREE.Group();
      const sh = addContactShadow(0, 0, 0.46, 0.46, 0.34, root);

      const backFrame = new THREE.Group();
      root.add(backFrame);
      for (const sx of [-0.19, 0.19]) {
        rbox(0.024, 0.85, 0.028, 0.005, MAT.lightNaturalOak, sx, 0.425, 0, backFrame);
      }
      rbox(0.36, 0.026, 0.024, 0.004, MAT.lightNaturalOak, 0, 0.16, 0, backFrame);
      rbox(0.405, 0.040, 0.028, 0.006, MAT.lightNaturalOak, 0, 0.83, 0, backFrame);
      pillow(0.39, 0.18, 0.036, MAT.boucleCream, 0, 0.71, 0.014, backFrame, 0.85);

      const frontLegsPivot = new THREE.Group();
      frontLegsPivot.position.set(0, 0.44, 0);
      root.add(frontLegsPivot);
      for (const sx of [-0.172, 0.172]) {
        rbox(0.022, 0.47, 0.026, 0.005, MAT.lightNaturalOak, sx, -0.215, 0, frontLegsPivot);
      }
      rbox(0.325, 0.022, 0.022, 0.004, MAT.lightNaturalOak, 0, -0.30, 0, frontLegsPivot);

      const seatPivot = new THREE.Group();
      seatPivot.position.set(0, 0.45, 0);
      root.add(seatPivot);
      rbox(0.38, 0.022, 0.36, 0.006, MAT.lightNaturalOak, 0, 0, 0.175, seatPivot);
      pillow(0.37, 0.046, 0.34, MAT.boucleCream, 0, 0.024, 0.175, seatPivot, 0.90);

      function setFoldState(fold) {
        const f = Math.max(0, Math.min(1, fold));
        const open = 1 - f;
        backFrame.position.z = -0.165 * open;
        backFrame.rotation.x = -0.075 * open;
        frontLegsPivot.position.z = -0.02 * open;
        frontLegsPivot.rotation.x = 0.02 * f + 0.41 * open;
        seatPivot.position.z = -0.155 * open + 0.015 * f;
        seatPivot.rotation.x = -Math.PI * 0.475 * f;
        sh.scale.set(1.0, 0.24 + 0.76 * open, 1.0);
      }

      setFoldState(1.0);
      root.traverse(o => { if (o.isMesh) o.userData.isPassableChair = true; });
      worldGroup.add(root);
      return { root, setFoldState };
    }

    function makeChairTrack(pts, startRot, endRot) {
      const segs = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
        const len = Math.hypot(dx, dz);
        segs.push({ x0: pts[i - 1][0], z0: pts[i - 1][1], x1: pts[i][0], z1: pts[i][1], len, heading: Math.atan2(dx, dz) });
        total += len;
      }
      return { pts, segs, total, startRot, endRot };
    }

    function lerpAngleShort(a, b, t) {
      let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    }

    function smooth01(a, b, x) {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    }

    function buildWaypoints(sx, sz, tx, tz, aisle) {
      if (aisle === 'north') return [[sx, sz], [6.96, 9.08], [5.98, 9.08], [5.98, 6.45], [7.68, 5.50], [tx, 5.50], [tx, tz]];
      if (aisle === 'east')  return [[sx, sz], [6.96, 9.08], [5.98, 9.08], [5.98, 6.45], [7.68, 5.50], [tx - 0.06, 5.54], [tx, tz]];
      if (aisle === 'south') return [[sx, sz], [6.96, 9.08], [5.98, 9.08], [5.98, 6.82], [7.55, 7.04], [tx, 7.04], [tx, tz]];
      return [[sx, sz], [6.96, 9.08], [5.98, 9.08], [5.98, 6.45], [7.45, 6.27], [tx, tz]];
    }

    // 10 Chairs ordered strictly LIFO front-to-back in Storage = furthest-East-first at Table!
    // - Indices 0..5 (front 3 of Stack A & Stack B): used in BOTH 6-Seat (2 heads + 4 sides) & 10-Seat setups!
    // - Indices 6..9 (back 2 of Stack A & Stack B): remain neatly stacked against Storage wall in 6-Seat setup, join in 10-Seat setup!
    const seatSpecs = [
      { sx: 6.84, sz: 8.242, tx6: 9.90, tz6: 6.27, tx10: 10.93, tz10: 6.27, rot: -Math.PI / 2, aisle: 'east',  rank: 0 },
      { sx: 6.84, sz: 8.174, tx6: 9.26, tz6: 5.60, tx10: 10.36, tz10: 5.60, rot: 0,            aisle: 'north', rank: 2 },
      { sx: 6.84, sz: 8.106, tx6: 8.64, tz6: 5.60, tx10: 9.76,  tz10: 5.60, rot: 0,            aisle: 'north', rank: 4 },
      { sx: 7.36, sz: 8.242, tx6: 8.00, tz6: 6.27, tx10: 7.99,  tz10: 6.27, rot: Math.PI / 2,  aisle: 'west',  rank: 1 },
      { sx: 7.36, sz: 8.174, tx6: 9.26, tz6: 6.94, tx10: 10.36, tz10: 6.94, rot: Math.PI,      aisle: 'south', rank: 3 },
      { sx: 7.36, sz: 8.106, tx6: 8.64, tz6: 6.94, tx10: 9.76,  tz10: 6.94, rot: Math.PI,      aisle: 'south', rank: 5 },
      { sx: 6.84, sz: 8.038, tx6: 6.84, tz6: 8.038, tx10: 9.16, tz10: 5.60, rot: 0,            aisle: 'north', rank: 6, extraRank: 0 },
      { sx: 6.84, sz: 7.970, tx6: 6.84, tz6: 7.970, tx10: 8.56, tz10: 5.60, rot: 0,            aisle: 'north', rank: 8, extraRank: 2 },
      { sx: 7.36, sz: 8.038, tx6: 7.36, tz6: 8.038, tx10: 9.16, tz10: 6.94, rot: Math.PI,      aisle: 'south', rank: 7, extraRank: 1 },
      { sx: 7.36, sz: 7.970, tx6: 7.36, tz6: 7.970, tx10: 8.56, tz10: 6.94, rot: Math.PI,      aisle: 'south', rank: 9, extraRank: 3 }
    ];

    const chairs = seatSpecs.map((sp, idx) => {
      const ch = createFoldingChair();
      const track6 = (idx < 6) ? makeChairTrack(buildWaypoints(sp.sx, sp.sz, sp.tx6, sp.tz6, sp.aisle), 0, sp.rot) : null;
      const track10 = makeChairTrack(buildWaypoints(sp.sx, sp.sz, sp.tx10, sp.tz10, sp.aisle), 0, sp.rot);
      ch.root.position.set(sp.sx, 0, sp.sz);
      return { ...ch, track6, track10, spec: sp };
    });

    function updateChairAlongTrack(cObj, tr, destX, destZ, localU) {
      if (localU <= 0.0001) {
        cObj.root.position.set(cObj.spec.sx, 0, cObj.spec.sz);
        cObj.root.rotation.y = tr.startRot;
        cObj.setFoldState(1.0);
        return;
      }
      if (localU >= 0.9999) {
        cObj.root.position.set(destX, 0, destZ);
        cObj.root.rotation.y = tr.endRot;
        cObj.setFoldState(0.0);
        return;
      }
      const easedDist = smooth01(0, 1, localU) * tr.total;
      let rem = easedDist, px = destX, pz = destZ, heading = tr.endRot;
      for (let i = 0; i < tr.segs.length; i++) {
        const sg = tr.segs[i];
        if (rem <= sg.len || i === tr.segs.length - 1) {
          const st = sg.len > 1e-4 ? Math.min(1, rem / sg.len) : 1;
          px = sg.x0 + (sg.x1 - sg.x0) * st;
          pz = sg.z0 + (sg.z1 - sg.z0) * st;
          heading = sg.heading;
          break;
        }
        rem -= sg.len;
      }
      const lift = Math.sin(Math.min(1, localU / 0.92) * Math.PI) * 0.024 * (localU < 0.92 ? 1 : 0);
      cObj.root.position.set(px, lift, pz);
      const intoMove = smooth01(0.02, 0.18, localU);
      const intoFinal = smooth01(0.76, 0.98, localU);
      const midYaw = lerpAngleShort(tr.startRot, heading, intoMove);
      cObj.root.rotation.y = lerpAngleShort(midYaw, tr.endRot, intoFinal);
      const unfold = smooth01(0.56, 0.90, localU);
      cObj.setFoldState(1.0 - unfold);
    }

    function ensureStorageDoorOpen() {
      for (let i = 0; i < interactiveDoors.length; i++) {
        const d = interactiveDoors[i];
        if (Math.abs(d.pivot.position.x - 6.48) < 0.12 && Math.abs(d.pivot.position.z - 9.51) < 0.12 && !d.isOpen) {
          d.isOpen = true;
          d.pivot.rotation.y = d.openAngle;
        }
      }
    }

    function applyArmchairPose(armT) {
      lp.armchairGrp.position.set(10.85 + (11.50 - 10.85) * armT, 0, 5.56 + (4.92 - 5.56) * armT);
      lp.armchairGrp.rotation.y = -2.42 + (-2.18 - (-2.42)) * armT;
      lp.sideTableGrp.position.set(11.46 + (12.10 - 11.46) * armT, 0, 5.82 + (5.48 - 5.82) * armT);
      lp.armchairCollider.minX = lp.armchairGrp.position.x - 0.40;
      lp.armchairCollider.maxX = lp.armchairGrp.position.x + 0.40;
      lp.armchairCollider.minZ = lp.armchairGrp.position.z - 0.40;
      lp.armchairCollider.maxZ = lp.armchairGrp.position.z + 0.40;
    }

    function applyLeafPose(lfObj, lt, targetZ) {
      const liftArc = Math.sin(lt * Math.PI) * 0.11;
      lfObj.mesh.position.y = 0.43 + (0.763 - 0.43) * lt + liftArc;
      lfObj.mesh.position.z = lfObj.storedZ + (targetZ - lfObj.storedZ) * lt;
      lfObj.mesh.rotation.x = (Math.PI / 2) * (1 - lt);
    }

    function applyBadgesForRestState(restMode, fadeAlpha) {
      if (!restMode || fadeAlpha <= 0.01) {
        cp.consoleBtnTop.visible = false;
        cp.consoleBtnBot.visible = false;
        return;
      }
      cp.consoleBtnTop.visible = true;
      cp.consoleBtnBot.visible = true;
      if (restMode === 'closed') {
        cp.btnTopMat.map = cp.badgeOpen6Tex;
        cp.btnBotMat.map = cp.badgeOpen10Tex;
        cp.btnTopMat.opacity = 0.95 * fadeAlpha;
        cp.btnBotMat.opacity = 0.95 * fadeAlpha;
        cp.consoleBtnTop.position.set(0, 1.21, -0.10);
        cp.consoleBtnBot.position.set(0, 1.02, -0.10);
      } else if (restMode === 'open6') {
        cp.btnTopMat.map = cp.badgeExpand10Tex;
        cp.btnBotMat.map = cp.badgeFoldTex;
        cp.btnTopMat.opacity = 0.88 * fadeAlpha;
        cp.btnBotMat.opacity = 0.82 * fadeAlpha;
        cp.consoleBtnTop.position.set(0, 1.22, 0);
        cp.consoleBtnBot.position.set(0, 1.04, 0);
      } else {
        cp.btnTopMat.map = cp.badgeShrink6Tex;
        cp.btnBotMat.map = cp.badgeFoldTex;
        cp.btnTopMat.opacity = 0.88 * fadeAlpha;
        cp.btnBotMat.opacity = 0.82 * fadeAlpha;
        cp.consoleBtnTop.position.set(0, 1.22, 0);
        cp.consoleBtnBot.position.set(0, 1.04, 0);
      }
    }

    // Pair A: 'closed' (u=0) <-> 'open6' (u=1) — 147×92cm table, 2 middle leaves, 6 chairs, armchair stays put!
    function evalClosedTo6(u) {
      const p = Math.max(0, Math.min(1, u));
      if (p > 0.02 && p < 0.99) ensureStorageDoorOpen();

      applyArmchairPose(0); // Armchair stays comfortably in its everyday living room spot!

      const pullOutT = smooth01(0.00, 0.16, p);
      const placeT = smooth01(0.12, 0.36, p);
      const midZ = 7.545 + (6.56 - 7.545) * pullOutT;
      cp.consoleRoot.position.set(8.80 + (8.95 - 8.80) * placeT, 0, midZ + (6.27 - midZ) * placeT);
      cp.consoleRoot.rotation.y = (Math.PI / 2) * placeT;

      const railOpenT = smooth01(0.32, 0.50, p);
      const spanOffset = 0.52 * railOpenT; // ±0.52 + ±0.215 = ±0.735 -> 1.47m total!
      cp.endNegGrp.position.z = -spanOffset;
      cp.endPosGrp.position.z = spanOffset;
      const railScaleZ = 0.36 + 1.02 * railOpenT;
      cp.railL.scale.z = railScaleZ;
      cp.railR.scale.z = railScaleZ;
      cp.centerLeg.scale.y = 0.54 + (0.746 - 0.54) * railOpenT;
      cp.centerLeg.position.y = 0.44 + (0.373 - 0.44) * railOpenT;

      // Only the 2 middle leaves (li=1 -> -0.26, li=2 -> +0.26) unfold; outer 2 stay tucked inside center bay!
      applyLeafPose(cp.extensionLeaves[0], 0, -0.78);
      applyLeafPose(cp.extensionLeaves[1], smooth01(0.38, 0.52, p), -0.26);
      applyLeafPose(cp.extensionLeaves[2], smooth01(0.43, 0.57, p),  0.26);
      applyLeafPose(cp.extensionLeaves[3], 0,  0.78);

      const vaseSettle = smooth01(0.50, 0.64, p);
      const vaseRideZ = spanOffset * (1 - vaseSettle);
      cp.consoleVaseA.position.set(0.26 * (1 - vaseSettle * 0.72), 0.780, -0.02 - vaseRideZ * 0.85 - 0.10 * vaseSettle);
      cp.consoleVaseB.position.set(-0.26 * (1 - vaseSettle * 0.72), 0.780, 0.02 + vaseRideZ * 0.85 + 0.10 * vaseSettle);

      cp.tableShadow.scale.set(1.0, 1.0 + 1.92 * railOpenT, 1.0);
      cp.consoleGlowRim.scale.set(1.0, 1.0 + 1.92 * railOpenT, 1.0);
      cp.hitProxy.scale.set(1.0, 1.0, 1.0 + 1.95 * railOpenT);

      for (let ci = 0; ci < 6; ci++) {
        const rk = chairs[ci].spec.rank; // 0..5
        const cStart = 0.46 + rk * 0.052;
        const cEnd = cStart + 0.28;
        const cu = Math.max(0, Math.min(1, (p - cStart) / (cEnd - cStart)));
        updateChairAlongTrack(chairs[ci], chairs[ci].track6, chairs[ci].spec.tx6, chairs[ci].spec.tz6, cu);
      }
      for (let ci = 6; ci < 10; ci++) {
        updateChairAlongTrack(chairs[ci], chairs[ci].track10, chairs[ci].spec.tx10, chairs[ci].spec.tz10, 0);
      }

      if (p < 0.25) {
        diningTableCollider.minX = -99; diningTableCollider.maxX = -98;
        diningTableCollider.minZ = -99; diningTableCollider.maxZ = -98;
      } else {
        diningTableCollider.minX = 8.22; diningTableCollider.maxX = 9.68;
        diningTableCollider.minZ = 5.82; diningTableCollider.maxZ = 6.72;
      }

      if (p < 0.04) applyBadgesForRestState('closed', 1 - p / 0.04);
      else if (p > 0.96) applyBadgesForRestState('open6', (p - 0.96) / 0.04);
      else applyBadgesForRestState(null, 0);
    }

    // Pair B: 'closed' (u=0) <-> 'open10' (u=1) — 251×92cm table, all 4 leaves, all 10 chairs, armchair nudges inward!
    function evalClosedTo10(u) {
      const p = Math.max(0, Math.min(1, u));
      if (p > 0.02 && p < 0.99) ensureStorageDoorOpen();

      applyArmchairPose(smooth01(0.00, 0.34, p));

      const pullOutT = smooth01(0.00, 0.15, p);
      const placeT = smooth01(0.11, 0.34, p);
      const midZ = 7.545 + (6.56 - 7.545) * pullOutT;
      cp.consoleRoot.position.set(8.80 + (9.46 - 8.80) * placeT, 0, midZ + (6.27 - midZ) * placeT);
      cp.consoleRoot.rotation.y = (Math.PI / 2) * placeT;

      const railOpenT = smooth01(0.30, 0.48, p);
      const spanOffset = 1.04 * railOpenT;
      cp.endNegGrp.position.z = -spanOffset;
      cp.endPosGrp.position.z = spanOffset;
      const railScaleZ = 0.36 + 2.04 * railOpenT;
      cp.railL.scale.z = railScaleZ;
      cp.railR.scale.z = railScaleZ;
      cp.centerLeg.scale.y = 0.54 + (0.746 - 0.54) * railOpenT;
      cp.centerLeg.position.y = 0.44 + (0.373 - 0.44) * railOpenT;

      for (let li = 0; li < cp.extensionLeaves.length; li++) {
        const lfObj = cp.extensionLeaves[li];
        const lStart = 0.36 + li * 0.042;
        applyLeafPose(lfObj, smooth01(lStart, lStart + 0.13, p), lfObj.targetZ);
      }

      const vaseSettle = smooth01(0.50, 0.64, p);
      const vaseRideZ = spanOffset * (1 - vaseSettle);
      cp.consoleVaseA.position.set(0.26 * (1 - vaseSettle * 0.72), 0.780, -0.02 - vaseRideZ * 0.85 - 0.12 * vaseSettle);
      cp.consoleVaseB.position.set(-0.26 * (1 - vaseSettle * 0.72), 0.780, 0.02 + vaseRideZ * 0.85 + 0.12 * vaseSettle);

      cp.tableShadow.scale.set(1.0, 1.0 + 3.85 * railOpenT, 1.0);
      cp.consoleGlowRim.scale.set(1.0, 1.0 + 3.85 * railOpenT, 1.0);
      cp.hitProxy.scale.set(1.0, 1.0, 1.0 + 3.90 * railOpenT);

      for (let ci = 0; ci < chairs.length; ci++) {
        const rk = chairs[ci].spec.rank; // 0..9
        const cStart = 0.44 + rk * 0.036;
        const cEnd = cStart + 0.236;
        const cu = Math.max(0, Math.min(1, (p - cStart) / (cEnd - cStart)));
        updateChairAlongTrack(chairs[ci], chairs[ci].track10, chairs[ci].spec.tx10, chairs[ci].spec.tz10, cu);
      }

      if (p < 0.25) {
        diningTableCollider.minX = -99; diningTableCollider.maxX = -98;
        diningTableCollider.minZ = -99; diningTableCollider.maxZ = -98;
      } else {
        diningTableCollider.minX = 8.21; diningTableCollider.maxX = 10.71;
        diningTableCollider.minZ = 5.82; diningTableCollider.maxZ = 6.72;
      }

      if (p < 0.04) applyBadgesForRestState('closed', 1 - p / 0.04);
      else if (p > 0.96) applyBadgesForRestState('open10', (p - 0.96) / 0.04);
      else applyBadgesForRestState(null, 0);
    }

    // Pair C: 'open6' (u=0) <-> 'open10' (u=1) — Smooth direct expansion/contraction between 6 & 10 diners!
    function eval6To10(u) {
      const p = Math.max(0, Math.min(1, u));
      if (p > 0.02 && p < 0.99) ensureStorageDoorOpen();

      applyArmchairPose(smooth01(0.00, 0.36, p));

      const extT = smooth01(0.04, 0.40, p);
      cp.consoleRoot.position.set(8.95 + (9.46 - 8.95) * extT, 0, 6.27);
      cp.consoleRoot.rotation.y = Math.PI / 2;

      const spanOffset = 0.52 + 0.52 * extT;
      cp.endNegGrp.position.z = -spanOffset;
      cp.endPosGrp.position.z = spanOffset;
      const railScaleZ = 1.38 + 1.02 * extT;
      cp.railL.scale.z = railScaleZ;
      cp.railR.scale.z = railScaleZ;
      cp.centerLeg.scale.y = 0.746;
      cp.centerLeg.position.y = 0.373;

      // Inner 2 leaves stay flat; outer 2 leaves (li=0, li=3) unfold/fold cleanly while rails are open!
      applyLeafPose(cp.extensionLeaves[0], smooth01(0.28, 0.48, p), -0.78);
      applyLeafPose(cp.extensionLeaves[1], 1.0, -0.26);
      applyLeafPose(cp.extensionLeaves[2], 1.0,  0.26);
      applyLeafPose(cp.extensionLeaves[3], smooth01(0.34, 0.54, p),  0.78);

      cp.consoleVaseA.position.set(0.26 * 0.28, 0.780, -0.02 - (0.10 + 0.02 * extT));
      cp.consoleVaseB.position.set(-0.26 * 0.28, 0.780, 0.02 + (0.10 + 0.02 * extT));

      const scaleAdd = 1.92 + (3.85 - 1.92) * extT;
      cp.tableShadow.scale.set(1.0, 1.0 + scaleAdd, 1.0);
      cp.consoleGlowRim.scale.set(1.0, 1.0 + scaleAdd, 1.0);
      cp.hitProxy.scale.set(1.0, 1.0, 1.0 + 1.95 + (3.90 - 1.95) * extT);

      // Existing 6 chairs glide smoothly between their 6-seat & 10-seat positions
      const slideT = smooth01(0.06, 0.46, p);
      const slideLift = Math.sin(slideT * Math.PI) * 0.015;
      for (let ci = 0; ci < 6; ci++) {
        const sp = chairs[ci].spec;
        chairs[ci].root.position.set(
          sp.tx6 + (sp.tx10 - sp.tx6) * slideT,
          slideLift,
          sp.tz6 + (sp.tz10 - sp.tz6) * slideT
        );
        chairs[ci].root.rotation.y = sp.rot;
        chairs[ci].setFoldState(0.0);
      }
      // Additional 4 chairs march out of / back into Storage Room
      for (let ci = 6; ci < 10; ci++) {
        const erk = chairs[ci].spec.extraRank; // 0..3
        const cStart = 0.44 + erk * 0.085;
        const cEnd = cStart + 0.30;
        const cu = Math.max(0, Math.min(1, (p - cStart) / (cEnd - cStart)));
        updateChairAlongTrack(chairs[ci], chairs[ci].track10, chairs[ci].spec.tx10, chairs[ci].spec.tz10, cu);
      }

      if (p < 0.50) {
        diningTableCollider.minX = 8.22; diningTableCollider.maxX = 9.68;
        diningTableCollider.minZ = 5.82; diningTableCollider.maxZ = 6.72;
      } else {
        diningTableCollider.minX = 8.21; diningTableCollider.maxX = 10.71;
        diningTableCollider.minZ = 5.82; diningTableCollider.maxZ = 6.72;
      }

      if (p < 0.04) applyBadgesForRestState('open6', 1 - p / 0.04);
      else if (p > 0.96) applyBadgesForRestState('open10', (p - 0.96) / 0.04);
      else applyBadgesForRestState(null, 0);
    }

    // State machine managing smooth transitions between 'closed', 'open6', and 'open10'
    let curMode = 'closed';
    let activePair = null; // { pair: 'A'|'B'|'C', u: 0..1, targetU: 0|1, speed: number, doneMode: string }
    let queuedMode = null;

    function applyPairState(pairId, u) {
      if (pairId === 'A') evalClosedTo6(u);
      else if (pairId === 'B') evalClosedTo10(u);
      else eval6To10(u);
    }

    function startDirectTransition(fromM, toM) {
      if (fromM === toM) return;
      if ((fromM === 'closed' && toM === 'open6') || (fromM === 'open6' && toM === 'closed')) {
        const fwd = toM === 'open6';
        activePair = { pair: 'A', u: fwd ? 0 : 1, targetU: fwd ? 1 : 0, speed: 0.24, doneMode: toM };
      } else if ((fromM === 'closed' && toM === 'open10') || (fromM === 'open10' && toM === 'closed')) {
        const fwd = toM === 'open10';
        activePair = { pair: 'B', u: fwd ? 0 : 1, targetU: fwd ? 1 : 0, speed: 0.20, doneMode: toM };
      } else {
        const fwd = toM === 'open10';
        activePair = { pair: 'C', u: fwd ? 0 : 1, targetU: fwd ? 1 : 0, speed: 0.26, doneMode: toM };
      }
      applyPairState(activePair.pair, activePair.u);
    }

    function setTargetMode(modeStr, instant) {
      const next = (modeStr === 'open6' || modeStr === 6 || modeStr === '6') ? 'open6'
                 : (modeStr === 'open10' || modeStr === 10 || modeStr === '10' || modeStr === 1 || modeStr === '1') ? 'open10'
                 : 'closed';
      queuedMode = null;
      if (instant) {
        activePair = null;
        curMode = next;
        if (next === 'closed') evalClosedTo6(0);
        else if (next === 'open6') evalClosedTo6(1);
        else evalClosedTo10(1);
        return;
      }
      if (!activePair) {
        startDirectTransition(curMode, next);
        return;
      }
      // If reversing current active pair mid-animation, smoothly reverse direction in-place!
      const endpoints = activePair.pair === 'A' ? ['closed', 'open6']
                      : activePair.pair === 'B' ? ['closed', 'open10']
                      : ['open6', 'open10'];
      if (next === endpoints[0]) {
        activePair.targetU = 0;
        activePair.doneMode = endpoints[0];
      } else if (next === endpoints[1]) {
        activePair.targetU = 1;
        activePair.doneMode = endpoints[1];
      } else {
        queuedMode = next;
      }
    }

    function resolveHitAction(hitObj) {
      const effMode = activePair ? activePair.doneMode : curMode;
      if (hitObj === cp.consoleBtnTop) {
        if (effMode === 'closed') return 'open6';
        if (effMode === 'open6') return 'open10';
        return 'open6';
      }
      if (hitObj === cp.consoleBtnBot) {
        if (effMode === 'closed') return 'open10';
        return 'closed';
      }
      // Clicking the wooden console body itself cycles closed -> open6 -> open10 -> closed
      if (effMode === 'closed') return 'open6';
      if (effMode === 'open6') return 'open10';
      return 'closed';
    }

    function tick(dt, nowMs, hoveredObj) {
      if (activePair) {
        const step = dt * activePair.speed;
        if (activePair.u < activePair.targetU) activePair.u = Math.min(activePair.targetU, activePair.u + step);
        else activePair.u = Math.max(activePair.targetU, activePair.u - step);
        applyPairState(activePair.pair, activePair.u);
        if (Math.abs(activePair.u - activePair.targetU) < 0.0002) {
          curMode = activePair.doneMode;
          activePair = null;
          if (queuedMode && queuedMode !== curMode) {
            const q = queuedMode;
            queuedMode = null;
            startDirectTransition(curMode, q);
          }
        }
      }

      const wave = 0.5 + 0.5 * Math.sin(nowMs * 0.0034);
      const isClosedRest = (!activePair && curMode === 'closed');
      const closedWeight = isClosedRest ? 1.0 : 0.28;
      if (hoveredObj) {
        cp.consoleOakMat.emissiveIntensity = 0.28;
        cp.consoleGlowRimMat.opacity = 0.70;
      } else {
        cp.consoleOakMat.emissiveIntensity = (0.04 + 0.17 * wave) * closedWeight;
        cp.consoleGlowRimMat.opacity = (0.14 + 0.42 * wave) * (isClosedRest ? 1.0 : 0.20);
      }

      if (cp.consoleBtnTop.visible) {
        const bob = Math.sin(nowMs * 0.0034) * 0.014;
        const baseTopY = (curMode === 'closed') ? 1.21 : 1.22;
        const baseBotY = (curMode === 'closed') ? 1.02 : 1.04;
        cp.consoleBtnTop.position.y = baseTopY + bob;
        cp.consoleBtnBot.position.y = baseBotY + bob;
        const topHover = hoveredObj === cp.consoleBtnTop;
        const botHover = hoveredObj === cp.consoleBtnBot;
        cp.consoleBtnTop.scale.set(topHover ? 0.81 : 0.76, topHover ? 0.168 : 0.158, 1);
        cp.consoleBtnBot.scale.set(botHover ? 0.81 : 0.76, botHover ? 0.168 : 0.158, 1);
      }
    }

    evalClosedTo6(0);
    return {
      hitTargets: cp.consoleHitTargets,
      chairs,
      getMode: () => (activePair ? activePair.doneMode : curMode),
      setTargetMode,
      resolveHitAction,
      tick
    };
  })();

