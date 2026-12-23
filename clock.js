const byId = id => document.getElementById(id);
const { location: place, latitude, longitude, timeZone } = clockConfig;
const chinese = new Intl.DateTimeFormat('zh-Hans-u-ca-chinese', { timeZone, month: 'long', day: 'numeric' });
const dateParts = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
const englishLunar = new Intl.DateTimeFormat('en-u-ca-chinese', {timeZone, month: 'numeric', day: 'numeric'});
const englishDate = new Intl.DateTimeFormat('en', {timeZone, dateStyle: 'full'});
const weekday = new Intl.DateTimeFormat(clockLocale, { timeZone, weekday: 'long' });
const hours = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const lunarDays = '初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十'.split(' ');
const moonPhases = [
  [1, '🌑', translateClock('新月')],
  [6, '🌒', translateClock('娥眉月')],
  [8, '🌓', translateClock('上弦月')],
  [13, '🌔', translateClock('盈凸月')],
  [16, '🌕', translateClock('满月')],
  [21, '🌖', translateClock('亏凸月')],
  [23, '🌗', translateClock('下弦月')],
  [30, '🌘', translateClock('残月')],
];
const parts = (format, date) => Object.fromEntries(format.formatToParts(date).map(({ type, value }) => [type, value]));
const previewParams = new URLSearchParams(window.location.search);
// Resolve the requested wall time in the selected location, including its seasonal offset.
function previewClockOffset() {
  const date = previewParams.get('testDate');
  const time = previewParams.get('testTime');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const now = new Date();
  const { hour, minute, second } = parts(hours, now);
  const start = time || `${hour}:${minute}:${second}`;
  if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(start)) return null;
  const target = Date.parse(`${date}T${start}Z`);
  if (!Number.isFinite(target) || !new Date(target).toISOString().startsWith(date)) return null;
  let instant = target;
  for (let attempt = 0; attempt < 3; attempt++) {
    const local = parts(dateParts, instant);
    const clock = parts(hours, instant);
    const observed = Date.UTC(local.year, local.month - 1, local.day, clock.hour, clock.minute, clock.second);
    if (observed === target) return instant - now.getTime();
    instant += target - observed;
  }
  return null;
}

const previewOffset = previewClockOffset();
const datePreview = previewOffset !== null;
function clockNow() {
  return new Date(Date.now() + (previewOffset ?? 0));
}

const festivalPreview = previewParams.get('testFestival');
const solarPreview = previewParams.get('testSolar');

function dailySprites(festivals, term) {
  const paths = festivals.map(key => {
    if (key === 'qingming') return 'solar/qingming';
    if (key === 'solstice') return 'solar/dongzhi';
    return `festivals/${key}`;
  });
  if (solarTermSprites[term]) paths.unshift(`solar/${solarTermSprites[term]}`);
  return [...new Set(paths)];
}

function showFestivalSprite(key) {
  const sprite = byId('festival-sprite');
  sprite.hidden = !key;
  if (key) sprite.src = `images/${key}.gif`;
  else sprite.removeAttribute('src');
}

let festivalTimer;
function updateFestivalSprite(todaySprites, term) {
  clearInterval(festivalTimer);
  let sprites = dailySprites(todaySprites, term);
  if (solarPreview === 'all') {
    sprites = Object.values(solarTermSprites).map(key => `solar/${key}`);
  } else if (Object.values(solarTermSprites).includes(solarPreview)) {
    sprites = [`solar/${solarPreview}`];
  } else if (festivalPreview === 'all') {
    sprites = dailySprites(festivalSprites);
  } else if (festivalSprites.includes(festivalPreview)) {
    sprites = dailySprites([festivalPreview]);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(festivalPreview)) {
    const date = new Date(festivalPreview);
    if (Number.isFinite(date.getTime()) && date.toISOString().startsWith(festivalPreview)) {
      const [year, month, day] = festivalPreview.split('-').map(Number);
      const lunar = window.Solar?.fromYmd(year, month, day).getLunar();
      sprites = dailySprites(festivalSpritesFor(year, month, day, lunar), lunar?.getJieQi());
    }
  }
  showFestivalSprite(sprites[0]);
  if (sprites.length < 2) return;
  let index = 0;
  festivalTimer = setInterval(() => {
    index = (index + 1) % sprites.length;
    showFestivalSprite(sprites[index]);
  }, 6000);
}
const previewNight = previewParams.get('testNight') === '1';
const moonPreviewDay = Number(previewParams.get('testMoon'));
const showMoonPreview = Number.isInteger(moonPreviewDay) && moonPreviewDay >= 1 && moonPreviewDay <= 30;
let shownDay;
let previousClockTick;

function updateClockMode(localMinute) {
  const today = forecastDays?.[localMinute.slice(0, 10)];
  const localHour = Number(localMinute.slice(11, 13));
  let mode = datePreview ? (localHour >= 6 && localHour < 18 ? 'day' : 'night') : currentWeatherMode;
  if (today?.sunrise && today?.sunset) {
    mode = localMinute >= today.sunrise.slice(0, 16) && localMinute < today.sunset.slice(0, 16)
      ? 'day' : 'night';
  }
  const root = document.documentElement;
  if (previewNight) mode = 'night';
  if (mode && root.dataset.clockMode !== mode) root.dataset.clockMode = mode;
}

