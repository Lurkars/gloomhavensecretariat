import { gameManager, labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { ghsLabelText } from 'src/app/ui/helper/label';

describe('BrowserHistoryManager', () => {
  const browserHistoryManager = gameManager.browserHistoryManager;
  const stateManager = gameManager.stateManager;

  beforeEach(() => {
    history.replaceState(null, '');
    document.title = 'GHS';
    settingsManager.settings.browserHistoryUndos = 2;
    browserHistoryManager.attach(ghsLabelText);
    vi.spyOn(labelManager, 'getLabel').mockImplementation((key: string, args: string[] = []) => key + ' <b>' + args.join(' ') + '</b>');
    vi.spyOn(stateManager, 'canUndo').mockReturnValue(true);
    vi.spyOn(stateManager, 'canRedo').mockReturnValue(true);
    vi.spyOn(stateManager, 'fixedUndo').mockImplementation(() => undefined);
    vi.spyOn(stateManager, 'fixedRedo').mockImplementation(() => undefined);
    stateManager.undos = [];
    stateManager.redos = [];
  });

  afterEach(() => {
    browserHistoryManager.detach();
    vi.restoreAllMocks();
    settingsManager.settings.browserHistoryUndos = 0;
    stateManager.undos = [];
    stateManager.redos = [];
  });

  it('does nothing when disabled', () => {
    settingsManager.settings.browserHistoryUndos = 0;
    const length = history.length;
    browserHistoryManager.push(['addCharacter', 'brute']);
    expect(history.length).toBe(length);
    expect(history.state).toBeNull();
    expect(document.title).toBe('GHS');
  });

  it('does nothing when not attached', () => {
    browserHistoryManager.detach();
    browserHistoryManager.push(['addCharacter', 'brute']);
    expect(history.state).toBeNull();
  });

  it('ignores server changes', () => {
    browserHistoryManager.push(['serverSync', 'addCharacter']);
    expect(history.state).toBeNull();
  });

  it('titles the new entry with the change as plain text', () => {
    const length = history.length;
    browserHistoryManager.push(['addCharacter', 'brute']);
    expect(history.length).toBe(length + 1);
    expect(history.state).toEqual({ ghsUndo: 1, ghsTitle: 'state.info.addCharacter brute' });
    expect(document.title).toBe('state.info.addCharacter brute');
    expect(browserHistoryManager.position).toBe(1);
  });

  it('resolves placeholders of the undo text', () => {
    vi.mocked(labelManager.getLabel).mockRestore();
    labelManager.label = {
      state: { info: { test: 'Add %game.condition.{1}% to {0}' } },
      game: { condition: { wound: 'Wound' } }
    };
    browserHistoryManager.push(['test', '<i>Brute</i>', 'wound']);
    expect(document.title).toBe('Add Wound to <i>Brute</i>');
    labelManager.label = {};
  });

  it('replaces the top entry once the limit is reached', () => {
    browserHistoryManager.push(['a']);
    browserHistoryManager.push(['b']);
    const length = history.length;
    browserHistoryManager.push(['c']);
    expect(history.length).toBe(length);
    expect(history.state).toEqual({ ghsUndo: 2, ghsTitle: 'state.info.c' });
    expect(browserHistoryManager.position).toBe(2);
  });

  it('undoes and redoes by the moved distance', () => {
    stateManager.undos = [{} as any, {} as any];
    browserHistoryManager.position = 2;
    browserHistoryManager.onPopState({ ghsUndo: 1, ghsTitle: 'a' });
    expect(stateManager.fixedUndo).toHaveBeenCalledWith(1);
    expect(document.title).toBe('a');

    stateManager.redos = [{} as any];
    browserHistoryManager.onPopState({ ghsUndo: 2, ghsTitle: 'b' });
    expect(stateManager.fixedRedo).toHaveBeenCalledWith(1);
    expect(browserHistoryManager.position).toBe(2);
  });

  it('limits steps to the available undos', () => {
    stateManager.undos = [{} as any];
    browserHistoryManager.position = 3;
    browserHistoryManager.onPopState({ ghsUndo: 0, ghsTitle: 'a' });
    expect(stateManager.fixedUndo).toHaveBeenCalledWith(1);
  });

  it('ignores foreign entries and locked undo', () => {
    browserHistoryManager.position = 1;
    browserHistoryManager.onPopState({ navigationId: 1 });
    expect(browserHistoryManager.position).toBe(1);

    stateManager.undos = [{} as any];
    vi.mocked(stateManager.canUndo).mockReturnValue(false);
    browserHistoryManager.onPopState({ ghsUndo: 0, ghsTitle: 'a' });
    expect(stateManager.fixedUndo).not.toHaveBeenCalled();
    expect(browserHistoryManager.position).toBe(0);
  });

  it('only tracks the position when disabled', () => {
    stateManager.undos = [{} as any];
    browserHistoryManager.position = 1;
    settingsManager.settings.browserHistoryUndos = 0;
    browserHistoryManager.onPopState({ ghsUndo: 0, ghsTitle: 'a' });
    expect(stateManager.fixedUndo).not.toHaveBeenCalled();
    expect(browserHistoryManager.position).toBe(0);
  });

  it('keeps the default title for the first entry', () => {
    const replaceState = vi.spyOn(history, 'replaceState');
    browserHistoryManager.push(['a']);
    expect(replaceState).toHaveBeenCalledWith({ ghsUndo: 0, ghsTitle: 'GHS' }, '');
    browserHistoryManager.push(['b']);
    expect(replaceState).toHaveBeenCalledTimes(1);
  });

  it('keeps foreign history state', () => {
    history.replaceState({ navigationId: 3 }, '');
    browserHistoryManager.push(['a']);
    expect(history.state).toEqual({ navigationId: 3, ghsUndo: 1, ghsTitle: 'state.info.a' });
  });
});
