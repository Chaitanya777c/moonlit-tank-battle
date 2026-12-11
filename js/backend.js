'use strict';

// Offline-only local persistence. IndexedDB commits the player snapshot and
// wallet ledger entry in the same read/write transaction. This is not a remote
// authority: a device owner can still edit browser storage or the game code.
window.Moonlit = window.Moonlit || {};

window.MoonlitBackend = (() => {
  const DB_NAME = 'moonlit-tank-battle-local';
  const DB_VERSION = 1;
  let dbPromise;

  function openDatabase() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB is unavailable.'));
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('profiles')) db.createObjectStore('profiles', { keyPath: 'storage_id' });
        if (!db.objectStoreNames.contains('ledger')) {
          const ledger = db.createObjectStore('ledger', { keyPath: 'tx_id' });
          ledger.createIndex('storage_id', 'storage_id', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open local game storage.'));
      request.onblocked = () => reject(new Error('Local game storage is busy in another tab.'));
    });
    return dbPromise;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  async function load(storageId, fallback) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('profiles', 'readonly');
      const request = tx.objectStore('profiles').get(storageId);
      request.onsuccess = () => {
        const record = request.result;
        resolve(record
          ? { save: record.save, revision: record.revision, exists: true }
          : { save: clone(fallback), revision: 0, exists: false });
      };
      request.onerror = () => reject(request.error || new Error('Could not read the local save.'));
      tx.onerror = () => reject(tx.error || new Error('Could not read the local save.'));
    });
  }

  async function commit(save, reason, expectedRevision, txId) {
    const db = await openDatabase();
    const snapshot = clone(save);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['profiles', 'ledger'], 'readwrite');
      const profiles = tx.objectStore('profiles');
      const ledger = tx.objectStore('ledger');
      const request = profiles.get(snapshot.storage_id);
      let nextRevision = expectedRevision;
      let failure = null;

      request.onsuccess = () => {
        const previous = request.result;
        const revision = previous ? previous.revision : 0;
        if (revision !== expectedRevision) {
          failure = new Error('This save changed in another tab. Reload the game before continuing.');
          try { tx.abort(); } catch (_) { reject(failure); }
          return;
        }

        nextRevision = revision + 1;
        const before = previous && previous.save ? previous.save : {};
        const coinsBefore = Number(before.coins) || 0;
        const gemsBefore = Number(before.gems) || 0;
        const coinsAfter = Number(snapshot.coins) || 0;
        const gemsAfter = Number(snapshot.gems) || 0;
        const coinsDelta = coinsAfter - coinsBefore;
        const gemsDelta = gemsAfter - gemsBefore;

        profiles.put({
          storage_id: snapshot.storage_id,
          revision: nextRevision,
          save: snapshot,
          updated_at: new Date().toISOString(),
        });

        if (coinsDelta !== 0 || gemsDelta !== 0) {
          ledger.add({
            tx_id: txId,
            storage_id: snapshot.storage_id,
            reason: String(reason || 'wallet_update'),
            coins_delta: coinsDelta,
            gems_delta: gemsDelta,
            coins_after: coinsAfter,
            gems_after: gemsAfter,
            created_at: new Date().toISOString(),
          });
        }
      };

      request.onerror = () => { failure = request.error || new Error('Could not update the local wallet.'); };
      tx.oncomplete = () => resolve({ revision: nextRevision });
      tx.onabort = () => reject(failure || tx.error || new Error('Local save transaction was rolled back.'));
      tx.onerror = () => { failure = failure || tx.error || new Error('Local save transaction failed.'); };
    });
  }

  async function getLedger(storageId, limit = 30) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('ledger', 'readonly');
      const request = tx.objectStore('ledger').index('storage_id').getAll(storageId);
      request.onsuccess = () => resolve(request.result.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit));
      request.onerror = () => reject(request.error || new Error('Could not read the local wallet ledger.'));
    });
  }

  return Object.freeze({ load, commit, getLedger });
})();
