import test from 'node:test';
import assert from 'node:assert/strict';
import { mergePresence } from '../src/store/presenceStore.js';

test('a late snapshot cannot overwrite a newer presence event', () => {
  const live = mergePresence({}, [{ user_id: 42, online: false, version: 2 }]);
  const result = mergePresence(live, [
    { user_id: 42, online: true, version: 1 },
  ]);
  assert.equal(result['42'].online, false);
  assert.equal(result['42'].version, 2);
});

test('a newer status replaces the previous status without changing other users', () => {
  const current = mergePresence({}, [
    { user_id: 1, online: true, version: 1 },
    { user_id: 2, online: false, version: 0 },
  ]);
  const result = mergePresence(current, [
    { user_id: 1, online: false, version: 2 },
  ]);
  assert.equal(result['1'].online, false);
  assert.equal(result['2'].online, false);
  assert.equal(current['1'].online, true);
});