function renderClock(now = clockNow()) {
  const { hour, minute, second } = parts(hours, now);
  byId('time').textContent = hour + ':' + minute;
  byId('seconds').textContent = second;
  const { year, month, day } = parts(dateParts, now);
  const celebrating = renderNewYear(now, year, month, day, hour, minute, second);
  const elapsed = now - previousClockTick;
  if (!celebrating && minute === '00' && elapsed > 0 && elapsed <= 5000 && parts(hours, previousClockTick).minute === '59') {
    animateFullHour();
  }
  previousClockTick = now;

  updateClockMode(`${year}-${month}-${day}T${hour}:${minute}`);
  const key = year + month + day;
  if (key === shownDay) return;
  shownDay = key;

  const dayName = weekday.format(now);
  byId('date').textContent = clockLocale === 'en'
    ? englishDate.format(now)
    : `${year} 年 ${Number(month)} 月 ${Number(day)} 日　${dayName}`;
  const lunar = parts(chinese, now);
  const moon = byId('moon-phase');
  const localLunar = window.Solar?.fromYmd(Number(year), Number(month), Number(day)).getLunar();
  const todaySprites = festivalSpritesFor(Number(year), Number(month), Number(day), localLunar);
  const solarTerm = localLunar?.getJieQi();
  updateFestivalSprite(todaySprites, solarTerm);
  const calendarDay = localLunar?.getDay() ?? Number(lunar.day);
  const lunarDay = showMoonPreview ? moonPreviewDay : calendarDay;
  const phase = moonPhases.find(([lastDay]) => lunarDay <= lastDay);
  moon.toggleAttribute('data-preview', showMoonPreview);
  moon.hidden = !phase;
  if (phase) {
    moon.textContent = phase[1];
    moon.setAttribute('aria-label', phase[2]);
  }
  const lunarMonth = localLunar ? localLunar.getMonthInChinese() + '月' : lunar.month.replace(/^一月$/, '正月');
  const displayMonth = clockLocale === 'zh-Hant' ? lunarMonth.replace('闰', '閏').replace('腊', '臘') : lunarMonth;
  const englishMonth = localLunar && localLunar.getMonth();
  const lunarDate = clockLocale === 'en'
    ? 'Lunar calendar · ' + (englishMonth ? `${englishMonth < 0 ? 'Leap ' : ''}${Math.abs(englishMonth)}/${calendarDay}` : englishLunar.format(now))
    : `${clockLocale === 'zh-Hant' ? '農曆' : '农历'} ${displayMonth}${lunarDays[calendarDay - 1] || lunar.day}`;
  const lunarLine = byId('lunar');
  lunarLine.textContent = lunarDate;
  if (solarTerm) {
    const termLabel = document.createElement('span');
    termLabel.className = 'solar-term';
    if (solarTerm === '冬至') termLabel.classList.add('festive');
    termLabel.textContent = translateClock(solarTerm);
    lunarLine.append(' · ', termLabel);
  }
  const calendar = mainlandHolidays[year];
  const monthDay = month + day;
  const holidayName = calendar?.breaks.find(([start, end]) => monthDay >= start && monthDay <= end)?.[2];
  const isWorkday = calendar?.workdays.includes(monthDay);
  const names = new Set(todaySprites.map(key => festivalNames[key]).filter(Boolean));
  if (holidayName) names.add(holidayName);
  names.delete(solarTerm);
  if (solarTerm === '清明') {
    names.delete('清明节');
    if (clockLocale !== 'en') lunarLine.append(clockLocale === 'zh-Hant' ? '節' : '节');
    if (holidayName === '清明节') lunarLine.append(clockLocale === 'en' ? ' holiday' : '假期');
  }
  for (const name of names) {
    const label = document.createElement('span');
    label.className = 'festival-name';
    if (!solemnFestivals.has(name)) label.classList.add('festive');
    label.textContent = translateClock(name);
    if (name === holidayName) {
      label.textContent += clockLocale === 'en' ? ' holiday' : '假期';
    }
    lunarLine.append(' · ', label);
  }

  const holiday = byId('holiday');
  holiday.textContent = isWorkday ? translateClock('调休上班') : '';
  holiday.hidden = !isWorkday;
}

