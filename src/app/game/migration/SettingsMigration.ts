import { LEGACY_SETTINGS_DISABLED } from 'src/app/game/migration/LegacyData';
import { MigrationContext } from 'src/app/game/migration/MigrationContext';

export function migrateSettingsModel(settings: any, ctx: MigrationContext): any {
  if (!settings || typeof settings !== 'object') {
    return settings;
  }

  Object.keys(LEGACY_SETTINGS_DISABLED).forEach((disabled) => {
    if (disabled in settings) {
      if (settings[disabled] === true) {
        settings[LEGACY_SETTINGS_DISABLED[disabled]] = false;
        ctx.change('setting', disabled, LEGACY_SETTINGS_DISABLED[disabled]);
      }
      delete settings[disabled];
    }
  });

  if ('serverPassword' in settings) {
    if (settings.serverPassword && !settings.serverCode) {
      settings.serverCode = settings.serverPassword;
      ctx.change('setting', 'serverPassword', 'serverCode');
    }
    delete settings.serverPassword;
  }

  if ('combineSummonAction' in settings) {
    if (settings.combineSummonAction === false) {
      settings.combineInteractiveAbilities = false;
      ctx.change('setting', 'combineSummonAction', 'combineInteractiveAbilities');
    }
    delete settings.combineSummonAction;
  }

  if ('treasuresLootItem' in settings) {
    if (settings.treasuresLootItem === false) {
      settings.drawRandomItem = false;
      ctx.change('setting', 'treasuresLootItem', 'drawRandomItem');
    }
    delete settings.treasuresLootItem;
  }

  if ('treasuresLootScenario' in settings) {
    if (settings.treasuresLootScenario === false) {
      settings.drawRandomScenario = false;
      ctx.change('setting', 'treasuresLootScenario', 'drawRandomScenario');
    }
    delete settings.treasuresLootScenario;
  }

  if (!settings.theme) {
    settings.theme = settings.fhStyle ? 'fh' : 'default';
    ctx.change('setting', 'fhStyle', 'theme');
  }

  return settings;
}
