import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function translations(language) {
  const file = new URL(`../src/locales/${language}.json`, import.meta.url);
  return JSON.parse(readFileSync(file, 'utf8'));
}

function checkMessages(source, target, path = '') {
  for (const [key, value] of Object.entries(source)) {
    const name = path + key;
    assert.ok(Object.hasOwn(target, key), `Missing ${name}`);
    if (typeof value === 'object') {
      checkMessages(value, target[key], name + '.');
      continue;
    }
    const placeholders = /{{[^}]+}}/g;
    assert.ok(target[key].trim(), `Empty ${name}`);
    assert.deepEqual(
      target[key].match(placeholders)?.sort(),
      value.match(placeholders)?.sort(),
      name,
    );
  }
}

const english = translations('en');
for (const language of ['en', 'de', 'et', 'uk']) {
  test(`${language} has all messages, placeholders and plural forms`, () => {
    const messages = translations(language);
    checkMessages(english, messages);
    for (const form of new Intl.PluralRules(language).resolvedOptions().pluralCategories) {
      assert.match(messages.friends[`connected_${form}`], /{{count}}/);
      assert.match(messages.chat[`unreadCount_${form}`], /{{count}}/);
    }
  });
}
