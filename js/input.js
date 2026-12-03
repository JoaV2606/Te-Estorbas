function createInput() {
  const keys = new Map();
  const pointers = new Map();
  const taps = new Set();
  let jump = false;

  const held = action => [...keys.values(), ...pointers.values()].includes(action);
  function press(active, id, action) {
    if (active.has(id)) return;
    if (action === 'jump' && !held('jump')) jump = true;
    if (action !== 'jump') taps.add(action);
    active.set(id, action);
  }
  return {
    held,
    pressKey: (code, action) => press(keys, code, action),
    releaseKey: code => keys.delete(code),
    pressPointer: (id, action) => press(pointers, id, action),
    releasePointer: id => pointers.delete(id),
    pointerAction: id => pointers.get(id),
    pointerHeld: action => [...pointers.values()].includes(action),
    tapMotion: action => taps.add(action),
    tapJump() { jump = true; },
    takeDirection() {
      const result = Number(held('right')||taps.has('right')) - Number(held('left')||taps.has('left'));
      taps.clear();
      return result;
    },
    takeJump() {
      const next = jump;
      jump = false;
      return next;
    },
    clear() {
      keys.clear();
      pointers.clear();
      taps.clear();
      jump = false;
    },
  };
}