function animateFullHour() {
  if (document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const digitOpacity = Number(getComputedStyle(byId('time')).opacity);
  const digits = [byId('time'), byId('seconds')];
  const bounds = digits.map(element => element.getBoundingClientRect());
  const left = Math.min(...bounds.map(rect => rect.left));
  const right = Math.max(...bounds.map(rect => rect.right));
  const top = Math.min(...bounds.map(rect => rect.top));
  const bottom = Math.max(...bounds.map(rect => rect.bottom));
  const centerX = (left + right) / 2;
  const centerY = (top + bottom) / 2;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const scale = Math.min(1.45, viewportWidth * .94 / (right - left), viewportHeight * .85 / (bottom - top));
  const options = { duration: 5000, easing: 'linear' };
  const fade = document.querySelectorAll('main > :not(.clock), .clock > :not(.time-row), #sun-path, #sky-weather');
  for (const element of fade) {
    element.animate([
      { opacity: 1, easing: 'ease-in-out' },
      { opacity: 0, offset: .3 },
      { opacity: 0, offset: .7, easing: 'ease-in-out' },
      { opacity: 1 },
    ], options);
  }
  digits.forEach((element, index) => {
    const { left, top, width, height } = bounds[index];
    const digitX = left + width / 2;
    const digitY = top + height / 2;
    const deltaX = viewportWidth / 2 - digitX + (digitX - centerX) * scale;
    const deltaY = viewportHeight / 2 - digitY + (digitY - centerY) * scale;
    const transform = `translate(${deltaX}px, ${deltaY}px) scale(${scale})`;
    element.animate([
      { transform: 'none', opacity: digitOpacity, easing: 'ease-in-out' },
      { transform, opacity: 1, offset: .3 },
      { transform, opacity: 1, offset: .7, easing: 'ease-in-out' },
      { transform: 'none', opacity: digitOpacity },
    ], options);
  });
}

const weatherGroups = [
  [[3], 'overcast', translateClock('阴天')], [[45, 48], 'fog', translateClock('有雾')],
  [[51, 53, 55], 'drizzle', translateClock('毛毛雨')], [[56, 57, 66, 67], 'sleet', translateClock('冻雨')],
  [[61, 63, 65], 'rain', translateClock('下雨')], [[80, 81, 82], 'rain', translateClock('阵雨')],
  [[71, 73, 75, 77, 85, 86], 'snow', translateClock('下雪')], [[95, 96, 99], 'thunderstorms-rain', translateClock('雷暴')],
];

function describeWeather(code, isDay) {
  const period = isDay ? 'day' : 'night';
  if (code === 0) return [null, `clear-${period}`, translateClock('晴朗')];
  if (code === 1 || code === 2) return [null, `partly-cloudy-${period}`, translateClock('局部多云')];
  return weatherGroups.find(([codes]) => codes.includes(code)) || [null, 'not-available', translateClock('天气未明')];
}

function renderWeatherIcon(container, icon) {
  const path = `weather-icons/${icon}.svg?v=2`;
  if (container.querySelector('img')?.getAttribute('src') === path) return;
  const picture = document.createElement('picture');
  const animated = document.createElement('source');
  animated.media = '(prefers-reduced-motion: no-preference)';
  animated.srcset = `weather-icons/animated/${icon}.svg?v=2`;
  const image = document.createElement('img');
  image.src = path;
  image.alt = '';
  picture.append(animated, image);
  container.replaceChildren(picture);
}

let currentWeatherMode;
function renderWeather(current, stale = false) {
  if (!stale && (current.is_day === 0 || current.is_day === 1)) {
    currentWeatherMode = current.is_day === 1 ? 'day' : 'night';
  }
  const [, icon, label] = describeWeather(current.weather_code, current.is_day);
  byId('sky-weather').dataset.effect = skyEffect(current.weather_code, previewNight ? 0 : current.is_day);
  renderWeatherIcon(byId('icon'), icon);
  byId('condition').textContent = label;
  byId('temperature').textContent = `${Math.round(current.temperature_2m)}°C`;
  byId('humidity').textContent = `${Math.round(current.relative_humidity_2m)}%`;
  const observedAt = new Date(current.time * 1000);
  const timestamp = new Intl.DateTimeFormat(clockLocale, {
    timeZone, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(observedAt);
  byId('weather-status').textContent = (stale ? translateClock('上次数据 ') : translateClock('数据时间 ')) + timestamp;
}

function skyEffect(code, isDay) {
  if (code === 0) return isDay ? 'sun' : 'stars';
  if ([1, 2, 3].includes(code)) return 'cloud';
  if ([45, 48].includes(code)) return 'fog';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  return '';
}

const cacheKey = `clock-weather:${latitude},${longitude}`;
let latestWeather;
try {
  latestWeather = JSON.parse(localStorage.getItem(cacheKey));
  if (!datePreview && latestWeather) renderWeather(latestWeather, true);
} catch {
  // Safari 可能限制本地存储，钟面仍可运行。
}
let fetching = false;

async function refreshWeather() {
  if (datePreview) {
    byId('condition').textContent = translateClock('暂无预报');
    byId('next-rain').textContent = '—';
    byId('weather-status').textContent = translateClock('日期预览');
    return;
  }
  if (fetching) return;
  fetching = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const query = new URLSearchParams({
      latitude, longitude, timeformat: 'unixtime',
      current: 'temperature_2m,relative_humidity_2m,weather_code,is_day',
    });
    const response = await fetch('https://api.open-meteo.com/v1/forecast?' + query, { signal: controller.signal });
    if (!response.ok) throw new Error(`Weather HTTP ${response.status}`);
    const { current } = await response.json();
    if (!current || ![current.time, current.temperature_2m, current.relative_humidity_2m, current.weather_code].every(Number.isFinite)) {
      throw new Error('Incomplete weather data');
    }
    latestWeather = current;
    renderWeather(current);
    renderRain();
    try { localStorage.setItem(cacheKey, JSON.stringify(current)); } catch {}
  } catch {
    if (latestWeather) renderWeather(latestWeather, true);
    else {
      byId('condition').textContent = translateClock('暂时无法获取');
      byId('weather-status').textContent = translateClock('稍后自动重试');
    }
  } finally {
    clearTimeout(timeout);
    fetching = false;
  }
}

const forecastCacheKey = `clock-forecast:${latitude},${longitude},${timeZone}`;
let forecastDays;
let currentUvIndex;
try {
  forecastDays = JSON.parse(localStorage.getItem(forecastCacheKey));
} catch {}
let forecastUnavailable = false;
let forecastStale = Boolean(forecastDays);
let rainForecast;

function parseRainForecast(hourly, intervals) {
  const toMillis = time => Date.parse(time + 'Z');
  const probabilities = new Map(hourly.time.map((time, index) => [
    toMillis(time), hourly.precipitation_probability[index],
  ]));
  const hour = 60 * 60 * 1000;
  const quarter = hour / 4;
  return intervals.time.map((time, index) => {
    const end = toMillis(time);
    const amount = (intervals.rain[index] || 0) + (intervals.showers[index] || 0);
    return {
      start: new Date(end - quarter).toISOString().slice(0, 16),
      probability: probabilities.get(Math.ceil(end / hour) * hour),
      amount,
    };
  });
}

function renderRain(now = clockNow()) {
  if (datePreview) return;
  const cell = byId('next-rain');
  const probability = byId('next-rain-probability');
  probability.hidden = true;
  const effect = skyEffect(latestWeather?.weather_code, latestWeather?.is_day);
  const observationAge = now.getTime() / 1000 - latestWeather?.time;
  const observedRain = observationAge >= -900 && observationAge < 1800
    ? effect === 'rain' || effect === 'storm'
    : null;
  byId('rain-label').textContent = translateClock(observedRain ? '预计天晴' : '预计下雨');
  if (!rainForecast || forecastUnavailable) {
    cell.textContent = forecastUnavailable ? translateClock('暂时无法获取') : translateClock('正在读取');
    return;
  }
  const { year, month, day } = parts(dateParts, now);
  const { hour, minute } = parts(hours, now);
  const today = `${year}-${month}-${day}`;
  const localTime = `${today}T${hour}:${minute}`;
  const activeStart = localTime.slice(0, -2) + String(Math.floor(Number(minute) / 15) * 15).padStart(2, '0');
  const active = rainForecast.find(slot => slot.start === activeStart);
  const raining = observedRain ?? active?.amount >= 0.1;
  byId('rain-label').textContent = translateClock(raining ? '预计天晴' : '预计下雨');
  const next = rainForecast.find(slot => slot.start > localTime &&
    (raining ? slot.amount < 0.1 : slot.amount >= 0.1));
  if (!next) {
    cell.textContent = translateClock(raining ? '未来七天未见停雨' : '未来七天暂无雨');
    return;
  }
  const date = rainDayLabel(today, next.start.slice(0, 10));
  cell.textContent = `${date ? date + ' ' : ''}${next.start.slice(11)}`;
  if (!raining && Number.isFinite(next.probability)) {
    probability.textContent = `☂︎ ${next.probability}%`;
    probability.hidden = false;
  }
}

const shortWeekday = new Intl.DateTimeFormat(clockLocale, { weekday: 'short', timeZone: 'UTC' });

function rainDayLabel(today, rainDate) {
  if (rainDate === today) return '';
  const start = new Date(today + 'T00:00:00Z');
  const target = new Date(rainDate + 'T00:00:00Z');
  const dayOffset = (target - start) / 86400000;
  return dayOffset > 0 && dayOffset <= 7
    ? shortWeekday.format(target)
    : rainDate.slice(5).replace('-', '/');
}

function localCalendarDate(offset) {
  const { year, month, day } = parts(dateParts, clockNow());
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + offset));
}

