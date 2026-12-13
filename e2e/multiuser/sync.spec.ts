import { expect, test } from '@playwright/test';
import {
  BRUTE,
  Client,
  conditions,
  crossing,
  expectSynced,
  health,
  party,
  serverGame,
  serverSnapshot,
  settle,
  SPELLWEAVER,
  standeeHealth
} from './harness';

// Each test plays one interleaving of real clients against a real ghs-server. The gates of the harness
// decide when the server and each client see which message, so races at the table happen the same way on every run.
// Players change the game through the UI, commands only set up the game quickly.

test('changes one after another reach every client', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;

  await a.damage('Brute', 2);
  await settle(a, b);
  await b.damage('Spellweaver', 3);
  await settle(a, b);

  const server = await expectSynced(code, a, b);
  expect(health(server, 'brute')).toBe(health(start, 'brute')! - 2);
  expect(health(server, 'spellweaver')).toBe(health(start, 'spellweaver')! - 3);
  expect(a.sent().map((message) => message.type)).toContain('game-patch');
});

test('crossing changes of different characters both survive', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;

  await crossing(
    a,
    b,
    () => a.damage('Brute', 2),
    () => b.damage('Spellweaver', 3)
  );

  const server = await expectSynced(code, a, b);
  expect(health(server, 'brute'), "A's damage to the Brute").toBe(health(start, 'brute')! - 2);
  expect(health(server, 'spellweaver'), "B's damage to the Spellweaver").toBe(health(start, 'spellweaver')! - 3);
  expect(await a.serverError()).toBe('');
  expect(await b.serverError()).toBe('');
});

test('crossing conditions on the same character both survive', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;

  await crossing(
    a,
    b,
    () => a.condition('Brute', 0),
    () => b.condition('Brute', 1)
  );

  const server = await expectSynced(code, a, b);
  expect(conditions(server, 'brute').length).toBe(conditions(start, 'brute').length + 2);
});

test("a quick double change does not erase another player's change", async ({ browser }) => {
  const { code, clients, start } = await party(browser, ['A', 'B', 'C']);
  const [a, b, c] = clients;

  c.holdIncoming();
  await crossing(
    a,
    b,
    () => a.damage('Brute', 2),
    async () => {
      await b.damage('Spellweaver', 1);
      await b.damage('Spellweaver', 1);
    }
  );
  await c.releaseIncoming();
  await settle(a, b, c);

  const server = await expectSynced(code, a, b, c);
  expect(health(server, 'brute'), "A's damage to the Brute").toBe(health(start, 'brute')! - 2);
  expect(health(server, 'spellweaver'), "B's damage to the Spellweaver").toBe(health(start, 'spellweaver')! - 2);
});

test('crossing changes of the same value: the second is rejected and shown', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;

  await crossing(
    a,
    b,
    () => a.damage('Brute', 2),
    () => b.damage('Brute', 3)
  );

  const server = await expectSynced(code, a, b);
  expect(health(server, 'brute'), "only A's damage").toBe(health(start, 'brute')! - 2);
  expect(b.received('game').some((message) => message['rejected'])).toBe(true);
  expect(await a.serverError()).toBe('');
  expect(await b.serverError()).toBe('server.rejected');
});

test('a change made while another player undoes survives the undo', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;
  await a.damage('Brute', 2);
  await settle(a, b);

  await crossing(
    a,
    b,
    () => a.undo(),
    () => b.damage('Spellweaver', 3)
  );

  const server = await expectSynced(code, a, b);
  expect(health(server, 'brute'), "A's undo restored the Brute").toBe(health(start, 'brute'));
  expect(health(server, 'spellweaver'), "B's damage to the Spellweaver").toBe(health(start, 'spellweaver')! - 3);
});

test('two players undoing at the same moment undo one change', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;
  await b.damage('Spellweaver', 1);
  await settle(a, b);
  await a.damage('Brute', 2);
  await settle(a, b);

  await crossing(
    a,
    b,
    () => a.undo(),
    () => b.undo()
  );

  const server = await expectSynced(code, a, b);
  expect(health(server, 'brute'), 'the Brute change is undone').toBe(health(start, 'brute'));
  expect(health(server, 'spellweaver'), 'the change before stays').toBe(health(start, 'spellweaver')! - 1);
  expect(await b.serverError()).toBe('');
});

test("undo waits a moment after another player's change, until the player could see it", async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;
  await a.damage('Brute', 2);
  await settle(a, b);
  await a.page.locator('ghs-header .menu-button').click();
  const undo = a.page.locator('ghs-main-menu .state.undo');
  await expect(undo).not.toHaveClass(/ghs-lock/);

  // A is about to undo the damage to the Brute, when B's change arrives
  a.holdIncoming();
  await b.damage('Spellweaver', 3);
  await b.flush();
  await a.releaseIncoming();
  const sent = a.sentUpdates();
  await undo.click({ force: true });
  await a.page.keyboard.press('Control+z');
  await a.page.waitForTimeout(100);
  expect(a.sentUpdates(), 'the undo is held back').toBe(sent);
  await expect(undo).toHaveClass(/ghs-lock/);

  await expect(undo, 'free again').not.toHaveClass(/ghs-lock/, { timeout: 2_000 });
  await expect(undo, "undo now shows B's change").toContainText('-3');
  await a.undo();
  await settle(a, b);

  const server = await expectSynced(code, a, b);
  expect(health(server, 'spellweaver'), "B's change is undone").toBe(health(start, 'spellweaver'));
  expect(health(server, 'brute'), "A's change stays").toBe(health(start, 'brute')! - 2);
});

