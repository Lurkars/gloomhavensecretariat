import { Browser, BrowserContext, expect, Page, WebSocketRoute } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { RELEASE_CLIENT_PORT, RELEASE_SERVER_PORT, SERVER_PORT } from './env';

const UPDATES = ['game', 'game-undo', 'game-redo', 'game-patch'];

type Message = { type: string; [key: string]: any };

// release: the released client instead of the current code
export type ClientOptions = { name: string; release?: boolean };

// the current server, or the released one
export type Server = { port: number };
export const CURRENT_SERVER: Server = { port: SERVER_PORT };
export const RELEASED_SERVER: Server = { port: RELEASE_SERVER_PORT };

export type Snapshot = {
  characters: { name: string; health: number; conditions: string[] }[];
  standees: { monster: string; number: number; health: number }[];
};

// one direction of a client's websocket: while held, messages queue up, so a test decides who sees what when
class Gate {
  readonly seen: Message[] = [];
  delivered = 0;
  private held = false;
  private queue: string[] = [];

  constructor(private deliver: (raw: string) => void) {}

  push(raw: string) {
    this.seen.push(JSON.parse(raw));
    if (this.held) {
      this.queue.push(raw);
    } else {
      this.forward(raw);
    }
  }

  hold() {
    this.held = true;
  }

  release() {
    this.held = false;
    this.queue.splice(0).forEach((raw) => this.forward(raw));
  }

  // held messages of a closed connection never arrive
  drop() {
    this.held = false;
    this.queue = [];
  }

  private forward(raw: string) {
    this.delivered++;
    this.deliver(raw);
  }
}

// a real GHS client in its own browser context, connected through gates
export class Client {
  readonly toServer: Gate;
  readonly toClient: Gate;
  private serverSocket: WebSocketRoute | undefined;
  private socket: WebSocketRoute | undefined;
  readonly backups: string[] = [];
  private pongs: (() => void)[] = [];
  private games: (() => void)[] = [];

  private constructor(
    readonly name: string,
    readonly context: BrowserContext,
    readonly page: Page,
    readonly code: string,
    readonly server: Server
  ) {
    this.toServer = new Gate((raw) => this.serverSocket?.send(raw));
    this.toClient = new Gate((raw) => this.socket?.send(raw));
  }

  static async open(browser: Browser, options: ClientOptions | string, code: string, server: Server = CURRENT_SERVER): Promise<Client> {
    const { name, release } = typeof options === 'string' ? { name: options, release: false } : options;
    const context = await browser.newContext({
      serviceWorkers: 'block',
      ...(release ? { baseURL: `http://localhost:${RELEASE_CLIENT_PORT}` } : {})
    });
    const page = await context.newPage();
    const client = new Client(name, context, page, code, server);
    page.on('console', (message) => {
      if (message.text().startsWith('An older revision was loaded')) {
        client.backups.push(message.text());
      }
      if (message.text().startsWith('[GHS]')) {
        console.log(`[${name}] ${message.type()}: ${message.text()}`);
      }
    });
    await page.routeWebSocket(new RegExp(`localhost:${server.port}`), (socket) => {
      client.socket = socket;
      client.serverSocket = socket.connectToServer();
      socket.onMessage((raw) => client.toServer.push(raw.toString()));
      client.serverSocket.onMessage((raw) => {
        const message: Message = JSON.parse(raw.toString());
        // answers to the pings of the harness never reach the page
        if (message.type === 'ping' && client.pongs.length) {
          client.pongs.shift()!();
          return;
        }
        client.toClient.push(JSON.stringify(message));
        if (message.type === 'game') {
          client.games.splice(0).forEach((resolve) => resolve());
        }
      });
    });

    await page.goto('/');
    await page.waitForFunction(() => (window as any).gameManager?.stateManager?.ready === true, undefined, { timeout: 60_000 });
    // counts the server messages the page has handled
    await page.evaluate(() => {
      const w = window as any;
      w.ghsHandled = 0;
      const sync = w.gameManager.serverSyncManager;
      const handle = sync.handleMessage.bind(sync);
      sync.handleMessage = (message: any, ev: any) => {
        try {
          return handle(message, ev);
        } finally {
          w.ghsHandled++;
        }
      };
      w.settingsManager.settings.animations = false;
    });

    const connected = new Promise<void>((resolve) => client.games.push(resolve));
    await page.evaluate(
      ([port, code]) => {
        const w = window as any;
        Object.assign(w.settingsManager.settings, {
          serverUrl: 'localhost',
          serverPort: port,
          serverCode: code,
          serverWss: false,
          serverAutoconnect: true
        });
        w.settingsManager.storeSettings();
        w.gameManager.serverSyncManager.connect();
      },
      [server.port, code] as const
    );
    await connected;
    await client.processed();
    return client;
  }