function renderWeekForecast() {
  const days = [];
  for (let offset = 0; offset <= 6; offset++) {
    const date = localCalendarDate(offset);
    const forecast = forecastDays?.[date.toISOString().slice(0, 10)];
    const [, icon, description] = forecast
      ? describeWeather(forecast.code, true)
      : [null, 'not-available', translateClock('暂无预报')];
    const day = document.createElement('li');
    const weather = document.createElement('div');
    weather.className = 'week-weather';
    weather.append(offset === 0 ? translateClock('今天') : shortWeekday.format(date));
    weather.append(createForecastIcon(icon, description));
    if (forecast?.rainProbability > 0) {
      const rain = document.createElement('span');
      rain.className = 'week-rain';
      rain.textContent = `${forecast.rainProbability}%`;
      rain.title = translateClock('当天最大小时降水概率');
      weather.append(rain);
    }
    const temperature = document.createElement('span');
    temperature.className = 'week-temperature';
    temperature.textContent = Number.isFinite(forecast?.low) && Number.isFinite(forecast?.high)
      ? `${Math.round(forecast.low)}～${Math.round(forecast.high)}°C`
      : '—';
    day.append(weather, temperature);
    days.push(day);
  }
  byId('week-forecast').replaceChildren(...days);
}

function drawSunPath(now = clockNow()) {
  const canvas = byId('sun-path');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.scale(canvas.width / width, canvas.height / height);

  const { year, month, day } = parts(dateParts, now);
  const { hour, minute } = parts(hours, now);
  const today = forecastDays?.[`${year}-${month}-${day}`];
  const toMinutes = value => {
    const [h, m] = value?.slice(11, 16).split(':').map(Number) || [];
    return h * 60 + m;
  };
  const sunrise = datePreview && !today?.sunrise ? 360 : toMinutes(today?.sunrise);
  const sunset = datePreview && !today?.sunset ? 1080 : toMinutes(today?.sunset);
  if (!(sunrise >= 0 && sunset > sunrise && sunset <= 1440)) return;
  const time = previewNight ? Math.min(sunset + 30, 1440) : Number(hour) * 60 + Number(minute);
  const daylight = !previewNight && time >= sunrise && time < sunset;

  const horizon = height * .51;
  const bottom = height - 23;
  const x = time => time / 1440 * width;
  const y = time => {
    if (time < sunrise) return horizon + (bottom - horizon) * Math.sin((sunrise - time) / sunrise * Math.PI / 2);
    if (time > sunset) return horizon + (bottom - horizon) * Math.sin((time - sunset) / (1440 - sunset) * Math.PI / 2);
    return horizon - height * .33 * Math.sin((time - sunrise) / (sunset - sunrise) * Math.PI);
  };

  const paper = document.documentElement.dataset.theme === 'paper';
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, paper ? '#f1f5f8' : daylight ? '#283f4c' : '#101a26');
  sky.addColorStop(1, paper ? '#fffefb' : daylight ? '#405563' : '#1a2732');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon);
  ctx.fillStyle = paper ? '#faf9f6' : daylight ? '#141d25' : '#0b1119';
  ctx.fillRect(0, horizon, width, height - horizon);
  ctx.strokeStyle = paper ? '#ccd3d7' : daylight ? '#adc5d55c' : '#adc5d53d';
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.lineTo(width, horizon);
  ctx.stroke();

  ctx.font = '13px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = paper ? '#46535b' : daylight ? '#bdcbd5' : '#788895';
  ctx.setLineDash([3, 4]);
  const peak = (sunrise + sunset) / 2;
  for (const minutes of [sunrise, peak, sunset]) {
    const markerX = x(minutes);
    const roundedMinutes = Math.round(minutes);
    const label = `${Math.floor(roundedMinutes / 60)}:${String(roundedMinutes % 60).padStart(2, '0')}`;
    const labelInset = ctx.measureText(label).width / 2 + 4;
    ctx.fillText(label, Math.max(labelInset, Math.min(markerX, width - labelInset)), height - 7);
    ctx.beginPath();
    ctx.moveTo(markerX, y(minutes));
    ctx.lineTo(markerX, bottom);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const dayArc = paper ? '#788895' : daylight ? '#d9e7efad' : '#a9bec766';
  const nightArc = paper ? '#8595a2' : '#90a9bb55';
  for (const [start, end, color] of [[0, sunrise, nightArc], [sunrise, sunset, dayArc], [sunset, 1440, nightArc]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x(start), y(start));
    for (let step = 1; step <= 48; step++) {
      const time = start + (end - start) * step / 48;
      ctx.lineTo(x(time), y(time));
    }
    ctx.stroke();
  }

  ctx.fillStyle = paper ? (daylight ? '#de8616' : '#506683') : daylight ? '#fff3bd' : '#aabed6';
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = daylight ? 17 : 7;
  ctx.beginPath();
  const markerX = x(time);
  const markerY = y(time);
  if (daylight) {
    ctx.arc(markerX, markerY, 7, 0, 2 * Math.PI);
  } else {
    ctx.moveTo(markerX + 2, markerY - 7);
    ctx.bezierCurveTo(markerX - 11, markerY - 7, markerX - 8, markerY + 13, markerX + 8, markerY + 3);
    ctx.bezierCurveTo(markerX + 1, markerY + 6, markerX - 4, markerY - 1, markerX + 2, markerY - 7);
    ctx.closePath();
  }
  ctx.fill();
}

