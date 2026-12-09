/* ============================================================
   TIME CAPSULE — storage adapter (pure, dependency-free)
   UMD module: loaded in the browser as a plain <script>
   (window.TCStore) and required by Node for its tests.
   No npm packages.

   Adapter interface (async):
     put(id, letter)          -> void
     get(id)                  -> letter | null
     remove(id)               -> void
     list()                   -> letter[] (newest first by createdAt)

   Implementations:
     LocalStore  — uses existing localStorage key "timeCapsules"
                   NO change to the stored format
     ServerStore — stub that throws "not configured"
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TCStore = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  /* ----------------------------------------------------------
     LocalStore — wraps the EXISTING localStorage "timeCapsules"
     Format unchanged: array of letter objects with fields:
       id, recipient, sender, subject, message, openDate,
       image, createdAt, sealedAt, openedAt, status
     ---------------------------------------------------------- */
  function LocalStore() {
    var STORAGE_KEY = 'timeCapsules';

    function readAll() {
      try {
        var raw = globalThis.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    }

    function writeAll(list) {
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    return {
      async put(id, letter) {
        var list = readAll();
        var idx = list.findIndex(function (l) { return l.id === id; });
        var toStore = Object.assign({}, letter, { id: id });
        if (idx >= 0) list[idx] = toStore;
        else list.unshift(toStore); // newest first
        writeAll(list);
      },

      async get(id) {
        var list = readAll();
        var found = list.find(function (l) { return l.id === id; });
        return found ? Object.assign({}, found) : null;
      },

      async remove(id) {
        var list = readAll();
        var filtered = list.filter(function (l) { return l.id !== id; });
        writeAll(filtered);
      },

      async list() {
        var list = readAll();
        // Return copies, sorted newest first by createdAt
        return list
          .map(function (l) { return Object.assign({}, l); })
          .sort(function (a, b) {
            var aDate = new Date(a.createdAt);
            var bDate = new Date(b.createdAt);
            return bDate - aDate;
          });
      },
    };
  }

  /* ----------------------------------------------------------
     ServerStore — stub for future server-backed persistence.
     Throws until configured with a real backend.
     ---------------------------------------------------------- */
  function ServerStore() {
    function notConfigured() {
      throw new Error('ServerStore not configured');
    }
    return {
      put: notConfigured,
      get: notConfigured,
      remove: notConfigured,
      list: notConfigured,
    };
  }

  return {
    LocalStore: LocalStore,
    ServerStore: ServerStore,
  };
});