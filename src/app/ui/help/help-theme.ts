import { signal } from '@angular/core';

const themeKey = 'ghs-help-theme';

const storedTheme = function (): boolean {
  try {
    const theme = localStorage.getItem(themeKey);
    return theme ? theme === 'dark' : !!window.matchMedia?.('(prefers-color-scheme: dark)')?.matches;
  } catch {
    return false;
  }
};

export const ghsHelpDark = signal<boolean>(storedTheme());

export const ghsToggleHelpDark = function () {
  ghsHelpDark.set(!ghsHelpDark());
  try {
    localStorage.setItem(themeKey, ghsHelpDark() ? 'dark' : 'light');
  } catch {
    // theme is kept for this session only
  }
};