const sunAnimation = byId('sun-animation');
const playedSunEvents = new Set();
const sunEvents = ['sunrise', 'sunset'];

function playSunAnimation(event) {
  sunAnimation.dataset.event = event;
  sunAnimation.hidden = false;
}

function checkSunAnimation(now = clockNow()) {
  if (document.hidden || !forecastDays) return;
  const { year, month, day } = parts(dateParts, now);
  const { hour, minute } = parts(hours, now);
  const date = `${year}-${month}-${day}`;
  const localMinute = `${date}T${hour}:${minute}`;
  const forecast = forecastDays[date];
  for (const event of sunEvents) {
    const eventKey = `${date}:${event}`;
    if (forecast?.[event]?.slice(0, 16) !== localMinute || playedSunEvents.has(eventKey)) continue;
    playedSunEvents.add(eventKey);
    playSunAnimation(event);
    break;
  }
}

sunAnimation.addEventListener('animationend', event => {
  if (event.target === sunAnimation) sunAnimation.hidden = true;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') sunAnimation.hidden = true;
});

function formatUvIndex(value) {
  if (!Number.isFinite(value)) return '—';
  const index = Math.round(value);
  const level = index < 3 ? translateClock('低') : index < 6 ? translateClock('中等') : index < 8 ? translateClock('高') : index < 11 ? translateClock('很高') : translateClock('极高');
  return `${index} · ${level}`;
}

function formatHumidityAdvice(humidity) {
  if (!Number.isFinite(humidity)) return '';
  if (humidity > 80) return translateClock('（建议抽湿）');
  if (humidity < 60) return translateClock('（使用润肤露）');
  return '';
}

