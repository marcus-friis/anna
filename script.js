const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

// Snow and hearts falling behind the page
const canvas = $('#sky'), ctx = canvas.getContext('2d');
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize);
resize();

const drops = Array.from({ length: 80 }, (_, i) => ({
  x: rand(0, 1), y: rand(0, 1), r: rand(1.5, 4), v: rand(.0004, .0012), heart: i % 8 === 0
}));

function sky(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const d of drops) {
    if (!calm) d.y = (d.y + d.v) % 1;
    const x = d.x * canvas.width + Math.sin(t / 1400 + d.r * 9) * 14;
    const y = d.y * canvas.height;
    if (d.heart) {
      ctx.fillStyle = '#d9738f80';
      ctx.font = `${d.r * 5}px serif`;
      ctx.fillText('♥', x, y);
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, d.r, 0, 7);
      ctx.fill();
    }
  }
  requestAnimationFrame(sky);
}
requestAnimationFrame(sky);

// Snow inside the globe
let wild = 0;
const flakes = Array.from({ length: 70 }, () => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  el.setAttribute('r', rand(1, 3));
  $('#flakes').append(el);
  return { el, x: rand(15, 285), y: rand(15, 285), v: rand(.15, .5) };
});

function globeSnow(t) {
  for (const f of flakes) {
    f.y += f.v + wild * f.v * 8;
    f.x += Math.sin(t / 300 + f.v * 20) * (.2 + wild * 4);
    if (f.y > 290) f.y = 10;
    f.x = (f.x + 300) % 300;
    f.el.setAttribute('cx', f.x);
    f.el.setAttribute('cy', f.y);
  }
  wild *= .99;
  if (!calm) requestAnimationFrame(globeSnow);
}
globeSnow(0);

// Shake, zoom into the globe, reveal
const wait = ms => new Promise(done => setTimeout(done, ms));

function ask() {
  $('#start').hidden = true;
  $('#quiz').hidden = false;
  setTimeout(() => { $('#oldfont').hidden = false; }, 20000);
  scrollTo(0, 0);
}

function reveal() {
  $('#quiz').hidden = true;
  $('#gift').hidden = false;
  scrollTo(0, 0);
  $('h1').focus({ preventScroll: true });
}

const globe = $('#globe');
const needed = 10; // number of shakes before the gift opens
let shakes = 0, lastShake = 0, opened = false;

function shake() {
  const now = Date.now();
  if (opened || now - lastShake < 120) return;
  if (now - lastShake > 2000) shakes = 0; // start over after a long pause
  lastShake = now;
  wild = Math.min(1, wild + .35);
  sound.bell();
  navigator.vibrate?.(30);
  if (!calm) globe.animate({ rotate: ['0deg', shakes % 2 ? '7deg' : '-7deg', '0deg'] }, 220);
  if (++shakes >= needed) openGift();
}

// 1. Shaking the phone
let last;
function motion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x === null) return;
  if (last && Math.abs(a.x - last.x) + Math.abs(a.y - last.y) + Math.abs(a.z - last.z) > 14) shake();
  last = { x: a.x, y: a.y, z: a.z };
}

// iPhones need a tap before they allow motion access, so ask on the first one
if (window.DeviceMotionEvent?.requestPermission) {
  let asking = false;
  const askMotion = async () => {
    if (asking || opened) return;
    asking = true;
    try {
      const answer = await DeviceMotionEvent.requestPermission();
      if (answer === 'granted') addEventListener('devicemotion', motion);
      removeEventListener('touchend', askMotion);
      removeEventListener('click', askMotion);
    } catch {
      asking = false; // not counted as a tap, try again on the next one
    }
  };
  addEventListener('touchend', askMotion);
  addEventListener('click', askMotion);
} else {
  addEventListener('devicemotion', motion);
}

// 2. Fallback: drag the globe back and forth
let drag;
globe.addEventListener('pointerdown', e => {
  globe.setPointerCapture(e.pointerId);
  drag = { start: e.clientX, turn: e.clientX, dir: 0 };
});
globe.addEventListener('pointermove', e => {
  if (!drag || opened) return;
  const x = e.clientX;
  globe.style.translate = `${Math.max(-60, Math.min(60, x - drag.start))}px`;
  if (drag.dir && (x - drag.turn) * drag.dir > 0) drag.turn = x; // still moving the same way
  else if (Math.abs(x - drag.turn) > 25) {
    drag.dir = Math.sign(x - drag.turn);
    drag.turn = x;
    shake();
  }
});
function release() { drag = null; globe.style.translate = ''; }
globe.addEventListener('pointerup', release);
globe.addEventListener('pointercancel', release);

// Keyboard
globe.addEventListener('keydown', e => { if (e.key === 'Enter') openGift(); });

async function openGift() {
  if (opened) return;
  opened = true;
  removeEventListener('devicemotion', motion);
  release();
  if (calm) return ask();

  wild = 1;
  $('#hint').style.visibility = 'hidden';
  await wait(700);
  // Move the glass to the middle of the screen and grow it past the edges
  const box = globe.getBoundingClientRect();
  const dx = innerWidth / 2 - (box.left + box.width / 2);
  const dy = innerHeight / 2 - (box.top + box.width / 2);
  const scale = Math.hypot(innerWidth, innerHeight) / (box.width * .8);
  globe.style.transformOrigin = `50% ${box.width / 2}px`;
  const zoom = globe.animate(
    { transform: ['none', `translate(${dx}px, ${dy}px) scale(${scale})`] },
    { duration: 2000, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }
  );

  // Fade to white snow, swap the content, fade back
  const veil = document.body.appendChild(document.createElement('div'));
  veil.id = 'veil';
  await veil.animate({ opacity: [0, 1] }, { duration: 700, delay: 1500, fill: 'both' }).finished;
  zoom.cancel();
  ask();
  await veil.animate({ opacity: [1, 0] }, { duration: 900, fill: 'forwards' }).finished;
  veil.remove();
}

// The question between the globe and the gift
let solved = false;
$('#quiz form').addEventListener('submit', async e => {
  e.preventDefault();
  if (solved) return;
  const input = $('#answer');
  const answer = input.value.trim().toLowerCase();

  if (answer !== 'anna' && answer !== 'анна') {
    sound.wrong();
    $('#wrong').textContent = 'Ikke helt. Prøv igen ♥';
    if (!calm) input.animate({ translate: ['0', '-8px', '8px', '-5px', '0'] }, 350);
    input.select();
    return;
  }

  solved = true;
  sound.right();
  input.blur();
  if (calm) return reveal();
  const veil = document.body.appendChild(document.createElement('div'));
  veil.id = 'veil';
  await veil.animate({ opacity: [0, 1] }, { duration: 600, fill: 'both' }).finished;
  reveal();
  await veil.animate({ opacity: [1, 0] }, { duration: 900, fill: 'forwards' }).finished;
  veil.remove();
});

$('#oldfont').addEventListener('click', e => {
  document.body.classList.add('old-font');
  e.currentTarget.hidden = true;
});
