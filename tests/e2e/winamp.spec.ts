import { expect, test, type Page } from '@playwright/test';
import { SKIN_KEY, useSkin } from './skins';
import { contextFor, VIEWPORTS } from './viewports';

// The winamp skin (the default): layout rules, the skin switch, its controls and the
// visualizer. Audio behaviour in general is covered by playback.spec.ts.

async function audioState(page: Page) {
  return page.evaluate(() => {
    const audio = document.querySelector('audio');
    return {
      count: document.querySelectorAll('audio').length,
      paused: audio?.paused ?? true,
      currentTime: audio?.currentTime ?? 0,
    };
  });
}

async function waitUntilPlaying(page: Page, after = 0) {
  await expect
    .poll(async () => {
      const state = await audioState(page);
      return !state.paused && state.currentTime > after;
    })
    .toBe(true);
}

/** Lit pixels on a canvas (anything not fully transparent or black). */
async function litPixels(page: Page, selector: string) {
  return page.evaluate((css) => {
    const canvas = document.querySelector<HTMLCanvasElement>(css);
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return -1;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let lit = 0;
    for (let i = 0; i < data.length; i += 4) {
      if ((data[i + 3] ?? 0) > 0 && (data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0) > 60)
        lit++;
    }
    return lit;
  }, selector);
}

for (const viewport of VIEWPORTS) {
  test.describe(`winamp ${viewport.name}px`, () => {
    test.use(contextFor(viewport));

    for (const path of ['/', '/mix/sandbar-sunset-session', '/nowhere']) {
      test(`layout rules on ${path}`, async ({ page }) => {
        await useSkin(page, 'winamp');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(path);
        await page.evaluate(() => {
          // Every window open, so all of them are checked.
          localStorage.setItem('stmarco:winamp:v1', '{"visOpen":true,"playlistOpen":true}');
        });
        await page.reload();
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);

        await expect(page.locator('.winamp')).toBeVisible();
        await expect(page.locator('.scene')).toHaveCount(0);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);

        const small = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('a[href], button, input')]
            .map((el) => {
              const box = el.getBoundingClientRect();
              const name = el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30);
              return { name, width: Math.round(box.width), height: Math.round(box.height) };
            })
            .filter(({ width, height }) => width > 0 && (width < 44 || height < 44)),
        );
        expect(small, 'controls smaller than 44px').toEqual([]);

        // Windows never overlap each other.
        const overlaps = await page.evaluate(() => {
          const boxes = [...document.querySelectorAll('.winamp-window')].map((el) =>
            el.getBoundingClientRect(),
          );
          let count = 0;
          boxes.forEach((a, i) =>
            boxes.slice(i + 1).forEach((b) => {
              const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (x > 2 && y > 2) count++;
            }),
          );
          return count;
        });
        expect(overlaps).toBe(0);
      });
    }
  });
}

test('winamp is the default skin; the switch swaps skins without stopping the music', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('.winamp')).toBeVisible();

  await page.getByRole('button', { name: 'Play Low Tide Disco' }).click();
  await waitUntilPlaying(page, 0.3);

  await page.getByRole('button', { name: 'Island', exact: true }).click();
  await expect(page.locator('.scene')).toBeVisible();
  await expect(page.locator('.winamp')).toHaveCount(0);
  const after = await audioState(page);
  expect(after).toMatchObject({ count: 1, paused: false });
  expect(await page.evaluate((key) => localStorage.getItem(key), SKIN_KEY)).toBe('island');

  await page.reload();
  await expect(page.locator('.scene')).toBeVisible();

  await page.getByRole('button', { name: 'Winamp', exact: true }).click();
  await expect(page.locator('.winamp')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Winamp', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test.describe('winamp controls', () => {
  test.beforeEach(async ({ page }) => {
    await useSkin(page, 'winamp');
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('playlist rows play and open the mix info; stop goes back to the start', async ({
    page,
  }) => {
    await page.getByRole('link', { name: /Frigate Birds at Dawn/ }).click();
    await expect(page).toHaveURL(/\/mix\/frigate-birds-at-dawn$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frigate Birds at Dawn');

    await page.getByRole('button', { name: /^Play from 11:30/ }).click();
    await waitUntilPlaying(page, 690);
    await expect(page.locator('.winamp-tracks__item.is-current')).toContainText('11:30');

    await page.getByRole('button', { name: 'Pause', exact: true }).first().click();
    await expect.poll(async () => (await audioState(page)).paused).toBe(true);
    await expect(page.locator('.winamp-player__clock')).toHaveClass(/is-blinking/);

    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await expect.poll(async () => (await audioState(page)).currentTime).toBeLessThan(1);

    await page.getByRole('button', { name: 'Next mix' }).click();
    await waitUntilPlaying(page);
    await expect(page.locator('.winamp-playlist__item.is-current')).toContainText(
      'Sandbar Sunset Session',
    );

    await page.getByRole('button', { name: 'Close mix info' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('the clock switches to the remaining time', async ({ page }) => {
    await page.getByRole('button', { name: 'Play Low Tide Disco' }).click();
    await waitUntilPlaying(page, 0.3);
    await page.getByRole('button', { name: /^Elapsed/ }).click();
    await expect(page.getByRole('button', { name: /^Remaining/ })).toBeVisible();
  });

  test('the visualizers load the spectrum and draw while playing', async ({ page }) => {
    const spectrum = page.waitForResponse((response) => response.url().endsWith('.spectrum'));
    await page.getByRole('button', { name: 'Play Low Tide Disco' }).click();
    expect((await spectrum).status()).toBe(200);
    await waitUntilPlaying(page, 0.5);

    await expect.poll(() => litPixels(page, '.mini-vis__canvas')).toBeGreaterThan(10);
    await expect.poll(() => litPixels(page, '.winamp-vis__canvas')).toBeGreaterThan(100);

    // A tap moves the small one to the oscilloscope, and the big one to its next preset.
    await page.locator('.mini-vis').click();
    await expect(page.locator('.mini-vis')).toHaveClass(/is-scope/);
    await page.getByRole('button', { name: /^Next preset/ }).click();
    await expect(page.locator('.winamp-vis')).toContainText('VIS: LAGOON');

    // Full screen covers the page; Escape leaves it.
    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect(page.locator('.winamp-vis')).toHaveClass(/is-max/);
    await page.keyboard.press('Escape');
    await expect(page.locator('.winamp-vis')).not.toHaveClass(/is-max/);
  });

  test('the playlist and visualizer windows close and reopen', async ({ page }) => {
    await page.getByRole('button', { name: 'Close playlist' }).click();
    await expect(page.locator('.winamp-playlist')).toHaveCount(0);
    await page.getByRole('button', { name: 'Playlist window' }).click();
    await expect(page.locator('.winamp-playlist')).toBeVisible();

    await page.getByRole('button', { name: 'Close visualizer' }).click();
    await expect(page.locator('.winamp-vis')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.winamp-vis')).toHaveCount(0);
    await page.getByRole('button', { name: 'Visualizer window' }).click();
    await expect(page.locator('.winamp-vis')).toBeVisible();
  });
});