const garmentNames = {
  'short-sleeve': '短袖',
  'long-sleeve': '长袖',
  jacket: '外套',
  'down-jacket': '羽绒服',
  'thermal-top': '保暖内衣',
  'thermal-leggings': '秋裤',
  trousers: '长裤',
};

const outfits = {
  short: ['short-sleeve', 'trousers'],
  long: ['long-sleeve', 'trousers'],
  jacketShort: ['jacket', 'short-sleeve', 'trousers'],
  jacketLong: ['jacket', 'long-sleeve', 'trousers'],
  jacketThermal: ['jacket', 'thermal-top', 'thermal-leggings', 'trousers'],
  downLong: ['down-jacket', 'long-sleeve', 'thermal-leggings', 'trousers'],
  downThermal: ['down-jacket', 'thermal-top', 'thermal-leggings', 'trousers'],
};

// IndexedDB also works on the iPad's HTTP LAN preview. Keep one version per garment.
let garmentDatabase;
function openGarmentDatabase() {
  if (!garmentDatabase) {
    garmentDatabase = new Promise((resolve, reject) => {
      const request = indexedDB.open('clock-garments', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('images');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        db.onclose = () => { garmentDatabase = undefined; };
        resolve(db);
      };
    });
  }
  return garmentDatabase;
}

async function decodeGarment(image, blob) {
  const source = URL.createObjectURL(blob);
  image.src = source;
  try {
    await image.decode();
  } catch (error) {
    URL.revokeObjectURL(source);
    throw error;
  }
}

