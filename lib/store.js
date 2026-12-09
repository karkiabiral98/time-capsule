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
     ServerStore — real server adapter using fetch.
                   Stores ONLY id, unlock_at, iv, ct.
                   The server never sees keys or plaintext.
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
     ServerStore — fetch-based Supabase adapter.
     Config injected (object with SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY),
     fetch injectable for tests.
     Sends ONLY id, unlock_at, iv, ct. Never the key or plaintext.
     ---------------------------------------------------------- */

  var PLACEHOLDER_URL = 'PASTE_PROJECT_URL_HERE';
  var PLACEHOLDER_KEY = 'PASTE_PUBLISHABLE_KEY_HERE';
  var NETWORK_MSG = 'Could not reach the server. Check your connection and try again.';

  function ServerStore(config, fetch_) {
    var cfg = config || {};
    var url = cfg.SUPABASE_URL;
    var publishableKey = cfg.SUPABASE_PUBLISHABLE_KEY;
    var fetchFn = fetch_ || globalThis.fetch;

    // Throws "ServerStore not configured" if unset or still placeholder,
    // so a placeholder config NEVER sends a request.
    function checkConfigured() {
      if (!url || !publishableKey ||
          url === PLACEHOLDER_URL || publishableKey === PLACEHOLDER_KEY) {
        throw new Error('ServerStore not configured');
      }
    }

    function baseHeaders() {
      return {
        'apikey': publishableKey,
        'Authorization': 'Bearer ' + publishableKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      };
    }

    // Rejects: our own mapped message is rethrown; anything else (network
    // down, fetch throwing) becomes the plain network message. Error text
    // never includes the key or response bodies.
    function mapFailure(ownMessage, err) {
      if (err && err.message === ownMessage) throw err;
      throw new Error(NETWORK_MSG);
    }

    return {
      // put(id, unlockAt, iv, ct) -> POST /rest/v1/capsules
      put: function (id, unlockAt, iv, ct) {
        checkConfigured();
        var body = JSON.stringify({ id: id, unlock_at: unlockAt, iv: iv, ct: ct });
        return fetchFn(url + '/rest/v1/capsules', {
          method: 'POST',
          headers: baseHeaders(),
          body: body
        }).then(function (resp) {
          if (!resp.ok) throw new Error('The server could not save this letter.');
        }).catch(function (err) {
          mapFailure('The server could not save this letter.', err);
        });
      },

      // get(id) -> POST /rest/v1/rpc/get_capsule body {p_id}
      // returns null if no rows, else {id, unlockAt, serverNow, released, iv, ct}
      get: function (id) {
        checkConfigured();
        return fetchFn(url + '/rest/v1/rpc/get_capsule', {
          method: 'POST',
          headers: baseHeaders(),
          body: JSON.stringify({ p_id: id })
        }).then(function (resp) {
          if (!resp.ok) throw new Error('The server could not load this letter.');
          return resp.json();
        }).then(function (data) {
          // get_capsule returns zero rows for an unknown id => empty array
          if (!data || data.length === 0) return null;
          var row = data[0];
          return {
            id: row.id,
            unlockAt: row.unlock_at,
            serverNow: row.server_now,
            released: row.released,
            iv: row.iv,
            ct: row.ct
          };
        }).catch(function (err) {
          mapFailure('The server could not load this letter.', err);
        });
      },

      // remove/list throw — the server must never delete or list
      remove: function () {
        throw new Error('Not supported on the server.');
      },

      list: function () {
        throw new Error('Not supported on the server.');
      },
    };
  }

  return {
    LocalStore: LocalStore,
    ServerStore: ServerStore,
  };
});