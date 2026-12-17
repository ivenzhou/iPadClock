const yearScene = document.getElementById('new-year');
const yearDigits = yearScene.querySelector('span');
const fireworks = document.getElementById('fireworks');
const yearDuration = 5000;
const celebrationEnd = yearDuration + 60000;
let previewMidnight = new URLSearchParams(location.search).get('testNewYear') === '1'
  ? Date.now() + 10000 : null;
let previewYear;
let yearFrame;
let fireworkFrame;

function renderNewYear(now, year, month, day, hour, minute, second) {
  let elapsed;
  if (previewMidnight && Date.now() - previewMidnight >= celebrationEnd) previewMidnight = null;
  if (previewMidnight) {
    previewYear ??= Number(year) + 1;
    year = previewYear;
    elapsed = Date.now() - previewMidnight;
  } else if (month === '12' && day === '31' && hour === '23' && minute === '59') {
    elapsed = (Number(second) - 60) * 1000 + now.getMilliseconds();
  } else if (month === '01' && day === '01' && hour === '00') {
    elapsed = (Number(minute) * 60 + Number(second)) * 1000 + now.getMilliseconds();
  }

  if (elapsed === undefined || elapsed < -10000 || elapsed >= celebrationEnd) {
    if (yearFrame) {
      yearScene.hidden = true;
      yearScene.getAnimations().forEach(animation => animation.cancel());
      yearDigits.getAnimations().forEach(animation => animation.cancel());
      fireworks.hidden = true;
      cancelAnimationFrame(fireworkFrame);
      fireworks.width = 0;
      yearFrame = null;
    }
    return false;
  }

  const frame = elapsed < 0 ? String(Math.ceil(-elapsed / 1000)) : elapsed < yearDuration ? 'year' : 'fireworks';
  if (frame === yearFrame) return true;
  yearFrame = frame;
  yearScene.hidden = frame === 'fireworks';
  if (frame === 'fireworks') {
    playFireworks(celebrationEnd - elapsed);
    return true;
  }

  const showYear = frame === 'year';
  yearScene.classList.toggle('year', showYear);
  yearDigits.textContent = showYear ? year : frame;
  if (showYear) {
    const clock = byId('time').getBoundingClientRect();
    const back = `translate(${clock.left + clock.width / 2 - innerWidth / 2}px, ${clock.top + clock.height / 2 - innerHeight / 2}px) scale(.72)`;
    const options = { duration: yearDuration - elapsed, easing: 'ease-in-out', fill: 'forwards' };
    yearDigits.animate([
      { transform: 'scale(.55)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1, offset: .25 },
      { transform: 'scale(1)', opacity: 1, offset: .7 },
      { transform: back, opacity: 0 },
    ], options);
    yearScene.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], options);
  } else {
    yearDigits.animate([
      { transform: 'scale(1.35)', opacity: .2 },
      { transform: 'scale(1)', opacity: 1, offset: .22 },
      { transform: 'scale(.9)', opacity: .85 },
    ], { duration: 1000, easing: 'ease-out' });
  }
  return true;
}

function playFireworks(duration) {
  const context = fireworks.getContext('2d');
  const colors = ['#ffca66', '#ff678a', '#74eaff', '#c698ff', '#87ffcd', '#fff0bf'];
  const end = Date.now() + duration;
  let nextLaunch = 0;
  let bursts = [];
  fireworks.hidden = false;

  function draw() {
    const now = Date.now();
    const remaining = end - now;
    if (remaining <= 0) {
      fireworks.hidden = true;
      return;
    }
    const width = fireworks.clientWidth;
    const height = fireworks.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (fireworks.width !== pixelWidth || fireworks.height !== pixelHeight) {
      fireworks.width = pixelWidth;
      fireworks.height = pixelHeight;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.globalCompositeOperation = 'lighter';
      context.lineCap = 'round';
    }
    context.clearRect(0, 0, width, height);
    if (now >= nextLaunch && remaining > 2200) {
      const sparks = Array.from({ length: 84 }, (_, i) => {
        const angle = i * Math.PI * 2 / 84;
        const speed = .35 + .65 * Math.random();
        return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
      });
      bursts.push({
        time: now + 650, x: .12 + Math.random() * .76, y: .15 + Math.random() * .52,
        color: colors[Math.floor(Math.random() * colors.length)], sparks,
      });
      nextLaunch = now + 350 + Math.random() * 440;
    }
    bursts = bursts.filter(burst => now - burst.time < 1700);
    for (const burst of bursts) {
      const t = (now - burst.time) / 1000;
      const x = burst.x * width;
      const y = burst.y * height;
      context.beginPath();
      context.strokeStyle = burst.color;
      if (t < 0) {
        context.globalAlpha = .85;
        context.lineWidth = 2;
        context.moveTo(x, y + (height - y) * (t / .65) ** 2);
        context.lineTo(x, y + (height - y) * ((t - .04) / .65) ** 2);
      } else {
        const size = Math.min(width, height) * .23;
        const radius = size * (1 - Math.exp(-2.6 * t));
        const trail = radius * (.82 + .16 * t / 1.7);
        const fall = size * .24 * t * t;
        context.globalAlpha = (1 - t / 1.7) * Math.min(1, remaining / 700);
        context.lineWidth = 3 - t;
        for (const spark of burst.sparks) {
          context.moveTo(x + spark.x * trail, y + spark.y * trail + fall);
          context.lineTo(x + spark.x * radius, y + spark.y * radius + fall + 1);
        }
      }
      context.stroke();
    }
    fireworkFrame = requestAnimationFrame(draw);
  }
  draw();
}