async function loadGarment(image, file) {
  const url = `images/${file}.png?v=2`;
  let db;
  try {
    db = await openGarmentDatabase();
    const cached = await new Promise((resolve, reject) => {
      const request = db.transaction('images').objectStore('images').get(file);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (cached?.url === url) {
      await decodeGarment(image, cached.blob);
      return;
    }
  } catch {
    // Private browsing, an evicted database or a damaged image can require a fresh copy.
  }

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Garment HTTP ${response.status}`);
  const blob = await response.blob();
  await decodeGarment(image, blob);
  try {
    db?.transaction('images', 'readwrite').objectStore('images').put({ url, blob }, file);
  } catch {
    // Keep the decoded image in memory when persistent storage is unavailable.
  }
}

const garmentFigures = new Map();
function getGarment(file) {
  if (garmentFigures.has(file)) return garmentFigures.get(file);
  const figure = document.createElement('figure');
  const image = document.createElement('img');
  image.alt = '';
  const caption = document.createElement('figcaption');
  caption.textContent = translateClock(garmentNames[file]);
  figure.append(image, caption);
  garmentFigures.set(file, figure);
  loadGarment(image, file).catch(() => {
    garmentFigures.delete(file);
    image.hidden = true;
  });
  return figure;
}

// Each row starts at its minimum low. Columns use descending daily highs.
const outfitTable = [
  //       ≥29           26–28          21–25            16–20            ≤15
  [26, ['short',      'short',       null,            null,            null]],
  [22, ['short',      'long',        'long',          null,            null]],
  [16, ['long',       'jacketShort', 'jacketLong',    'jacketThermal', null]],
  [11, ['jacketShort','jacketLong',  'jacketThermal', 'jacketThermal', 'downThermal']],
  [-Infinity, ['jacketLong', 'downLong', 'downLong', 'downThermal', 'downThermal']],
];

function createForecastIcon(icon, description) {
  const symbol = document.createElement('span');
  symbol.className = 'week-icon';
  symbol.title = description;
  const image = document.createElement('img');
  image.src = `weather-icons/${icon}.svg?v=2`;
  image.alt = description;
  symbol.append(image);
  return symbol;
}

let outfitDay = 1;
function renderOutfit() {
  const date = localCalendarDate(outfitDay);
  const key = date.toISOString().slice(0, 10);
  const forecast = forecastDays?.[key];
  const dayName = shortWeekday.format(date);
  const tomorrow = clockLocale === 'en' ? `Tomorrow (${dayName})` : `明天（${dayName}）`;
  const monthDay = `${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
  byId('outfit-title').textContent = `${monthDay} ${outfitDay === 1 ? tomorrow : dayName} ${translateClock('穿衣建议')}`;
  byId('outfit-prev').disabled = outfitDay === 1;
  byId('outfit-next').disabled = outfitDay === 7;
  const weather = byId('outfit-weather');
  const advice = byId('outfit-advice');
  const items = byId('outfit-items');
  if (!Number.isFinite(forecast?.low) || !Number.isFinite(forecast?.high) || forecast.low > forecast.high) {
    items.hidden = true;
    items.replaceChildren();
    weather.textContent = '';
    advice.textContent = translateClock(fetchingForecast ? '正在读取' : '暂无预报');
    return;
  }
  const { low, high, rainProbability } = forecast;
  weather.textContent = `${Math.round(low)}～${Math.round(high)}°C`;
  if (Number.isFinite(rainProbability)) {
    weather.textContent += ` · ${translateClock('降雨')} ${rainProbability}%`;
  }
  if (forecastStale) weather.textContent += translateClock('（上次预报）');
  const [, icon, description] = describeWeather(forecast.code, true);
  const symbol = document.createElement('span');
  symbol.className = 'week-icon';
  symbol.title = description;
  symbol.setAttribute('role', 'img');
  symbol.setAttribute('aria-label', description);
  renderWeatherIcon(symbol, icon);
  weather.prepend(symbol);
  const [, row] = outfitTable.find(([minimum]) => Math.round(low) >= minimum);
  const column = [29, 26, 21, 16, -Infinity].findIndex(minimum => Math.round(high) >= minimum);
  const figures = outfits[row[column]].map(getGarment);
  if (items.childElementCount !== figures.length || figures.some((figure, i) => items.children[i] !== figure)) {
    items.replaceChildren(...figures);
  }
  items.hidden = false;
  advice.textContent = '';
  if (rainProbability >= 50) advice.textContent = translateClock('外出可带伞或穿防水外套。');
  const humidityAdvice = formatHumidityAdvice(forecast.humidity);
  if (humidityAdvice) {
    const hint = document.createElement('strong');
    hint.textContent = `${translateClock('平均相对湿度')} ${Math.round(forecast.humidity)}%${humidityAdvice}`;
    advice.append(hint);
  }
}

function renderForecast() {
  const date = localCalendarDate(1).toISOString().slice(0, 10);
  const today = forecastDays?.[localCalendarDate(0).toISOString().slice(0, 10)];
  renderWeekForecast();
  byId('today-high').textContent = Number.isFinite(today?.high) ? `${Math.round(today.high)}°C` : '—';
  byId('today-low').textContent = Number.isFinite(today?.low) ? `${Math.round(today.low)}°C` : '—';
  byId('humidity-advice').textContent = formatHumidityAdvice(today?.humidity);
  byId('uv-index').textContent = formatUvIndex(currentUvIndex);
  const forecast = forecastDays?.[date];
  if (outfitDialog.open) renderOutfit();
  const humidity = forecast?.humidity;
  byId('forecast-humidity').textContent = Number.isFinite(humidity) ? `${Math.round(humidity)}%` : '—';
  byId('forecast-humidity-advice').textContent = formatHumidityAdvice(humidity);
  byId('forecast-uv-index').textContent = formatUvIndex(forecast?.uvIndexMax);
  byId('forecast-date').textContent = date.slice(5).replace('-', '/');
  if (!forecast) {
    renderWeatherIcon(byId('forecast-icon'), 'not-available');
    byId('forecast-condition').textContent = datePreview ? translateClock('暂无预报') : forecastUnavailable ? translateClock('暂时无法获取') : translateClock('正在读取');
    byId('forecast-temperature').textContent = '—';
    return;
  }
  const [, icon, label] = describeWeather(forecast.code, true);
  renderWeatherIcon(byId('forecast-icon'), icon);
  const rain = Number.isFinite(forecast.rainProbability) ? ` · ${translateClock('降雨')} ${forecast.rainProbability}%` : '';
  byId('forecast-condition').textContent = label + rain + (forecastStale ? translateClock('（上次预报）') : '');
  byId('forecast-temperature').textContent = `${Math.round(forecast.low)}～${Math.round(forecast.high)}°C`;
}

let fetchingForecast = false;
async function refreshForecast() {
  if (fetchingForecast) return;
  fetchingForecast = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const query = new URLSearchParams({
      latitude, longitude, timezone: timeZone, forecast_days: 8,
      current: 'uv_index',
      daily: 'weather_code,temperature_2m_min,temperature_2m_max,sunrise,sunset,precipitation_probability_max,uv_index_max',
      hourly: 'relative_humidity_2m,precipitation_probability',
      minutely_15: 'rain,showers',
      forecast_minutely_15: 672,
    });
    const response = await fetch('https://api.open-meteo.com/v1/forecast?' + query, { signal: controller.signal });
    if (!response.ok) throw new Error(`Forecast HTTP ${response.status}`);
    const { current, daily, hourly, minutely_15: rainIntervals } = await response.json();
    const readingsByDate = new Map();
    hourly.time.forEach((time, index) => {
      const value = hourly.relative_humidity_2m[index];
      if (!Number.isFinite(value)) return;
      const date = time.slice(0, 10);
      if (!readingsByDate.has(date)) readingsByDate.set(date, []);
      readingsByDate.get(date).push(value);
    });
    const days = {};
    daily.time.forEach((date, index) => {
      const code = daily.weather_code[index];
      const low = daily.temperature_2m_min[index];
      const high = daily.temperature_2m_max[index];
      if (![code, low, high].every(Number.isFinite)) return;
      const readings = readingsByDate.get(date);
      const humidity = readings ? readings.reduce((total, value) => total + value, 0) / readings.length : null;
      days[date] = {
        code, low, high, humidity,
        sunrise: daily.sunrise?.[index], sunset: daily.sunset?.[index],
        rainProbability: daily.precipitation_probability_max?.[index],
        uvIndexMax: daily.uv_index_max?.[index],
      };
    });
    if (!datePreview && !days[localCalendarDate(1).toISOString().slice(0, 10)]) throw new Error('Missing tomorrow forecast');
    forecastDays = days;
    rainForecast = rainIntervals?.time?.length ? parseRainForecast(hourly, rainIntervals) : null;
    currentUvIndex = datePreview ? undefined : current?.uv_index;
    forecastStale = false;
    forecastUnavailable = false;
    try { localStorage.setItem(forecastCacheKey, JSON.stringify(days)); } catch {}
  } catch {
    currentUvIndex = undefined;
    forecastUnavailable = true;
    forecastStale = true;
  } finally {
    clearTimeout(timeout);
    fetchingForecast = false;
    renderForecast();
    renderRain();
    drawSunPath();
  }
}

const outfitDialog = byId('outfit');
let outfitCloseTimer;
function resetOutfitTimer() {
  clearTimeout(outfitCloseTimer);
  outfitCloseTimer = setTimeout(() => outfitDialog.close(), 20000);
}
byId('outfit-button').addEventListener('click', () => {
  outfitDay = 1;
  renderOutfit();
  outfitDialog.showModal();
  resetOutfitTimer();
});
const outfitPage = byId('outfit-viewport').firstElementChild;
function clearOutfitTransition() {
  outfitPage.nextElementSibling?.remove();
  for (const animation of outfitPage.getAnimations()) animation.cancel();
}

function turnOutfitPage(direction) {
  clearOutfitTransition();
  const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const outgoing = animate ? outfitPage.cloneNode(true) : null;
  outfitDay += direction;
  renderOutfit();
  if (!outgoing) return;

  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
  outfitPage.after(outgoing);
  const options = { duration: 360, easing: 'cubic-bezier(.22,.7,.28,1)', fill: 'forwards' };
  const center = { transform: 'translateX(0)', opacity: 1 };
  const exit = outgoing.animate([
    center, { transform: `translateX(${-direction * 100}%)`, opacity: .2 },
  ], options);
  exit.onfinish = () => outgoing.remove();
  outfitPage.animate([
    { transform: `translateX(${direction * 100}%)`, opacity: .4 }, center,
  ], { ...options, fill: 'none' });
}

byId('outfit-prev').addEventListener('click', () => turnOutfitPage(-1));
byId('outfit-next').addEventListener('click', () => turnOutfitPage(1));
outfitDialog.addEventListener('close', clearOutfitTransition);
outfitDialog.addEventListener('click', resetOutfitTimer);
outfitDialog.addEventListener('close', () => clearTimeout(outfitCloseTimer));
byId('location').textContent = clockConfig.mode ? place : translateClock(place);
renderClock();
renderForecast();
const themePicker = byId('clock-theme');
function applyClockTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const paper = theme === 'paper';
  document.querySelector('meta[name="theme-color"]').content = paper ? '#faf9f6' : '#0c151c';
  document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]').content =
    paper ? 'default' : 'black-translucent';
  drawSunPath();
}
themePicker.value = document.documentElement.dataset.theme || 'classic';
applyClockTheme(themePicker.value);
themePicker.addEventListener('change', () => {
  applyClockTheme(themePicker.value);
  try { localStorage.setItem('clock-theme', themePicker.value); } catch {}
});
const sunPreview = previewParams.get('testSun');
if (sunEvents.includes(sunPreview)) playSunAnimation(sunPreview);
setInterval(() => {
  const previousDay = shownDay;
  renderClock();
  if (shownDay !== previousDay) {
    renderForecast();
    drawSunPath();
    refreshForecast();
  }
}, 250);
refreshWeather();
refreshForecast();
setInterval(refreshWeather, 10 * 60 * 1000);
setInterval(refreshForecast, 10 * 60 * 1000);
setInterval(renderRain, 15 * 1000);
setInterval(drawSunPath, 15 * 1000);
setInterval(checkSunAnimation, 1000);
window.addEventListener('resize', () => drawSunPath());
window.addEventListener('online', refreshWeather);
window.addEventListener('online', refreshForecast);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    renderClock();
    renderForecast();
    renderRain();
    drawSunPath();
    refreshWeather();
    refreshForecast();
  }
});

