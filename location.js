(() => {
  const el = id => document.getElementById(id);
  const dialog = el('places');
  const status = el('place-status');
  const key = 'clock-place-v1';
  const valid = ({latitude, longitude}) =>
    Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) && Math.abs(longitude) <= 180;

  function check(point) {
    if (!valid(point) || !point.location || !point.timeZone) throw new Error();
    new Intl.DateTimeFormat('zh', {timeZone: point.timeZone});
    return point;
  }

  let saved;
  try {
    saved = check(JSON.parse(localStorage.getItem(key)));
  } catch { /* First visit or invalid saved data. */ }
  if (saved) Object.assign(clockConfig, saved);
  const manual = saved?.mode === 'manual';
  const label = el('location');
  const describe = mode => {
    el('current-place').textContent = mode + ' · ' + clockConfig.location + ' · ' + clockConfig.timeZone;
  };
  describe(manual ? translateClock('手动设置') : translateClock('IP 自动定位'));
  label.onclick = () => {
    if (pending) {
      cancel();
      label.textContent = clockConfig.location;
      describe(saved ? translateClock('上次定位') : translateClock('默认位置'));
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  el('dismiss').onclick = () => dialog.close();

  let pending;
  function cancel() {
    pending?.abort();
    pending = null;
    status.textContent = '';
  }
  dialog.onclose = cancel;

  async function request(url, message, success, failure) {
    cancel();
    const controller = new AbortController();
    pending = controller;
    const timer = setTimeout(() => controller.abort(), 8000);
    status.textContent = message;
    try {
      const response = await fetch(url, {signal: controller.signal, cache: 'no-store'});
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (pending === controller) {
        status.textContent = '';
        success(data);
      }
    } catch {
      if (pending === controller) failure();
    } finally {
      clearTimeout(timer);
      if (pending === controller) pending = null;
    }
  }

  function apply(point) {
    check(point);
    try {
      localStorage.setItem(key, JSON.stringify(point));
    } catch {
      status.textContent = translateClock('无法保存位置，请允许此网站使用本地存储。');
      return;
    }
    // Reload so all date formatters, forecast caches and timers use the same location.
    window.location.reload();
  }

  function locate(background) {
    if (background) label.textContent = translateClock('定位中…');
    const message = translateClock('正在查询 IP 位置…');
    const failed = () => {
      status.textContent = translateClock('IP 定位失败，请重试或手动设置。');
      if (background) {
        label.textContent = clockConfig.location + (saved ? translateClock('（上次）') : translateClock('（默认）'));
        describe(saved ? translateClock('上次定位') : translateClock('默认位置'));
      }
    };
    const backup = () => request('https://ipinfo.io/json', message, data => {
      const [latitude, longitude] = data.loc.split(',').map(Number);
      apply({mode: 'auto', at: Date.now(), location: data.city || data.region,
        latitude, longitude, timeZone: data.timezone});
    }, failed);
    request('https://ipwho.is/?lang=zh-CN', message, data => {
      if (!data.success) throw new Error();
      apply({mode: 'auto', at: Date.now(), location: data.city || data.region,
        latitude: data.latitude, longitude: data.longitude, timeZone: data.timezone.id});
    }, backup);
  }
  el('auto-place').onclick = () => locate(false);
  // A short cache also prevents a lookup loop after reloading to apply the result.
  if (!manual && !(Date.now() - saved?.at < 600000)) {
    setTimeout(() => {
      if (!dialog.open) locate(true);
    }, 0);
  }

  function select(location, latitude, longitude) {
    const params = new URLSearchParams({latitude, longitude, timezone: 'auto', forecast_days: 1});
    request('https://api.open-meteo.com/v1/forecast?' + params, translateClock('正在确认时区…'),
      data => apply({mode: 'manual', location, latitude, longitude, timeZone: data.timezone}),
      () => { status.textContent = translateClock('无法获取时区，请检查网络及坐标后重试。'); });
  }

  el('gps-form').onsubmit = event => {
    event.preventDefault();
    cancel();
    const pair = el('gps').value.trim().split(/\s*[,，]\s*|\s+/);
    const [lat, lon] = pair.map(Number);
    if (pair.length !== 2 || !pair.every(v => /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v)) ||
        !valid({latitude: lat, longitude: lon})) {
      status.textContent = translateClock('请先输入纬度（−90 至 90），再输入经度（−180 至 180）。');
      return;
    }
    select(el('nickname').value.trim() || lat + ', ' + lon, lat, lon);
  };

  const matches = el('matches');
  el('address').oninput = () => {
    cancel();
    matches.replaceChildren();
  };
  el('address-form').onsubmit = event => {
    event.preventDefault();
    const q = el('address').value.trim();
    if (!q) return;
    matches.replaceChildren();
    request('https://photon.komoot.io/api/?' + new URLSearchParams({q, limit: 5}),
      translateClock('正在搜索…'), data => {
        for (const {properties: p, geometry} of data.features) {
          const [longitude, latitude] = geometry.coordinates;
          if (!valid({latitude, longitude})) continue;
          const street = [p.street, p.housenumber].filter(Boolean).join(' ');
          const names = [...new Set([p.name, street, p.district, p.city, p.state, p.country].filter(Boolean))];
          if (!names.length) continue;
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = names.join(' · ');
          button.onclick = () => select(names[0], latitude, longitude);
          matches.append(button);
        }
        if (!matches.children.length) status.textContent = translateClock('未找到地址，请换个关键词或输入坐标。');
      }, () => { status.textContent = translateClock('地址搜索失败，请重试或输入坐标。'); });
  };
})();
