/*
 * The family's buttons above the server list: one small stack under Discord's home button, shared by the plugins that
 * have one, always in the same order whichever started first.
 */

const RAIL_CSS = `.cm-rail{display:flex;flex-direction:column;align-items:flex-start;gap:8px;width:100%;box-sizing:border-box;margin:8px 0}
.cm-rail-btn{display:flex;flex:0 0 auto;align-items:center;justify-content:center;box-sizing:border-box;margin:0;padding:0;border:0;border-radius:12px;cursor:pointer;transition:border-radius .15s,filter .15s,scale .1s}
.cm-rail-btn:hover{border-radius:16px;filter:brightness(1.12)}
.cm-rail-btn:active{scale:.94}
.cm-rail-btn svg{display:block;border-radius:inherit}`;

/** Makes the buttons exactly as big as Discord's home icon, and puts them straight under it. */
function alignRail(rail, icon) {
  const want = icon.getBoundingClientRect();
  const have = rail.getBoundingClientRect();
  if (!want.width || !have.width) return;
  // a stack left over from an older version keeps its old styling: bring it up to date
  const style = rail.querySelector(':scope > style');
  if (style && style.textContent !== RAIL_CSS) style.textContent = RAIL_CSS;
  // its own padding is part of where it is now: measured from the stack's left edge
  const left = `${Math.max(0, Math.round(want.left - have.left))}px`;
  if (rail.style.paddingLeft !== left) rail.style.paddingLeft = left;
  for (const b of rail.querySelectorAll(':scope > .cm-rail-btn')) {
    b.style.width = `${Math.round(want.width)}px`;
    b.style.height = `${Math.round(want.height)}px`;
  }
  // eight pixels under the icon, whatever room Discord's own list leaves around it
  const tops = [...rail.querySelectorAll(':scope > .cm-rail-btn')].map((x) => x.getBoundingClientRect().top);
  const off = tops.length ? Math.round(want.bottom + 8 - Math.min(...tops)) : 0;
  if (Math.abs(off) > 1) rail.style.marginTop = `${(Number.parseFloat(getComputedStyle(rail).marginTop) || 0) + off}px`;
}

/** Puts a button in the stack (making the stack under the home button when needed); true when it is there. */
function addToRail(button, order) {
  const icon = document.querySelector('[data-list-item-id="guildsnav___home"]');
  const home = icon?.closest('[class*="listItem"]');
  if (!home?.parentElement) return false;
  let rail = home.parentElement.querySelector(':scope > .cm-rail');
  if (!rail) {
    rail = document.createElement('div');
    rail.className = 'cm-rail';
    const style = document.createElement('style');
    style.textContent = RAIL_CSS;
    rail.append(style);
    home.after(rail);
  }
  if (!rail.contains(button)) {
    button.classList.add('cm-rail-btn');
    button.style.order = String(order);
    rail.append(button);
  }
  alignRail(rail, icon);
  return true;
}

/** Takes this plugin's button out; the stack goes with the last one. */
function removeFromRail(selector) {
  for (const button of document.querySelectorAll(`.cm-rail > ${selector}`)) button.remove();
  for (const rail of document.querySelectorAll('.cm-rail')) if (!rail.querySelector('.cm-rail-btn')) rail.remove();
}
