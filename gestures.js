(() => {
  const toggle = byId('gestures');
  const status = byId('gesture-status');
  const skeleton = byId('show-skeleton');
  const preview = byId('hand-preview');
  const canvas = preview.querySelector('canvas');
  const context = canvas.getContext('2d');
  const resultLabel = byId('hand-result');
  let active;
  let modelPromise;

  function savePreference(key, enabled) {
    try {
      localStorage.setItem(key, String(enabled));
    } catch {
      // Camera controls still work for this session if storage is blocked.
    }
  }

  function restorePreferences() {
    try {
      skeleton.checked = localStorage.getItem('clock-hand-skeleton') === 'true';
      if (!active && localStorage.getItem('clock-gestures') === 'true') start();
    } catch {
      // Storage may be unavailable in private browsing.
    }
  }

  skeleton.addEventListener('change', () => {
    savePreference('clock-hand-skeleton', skeleton.checked);
    preview.hidden = true;
  });

  function drawHand(result) {
    const landmarks = result.landmarks[0];
    if (!landmarks) {
      preview.hidden = true;
      return;
    }
    const parent = outfitDialog.open ? outfitDialog : document.body;
    if (preview.parentElement !== parent) parent.append(preview);
    if (preview.hidden) preview.hidden = false;
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    const hand = result.gestures[0]?.[0];
    const pose = { Open_Palm: '张开手掌', Closed_Fist: '握拳' }[hand?.categoryName];
    resultLabel.textContent = pose ? `${translateClock(pose)} · ${Math.round(hand.score * 100)}%` : translateClock('已检测到手');
    const scale = Math.min(width / active.video.videoWidth, height / active.video.videoHeight);
    const points = landmarks.map(point => ({
      x: width / 2 + (.5 - point.x) * active.video.videoWidth * scale,
      y: height / 2 + (point.y - .5) * active.video.videoHeight * scale,
    }));
    context.strokeStyle = '#81dfcf';
    context.lineWidth = 5;
    context.beginPath();
    for (const { start, end } of active.connections) {
      context.moveTo(points[start].x, points[start].y);
      context.lineTo(points[end].x, points[end].y);
    }
    context.stroke();
    context.fillStyle = pose ? '#ffda76' : '#ecffff';
    for (const point of points) {
      context.beginPath();
      context.arc(point.x, point.y, 7, 0, Math.PI * 2);
      context.fill();
    }
  }

  // Update the corresponding SHA-256 when replacing a vendored MediaPipe file.
  const assetHashes = {
    'gesture_recognizer.task': '97952348cf6a6a4915c2ea1496b4b37ebabc50cbbf80571435643c455f2b0482',
    'vision_bundle.js': 'de83c48ff329717a27aeb528d5ef5f47f077c628a5302dc483aca5b513e7464b',
    'wasm/vision_wasm_internal.js': '6f6b86509cf9e163ea1cfec7edc8cf53732699c04781e4c21c557c1ba402310e',
    'wasm/vision_wasm_internal.wasm': 'cb3ec20026a9aecc2a81a93c25630ceb5389297ddb7a5f0bd61dd09cde606b9b',
    'wasm/vision_wasm_nosimd_internal.js': '9f8fc960e363f0fb2f42f7937b97ae9cf9a5630490f71031fa90caa9bb121938',
    'wasm/vision_wasm_nosimd_internal.wasm': '924274fcd5ac8985f6570a8573e7971b7bd2d580ba1b8f3beb0ba8f95db6347c',
  };

  async function verifiedBytes(response, expected) {
    if (!response?.ok) return null;
    const bytes = await response.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    return hash === expected ? bytes : null;
  }

  async function loadAsset(cache, path) {
    const expected = assetHashes[path];
    if (!expected) throw new Error(`Unknown MediaPipe asset: ${path}`);
    const url = `vendor/mediapipe/${path}`;
    if (cache) {
      try {
        const cached = await verifiedBytes(await cache.match(url), expected);
        if (cached) return cached;
      } catch {
        // A failed cache read should not prevent camera use.
      }
    }
    const response = await fetch(`${url}?v=${expected}`, { mode: 'same-origin', cache: 'no-store' });
    const bytes = await verifiedBytes(response, expected);
    if (!bytes) throw new Error(`Invalid MediaPipe asset: ${path}`);
    if (cache) {
      try {
        await cache.put(url, new Response(bytes));
      } catch {
        // Continue with the verified download if storage is full.
      }
    }
    return bytes;
  }

  async function loadModel() {
    let cache;
    try {
      cache = await caches.open('clock-mediapipe');
    } catch {
      // Some private browsing sessions disable Cache Storage.
    }
    const urls = [];
    function objectUrl(bytes, type) {
      const url = URL.createObjectURL(new Blob([bytes], { type }));
      urls.push(url);
      return url;
    }

    try {
      const bundle = await loadAsset(cache, 'vision_bundle.js');
      const { FilesetResolver, GestureRecognizer } = await import(objectUrl(bundle, 'text/javascript'));
      const files = await FilesetResolver.forVisionTasks('wasm');
      const [loader, wasm, model] = await Promise.all([
        loadAsset(cache, files.wasmLoaderPath),
        loadAsset(cache, files.wasmBinaryPath),
        loadAsset(cache, 'gesture_recognizer.task'),
      ]);
      return await GestureRecognizer.createFromOptions({
        wasmLoaderPath: objectUrl(loader, 'text/javascript'),
        wasmBinaryPath: objectUrl(wasm, 'application/wasm'),
      }, {
        baseOptions: { modelAssetBuffer: new Uint8Array(model), delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 1,
      });
    } finally {
      for (const url of urls) URL.revokeObjectURL(url);
    }
  }

  function stop(message = '') {
    if (active) {
      clearTimeout(active.timer);
      active.video.srcObject?.getTracks().forEach(track => track.stop());
      active.video.srcObject = null;
      active = null;
    }
    toggle.setAttribute('aria-pressed', 'false');
    byId('skeleton-option').hidden = true;
    preview.hidden = true;
    status.classList.toggle('error', Boolean(message));
    status.textContent = message ? translateClock(message) : '';
  }

  function watch(session, model) {
    let lastFrame = -1;
    let lastPose;
    let lastSeen = 0;
    let tiltReady = false;

    function trackTilt(hand) {
      // Use the mirrored wrist-to-middle-fingertip axis in camera pixels.
      const wrist = hand[0];
      const tip = hand[12];
      const dx = (wrist.x - tip.x) * session.video.videoWidth;
      const up = (wrist.y - tip.y) * session.video.videoHeight;
      const degrees = Math.atan2(dx, up) * 180 / Math.PI;
      if (Math.abs(degrees) <= 15) {
        tiltReady = true;
      } else if (tiltReady && Math.abs(degrees) >= 25 && up > 0) {
        tiltReady = false;
        byId(degrees < 0 ? 'outfit-next' : 'outfit-prev').click();
      }
    }

    function detectPose(result, now) {
      const pose = result.gestures[0]?.[0]?.categoryName;
      const hand = result.landmarks[0];
      const held = pose === lastPose && now - lastSeen <= 350;
      if (pose === 'Open_Palm' || pose === 'Closed_Fist') {
        lastPose = pose;
        lastSeen = now;
      }
      if (outfitDialog.open && hand && pose !== 'Closed_Fist') {
        // A tilted palm can lose its classification while the fingers remain extended.
        const distance = point => Math.hypot(
          (point.x - hand[0].x) * session.video.videoWidth,
          (point.y - hand[0].y) * session.video.videoHeight,
        );
        if ([8, 12, 16].every(i => distance(hand[i]) > 1.2 * distance(hand[i - 2]))) {
          trackTilt(hand);
        }
        return;
      }
      if (pose !== 'Open_Palm' && pose !== 'Closed_Fist') return;
      tiltReady = false;
      if (held) return;
      if (pose === 'Closed_Fist') {
        if (outfitDialog.open) outfitDialog.close();
      } else if (!document.querySelector('dialog[open]') && yearScene.hidden) {
        byId('outfit-button').click();
        trackTilt(hand);
      }
    }

    function sample() {
      if (active !== session) return;
      const video = session.video;
      const now = performance.now();
      if (video.readyState >= 2 && video.currentTime !== lastFrame && !document.hidden) {
        lastFrame = video.currentTime;
        let result;
        try {
          result = model.recognizeForVideo(video, now);
        } catch {
          modelPromise = null;
          model.close();
          stop('手势识别不可用，请重新开启');
          return;
        }
        detectPose(result, now);
        if (skeleton.checked) drawHand(result);
      }
      session.timer = setTimeout(sample, Math.max(0, 100 - (performance.now() - now)));
    }
    sample();
  }

  async function start() {
    if (!window.isSecureContext) return stop('请使用 HTTPS 开启手势');
    if (!navigator.mediaDevices?.getUserMedia) return stop('浏览器不支持相机');
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    const session = { video };
    active = session;
    toggle.setAttribute('aria-pressed', 'true');
    status.classList.remove('error');
    status.textContent = translateClock('正在开启前置相机…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 10 } },
        audio: false,
      });
      if (active !== session) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      video.srcObject = stream;
      stream.getVideoTracks()[0].onended = () => {
        if (active === session) stop('相机不可用，请检查后重试');
      };
      await video.play();
    } catch (error) {
      if (active === session) stop(error.name === 'NotAllowedError' ? '请允许相机权限后重试' : '相机不可用，请检查后重试');
      return;
    }
    if (active !== session) return;
    status.textContent = translateClock('正在加载手势模型…');
    try {
      modelPromise ??= loadModel();
      const model = await modelPromise;
      if (active !== session) return;
      session.connections = model.constructor.HAND_CONNECTIONS;
      savePreference('clock-gestures', true);
      byId('skeleton-option').hidden = false;
      status.textContent = translateClock('张掌打开 · 倾斜翻页 · 握拳关闭');
      watch(session, model);
    } catch {
      modelPromise = null;
      if (active === session) stop('手势识别不可用，请重新开启');
    }
  }

  toggle.addEventListener('click', () => {
    if (active) {
      savePreference('clock-gestures', false);
      stop();
    } else {
      start();
    }
  });
  window.addEventListener('pagehide', () => stop());
  window.addEventListener('pageshow', restorePreferences);
})();
