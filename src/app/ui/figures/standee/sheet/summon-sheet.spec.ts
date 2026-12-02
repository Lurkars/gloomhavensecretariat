import { TestBed } from '@angular/core/testing';
import { labelManager } from 'src/app/game/businesslogic/Managers';
import { SummonData } from 'src/app/game/model/data/SummonData';
import { SummonSheetComponent } from 'src/app/ui/figures/standee/sheet/summon-sheet';

describe('SummonSheetComponent', () => {
  afterEach(() => vi.restoreAllMocks());

  it('uses the plural label for several summons if available', () => {
    const component = TestBed.createComponent(SummonSheetComponent).componentInstance;
    vi.spyOn(labelManager, 'labelExists').mockImplementation((key: string) => key === 'data.summon.white-owls');
    const summonData = (name: string, count: number) => Object.assign(new SummonData(), { name, count });
    expect(component.summonLabelName(summonData('white-owl', 2))).toBe('white-owls');
    expect(component.summonLabelName(summonData('white-owl', 1))).toBe('white-owl');
    expect(component.summonLabelName(summonData('snow-fox', 2))).toBe('snow-fox');
  });
});
