import { DEFAULT_DIALOG_CONFIG } from '@angular/cdk/dialog';
import { ErrorHandler, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, Routes, UrlMatcher, UrlSegment } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { Capacitor } from '@capacitor/core';
import { AppComponent } from 'src/app/app.component';
import { initManagers } from 'src/app/game/businesslogic/ManagersInit';
import { MainComponent } from 'src/app/ui/main';
import { GhsErrorHandler } from 'src/app/ui/tools/error-handler';
import { environment } from 'src/environments/environment';

/** matches `/<path>` and `/<path>/:character` with a single route, so the component is reused on parameter change */
const optionalParamRouteMatcher =
  (path: string, param: string = 'character'): UrlMatcher =>
  (segments: UrlSegment[]) => {
    if (segments.length === 0 || segments.length > 2 || segments[0].path !== path) {
      return null;
    }
    const posParams: Record<string, UrlSegment> = {};
    if (segments.length === 2) {
      posParams[param] = segments[1];
    }
    return { consumed: segments, posParams };
  };

/** help build: the help is the whole app, `/`, `/:topic` and the regular `/help/:topic` */
const helpRootMatcher: UrlMatcher = (segments: UrlSegment[]) => {
  const offset = segments.length && segments[0].path === 'help' ? 1 : 0;
  if (segments.length - offset > 1) {
    return null;
  }
  const posParams: Record<string, UrlSegment> = {};
  if (segments.length > offset) {
    posParams['topic'] = segments[offset];
  }
  return { consumed: segments, posParams };
};

const helpRoutes: Routes = [
  { matcher: helpRootMatcher, loadComponent: () => import('src/app/ui/help/help-standalone').then((m) => m.HelpStandaloneComponent) },
  { path: '**', redirectTo: '' }
];

const routes: Routes = [
  { path: 'editor/edition', loadComponent: () => import('src/app/ui/tools/editor/edition').then((m) => m.EditionEditorComponent) },
  { path: 'editor/deck', loadComponent: () => import('src/app/ui/tools/editor/deck/deck').then((m) => m.DeckEditorComponent) },
  { path: 'editor/monster', loadComponent: () => import('src/app/ui/tools/editor/monster/monster').then((m) => m.MonsterEditorComponent) },
  {
    path: 'editor/character',
    loadComponent: () => import('src/app/ui/tools/editor/character/character').then((m) => m.CharacterEditorComponent)
  },
  {
    path: 'tools/attackmodifier',
    loadComponent: () => import('src/app/ui/tools/attackmodifier/attackmodifier-tool').then((m) => m.AttackModifierToolComponent)
  },
  { path: 'tools/decks', loadComponent: () => import('src/app/ui/tools/decks/decks-tool').then((m) => m.DecksToolComponent) },
  { path: 'tools/events', loadComponent: () => import('src/app/ui/tools/events/event-cards-tool').then((m) => m.EventCardsToolComponent) },
  { path: 'tools/items', loadComponent: () => import('src/app/ui/tools/items/items-cards-tool').then((m) => m.ItemsCardsToolComponent) },
  { path: 'tools/label', loadComponent: () => import('src/app/ui/tools/label/label-tool').then((m) => m.LabelToolComponent) },
  {
    path: 'tools/migration',
    loadComponent: () => import('src/app/ui/tools/migration/migration-tool').then((m) => m.MigrationToolComponent)
  },
  {
    path: 'tools/treasures',
    loadComponent: () => import('src/app/ui/tools/treasures/treasures-tool').then((m) => m.TreasuresToolComponent)
  },
  {
    path: 'tools/random-monster-cards',
    loadComponent: () =>
      import('src/app/ui/tools/random-monster-cards/random-monster-cards-tool').then((m) => m.RandomMonsterCardsToolComponent)
  },
  {
    path: 'loot',
    loadComponent: () => import('src/app/ui/tools/standalone/loot-deck/loot-deck-standalone').then((m) => m.LootDeckStandaloneComponent)
  },
  {
    path: 'am',
    loadComponent: () =>
      import('src/app/ui/tools/standalone/attackmodifier/attackmodifier-standalone').then((m) => m.AttackModifierStandaloneComponent)
  },
  {
    path: 'calc',
    loadComponent: () =>
      import('src/app/ui/tools/standalone/enhancement-calculator/enhancement-calculator').then(
        (m) => m.EnhancementCalculatorStandaloneComponent
      )
  },
  {
    matcher: optionalParamRouteMatcher('initiative'),
    loadComponent: () => import('src/app/ui/tools/standalone/initiative/initiative-standalone').then((m) => m.InitiativeStandaloneComponent)
  },
  {
    matcher: optionalParamRouteMatcher('fullview'),
    loadComponent: () =>
      import('src/app/ui/tools/standalone/fullview/fullview-standalone').then((m) => m.CharacterFullViewStandaloneComponent)
  },
  {
    matcher: optionalParamRouteMatcher('help', 'topic'),
    loadComponent: () => import('src/app/ui/help/help-standalone').then((m) => m.HelpStandaloneComponent)
  },
  { path: '**', component: MainComponent }
];

initManagers();

if (Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => registrations.forEach((registration) => registration.unregister()));
  if ('caches' in window) {
    caches.keys().then((keys) => keys.filter((key) => key.startsWith('ngsw:')).forEach((key) => caches.delete(key)));
  }
}

bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(environment.help ? helpRoutes : routes),
    provideServiceWorker('ngsw-worker.js', {
      enabled: environment.production && !environment.electron && !environment.help && !Capacitor.isNativePlatform(),
      registrationStrategy: 'registerImmediately'
    }),
    {
      provide: DEFAULT_DIALOG_CONFIG,
      useValue: {
        autoFocus: 'dialog',
        hasBackdrop: true
      }
    },
    {
      provide: ErrorHandler,
      useClass: GhsErrorHandler
    }
  ]
}).catch((err) => console.error(err));