  // closes the connection like a lost network and connects again, held messages to the server get lost
  async reconnect() {
    this.toServer.drop();
    const connected = new Promise<void>((resolve) => this.games.push(resolve));
    await this.page.evaluate(() => (window as any).gameManager.serverSyncManager.connect());
    await connected;
    await this.processed();
  }

  holdOutgoing() {
    this.toServer.hold();
  }

  // runs a command (the way of server-executed changes), used to set up a game the quick way
  async act(id: string, ...parameters: (string | number | boolean)[]) {
    await this.sending(id, () =>
      this.page.evaluate(([id, parameters]) => (window as any).commandManager.execute(id, false, ...parameters), [id, parameters] as const)
    );
  }

  // changes through the UI like a player: the dialog of a character applies its changes when it closes
  async damage(character: string, value: number) {
    await this.sending(`damage ${character}`, async () => {
      await this.openCharacter(character);
      for (let i = 0; i < value; i++) {
        await this.page.keyboard.press('ArrowLeft');
      }
      await this.closeDialog();
    });
  }

  // index of the condition in the dialog of the character
  async condition(character: string, index: number) {
    await this.sending(`condition ${character}`, async () => {
      await this.openCharacter(character);
      await this.page.locator('ghs-entities-menu-dialog .condition-container span.condition').nth(index).click();
      await this.closeDialog();
    });
  }

  // like a player, waits until undo is free again: it stays locked for a moment after another player's change
  async undo() {
    await expect.poll(() => this.undoLocked(), { message: `${this.name}: undo stays locked`, intervals: [50, 100] }).toBe(false);
    await this.sending('undo', () => this.page.keyboard.press('Control+z'));
  }

  // released clients have no lock
  async undoLocked(): Promise<boolean> {
    return this.page.evaluate(() => !!(window as any).gameManager.stateManager.undoLocked?.());
  }

  // the footer button: draw abilities or next round
  async next() {
    await this.sending('next', () => this.page.keyboard.press('n'));
  }

  // draws a modifier for the active figure
  async drawModifier() {
    await this.sending('draw modifier', () => this.page.keyboard.press('m'));
  }

  private async openCharacter(character: string) {
    await this.page.locator('ghs-character', { hasText: character }).locator('span.name').first().click();
    await expect(this.page.locator('ghs-entities-menu-dialog')).toBeVisible();
  }

  private async closeDialog() {
    await this.page.keyboard.press('Escape');
    await expect(this.page.locator('ghs-entities-menu-dialog')).toHaveCount(0);
    // keyboard shortcuts stay blocked for 250ms after a dialog closed
    await this.page.waitForTimeout(300);
  }

  // waits until the change left the page
  private async sending(what: string, change: () => Promise<unknown>) {
    const before = this.sentUpdates();
    await change();
    await expect.poll(() => this.sentUpdates(), { message: `${this.name}: ${what} sent no update` }).toBeGreaterThan(before);
  }

  sentUpdates(): number {
    return this.sent().length;
  }

  sent(): Message[] {
    return this.toServer.seen.filter((message) => UPDATES.includes(message.type));
  }

  received(type: string): Message[] {
    return this.toClient.seen.filter((message) => message.type === type);
  }

  holdIncoming() {
    this.toClient.hold();
  }

  async releaseIncoming() {
    this.toClient.release();
    await this.processed();
  }

  // resolves once the server handled everything this client sent so far (one socket keeps the order)
  async flush() {
    const pong = new Promise<void>((resolve) => this.pongs.push(resolve));
    this.serverSocket!.send(JSON.stringify({ code: this.code, type: 'ping' }));
    await pong;
  }

  // waits until the page handled every message delivered to it
  async processed() {
    const delivered = this.toClient.delivered;
    await expect
      .poll(() => this.page.evaluate(() => (window as any).ghsHandled as number), {
        message: `${this.name}: messages not handled`,
        intervals: [10, 20, 50, 100]
      })
      .toBeGreaterThanOrEqual(delivered);
  }

