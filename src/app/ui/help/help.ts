import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { afterRenderEffect, Component, computed, ElementRef, inject, input, OnInit, output, signal } from '@angular/core';
import { gameManager, labelManager } from 'src/app/game/businesslogic/Managers';
import { SettingMenuComponent } from 'src/app/ui/header/menu/settings/setting/setting';
import { ghsHelpActionLinked, ghsHelpTopicUntranslated, ghsLoadHelpLabels } from 'src/app/ui/help/help-labels';
import { ghsHelpDark, ghsToggleHelpDark } from 'src/app/ui/help/help-theme';
import {
  ghsHelpTopic,
  ghsHelpTopicAvailable,
  ghsHelpTopicKeys,
  helpActions,
  helpCategories,
  HelpTopic,
  helpTopics
} from 'src/app/ui/help/help-topics';
import { HelpDialogData } from 'src/app/ui/help/open-help';
import { applyPlaceholder, GhsLabelDirective } from 'src/app/ui/helper/label';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';
import { environment } from 'src/environments/environment';

@Component({
  imports: [GhsLabelDirective, SettingMenuComponent, GhsTooltipDirective],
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

  openButton = computed(() => {
    const topic = this.topic();
    return this.loaded() && this.showOpen && !!topic && !!topic.open && !ghsHelpActionLinked(topic.id, topic.open.label);
  });
  next = computed(() => {
    const next = ghsHelpTopic(this.topic()?.next);
    return next && ghsHelpTopicAvailable(next) ? next : undefined;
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
  private highlighted: string = '';

  constructor() {
    afterRenderEffect(() => {
      gameManager.uiChangeSignal();
      this.highlight(this.loaded() ? this.filter().trim().toLowerCase() : '', this.topic());
    });
  }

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
    }
  }

  openAction(event: MouseEvent) {
    const link = event.target instanceof Element ? event.target.closest('[data-help-action]') : null;
    const action = link && helpActions[link.getAttribute('data-help-action') || ''];
    if (action && this.inDialog) {
      event.preventDefault();
      action.action(this.dialog, this.overlay);
    }
  }

  private highlight(filter: string, topic: HelpTopic | undefined) {
    const content: HTMLElement | null = this.elementRef.nativeElement.querySelector('.help-content');
    if (!content) {
      return;
    }
    content.querySelectorAll('mark.help-mark').forEach((mark) => {
      const parent = mark.parentNode;
      mark.replaceWith(document.createTextNode(mark.textContent || ''));
      parent?.normalize();
    });
    if (!filter) {
      this.highlighted = '';
      return;
    }

    const nodes: Text[] = [];
    content.querySelectorAll('h1, .paragraph, .topic > span').forEach((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (node.nodeValue && node.nodeValue.toLowerCase().includes(filter)) {
          nodes.push(node);
        }
      }
    });
    const marks: HTMLElement[] = [];
    nodes.forEach((node) => {
      const text = node.nodeValue || '';
      const fragment = document.createDocumentFragment();
      let start = 0;
      let index = text.toLowerCase().indexOf(filter);
      while (index !== -1) {
        fragment.append(text.slice(start, index));
        const mark = document.createElement('mark');
        mark.className = 'help-mark';
        mark.textContent = text.slice(index, index + filter.length);
        fragment.append(mark);
        marks.push(mark);
        start = index + filter.length;
        index = text.toLowerCase().indexOf(filter, start);
      }
      fragment.append(text.slice(start));
      node.replaceWith(fragment);
    });

    const key = topic ? topic.id + '|' + filter : '';
    if (topic && key !== this.highlighted) {
      const first = marks.find((mark) => mark.getClientRects().length);
      if (first) {
        first.scrollIntoView({ block: 'center' });
      }
    }
    this.highlighted = key;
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
