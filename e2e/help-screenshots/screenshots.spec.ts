import { Locator, Page, test } from '@playwright/test';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

const OUT = resolve(__dirname, '../../src/assets/images/help');

// written after all tests: a changed asset makes the dev server reload the page
const images = new Map<string, Buffer>();

test.afterAll(() => images.forEach((image, name) => writeFileSync(resolve(OUT, name + '.webp'), image)));

const run = async function (page: Page, id: string, ...parameters: (string | number | boolean)[]) {
  await page.evaluate(([id, parameters]) => (window as any).commandManager.execute(id, false, ...parameters), [id, parameters] as const);
};

const open = async function (page: Page, url: string) {
  // the local dev defaults (server, edition data) must not show up in the pictures
  await page.context().route('**/ghs-settings-default.json', (route) => route.fulfill({ status: 404 }));
  await page.goto(url);
  await page.waitForFunction(() => (window as any).gameManager?.stateManager?.ready === true, undefined, { timeout: 120_000 });
};

const start = async function (page: Page, edition: string) {
  await open(page, '/');
  await page.evaluate(() => {
    const settings = (window as any).settingsManager.settings;
    Object.assign(settings, {
      animations: false,
      helpIcons: false,
      hints: true,
      tooltips: false,
      battleGoals: true,
      characterItems: true,
      scenarioStats: true
    });
  });
  await run(page, 'game.edition', edition);
  await run(page, 'campaign.start', edition, 1);
};

const settle = async function (page: Page) {
  await page.waitForTimeout(800);
};

const dialog = function (page: Page): Locator {
  return page.locator('.cdk-overlay-pane:has(.cdk-dialog-container)').last();
};

const close = async function (page: Page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
};

// stored as webp, encoded by the browser
const capture = async function (page: Page, name: string, target?: Locator) {
  await settle(page);
  const png = await (target ? target.screenshot({ animations: 'disabled' }) : page.screenshot({ animations: 'disabled' }));
  const webp = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.85).split(',')[1];
  }, png.toString('base64'));
  images.set(name, Buffer.from(webp, 'base64'));
};

test('gloomhaven', async ({ page }) => {
  await open(page, '/');
  await page.evaluate(() => ((window as any).settingsManager.settings.animations = false));
  await page.setViewportSize({ width: 1280, height: 1200 });
  await capture(page, 'welcome');
  await page.setViewportSize({ width: 1280, height: 900 });

  await start(page, 'gh');
  for (const [number, name] of [
    [1, 'brute'],
    [2, 'spellweaver'],
    [3, 'tinkerer']
  ] as const) {
    await run(page, 'character.add', 'gh', name, 1, 100 + number);
  }
  await run(page, 'scenario.set', 'gh', '1', 42);
  await run(page, 'character.initiative', 1, 15);
  await run(page, 'character.initiative', 2, 30);

  await page.locator('ghs-character').nth(2).locator('ghs-character-initiative img').first().click();
  await capture(page, 'initiative', dialog(page));
  await close(page);
  await run(page, 'character.initiative', 3, 62);

  // only offered before the first round
  await page.locator('ghs-character').first().locator('.battlegoals-button').click();
  await capture(page, 'battle-goals', dialog(page));
  await close(page);

  await run(page, 'round.state', 7);
  await run(page, 'character.hp', 1, -3);
  await run(page, 'character.xp', 1, 2);
  await run(page, 'character.loot', 2, 1);
  await run(page, 'element.state', 'fire', 'strong');
  await run(page, 'entity.hp', 'gh-bandit-guard', 2, -4);
  await run(page, 'entity.condition', 'gh-bandit-guard', 2, 'poison', true);
  await run(page, 'entity.condition', 'gh-bandit-guard', 4, 'immobilize', true);
  // a click as last step, so the main menu shows a regular undo label
  await page.locator('ghs-footer ghs-attackmodifier-deck .am').first().click();
  await capture(page, 'screen');
  await capture(page, 'character', page.locator('ghs-character').first());
  await capture(page, 'monster', page.locator('ghs-monster').first());

  await page.locator('ghs-character').first().locator('.character-name, .name').first().click();
  await capture(page, 'entity-menu', dialog(page));
  await close(page);

  await page.locator('ghs-footer ghs-attackmodifier-deck .settings').first().click();
  await capture(page, 'am-deck', dialog(page));
  await close(page);

  await page.locator('ghs-footer ghs-scenario .name').first().click();
  await capture(page, 'scenario-dialog', dialog(page));
  await close(page);

  await page.locator('ghs-character').first().locator('.character-sheet-button').click();
  await capture(page, 'character-sheet', dialog(page));
  await close(page);

  await page.locator('ghs-header .menu-button').click();
  await capture(page, 'menu', dialog(page));
  await dialog(page).getByText('Settings', { exact: true }).first().click();
  await capture(page, 'settings', dialog(page));
  await close(page);

  await page.locator('ghs-header ghs-party-sheet').click();
  await capture(page, 'party-sheet', dialog(page));
  await close(page);

  await page.locator('ghs-monster ghs-monster-ability-card').first().click();
  await capture(page, 'monster-abilities', dialog(page));
  await close(page);

  await page.locator('ghs-footer .entities-menu').first().click();
  await capture(page, 'entities-menu', dialog(page));
  await close(page);

  await page.locator('ghs-footer ghs-level .values').first().click();
  await capture(page, 'level', dialog(page));
  await close(page);

  await page.locator('ghs-character').first().locator('.items-button').click();
  await capture(page, 'items', dialog(page));
  await close(page);

  await run(page, 'summon.add', 3, 'decoy', 9);
  await capture(page, 'summons', page.locator('ghs-character').nth(2));

  await page.evaluate(() => (window as any).settingsManager.set('characterAbilityCards', true));
  await settle(page);
  await page.locator('ghs-character').first().locator('.hand-size').dblclick();
  await capture(page, 'ability-cards', dialog(page));
  await close(page);

  await page.locator('ghs-header .menu-button').click();
  await dialog(page).getByText('Connect to Server', { exact: true }).click();
  await capture(page, 'server', dialog(page));
  await close(page);

  await page.locator('ghs-footer ghs-scenario .name').first().click();
  await dialog(page).getByText('Success', { exact: true }).click();
  await capture(page, 'scenario-summary', dialog(page));
  await dialog(page).locator('a.cancel').click();
  await settle(page);

  // with scenario 1 done, map and chart only show scenarios 1 and 2
  await run(page, 'party.scenario.success', 'gh', '1');
  await page.keyboard.press('g');
  await page.locator('.world-map .scenario').first().waitFor();
  await page.waitForLoadState('networkidle');
  await capture(page, 'world-map');
  await page.locator('.world-map .scenario').first().click();
  await capture(page, 'scenario-popup', dialog(page));
  await close(page);
  await page.keyboard.press('c');
  await page.locator('ghs-scenario-chart svg').first().waitFor();
  await capture(page, 'flow-chart');
  await close(page);

  const phone = await page.context().newPage();
  await phone.setViewportSize({ width: 390, height: 760 });
  await open(phone, '/initiative');
  await capture(phone, 'initiative-page');
});

