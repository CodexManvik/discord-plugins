/*
 * The family's buttons above the server list: one small stack under Discord's home button, shared by the plugins that
 * have one, always in the same order whichever started first.
 */

const RAIL_CSS = `.cm-rail{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%;margin:0 0 8px}
.cm-rail-btn{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:48px;height:28px;margin:0;padding:0;border:0;border-radius:8px;font:700 10px/1 var(--font-primary,sans-serif);white-space:nowrap;cursor:pointer;transition:filter .15s,scale .1s}
.cm-rail-btn:hover{filter:brightness(1.12)}
.cm-rail-btn:active{scale:.95}`;

/** Puts a button in the stack (making the stack under the home button when needed); true when it is there. */
function addToRail(button, order) {
  const home = document.querySelector('[data-list-item-id="guildsnav___home"]')?.closest('[class*="listItem"]');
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
  return true;
}

/** Takes this plugin's button out; the stack goes with the last one. */
function removeFromRail(selector) {
  for (const button of document.querySelectorAll(`.cm-rail > ${selector}`)) button.remove();
  for (const rail of document.querySelectorAll('.cm-rail')) if (!rail.querySelector('.cm-rail-btn')) rail.remove();
}
