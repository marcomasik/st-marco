import type { Page } from '@playwright/test';

/** Same key as SKIN_KEY in src/skins/preferences.ts. */
export const SKIN_KEY = 'stmarco:skin:v1';

/**
 * Opens every page of this test in the given skin. Set before the app starts on each
 * navigation, so a test that clears localStorage keeps its skin.
 */
export async function useSkin(page: Page, skin: 'winamp' | 'island') {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    SKIN_KEY,
    skin,
  ] as const);
}
