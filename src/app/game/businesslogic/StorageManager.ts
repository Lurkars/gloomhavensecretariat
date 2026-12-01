import { settingsManager } from 'src/app/game/businesslogic/Managers';
import { DATA_VERSION } from 'src/app/game/model/DataVersion';
import { GameModel } from 'src/app/game/model/Game';

export class StorageManager {
  db: IDBDatabase | undefined;

  async init(): Promise<any> {
    // already initialized (e.g. main app and an editor/tool both initialize on load)
    if (this.db) {
      return true;
    }
    const persistent = await navigator.storage.persist();
    if (!persistent) {
      console.warn('Storage may be cleared by the UA under storage pressure.');
    }

    return new Promise<any>((resolve, reject) => {
      if (window.indexedDB) {
        const request: IDBOpenDBRequest = window.indexedDB.open('ghs-db', 2);

        request.onupgradeneeded = (event: any) => {
          console.debug('Upgrade DB', event);
          const db = event.target.result;
          if (event.oldVersion < 1) {
            db.createObjectStore('game');
            db.createObjectStore('settings');
            db.createObjectStore('undo', { autoIncrement: true });
            db.createObjectStore('redo', { autoIncrement: true });
            db.createObjectStore('undo-infos', { autoIncrement: true });
            db.createObjectStore('game-backup', { autoIncrement: true });
          }
          if (event.oldVersion < 2) {
            // replaces 'undo-infos', which is only read by the migration of older data
            db.createObjectStore('log', { autoIncrement: true });
          }
        };

        request.onsuccess = (event: any) => {
          this.db = event.target.result;
          resolve(true);
        };

        request.onerror = (event: any) => {
          this.db = undefined;
          console.error('db error', request.error, event);
          console.warn('No IndexedDB, fallback to Local Storage');
          reject(false);
        };
      } else {
        this.db = undefined;
        console.warn('No IndexedDB, fallback to Local Storage');
        reject(false);
      }
    });
  }

  writeGameModel(gameModel: GameModel): Promise<void> {
    return this.write('game', 'default', gameModel);
  }

  readGameModel(): Promise<GameModel> {
    return this.read<GameModel>('game', 'default');
  }

  addBackup(gameModel: GameModel) {
    if (this.db) {
      this.write('game-backup', undefined, gameModel);
    } else {
      let count = 1;
      let backup = localStorage.getItem('ghs-game-backup-' + count);
      while (backup) {
        count++;
        backup = localStorage.getItem('ghs-game-backup-' + count);
      }
      try {
        localStorage.setItem('ghs-game-backup-' + count, JSON.stringify(gameModel));
      } catch (e) {
        console.error(e);
      }
    }
  }

  read<T>(store: string, key: string): Promise<T> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        const transaction = this.db.transaction(store, 'readonly');
        const objectStore = transaction.objectStore(store);
        const request = objectStore.get(key);
        request.onsuccess = (event: any) => {
          const objec: T = event.target.result;
          resolve(objec);
        };

