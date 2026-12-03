const portableHTML = '<!doctype html>\n' + document.documentElement.outerHTML;
const byId = id => document.getElementById(id);
const renderFrame = OpticalScene.makeScene(byId('eye'), frames);
const layers = {glow: true, dust: true, labels: true};
const framesPerSecond = 45;
let elapsed = 0;
let startedAt = performance.now();
let previous = -1;
let request = 0;

function animate(now) {
  const milliseconds = elapsed + Math.max(0, now - startedAt);
  const frame = Math.floor(milliseconds * framesPerSecond / 1000) % frames.length;
  if (frame !== previous) {
    renderFrame(frame, layers);
    previous = frame;
  }
  request = requestAnimationFrame(animate);
}

document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(request);
  const now = performance.now();
  if (document.hidden) {
    elapsed += now - startedAt;
  } else {
    startedAt = now;
    animate(now);
  }
});
animate(startedAt);

const toggle = byId('toggle');
const menu = byId('actions');
function setOpen(open) {
  menu.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.title = open ? 'Close controls' : 'Open controls';
  toggle.setAttribute('aria-label', toggle.title);
  byId('status').textContent = '';
  byId('manual').hidden = true;
}
toggle.onclick = () => setOpen(menu.hidden);
document.addEventListener('pointerdown', event => {
  if (!menu.hidden && !byId('controls').contains(event.target)) setOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {setOpen(false);toggle.focus();}
});
byId('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    setOpen(false); toggle.focus();
  } catch { byId('status').textContent = 'Use your browser’s full-screen command.'; }
};
document.addEventListener('fullscreenchange', () => {
  byId('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
});
byId('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(portableHTML);
    byId('status').textContent = 'Copied';
  } catch {
    const field = byId('manual');
    field.hidden = false;field.value = portableHTML;field.focus();field.select();
    if (document.execCommand('copy')) {field.hidden = true;byId('status').textContent = 'Copied';}
    else byId('status').textContent = 'HTML selected. Press Ctrl+C or Command+C.';
  }
};
