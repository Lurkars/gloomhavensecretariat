import { DEFAULT_DIALOG_CONFIG } from '@angular/cdk/dialog';
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, Routes, UrlMatcher, UrlSegment } from '@angular/router';
import { AppComponent } from 'src/app/app.component';
import { initManagers } from 'src/app/game/businesslogic/ManagersInit';

// help build: an own entry point, so the bundle contains no app screens. The help is at `/`, `/:topic` and `/help/:topic`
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

const routes: Routes = [
  { matcher: helpRootMatcher, loadComponent: () => import('src/app/ui/help/help-standalone').then((m) => m.HelpStandaloneComponent) },
  { path: '**', redirectTo: '' }
];

initManagers();

bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    {
      provide: DEFAULT_DIALOG_CONFIG,
      useValue: {
        autoFocus: 'dialog',
        hasBackdrop: true
      }
    }
  ]
}).catch((err) => console.error(err));