  async snapshot(): Promise<Snapshot> {
    return project(await this.game());
  }

  async game(): Promise<any> {
    return this.page.evaluate(() => JSON.parse(JSON.stringify((window as any).gameManager.game.toModel())));
  }

  // the warning shown in the header, e.g. 'server.rejected'
  async serverError(): Promise<string> {
    return this.page.evaluate(() => (window as any).gameManager.serverSyncManager.serverError);
  }
}

// lets every message in flight land: the server handles all sends, every page handles all deliveries
export async function settle(...clients: Client[]) {
  for (let round = 0; round < 5; round++) {
    const sent = clients.map((client) => client.toServer.seen.length);
    for (const client of clients) await client.flush();
    for (const client of clients) await client.flush();
    for (const client of clients) await client.processed();
    if (clients.every((client, index) => client.toServer.seen.length === sent[index])) {
      return;
    }
  }
  throw new Error('clients did not settle');
}

// A and B change something before either sees the change of the other
export async function crossing(a: Client, b: Client, changeA: () => Promise<void>, changeB: () => Promise<void>) {
  a.holdIncoming();
  b.holdIncoming();
  await changeA();
  await a.flush();
  await changeB();
  await b.flush();
  await a.releaseIncoming();
  await b.releaseIncoming();
  await settle(a, b);
}

export async function serverGame(code: string, server: Server = CURRENT_SERVER): Promise<any> {
  const response = await fetch(`http://localhost:${server.port}/game`, { headers: { Authorization: code } });
  expect(response.ok, `GET /game: ${response.status}`).toBeTruthy();
  return response.json();
}

export async function serverSnapshot(code: string, server: Server = CURRENT_SERVER): Promise<Snapshot> {
  return project(await serverGame(code, server));
}

function project(model: any): Snapshot {
  return {
    characters: (model.characters || [])
      .map((character: any) => ({
        name: character.name,
        health: character.health,
        conditions: (character.entityConditions || [])
          .filter((condition: any) => !condition.expired)
          .map((condition: any) => condition.name)
          .sort()
      }))
      .sort((a: any, b: any) => a.name.localeCompare(b.name)),
    standees: (model.monsters || [])
      .flatMap((monster: any) =>
        (monster.entities || []).map((entity: any) => ({ monster: monster.name, number: entity.number, health: entity.health }))
      )
      .sort((a: any, b: any) => a.monster.localeCompare(b.monster) || a.number - b.number)
  };
}

export function health(snapshot: Snapshot, name: string): number | undefined {
  return snapshot.characters.find((character) => character.name === name)?.health;
}

export function conditions(snapshot: Snapshot, name: string): string[] {
  return snapshot.characters.find((character) => character.name === name)?.conditions || [];
}

export function standeeHealth(snapshot: Snapshot, monster: string, number: number): number | undefined {
  return snapshot.standees.find((standee) => standee.monster === monster && standee.number === number)?.health;
}

export const BRUTE = 1;
export const SPELLWEAVER = 2;

// Brute (player 1) and Spellweaver (player 2) on a fresh game code, set up by the first client
export async function party(
  browser: Browser,
  options: (ClientOptions | string)[] = ['A', 'B'],
  server: Server = CURRENT_SERVER
): Promise<{ code: string; clients: Client[]; start: Snapshot }> {
  const code = 'e2e-' + randomUUID();
  const clients = [await Client.open(browser, options[0], code, server)];
  await clients[0].act('character.add', 'gh', 'brute', 1, 1);
  await clients[0].act('character.add', 'gh', 'spellweaver', 1, 2);
  for (const option of options.slice(1)) {
    clients.push(await Client.open(browser, option, code, server));
  }
  await settle(...clients);
  const start = await serverSnapshot(code, server);
  for (const client of clients) {
    expect(await client.snapshot(), `${client.name} starts with the party`).toEqual(start);
  }
  return { code, clients, start };
}

// every client shows what the server has
export async function expectSynced(code: string, ...clients: Client[]): Promise<Snapshot> {
  const server = await serverSnapshot(code, clients[0].server);
  for (const client of clients) {
    expect(await client.snapshot(), `${client.name} matches the server`).toEqual(server);
    expect(client.backups, `${client.name} did not take the server game for an older one`).toEqual([]);
  }
  return server;
}
