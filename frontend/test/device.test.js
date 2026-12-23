import test from 'node:test';
import assert from 'node:assert/strict';
import { installSteps, layoutFor, nextView } from '../src/lib/device.js';

test('layout follows the screen width', () => {
  assert.deepEqual([390, 820, 1366].map(layoutFor), ['phone', 'tablet', 'computer']);
});

test('view button offers the view that is not on screen', () => {
  assert.equal(nextView('auto', 1366, false).mode, 'mobile');
  assert.equal(nextView('auto', 390, true).mode, 'desktop');
  assert.equal(nextView('desktop', 1280, true).mode, 'auto');
  assert.equal(nextView('auto', 600, false), null); // a narrow window on a computer
});

test('install help matches the device', () => {
  const has = (ua, text, touch) => assert.match(installSteps(ua, touch).join(' '), text);
  has('iPhone Safari', /Add to Home Screen/);
  has('Macintosh Safari', /Add to Home Screen/, 5); // iPad
  has('Macintosh Safari', /Add to Dock/, 0);
  has('Android Chrome', /Install app/);
  has('Windows Firefox', /Chrome or Edge/);
  has('Windows Chrome', /address bar/);
});