test('frosthaven', async ({ page }) => {
  await start(page, 'fh');
  await page.evaluate(() => ((window as any).settingsManager.settings.scenarioRules = false));
  for (const [number, name] of [
    [1, 'blinkblade'],
    [2, 'banner-spear'],
    [3, 'boneshaper']
  ] as const) {
    await run(page, 'character.add', 'fh', name, 1, 200 + number);
  }
  await run(page, 'scenario.set', 'fh', '1', 43);
  await run(page, 'character.initiative', 1, 10);
  await run(page, 'character.initiative', 2, 35);
  await run(page, 'character.initiative', 3, 71);
  await run(page, 'round.state', 8);
  await capture(page, 'footer', page.locator('ghs-footer'));

  await page.locator('ghs-header ghs-party-sheet').click();
  await capture(page, 'fh-sheet', dialog(page));
  await capture(page, 'buildings', dialog(page).locator('ghs-party-buildings'));
  await close(page);

  await page.locator('ghs-character').first().locator('.character-sheet-button').click();
  await capture(page, 'fh-character-sheet', dialog(page));
  await close(page);

  // no scenario completed yet, so the map shows no spoilers
  await page.keyboard.press('g');
  await page.locator('.world-map .scenario').first().waitFor();
  await page.waitForLoadState('networkidle');
  await capture(page, 'fh-world-map');
  await close(page);

  // a drawn card goes to the active character
  if (!(await page.evaluate(() => (window as any).gameManager.game.figures.find((figure: any) => figure.name === 'blinkblade').active))) {
    await run(page, 'figure.active', 1, 5);
  }
  await run(page, 'lootDeck.draw', 11);
  if (!(await page.locator('ghs-footer ghs-loot-deck .settings').isVisible())) {
    await page.locator('ghs-footer .numeration:has(img[src*="loot-token"])').click();
  }
  await page.locator('ghs-footer ghs-loot-deck .settings').click();
  await capture(page, 'loot-deck', dialog(page));
  await close(page);
});

test('roleplaying game', async ({ page }) => {
  await start(page, 'rpg');
  await run(page, 'character.add', 'rpg', 'berserker', 1, 301);
  await run(page, 'character.add', 'rpg', 'spellweaver', 1, 302);
  await run(page, 'monster.add', 'rpg', 'bandit-guard', 303);
  await run(page, 'monster.entity.add', 'rpg-bandit-guard', 1, 'normal', 304);
  await run(page, 'monster.entity.add', 'rpg-bandit-guard', 2, 'elite', 305);
  await run(page, 'monster.entity.add', 'rpg-bandit-guard', 3, 'normal', 306);
  await run(page, 'monster.rpgSpeed', 'rpg-bandit-guard', 0);
  // the elite action is the last one and cut off in the picture, so standee 2 gets a regular one
  const regular: number[] = await page.evaluate(() => {
    const manager = (window as any).gameManager;
    const monster = manager.game.figures.find((figure: any) => figure.name === 'bandit-guard');
    return manager.monsterManager
      .rpgActions(monster)
      .map((action: any, index: number) => (action.elite ? -1 : index))
      .filter((index: number) => index > -1);
  });
  await run(page, 'monster.rpgAction', 'rpg-bandit-guard', regular[0], 1, 3);
  await run(page, 'monster.rpgAction', 'rpg-bandit-guard', regular[1], 2);
  await capture(page, 'rpg-monster', page.locator('ghs-monster').first());

  await page.locator('ghs-character').first().locator('.character-sheet-button').click();
  await capture(page, 'rpg-sheet', dialog(page));
  await close(page);
});
