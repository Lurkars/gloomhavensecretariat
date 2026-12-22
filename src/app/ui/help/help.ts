import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { Component, computed, ElementRef, inject, input, OnInit, output, signal } from '@angular/core';
import { labelManager } from 'src/app/game/businesslogic/Managers';
import { SettingMenuComponent } from 'src/app/ui/header/menu/settings/setting/setting';
import { ghsHelpTopicUntranslated, ghsLoadHelpLabels } from 'src/app/ui/help/help-labels';
import { ghsHelpDark, ghsToggleHelpDark } from 'src/app/ui/help/help-theme';
import { ghsHelpTopic, ghsHelpTopicAvailable, ghsHelpTopicKeys, helpCategories, HelpTopic, helpTopics } from 'src/app/ui/help/help-topics';
import { HelpDialogData } from 'src/app/ui/help/open-help';
import { applyPlaceholder, GhsLabelDirective } from 'src/app/ui/helper/label';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';
import { environment } from 'src/environments/environment';

@Component({
  imports: [GhsLabelDirective, SettingMenuComponent, GhsTooltipDirective, GhsTooltipDirective],
  selector: 'ghs-help',
  templateUrl: './help.html',
  styleUrls: ['./help.scss']
})
export class HelpComponent implements OnInit {
  private dialog = inject(Dialog);
  private overlay = inject(Overlay);
  private elementRef = inject(ElementRef);
  private dialogRef: DialogRef | null = inject(DialogRef, { optional: true });
  private data: HelpDialogData | null = inject(DIALOG_DATA, { optional: true });

  readonly initialTopic = input<string | undefined>(undefined, { alias: 'topic' });
  readonly topicChange = output<string | undefined>();
  readonly page = input<boolean>(false);

  branded: boolean = environment.branded;
  showOpen: boolean = false;
  inDialog: boolean = !!this.dialogRef;
  dark = ghsHelpDark;
  loaded = signal(false);
  filter = signal('');
  topic = signal<HelpTopic | undefined>(undefined);
  untranslated = computed(() => {
    const topic = this.topic();
    return !!topic && ghsHelpTopicUntranslated(topic.id);
  });
  blocks = computed(() => {
    const topic = this.topic();
    if (!topic) {
      return [];
    }
    const images = (after: string | undefined) =>
      (topic.images || []).filter((image) => image.after === after).map((image) => ({ image: image.file }));
    return [...images(undefined), ...topic.paragraphs.flatMap((paragraph) => [{ paragraph }, ...images(paragraph)])] as {
      paragraph?: string;
      image?: string;
    }[];
  });
  related = computed(() =>
    (this.topic()?.related || [])
      .map((id) => ghsHelpTopic(id))
      .filter((topic): topic is HelpTopic => !!topic && ghsHelpTopicAvailable(topic))
  );
  topics = computed(() => {
    const filter = this.filter().trim().toLowerCase();
    return helpTopics.filter((topic) => ghsHelpTopicAvailable(topic) && (!filter || this.searchText(topic).includes(filter)));
  });
  categories = computed(() => {
    const topics = this.topics();
    return helpCategories
      .map((id) => ({ id, topics: topics.filter((topic) => topic.category === id) }))
      .filter((category) => category.topics.length);
  });

  private searchTexts: Map<string, string> = new Map();

  async ngOnInit() {
    await ghsLoadHelpLabels();
    this.showOpen = !!this.data && this.data.open !== false;
    this.topic.set(ghsHelpTopic(this.initialTopic() || (this.data && this.data.topic)));
    this.loaded.set(true);
  }

  select(value: HelpTopic | string | undefined) {
    const topic = typeof value === 'string' ? ghsHelpTopic(value) : value;
    this.topic.set(topic);
    this.topicChange.emit(topic && topic.id);
    const content = this.elementRef.nativeElement.querySelector('.help-content');
    if (content && !this.page()) {
      content.scrollTop = 0;
    }
  }

  toggleDark() {
    ghsToggleHelpDark();
  }

  open(topic: HelpTopic) {
    if (topic.open) {
      topic.open.action(this.dialog, this.overlay);
      if (this.dialogRef) {
        this.dialogRef.close();
      }
    }
  }

  private searchText(topic: HelpTopic): string {
    let text = this.searchTexts.get(topic.id);
    if (text === undefined) {
      text = ghsHelpTopicKeys(topic)
        .map((key) => applyPlaceholder(labelManager.getLabel(key)).replace(/<[^>]*>/g, ' '))
        .join(' ')
        .toLowerCase();
      this.searchTexts.set(topic.id, text);
    }
    return text;
  }
}
