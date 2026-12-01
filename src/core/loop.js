// Fixed-step update (deterministic movement) + render on every animation frame.

export function startLoop(update, render, step) {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    while (acc >= step) {
      update(step);
      acc -= step;
    }
    render(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
