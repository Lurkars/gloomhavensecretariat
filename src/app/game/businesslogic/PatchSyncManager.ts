import { Game, GameModel } from 'src/app/game/model/Game';
import { gamePatchConfig, plainModel } from 'src/app/game/model/GamePatch';
import { applyPatch, createPatch, PatchOperation } from 'src/app/game/util/patch';

export type PatchKind = 'game' | 'game-undo' | 'game-redo';

export type PendingPatch = {
  seq: number;
  kind: PatchKind;
  base: any;
  update: any;
  patch: PatchOperation[];
  data: Record<string, unknown>;
};

export type PatchMessage = Record<string, unknown> & { type: 'game-patch'; seq: number; payload: PatchOperation[] };

// the server answers larger patches with an error, the whole game is smaller anyway
export const MAX_PATCH_OPERATIONS = 5000;

// Sends changes as JSON Patches built against a mirror of the server's game. Full games from the server are
// rebased with the own patches the server did not answer yet, so the own changes stay on screen until answered.
export class PatchSyncManager {
  game: Game;
  enabled: boolean = false;
  private starting: boolean = false;
  private server: any;
  private optimistic: any;
  private local: any;
  private pending: PendingPatch[] = [];
  private seq: number = 0;

  constructor(game: Game) {
    this.game = game;
  }

  connecting() {
    this.starting = true;
    this.reset();
  }

  disconnected() {
    this.starting = false;
    this.enabled = false;
    this.reset();
  }

  resync() {
    this.reset();
  }

  private reset() {
    this.server = undefined;
    this.optimistic = undefined;
    this.local = undefined;
    this.pending = [];
    this.seq = 0;
  }

  pendingCount(): number {
    return this.pending.length;
  }

  // the first game after connecting tells whether the server applies patches
  start(message: any) {
    if (this.starting) {
      this.starting = false;
      this.enabled = Array.isArray(message.capabilities) && message.capabilities.includes('game-patch');
    }
  }

  // full game from the server: returns the game to show, the server game with the own unanswered patches
  received(payload: GameModel, migrated: boolean = false): GameModel {
    if (!this.enabled) {
      return payload;
    }
    if (migrated) {
      // the server holds older data, the next change sends the whole game
      this.reset();
      return payload;
    }
    this.server = plainModel(payload);
    this.optimistic = this.pending.reduce((model, entry) => {
      try {
        return applyPatch(model, entry.patch);
      } catch {
        // the server rejects this patch too and its answer sends the rebased patch, until then the change stays on screen
        const result = createPatch(entry.base, entry.update, model, gamePatchConfig);
        try {
          return result.conflicts.length ? model : applyPatch(model, result.patch);
        } catch {
          return model;
        }
      }
    }, this.server);
    const model = JSON.parse(JSON.stringify(this.optimistic));
    model.revision = (payload.revision || 0) + this.pending.length;
    return model;
  }

  // the game was applied locally, the next patch is built from here
  applied() {
    if (this.enabled) {
      this.local = plainModel(this.game.toModel());
    }
  }

  // returns undefined if the change has to be sent as whole game
  createMessage(kind: PatchKind, data: Record<string, unknown>, model?: GameModel): PatchMessage | undefined | false {
    if (!this.enabled || !this.server || !this.local) {
      return undefined;
    }
    const update = plainModel(model || this.game.toModel());
    const result = createPatch(this.local, update, this.optimistic, gamePatchConfig);
    if (result.conflicts.length) {
      console.warn('[GHS] Local game differs from server game, sending whole game.', result.conflicts);
      this.reset();
      return undefined;
    }
    if (!result.patch.length) {
      this.local = update;
      return false;
    }
    if (result.patch.length > MAX_PATCH_OPERATIONS) {
      this.reset();
      return undefined;
    }
    return this.add(kind, this.local, update, result.patch, data);
  }

  private add(kind: PatchKind, base: any, update: any, patch: PatchOperation[], data: Record<string, unknown>): PatchMessage {
    this.seq++;
    this.pending.push({ seq: this.seq, kind, base, update, patch, data });
    try {
      this.optimistic = applyPatch(this.optimistic, patch, this.optimistic !== this.server);
    } catch (e) {
      this.reset();
      throw e;
    }
    this.local = update;
    return {
      ...data,
      type: 'game-patch',
      kind: kind,
      seq: this.seq,
      payload: patch,
      gameRevision: this.game.revision,
      revisionOffset: this.game.revisionOffset,
      playSeconds: this.game.playSeconds
    };
  }

  // returns false if the mirror of the server game is out of sync
  acknowledged(seq: number, revision: number): boolean {
    const index = this.pending.findIndex((entry) => entry.seq === seq);
    if (index === -1 || !this.server) {
      return true;
    }
    const [entry] = this.pending.splice(0, index + 1).slice(-1);
    try {
      this.server = applyPatch(this.server, entry.patch, this.server !== this.optimistic);
      this.server.revision = revision;
    } catch {
      this.reset();
      return false;
    }
    this.game.revision = Math.max(this.game.revision, revision + this.pending.length);
    return true;
  }

  rejected(seq: number): PendingPatch | undefined {
    const index = this.pending.findIndex((entry) => entry.seq === seq);
    return index === -1 ? undefined : this.pending.splice(0, index + 1).pop();
  }

  // tries to apply a rejected change again onto the current server game, returns the message to send if anything is left
  // to send, or undefined if the change conflicts
  rebase(entry: PendingPatch): { model: GameModel; message: PatchMessage | undefined } | undefined {
    if (!this.enabled || !this.optimistic) {
      return undefined;
    }
    const result = createPatch(entry.base, entry.update, this.optimistic, gamePatchConfig);
    if (result.conflicts.length) {
      return undefined;
    }
    if (!result.patch.length) {
      // another client made the same change
      return { model: JSON.parse(JSON.stringify(this.optimistic)), message: undefined };
    }
    const model = applyPatch(this.optimistic, result.patch);
    model.revision = (this.server.revision || 0) + this.pending.length + 1;
    const message = this.add(entry.kind, entry.base, model, result.patch, entry.data);
    return { model, message };
  }
}
