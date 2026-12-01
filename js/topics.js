// Each of the nine systems has its own colour and line icon, everywhere it appears (Anat, 01.12.2026:
// "תוסיף אייקונים לפי נושאים, יחד עם הצבעוניות שלהם"). A deliberate exception to the DNA palette, like the blood colours:
// the colour names the topic, the ink still carries the line. One injected stylesheet paints every [data-id], [data-f] and [data-pick].
const P = {
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  lungs: '<path d="M12 3v8M12 11c-2 0-3 1-3 3v5a2 2 0 0 1-3 1c-2-1-3-4-3-7 0-3 2-6 4-6 1 0 2 1 2 2M12 11c2 0 3 1 3 3v5a2 2 0 0 0 3 1c2-1 3-4 3-7 0-3-2-6-4-6-1 0-2 1-2 2"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  gut: '<path d="M8 3c0 3 8 2 8 6s-8 2-8 6 8 2 8 6"/>',
  bone: '<path d="M7 5a2 2 0 1 0-2 2l12 12a2 2 0 1 0 2-2 2 2 0 1 0-2-2L5 5"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  seed: '<path d="M12 21c-4 0-7-3-7-7 0-5 4-9 7-11 3 2 7 6 7 11 0 4-3 7-7 7zM12 9v8"/>',
  kidney: '<path d="M14 4c-4 0-8 3-8 8s4 8 8 8c2 0 3-1 3-3 0-1.5-1.5-2.5-1.5-5S17 8.5 17 7c0-2-1-3-3-3z"/>',
  gland: '<path d="M4 12h3l2-5 4 10 2-5h5"/>',
};
export const SYS_STYLE = {
  nervous: { c: '#6a4c93', icon: 'brain' },
  respiratory: { c: '#2a7ab0', icon: 'lungs' },
  cardio: { c: '#7d1d2c', icon: 'heart' }, // a deep bordeaux, so the bright red stays the traffic light's alone
  digestive: { c: '#b7791f', icon: 'gut' },
  skeletal: { c: '#6b5d4f', icon: 'bone' },
  immune: { c: '#2f7d4a', icon: 'shield' },
  reproductive: { c: '#c2185b', icon: 'seed' },
  urinary: { c: '#a8861a', icon: 'kidney' },
  endocrine: { c: '#2c7a7b', icon: 'gland' },
};
export const sysColor = (id) => SYS_STYLE[id]?.c || '#16202b';
export function sysIcon(id, size = 18) {
  const s = SYS_STYLE[id]; if (!s) return '';
  return `<svg class="sys-ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${s.c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[s.icon]}</svg>`;
}
export function injectTopicStyles() {
  if (document.getElementById('topic-styles')) return;
  const css = Object.entries(SYS_STYLE).map(([id, s]) => `[data-id="${id}"], [data-f="${id}"], [data-pick="${id}"], [data-sys="${id}"] { --sc: ${s.c}; }`).join('\n');
  const st = document.createElement('style'); st.id = 'topic-styles'; st.textContent = css; document.head.append(st);
}