// Compare the deployed manifest with the version embedded in this page.
const deployedVersion = document.querySelector('meta[name="clock-version"]').content;
byId('clock-version').textContent = deployedVersion;
let versionCheckDay;
let checkingVersion = false;

async function checkClockUpdate(now = new Date()) {
  if (!deployedVersion || checkingVersion) return;
  const {year, month, day} = parts(dateParts, now);
  const date = year + month + day;
  const {hour, minute} = parts(hours, now);
  if (date === versionCheckDay || (hour === '00' && Number(minute) < 15)) return;
  checkingVersion = true;
  try {
    const response = await fetch('version.json', {cache: 'no-store', signal: AbortSignal.timeout(10000)});
    if (!response.ok) return;
    const {version} = await response.json();
    if (typeof version !== 'string' || !/^v[0-9]+\.[0-9]+\.[0-9]+ b[0-9]+$/.test(version)) return;
    versionCheckDay = date;
    if (version !== deployedVersion && !byId('places').open) {
      const url = new URL(window.location.href);
      url.searchParams.set('version', version);
      if (url.href !== window.location.href) window.location.replace(url);
      else window.location.reload();
    } else if (version !== deployedVersion) {
      versionCheckDay = undefined;
    }
  } catch {
    // Retry on the next scheduled check after a network failure.
  } finally {
    checkingVersion = false;
  }
}

if (deployedVersion) {
  setInterval(checkClockUpdate, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkClockUpdate();
  });
  window.addEventListener('online', () => checkClockUpdate());
}
