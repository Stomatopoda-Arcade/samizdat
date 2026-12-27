// Picks each diagram's step from the scroll position. Without this script, with reduced motion or
// on a screen too short for a scene, the page shows every diagram at its last step instead.
(function () {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scenes = [];
  let queued = false;

  function setMode() {
    root.classList.toggle('animated', !reducedMotion.matches);
  }

  /** Whether step is in a data-show range: "3", "2-3" or "2-". */
  function inRange(range, step) {
    const [from, to = from] = range.split('-');
    return step >= Number(from) && (to === '' || step <= Number(to));
  }

  function stepOf(scene, steps) {
    if (!root.classList.contains('animated') || scene.classList.contains('static')) return steps;
    const rect = scene.getBoundingClientRect();
    const distance = rect.height - scene.querySelector('.stage').clientHeight;
    const progress = distance > 0 ? Math.min(1, Math.max(0, -rect.top / distance)) : 1;
    return Math.min(steps, Math.floor(progress * steps) + 1);
  }

  function update() {
    queued = false;
    for (const scene of scenes) {
      const step = stepOf(scene, Number(scene.dataset.steps));
      if (scene.dataset.step === String(step)) continue;
      scene.dataset.step = String(step);
      for (const part of scene.querySelectorAll('[data-show]')) {
        part.classList.toggle('on', inRange(part.dataset.show, step));
      }
    }
  }

  function queueUpdate() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  }

  /** Stops animating the scenes that don't fit on the screen even with their diagram shrunk. */
  function measure() {
    for (const scene of scenes) {
      scene.classList.remove('static');
      const room = scene.querySelector('.stage').clientHeight;
      const needed = scene.querySelector('.inner').scrollHeight;
      scene.classList.toggle('static', root.classList.contains('animated') && needed > room);
    }
    update();
  }

  // Runs in the head, before the page is drawn, so the scenes have their full height from the start.
  setMode();

  document.addEventListener('DOMContentLoaded', () => {
    scenes = [...document.querySelectorAll('.scene[data-steps]')];
    measure();
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    reducedMotion.addEventListener('change', () => {
      setMode();
      measure();
    });
  });
})();