        request.onerror = (event: any) => {
          console.error('read ' + store + ' failed', event);
          reject(event);
        };
      } else {
        const local: string | null = localStorage.getItem('ghs-' + store);
        if (local) {
          resolve(JSON.parse(local) as T);
        } else {
          reject(null);
        }
      }
    });
  }

  write(store: string, key: string | undefined, object: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        const transaction = this.db.transaction(store, 'readwrite');
        const objectStore = transaction.objectStore(store);
        const request = objectStore.put(object, key);
        request.onsuccess = () => {
          resolve();
        };
        request.onerror = (event: any) => {
          console.error('update ' + store + ' failed', event);
          reject();
        };
      } else {
        try {
          localStorage.setItem('ghs-' + store, JSON.stringify(object));
          resolve();
        } catch (e) {
          console.error(e);
          reject();
        }
      }
    });
  }

  remove(store: string, key: string = 'default') {
    if (this.db) {
      const transaction = this.db.transaction(store, 'readwrite');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.delete(key);
      request.onerror = (event: any) => {
        console.error('delete ' + key + ' from ' + store + ' failed', event);
      };
    } else {
      localStorage.removeItem('ghs-' + store);
    }
  }

  readAll<T>(store: string): Promise<T[]> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        const transaction = this.db.transaction(store, 'readonly');
        const objectStore = transaction.objectStore(store);
        const request = objectStore.getAll();
        request.onsuccess = (event: any) => {
          const objects: T[] = event.target.result;
          resolve(objects);
        };

        request.onerror = (event: any) => {
          console.error('read ' + store + ' failed', event, event.error);
          reject(event);
        };
      } else {
        const local: string | null = localStorage.getItem('ghs-' + store);
        if (local) {
          resolve(JSON.parse(local) as T[]);
        } else {
          reject(null);
        }
      }
    });
  }

  readList<T>(store: string, limit: number, offset: number, reverse: boolean = true): Promise<T[]> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        const transaction = this.db.transaction(store, 'readonly');
        const objectStore = transaction.objectStore(store);
        const result: T[] = [];

        const request = objectStore.openCursor(null, 'prev');
        let hasSkipped = false;
        request.onsuccess = (event: any) => {
          const cursor = event.target.result;
          if (!hasSkipped && offset > 0) {
            hasSkipped = true;
            cursor.advance(offset);
            return;
          }
          if (cursor) {
            result.push(cursor.value);
            if (result.length < limit) {
              cursor.continue();
            } else {
              resolve(reverse ? result.reverse() : result);
            }
          } else {
            resolve(reverse ? result.reverse() : result);
          }
        };

        request.onerror = (event: any) => {
          console.error('read ' + store + ' failed', event);
          reject(event);
        };
      } else {
        const local: string | null = localStorage.getItem('ghs-' + store);
        if (local) {
          resolve((JSON.parse(local) as T[]).slice(offset, offset + limit));
        } else {
          reject(null);
        }
      }
    });
  }

  async writeArray(store: string, objects: any[]): Promise<void> {
    return new Promise(async (resolve, reject) => {
      if (this.db) {
        try {
          // Use a single transaction to make clear+write atomic
          const transaction = this.db.transaction(store, 'readwrite');
          const objectStore = transaction.objectStore(store);

          // Clear all existing data
          await new Promise<void>((resolveInner, rejectInner) => {
            const clearRequest = objectStore.clear();
            clearRequest.onsuccess = () => resolveInner();
            clearRequest.onerror = () => rejectInner(clearRequest.error);
          });

          // Write all new objects in the same transaction
          for (let index = 0; index < objects.length; index++) {
            await new Promise<void>((resolveInner, rejectInner) => {
              const putRequest = objectStore.put(objects[index]);
              putRequest.onsuccess = () => resolveInner();
              putRequest.onerror = () => rejectInner(putRequest.error);
            });
          }

          // Wait for transaction to complete
          await new Promise<void>((resolveInner, rejectInner) => {
            transaction.oncomplete = () => resolveInner();
            transaction.onerror = () => rejectInner(transaction.error);
            transaction.onabort = () => rejectInner(new Error('Transaction aborted'));
          });

          resolve();
        } catch (e) {
          console.error(`Failed to writeArray to ${store}:`, e);
          reject(e);
        }
      } else {
        try {
          localStorage.setItem('ghs-' + store, JSON.stringify(objects));
          resolve();
        } catch (e) {
          console.error(e);
          reject();
        }
      }
    });
  }

  /**
   * Append a single object to an (auto increment) array store without rewriting the whole store.
   * The local storage fallback has no partial writes, so all objects (including the new one) are required.
   */
  append(store: string, object: any, objects: any[]): Promise<void> {
    if (this.db) {
      return this.write(store, undefined, object);
    }
    return this.writeArray(store, objects);
  }

  /** remove the most recent object of an (auto increment) array store */
  removeLast(store: string, objects: any[]): Promise<void> {
    if (!this.db) {
      return this.writeArray(store, objects);
    }
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(store, 'readwrite');
      const request = transaction.objectStore(store).openCursor(null, 'prev');
      request.onsuccess = (event: any) => {
        const cursor: IDBCursorWithValue | null = event.target.result;
        if (cursor) {
          cursor.delete();
        }
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  /** remove the oldest objects of an (auto increment) array store, keeping at most `keep` objects */
  trim(store: string, keep: number, objects: any[]): Promise<void> {
    if (!this.db) {
      return this.writeArray(store, objects);
    }
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(store, 'readwrite');
      const objectStore = transaction.objectStore(store);
      const countRequest = objectStore.count();
      countRequest.onsuccess = () => {
        let remove = countRequest.result - Math.max(0, keep);
        if (remove > 0) {
          const request = objectStore.openCursor();
          request.onsuccess = (event: any) => {
            const cursor: IDBCursorWithValue | null = event.target.result;
            if (cursor && remove > 0) {
              cursor.delete();
              remove--;
              cursor.continue();
            }
          };
        }
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  clear(store: string | undefined = undefined): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        if (store) {
          const transaction = this.db.transaction(store, 'readwrite');
          const objectStore = transaction.objectStore(store);
          const request = objectStore.clear();
          request.onsuccess = () => {
            resolve();
          };
          request.onerror = (event: any) => {
            console.error('delete ' + store + ' failed', event);
            reject(request.error);
          };
        } else {
          const request = window.indexedDB.deleteDatabase('ghs-db');
          request.onsuccess = () => {
            resolve();
          };
          request.onblocked = () => {
            setTimeout(() => {
              if (this.db) {
                this.db.close();
              }
            }, 1000);
          };
          request.onerror = (event: any) => {
            console.error("delete database 'ghs-db' failed", event);
            reject(request.error);
          };
        }
      } else {
        if (store) {
          localStorage.removeItem('ghs-' + store);
          resolve();
        } else {
          localStorage.clear();
          if (window.indexedDB) {
            const request = window.indexedDB.deleteDatabase('ghs-db');
            request.onsuccess = () => {
              resolve();
            };
            request.onblocked = () => {
              setTimeout(() => {
                if (this.db) {
                  this.db.close();
                }
              }, 1000);
            };
            request.onerror = (event: any) => {
              console.error("delete database 'ghs-db' failed", event);
              reject(request.error);
            };
          } else {
            resolve();
          }
        }
      }
    });
  }

  async datadump(): Promise<any> {
    const datadump: any = {};
    if (this.db) {
      datadump['game'] = await this.readGameModel();
      datadump['settings'] = await this.read('settings', 'default');
      datadump['undo'] = await this.readAll('undo');
      datadump['redo'] = await this.readAll('redo');
      datadump['log'] = await this.readAll('log');
      datadump['game-backup'] = await this.readAll('game-backup');
    } else {
      console.warn('No IndexedDB, fallback to Local Storage');
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          const data = localStorage.getItem(key);
          if (data) {
            try {
              datadump[key] = JSON.parse(data);
            } catch {
              // keep values which are no JSON (e.g. written by other code on the same origin) instead of failing the whole dump
              datadump[key] = data;
            }
          }
        }
      }
    }

    if (!settingsManager.settings.serverExportCode) {
      const settings = datadump['settings'] || datadump['ghs-settings'];
      if (settings) {
        settings['serverCode'] = '';
      }
    }

    return Promise.resolve(datadump);
  }

  // data of older versions, which has to be migrated
  async hasLegacyData(): Promise<boolean> {
    if (this.db && ['ghs-game', 'ghs-settings', 'ghs-undo', 'ghs-redo'].some((key) => localStorage.getItem(key) !== null)) {
      return true;
    }
    const legacy = (model: any) => !!model && !(typeof model.version === 'number' && model.version >= DATA_VERSION);
    try {
      if (legacy(await this.read('settings', 'default'))) {
        return true;
      }
    } catch {
      // nothing stored
    }
    try {
      if (legacy(await this.readGameModel())) {
        return true;
      }
    } catch {
      // nothing stored
    }
    try {
      return (await this.readAll('undo-infos')).length > 0;
    } catch {
      return false;
    }
  }

  // migrates data of older versions in place, the migration is loaded only if needed
  async migrateLegacyData(editionData: any[]): Promise<boolean> {
    if (!(await this.hasLegacyData())) {
      return false;
    }
    try {
      const { migrateBrowserStorage } = await import('src/app/game/migration/Migration');
      const result = await migrateBrowserStorage(this, !!this.db, editionData);
      if (result && result.backup) {
        this.addBackup(result.backup);
      }
      if (result && result.changes.length) {
        console.info('Migrated stored data', result.changes);
      }
      return !!result;
    } catch (error) {
      console.error('Migration of stored data failed', error);
      return false;
    }
  }
}
