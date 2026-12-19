import { TestBed } from '@angular/core/testing';
import { gameManager } from 'src/app/game/businesslogic/Managers';
import { formatPlayTime, PlayTimeComponent } from 'src/app/ui/footer/play-time/play-time';

describe('PlayTimeComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(gameManager.stateManager, 'saveLocal').mockImplementation(() => {});
    gameManager.game.playSeconds = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('formats the play time', () => {
    expect(formatPlayTime(5)).toBe('5s');
    expect(formatPlayTime(65)).toBe('1m 05s');
    expect(formatPlayTime(3605)).toBe('1h 05s');
    expect(formatPlayTime(3665)).toBe('1h 01m 05s');
  });

  it('counts the play time once per second and stops when destroyed', async () => {
    await TestBed.configureTestingModule({ imports: [PlayTimeComponent] }).compileComponents();
    const first = TestBed.createComponent(PlayTimeComponent);
    vi.advanceTimersByTime(2000);
    expect(gameManager.game.playSeconds).toBe(2);
    expect(first.componentInstance.time()).toBe('2s');

    first.destroy();
    const second = TestBed.createComponent(PlayTimeComponent);
    vi.advanceTimersByTime(3000);
    expect(gameManager.game.playSeconds).toBe(5);
    second.destroy();
  });
});
