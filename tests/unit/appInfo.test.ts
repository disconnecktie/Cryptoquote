import { expect, it } from 'vitest';
import { APP_NAME, RELEASE_STATUS, APP_VERSION } from '../../src/appInfo';
it('identifies the daily puzzle', () => {
  expect(APP_VERSION).toBe('1.0.3');
  expect(APP_NAME).toBe('Cryptoquote');
  expect(RELEASE_STATUS).toBe('Daily puzzle');
});
