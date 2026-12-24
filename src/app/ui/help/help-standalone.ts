import { afterNextRender, Component, DestroyRef, ElementRef, inject, Injector, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GhsManager } from 'src/app/game/businesslogic/GhsManager';
import { gameManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { HelpComponent } from 'src/app/ui/help/help';
import { ghsLoadHelpLabels } from 'src/app/ui/help/help-labels';
import { ghsHelpDark, ghsToggleHelpDark } from 'src/app/ui/help/help-theme';
import { ghsHelpTopicAvailable, helpCategories, HelpTopic, helpTopics } from 'src/app/ui/help/help-topics';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { environment } from 'src/environments/environment';

const legacyAnchors: Record<string, string> = {
  's2-getting-started': 'firstScenario',
  's3-before-scenario': 'setScenario',
  's4-playing': 'turns',
  's5-amd': 'amDeck',
  's6-loot': 'lootDeck',
  's7-finishing': 'finishScenario',
  's8-campaign': 'campaignMenu',
  's9-party': 'partySheet',
  's10-fh-campaign': 'fhSheet',
  's11-characters': 'characterSheet',
  's12-special-actions': 'specialActions',
  's13-items': 'items',
  's14-monsters': 'monsterStats',
  's15-server': 'server',
  's16-data': 'exportImport',
  's17-settings': 'settingsOverview',
  's18-keyboard-shortcuts': 'keyboard',
  's19-editions': 'editions',
  's20-tools': 'tools',
  's-faq': 'faq'
};

@Component({
  imports: [HelpComponent, GhsLabelDirective, RouterLink],
  selector: 'ghs-help-standalone',
  templateUrl: './help-standalone.html',
  styleUrls: ['./help-standalone.scss']
})
export class HelpStandaloneComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private ghsManager = inject(GhsManager);
  private injector = inject(Injector);

  readonly help = viewChild(HelpComponent);
  readonly content = viewChild<ElementRef>('content');
  readonly sidebar = viewChild<ElementRef>('sidebar');

  settingsManager = settingsManager;
  branded: boolean = environment.branded;
  helpOnly: boolean = environment.help;
  initialized = signal(false);
  dark = ghsHelpDark;
  sidebarOpen = signal(false);
  filter = signal('');
  topicId = signal<string | undefined>(undefined);
  categories: { id: string; topics: HelpTopic[] }[] = [];

  constructor() {
    this.ghsManager.uiChangeEffect(() => this.updateCategories());
  }

  async ngOnInit() {
    const legacy = this.route.snapshot.fragment && legacyAnchors[this.route.snapshot.fragment];
    if (legacy && !this.route.snapshot.paramMap.get('topic')) {
      await this.router.navigate(this.path(legacy), { replaceUrl: true });
    }
    this.topicId.set(this.route.snapshot.paramMap.get('topic') || undefined);
    if (this.helpOnly) {
      await settingsManager.initHelp();
    } else if (!gameManager.stateManager.ready) {
      try {
        await storageManager.init();
      } catch {
        // continue
      }
      await settingsManager.init(!environment.production);
      await gameManager.stateManager.init(true);
    }
    await ghsLoadHelpLabels();
    this.updateCategories();
    this.initialized.set(true);
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const topic = params.get('topic') || undefined;
      this.topicId.set(topic);
      const help = this.help();
      if (help && (help.topic() && help.topic()!.id) !== topic) {
        help.select(topic);
      }
      this.content()?.nativeElement.scrollTo?.(0, 0);
      afterNextRender(() => this.revealTopic(topic), { injector: this.injector });
    });
  }

  // scrolls only the sidebar, so the page content keeps its position
  private revealTopic(topic: string | undefined) {
    const sidebar: HTMLElement | undefined = this.sidebar()?.nativeElement;
    const link = topic && sidebar ? sidebar.querySelector<HTMLElement>('[data-topic="' + topic + '"]') : null;
    if (!sidebar || !link || !sidebar.clientHeight) {
      return;
    }
    const top = link.getBoundingClientRect().top - sidebar.getBoundingClientRect().top;
    if (top < 0 || top + link.offsetHeight > sidebar.clientHeight) {
      sidebar.scrollTop += top - (sidebar.clientHeight - link.offsetHeight) / 2;
    }
  }

  select(topic: string | undefined) {
    this.sidebarOpen.set(false);
    if (topic !== this.topicId()) {
      this.router.navigate(this.path(topic));
    }
  }

  private path(topic: string | undefined): string[] {
    const root = this.helpOnly ? '/' : '/help';
    return topic ? [root, topic] : [root];
  }

  search(value: string) {
    this.filter.set(value);
    this.help()?.filter.set(value);
    if (value) {
      this.select(undefined);
    }
  }

  toggleSidebar() {
    this.sidebarOpen.set(!this.sidebarOpen());
    this.content()?.nativeElement.scrollTo?.(0, 0);
  }

  toggleDark() {
    ghsToggleHelpDark();
  }

  async setLocale(locale: string) {
    this.initialized.set(false);
    this.filter.set('');
    await settingsManager.set('locale', locale);
    await ghsLoadHelpLabels();
    this.updateCategories();
    this.initialized.set(true);
  }

  private updateCategories() {
    this.categories = helpCategories
      .map((id) => ({ id, topics: helpTopics.filter((topic) => topic.category === id && ghsHelpTopicAvailable(topic)) }))
      .filter((category) => category.topics.length);
  }
}
