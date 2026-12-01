import { SYS_STYLE } from './topics.js';
// The traffic light of a lab value (Anat, 01.12.2026), read only from what the lab printed: its range, or its desired value.
// Shared by the board (lab/records.html) and the visit document (lab/visit.html).
export function status(x) {
  if (x.lo != null) return x.v < x.lo ? 'low' : x.v > x.hi ? 'high' : 'in';
  if (x.want) return (x.want[0] === '<' ? x.v < x.want[1] : x.v > x.want[1]) ? 'in' : (x.want[0] === '<' ? 'wanthigh' : 'wantlow');
  return 'none';
}
export const STATUS = { in: 'בתוך הטווח שבדוח', low: 'מתחת לטווח שבדוח', high: 'מעל הטווח שבדוח', wanthigh: 'מעל הערך הרצוי בדוח', wantlow: 'מתחת לערך הרצוי בדוח', none: 'בדוח אין טווח' };
export const isOut = (st) => st !== 'in' && st !== 'none';
// The traffic light (Anat, 01.12.2026): green inside the printed range, amber at its last tenth or off the lab's desired value,
// red outside the printed range, grey where the report prints no range. The light is read from the lab's own numbers only.
export const EDGE = 0.1;
export function light(x) {
  const st = status(x);
  if (st === 'none') return 'gray';
  if (st === 'low' || st === 'high') return 'red';
  if (st === 'wanthigh' || st === 'wantlow') return 'amber';
  if (x.lo != null) { const e = (x.hi - x.lo) * EDGE; if ((x.lo > 0 && x.v - x.lo < e) || x.hi - x.v < e) return 'amber'; }
  return 'green';
}
export const LIGHT = { green: { he: 'ירוק', c: '#2f7d4a', soft: '#e3f1e6' }, amber: { he: 'צהוב', c: '#d89a00', soft: '#fbf0d2' }, red: { he: 'אדום', c: '#b3261e', soft: '#f8e1df' }, gray: { he: 'אפור', c: '#8a9099', soft: '#eef0f2' } };
export const RANK = { red: 0, amber: 1, green: 2, gray: 3 };
export function lightText(x) {
  const lt = light(x); const st = status(x);
  if (lt !== 'amber' || x.want) return STATUS[st];
  return x.hi - x.v < (x.hi - x.lo) * EDGE ? 'בטווח, קרוב לגבול העליון' : 'בטווח, קרוב לגבול התחתון';
}

export const rangeText = (x) => (x.lo != null ? `${x.lo} עד ${x.hi}` : x.want ? `${x.want[0] === '<' ? 'קטן מ-' : 'גדול מ-'}${x.want[1]}` : '');
// The networks of the body, in the order of the report, each with its own colour (Anat, 01.12.2026: "צבעוניות לגבי נושאים שונים").
// Each lab network takes the colour of its system in the atlas (Anat, 01.12.2026), so the liver here and the liver there match.
const SYS_OF = { blood: 'cardio', defense: 'immune', clot: 'cardio', liver: 'digestive', fats: 'cardio', hormones: 'endocrine', kidney: 'urinary', sugar: 'endocrine', inflam: 'immune', tumor: 'reproductive' };
const ICON_OF = { blood: 'drop', defense: 'shield', clot: 'plug', liver: 'flask', fats: 'pipe', hormones: 'signal', kidney: 'filter', sugar: 'bolt', inflam: 'alarm', tumor: 'flag' };
export const TOPIC = Object.fromEntries(Object.keys(SYS_OF).map((g) => [g, { c: SYS_STYLE[SYS_OF[g]].c, icon: ICON_OF[g], sys: SYS_OF[g] }]));
// One line set, 24×24, stroke 1.75: an icon in place of a word where the icon is enough.
const P = {
  drop: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  plug: '<path d="M8 12h8M12 8v8"/><circle cx="12" cy="12" r="8"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>',
  pipe: '<path d="M3 9h18M3 15h18"/><circle cx="8" cy="12" r="1.4"/><circle cx="14" cy="12" r="1.4"/>',
  signal: '<path d="M4 12h3l2-5 4 10 2-5h5"/>',
  filter: '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  alarm: '<path d="M12 4a6 6 0 0 1 6 6v5l2 2H4l2-2v-5a6 6 0 0 1 6-6zM10 20h4"/>', flag: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
  doc: '<path d="M7 3h7l4 4v14H7zM14 3v4h4"/>', print: '<path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z"/>',
  copy: '<rect x="8" y="8" width="12" height="12"/><path d="M16 8V4H4v12h4"/>', star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6-5.4-3.2L6.6 19.3l1.3-6-4.5-4 6-.7z"/>',
  back: '<path d="M14 6l6 6-6 6M20 12H4"/>', next: '<path d="M10 6l-6 6 6 6M4 12h16"/>', plus: '<path d="M12 5v14M5 12h14"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
};
export const icon = (n, size = 18) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
