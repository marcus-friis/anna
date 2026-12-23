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

function reveal() {
  $('#start').hidden = true;
  $('#gift').hidden = false;
  scrollTo(0, 0);
  $('h1').focus({ preventScroll: true });
}

$('#open').addEventListener('click', async e => {
  e.target.disabled = true;
  if (calm) return reveal();

  const globe = $('#globe');
  globe.classList.add('shake');
  wild = 1;
  await wait(1400);
  globe.classList.remove('shake');
  e.target.style.visibility = 'hidden';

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
  reveal();
  await veil.animate({ opacity: [1, 0] }, { duration: 900, fill: 'forwards' }).finished;
  veil.remove();
});
