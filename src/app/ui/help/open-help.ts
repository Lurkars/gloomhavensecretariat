import { Dialog } from '@angular/cdk/dialog';

export interface HelpDialogData {
  topic?: string;
  // hide the button that opens the topic's dialog, e.g. when the help was opened from that dialog
  open?: boolean;
}

export const ghsOpenHelp = function (dialog: Dialog, topic?: string, open: boolean = true): Promise<unknown> {
  const data: HelpDialogData = { topic, open };
  return import('src/app/ui/help/help').then((m) => dialog.open(m.HelpComponent, { panelClass: ['help-dialog'], data, maxWidth: '90vw' }));
};
