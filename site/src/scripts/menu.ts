// The select screen: a listbox with a gliding cursor, a selection bar that inverts as it passes, and d-pad keys.
const select = document.querySelector<HTMLElement>('[data-select]')!;
const menu = select.querySelector<HTMLUListElement>('[data-menu]')!;
const inverse = select.querySelector<HTMLElement>('[data-inverse]')!;
const cursor = select.querySelector<HTMLElement>('[data-cursor]')!;
const status = select.querySelector<HTMLElement>('[data-status]')!;
const rows = [...menu.querySelectorAll<HTMLAnchorElement>('a.row')];
const panes = [...select.querySelectorAll<HTMLElement>('[data-pane]')];

menu.setAttribute('role', 'listbox');
menu.tabIndex = 0;
for (const row of rows) {
  row.parentElement!.setAttribute('role', 'presentation');
  row.setAttribute('role', 'option');
  row.tabIndex = -1;
}

const fromHash = () => rows.findIndex((r) => `#${r.dataset.name}` === location.hash);
let current = Math.max(0, fromHash());
const pane = () => panes[current];

function place() {
  const box = menu.getBoundingClientRect();
  const r = rows[current].getBoundingClientRect();
  const top = r.top - box.top;
  const left = r.left - box.left;
  inverse.style.clipPath = `inset(${top}px ${box.width - left - r.width}px ${box.height - top - r.height}px ${left}px)`;
  cursor.style.transform = `translate3d(${left}px, ${top + r.height / 2}px, 0)`;
}

function mark() {
  rows.forEach((row, i) => row.setAttribute('aria-selected', String(i === current)));
  menu.setAttribute('aria-activedescendant', rows[current].id);
  panes.forEach((p, i) => p.classList.toggle('is-active', i === current));
  place();
}

let leaving = 0;

function choose(index: number) {
  const next = (index + rows.length) % rows.length;
  if (next === current) return;
  const direction = next > current ? 1 : -1;
  const old = panes[current];
  for (const p of panes) p.classList.remove('enter', 'leaving');
  old.classList.add('leaving');
  clearTimeout(leaving);
  leaving = window.setTimeout(() => old.classList.remove('leaving'), 450);
  current = next;
  pane().classList.remove('enter');
  pane().style.setProperty('--from', `${direction * 24}px`);
  void pane().offsetWidth; // restart the dissolve
  pane().classList.add('enter');
  mark();
  status.textContent = `${rows[current].dataset.name} selected`;
  history.replaceState(history.state, '', current ? `#${rows[current].dataset.name}` : location.pathname);
}

rows.forEach((row, i) => {
  row.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (i === current) return; // a second press opens the cartridge's page
    e.preventDefault();
    choose(i);
    menu.focus({ preventScroll: true });
  });
});

// Pressing Download: the button goes down and the row blinks twice.
function once(el: Element, name: string) {
  el.classList.remove(name);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(name);
  el.addEventListener('animationend', () => el.classList.remove(name), { once: true });
}
for (const p of panes) {
  const button = p.querySelector<HTMLElement>('[data-download]')!;
  button.addEventListener('click', () => {
    once(button, 'pressed');
    once(inverse.querySelectorAll('.row')[current], 'blink');
    status.textContent = `Downloading ${rows[current].dataset.name}`;
  });
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
  const target = e.target as HTMLElement;
  if (target.closest('input, textarea, select, [contenteditable]')) return;
  const inMenu = target === menu;
  const idle = target === document.body || target === document.documentElement;
  // The keys steer the menu when it holds focus, or when it is on screen and focus is idle or inside it.
  if (!inMenu && !(scrollY < innerHeight * 0.35 && (idle || select.contains(target)))) return;

  const key = e.key.toLowerCase();
  const sideways = getComputedStyle(menu).display === 'grid';
  const back = key === 'arrowup' || key === 'w' || (sideways && key === 'arrowleft');
  const on = key === 'arrowdown' || key === 's' || (sideways && key === 'arrowright');

  if (back || on) {
    // Without focus on the menu, the ends let the page scroll.
    if (!inMenu && ((back && current === 0) || (on && current === rows.length - 1))) return;
    e.preventDefault();
    choose(current + (on ? 1 : -1));
  } else if (inMenu && (key === 'home' || key === 'end')) {
    e.preventDefault();
    choose(key === 'home' ? 0 : rows.length - 1);
  } else if (!e.repeat && (key === 'a' || (key === 'enter' && (inMenu || idle)))) {
    e.preventDefault();
    pane().querySelector<HTMLAnchorElement>('[data-download]')!.click();
  } else if (!e.repeat && key === 'b') {
    e.preventDefault();
    pane().querySelector<HTMLAnchorElement>('[data-details]')!.click();
  }
});

// The picker drawing: pointing at a line lights its part.
const fit = document.querySelector<HTMLElement>('[data-fit]')!;
for (const a of fit.querySelectorAll<HTMLElement>('[data-show]')) {
  const part = fit.querySelector(`[data-part="${a.dataset.show}"]`)!;
  const show = (on: boolean) => {
    part.classList.toggle('lit', on);
    fit.classList.toggle('pointing', on);
  };
  a.addEventListener('pointerenter', () => show(true));
  a.addEventListener('pointerleave', () => show(false));
  a.addEventListener('focus', () => show(true));
  a.addEventListener('blur', () => show(false));
}

mark();
select.classList.add('ready');
// Glide only after the first placement.
requestAnimationFrame(() => requestAnimationFrame(() => select.classList.add('glide')));
new ResizeObserver(place).observe(menu);
document.fonts.ready.then(place);
addEventListener('hashchange', () => {
  const i = fromHash();
  if (i >= 0) choose(i);
});
// A page restored from the back/forward cache keeps its selection; the bar only needs placing again.
addEventListener('pageshow', place);

export {};
