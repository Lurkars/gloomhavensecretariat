import { InjectionToken } from '@angular/core';

// slots of an ability card rendered by the nested card actions, like the slots of items
export interface AbilityCardSlots {
  cardSlot(actionIndex: string): number;
  cardSlotMarker(slot: number): string;
  cardSlotsInteractive(): boolean;
  clickCardSlot(slot: number): void;
}

export const ABILITY_CARD_SLOTS = new InjectionToken<AbilityCardSlots>('AbilityCardSlots');
