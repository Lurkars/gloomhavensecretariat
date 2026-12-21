import { Component, DestroyRef, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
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

  readonly help = viewChild(HelpComponent);
  readonly content = viewChild<ElementRef>('content');

  settingsManager = settingsManager;
  branded: boolean = environment.branded;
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
    this.topicId.set(this.route.snapshot.paramMap.get('topic') || undefined);
    if (!gameManager.stateManager.ready) {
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
    });
  }

  select(topic: string | undefined) {
    this.sidebarOpen.set(false);
    if (topic !== this.topicId()) {
      this.router.navigate(topic ? ['/help', topic] : ['/help']);
    }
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