test('a new round crossing a damage change keeps both', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;
  await a.act('figure.initiative', BRUTE, 10);
  await a.act('figure.initiative', SPELLWEAVER, 20);
  await settle(a, b);

  await crossing(
    a,
    b,
    () => a.next(),
    () => b.damage('Spellweaver', 3)
  );

  const server = await expectSynced(code, a, b);
  expect(health(server, 'spellweaver'), "B's damage to the Spellweaver").toBe(health(start, 'spellweaver')! - 3);
  expect((await serverGame(code)).state, "A's new round").toBe('next');
  expect(await b.serverError()).toBe('');
});

test('crossing draws of the same modifier deck draw one card', async ({ browser }) => {
  const { code, clients } = await party(browser);
  const [a, b] = clients;
  await a.act('figure.initiative', BRUTE, 10);
  await a.act('figure.initiative', SPELLWEAVER, 20);
  await settle(a, b);
  await a.next();
  // the first draw only reveals the deck of the active character
  await a.drawModifier();
  await settle(a, b);
  const active = (await serverGame(code)).characters.find((character: any) => character.active).name;
  const deck = (game: any) => game.characters.find((character: any) => character.name === active).attackModifierDeck;
  const before = deck(await serverGame(code)).current;

  await crossing(
    a,
    b,
    () => a.drawModifier(),
    () => b.drawModifier()
  );

  await expectSynced(code, a, b);
  const server = deck(await serverGame(code));
  expect(server.current, 'one card drawn').toBe(before + 1);
  expect(deck(await a.game())).toEqual(server);
  expect(deck(await b.game())).toEqual(server);
  // both drew the same next card, so B's rejected draw is already on the table and not shown as lost
  expect(b.received('game').some((message) => message['rejected'])).toBe(true);
  expect(await b.serverError()).toBe('');
});

test('crossing commands: damage to different standees of the same monster both survives', async ({ browser }) => {
  const { code, clients } = await party(browser);
  const [a, b] = clients;
  await a.act('monster.add', 'gh', 'bandit-guard', 1);
  await a.act('monster.entity.add', 'gh-bandit-guard', 1, 'normal', 2);
  await a.act('monster.entity.add', 'gh-bandit-guard', 2, 'normal', 3);
  await settle(a, b);
  const start = await serverSnapshot(code);

  await crossing(
    a,
    b,
    () => a.act('entity.hp', 'gh-bandit-guard', 1, -1),
    () => b.act('entity.hp', 'gh-bandit-guard', 2, -2)
  );

  const server = await expectSynced(code, a, b);
  expect(standeeHealth(server, 'bandit-guard', 1), "A's damage to standee 1").toBe(standeeHealth(start, 'bandit-guard', 1)! - 1);
  expect(standeeHealth(server, 'bandit-guard', 2), "B's damage to standee 2").toBe(standeeHealth(start, 'bandit-guard', 2)! - 2);
});

test('a change without permission is rejected once and not sent again', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;
  const restricted = code + '-spellweaver';
  await a.page.evaluate(
    (restricted) =>
      (window as any).gameManager.serverSyncManager.sendPermissions(restricted, {
        character: [{ edition: 'gh', name: 'spellweaver' }]
      }),
    restricted
  );
  await a.flush();
  const c = await Client.open(browser, 'C', restricted);

  await c.damage('Spellweaver', 3);
  // the UI of C does not offer changes of the Brute, a command (or an outdated UI) still can
  await c.act('character.hp', BRUTE, -2);
  await settle(a, b, c);

  const server = await expectSynced(code, a, b, c);
  expect(health(server, 'spellweaver'), "C's permitted damage to the Spellweaver").toBe(health(start, 'spellweaver')! - 3);
  expect(health(server, 'brute'), 'the Brute is not changed').toBe(health(start, 'brute'));
  expect(c.sent().length, 'no retries').toBe(2);
});

test('a change that never reached the server is kept as backup after reconnecting', async ({ browser }) => {
  const { code, clients, start } = await party(browser);
  const [a, b] = clients;

  a.holdOutgoing();
  await a.damage('Brute', 2);
  await b.damage('Spellweaver', 3);
  await settle(b);
  await a.processed();
  await a.reconnect();
  await settle(a, b);

  const server = await serverSnapshot(code);
  expect(await a.snapshot(), 'A shows the server game').toEqual(server);
  expect(await b.snapshot(), 'B shows the server game').toEqual(server);
  expect(health(server, 'spellweaver'), "B's damage to the Spellweaver").toBe(health(start, 'spellweaver')! - 3);
  expect(health(server, 'brute'), "A's lost change").toBe(health(start, 'brute'));
  expect(a.backups.length, "A's lost change went to a backup").toBe(1);
});
