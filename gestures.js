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

  skeleton.addEventListener('change', () => {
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

  async function loadModel() {
    const { FilesetResolver, GestureRecognizer } = await import('./vendor/mediapipe/vision_bundle.js');
    const files = await FilesetResolver.forVisionTasks('vendor/mediapipe/wasm');
    return GestureRecognizer.createFromOptions(files, {
      baseOptions: { modelAssetPath: 'vendor/mediapipe/gesture_recognizer.task', delegate: 'CPU' },
      runningMode: 'VIDEO',
      numHands: 1,
    });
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
    skeleton.checked = false;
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
      byId('skeleton-option').hidden = false;
      status.textContent = translateClock('张掌打开 · 倾斜翻页 · 握拳关闭');
      watch(session, model);
    } catch {
      modelPromise = null;
      if (active === session) stop('手势识别不可用，请重新开启');
    }
  }

  toggle.addEventListener('click', () => active ? stop() : start());
  window.addEventListener('pagehide', () => stop());
})();
