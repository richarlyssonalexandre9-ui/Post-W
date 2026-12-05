// Player settings (Options menu), remembered in this browser.
//
// controls: 'keyboardMouse' | 'touch' — which control scheme the game presents (hints,
// labels, on-screen buttons). Every input keeps working in both schemes.

const KEY = 'postw.settings';
export const CONTROL_SCHEMES = ['keyboardMouse', 'touch'];

function defaults() {
  const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  return { controls: coarse ? 'touch' : 'keyboardMouse' };
}

export function loadSettings() {
  const s = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (CONTROL_SCHEMES.includes(saved.controls)) s.controls = saved.controls;
  } catch {
    // Storage blocked or broken: keep the defaults.
  }
  return s;
}

export function saveSettings(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Not saved (private mode, blocked storage); the choice still applies this session.
  }
}
