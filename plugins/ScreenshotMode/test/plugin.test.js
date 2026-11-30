const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../ScreenshotMode.plugin.js');

test('every blurred selector only works while the mode is on', () => {
  const css = P.blurCss({});
  const selectors = css.slice(0, css.indexOf('{')).split(',').map((s) => s.trim()).filter(Boolean);
  assert.ok(selectors.length > 10);
  assert.ok(selectors.every((s) => s.startsWith('body.ssm-on ')), selectors.find((s) => !s.startsWith('body.ssm-on ')));
});

test('message text stays readable unless chosen, and switching all off blurs nothing', () => {
  assert.doesNotMatch(P.blurCss({}), /message-content-/);
  assert.match(P.blurCss({ text: true }), /message-content-/);
  assert.equal(P.blurCss(Object.fromEntries(P.PARTS.map(([k]) => [k, false]))), '');
});

test('the shortcut is Ctrl+Alt+B and nothing near it', () => {
  assert.equal(P.isShortcut({ ctrlKey: true, altKey: true, code: 'KeyB', key: 'b' }), true);
  assert.equal(P.isShortcut({ ctrlKey: true, code: 'KeyB', key: 'b' }), false);
  assert.equal(P.isShortcut({ ctrlKey: true, altKey: true, shiftKey: true, code: 'KeyB', key: 'B' }), false);
});
