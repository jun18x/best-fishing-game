// Keyboard + mouse input, reduced to hold/press edges the game reads.

export function createInput(canvas) {
  const input = {
    held: false,        // SPACE or mouse button currently down
    pressed: false,     // went down this frame
    released: false,    // went up this frame
    keys: new Set(),    // discrete keys pressed this frame (lowercase)
    endFrame() { input.pressed = false; input.released = false; input.keys.clear(); },
  };
  const down = () => { if (!input.held) { input.held = true; input.pressed = true; } };
  const up = () => { if (input.held) { input.held = false; input.released = true; } };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'arrowup' || k === 'arrowdown') e.preventDefault();
    if (k === ' ') down();
    else input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => { if (e.key === ' ') up(); });
  canvas.addEventListener('mousedown', (e) => { e.preventDefault(); down(); });
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', (e) => { e.preventDefault(); down(); }, { passive: false });
  window.addEventListener('touchend', up);
  return input;
}
