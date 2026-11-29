  // =========================================================================
  // 10. ROOM DEFINITIONS, TOUR ROUTE, CONTROLS (WASD + MOUSE + MOBILE) & DOLLHOUSE
  // =========================================================================
  const EYE_HEIGHT = 1.62;
  const PLAYER_RADIUS = 0.22;

  const ROOM_ZONES = [
    { id: 'sun_balcony', name: 'מרפסת שמש צפונית', area: '14.3 מ"ר', minX: 5.20, maxX: 10.75, minZ: -1.25, maxZ: 1.80, labelPos: [8.00, 0.20] },
    { id: 'entry_dining', name: 'מבואת כניסה וארון נגרות', area: '8.3 מ"ר', minX: 5.50, maxX: 12.40, minZ: 6.50, maxZ: 7.85, labelPos: [9.20, 7.10] },
    { id: 'kitchen', name: 'מטבח ואי אירוח', area: '16.1 מ"ר', minX: 4.60, maxX: 8.35, minZ: 1.85, maxZ: 6.50, labelPos: [6.40, 3.85] },
    { id: 'living_room', name: 'חדר דיור (סלון)', area: '18.6 מ"ר', minX: 8.35, maxX: 12.40, minZ: 1.85, maxZ: 6.50, labelPos: [10.55, 4.10] },
    { id: 'master_bathroom', name: 'חדר רחצה הורים', area: '4.1 מ"ר', minX: 2.70, maxX: 4.82, minZ: 0.00, maxZ: 2.32, labelPos: [3.75, 1.20] },
    { id: 'master_bedroom', name: 'חדר שינה הורים 1', area: '14.2 מ"ר', minX: 0.00, maxX: 4.82, minZ: 0.00, maxZ: 5.25, labelPos: [1.35, 1.80] },
    { id: 'study_room_2', name: 'חדר עבודה 2', area: '8.7 מ"ר', minX: 0.00, maxX: 3.06, minZ: 3.40, maxZ: 6.40, labelPos: [1.45, 4.90] },
    { id: 'bedroom_3', name: 'חדר שינה 3', area: '8.7 מ"ר', minX: 0.00, maxX: 3.06, minZ: 6.42, maxZ: 9.40, labelPos: [1.45, 7.85] },
    { id: 'general_bathroom', name: 'חדר רחצה כללי', area: '3.9 מ"ר', minX: 3.08, maxX: 5.40, minZ: 7.65, maxZ: 9.53, labelPos: [4.20, 8.60] },
    { id: 'laundry_room', name: 'חדר שירות / כביסה', area: '2.7 מ"ר', minX: 3.08, maxX: 4.92, minZ: 9.53, maxZ: 11.08, labelPos: [4.00, 10.30] },
    { id: 'internal_storage', name: 'מחסן דירתי פנימי', area: '3.2 מ"ר', minX: 6.45, maxX: 8.30, minZ: 7.85, maxZ: 9.70, labelPos: [7.38, 8.78] },
    { id: 'mamad_room_4', name: 'ממ"ד / חדר תינוק 4', area: '9.4 מ"ר', minX: 5.40, maxX: 8.30, minZ: 9.80, maxZ: 13.20, labelPos: [6.85, 11.60] },
    { id: 'corridor', name: 'מסדרון ומבואת חדרים', area: '6.2 מ"ר', minX: 3.08, maxX: 6.45, minZ: 5.25, maxZ: 9.80, labelPos: [3.85, 6.75] }
  ];

  // 11 Guided Tour Stations from Main Entrance Door -> Every Room -> Dollhouse Finale
  const TOUR_STOPS = [
    {
      name: 'מבואת כניסה וארון נגרות',
      area: '8.3 מ"ר  (688×120 ס"מ)',
      desc: 'כניסה מהדלת הראשית אל ארון כניסה 460 ס"מ בגוון קשמיר ואלון עם נישת קונסולה מחורצת ומדפים פתוחים מעליה',
      pos: [9.65, EYE_HEIGHT, 5.85],
      look: [8.80, 1.35, 7.58],
      lookEnd: [10.45, 1.30, 7.58],
      approach: [[11.78, 7.28], [9.65, 5.85]]
    },
    {
      name: 'מטבח ואי אירוח',
      area: '16.1 מ"ר  (360×440 ס"מ + נישת מקרר)',
      desc: 'תנור ומיקרוגל בנוי, מקרר נירוסטה כסוף, מדיח כלים כסוף לימין הכיור, שיש וחיפוי פורצלן Taj Mahal תואם, כיור לבן וברז MILAN + אי 318×100',
      pos: [8.05, EYE_HEIGHT, 5.85],
      look: [5.40, 1.38, 4.10],
      lookEnd: [6.40, 1.28, 2.95],
      approach: [[9.80, 6.55], [8.05, 5.85]]
    },
    {
      name: 'חדר דיור (סלון)',
      area: '18.6 מ"ר  (חלק מחלל ציבורי 42.9 מ"ר)',
      desc: 'טלוויזיה 77" (20 ס"מ מעל המזנון) ומזנון אלון ממורכזים מול ספת השזלונג הבז׳, שולחן סלון מעץ אלון וכורסת רביצה בגוון בז׳ תואם',
      pos: [8.55, EYE_HEIGHT, 4.95],
      look: [11.95, 1.18, 3.92],
      lookEnd: [10.20, 1.35, 2.35],
      approach: [[8.55, 4.95]]
    },
    {
      name: 'מרפסת שמש צפונית — נוף לפארק',
      area: '14.3 מ"ר נטו  (17.5 מ"ר חוק מכר · 541×265 ס"מ)',
      desc: 'נוף שטוח ופתוח לפארק הירוק, טיילת הולכי רגל ובניינים ממול, ריצוף דמוי פרקט Nordic Honey, מעקה זכוכית ופינות אירוח וגריל',
      pos: [8.25, EYE_HEIGHT, 0.72],
      look: [6.50, 0.45, -4.50],
      lookEnd: [10.10, 0.65, -2.50],
      approach: [[8.25, 2.35], [8.25, 0.72]]
    },
    {
      name: 'יחידת הורים — חדר שינה 1',
      area: '14.2 מ"ר  (264×335 + מבואת ארון 285 ס"מ)',
      desc: 'ארון הזזה מלא במבואה (285 ס"מ מקיר הכניסה עד קיר הרחצה), מיטת העץ ממורכזת מול שידת איפור מדורגת (H=75 / H=90) ונוף לפארק',
      pos: [2.38, EYE_HEIGHT, 2.55],
      look: [1.18, 0.92, 0.85],
      lookEnd: [1.10, 0.95, 3.10],
      approach: [[8.25, 2.35], [8.25, 6.85], [3.68, 6.85], [3.62, 4.95], [3.62, 2.82], [2.38, 2.55]]
    },
    {
      name: 'חדר רחצה הורים',
      area: '4.1 מ"ר  (206×225 ס"מ)',
      desc: 'חיפוי מלא 4 קירות באריחי Boost Natural Ash חלקים וחמימים, ארון כרמל 122 עץ מחורץ ומראה אובלית, מקלחון 170×95 ורוזגולד מוברש',
      pos: [3.78, EYE_HEIGHT, 2.02],
      look: [3.45, 1.20, 0.55],
      lookEnd: [3.05, 1.15, 1.55],
      approach: [[3.72, 2.72], [3.78, 2.02]]
    },
    {
      name: 'חדר עבודה 2',
      area: '8.7 מ"ר  (300×290 ס"מ)',
      desc: 'ריצוף דמוי פרקט, חלון מערבי גבוה (UK=20), ארון קיר 300 ס"מ מקיר לקיר ועמדת עבודה כפולה מרווחת 180×80 ס"מ',
      pos: [2.58, EYE_HEIGHT, 5.75],
      look: [0.95, 1.05, 5.65],
      lookEnd: [1.35, 1.25, 3.85],
      approach: [[3.72, 2.85], [3.70, 5.75], [2.58, 5.75]]
    },
    {
      name: 'חדר שינה 3',
      area: '8.7 מ"ר  (300×290 ס"מ)',
      desc: 'ריצוף דמוי פרקט, חלון מערבי מואר, מיטת יחיד 200×90, ארון בגדים 180 ס"מ ושולחן כתיבה 120 ס"מ',
      pos: [2.58, EYE_HEIGHT, 7.05],
      look: [0.95, 0.95, 7.10],
      lookEnd: [1.45, 1.15, 8.95],
      approach: [[3.70, 5.75], [3.70, 7.05], [2.58, 7.05]]
    },
    {
      name: 'חדר רחצה כללי וחדר שירות/כביסה',
      area: '6.5 מ"ר משולב  (3.9 מ"ר רחצה + 2.7 מ"ר שירות)',
      desc: 'קיר אמבטיה מסורק Volta Crema + חיפוי תואם חלק בשאר הקירות וגם בחדר הכביסה, ארון סאן 82 אבן וברזי ניקל מוברש',
      pos: [4.15, EYE_HEIGHT, 8.05],
      look: [4.65, 0.95, 8.90],
      lookEnd: [4.18, 1.12, 10.55],
      approach: [[3.70, 7.05], [4.15, 7.25], [4.15, 8.05]]
    },
    {
      name: 'מחסן דירתי פנימי',
      area: '3.2 מ"ר  (178×178 ס"מ)',
      desc: 'מחסן פנימי נגיש ונוח בצמוד לכניסה ולממ"ד (החליף את שירותי האורחים בתוכנית השינויים) עם מערכת מידוף מלאה',
      pos: [6.12, EYE_HEIGHT, 9.12],
      look: [7.85, 1.18, 8.80],
      lookEnd: [7.65, 1.18, 8.35],
      approach: [[4.15, 7.20], [5.95, 7.20], [6.12, 9.12]]
    },
    {
      name: 'ממ"ד / חדר תינוק 4',
      area: '9.4 מ"ר  (286×323 ס"מ)',
      desc: 'ארון הזזה אלון אופקי הקיים שלכם (181×62×230 ס"מ), שידת ההחתלה בת 9 המגירות עם ידיות הפליז ומיטת התינוק עם המובייל',
      pos: [6.02, EYE_HEIGHT, 10.48],
      look: [6.65, 0.85, 12.75],
      lookEnd: [7.80, 0.88, 12.20],
      approach: [[5.95, 9.45], [6.02, 10.48]]
    }
  ];

  // Populate Quick Room Jump Strip & Dollhouse Floating Labels
  const roomStrip = document.getElementById('room-strip');
  const dhLabelsContainer = document.getElementById('dollhouse-labels');
  const dhLabelElements = [];

  TOUR_STOPS.forEach((st, idx) => {
    const chip = document.createElement('button');
    chip.className = 'room-chip' + (idx === 0 ? ' current' : '');
    chip.textContent = `${idx + 1}. ${st.name.split('—')[0].split('(')[0].trim()}`;
    chip.addEventListener('click', () => teleportToStop(idx));
    roomStrip.appendChild(chip);
  });

  ROOM_ZONES.forEach(rz => {
    const el = document.createElement('div');
    el.className = 'dh-label';
    el.innerHTML = `<span>${rz.area}</span> ${rz.name}`;
    el.addEventListener('click', () => {
      const stopIdx = TOUR_STOPS.findIndex(s => s.name.includes(rz.name.split(' ')[0]) || rz.name.includes(s.name.split(' ')[0]));
      if (stopIdx >= 0) teleportToStop(stopIdx);
      else {
        switchToFPS(rz.labelPos[0], rz.labelPos[1], 0);
      }
    });
    dhLabelsContainer.appendChild(el);
    dhLabelElements.push({ el, worldPos: new THREE.Vector3(rz.labelPos[0], 1.45, rz.labelPos[1]) });
  });

  // --- Mode & Camera State ---
  let mode = 'fps'; // 'fps' | 'dollhouse' | 'tour' | 'transition'
  const playerPos = new THREE.Vector3(11.78, EYE_HEIGHT, 7.28);
  let yaw = 0.82;   // Facing NW from entrance into the open living/kitchen space!
  let pitch = -0.04;

  // Dollhouse spherical orbit state around apartment center (6.1, 0.8, 5.8)
  const dhTarget = new THREE.Vector3(6.15, 0.65, 5.85);
  let dhRadius = 15.8;
  let dhTheta = 0.42;  // Slight isometric angle
  let dhPhi = 0.56;    // Elevated top-down bird's-eye angle

  // Camera transition tween + Shutters, Night Mode & 6/10-Seat Dining Hosting hover state
  let camTween = null;
  let shutterTarget = 0, shutterProgress = 0; // 0 = open (rolled up), 1 = closed (rolled down)
  let nightTarget = 0, nightProgress = 0;     // 0 = sunny day, 1 = night mode (zero sun, home lights only)
  let hoveredConsoleObj = null;

  function applyFPSCamera() {
    camera.position.copy(playerPos);
    const lookDir = new THREE.Vector3(
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch)
    );
    camera.lookAt(playerPos.x + lookDir.x, playerPos.y + lookDir.y, playerPos.z + lookDir.z);
  }

  function computeDollhouseCamPos() {
    return new THREE.Vector3(
      dhTarget.x + dhRadius * Math.sin(dhPhi) * Math.sin(dhTheta),
      dhTarget.y + dhRadius * Math.cos(dhPhi),
      dhTarget.z + dhRadius * Math.sin(dhPhi) * Math.cos(dhTheta)
    );
  }

  function updateUIButtons() {
    document.getElementById('btn-dollhouse').classList.toggle('active', mode === 'dollhouse');
    document.getElementById('btn-fps').classList.toggle('active', mode === 'fps');
    document.getElementById('btn-start-tour').textContent = (mode === 'tour') ? '⏹ עצור' : '▶ סיור';
    const shBtn = document.getElementById('btn-shutters');
    if (shBtn) {
      const shClosed = shutterTarget > 0.5;
      shBtn.classList.toggle('active', shClosed);
      shBtn.textContent = shClosed ? '🪟 תריסים ▲' : '🪟 תריסים';
    }
    const nmBtn = document.getElementById('btn-night-mode');
    if (nmBtn) {
      const isNight = nightTarget > 0.5;
      nmBtn.classList.toggle('active', isNight);
      nmBtn.textContent = isNight ? '☀️ יום' : '🌙 לילה';
    }
    document.body.classList.toggle('in-tour', mode === 'tour');
    dhLabelsContainer.classList.toggle('show', mode === 'dollhouse');
    document.getElementById('tour-card').classList.toggle('visible', mode === 'tour');
    const hintEl = document.getElementById('controls-hint');
    if (hintEl) hintEl.style.opacity = (mode === 'tour') ? '0' : '1';
    const pillEl = document.getElementById('live-room-pill');
    if (pillEl) pillEl.style.opacity = (mode === 'tour') ? '0' : '1';
  }

  function startCameraTween(toPos, toLook, durationSec, onDone, hideRoofAtT) {
    const fromPos = camera.position.clone();
    const curDir = new THREE.Vector3();
    camera.getWorldDirection(curDir);
    const fromLook = fromPos.clone().add(curDir.multiplyScalar(4.0));
    mode = 'transition';
    camTween = {
      t: 0, dur: Math.max(0.2, durationSec || 1.3),
      fromPos, toPos: toPos.clone(),
      fromLook, toLook: toLook.clone(),
      hideRoofAtT, onDone
    };
  }

  function switchToDollhouse(smooth) {
    stopGuidedTour(true);
    const destPos = computeDollhouseCamPos();
    if (smooth === false) {
      ceilingGroup.visible = false;
      wallCapsGroup.visible = true;
      mode = 'dollhouse';
      camera.position.copy(destPos);
      camera.lookAt(dhTarget);
      updateUIButtons();
      return;
    }
    startCameraTween(destPos, dhTarget, 1.55, () => {
      ceilingGroup.visible = false;
      wallCapsGroup.visible = true;
      mode = 'dollhouse';
      updateUIButtons();
    }, 0.25);
  }

  function switchToFPS(targetX, targetZ, targetYaw) {
    stopGuidedTour(true);
    ceilingGroup.visible = true;
    wallCapsGroup.visible = false;
    if (typeof targetX === 'number') {
      playerPos.set(targetX, EYE_HEIGHT, targetZ);
    }
    if (typeof targetYaw === 'number') {
      yaw = targetYaw; pitch = -0.04;
    }
    const lookDir = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    const destLook = playerPos.clone().add(lookDir.multiplyScalar(3.0));
    startCameraTween(playerPos, destLook, 1.05, () => {
      mode = 'fps';
      applyFPSCamera();
      updateUIButtons();
    });
  }

  function teleportToStop(idx) {
    const st = TOUR_STOPS[idx];
    if (!st) return;
    if (mode === 'tour') {
      jumpTourToIndex(idx);
      return;
    }
    const dx = st.look[0] - st.pos[0], dz = st.look[2] - st.pos[2];
    const newYaw = Math.atan2(-dx, -dz);
    switchToFPS(st.pos[0], st.pos[2], newYaw);
    highlightChip(idx);
  }

  function highlightChip(idx) {
    const chips = roomStrip.querySelectorAll('.room-chip');
    chips.forEach((c, i) => c.classList.toggle('current', i === idx));
  }

  // --- Collision Detection (Sliding Circle vs Wall/Furniture AABBs + Closed Vitrine Shutter) ---
  function canStandAt(nx, nz) {
    // Outer safety bounds (Apartment + Sun Balcony)
    if (nx < -0.05 || nx > 12.35 || nz < -1.12 || nz > 13.12) return false;
    // Block walking through the 300cm balcony vitrine when the motorized roller shutter is lowered!
    if (shutterProgress > 0.45 && nx >= 7.62 && nx <= 10.72) {
      const cx = Math.max(7.65, Math.min(nx, 10.70));
      const cz = Math.max(1.66, Math.min(nz, 1.78));
      const dx = nx - cx, dz = nz - cz;
      if (dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS) return false;
    }
    for (let i = 0; i < wallColliders.length; i++) {
      const c = wallColliders[i];
      const cx = Math.max(c.minX, Math.min(nx, c.maxX));
      const cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
      const dx = nx - cx, dz = nz - cz;
      if (dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS) return false;
    }
    return true;
  }

  function movePlayerWithSlide(dx, dz) {
    if (canStandAt(playerPos.x + dx, playerPos.z + dz)) {
      playerPos.x += dx; playerPos.z += dz;
    } else if (canStandAt(playerPos.x + dx, playerPos.z)) {
      playerPos.x += dx;
    } else if (canStandAt(playerPos.x, playerPos.z + dz)) {
      playerPos.z += dz;
    }
  }

  // --- Keyboard + Mouse + Option 1 Mobile Controls (Matterport Style: Drag 360° Look + Tap-to-Walk!) ---
  const keys = { forward: false, backward: false, left: false, right: false, turnLeft: false, turnRight: false };
  let tapWalk = null; // { pts: [{x,z},...], segIdx: 0, segU: 0 }

  // Sleek Glowing Floor Target Ring (Matterport-style destination ring on tapped floor tile!)
  const tapRingGrp = new THREE.Group();
  tapRingGrp.visible = false;
  const tapOuterMat = new THREE.MeshBasicMaterial({ color: 0xf5d4a6, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  const tapInnerMat = new THREE.MeshBasicMaterial({ color: 0xfff3de, transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false });
  const tapOuterMesh = new THREE.Mesh(new THREE.RingGeometry(0.135, 0.18, 36), tapOuterMat);
  tapOuterMesh.rotation.x = -Math.PI / 2;
  const tapInnerMesh = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), tapInnerMat);
  tapInnerMesh.rotation.x = -Math.PI / 2;
  tapRingGrp.add(tapOuterMesh, tapInnerMesh);
  scene.add(tapRingGrp);
  let tapRingFade = 0;

  function cancelTapWalk() {
    tapWalk = null;
    tapRingFade = Math.min(tapRingFade, 0.25);
  }

  // Auto-fade the one-line mobile gesture hint after 4.2s + reusable brief action toast
  const mobileToastEl = document.getElementById('mobile-toast');
  let _toastTimer = null;
  if (mobileToastEl) {
    _toastTimer = setTimeout(() => mobileToastEl.classList.add('hide'), 4200);
  }
  function showBriefToast(msg) {
    if (!mobileToastEl) return;
    if (_toastTimer) clearTimeout(_toastTimer);
    mobileToastEl.textContent = msg;
    mobileToastEl.classList.remove('hide');
    mobileToastEl.classList.add('force-show');
    _toastTimer = setTimeout(() => {
      mobileToastEl.classList.add('hide');
      setTimeout(() => mobileToastEl.classList.remove('force-show'), 520);
    }, 3200);
  }

  window.addEventListener('keydown', e => {
    const c = e.code, k = e.key;
    if (c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight' ||
        k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault();
    }
    if (c === 'KeyW' || c === 'ArrowUp' || k === 'ArrowUp') { keys.forward = true; cancelTapWalk(); }
    if (c === 'KeyS' || c === 'ArrowDown' || k === 'ArrowDown') { keys.backward = true; cancelTapWalk(); }
    if (c === 'KeyA' || c === 'ArrowLeft' || k === 'ArrowLeft') { keys.left = true; cancelTapWalk(); }
    if (c === 'KeyD' || c === 'ArrowRight' || k === 'ArrowRight') { keys.right = true; cancelTapWalk(); }
    if (c === 'KeyQ') keys.turnLeft = true;
    if (c === 'KeyE') keys.turnRight = true;
  }, { passive: false });
  window.addEventListener('keyup', e => {
    const c = e.code, k = e.key;
    if (c === 'KeyW' || c === 'ArrowUp' || k === 'ArrowUp') keys.forward = false;
    if (c === 'KeyS' || c === 'ArrowDown' || k === 'ArrowDown') keys.backward = false;
    if (c === 'KeyA' || c === 'ArrowLeft' || k === 'ArrowLeft') keys.left = false;
    if (c === 'KeyD' || c === 'ArrowRight' || k === 'ArrowRight') keys.right = false;
    if (c === 'KeyQ') keys.turnLeft = false;
    if (c === 'KeyE') keys.turnRight = false;
  });
  window.addEventListener('blur', () => {
    keys.forward = keys.backward = keys.left = keys.right = keys.turnLeft = keys.turnRight = false;
  });
  document.querySelectorAll('#top-hud button').forEach(b => {
    b.addEventListener('click', () => { try { b.blur(); } catch (_) {} });
  });

  // Pointer drag state:
  // - 1-finger touch OR mouse drag in FPS: full 360° look (left, right, up & down!)
  // - Short tap on floor (touch): smooth smart-path walk to tapped spot!
  // - 2-finger pinch in FPS (touch): gentle micro-step forward/backward!
  // Invert Look toggle (default unchecked; remembered per device via localStorage)
  let invertLook = false;
  const chkInvertEl = document.getElementById('chk-invert-look');
  try {
    if (window.localStorage && localStorage.getItem('katchka_apt_invert_look') === '1') {
      invertLook = true;
    }
  } catch (_) {}
  if (chkInvertEl) {
    chkInvertEl.checked = invertLook;
    chkInvertEl.addEventListener('change', () => {
      invertLook = chkInvertEl.checked;
      try {
        if (window.localStorage) localStorage.setItem('katchka_apt_invert_look', invertLook ? '1' : '0');
      } catch (_) {}
    });
  }

  let isDragging = false, dragButton = 0, lastPX = 0, lastPY = 0, dragMoved = 0, downTimeMs = 0;
  let hadMultiTouch = false;
  const activePointers = new Map();
  let prevPinchDist = 0;

  const domEl = renderer.domElement;
  domEl.tabIndex = 0;
  domEl.addEventListener('contextmenu', e => e.preventDefault());

  // Double-click / Double-tap on floor: NEVER call requestPointerLock() (which froze mobile browsers!),
  // instead smoothly walk to the double-tapped / double-clicked floor spot on BOTH mobile & desktop!
  domEl.addEventListener('dblclick', e => {
    e.preventDefault();
    if (mode === 'fps') {
      triggerSceneWalkOrDoor(e.clientX, e.clientY, true, true);
    }
  });

  domEl.addEventListener('pointerdown', e => {
    try { window.focus(); domEl.focus({ preventScroll: true }); } catch (_) {}
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (activePointers.size === 1) {
      isDragging = true;
      hadMultiTouch = false;
      dragButton = e.button;
      lastPX = e.clientX; lastPY = e.clientY;
      dragMoved = 0;
      downTimeMs = performance.now();
    } else if (activePointers.size >= 2) {
      hadMultiTouch = true;
      const pts = Array.from(activePointers.values());
      prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  window.addEventListener('pointermove', e => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    }
    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (prevPinchDist > 0) {
        const delta = dist - prevPinchDist;
        if (mode === 'dollhouse') {
          dhRadius = Math.max(5.5, Math.min(28, dhRadius - delta * 0.035));
        } else if (mode === 'fps' && Math.abs(delta) > 0.4) {
          // Subtle Pinch-to-Step forward/backward in tight spaces!
          cancelTapWalk();
          const step = delta * 0.0085;
          movePlayerWithSlide(-Math.sin(yaw) * step, -Math.cos(yaw) * step);
          applyFPSCamera();
          updateLiveRoomReadout();
        }
      }
      prevPinchDist = dist;
      return;
    }
    if (!isDragging) {
      if (e.pointerType === 'mouse' && (mode === 'fps' || mode === 'dollhouse')) {
        const rect = domEl.getBoundingClientRect();
        if (rect.width && rect.height) {
          const hm = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
          raycaster.setFromCamera(hm, camera);
          const cHits = raycaster.intersectObjects(diningHostingSystem.hitTargets, false);
          hoveredConsoleObj = cHits.length > 0 ? cHits[0].object : null;
          let isInteractiveHover = !!hoveredConsoleObj;
          if (!isInteractiveHover) {
            const curHits = raycaster.intersectObjects(curtainHitTargets, false);
            if (curHits.length > 0 && (mode === 'dollhouse' || curHits[0].distance < 18.0)) isInteractiveHover = true;
          }
          if (!isInteractiveHover) {
            const kHits = raycaster.intersectObjects(kitchenInteractiveSystem.hitTargets, false);
            if (kHits.length > 0 && (mode === 'dollhouse' || kHits[0].distance < 9.5)) isInteractiveHover = true;
          }
          if (!isInteractiveHover && mode === 'fps') {
            const dHits = raycaster.intersectObjects(interactiveDoors.map(d => d.leaf), false);
            if (dHits.length > 0 && dHits[0].distance < 3.6) isInteractiveHover = true;
          }
          domEl.style.cursor = isInteractiveHover ? 'pointer' : '';
        }
      }
      return;
    }
    const dx = e.clientX - lastPX, dy = e.clientY - lastPY;
    lastPX = e.clientX; lastPY = e.clientY;
    dragMoved += Math.abs(dx) + Math.abs(dy);

    const invSign = invertLook ? -1 : 1;

    if (mode === 'fps') {
      // Full 360° Look (Left, Right, Up & Down) — respects Invert checkbox!
      const sensX = (e.pointerType === 'touch') ? 0.0052 : 0.0042;
      const sensY = (e.pointerType === 'touch') ? 0.0046 : 0.0036;
      yaw -= invSign * dx * sensX;
      pitch = Math.max(-1.22, Math.min(1.22, pitch - invSign * dy * sensY));
      applyFPSCamera();
    } else if (mode === 'tour' && tourState.paused) {
      // Full 360° Look while Guided Tour is paused — also respects Invert checkbox!
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const tYaw = Math.atan2(-dir.x, -dir.z) - invSign * dx * 0.0052;
      const tPitch = Math.max(-1.10, Math.min(1.10, Math.asin(Math.max(-0.99, Math.min(0.99, dir.y))) - invSign * dy * 0.0042));
      camera.lookAt(
        camera.position.x - Math.sin(tYaw) * Math.cos(tPitch),
        camera.position.y + Math.sin(tPitch),
        camera.position.z - Math.cos(tYaw) * Math.cos(tPitch)
      );
    } else if (mode === 'dollhouse') {
      if (dragButton === 2 || e.shiftKey) {
        const panScale = dhRadius * 0.0012;
        const rightX = Math.cos(dhTheta), rightZ = -Math.sin(dhTheta);
        const fwdX = -Math.sin(dhTheta), fwdZ = -Math.cos(dhTheta);
        dhTarget.x -= (dx * rightX - dy * fwdX) * panScale;
        dhTarget.z -= (dx * rightZ - dy * fwdZ) * panScale;
      } else {
        dhTheta -= dx * 0.0055;
        dhPhi = Math.max(0.14, Math.min(1.36, dhPhi - dy * 0.005));
      }
    }
  });

  function clearPointer(e) {
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) {
      const elapsed = performance.now() - downTimeMs;
      const isTouch = (e.pointerType === 'touch');
      const maxTapMove = isTouch ? 18 : 14;
      if (isDragging && !hadMultiTouch && dragMoved < maxTapMove && elapsed < 650 && (mode === 'fps' || mode === 'dollhouse')) {
        triggerSceneWalkOrDoor(e.clientX, e.clientY, isTouch && mode === 'fps', false);
      }
      isDragging = false;
      hadMultiTouch = false;
      prevPinchDist = 0;
    } else if (activePointers.size === 1) {
      const rem = Array.from(activePointers.values())[0];
      lastPX = rem.x; lastPY = rem.y;
    }
  }
  window.addEventListener('pointerup', clearPointer);
  window.addEventListener('pointercancel', clearPointer);

  domEl.addEventListener('wheel', e => {
    if (mode === 'dollhouse') {
      e.preventDefault();
      dhRadius = Math.max(5.0, Math.min(28.0, dhRadius + e.deltaY * 0.012));
    }
  }, { passive: false });

  // --- Matterport-Style Smart Single-Tap & Double-Tap/Click Walk + Door, Curtain, Kitchen & Console Toggle ---
  const raycaster = new THREE.Raycaster();
  let lastDoorToggleMs = 0;
  let lastDiningToggleMs = 0;
  let lastCurtainToggleMs = 0;
  let lastKitchenToggleMs = 0;

  function isDirectLineClear(x0, z0, x1, z1) {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(2, Math.ceil(dist / 0.08));
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      if (!canStandAt(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u)) return false;
    }
    return true;
  }

  function findNearestStandable(tx, tz, fromX, fromZ) {
    if (canStandAt(tx, tz)) return { x: tx, z: tz };
    const dx = fromX - tx, dz = fromZ - tz, d = Math.hypot(dx, dz) || 1;
    for (let s = 0.08; s <= 0.48; s += 0.08) {
      const sx = tx + (dx / d) * s, sz = tz + (dz / d) * s;
      if (canStandAt(sx, sz)) return { x: sx, z: sz };
    }
    for (const r of [0.12, 0.24, 0.36]) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const sx = tx + Math.cos(ang) * r, sz = tz + Math.sin(ang) * r;
        if (canStandAt(sx, sz)) return { x: sx, z: sz };
      }
    }
    return null;
  }

  // Ultra-fast (<0.4ms) 20cm 8-way A* pathfinder with line-of-sight string-pulling around islands/doorways!
  function computeWalkPath(x0, z0, x1, z1) {
    if (isDirectLineClear(x0, z0, x1, z1)) return [{ x: x0, z: z0 }, { x: x1, z: z1 }];
    const CELL = 0.20, MINX = -0.05, MINZ = -1.12, COLS = 63, ROWS = 72;
    const toCol = x => Math.max(0, Math.min(COLS - 1, Math.round((x - MINX) / CELL)));
    const toRow = z => Math.max(0, Math.min(ROWS - 1, Math.round((z - MINZ) / CELL)));
    const toX = c => MINX + c * CELL, toZ = r => MINZ + r * CELL;

    const sc = toCol(x0), sr = toRow(z0), gc = toCol(x1), gr = toRow(z1);
    const total = COLS * ROWS;
    const gScore = new Float32Array(total).fill(1e9);
    const closed = new Uint8Array(total);
    const parent = new Int32Array(total).fill(-1);
    const startIdx = sr * COLS + sc, goalIdx = gr * COLS + gc;
    gScore[startIdx] = 0;
    const open = [startIdx];
    const dirs = [[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],[-1,-1,1.414],[1,-1,1.414],[-1,1,1.414],[1,1,1.414]];

    let found = false;
    while (open.length > 0) {
      let bestI = 0, bestF = 1e9;
      for (let i = 0; i < open.length; i++) {
        const idx = open[i];
        const c = idx % COLS, r = (idx / COLS) | 0;
        const f = gScore[idx] + Math.hypot(c - gc, r - gr);
        if (f < bestF) { bestF = f; bestI = i; }
      }
      const cur = open[bestI];
      open[bestI] = open[open.length - 1]; open.pop();
      if (cur === goalIdx) { found = true; break; }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cc = cur % COLS, cr = (cur / COLS) | 0;

      for (let d = 0; d < 8; d++) {
        const nc = cc + dirs[d][0], nr = cr + dirs[d][1];
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        const nIdx = nr * COLS + nc;
        if (closed[nIdx]) continue;
        if (nIdx !== goalIdx && !canStandAt(toX(nc), toZ(nr))) continue;
        const ng = gScore[cur] + dirs[d][2];
        if (ng < gScore[nIdx]) {
          gScore[nIdx] = ng;
          parent[nIdx] = cur;
          open.push(nIdx);
        }
      }
    }
    if (!found) return [{ x: x0, z: z0 }, { x: x1, z: z1 }];

    const raw = [{ x: x1, z: z1 }];
    let cur = parent[goalIdx];
    while (cur !== -1 && cur !== startIdx) {
      raw.push({ x: toX(cur % COLS), z: toZ((cur / COLS) | 0) });
      cur = parent[cur];
    }
    raw.push({ x: x0, z: z0 });
    raw.reverse();

    const smooth = [raw[0]];
    let anchor = 0;
    while (anchor < raw.length - 1) {
      let furthest = anchor + 1;
      for (let j = raw.length - 1; j > anchor + 1; j--) {
        if (isDirectLineClear(raw[anchor].x, raw[anchor].z, raw[j].x, raw[j].z)) {
          furthest = j;
          break;
        }
      }
      smooth.push(raw[furthest]);
      anchor = furthest;
    }
    return smooth;
  }

  function triggerSceneWalkOrDoor(clientX, clientY, allowFloorWalk, isDoubleEvent) {
    const rect = domEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(mouse, camera);

    // Pre-find closest opaque scene hit (ignores passable chairs, curtains, and window glass!)
    const hits = raycaster.intersectObjects(worldGroup.children, true);
    let solidHit = null;
    for (let i = 0; i < hits.length; i++) {
      const obj = hits[i].object;
      if (obj.userData && obj.userData.isPassableChair) continue;
      const m = obj.material;
      if (!m) continue;
      if (m === MAT.sheerCurtain || m === MAT.romanBlindLinen || m === MAT.glassClear || m === MAT.glassFrosted) continue;
      if (m.transparent && m.depthWrite === false && m !== MAT.glassShower) continue;
      solidHit = hits[i];
      break;
    }

    // 0a. If Color Studio Pick Mode ("🎯 דוגם") is active, clicking any customizable item highlights & opens it!
    if (!isDoubleEvent && typeof colorStudio !== 'undefined' && colorStudio.isPickMode()) {
      const zHits = raycaster.intersectObjects(colorStudioHitTargets, false);
      if (zHits.length > 0 && (!solidHit || zHits[0].distance <= solidHit.distance + 0.16)) {
        const zid = zHits[0].object.userData && zHits[0].object.userData.colorZone;
        if (zid) {
          colorStudio.focusZone(zid);
          return;
        }
      }
    }

    // 0. Check Interactive Extendable Console (6-Seat / 10-Seat / Fold) click/tap!
    const cHits = raycaster.intersectObjects(diningHostingSystem.hitTargets, false);
    if (cHits.length > 0 && (mode === 'dollhouse' || !solidHit || cHits[0].distance <= solidHit.distance + 0.45)) {
      const nowMs = performance.now();
      if (nowMs - lastDiningToggleMs > 420) {
        lastDiningToggleMs = nowMs;
        const nextDiningMode = diningHostingSystem.resolveHitAction(cHits[0].object);
        diningHostingSystem.setTargetMode(nextDiningMode, false);
        if (nextDiningMode === 'open6') {
          showBriefToast('🍽️ פותח שולחן ל-6 סועדים (147×92) ומביא 6 כיסאות מהמחסן...');
          if (mode === 'fps' && playerPos.x >= 8.00 && playerPos.x <= 9.90 && playerPos.z >= 5.65 && playerPos.z <= 6.90) {
            const safePt = (playerPos.x > 9.3) ? { x: 11.45, z: 6.55 } : { x: 7.45, z: 5.80 };
            tapWalk = { pts: [{ x: playerPos.x, z: playerPos.z }, safePt], segIdx: 0 };
          }
        } else if (nextDiningMode === 'open10') {
          showBriefToast('🍽️ פותח שולחן אירוח ל-10 סועדים (251×92) ומביא כיסאות מהמחסן...');
          if (mode === 'fps' && playerPos.x >= 8.00 && playerPos.x <= 10.90 && playerPos.z >= 5.65 && playerPos.z <= 6.90) {
            const safePt = (playerPos.x > 10.0) ? { x: 11.65, z: 6.55 } : { x: 7.45, z: 5.80 };
            tapWalk = { pts: [{ x: playerPos.x, z: playerPos.z }, safePt], segIdx: 0 };
          }
        } else {
          showBriefToast('🍽️ מקפל את שולחן האוכל לנישה ומחזיר כיסאות למחסן...');
        }
      }
      return;
    }

    // 1. Check interactive room door click/tap (debounced so a double-tap doesn't open-then-shut a door!)
    if (!isDoubleEvent && mode === 'fps') {
      const leaves = interactiveDoors.map(d => d.leaf);
      const doorHits = raycaster.intersectObjects(leaves, false);
      if (doorHits.length > 0 && doorHits[0].distance < 3.6 && (!solidHit || doorHits[0].distance <= solidHit.distance + 0.12)) {
        const nowMs = performance.now();
        if (nowMs - lastDoorToggleMs > 420) {
          const dObj = interactiveDoors.find(d => d.leaf === doorHits[0].object);
          if (dObj) {
            dObj.isOpen = !dObj.isOpen;
            dObj.pivot.rotation.y = dObj.isOpen ? dObj.openAngle : dObj.closedAngle;
            lastDoorToggleMs = nowMs;
          }
        }
        return;
      }
    }

    // 1b. Check Interactive Sheer Curtains & Roman Blinds click/tap (works from anywhere with line-of-sight!)
    if (!isDoubleEvent) {
      const curHits = raycaster.intersectObjects(curtainHitTargets, false);
      if (curHits.length > 0 && (mode === 'dollhouse' || (curHits[0].distance < 18.0 && (!solidHit || curHits[0].distance <= solidHit.distance + 0.28)))) {
        const nowMs = performance.now();
        if (nowMs - lastCurtainToggleMs > 300) {
          const entry = curHits[0].object.userData && curHits[0].object.userData.curtainEntry;
          if (entry) {
            entry.target = entry.target > 0.5 ? 0 : 1;
            lastCurtainToggleMs = nowMs;
            showBriefToast(entry.target > 0.5 ? '🪟 סוגר וילון...' : '🪟 פותח וילון...');
          }
        }
        return;
      }
    }

    // 1c. Check Interactive Kitchen Cabinets, Drawers, Nested Inner Drawers & Appliances!
    if (!isDoubleEvent) {
      const kHits = raycaster.intersectObjects(kitchenInteractiveSystem.hitTargets, false);
      if (kHits.length > 0 && (mode === 'dollhouse' || (kHits[0].distance < 9.5 && (!solidHit || kHits[0].distance <= solidHit.distance + 0.15)))) {
        const nowMs = performance.now();
        if (nowMs - lastKitchenToggleMs > 260) {
          if (kitchenInteractiveSystem.handleHit(kHits[0].object, showBriefToast)) {
            lastKitchenToggleMs = nowMs;
            return;
          }
        }
      }
    }

    // 2. Floor Walk (Single-Tap OR Double-Tap on Mobile, and Double-Click on Desktop!)
    if (!allowFloorWalk) return;
    if (!solidHit || solidHit.distance > 14.0) return;

    let rawX = solidHit.point.x, rawZ = solidHit.point.z;
    if (solidHit.point.y >= 0.08 && solidHit.point.y <= 0.78) {
      const dx = playerPos.x - rawX, dz = playerPos.z - rawZ, d = Math.hypot(dx, dz) || 1;
      rawX += (dx / d) * 0.35;
      rawZ += (dz / d) * 0.35;
    } else if (solidHit.point.y > 0.78) {
      return;
    }

    const standPt = findNearestStandable(rawX, rawZ, playerPos.x, playerPos.z);
    if (!standPt || Math.hypot(standPt.x - playerPos.x, standPt.z - playerPos.z) < 0.12) return;

    if (mobileToastEl) mobileToastEl.classList.add('hide');
    tapRingGrp.position.set(standPt.x, 0.008, standPt.z);
    tapRingGrp.visible = true;
    tapRingFade = 1.0;

    // If already smoothly gliding to nearly the exact same spot (e.g. 2nd tap of a double-tap!), keep momentum uninterrupted!
    if (tapWalk && tapWalk.pts.length > 1) {
      const prevDest = tapWalk.pts[tapWalk.pts.length - 1];
      if (Math.hypot(prevDest.x - standPt.x, prevDest.z - standPt.z) < 0.28) {
        return;
      }
    }

    const path = computeWalkPath(playerPos.x, playerPos.z, standPt.x, standPt.z);
    tapWalk = { pts: path, segIdx: 0 };
  }

  // =========================================================================
  // 11. GUIDED BUYER TOUR ("התחל סיור") ENGINE
  // =========================================================================
  const tourState = {
    active: false,
    paused: false,
    stopIdx: 0,
    phase: 'walk', // 'walk' | 'dwell'
    walkPts: [],
    walkDist: 0,
    walkTotal: 0,
    dwellTime: 0,
    dwellDur: 3.4,
    startLook: new THREE.Vector3(),
    endLook: new THREE.Vector3()
  };

  function updateTourCardUI(idx) {
    const st = TOUR_STOPS[idx];
    const shortArea = `${st.area.split(' ')[0]} מ"ר`;
    document.getElementById('tour-step-badge').textContent = `${idx + 1}/${TOUR_STOPS.length}`;
    document.getElementById('tour-room-name').textContent = st.name.split('—')[0].split('(')[0].trim();
    document.getElementById('tour-room-area').textContent = shortArea;
    document.getElementById('tour-room-desc').textContent = st.desc;
    document.getElementById('current-room-label').textContent = `${st.name} (${shortArea})`;
    highlightChip(idx);
  }

  function prepareTourSegment(idx, fromCurrentPos) {
    tourState.stopIdx = idx;
    const st = TOUR_STOPS[idx];
    updateTourCardUI(idx);

    const pts = [];
    if (fromCurrentPos) {
      pts.push(new THREE.Vector3(camera.position.x, EYE_HEIGHT, camera.position.z));
    }
    for (const [ax, az] of st.approach) {
      const v = new THREE.Vector3(ax, EYE_HEIGHT, az);
      if (pts.length === 0 || pts[pts.length - 1].distanceTo(v) > 0.08) {
        pts.push(v);
      }
    }
    if (pts.length === 1) {
      tourState.phase = 'dwell';
      tourState.dwellTime = 0;
      camera.position.copy(pts[0]);
    } else {
      tourState.phase = 'walk';
      tourState.walkPts = pts;
      tourState.walkDist = 0;
      let total = 0;
      for (let i = 1; i < pts.length; i++) total += pts[i - 1].distanceTo(pts[i]);
      tourState.walkTotal = Math.max(0.01, total);
    }
    tourState.startLook.set(st.look[0], st.look[1], st.look[2]);
    tourState.endLook.set(st.lookEnd[0], st.lookEnd[1], st.lookEnd[2]);
  }

  function startGuidedTour() {
    if (document.pointerLockElement) document.exitPointerLock();
    ceilingGroup.visible = true;
    wallCapsGroup.visible = false;
    mode = 'tour';
    tourState.active = true;
    tourState.paused = false;
    document.getElementById('btn-tour-pause').textContent = '⏸';
    // Always start right inside the Main Entrance Door (D1)!
    camera.position.set(11.82, EYE_HEIGHT, 7.52);
    camera.lookAt(8.80, 1.38, 7.45);
    prepareTourSegment(0, true);
    updateUIButtons();
  }

  function stopGuidedTour(silent) {
    if (!tourState.active) return;
    tourState.active = false;
    tourState.paused = false;
    if (!silent) {
      playerPos.set(camera.position.x, EYE_HEIGHT, camera.position.z);
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      yaw = Math.atan2(-dir.x, -dir.z);
      pitch = Math.asin(Math.max(-0.9, Math.min(0.9, dir.y)));
      mode = 'fps';
      updateUIButtons();
    }
  }

  function jumpTourToIndex(idx) {
    if (idx < 0) idx = 0;
    if (idx >= TOUR_STOPS.length) {
      tourState.active = false;
      dhTheta = 0.36; dhPhi = 0.56; dhRadius = 15.8;
      switchToDollhouse(true);
      return;
    }
    const st = TOUR_STOPS[idx];
    camera.position.set(st.pos[0], EYE_HEIGHT, st.pos[2]);
    tourState.phase = 'dwell';
    tourState.dwellTime = 0;
    tourState.stopIdx = idx;
    tourState.startLook.set(st.look[0], st.look[1], st.look[2]);
    tourState.endLook.set(st.lookEnd[0], st.lookEnd[1], st.lookEnd[2]);
    camera.lookAt(tourState.startLook);
    updateTourCardUI(idx);
  }

  function updateGuidedTour(dt) {
    if (!tourState.active || tourState.paused) return;
    const walkSpeed = 1.65;

    if (tourState.phase === 'walk') {
      tourState.walkDist += walkSpeed * dt;
      if (tourState.walkDist >= tourState.walkTotal) {
        const lastPt = tourState.walkPts[tourState.walkPts.length - 1];
        camera.position.copy(lastPt);
        tourState.phase = 'dwell';
        tourState.dwellTime = 0;
      } else {
        let rem = tourState.walkDist;
        const pts = tourState.walkPts;
        for (let i = 1; i < pts.length; i++) {
          const segLen = pts[i - 1].distanceTo(pts[i]);
          if (rem <= segLen || i === pts.length - 1) {
            const u = segLen > 0.001 ? rem / segLen : 1;
            camera.position.lerpVectors(pts[i - 1], pts[i], u);
            camera.position.y = EYE_HEIGHT + Math.sin(tourState.walkDist * 4.2) * 0.014;
            const segDir = pts[i].clone().sub(pts[i - 1]).normalize();
            const walkAhead = camera.position.clone().add(segDir.multiplyScalar(3.2));
            walkAhead.y = EYE_HEIGHT - 0.12;
            const arrivalBlend = Math.pow(tourState.walkDist / tourState.walkTotal, 1.8);
            const targetLook = walkAhead.lerp(tourState.startLook, arrivalBlend);
            smoothLookAt(targetLook, dt * 4.5);
            break;
          }
          rem -= segLen;
        }
      }
    } else if (tourState.phase === 'dwell') {
      tourState.dwellTime += dt;
      const u = Math.min(1, tourState.dwellTime / tourState.dwellDur);
      const eased = u * u * (3 - 2 * u);
      const lookPt = new THREE.Vector3().lerpVectors(tourState.startLook, tourState.endLook, eased);
      smoothLookAt(lookPt, dt * 4.0);

      if (tourState.dwellTime >= tourState.dwellDur) {
        const nextIdx = tourState.stopIdx + 1;
        if (nextIdx >= TOUR_STOPS.length) {
          tourState.active = false;
          dhTheta = 0.36; dhPhi = 0.56; dhRadius = 15.8;
          switchToDollhouse(true);
        } else {
          prepareTourSegment(nextIdx, true);
        }
      }
    }
  }

  const _curLookQuat = new THREE.Quaternion();
  const _tmpMat4 = new THREE.Matrix4();
  function smoothLookAt(targetVec, alpha) {
    _tmpMat4.lookAt(camera.position, targetVec, camera.up);
    _curLookQuat.setFromRotationMatrix(_tmpMat4);
    camera.quaternion.slerp(_curLookQuat, Math.min(1, alpha));
  }

  // --- Top Bar & Compact Tour Bar Button Listeners ---
  document.getElementById('btn-start-tour').addEventListener('click', () => {
    if (mode === 'tour') stopGuidedTour(false);
    else startGuidedTour();
  });
  document.getElementById('btn-dollhouse').addEventListener('click', () => {
    if (mode === 'dollhouse') switchToFPS();
    else switchToDollhouse(true);
  });
  document.getElementById('btn-fps').addEventListener('click', () => {
    if (mode !== 'fps') switchToFPS();
  });
  document.getElementById('btn-shutters').addEventListener('click', () => {
    shutterTarget = (shutterTarget > 0.5) ? 0 : 1;
    updateUIButtons();
  });
  document.getElementById('btn-night-mode').addEventListener('click', () => {
    nightTarget = (nightTarget > 0.5) ? 0 : 1;
    updateUIButtons();
  });
  document.getElementById('btn-tour-pause').addEventListener('click', () => {
    tourState.paused = !tourState.paused;
    document.getElementById('btn-tour-pause').textContent = tourState.paused ? '▶' : '⏸';
  });
  document.getElementById('btn-tour-prev').addEventListener('click', () => {
    jumpTourToIndex(Math.max(0, tourState.stopIdx - 1));
  });
  document.getElementById('btn-tour-next').addEventListener('click', () => {
    jumpTourToIndex(tourState.stopIdx + 1);
  });
  document.getElementById('btn-tour-stop').addEventListener('click', () => {
    stopGuidedTour(false);
  });

  // =========================================================================
  // INTERACTIVE COLOR & FINISH STUDIO (Kitchen, Entry/Living, Master & Rooms)
  // =========================================================================
  const colorStudio = (function initColorStudio() {
    const STORAGE_KEY = 'katchka_apt_3d_color_slots_v1';
    const PALETTES = {
      cabinet: [
        { name: 'קשמיר (מקור)', type: 'solid', hex: '#dcd5cb' },
        { name: 'לבן שבור', type: 'solid', hex: '#f2f0ec' },
        { name: 'סהרה חם', type: 'solid', hex: '#cfc2b2' },
        { name: 'גרייז׳ אבן', type: 'solid', hex: '#bfb8ae' },
        { name: 'אפור בטון', type: 'solid', hex: '#9ea1a4' },
        { name: 'מרווה מעושן', type: 'solid', hex: '#9ca899' },
        { name: 'כחול-אפור', type: 'solid', hex: '#8d9ea8' },
        { name: 'פחם גרפיט', type: 'solid', hex: '#464a50' },
        { name: 'אלון טבעי', type: 'wood', hex: '#c7ad8b', grain: 'rgba(92,64,38,0.13)' },
        { name: 'אגוז חם', type: 'wood', hex: '#9b7e62', grain: 'rgba(54,36,20,0.20)' },
        { name: 'אלון מעושן כהה', type: 'wood', hex: '#715d4b', grain: 'rgba(32,20,10,0.28)' }
      ],
      wood: [
        { name: 'אלון בהיר טבעי', type: 'wood', hex: '#d5bd9c', grain: 'rgba(92,64,38,0.11)' },
        { name: 'אלון טבעי', type: 'wood', hex: '#c7ad8b', grain: 'rgba(95,68,42,0.12)' },
        { name: 'אלון מולבן', type: 'wood', hex: '#dfd2be', grain: 'rgba(110,92,70,0.10)' },
        { name: 'אלון דבש', type: 'wood', hex: '#b89164', grain: 'rgba(74,46,20,0.16)' },
        { name: 'אגוז חם', type: 'wood', hex: '#9d866d', grain: 'rgba(62,44,28,0.16)' },
        { name: 'עץ כהה מעושן', type: 'wood', hex: '#715d4b', grain: 'rgba(32,20,10,0.28)' },
        { name: 'אספרסו כהה', type: 'wood', hex: '#4e3d30', grain: 'rgba(18,10,4,0.34)' },
        { name: 'קשמיר אטום', type: 'solid', hex: '#dcd5cb' },
        { name: 'לבן שבור', type: 'solid', hex: '#f2f0ec' },
        { name: 'שחור מט', type: 'solid', hex: '#2c3036' }
      ],
      fabric: [
        { name: 'בז׳ חם (מקור)', type: 'fabric', hex: '#cbbba2' },
        { name: 'שמנת בוקלה', type: 'fabric', hex: '#eae4d8' },
        { name: 'חול טבעי', type: 'fabric', hex: '#ddd2c0' },
        { name: 'גרייז׳ אבן', type: 'fabric', hex: '#b5afa6' },
        { name: 'קאמל עדין', type: 'fabric', hex: '#b78b67' },
        { name: 'ירוק זית רך', type: 'fabric', hex: '#949c88' },
        { name: 'כחול פטרול', type: 'fabric', hex: '#6b7f8c' },
        { name: 'אפור פחם', type: 'fabric', hex: '#585c62' }
      ]
    };

    const TABS = [
      { id: 'kitchen', label: 'מטבח' },
      { id: 'living',  label: 'סלון וכניסה' },
      { id: 'master',  label: 'חדר הורים' },
      { id: 'rooms',   label: 'חדרים' }
    ];

    const ZONES = [
      { id: 'kitchenMainCab', tab: 'kitchen', title: 'חזיתות מטבח (כיור, מגירות ותנור)', palette: 'cabinet', mat: () => MAT.kitchenMainCab,
        def: { name: 'קשמיר (מקור)', type: 'solid', hex: '#dcd5cb' } },
      { id: 'kitchenIslandCab', tab: 'kitchen', title: 'חזיתות האי (מגירות וארון חיצוני)', palette: 'cabinet', mat: () => MAT.kitchenIslandCab,
        linkedTo: 'kitchenMainCab', splitLabel: 'פצל צבע אי',
        def: { name: 'קשמיר (מקור)', type: 'solid', hex: '#dcd5cb' } },
      { id: 'kitchenUpper', tab: 'kitchen', title: 'ארונות עליונים ומדף פתוח', palette: 'wood', mat: () => MAT.kitchenDarkOak,
        def: { name: 'עץ כהה מעושן', type: 'wood', hex: '#715d4b', grain: 'rgba(32,20,10,0.28)' } },
      { id: 'islandSeating', tab: 'kitchen', title: 'דופן עץ בישיבת האי (כיסאות בר)', palette: 'wood', mat: () => MAT.islandSeatingWood,
        def: { name: 'אלון בהיר טבעי', type: 'wood', hex: '#d5bd9c', grain: 'rgba(92,64,38,0.11)' } },

      { id: 'entryDoors', tab: 'living', title: 'דלתות ארון כניסה / סלון', palette: 'cabinet', mat: () => MAT.entryDoorsCab,
        def: { name: 'קשמיר (מקור)', type: 'solid', hex: '#dcd5cb' } },
      { id: 'entryNiche', tab: 'living', title: 'נישת עץ ומדפים בארון כניסה', palette: 'wood', mat: () => MAT.entryNicheWood,
        def: { name: 'אגוז חם', type: 'wood', hex: '#9d866d', grain: 'rgba(62,44,28,0.16)' } },
      { id: 'consoleTable', tab: 'living', title: 'קונסולה נפתחת (סגור ופתוח)', palette: 'wood', mat: () => window._diningConsoleParts && window._diningConsoleParts.consoleOakMat,
        def: { name: 'אלון טבעי', type: 'wood', hex: '#c7ad8b', grain: 'rgba(95,68,42,0.12)' } },
      { id: 'livingSofa', tab: 'living', title: 'ספה פינתית בסלון', palette: 'fabric', mat: () => MAT.sofaBeige,
        def: { name: 'בז׳ חם (מקור)', type: 'fabric', hex: '#cbbba2' } },
      { id: 'livingArmchair', tab: 'living', title: 'כורסה בסלון', palette: 'fabric', mat: () => MAT.livingArmchair,
        linkedTo: 'livingSofa', splitLabel: 'פצל כורסה',
        def: { name: 'בז׳ חם (מקור)', type: 'fabric', hex: '#cbbba2' } },

      { id: 'masterWardrobe', tab: 'master', title: 'ארון הזזה (מבואת חדר הורים)', palette: 'cabinet', mat: () => MAT.masterWardrobeCab,
        def: { name: 'קשמיר (מקור)', type: 'solid', hex: '#dcd5cb' } },
      { id: 'masterVanityFronts', tab: 'master', title: 'חזיתות שידת מגירות ופינת איפור', palette: 'cabinet', mat: () => MAT.masterVanityFronts,
        def: { name: 'קשמיר (מקור)', type: 'solid', hex: '#dcd5cb' } },
      { id: 'masterVanityWood', tab: 'master', title: 'משטח עץ (פינת איפור ושידה)', palette: 'wood', mat: () => MAT.masterVanityWood,
        def: { name: 'אלון טבעי', type: 'wood', hex: '#c7ad8b', grain: 'rgba(95,68,42,0.12)' } },

      { id: 'studyWardrobe', tab: 'rooms', title: 'ארון חדר עבודה 2', palette: 'cabinet', mat: () => MAT.studyWardrobeCab,
        def: { name: 'לבן שבור', type: 'solid', hex: '#f2f0ec' } },
      { id: 'bed3Wardrobe', tab: 'rooms', title: 'ארון חדר שינה 3', palette: 'cabinet', mat: () => MAT.bed3WardrobeCab,
        def: { name: 'קשמיר (מקור)', type: 'solid', hex: '#dcd5cb' } }
    ];

    const ZONE_MAP = Object.create(null);
    ZONES.forEach(z => { ZONE_MAP[z.id] = z; });

    const PRESETS = [
      { id: 'orig', label: 'מקור', values: {}, splits: {} },
      {
        id: 'warmLight', label: 'חם ובהיר',
        splits: { kitchenIslandCab: false, livingArmchair: false },
        values: {
          kitchenMainCab: { name: 'לבן שבור', type: 'solid', hex: '#f2f0ec' },
          kitchenUpper: { name: 'אלון טבעי', type: 'wood', hex: '#c7ad8b', grain: 'rgba(95,68,42,0.12)' },
          islandSeating: { name: 'אלון בהיר טבעי', type: 'wood', hex: '#d5bd9c', grain: 'rgba(92,64,38,0.11)' },
          entryDoors: { name: 'לבן שבור', type: 'solid', hex: '#f2f0ec' },
          entryNiche: { name: 'אלון טבעי', type: 'wood', hex: '#c7ad8b', grain: 'rgba(95,68,42,0.12)' },
          consoleTable: { name: 'אלון מולבן', type: 'wood', hex: '#dfd2be', grain: 'rgba(110,92,70,0.10)' },
          livingSofa: { name: 'שמנת בוקלה', type: 'fabric', hex: '#eae4d8' },
          masterWardrobe: { name: 'קשמיר (מקור)', type: 'solid', hex: '#dcd5cb' },
          masterVanityFronts: { name: 'לבן שבור', type: 'solid', hex: '#f2f0ec' },
          masterVanityWood: { name: 'אלון בהיר טבעי', type: 'wood', hex: '#d5bd9c', grain: 'rgba(92,64,38,0.11)' }
        }
      },
      {
        id: 'modernGreige', label: 'גרייז׳ מודרני',
        splits: { kitchenIslandCab: true, livingArmchair: true },
        values: {
          kitchenMainCab: { name: 'גרייז׳ אבן', type: 'solid', hex: '#bfb8ae' },
          kitchenIslandCab: { name: 'פחם גרפיט', type: 'solid', hex: '#464a50' },
          kitchenUpper: { name: 'אספרסו כהה', type: 'wood', hex: '#4e3d30', grain: 'rgba(18,10,4,0.34)' },
          islandSeating: { name: 'אגוז חם', type: 'wood', hex: '#9d866d', grain: 'rgba(62,44,28,0.16)' },
          entryDoors: { name: 'גרייז׳ אבן', type: 'solid', hex: '#bfb8ae' },
          entryNiche: { name: 'עץ כהה מעושן', type: 'wood', hex: '#715d4b', grain: 'rgba(32,20,10,0.28)' },
          consoleTable: { name: 'אגוז חם', type: 'wood', hex: '#9d866d', grain: 'rgba(62,44,28,0.16)' },
          livingSofa: { name: 'גרייז׳ אבן', type: 'fabric', hex: '#b5afa6' },
          livingArmchair: { name: 'קאמל עדין', type: 'fabric', hex: '#b78b67' },
          masterWardrobe: { name: 'גרייז׳ אבן', type: 'solid', hex: '#bfb8ae' },
          masterVanityFronts: { name: 'גרייז׳ אבן', type: 'solid', hex: '#bfb8ae' },
          masterVanityWood: { name: 'אגוז חם', type: 'wood', hex: '#9d866d', grain: 'rgba(62,44,28,0.16)' }
        }
      },
      {
        id: 'sageNatural', label: 'מרווה טבעי',
        splits: { kitchenIslandCab: false, livingArmchair: true },
        values: {
          kitchenMainCab: { name: 'מרווה מעושן', type: 'solid', hex: '#9ca899' },
          kitchenUpper: { name: 'אלון בהיר טבעי', type: 'wood', hex: '#d5bd9c', grain: 'rgba(92,64,38,0.11)' },
          islandSeating: { name: 'אלון בהיר טבעי', type: 'wood', hex: '#d5bd9c', grain: 'rgba(92,64,38,0.11)' },
          entryDoors: { name: 'סהרה חם', type: 'solid', hex: '#cfc2b2' },
          entryNiche: { name: 'אלון דבש', type: 'wood', hex: '#b89164', grain: 'rgba(74,46,20,0.16)' },
          consoleTable: { name: 'אלון דבש', type: 'wood', hex: '#b89164', grain: 'rgba(74,46,20,0.16)' },
          livingSofa: { name: 'חול טבעי', type: 'fabric', hex: '#ddd2c0' },
          livingArmchair: { name: 'ירוק זית רך', type: 'fabric', hex: '#949c88' },
          masterWardrobe: { name: 'סהרה חם', type: 'solid', hex: '#cfc2b2' },
          masterVanityFronts: { name: 'מרווה מעושן', type: 'solid', hex: '#9ca899' },
          masterVanityWood: { name: 'אלון טבעי', type: 'wood', hex: '#c7ad8b', grain: 'rgba(95,68,42,0.12)' }
        }
      }
    ];

    const state = {
      open: false,
      collapsed: false,
      pickMode: false,
      activeTab: 'kitchen',
      values: Object.create(null),
      splits: { kitchenIslandCab: false, livingArmchair: false },
      slots: [null, null, null]
    };

    ZONES.forEach(z => { state.values[z.id] = Object.assign({}, z.def); });

    // Load saved comparison slots from localStorage safely
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 3) state.slots = parsed;
      }
    } catch (_) {}

    function persistSlots() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.slots)); } catch (_) {}
    }

    const panelEl = document.getElementById('color-studio-panel');
    const toggleBtn = document.getElementById('btn-color-studio');
    const pickBtn = document.getElementById('cs-pick-btn');
    const collapseBtn = document.getElementById('cs-collapse-btn');
    const closeBtn = document.getElementById('cs-close-btn');
    const presetsRow = document.getElementById('cs-presets-row');
    const slotsRow = document.getElementById('cs-slots-row');
    const tabsRow = document.getElementById('cs-tabs-row');
    const bodyEl = document.getElementById('cs-body');
    const shareBtn = document.getElementById('cs-share-btn');
    const resetAllBtn = document.getElementById('cs-reset-all-btn');

    function applyZone(zoneId, spec, skipRender) {
      const z = ZONE_MAP[zoneId];
      if (!z) return;
      state.values[zoneId] = Object.assign({}, spec);
      const m = z.mat();
      if (m) applyStudioFinish(m, state.values[zoneId]);
      // Propagate to any linked child zone that isn't split!
      ZONES.forEach(child => {
        if (child.linkedTo === zoneId && !state.splits[child.id]) {
          state.values[child.id] = Object.assign({}, spec);
          const cm = child.mat();
          if (cm) applyStudioFinish(cm, state.values[child.id]);
        }
      });
      if (!skipRender) {
        renderBody();
        renderer.render(scene, camera);
      }
    }

    function applyFullSnapshot(snap) {
      state.splits = Object.assign({ kitchenIslandCab: false, livingArmchair: false }, (snap && snap.splits) || {});
      ZONES.forEach(z => {
        const v = (snap && snap.values && snap.values[z.id]) ? snap.values[z.id] : z.def;
        state.values[z.id] = Object.assign({}, v);
      });
      // Enforce linked zones if not split
      ZONES.forEach(z => {
        if (z.linkedTo && !state.splits[z.id]) {
          state.values[z.id] = Object.assign({}, state.values[z.linkedTo]);
        }
      });
      ZONES.forEach(z => {
        const m = z.mat();
        if (m) applyStudioFinish(m, state.values[z.id]);
      });
      renderBody();
      renderer.render(scene, camera);
    }

    function getCompactDiffPayload() {
      const vals = {};
      ZONES.forEach(z => {
        const cur = state.values[z.id];
        if (!cur) return;
        if (z.linkedTo && !state.splits[z.id]) return;
        if (cur.hex !== z.def.hex || cur.type !== z.def.type) {
          vals[z.id] = { t: cur.type[0], h: cur.hex.replace('#', ''), n: cur.name || '' };
        }
      });
      const sp = {};
      if (state.splits.kitchenIslandCab) sp.i = 1;
      if (state.splits.livingArmchair) sp.a = 1;
      return { v: vals, s: sp };
    }

    function applyCompactDiffPayload(p) {
      if (!p || typeof p !== 'object') return;
      const typeMap = { s: 'solid', w: 'wood', f: 'fabric' };
      const snap = { values: {}, splits: { kitchenIslandCab: !!(p.s && p.s.i), livingArmchair: !!(p.s && p.s.a) } };
      if (p.v && typeof p.v === 'object') {
        Object.keys(p.v).forEach(k => {
          const z = ZONE_MAP[k];
          if (!z) return;
          const entry = p.v[k];
          const t = typeMap[entry.t] || z.def.type;
          const hex = '#' + String(entry.h || '').replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
          if (hex.length !== 7) return;
          const match = (PALETTES[z.palette] || []).find(sw => sw.hex.toLowerCase() === hex.toLowerCase() && sw.type === t);
          snap.values[k] = match ? Object.assign({}, match) : { name: entry.n || 'מותאם אישית', type: t, hex };
        });
      }
      applyFullSnapshot(snap);
    }

    function encodeShareParam() {
      const payload = getCompactDiffPayload();
      const json = JSON.stringify(payload);
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function decodeShareParam(str) {
      try {
        const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return JSON.parse(new TextDecoder().decode(bytes));
      } catch (_) {
        return null;
      }
    }

    function renderPresetsAndSlots() {
      presetsRow.innerHTML = '<span class="cs-row-label">ערכות:</span>';
      PRESETS.forEach(pr => {
        const btn = document.createElement('button');
        btn.className = 'cs-chip';
        btn.textContent = pr.label;
        btn.addEventListener('click', () => {
          applyFullSnapshot({ values: pr.values, splits: pr.splits });
          showBriefToast('🎨 הוחלה ערכת גוונים: ' + pr.label);
        });
        presetsRow.appendChild(btn);
      });

      slotsRow.innerHTML = '<span class="cs-row-label">השוואה:</span>';
      const slotNames = ['אופציה א׳', 'אופציה ב׳', 'אופציה ג׳'];
      slotNames.forEach((sName, idx) => {
        const hasData = !!state.slots[idx];
        const wrap = document.createElement('span');
        wrap.className = 'cs-slot-wrap' + (hasData ? ' has-data' : '');

        const loadBtn = document.createElement('button');
        loadBtn.className = 'cs-slot-load';
        loadBtn.textContent = sName;
        loadBtn.title = hasData ? 'לחץ לטעינת ' + sName : 'עדיין לא נשמרה ' + sName + ' — לחץ על 💾 לשמירה';
        loadBtn.addEventListener('click', () => {
          if (!state.slots[idx]) {
            state.slots[idx] = { values: JSON.parse(JSON.stringify(state.values)), splits: Object.assign({}, state.splits) };
            persistSlots();
            renderPresetsAndSlots();
            showBriefToast('💾 השילוב הנוכחי נשמר ב-' + sName);
          } else {
            applyFullSnapshot(state.slots[idx]);
            showBriefToast('✨ נטענה ' + sName);
          }
        });

        const saveBtn = document.createElement('button');
        saveBtn.className = 'cs-slot-save';
        saveBtn.textContent = '💾';
        saveBtn.title = 'שמור את השילוב הנוכחי ב-' + sName;
        saveBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.slots[idx] = { values: JSON.parse(JSON.stringify(state.values)), splits: Object.assign({}, state.splits) };
          persistSlots();
          renderPresetsAndSlots();
          showBriefToast('💾 נשמר ב-' + sName + '!');
        });

        wrap.appendChild(loadBtn);
        wrap.appendChild(saveBtn);
        slotsRow.appendChild(wrap);
      });
    }

    function renderTabs() {
      tabsRow.innerHTML = '';
      TABS.forEach(t => {
        const btn = document.createElement('button');
        btn.className = 'cs-tab' + (state.activeTab === t.id ? ' active' : '');
        btn.textContent = t.label;
        btn.addEventListener('click', () => {
          state.activeTab = t.id;
          renderTabs();
          renderBody();
        });
        tabsRow.appendChild(btn);
      });
    }

    function renderBody(flashZoneId) {
      bodyEl.innerHTML = '';
      const tabZones = ZONES.filter(z => z.tab === state.activeTab);
      tabZones.forEach(z => {
        const isLinkedChild = !!z.linkedTo && !state.splits[z.id];
        const cur = state.values[z.id] || z.def;
        const card = document.createElement('div');
        card.className = 'cs-zone' + (isLinkedChild ? ' linked-dim' : '') + (flashZoneId === z.id ? ' flash' : '');
        card.dataset.zoneId = z.id;

        const head = document.createElement('div');
        head.className = 'cs-zone-head';
        const titleWrap = document.createElement('div');
        const tEl = document.createElement('div');
        tEl.className = 'cs-zone-title';
        tEl.textContent = z.title;
        const subEl = document.createElement('div');
        subEl.className = 'cs-zone-sub';
        subEl.textContent = isLinkedChild ? ('מסונכרן (' + (cur.name || cur.hex) + ')') : (cur.name || cur.hex);
        titleWrap.appendChild(tEl);
        titleWrap.appendChild(subEl);

        const tools = document.createElement('div');
        tools.className = 'cs-zone-tools';
        if (z.linkedTo) {
          const lbl = document.createElement('label');
          lbl.className = 'cs-link-toggle';
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = !!state.splits[z.id];
          chk.addEventListener('change', () => {
            state.splits[z.id] = chk.checked;
            if (!chk.checked) {
              applyZone(z.id, state.values[z.linkedTo], true);
            }
            renderBody();
            renderer.render(scene, camera);
          });
          const sp = document.createElement('span');
          sp.textContent = z.splitLabel || 'פצל';
          lbl.appendChild(chk);
          lbl.appendChild(sp);
          tools.appendChild(lbl);
        }
        const rst = document.createElement('button');
        rst.className = 'cs-reset-one';
        rst.textContent = '↺';
        rst.title = 'אפס פריט זה למקור';
        rst.addEventListener('click', () => {
          if (z.linkedTo && !state.splits[z.id]) state.splits[z.id] = true;
          applyZone(z.id, z.def);
        });
        tools.appendChild(rst);

        head.appendChild(titleWrap);
        head.appendChild(tools);
        card.appendChild(head);

        if (!isLinkedChild) {
          const swRow = document.createElement('div');
          swRow.className = 'cs-swatches';
          const pal = PALETTES[z.palette] || PALETTES.cabinet;
          pal.forEach(sw => {
            const b = document.createElement('button');
            b.className = 'cs-swatch'
              + (sw.type === 'wood' ? ' wood-swatch' : (sw.type === 'fabric' ? ' fabric-swatch' : ''))
              + (cur.hex.toLowerCase() === sw.hex.toLowerCase() && cur.type === sw.type ? ' selected' : '');
            b.style.backgroundColor = sw.hex;
            b.title = sw.name;
            b.setAttribute('aria-label', sw.name);
            b.addEventListener('click', () => applyZone(z.id, sw));
            swRow.appendChild(b);
          });

          // Custom Color Picker preserving the zone's natural finish type — updates in-place so picker stays open while dragging!
          const cWrap = document.createElement('label');
          cWrap.className = 'cs-custom-wrap';
          cWrap.title = 'בחר גוון חופשי מותאם אישית (נשאר פתוח תוך כדי הזזה)';
          const inp = document.createElement('input');
          inp.type = 'color';
          inp.value = cur.hex;
          inp.addEventListener('input', () => {
            const customType = (z.palette === 'fabric') ? 'fabric' : (z.palette === 'wood' ? 'wood' : 'solid');
            const labelTxt = 'מותאם (' + inp.value.toUpperCase() + ')';
            applyZone(z.id, { name: labelTxt, type: customType, hex: inp.value, liveCustom: true }, true);
            subEl.textContent = labelTxt;
            swRow.querySelectorAll('.cs-swatch.selected').forEach(el => el.classList.remove('selected'));
            // Update linked child subtitle in place without rebuilding DOM!
            ZONES.forEach(child => {
              if (child.linkedTo === z.id && !state.splits[child.id]) {
                const cCard = bodyEl.querySelector('[data-zone-id="' + child.id + '"] .cs-zone-sub');
                if (cCard) cCard.textContent = 'מסונכרן (' + labelTxt + ')';
              }
            });
            renderer.render(scene, camera);
          });
          const dot = document.createElement('span');
          dot.className = 'cs-custom-dot';
          dot.textContent = '+';
          cWrap.appendChild(inp);
          cWrap.appendChild(dot);
          swRow.appendChild(cWrap);
          card.appendChild(swRow);
        }
        bodyEl.appendChild(card);
      });

      if (state.activeTab === 'rooms') {
        const note = document.createElement('div');
        note.style.cssText = 'font-size:11px;color:#94a3b8;padding:4px 4px 0;text-align:center;';
        note.textContent = '🔒 הארון בממ"ד קיים ועובר איתכם — לכן נשאר נעול';
        bodyEl.appendChild(note);
      }

      if (flashZoneId) {
        const targetCard = bodyEl.querySelector('[data-zone-id="' + flashZoneId + '"]');
        if (targetCard) {
          targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          setTimeout(() => targetCard.classList.remove('flash'), 1200);
        }
      }
    }

    function setOpen(val) {
      state.open = !!val;
      if (!state.open) {
        state.pickMode = false;
        pickBtn.classList.remove('active');
      }
      panelEl.classList.toggle('open', state.open);
      document.body.classList.toggle('color-studio-open', state.open);
      toggleBtn.classList.toggle('active', state.open);
    }

    function focusZone(zoneId) {
      const z = ZONE_MAP[zoneId];
      if (!z) return;
      if (z.linkedTo && !state.splits[z.id]) {
        // Focus the parent or allow user to split directly on child!
      }
      state.activeTab = z.tab;
      state.collapsed = false;
      panelEl.classList.remove('collapsed');
      collapseBtn.textContent = '⬇';
      if (!state.open) setOpen(true);
      renderTabs();
      renderBody(z.id);
      showBriefToast('🎯 נבחר לעריכה: ' + z.title);
    }

    // Prevent clicks/drags inside the Color Studio drawer from moving the 3D camera
    ['pointerdown', 'wheel', 'touchstart'].forEach(ev => {
      panelEl.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    });

    toggleBtn.addEventListener('click', () => setOpen(!state.open));
    closeBtn.addEventListener('click', () => setOpen(false));
    collapseBtn.addEventListener('click', () => {
      state.collapsed = !state.collapsed;
      panelEl.classList.toggle('collapsed', state.collapsed);
      collapseBtn.textContent = state.collapsed ? '⬆' : '⬇';
    });
    pickBtn.addEventListener('click', () => {
      state.pickMode = !state.pickMode;
      pickBtn.classList.toggle('active', state.pickMode);
      showBriefToast(state.pickMode ? '🎯 מצב דוגם פעיל — לחץ על ארון/ספה/קונסולה בדירה' : '🎯 מצב דוגם כובה — לחיצה רגילה לפתיחת ארונות');
    });
    resetAllBtn.addEventListener('click', () => {
      applyFullSnapshot({ values: {}, splits: {} });
      showBriefToast('↺ כל הגוונים אופסו למקור');
    });
    shareBtn.addEventListener('click', () => {
      const encoded = encodeShareParam();
      let shareUrl = '';
      try {
        const u = new URL(window.location.href);
        if (encoded && encoded !== 'eyJ2Ijp7fSwicyI6e319') u.searchParams.set('c', encoded);
        else u.searchParams.delete('c');
        shareUrl = u.toString();
        window.history.replaceState(null, '', shareUrl);
      } catch (_) {
        shareUrl = '?c=' + encoded;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl)
          .then(() => showBriefToast('🔗 הקישור עם השילוב שבחרת הועתק ללוח!'))
          .catch(() => showBriefToast('🔗 הקישור עודכן בשורת הכתובת!'));
      } else {
        showBriefToast('🔗 הקישור עודכן בשורת הכתובת!');
      }
    });

    renderPresetsAndSlots();
    renderTabs();
    renderBody();

    // Auto-apply shared URL color configuration (?c=...) on page startup!
    try {
      const initThemeParam = new URLSearchParams(window.location.search).get('c');
      if (initThemeParam) {
        const dec = decodeShareParam(initThemeParam);
        if (dec) applyCompactDiffPayload(dec);
      }
    } catch (_) {}

    return {
      setOpen,
      isPickMode: () => state.open && state.pickMode,
      focusZone,
      applyZone,
      applyPreset: (id) => {
        const pr = PRESETS.find(x => x.id === id);
        if (pr) applyFullSnapshot({ values: pr.values, splits: pr.splits });
      },
      getState: () => ({ values: state.values, splits: state.splits })
    };
  })();

  // Expose helper hooks for automated testing & upcoming individual light switches
  window.__tourApp = {
    switchToDollhouse: () => { switchToDollhouse(false); renderer.render(scene, camera); },
    switchToFPS: (x, z, yw, pt) => {
      stopGuidedTour(true);
      ceilingGroup.visible = true;
      wallCapsGroup.visible = false;
      mode = 'fps';
      if (typeof x === 'number') playerPos.set(x, EYE_HEIGHT, z);
      if (typeof yw === 'number') { yaw = yw; pitch = (typeof pt === 'number') ? pt : -0.05; }
      applyFPSCamera();
      updateUIButtons();
      renderer.render(scene, camera);
    },
    setShutters: (val, instant) => {
      shutterTarget = Math.max(0, Math.min(1, Number(val) || 0));
      if (instant) {
        shutterProgress = shutterTarget;
        updateEnvironmentLighting(shutterProgress, nightProgress);
        renderer.render(scene, camera);
      }
      updateUIButtons();
    },
    setNightMode: (isNight, instant) => {
      nightTarget = isNight ? 1 : 0;
      if (instant) {
        nightProgress = nightTarget;
        updateEnvironmentLighting(shutterProgress, nightProgress);
        renderer.render(scene, camera);
      }
      updateUIButtons();
    },
    setDining: (val, instant) => {
      diningHostingSystem.setTargetMode(val, !!instant);
      if (instant) renderer.render(scene, camera);
    },
    getDiningMode: () => diningHostingSystem.getMode(),
    setCurtains: (val, instant) => {
      const tv = Math.max(0, Math.min(1, Number(val) || 0));
      for (let i = 0; i < interactiveCurtains.length; i++) {
        interactiveCurtains[i].target = tv;
        if (instant) {
          interactiveCurtains[i].progress = tv;
          interactiveCurtains[i].applyProgress(tv);
        }
      }
      if (instant) renderer.render(scene, camera);
    },
    kitchen: kitchenInteractiveSystem,
    colorStudio,
    circuits: HOME_CIRCUITS,
    startGuidedTour,
    jumpTourToIndex
  };

  // --- Live Room Detection & Dollhouse Label Projection ---
  function updateLiveRoomReadout() {
    if (mode !== 'fps') return;
    const x = playerPos.x, z = playerPos.z;
    for (let i = 0; i < ROOM_ZONES.length; i++) {
      const r = ROOM_ZONES[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        document.getElementById('current-room-label').textContent = `${r.name} (${r.area})`;
        return;
      }
    }
  }

  const _projVec = new THREE.Vector3();
  function updateDollhouseLabels() {
    if (mode !== 'dollhouse') return;
    const w = window.innerWidth, h = window.innerHeight;
    for (let i = 0; i < dhLabelElements.length; i++) {
      const item = dhLabelElements[i];
      _projVec.copy(item.worldPos).project(camera);
      if (_projVec.z > 1) {
        item.el.style.display = 'none';
      } else {
        item.el.style.display = 'block';
        item.el.style.left = `${(_projVec.x * 0.5 + 0.5) * w}px`;
        item.el.style.top = `${(-_projVec.y * 0.5 + 0.5) * h}px`;
      }
    }
  }

  // --- Resize & Main Animation Loop ---
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  applyFPSCamera();
  updateEnvironmentLighting(shutterProgress, nightProgress);
  updateUIButtons();
  renderer.render(scene, camera);

  // Optional URL query hooks (?view=dollhouse | ?stop=N | ?tour=1 | ?cam=x,y,z,lx,ly,lz | ?night=1 | ?shutters=1 | ?dining=6|10 | ?curtains=1)
  try {
    const qp = new URLSearchParams(window.location.search);
    if (qp.has('shutters')) {
      const sv = parseFloat(qp.get('shutters'));
      shutterTarget = shutterProgress = isNaN(sv) ? 1 : Math.max(0, Math.min(1, sv));
    }
    if (qp.get('night') === '1') {
      nightTarget = nightProgress = 1;
    }
    if (qp.has('dining')) {
      const rawDining = qp.get('dining');
      diningHostingSystem.setTargetMode(rawDining || '10', true);
    }
    if (qp.has('curtains')) {
      const cv = parseFloat(qp.get('curtains'));
      const ct = isNaN(cv) ? 1 : Math.max(0, Math.min(1, cv));
      for (let i = 0; i < interactiveCurtains.length; i++) {
        interactiveCurtains[i].target = interactiveCurtains[i].progress = ct;
        interactiveCurtains[i].applyProgress(ct);
      }
    }
    if (qp.has('shutters') || qp.has('night')) {
      updateEnvironmentLighting(shutterProgress, nightProgress);
      updateUIButtons();
    }
    if (qp.get('view') === 'dollhouse') {
      switchToDollhouse(false);
      updateDollhouseLabels();
      renderer.render(scene, camera);
    } else if (qp.has('cam')) {
      const nums = qp.get('cam').split(',').map(Number);
      if (nums.length >= 6) {
        playerPos.set(nums[0], nums[1], nums[2]);
        const dx = nums[3] - nums[0], dy = nums[4] - nums[1], dz = nums[5] - nums[2];
        yaw = Math.atan2(-dx, -dz);
        pitch = Math.atan2(dy, Math.hypot(dx, dz));
        applyFPSCamera();
        updateLiveRoomReadout();
        renderer.render(scene, camera);
      }
    } else if (qp.get('tour') === '1') {
      startGuidedTour();
      if (qp.has('stop')) jumpTourToIndex(parseInt(qp.get('stop'), 10) || 0);
      camera.lookAt(tourState.startLook);
      renderer.render(scene, camera);
    } else if (qp.has('stop')) {
      const si = parseInt(qp.get('stop'), 10) || 0;
      const st = TOUR_STOPS[si];
      if (st) {
        playerPos.set(st.pos[0], EYE_HEIGHT, st.pos[2]);
        yaw = Math.atan2(-(st.look[0] - st.pos[0]), -(st.look[2] - st.pos[2]));
        pitch = -0.06;
        applyFPSCamera();
        updateLiveRoomReadout();
        renderer.render(scene, camera);
      }
    } else if (qp.has('shutters') || qp.has('night') || qp.has('dining') || qp.has('curtains')) {
      renderer.render(scene, camera);
    }
  } catch (_) {}

  let _staticFrames = 0;
  const _isStaticShot = window.location.search.includes('static=1');
  let prevTime = performance.now();
  function animate(now) {
    if (!_isStaticShot || ++_staticFrames < 4) {
      requestAnimationFrame(animate);
    }
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;

    // Smoothly animate motorized roller shutters & Day/Night transition
    let envDirty = false;
    if (Math.abs(shutterProgress - shutterTarget) > 0.0005) {
      const stepS = dt * 0.82; // ~1.2s full motorized roll down/up
      if (shutterProgress < shutterTarget) shutterProgress = Math.min(shutterTarget, shutterProgress + stepS);
      else shutterProgress = Math.max(shutterTarget, shutterProgress - stepS);
      envDirty = true;
    }
    if (Math.abs(nightProgress - nightTarget) > 0.0005) {
      const stepN = dt * 1.05; // ~0.95s smooth twilight transition
      if (nightProgress < nightTarget) nightProgress = Math.min(nightTarget, nightProgress + stepN);
      else nightProgress = Math.max(nightTarget, nightProgress - stepN);
      envDirty = true;
    }
    if (envDirty) {
      updateEnvironmentLighting(shutterProgress, nightProgress);
    }

    // Smoothly animate 6-Seat / 10-Seat Extendable Console Dining Table, Folding Chairs & 3D Pill Buttons
    diningHostingSystem.tick(dt, now, hoveredConsoleObj);

    // Smoothly animate Interactive Sheer Curtains, Roman Blinds & Kitchen Cabinets/Drawers/Appliances
    for (let ci = 0; ci < interactiveCurtains.length; ci++) {
      const ce = interactiveCurtains[ci];
      if (Math.abs(ce.progress - ce.target) > 0.0004) {
        const stepC = dt * 1.25;
        if (ce.progress < ce.target) ce.progress = Math.min(ce.target, ce.progress + stepC);
        else ce.progress = Math.max(ce.target, ce.progress - stepC);
        ce.applyProgress(ce.progress);
      }
    }
    kitchenInteractiveSystem.tick(dt, showBriefToast);

    if (mode !== 'fps' && tapWalk) {
      cancelTapWalk();
    }

    if (mode === 'transition' && camTween) {
      camTween.t += dt / camTween.dur;
      if (typeof camTween.hideRoofAtT === 'number' && camTween.t >= camTween.hideRoofAtT) {
        ceilingGroup.visible = false;
        wallCapsGroup.visible = true;
      }
      const u = Math.min(1, camTween.t);
      const eased = u * u * (3 - 2 * u);
      camera.position.lerpVectors(camTween.fromPos, camTween.toPos, eased);
      const lk = new THREE.Vector3().lerpVectors(camTween.fromLook, camTween.toLook, eased);
      camera.lookAt(lk);
      if (u >= 1) {
        const cb = camTween.onDone;
        camTween = null;
        if (cb) cb();
      }
    } else if (mode === 'fps') {
      const turn = (keys.turnLeft ? 1 : 0) - (keys.turnRight ? 1 : 0);
      if (turn !== 0) {
        yaw += turn * 1.75 * dt; // Q = turn left (+yaw), E = turn right (-yaw)
        applyFPSCamera();
      }
      const fwd = (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0);
      const str = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (fwd !== 0 || str !== 0) {
        const len = Math.hypot(fwd, str);
        const nf = fwd / len, ns = str / len;
        const speed = 2.65 * dt;
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        const rx = Math.cos(yaw), rz = -Math.sin(yaw);
        movePlayerWithSlide((fx * nf + rx * ns) * speed, (fz * nf + rz * ns) * speed);
        applyFPSCamera();
        updateLiveRoomReadout();
      } else if (tapWalk && tapWalk.pts.length > 1) {
        const target = tapWalk.pts[tapWalk.segIdx + 1];
        const finalPt = tapWalk.pts[tapWalk.pts.length - 1];
        const dx = target.x - playerPos.x, dz = target.z - playerPos.z;
        const segRem = Math.hypot(dx, dz);
        const totalRem = Math.hypot(finalPt.x - playerPos.x, finalPt.z - playerPos.z);
        // Smooth cushion near final destination
        const glideSpeed = Math.max(0.65, Math.min(2.45, totalRem * 4.2));
        const step = glideSpeed * dt;
        if (segRem <= step + 0.015) {
          playerPos.x = target.x;
          playerPos.z = target.z;
          tapWalk.segIdx++;
          if (tapWalk.segIdx >= tapWalk.pts.length - 1) {
            tapWalk = null;
          }
        } else {
          movePlayerWithSlide((dx / segRem) * step, (dz / segRem) * step);
        }
        applyFPSCamera();
        updateLiveRoomReadout();
      }
    } else if (mode === 'dollhouse') {
      const dhTurn = (keys.turnRight ? 1 : 0) - (keys.turnLeft ? 1 : 0);
      if (dhTurn !== 0) {
        dhTheta += dhTurn * 1.45 * dt;
      }
      const dhFwd = (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0);
      const dhStr = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (dhFwd !== 0 || dhStr !== 0) {
        const dLen = Math.hypot(dhFwd, dhStr);
        const panSpd = 5.5 * dt;
        const fx = -Math.sin(dhTheta), fz = -Math.cos(dhTheta);
        const rx = Math.cos(dhTheta), rz = -Math.sin(dhTheta);
        dhTarget.x = Math.max(-1, Math.min(13.5, dhTarget.x + (fx * (dhFwd / dLen) + rx * (dhStr / dLen)) * panSpd));
        dhTarget.z = Math.max(-2, Math.min(14.5, dhTarget.z + (fz * (dhFwd / dLen) + rz * (dhStr / dLen)) * panSpd));
      }
      const desired = computeDollhouseCamPos();
      camera.position.lerp(desired, Math.min(1, dt * 10));
      camera.lookAt(dhTarget);
      updateDollhouseLabels();
    } else if (mode === 'tour') {
      updateGuidedTour(dt);
    }

    // Animate & fade out Matterport floor target ring
    if (tapRingGrp.visible) {
      if (tapWalk) {
        const pulse = 1.0 + Math.sin(now * 0.007) * 0.08;
        tapRingGrp.scale.set(pulse, 1, pulse);
        tapOuterMat.opacity = 0.85;
        tapInnerMat.opacity = 0.30;
      } else {
        tapRingFade -= dt * 2.8;
        if (tapRingFade <= 0) {
          tapRingGrp.visible = false;
        } else {
          tapOuterMat.opacity = 0.85 * tapRingFade;
          tapInnerMat.opacity = 0.30 * tapRingFade;
        }
      }
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
