// INPUT — keyboard and mouse, one place. Arrow keys / WASD thrust, S
// scans, B burns to the targeted world, L lands the rover, Esc brings the
// rover home. Click a world to target it; click SCAN / BURN / LAND in the
// HUD for the same actions with the mouse alone.

export function newInput() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,   // Space: rover hop
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false },
    pressed: new Set(), // edge-triggered keys, consumed once per frame
  };
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'jump',
};

export function bindInput(input, canvas, actions) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const dir = KEYMAP[e.code];
    if (dir) {
      input[dir] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') input.pressed.add('jump');
    if (e.code === 'KeyS') input.pressed.add('scan');
    if (e.code === 'KeyB') input.pressed.add('burn');
    if (e.code === 'KeyL') input.pressed.add('land');
    if (e.code === 'Escape') input.pressed.add('escape');
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = false;
    input.keys.delete(e.code);
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * canvas.width;
    const y = ((e.clientY - r.top) / r.height) * canvas.height;
    if (actions && actions.click) actions.click(x, y);
  });
  // HUD buttons, by id, wired to the same actions as the keys
  const wire = (id, name) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => input.pressed.add(name));
  };
  wire('btn-scan', 'scan');
  wire('btn-burn', 'burn');
  wire('btn-land', 'land');
  wire('btn-return', 'escape');
}

// ---- per-frame consumption of edge-triggered presses ----

export function takePress(input, name) {
  if (input.pressed.has(name)) {
    input.pressed.delete(name);
    return true;
  }
  return false;
}

export function clearPresses(input) {
  input.pressed.clear();
}
