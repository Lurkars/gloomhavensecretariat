import { expect, test } from '@playwright/test';
import { CLIENT_RELEASE, CLIENT_RELEASE_PATCHES, SERVER_RELEASE, SERVER_RELEASE_PATCHES } from './env';
import { crossing, expectSynced, health, party, RELEASED_SERVER, settle } from './harness';

// Released clients have to keep working with the current server, current clients with the released server.

test.describe(`released client ${CLIENT_RELEASE} with a current client`, () => {
  test('changes and undos reach each other', async ({ browser }) => {
    const { code, clients, start } = await party(browser, ['A', { name: 'B', release: true }]);
    const [a, b] = clients;

    await a.damage('Brute', 2);
    await settle(a, b);
    await b.damage('Spellweaver', 3);
    await settle(a, b);
    await b.damage('Brute', 1);
    await settle(a, b);
    await b.undo();
    await settle(a, b);

    const server = await expectSynced(code, a, b);
    expect(health(server, 'brute')).toBe(health(start, 'brute')! - 2);
    expect(health(server, 'spellweaver')).toBe(health(start, 'spellweaver')! - 3);
    expect(a.sent().map((message) => message.type)).toContain('game-patch');
    expect(b.sent().map((message) => message.type)).toEqual(
      CLIENT_RELEASE_PATCHES ? ['game-patch', 'game-patch', 'game-patch'] : ['game', 'game', 'game-undo']
    );
  });

  test('a change crossing a whole game of the released client is merged', async ({ browser }) => {
    const { code, clients, start } = await party(browser, ['A', { name: 'B', release: true }]);
    const [a, b] = clients;

    await crossing(
      b,
      a,
      () => b.damage('Spellweaver', 3),
      () => a.damage('Brute', 2)
    );

    const server = await expectSynced(code, a, b);
    expect(health(server, 'brute'), "A's damage to the Brute").toBe(health(start, 'brute')! - 2);
    expect(health(server, 'spellweaver'), "B's damage to the Spellweaver").toBe(health(start, 'spellweaver')! - 3);
  });

  test('a whole game of the released client crossing a change is replaced by the server game', async ({ browser }) => {
    test.skip(CLIENT_RELEASE_PATCHES, 'the released client sends patches');
    const { code, clients, start } = await party(browser, ['A', { name: 'B', release: true }]);
    const [a, b] = clients;

    await crossing(
      a,
      b,
      () => a.damage('Brute', 2),
      () => b.damage('Spellweaver', 3)
    );

    // released clients cannot merge, but no longer keep a game the server dropped
    const server = await expectSynced(code, a, b);
    expect(health(server, 'brute'), "A's damage to the Brute").toBe(health(start, 'brute')! - 2);
    expect(health(server, 'spellweaver'), "B's change is rejected").toBe(health(start, 'spellweaver'));
    expect(b.received('game').some((message) => message['rejected'])).toBe(true);
  });
});

test.describe(`current clients with released server ${SERVER_RELEASE}`, () => {
  test('changes and undos are sent as the released server supports it', async ({ browser }) => {
    const { code, clients, start } = await party(browser, ['A', 'B'], RELEASED_SERVER);
    const [a, b] = clients;

    await a.damage('Brute', 2);
    await settle(a, b);
    await b.damage('Spellweaver', 3);
    await settle(a, b);
    await a.damage('Brute', 1);
    await settle(a, b);
    await b.undo();
    await settle(a, b);

    const server = await expectSynced(code, a, b);
    expect(health(server, 'brute')).toBe(health(start, 'brute')! - 2);
    expect(health(server, 'spellweaver')).toBe(health(start, 'spellweaver')! - 3);
    const types = [...a.sent(), ...b.sent()].map((message) => message.type);
    if (SERVER_RELEASE_PATCHES) {
      expect(types).toContain('game-patch');
    } else {
      expect(types).not.toContain('game-patch');
    }
  });
});
