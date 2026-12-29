import test from 'node:test';
import assert from 'node:assert/strict';
import { preference, preferenceKey, privateLocation, pageFields } from '../lib/consent.ts';

test('no analytics permission by default, invalid choice or blocked storage', () => {
  const existing = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    let value = null;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem(key) {
          assert.equal(key, preferenceKey);
          return value;
        },
      },
    });
    assert.equal(preference(), null);
    value = 'true';
    assert.equal(preference(), null);
    value = 'allow';
    assert.equal(preference(), 'allow');
    value = 'necessary';
    assert.equal(preference(), 'necessary');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw Error('disabled');
      },
    });
    assert.equal(preference(), 'necessary');
  } finally {
    if (existing) Object.defineProperty(globalThis, 'localStorage', existing);
    else delete globalThis.localStorage;
  }
});

test('login and callback URLs do not start analytics', () => {
  for (const path of [
    '/login',
    '/admin',
    '/account',
    '/?code=abc',
    '/#access_token=abc',
    '/?token_hash=x',
    '/#refresh_token=1',
  ]) {
    assert.ok(privateLocation(new URL(path, 'https://example.org')));
  }
  assert.equal(privateLocation(new URL('https://example.org/packages')), false);
});

test('GA4 fields discard search terms, fragments and referrer details', () => {
  const fields = pageFields(
    new URL('https://example.org/rent?q=private&category=tents#private'),
    'https://other.example.org/private',
  );
  assert.equal(fields.page_location, 'https://example.org/rent?category=tents');
  assert.equal(fields.page_referrer, 'https://other.example.org');
  assert.equal(
    pageFields(new URL('https://example.org/?category=a%40b.com'), '').page_location,
    'https://example.org/',
  );
});
