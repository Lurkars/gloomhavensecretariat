import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Game } from 'src/app/game/model/Game';

type BrowserHistoryState = { ghsUndo: number; ghsTitle: string };

export class BrowserHistoryManager {
  game: Game;
  attached: boolean = false;
  position: number | undefined;
  defaultTitle: string = '';
  labelText: (key: string, args: string[]) => string = (key) => key;

  private popStateListener = (event: PopStateEvent) => this.onPopState(event.state);

  constructor(game: Game) {
    this.game = game;
  }

  // labels are resolved as plain text by the UI (placeholders)
  attach(labelText: (key: string, args: string[]) => string) {
    if (this.attached) {
      return;
    }
    this.attached = true;
    this.labelText = labelText;
    this.defaultTitle = document.title;
    const state = this.currentState();
    this.position = state ? state.ghsUndo : undefined;
    if (state && settingsManager.settings.browserHistoryUndos > 0) {
      document.title = state.ghsTitle;
    }
    window.addEventListener('popstate', this.popStateListener);
  }

  detach() {
    if (!this.attached) {
      return;
    }
    this.attached = false;
    window.removeEventListener('popstate', this.popStateListener);
    document.title = this.defaultTitle;
  }

  enabled(): boolean {
    return this.attached && settingsManager.settings.browserHistoryUndos > 0;
  }

  // every entry is titled with the change leading to it, the first one keeps the default title
  push(info: string[]) {
    if (!this.enabled() || (info.length > 0 && info[0] === 'serverSync') || !this.userActive()) {
      return;
    }
    const title = this.title(info);
    const state = this.currentState();
    const position = state ? state.ghsUndo : 0;
    if (!state) {
      history.replaceState(this.state(0, this.defaultTitle), '');
    }
    if (position < settingsManager.settings.browserHistoryUndos) {
      history.pushState(this.state(position + 1, title), '');
      this.position = position + 1;
    } else {
      history.replaceState(this.state(position, title), '');
      this.position = position;
    }
    document.title = title;
  }

  onPopState(state: any) {
    if (!this.isState(state)) {
      return;
    }
    const delta = this.position !== undefined ? state.ghsUndo - this.position : 0;
    this.position = state.ghsUndo;
    if (!this.enabled()) {
      return;
    }
    document.title = state.ghsTitle;
    if (delta < 0) {
      const undos = Math.min(-delta, gameManager.stateManager.undos.length);
      if (gameManager.stateManager.canUndo(undos)) {
        gameManager.stateManager.fixedUndo(undos);
      }
    } else if (delta > 0) {
      const redos = Math.min(delta, gameManager.stateManager.redos.length);
      if (gameManager.stateManager.canRedo(redos)) {
        gameManager.stateManager.fixedRedo(redos);
      }
    }
  }

  title(info: string[]): string {
    return (
      (info.length > 0 ? this.labelText('state.info.' + info[0], info.slice(1)) : this.labelText('state.undo', [])) || this.defaultTitle
    );
  }

  private state(position: number, title: string): BrowserHistoryState {
    return { ...(history.state || {}), ghsUndo: position, ghsTitle: title };
  }

  private currentState(): BrowserHistoryState | undefined {
    return this.isState(history.state) ? history.state : undefined;
  }

  private isState(state: any): state is BrowserHistoryState {
    return !!state && typeof state.ghsUndo === 'number' && typeof state.ghsTitle === 'string';
  }

  // entries added without user interaction are skipped by the back button (and server/automatic changes are no navigation)
  private userActive(): boolean {
    const userActivation = (navigator as any).userActivation;
    return !userActivation || userActivation.isActive;
  }
}
