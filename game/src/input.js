// AURORA REACH — keyboard and mouse.
// One clear job: turn keys and clicks into the ship's intentions.

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    scan: false, interact: false, pause: false, restart: false, confirm: false,
    mouseX: 0, mouseY: 0, clicked: false, clickedX: 0, clickedY: 0,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'scan', KeyE: 'interact',
  KeyP: 'pause', Escape: 'pause',
  KeyR: 'restart',
  Enter: 'confirm',
};

export function bindInput(input, canvas) {
  const down = (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    if (name === 'scan' || name === 'interact' || name === 'pause' || name === 'restart' || name === 'confirm') {
      if (!e.repeat) input[name] = true;
    } else {
      input[name] = true;
    }
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  };
  const up = (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    if (name !== 'scan' && name !== 'interact' && name !== 'pause' && name !== 'restart' && name !== 'confirm') {
      input[name] = false;
    }
  };
  const move = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  };
  const click = (e) => {
    move(e);
    input.clicked = true;
    input.clickedX = input.mouseX;
    input.clickedY = input.mouseY;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('click', click);
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });
}

// One-shot keys are consumed after the frame that reads them.
export function consumeEdges(input) {
  const edges = {
    scan: input.scan, interact: input.interact, pause: input.pause,
    restart: input.restart, confirm: input.confirm,
    clicked: input.clicked, clickedX: input.clickedX, clickedY: input.clickedY,
  };
  input.scan = input.interact = input.pause = input.restart = input.confirm = false;
  input.clicked = false;
  return edges;
}
