export interface StoredProjectRecord {
  id: string;
  filename: string;
  createdAt: number;
  blob?: Blob;
  job: any; // LocalJob configuration metadata
}

export class DbService {
  private static DB_NAME = "SatanizerWorkspaceDB";
  private static STORE_NAME = "completed_projects";
  private static DB_VERSION = 1;

  /**
   * Securely opens or initializes the IndexedDB database instance.
   */
  static open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined" || !window.indexedDB) {
        reject(new Error("IndexedDB is not supported in this runtime environment."));
        return;
      }

      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

      request.onerror = (e) => {
        console.log("[DbService] Erreur lors de l'ouverture de la base :", e);
        reject(e);
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          db.createObjectStore(this.STORE_NAME, { keyPath: "id" });
        }
      };
    });
  }

  /**
   * Stores a completed project (binary Blob + JSON details) in the database.
   */
  static async saveProject(id: string, filename: string, job: any, blob?: Blob): Promise<void> {
    try {
      const db = await this.open();
      return new Promise<void>((resolve, reject) => {
        const txn = db.transaction(this.STORE_NAME, "readwrite");
        const store = txn.objectStore(this.STORE_NAME);

        const record: StoredProjectRecord = {
          id,
          filename,
          createdAt: Date.now(),
          blob,
          job
        };

        const req = store.put(record);

        req.onsuccess = () => {
          console.log(`[DbService] Projet '${id}' enregistré avec succès.`);
          resolve();
        };

        req.onerror = (err) => {
          console.log(`[DbService] Échec lors de la sauvegarde du projet '${id}':`, err);
          reject(err);
        };
      });
    } catch (err) {
      console.log("[DbService] Sauvegarde IndexedDB impossible :", err);
    }
  }

  /**
   * Automatic clean-up service. Automatically retrieves all stored compiled projects
   * and purges those that are completed and older than 24 hours.
   * Returns the count of deleted elements.
   */
  static async autoCleanupProjects(): Promise<number> {
    try {
      const db = await this.open();
      return new Promise<number>((resolve, reject) => {
        const txn = db.transaction(this.STORE_NAME, "readwrite");
        const store = txn.objectStore(this.STORE_NAME);
        const request = store.openCursor();

        const now = Date.now();
        const DayInMs = 24 * 60 * 60 * 1000; // 24-hour retention policy
        let deletedCount = 0;

        request.onsuccess = (event: any) => {
          const cursor = event.target.result;
          if (cursor) {
            const record = cursor.value as StoredProjectRecord;
            const ageMs = now - record.createdAt;

            // Delete project if older than 24 hours
            if (ageMs > DayInMs) {
              console.log(`[AutoCleanup] Purge automatique du projetID ${record.id} (${record.filename}) - Âge : ${(ageMs / (3600000)).toFixed(1)} heures`);
              cursor.delete();
              deletedCount++;
            }
            cursor.continue();
          } else {
            // Processing loop ended successfully
            if (deletedCount > 0) {
              console.log(`[AutoCleanup] Terminé. ${deletedCount} ancien(s) projet(s) ont été nettoyés avec succès de l'IndexedDB.`);
            }
            resolve(deletedCount);
          }
        };

        request.onerror = (err) => {
          console.log("[AutoCleanup] Erreur lors de l'exécution du nettoyage :", err);
          reject(err);
        };
      });
    } catch (err) {
      console.log("[AutoCleanup] Impossible d'accéder au service de nettoyage :", err);
      return 0;
    }
  }

  /**
   * Retrieves all project records currently saved.
   */
  static async getAllProjects(): Promise<StoredProjectRecord[]> {
    try {
      const db = await this.open();
      return new Promise<StoredProjectRecord[]>((resolve, reject) => {
        const txn = db.transaction(this.STORE_NAME, "readonly");
        const store = txn.objectStore(this.STORE_NAME);
        const req = store.getAll();

        req.onsuccess = () => {
          resolve(req.result || []);
        };

        req.onerror = (e) => {
          reject(e);
        };
      });
    } catch (err) {
      console.log("[DbService] Récupération impossible :", err);
      return [];
    }
  }
}
