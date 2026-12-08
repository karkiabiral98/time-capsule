/* ============================================================
   TIME CAPSULE — backup helpers (pure, dependency-free)
   UMD module: loaded in the browser as a plain <script>
   (window.TCBackup) and required by Node for its tests.
   No npm packages.

   Three pure functions:
     serialise(letters, exportedAt) -> write letters out as one JSON file
     parse(textOrObject)            -> read a backup back, refusing anything
                                       that is not exactly time-capsule/1
     merge(existing, incoming)      -> add new letters, skip identical ones,
                                       refuse (never overwrite) conflicting ids
   Every refusal carries a plain `reason` — no stack traces, no raw JSON.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TCBackup = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var FORMAT = 'time-capsule/1';

  /* Turn a list of letters into one JSON document.
     The document carries everything needed to restore a letter —
     photographs included, since a backup that quietly drops them
     is not a backup. Returns { ok, json, count, reason }. */
  function serialise(letters, exportedAt) {
    var list = Array.isArray(letters) ? letters : [];
    var payload = {
      format: FORMAT,
      exportedAt: exportedAt || new Date().toISOString(),
      count: list.length,
      letters: list,
    };
    var json;
    try {
      json = JSON.stringify(payload);
    } catch (e) {
      return {
        ok: false, json: null, count: list.length,
        reason: 'I could not write the letters down into a file — one of them cannot be turned into text.',
      };
    }
    return { ok: true, json: json, count: list.length, reason: '' };
  }

  /* Read a backup document back. Accepts the file text (a string)
     or an already-parsed object. Refuses, with a plain message,
     anything that is not a well-formed time-capsule/1 backup.
     Returns { ok, letters, reason }. */
  function parse(input) {
    var data;
    if (typeof input === 'string') {
      try {
        data = JSON.parse(input);
      } catch (e) {
        return {
          ok: false, letters: [],
          reason: 'That file is not readable JSON — it may be cut off, or it is not a backup at all.',
        };
      }
    } else {
      data = input;
    }

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, letters: [], reason: 'That file is not a Time Capsule backup.' };
    }
    if (data.format !== FORMAT) {
      return {
        ok: false, letters: [],
        reason: 'That backup is not the format this desk keeps (' + FORMAT + '). To keep your letters safe, I will not open it.',
      };
    }
    if (!Array.isArray(data.letters)) {
      return { ok: false, letters: [], reason: 'That backup has no list of letters in it. I will not open it.' };
    }
    for (var i = 0; i < data.letters.length; i++) {
      var l = data.letters[i];
      if (!l || typeof l !== 'object' || Array.isArray(l) || typeof l.id !== 'string' || l.id === '') {
        return {
          ok: false, letters: [],
          reason: 'One of the letters in that backup has lost its address label (its id). I will not open a file I cannot trust.',
        };
      }
    }
    return { ok: true, letters: data.letters, reason: '' };
  }

  /* Merge incoming letters into the existing list. Merge, never
     replace:
       - a new id is added;
       - an id already here, word for word the same, is skipped;
       - an id already here with different content is refused: the
         existing letter is kept and the conflict is named so the
         visitor can see it.
     Returns { letters, added, skipped, refused, conflicts } where
     each conflict is { id, recipient, openDate }. */
  function merge(existing, incoming) {
    var have = {};
    (Array.isArray(existing) ? existing : []).forEach(function (l) {
      have[l.id] = l;
    });
    var letters = (Array.isArray(existing) ? existing : []).slice();
    var added = 0, skipped = 0, refused = 0;
    var conflicts = [];

    (Array.isArray(incoming) ? incoming : []).forEach(function (inc) {
      var keep = have[inc.id];
      if (keep) {
        if (JSON.stringify(keep) === JSON.stringify(inc)) {
          skipped++; // identical letter already kept — nothing to do
        } else {
          refused++; // different content, same id — never overwrite
          conflicts.push({ id: inc.id, recipient: inc.recipient, openDate: inc.openDate });
        }
        return;
      }
      letters.push(inc);
      have[inc.id] = inc;
      added++;
    });

    return { letters: letters, added: added, skipped: skipped, refused: refused, conflicts: conflicts };
  }

  return {
    FORMAT: FORMAT,
    serialise: serialise,
    parse: parse,
    merge: merge,
  };
});
