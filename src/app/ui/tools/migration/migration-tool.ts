import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { gameManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { migrate, MigrationResult } from 'src/app/game/migration/Migration';
import { HeaderComponent } from 'src/app/ui/header/header';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { downloadJson } from 'src/app/ui/helper/Static';
import { environment } from 'src/environments/environment';

type MigrationFile = { name: string; result: MigrationResult | undefined; error: boolean };

@Component({
  imports: [FormsModule, HeaderComponent, GhsLabelDirective],
  selector: 'ghs-migration-tool',
  templateUrl: './migration-tool.html',
  styleUrls: ['./migration-tool.scss']
})
export class MigrationToolComponent implements OnInit {
  ready = signal(false);
  files = signal<MigrationFile[]>([]);
  events: boolean = false;
  legacyData = signal(false);
  storageState = signal<'' | 'working' | 'migrated' | 'failed'>('');

  async ngOnInit() {
    // settingsManager.init migrates the stored data already, check it before
    try {
      await storageManager.init();
    } catch {
      // fallback to local storage
    }
    const legacyData = await storageManager.hasLegacyData();
    await settingsManager.init(!environment.production);
    this.events = settingsManager.settings.events;
    if (legacyData) {
      this.storageState.set((await storageManager.hasLegacyData()) ? 'failed' : 'migrated');
    }
    this.legacyData.set(await storageManager.hasLegacyData());
    this.ready.set(true);
  }

  async migrateFiles(event: any) {
    const files: File[] = Array.from(event.target.files || []);
    const results: MigrationFile[] = [];
    for (const file of files) {
      try {
        const data = JSON.parse(await file.text());
        results.push({
          name: file.name,
          result: migrate(data, gameManager.editionManager.editionData, { events: this.events }),
          error: false
        });
      } catch (e) {
        console.warn(e);
        results.push({ name: file.name, result: undefined, error: true });
      }
    }
    event.target.value = '';
    this.files.set(results);
  }

  download(file: MigrationFile) {
    if (file.result) {
      downloadJson(file.result.data, file.name.replace(/\.json$/i, '') + '-migrated.json');
    }
  }

  async migrateStorage() {
    this.storageState.set('working');
    const migrated = await storageManager.migrateLegacyData(gameManager.editionManager.editionData);
    this.legacyData.set(await storageManager.hasLegacyData());
    this.storageState.set(migrated && !this.legacyData() ? 'migrated' : 'failed');
  }

  async downloadDataDump() {
    downloadJson(await storageManager.datadump(), 'ghs-data-dump-' + new Date().toISOString() + '.json');
  }
}
