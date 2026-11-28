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
      const lx = pos.getX(i), ly = pos.getY(i) + 0.15; // 0..0.30 along blade
      const u = ly / 0.30;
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
      const lx = pos.getX(i), ly = pos.getY(i) + 0.044; // 0 (stem base) .. 0.088 (pointed tip)
      const u = ly / 0.088;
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
    makeVase([[0, 0], [0.12 * s, 0], [0.155 * s, 0.12 * s], [0.16 * s, 0.28 * s], [0.145 * s, 0.30 * s], [0.135 * s, 0.27 * s]], MAT.nobiliaCashmere, 0, 0, 0, g);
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
      rbox(0.494, 2.18, 0.42, 0.008, MAT.nobiliaCashmere, 6.80 + i * 0.50, 1.10, 7.58);
    }
    rbox(1.50, 0.014, 0.432, 0.004, MAT.matteBlack, 7.30, 0.90, 7.58); // Sleek shadow-line handle groove

    // Center Fluted Console Niche (X = 8.05 .. 9.55) with OPEN upper oak shelves
    rbox(1.50, 0.028, 0.40, 0.005, MAT.nobiliaOak, 8.80, 1.82, 7.58);
    rbox(1.50, 0.028, 0.42, 0.005, MAT.nobiliaOak, 8.80, 2.185, 7.58);
    box(1.46, 0.36, 0.022, MAT.nobiliaOak, 8.80, 2.00, 7.775);
    rbox(0.024, 0.35, 0.38, 0.004, MAT.nobiliaOak, 8.80, 2.00, 7.58);
    rbox(0.03, 2.20, 0.42, 0.005, MAT.nobiliaOak, 8.065, 1.10, 7.58);
    rbox(0.03, 2.20, 0.42, 0.005, MAT.nobiliaOak, 9.535, 1.10, 7.58);
    const fluted = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.82), MAT.flutedEntryPanel);
    fluted.rotation.y = Math.PI;
    fluted.position.set(8.80, 0.91, 7.77);
    worldGroup.add(fluted);

    // Articulated Extendable Console-to-10-Seat Dining Table (92×43×78cm closed -> 251×92×78cm open!)
    const consoleRoot = new THREE.Group();
    consoleRoot.position.set(8.80, 0, 7.545); // Tucked inside Entry Closet Niche at everyday rest
    worldGroup.add(consoleRoot);

    // Dedicated interactive oak material with gentle warm-gold "wink" highlight pulse!
    const consoleOakMat = MAT.lightNaturalOak.clone();
    consoleOakMat.emissive = new THREE.Color(0xf5cb86);
    consoleOakMat.emissiveIntensity = 0.12;

    const consoleHitTargets = [];
    function tagConsoleHit(mesh) {
      consoleHitTargets.push(mesh);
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

    // Sleek Floating 3D Interactive Callout Pill ("✨ לחצו לפתיחת שולחן") bobbing gently above console
    function makeBadgeTex(label) {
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
      ctx.fillStyle = 'rgba(20, 24, 31, 0.86)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(235, 196, 134, 0.92)';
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
    const badgeOpenTex = makeBadgeTex('✨ לחצו לפתיחת שולחן (10 מקומות)');
    const badgeFoldTex = makeBadgeTex('↺ לחצו לקיפול השולחן');
    const consoleBadgeMat = new THREE.SpriteMaterial({ map: badgeOpenTex, transparent: true, opacity: 0.95, depthWrite: false });
    const consoleBadge = new THREE.Sprite(consoleBadgeMat);
    consoleBadge.scale.set(0.80, 0.168, 1);
    consoleBadge.position.set(0, 1.04, -0.10);
    consoleRoot.add(consoleBadge);
    tagConsoleHit(consoleBadge);

    // Generous invisible tap/click proxy inside consoleRoot so mobile taps register effortlessly
    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.82, 0.52),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitProxy.position.set(0, 0.41, 0);
    consoleRoot.add(hitProxy);
    tagConsoleHit(hitProxy);

    // 1. Sliding End-Frame -Z (pulls to -1.04m when extended -> outer edge -1.255m)
    const endNegGrp = new THREE.Group();
    consoleRoot.add(endNegGrp);
    tagConsoleHit(rbox(0.92, 0.034, 0.215, 0.006, consoleOakMat, 0, 0.763, -0.1075, endNegGrp));
    tagConsoleHit(rbox(0.90, 0.105, 0.042, 0.005, consoleOakMat, 0, 0.700, -0.190, endNegGrp));
    for (const sx of [-0.395, 0.395]) {
      tagConsoleHit(rbox(0.125, 0.746, 0.202, 0.006, consoleOakMat, sx, 0.373, -0.110, endNegGrp));
    }

    // 2. Sliding End-Frame +Z (pulls to +1.04m when extended -> outer edge +1.255m)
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

    // Framed 3D Relief Wall Art + Upper Shelf Marshall Speaker & Trailing Plant inside Niche
    rbox(0.56, 0.56, 0.026, 0.008, MAT.lightNaturalOak, 8.80, 1.36, 7.75);
    rbox(0.51, 0.51, 0.030, 0.004, MAT.ceramicWhite, 8.80, 1.36, 7.746);
    for (let wv = -0.15; wv <= 0.15; wv += 0.075) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.009, 10, 24, Math.PI), MAT.nobiliaCashmere);
      arc.position.set(8.80, 1.31 + wv * 0.5, 7.73);
      worldGroup.add(arc);
    }
    rbox(0.28, 0.16, 0.15, 0.018, MAT.matteBlack, 9.18, 1.915, 7.56); // Rounded Marshall speaker
    rbox(0.24, 0.11, 0.008, 0.004, MAT.fabricSand, 9.18, 1.91, 7.484);
    box(0.24, 0.022, 0.01, MAT.antiqueBrass, 9.18, 1.955, 7.482);
    addShelfPottedPlant(8.38, 1.834, 7.56, 1.00); // Regular upright potted plant on niche shelf (no trailing vines)

    // Export console references to diningHostingSystem (initialized below)
    window._diningConsoleParts = {
      consoleRoot, consoleOakMat, consoleGlowRim, consoleGlowRimMat,
      consoleBadge, consoleBadgeMat, badgeOpenTex, badgeFoldTex,
      hitProxy, tableShadow, endNegGrp, endPosGrp,
      railL, railR, centerLeg, extensionLeaves, consoleVaseA, consoleVaseB, consoleHitTargets
    };

    // East Section: 2 chamfered cashmere doors + Rounded Oak Display End
    rbox(0.594, 2.18, 0.42, 0.008, MAT.nobiliaCashmere, 9.85, 1.10, 7.58);
    rbox(0.594, 2.18, 0.42, 0.008, MAT.nobiliaCashmere, 10.45, 1.10, 7.58);
    rbox(1.20, 0.014, 0.432, 0.004, MAT.matteBlack, 10.15, 0.90, 7.58);
    cyl(0.21, 0.21, 0.72, 24, MAT.nobiliaOak, 10.98, 0.36, 7.58);
    rbox(0.24, 0.72, 0.42, 0.006, MAT.nobiliaOak, 10.87, 0.36, 7.58);
    cyl(0.21, 0.21, 0.68, 24, MAT.nobiliaOak, 10.98, 1.86, 7.58);
    rbox(0.24, 0.68, 0.42, 0.006, MAT.nobiliaOak, 10.87, 1.86, 7.58);
    box(0.42, 0.80, 0.22, MAT.nobiliaOak, 10.96, 1.12, 7.68);
    cyl(0.21, 0.21, 0.025, 24, MAT.nobiliaOak, 10.98, 1.12, 7.58);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 14, 28, Math.PI), MAT.ceramicWhite);
    arch.position.set(10.96, 1.14, 7.54);
    worldGroup.add(arch);
  })();

  // =========================================================================
  // 2. KITCHEN: Exact Nobilia Signed Plan (p2/p3/p4), Smooth Silver Fridge,
  //    Unified Taj Mahal Quartzite, MILAN Dark Silver Faucet & 318×100 Island
  // =========================================================================
  (function buildKitchen() {
    addCollider(4.60, 5.35, 5.58, 6.35);
    addCollider(4.90, 1.95, 5.58, 5.35);
    addCollider(6.56, 2.23, 7.64, 5.42);
    addContactShadow(5.18, 4.10, 0.85, 4.40, 0.42);
    addContactShadow(7.10, 3.82, 1.25, 3.35, 0.48);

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

    const gRailMat = new THREE.MeshStandardMaterial({ color: 0x5c5852, roughness: 0.45, metalness: 0.25 });
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xbcb5aa, roughness: 0.55 });

    // A. Smooth Clean Silver 4-Door Refrigerator (Z = 5.39 .. 6.35 — 96cm niche per Nobilia p2, zero stripes!)
    box(0.68, 1.82, 0.92, MAT.fridgeSilver, 5.10, 0.91, 5.87);
    for (const [dy, dh] of [[1.37, 0.88], [0.45, 0.86]]) {
      for (const dz of [5.635, 6.105]) {
        rbox(0.055, dh, 0.452, 0.012, MAT.fridgeSilver, 5.48, dy, dz);
      }
    }
    // Thin horizontal & vertical door seam shadow grooves
    box(0.012, 0.014, 0.91, MAT.aluGraphite, 5.502, 0.905, 5.87);
    box(0.012, 1.76, 0.010, MAT.aluGraphite, 5.502, 0.91, 5.87);
    // Cashmere upper deep 2-door cabinet above fridge (Y = 1.86 .. 2.52)
    rbox(0.64, 0.66, 0.472, 0.007, MAT.nobiliaCashmere, 5.22, 2.19, 5.63);
    rbox(0.64, 0.66, 0.472, 0.007, MAT.nobiliaCashmere, 5.22, 2.19, 6.11);

    // B. 60cm Built-In Tall Column (Z = 4.79 .. 5.39 per Nobilia p2):
    //    Full Cashmere cabinet cheek on North face (Z=4.798) covering appliance sides + Taj Mahal stone cladding facing sink!
    box(0.56, 0.10, 0.60, plinthMat, 5.18, 0.05, 5.09);
    box(0.58, 2.42, 0.56, MAT.nobiliaCashmere, 5.19, 1.31, 5.10);                  // Enclosed Cashmere tall carcass
    rbox(0.624, 2.42, 0.022, 0.004, MAT.nobiliaCashmere, 5.212, 1.31, 4.801);      // Full-depth Cashmere cabinet side panel facing sink!
    rbox(0.024, 0.365, 0.588, 0.006, MAT.nobiliaCashmere, 5.512, 0.285, 5.09);     // Bottom UPBOX drawer
    rbox(0.024, 0.365, 0.588, 0.006, MAT.nobiliaCashmere, 5.512, 0.675, 5.09);     // Second drawer
    // Built-in Oven front face (strictly recessed inside cabinet cheeks Z = 4.82..5.37 so sides never show!)
    rbox(0.032, 0.57, 0.565, 0.006, MAT.ovenGlass, 5.510, 1.165, 5.095);
    box(0.012, 0.085, 0.560, MAT.brushedNickel, 5.526, 1.39, 5.095);
    box(0.016, 0.026, 0.09, MAT.lampGlow, 5.530, 1.39, 5.095);
    cyl(0.009, 0.009, 0.49, 14, MAT.brushedNickel, 5.552, 1.31, 5.095).rotation.x = Math.PI / 2;
    // Built-in Microwave front face above Oven (Y = 1.46 .. 1.83, strictly inside cabinet side panel!)
    rbox(0.032, 0.37, 0.565, 0.006, MAT.ovenGlass, 5.510, 1.645, 5.095);
    rbox(0.014, 0.34, 0.54, 0.005, MAT.brushedNickel, 5.526, 1.645, 5.095);
    rbox(0.020, 0.27, 0.42, 0.006, MAT.ovenGlass, 5.532, 1.645, 5.13);
    box(0.022, 0.020, 0.055, MAT.lampGlow, 5.534, 1.71, 4.88);
    // Cashmere Touch-Open Upper Door above Microwave (Y = 1.84 .. 2.52)
    rbox(0.024, 0.67, 0.588, 0.007, MAT.nobiliaCashmere, 5.512, 2.18, 5.09);

    // C. Sink Counter Run (Z = 1.95 .. 4.79 = 284 cm, EXACT per Nobilia Signed Plan p2!):
    //    From Oven Tower (Z=4.79) to North Wall (Z=1.95):
    //    1) 60cm 2-Drawer unit (4.19..4.79)
    //    2) 100cm 2-Door Sink Cabinet (3.19..4.19 -> two 50cm vertical doors!)
    //    3) 60cm Full-Height Integrated Dishwasher D.W door (2.59..3.19)
    //    4) 60cm 2-Drawer unit (1.98..2.59) + 3cm wall filler (1.95..1.98)
    box(0.54, 0.10, 2.84, plinthMat, 5.17, 0.05, 3.37); // 10cm recessed plinth
    // Carcass split around the 21cm-deep undermount sink basin (Z = 3.38..4.00) so the sink has true 3D depth!
    box(0.575, 0.78, 1.42, gRailMat, 5.19, 0.49, 2.66);  // North carcass (Z = 1.95..3.37)
    box(0.575, 0.78, 0.78, gRailMat, 5.19, 0.49, 4.40);  // South carcass (Z = 4.01..4.79)
    box(0.575, 0.58, 0.64, gRailMat, 5.19, 0.39, 3.69);  // Lower carcass beneath sink bowl (Y = 0.10..0.68)
    box(0.018, 0.20, 0.64, gRailMat, 5.471, 0.78, 3.69); // Front G-rail shadow channel behind top of sink doors
    rbox(0.024, 0.752, 0.028, 0.003, MAT.nobiliaCashmere, 5.495, 0.481, 1.965); // 3cm North filler

    // 1) South 60cm 2-Drawer module (Z = 4.19 .. 4.79)
    rbox(0.024, 0.362, 0.590, 0.006, MAT.nobiliaCashmere, 5.495, 0.286, 4.49);
    rbox(0.024, 0.362, 0.590, 0.006, MAT.nobiliaCashmere, 5.495, 0.676, 4.49);
    // 2) 100cm Sink Cabinet: TWO 50cm Hinged Full-Height Doors (Z = 3.19 .. 4.19, vertical center seam at Z=3.69!)
    rbox(0.024, 0.752, 0.490, 0.006, MAT.nobiliaCashmere, 5.495, 0.481, 3.44);
    rbox(0.024, 0.752, 0.490, 0.006, MAT.nobiliaCashmere, 5.495, 0.481, 3.94);
    // 3) 60cm Integrated Dishwasher (D.W): ONE Full-Height Door (Z = 2.59 .. 3.19)
    rbox(0.024, 0.752, 0.590, 0.006, MAT.nobiliaCashmere, 5.495, 0.481, 2.89);
    // 4) North 60cm 2-Drawer module (Z = 1.98 .. 2.59)
    rbox(0.024, 0.362, 0.596, 0.006, MAT.nobiliaCashmere, 5.495, 0.286, 2.285);
    rbox(0.024, 0.362, 0.596, 0.006, MAT.nobiliaCashmere, 5.495, 0.676, 2.285);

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
    box(0.008, 0.022, 0.604, stoneRimMat, 5.060, 0.891, 3.69);
    box(0.008, 0.022, 0.604, stoneRimMat, 5.440, 0.891, 3.69);
    box(0.388, 0.022, 0.008, stoneRimMat, 5.250, 0.891, 3.39);
    box(0.388, 0.022, 0.008, stoneRimMat, 5.250, 0.891, 3.99);

    // True 21cm-Deep 3D Recessed White Granite Undermount Sink (X = 5.06..5.44, Z = 3.39..3.99, Y = 0.692..0.880!)
    (function buildRecessedKitchenSink() {
      // Depth-shaded matte white granite wall texture (undermount lip shadow at top + soft corner AO at bottom!)
      const wc = makeCanvas(128, 128);
      const wctx = wc.getContext('2d');
      const vGrad = wctx.createLinearGradient(0, 0, 0, 128);
      vGrad.addColorStop(0.00, '#beb8ad'); // Crisp undermount shadow right beneath stone overhang
      vGrad.addColorStop(0.14, '#dfdbd2');
      vGrad.addColorStop(0.55, '#ece9e2'); // Clean matte white granite mid-wall
      vGrad.addColorStop(0.88, '#e2ded5');
      vGrad.addColorStop(1.00, '#ccc7bc'); // Soft coved bottom shadow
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

      // Basin floor texture with perimeter cove shading + subtle drainage lines converging to center strainer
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

      // 4 recessed 19cm vertical basin walls (Y = 0.692 .. 0.882)
      box(0.012, 0.190, 0.604, sinkWallMat, 5.056, 0.787, 3.69); // West (back) wall
      box(0.012, 0.190, 0.604, sinkWallMat, 5.444, 0.787, 3.69); // East (front) wall
      box(0.396, 0.190, 0.012, sinkWallMat, 5.250, 0.787, 3.386); // North side wall
      box(0.396, 0.190, 0.012, sinkWallMat, 5.250, 0.787, 3.994); // South side wall

      // Recessed sink floor at Y = 0.692 (21cm below the Y = 0.902 countertop!)
      box(0.396, 0.014, 0.608, sinkFloorMat, 5.250, 0.692, 3.69);

      // Recessed Stainless-Steel Basket Strainer Drain + Back-Wall Overflow Plate
      cyl(0.044, 0.042, 0.005, 24, MAT.kitchenFaucetSteel, 5.250, 0.699, 3.69);
      cyl(0.033, 0.030, 0.006, 22, MAT.matteBlack,         5.250, 0.700, 3.69);
      cyl(0.026, 0.024, 0.007, 20, MAT.brushedNickel,      5.250, 0.701, 3.69);
      cyl(0.005, 0.005, 0.012, 10, MAT.kitchenFaucetSteel, 5.250, 0.704, 3.69);
      // Overflow slot high on back basin wall
      rbox(0.006, 0.022, 0.056, 0.003, MAT.brushedNickel, 5.063, 0.832, 3.69);
      box(0.007, 0.007, 0.036, MAT.matteBlack, 5.064, 0.832, 3.69);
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

    // Upper Structura Dark-Brown Wood Wall Cabinets (matching Shira's kitchen renders, castShadow=false!)
    for (const [cz, cw] of [[3.45, 0.525], [3.985, 0.525], [4.52, 0.525]]) {
      const ud = rbox(0.37, 0.96, cw, 0.006, MAT.kitchenDarkOak, 5.085, 2.03, cz);
      ud.castShadow = false;
    }
    for (const cz of [2.875, 2.275]) {
      const ud2 = rbox(0.37, 0.60, 0.59, 0.006, MAT.kitchenDarkOak, 5.085, 2.21, cz);
      ud2.castShadow = false;
    }
    const uShelf = rbox(0.37, 0.025, 1.20, 0.005, MAT.kitchenDarkOak, 5.085, 1.562, 2.575); uShelf.castShadow = false;
    const uSide = rbox(0.022, 0.35, 0.37, 0.004, MAT.kitchenDarkOak, 5.085, 1.73, 1.98); uSide.castShadow = false;
    const uBack = box(0.02, 0.35, 1.20, MAT.kitchenDarkOak, 4.915, 1.73, 2.575); uBack.castShadow = false;
    addShelfPottedPlant(5.10, 1.575, 2.30, 0.94); // Regular upright potted plant on kitchen open shelf (no trailing vines)
    makeVase([[0, 0], [0.032, 0], [0.038, 0.05], [0.030, 0.09]], MAT.ceramicWhite, 5.12, 1.575, 2.82);
    makeVase([[0, 0], [0.028, 0], [0.034, 0.04], [0.026, 0.08]], MAT.nobiliaCashmere, 5.12, 1.575, 2.95);
    box(0.02, 0.012, 2.78, MAT.lampGlow, 5.18, 1.545, 3.37);

    // D. Kitchen Island (318×100 cm: X = 6.60..7.60, Z = 2.23..5.41, EXACT per Nobilia p3 & p4!)
    //    - Inner Side (X = 6.60 facing Sink, p3): 5cm filler + 40 + 90 + 80 (bottom + 2 half-height upper drawers!) + 80 cm
    //    - Outer Side (X = 7.60 facing Living, p4): 5cm filler + 100cm 2-DOOR CABINET (50+50cm!) + 190cm Oak Knee Recess
    box(0.58, 0.10, 2.94, plinthMat, 6.92, 0.05, 3.70); // Inner & middle recessed plinth
    box(0.92, 0.10, 1.04, plinthMat, 7.10, 0.05, 2.75); // Full-depth plinth under North 100cm 2-door cabinet
    box(0.62, 0.78, 2.94, gRailMat, 6.93, 0.49, 3.70);  // Dark carcass & G-rail channels for inner drawers

    // Inner Island Fronts (X = 6.608, facing Sink -X):
    //   5cm filler + 40cm SINGLE-DOOR SPICE CABINET + 90cm (2 drawers) + middle 80cm (1 bottom + 2 half-height upper drawers!) + South 80cm (2 drawers)
    rbox(0.024, 0.752, 0.046, 0.003, MAT.nobiliaCashmere, 6.608, 0.481, 2.255); // 5cm North wall filler
    rbox(0.024, 0.752, 0.390, 0.006, MAT.nobiliaCashmere, 6.608, 0.481, 2.48);  // 40cm Spice Pull-Out Cabinet (1 full-height door!)
    // 1) North 90cm unit under cooktop (Z = 2.68..3.58): 2 regular drawers
    rbox(0.024, 0.362, 0.890, 0.006, MAT.nobiliaCashmere, 6.608, 0.286, 3.13);
    rbox(0.024, 0.362, 0.890, 0.006, MAT.nobiliaCashmere, 6.608, 0.676, 3.13);
    // 2) Middle 80cm unit — 2nd from Mamad (Z = 3.58..4.38): regular bottom drawer + 2 half-height upper drawers!
    rbox(0.024, 0.362, 0.790, 0.006, MAT.nobiliaCashmere, 6.608, 0.286, 3.98);
    rbox(0.024, 0.172, 0.790, 0.005, MAT.nobiliaCashmere, 6.608, 0.581, 3.98);  // Lower half-height upper drawer
    rbox(0.024, 0.172, 0.790, 0.005, MAT.nobiliaCashmere, 6.608, 0.771, 3.98);  // Top half-height cutlery drawer
    // 3) South 80cm unit — 1st from Mamad (Z = 4.38..5.18): 2 regular drawers
    rbox(0.024, 0.362, 0.790, 0.006, MAT.nobiliaCashmere, 6.608, 0.286, 4.78);
    rbox(0.024, 0.362, 0.790, 0.006, MAT.nobiliaCashmere, 6.608, 0.676, 4.78);

    // Outer Island North End: 100cm 2-DOOR CASHMERE CABINET (Z = 2.23..3.28 = 5cm filler + two 50cm doors, per Nobilia p4 & kitchen_1.jpg!)
    box(0.36, 0.78, 1.04, gRailMat, 7.40, 0.49, 2.755); // Carcass behind 2-door outer cabinet
    rbox(0.024, 0.765, 0.046, 0.003, MAT.nobiliaCashmere, 7.588, 0.488, 2.255); // 5cm filler
    rbox(0.024, 0.765, 0.490, 0.006, MAT.nobiliaCashmere, 7.588, 0.488, 2.53);  // Left 50cm hinged door!
    rbox(0.024, 0.765, 0.490, 0.006, MAT.nobiliaCashmere, 7.588, 0.488, 3.03);  // Right 50cm hinged door!
    rbox(0.35, 0.78, 0.022, 0.004, MAT.nobiliaCashmere, 7.415, 0.49, 3.272);    // Clean return side into seating recess

    // Outer Island Seating Knee-Space Recess (Z = 3.28..5.18 = 190cm) in Lighter Warm Natural Oak + South Side Panel
    const islandSeatingLightOak = new THREE.MeshStandardMaterial({
      map: createWoodGrainVertical('#d5bd9c', 'rgba(92,64,38,0.11)'),
      emissive: 0xc9af8b, emissiveIntensity: 0.08,
      roughness: 0.45, envMapIntensity: 0.26
    });
    rbox(0.032, 0.87, 1.90, 0.006, islandSeatingLightOak, 7.24, 0.44, 4.23);      // Lighter warm oak knee-space panel facing living room!
    rbox(0.65, 0.78, 0.024, 0.005, MAT.nobiliaCashmere, 6.925, 0.49, 5.178);    // South cheek of drawer carcass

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

    // 4 Light Designer Barstools (3 along the 190cm Oak Seating Recess Z=3.28..5.18 + 1 at South Head — FACING ISLAND!)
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
      worldGroup.add(g);
    }
    addBarstool(7.64, 3.62, Math.PI / 2);
    addBarstool(7.64, 4.23, Math.PI / 2);
    addBarstool(7.64, 4.84, Math.PI / 2);
    addBarstool(7.10, 5.48, 0);

    // 3 Sculpted Ceramic Pendant Lamps over Island + Linear Track
    rbox(0.045, 0.035, 2.75, 0.008, MAT.doorHamadiaWhite, 5.65, 2.68, 3.50, ceilingGroup);
    for (const pz of [3.10, 3.85, 4.60]) {
      cyl(0.004, 0.004, 0.72, 8, MAT.matteBlack, 7.10, 2.34, pz, ceilingGroup);
      makeVase([[0.01, 0.08], [0.06, 0.07], [0.145, 0.015], [0.15, 0.0], [0.135, 0.0], [0.05, 0.055]], MAT.ceramicWhite, 7.10, 1.94, pz, ceilingGroup);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 16), MAT.lampGlow);
      globe.position.set(7.10, 1.93, pz);
      ceilingGroup.add(globe);
    }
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
    rbox(0.84, 0.26, 0.82, 0.06, MAT.sofaBeige, 0, 0.20, -0.02, chair, 4);
    const footRest = pillow(0.60, 0.22, 0.12, MAT.sofaBeige, 0, 0.23, 0.40, chair, 0.95);
    footRest.rotation.x = 0.18;
    const seatC = pillow(0.60, 0.19, 0.64, MAT.sofaBeige, 0, 0.41, 0.05, chair, 1.15);
    seatC.rotation.x = 0.05;
    for (const sx of [-0.36, 0.36]) {
      rbox(0.18, 0.34, 0.78, 0.065, MAT.sofaBeige, sx, 0.36, 0.0, chair, 4);
      const armPad = pillow(0.24, 0.15, 0.76, MAT.sofaBeige, sx * 0.98, 0.55, 0.03, chair, 1.25);
      armPad.rotation.z = sx > 0 ? -0.18 : 0.18;
    }
    const backFrame = rbox(0.72, 0.68, 0.18, 0.065, MAT.sofaBeige, 0, 0.68, -0.31, chair, 4);
    backFrame.rotation.x = -0.24;
    const lumbarP = pillow(0.62, 0.30, 0.20, MAT.sofaBeige, 0, 0.60, -0.20, chair, 1.22);
    lumbarP.rotation.x = -0.24;
    const headP = pillow(0.64, 0.32, 0.22, MAT.sofaBeige, 0, 0.89, -0.28, chair, 1.28);
    headP.rotation.x = -0.20;
    const accP = pillow(0.38, 0.24, 0.12, MAT.pillowLightCream, 0, 0.54, -0.08, chair, 1.15);
    accP.rotation.x = -0.32;
    worldGroup.add(chair);

    // Sculpted Pedestal Side Table beside recliner (glides with recliner during hosting)
    const sideTableGrp = new THREE.Group();
    sideTableGrp.position.set(11.46, 0, 5.82);
    addContactShadow(0, 0, 0.48, 0.48, 0.42, sideTableGrp);
    makeVase([[0, 0], [0.18, 0], [0.14, 0.10], [0.08, 0.24], [0.16, 0.40], [0.21, 0.44], [0, 0.44]], MAT.nobiliaCashmere, 0, 0, 0, sideTableGrp);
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
      makeVase([[0, 0], [0.028, 0], [0.035, 0.07], [0.020, 0.11]], MAT.nobiliaCashmere, -0.03, 0.500, -0.24, tvStand);

      worldGroup.add(tvStand);
    })();

    // Centered 77" Wall-Mounted OLED TV — Turned OFF (sleek black screen centered at tvZ = 3.92!)
    rbox(0.032, 1.00, 1.74, 0.010, MAT.matteBlack, 12.35, 1.48, tvZ);
    box(0.008, 0.95, 1.69, MAT.tvScreen, 12.332, 1.48, tvZ);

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
  //    Shira's Split Makeup Vanity (40/90 H=75 + 40/130 H=90) & 2.85m Sliding Closet
  // =========================================================================
  (function buildMasterBedroom() {
    addCollider(0.02, 0.00, 2.62, 0.20);

    // A. Shira's Custom Oak Headboard Wall (H=116cm, centered at X=1.32m, partially screening North window W1)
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

    // B. User's Real Honey-Oak Platform Bed (IMG_6059.JPG) — Centered at X = 1.32m with Sculpted Bedding!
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

    rbox(0.90, 0.12, 0.40, 0.008, MAT.lightNaturalOak, 0.47, 0.69, 3.15);
    rbox(0.86, 0.095, 0.02, 0.006, MAT.nobiliaCashmere, 0.47, 0.685, 2.95);
    cyl(0.012, 0.012, 0.016, 14, MAT.antiqueBrass, 0.47, 0.685, 2.935).rotation.x = Math.PI / 2;
    rbox(0.028, 0.75, 0.40, 0.006, MAT.lightNaturalOak, 0.034, 0.375, 3.15);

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

    rbox(1.30, 0.875, 0.39, 0.008, MAT.nobiliaCashmere, 1.57, 0.438, 3.155);
    rbox(1.31, 0.026, 0.405, 0.006, MAT.lightNaturalOak, 1.57, 0.888, 3.15);
    for (const dy of [0.13, 0.335, 0.54, 0.745]) {
      for (const dx of [1.245, 1.895]) {
        rbox(0.635, 0.19, 0.02, 0.006, MAT.nobiliaCashmere, dx, dy, 2.952);
        rbox(0.10, 0.010, 0.014, 0.003, MAT.antiqueBrass, dx, dy + 0.05, 2.94);
      }
    }
    rbox(1.18, 0.68, 0.028, 0.008, MAT.matteBlack, 1.57, 1.48, 3.33);
    box(1.13, 0.63, 0.008, MAT.tvScreen, 1.57, 1.48, 3.314);

    // D. Full-Length Master Suite Vestibule SLIDING Wardrobe (285×58 cm: X = 4.22..4.80, Z = 2.35..5.20)
    //    3 wide overlapping SLIDING doors on top & bottom aluminum tracks (NO hinged swing handles!)
    addCollider(4.20, 2.35, 4.80, 5.20);
    addContactShadow(4.46, 3.775, 0.74, 2.85, 0.48);
    box(0.53, 2.49, 2.84, MAT.nobiliaCashmere, 4.535, 1.245, 3.775); // Rear carcass
    box(0.06, 0.026, 2.84, MAT.aluSilverTrack, 4.245, 0.013, 3.775); // Bottom sliding track
    box(0.06, 0.028, 2.84, MAT.aluSilverTrack, 4.245, 2.485, 3.775); // Top sliding track
    // 3 overlapping sliding doors (~96cm each): North & South on rear track (X=4.252), Center on front track (X=4.226)
    const mSlideDoors = [
      [2.835, 4.252, 0.96],
      [3.775, 4.226, 0.97],
      [4.715, 4.252, 0.96]
    ];
    for (const [dz, dx, dw] of mSlideDoors) {
      rbox(0.022, 2.44, dw, 0.004, MAT.nobiliaCashmere, dx, 1.25, dz);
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
  // 6. MASTER BATHROOM: Carmel 122 Fluted Wood Vanity (Negev p19), Rose Gold PVD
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
    // Negev "כרמל תלוי מגירה 122 עץ" (122×47 cm Single Wide Fluted Wood Floating Drawer, p19.png!)
    addCollider(2.74, 0.98, 3.24, 2.22);
    addContactShadow(2.98, 1.60, 0.56, 1.24, 0.32);
    rbox(0.44, 0.42, 1.20, 0.008, MAT.warmPlatformWood, 2.97, 0.64, 1.60);
    rbox(0.022, 0.40, 1.19, 0.006, MAT.flutedCarmelWood, 3.195, 0.64, 1.60); // Vertically fluted wood front!
    rbox(0.48, 0.032, 1.22, 0.008, MAT.ceramicWhite, 2.99, 0.868, 1.60);
    // Recessed ceramic sink basin + Rose Gold PVD arched faucet (49806, p26.png)
    rbox(0.32, 0.014, 0.52, 0.08, new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.15 }), 3.01, 0.880, 1.60, worldGroup, 4);
    cyl(0.020, 0.022, 0.03, 16, MAT.roseGoldPVD, 2.85, 0.89, 1.60);
    const rgCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.85, 0.89, 1.60),
      new THREE.Vector3(2.85, 1.05, 1.60),
      new THREE.Vector3(2.95, 1.06, 1.60),
      new THREE.Vector3(2.98, 1.00, 1.60)
    ]);
    worldGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rgCurve, 20, 0.011, 12, false), MAT.roseGoldPVD));
    // Large Rose-Gold Framed Oval Mirror above Carmel 122 vanity (matching p19.png!)
    const mbMirRim = cyl(0.44, 0.44, 0.020, 36, MAT.roseGoldPVD, 2.76, 1.46, 1.60);
    mbMirRim.rotation.z = Math.PI / 2; mbMirRim.scale.set(1.0, 1.0, 1.22);
    const mbMirGlass = cyl(0.425, 0.425, 0.024, 36, MAT.mirrorSurface, 2.764, 1.46, 1.60);
    mbMirGlass.rotation.z = Math.PI / 2; mbMirGlass.scale.set(1.0, 1.0, 1.22);
    box(0.02, 0.015, 1.04, MAT.lampGlow, 2.755, 0.98, 1.60);

    // Sculpted Wall-Hung Novo Pure White Toilet (ZL217) on H=120 Cistern Wall
    addCollider(4.18, 1.35, 4.62, 1.82);
    addSculptedWallToilet(4.38, 1.60, Math.PI, MAT.roseGoldPVD);

    // 170×95 cm Walk-In Glass Shower + Rose Gold PVD Rain Shower (91018 + 91220) & DUO60 Chrome Drain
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
    box(2.96, 2.46, 0.58, MAT.doorHamadiaWhite, 1.50, 1.23, 3.74);
    for (let i = 0; i < 5; i++) {
      const dx = 0.31 + i * 0.595;
      rbox(0.584, 2.44, 0.024, 0.007, MAT.doorHamadiaWhite, dx, 1.23, 4.045);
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
    rbox(0.34, 0.010, 0.12, 0.004, MAT.doorHamadiaWhite, 0.95, 0.764, 5.76);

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
    box(1.78, 2.42, 0.58, MAT.nobiliaCashmere, 0.90, 1.21, 9.06);
    for (let i = 0; i < 3; i++) {
      const dx = 0.31 + i * 0.59;
      rbox(0.58, 2.40, 0.022, 0.007, MAT.nobiliaCashmere, dx, 1.21, 8.76);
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

    // Negev "סאן ארון תלוי 82/46 אבן 2 מגירות" (Vertically Fluted Stone 2-Drawer Vanity, p19.png!)
    addCollider(3.10, 7.72, 3.60, 8.55);
    addContactShadow(3.34, 8.13, 0.54, 0.84, 0.32);
    rbox(0.44, 0.48, 0.80, 0.008, MAT.nobiliaCashmere, 3.33, 0.61, 8.13);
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
      rbox(0.150, 0.630, 0.80, 0.005, MAT.nobiliaCashmere, 3.180, 1.635, mcZ);
      // Dark shadow reveal backing behind the 2 upper mirrored doors (Y = 1.325..1.942) so door thickness & center split read clearly!
      box(0.010, 0.616, 0.788, MAT.aluGraphite, 3.253, 1.633, mcZ);

      // Two hinged Mirrored Cabinet Doors (Left: Z=7.734..8.127, Right: Z=8.133..8.526, Y=1.326..1.944)
      for (const dz of [mcZ - 0.198, mcZ + 0.198]) {
        rbox(0.016, 0.618, 0.391, 0.004, MAT.nobiliaCashmere, 3.261, 1.635, dz); // Door backing board
        rbox(0.008, 0.612, 0.386, 0.003, MAT.mirrorSurface,   3.270, 1.635, dz); // Beveled mirror front
      }
      // Subtle brushed-nickel finger-pull tabs at bottom center of the 2 mirror doors
      rbox(0.014, 0.006, 0.042, 0.002, MAT.brushedNickel, 3.268, 1.326, mcZ - 0.032);
      rbox(0.014, 0.006, 0.042, 0.002, MAT.brushedNickel, 3.268, 1.326, mcZ + 0.032);

      // Integrated Hollow Lower Open Shelf Niche (Y = 1.170..1.322, open toward +X!) in warm oak & cashmere
      box(0.016, 0.136, 0.772, MAT.lightNaturalOak, 3.116, 1.246, mcZ);             // Warm oak back panel of open shelf
      rbox(0.152, 0.148, 0.018, 0.003, MAT.nobiliaCashmere, 3.181, 1.246, mcZ - 0.391); // Left outer cheek
      rbox(0.152, 0.148, 0.018, 0.003, MAT.nobiliaCashmere, 3.181, 1.246, mcZ + 0.391); // Right outer cheek
      rbox(0.154, 0.018, 0.80,  0.003, MAT.nobiliaCashmere, 3.182, 1.179, mcZ);     // Bottom shelf ledge
      rbox(0.152, 0.016, 0.796, 0.003, MAT.nobiliaCashmere, 3.182, 1.314, mcZ);     // Shelf ceiling below mirror doors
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

    // Sculpted Wall-Hung Novo Pure White Short Toilet (ZL231)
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
    rbox(0.53, 1.35, 1.10, 0.02, MAT.doorHamadiaWhite, 0.42, 0.68, 10.35);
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
    rbox(0.32, 0.26, 0.38, 0.02, MAT.nobiliaCashmere, 8.05, 1.09, 9.15);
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
  // 9B. INTERACTIVE 10-SEAT EXTENDABLE DINING CONSOLE + 10 FOLDING CHAIRS
  //     (Stored in Internal Storage Room -> Glide Out & Unfold on Click!)
  // =========================================================================
  const diningHostingSystem = (function buildDiningHostingSystem() {
    const cp = window._diningConsoleParts;
    const lp = window._diningLivingParts;

    // Subtle wall bumper rail on North wall of Internal Storage Room where folded chairs lean
    box(1.12, 0.04, 0.025, MAT.nobiliaOak, 7.10, 0.72, 7.915);

    // Dynamic colliders for Stored Chairs vs Extended 10-Seat Dining Setup (cross-shaped so corners stay walkable!)
    const storageChairsCollider = { minX: 6.60, maxX: 7.62, minZ: 7.90, maxZ: 8.34 };
    const diningTableCollider = { minX: -99, maxX: -98, minZ: -99, maxZ: -98 };
    const diningSideChairsCollider = { minX: -99, maxX: -98, minZ: -99, maxZ: -98 };
    wallColliders.push(storageChairsCollider, diningTableCollider, diningSideChairsCollider);

    // Build a single articulated Oak & Cream-Bouclé Folding Dining Chair
    // Local space when unfolded (fold=0) & rotY=0: backrest at -Z, seat faces +Z (South)
    function createFoldingChair() {
      const root = new THREE.Group();
      const sh = addContactShadow(0, 0, 0.46, 0.46, 0.34, root);

      // Rear frame + curved backrest
      const backFrame = new THREE.Group();
      root.add(backFrame);
      for (const sx of [-0.19, 0.19]) {
        cp.consoleHitTargets; // keep reference warm
        rbox(0.024, 0.85, 0.028, 0.005, MAT.lightNaturalOak, sx, 0.425, 0, backFrame);
      }
      rbox(0.36, 0.026, 0.024, 0.004, MAT.lightNaturalOak, 0, 0.16, 0, backFrame);
      rbox(0.405, 0.040, 0.028, 0.006, MAT.lightNaturalOak, 0, 0.83, 0, backFrame);
      pillow(0.39, 0.18, 0.036, MAT.boucleCream, 0, 0.71, 0.014, backFrame, 0.85);

      // Scissor-pivoting front legs (hinged at y = 0.44)
      const frontLegsPivot = new THREE.Group();
      frontLegsPivot.position.set(0, 0.44, 0);
      root.add(frontLegsPivot);
      for (const sx of [-0.172, 0.172]) {
        rbox(0.022, 0.47, 0.026, 0.005, MAT.lightNaturalOak, sx, -0.215, 0, frontLegsPivot);
      }
      rbox(0.325, 0.022, 0.022, 0.004, MAT.lightNaturalOak, 0, -0.30, 0, frontLegsPivot);

      // Folding upholstered bouclé seat (hinged near rear frame, flips vertically up when folded!)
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
      worldGroup.add(root);
      return { root, setFoldState };
    }

    // Precompute arc-length polyline table for smooth doorway pathing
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

    // 10 Chairs: 4 North (facing South, rotY=0), 1 East Head (rotY=-PI/2), 4 South (facing North, rotY=PI), 1 West Head (rotY=+PI/2)
    // Ordered furthest-first so chairs never pass through already-seated chairs on either open OR close!
    const seatSpecs = [
      // Stack A (X = 6.84 in Storage Room): 4 North-side chairs + East head chair
      { sx: 6.84, sz: 7.970, tx: 10.36, tz: 5.60, rot: 0,            aisle: 'north' },
      { sx: 6.84, sz: 8.038, tx: 9.76,  tz: 5.60, rot: 0,            aisle: 'north' },
      { sx: 6.84, sz: 8.106, tx: 9.16,  tz: 5.60, rot: 0,            aisle: 'north' },
      { sx: 6.84, sz: 8.174, tx: 8.56,  tz: 5.60, rot: 0,            aisle: 'north' },
      { sx: 6.84, sz: 8.242, tx: 10.93, tz: 6.27, rot: -Math.PI / 2, aisle: 'east'  },
      // Stack B (X = 7.36 in Storage Room): 4 South-side chairs + West head chair
      { sx: 7.36, sz: 7.970, tx: 10.36, tz: 6.94, rot: Math.PI,      aisle: 'south' },
      { sx: 7.36, sz: 8.038, tx: 9.76,  tz: 6.94, rot: Math.PI,      aisle: 'south' },
      { sx: 7.36, sz: 8.106, tx: 9.16,  tz: 6.94, rot: Math.PI,      aisle: 'south' },
      { sx: 7.36, sz: 8.174, tx: 8.56,  tz: 6.94, rot: Math.PI,      aisle: 'south' },
      { sx: 7.36, sz: 8.242, tx: 7.99,  tz: 6.27, rot: Math.PI / 2,  aisle: 'west'  }
    ];

    const chairs = seatSpecs.map(sp => {
      const ch = createFoldingChair();
      let waypoints;
      if (sp.aisle === 'north') {
        waypoints = [[sp.sx, sp.sz], [6.96, 9.08], [5.98, 9.08], [5.98, 6.45], [7.68, 5.50], [sp.tx, 5.50], [sp.tx, sp.tz]];
      } else if (sp.aisle === 'east') {
        waypoints = [[sp.sx, sp.sz], [6.96, 9.08], [5.98, 9.08], [5.98, 6.45], [7.68, 5.50], [10.86, 5.54], [sp.tx, sp.tz]];
      } else if (sp.aisle === 'south') {
        waypoints = [[sp.sx, sp.sz], [6.96, 9.08], [5.98, 9.08], [5.98, 6.82], [7.55, 7.04], [sp.tx, 7.04], [sp.tx, sp.tz]];
      } else {
        waypoints = [[sp.sx, sp.sz], [6.96, 9.08], [5.98, 9.08], [5.98, 6.45], [7.45, 6.27], [sp.tx, sp.tz]];
      }
      const track = makeChairTrack(waypoints, 0, sp.rot);
      ch.root.position.set(sp.sx, 0, sp.sz);
      return { ...ch, track, spec: sp };
    });

    function updateChairOnTrack(cObj, localU) {
      const tr = cObj.track;
      if (localU <= 0.0001) {
        cObj.root.position.set(cObj.spec.sx, 0, cObj.spec.sz);
        cObj.root.rotation.y = tr.startRot;
        cObj.setFoldState(1.0);
        return;
      }
      if (localU >= 0.9999) {
        cObj.root.position.set(cObj.spec.tx, 0, cObj.spec.tz);
        cObj.root.rotation.y = tr.endRot;
        cObj.setFoldState(0.0);
        return;
      }

      const easedDist = smooth01(0, 1, localU) * tr.total;
      let rem = easedDist, px = cObj.spec.tx, pz = cObj.spec.tz, heading = tr.endRot;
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

      // Gentle 2.4cm floor clearance glide while moving through doorway & corridor
      const lift = Math.sin(Math.min(1, localU / 0.92) * Math.PI) * 0.024 * (localU < 0.92 ? 1 : 0);
      cObj.root.position.set(px, lift, pz);

      const intoMove = smooth01(0.02, 0.18, localU);
      const intoFinal = smooth01(0.76, 0.98, localU);
      const midYaw = lerpAngleShort(tr.startRot, heading, intoMove);
      cObj.root.rotation.y = lerpAngleShort(midYaw, tr.endRot, intoFinal);

      // Unfold scissor legs & cushioned seat once clear of the corridor (localU = 0.56 .. 0.90)
      const unfold = smooth01(0.56, 0.90, localU);
      cObj.setFoldState(1.0 - unfold);
    }

    let _curProgress = 0;

    // Master update function driven by progress `u` in [0..1]
    function update(u) {
      const p = Math.max(0, Math.min(1, u));
      _curProgress = p;

      // Auto-open Internal Storage Door D8 if chairs are moving!
      if (p > 0.02 && p < 0.99) {
        for (let i = 0; i < interactiveDoors.length; i++) {
          const d = interactiveDoors[i];
          if (Math.abs(d.pivot.position.x - 6.48) < 0.12 && Math.abs(d.pivot.position.z - 9.51) < 0.12 && !d.isOpen) {
            d.isOpen = true;
            d.pivot.rotation.y = d.openAngle;
          }
        }
      }

      // 1. Armchair pushes gently ~75cm inward toward the Coffee Table (11.50, 4.92), leaving ~55cm walkable passage!
      const armT = smooth01(0.00, 0.34, p);
      lp.armchairGrp.position.set(
        10.85 + (11.50 - 10.85) * armT,
        0,
        5.56 + (4.92 - 5.56) * armT
      );
      lp.armchairGrp.rotation.y = -2.42 + (-2.18 - (-2.42)) * armT;
      lp.sideTableGrp.position.set(
        11.46 + (12.10 - 11.46) * armT,
        0,
        5.82 + (5.48 - 5.82) * armT
      );
      lp.armchairCollider.minX = lp.armchairGrp.position.x - 0.40;
      lp.armchairCollider.maxX = lp.armchairGrp.position.x + 0.40;
      lp.armchairCollider.minZ = lp.armchairGrp.position.z - 0.40;
      lp.armchairCollider.maxZ = lp.armchairGrp.position.z + 0.40;

      // 2. Console pulls out of niche (0.00 -> 0.15) then rotates 90° parallel to closet at (9.46, 6.27) (0.11 -> 0.34)
      const pullOutT = smooth01(0.00, 0.15, p);
      const placeT = smooth01(0.11, 0.34, p);
      const midZ = 7.545 + (6.56 - 7.545) * pullOutT;
      cp.consoleRoot.position.set(
        8.80 + (9.46 - 8.80) * placeT,
        0,
        midZ + (6.27 - midZ) * placeT
      );
      cp.consoleRoot.rotation.y = (Math.PI / 2) * placeT;

      // 3. Telescopic Table Extension to 251×92 cm + 4 Internal Leaves Unfolding (0.30 -> 0.62)
      const railOpenT = smooth01(0.30, 0.48, p);
      const spanOffset = 1.04 * railOpenT; // ±1.04m + ±0.215m = ±1.255m -> 2.51m total length!
      cp.endNegGrp.position.z = -spanOffset;
      cp.endPosGrp.position.z = spanOffset;
      const railScaleZ = 0.36 + 2.04 * railOpenT;
      cp.railL.scale.z = railScaleZ;
      cp.railR.scale.z = railScaleZ;

      // Central support leg lowers cleanly to floor
      cp.centerLeg.scale.y = 0.54 + (0.746 - 0.54) * railOpenT;
      cp.centerLeg.position.y = 0.44 + (0.373 - 0.44) * railOpenT;

      // 4 Stored Extension Leaves rise, flip flat, and lock into place
      for (let li = 0; li < cp.extensionLeaves.length; li++) {
        const lfObj = cp.extensionLeaves[li];
        const lStart = 0.36 + li * 0.042;
        const lEnd = lStart + 0.13;
        const lt = smooth01(lStart, lEnd, p);
        const liftArc = Math.sin(lt * Math.PI) * 0.11;
        lfObj.mesh.position.y = 0.43 + (0.763 - 0.43) * lt + liftArc;
        lfObj.mesh.position.z = lfObj.storedZ + (lfObj.targetZ - lfObj.storedZ) * lt;
        lfObj.mesh.rotation.x = (Math.PI / 2) * (1 - lt);
      }

      // Vases ride outward on end-cap until leaves lock, then glide smoothly to centerpiece position
      const vaseSettle = smooth01(0.50, 0.64, p);
      const vaseRideZ = spanOffset * (1 - vaseSettle);
      cp.consoleVaseA.position.set(0.26 * (1 - vaseSettle * 0.72), 0.780, -0.02 - vaseRideZ * 0.85 - 0.12 * vaseSettle);
      cp.consoleVaseB.position.set(-0.26 * (1 - vaseSettle * 0.72), 0.780, 0.02 + vaseRideZ * 0.85 + 0.12 * vaseSettle);

      // Expand floor contact shadow, glow rim & tap hit-proxy to match extended 2.51m table
      cp.tableShadow.scale.set(1.0, 1.0 + 3.85 * railOpenT, 1.0);
      cp.consoleGlowRim.scale.set(1.0, 1.0 + 3.85 * railOpenT, 1.0);
      cp.hitProxy.scale.set(1.0, 1.0, 1.0 + 3.90 * railOpenT);

      // Update floating callout badge state (visible at closed rest & open rest, hidden while moving)
      if (p < 0.03) {
        cp.consoleBadge.visible = true;
        cp.consoleBadgeMat.map = cp.badgeOpenTex;
        cp.consoleBadgeMat.opacity = 0.94 * (1 - p / 0.03);
        cp.consoleBadge.scale.set(0.80, 0.168, 1);
        cp.consoleBadge.position.set(0, 1.04, -0.10);
      } else if (p > 0.97) {
        cp.consoleBadge.visible = true;
        cp.consoleBadgeMat.map = cp.badgeFoldTex;
        cp.consoleBadgeMat.opacity = 0.78 * ((p - 0.97) / 0.03);
        cp.consoleBadge.scale.set(0.62, 0.132, 1);
        cp.consoleBadge.position.set(0, 1.06, 0);
      } else {
        cp.consoleBadge.visible = false;
      }

      // 4. Staggered March & Unfolding of 10 Folding Chairs from Internal Storage Room (0.44 -> 1.00)
      for (let ci = 0; ci < chairs.length; ci++) {
        const cStart = 0.44 + ci * 0.036;
        const cEnd = cStart + 0.236; // ci=9 finishes right at 1.00!
        const cu = Math.max(0, Math.min(1, (p - cStart) / (cEnd - cStart)));
        updateChairOnTrack(chairs[ci], cu);
      }

      // 5. Update Dynamic Cross-Shaped Walk Colliders (keeps diagonal passage by armchair walkable!)
      if (p < 0.25) {
        storageChairsCollider.minX = 6.60; storageChairsCollider.maxX = 7.62;
        storageChairsCollider.minZ = 7.90; storageChairsCollider.maxZ = 8.34;
        diningTableCollider.minX = -99; diningTableCollider.maxX = -98;
        diningTableCollider.minZ = -99; diningTableCollider.maxZ = -98;
        diningSideChairsCollider.minX = -99; diningSideChairsCollider.maxX = -98;
        diningSideChairsCollider.minZ = -99; diningSideChairsCollider.maxZ = -98;
      } else {
        storageChairsCollider.minX = -99; storageChairsCollider.maxX = -98;
        storageChairsCollider.minZ = -99; storageChairsCollider.maxZ = -98;
        diningTableCollider.minX = 7.82; diningTableCollider.maxX = 11.12;
        diningTableCollider.minZ = 5.84; diningTableCollider.maxZ = 6.70;
        diningSideChairsCollider.minX = 8.35; diningSideChairsCollider.maxX = 10.56;
        diningSideChairsCollider.minZ = 5.42; diningSideChairsCollider.maxZ = 7.12;
      }
    }

    // Continuous gentle "wink" breathing highlight on console & bobbing callout badge
    function tickHighlight(nowMs, isHovered) {
      const wave = 0.5 + 0.5 * Math.sin(nowMs * 0.0034);
      const closedWeight = 1.0 - _curProgress * 0.72;
      if (isHovered) {
        cp.consoleOakMat.emissiveIntensity = 0.30;
        cp.consoleGlowRimMat.opacity = 0.72;
      } else {
        cp.consoleOakMat.emissiveIntensity = (0.04 + 0.17 * wave) * closedWeight;
        cp.consoleGlowRimMat.opacity = (0.14 + 0.42 * wave) * (1.0 - _curProgress * 0.80);
      }
      if (cp.consoleBadge.visible) {
        const baseY = (_curProgress > 0.5) ? 1.06 : 1.04;
        cp.consoleBadge.position.y = baseY + Math.sin(nowMs * 0.0034) * 0.020;
      }
    }

    update(0);
    return {
      hitTargets: cp.consoleHitTargets,
      chairs,
      update,
      tickHighlight
    };
  })();

