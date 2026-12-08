import { expect, it } from 'vitest';
import { APP_NAME, RELEASE_STATUS } from '../../src/appInfo';
it('identifies the daily puzzle', () => {
  expect(APP_NAME).toBe('Cryptoquote');
  expect(RELEASE_STATUS).toBe('Daily puzzle');
});
