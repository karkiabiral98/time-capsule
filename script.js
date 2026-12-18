/* ============================================================
   TIME CAPSULE — Application Logic
   Vanilla JS · localStorage persistence
   ============================================================ */
(function () {
  'use strict';

  /* ----------------------------------------------------------
     CONFIG
  ---------------------------------------------------------- */
  const STORAGE_KEY = 'timeCapsules';
  const DRAFT_KEY   = 'timeCapsuleDraft';

  /* ----------------------------------------------------------
     STATE
  ---------------------------------------------------------- */
  const state = {
    currentPhotoDataUrl: null,
    countdownTimers: new Map(),
    lastSealed: null, // the most recently sent capsule (drives the Sealed screen)
  };

  /* ----------------------------------------------------------
     DOM CACHE
  ---------------------------------------------------------- */
  const el = {};

  function cacheDom() {
    el.views = {
      home:    document.getElementById('view-home'),
      compose: document.getElementById('view-compose'),
      vault:   document.getElementById('view-vault'),
      about:   document.getElementById('view-about'),
      open:    document.getElementById('view-open'),
    };
    el.navLinks       = document.querySelectorAll('.nav-link');
    el.homeNavLinks   = document.querySelectorAll('.home-nav__link');
    el.postmarkDate   = document.getElementById('postmarkDate');
    el.paperDate      = document.getElementById('paperDate');
    el.recipient      = document.getElementById('recipientName');
    el.subject        = document.getElementById('letterSubject');
    el.sender         = document.getElementById('senderName');
    el.message        = document.getElementById('letterMessage');
    el.wordCount      = document.getElementById('wordCount');
    el.letterDate     = document.getElementById('letterDate');
    el.letterDateLong = document.getElementById('letterDateLong');
    el.arrivalText    = document.getElementById('arrivalText');
    el.arrivalBlock   = document.querySelector('.arrival');
    el.presets        = document.querySelectorAll('.preset');
    el.photoInput     = document.getElementById('photoInput');
    el.photoPreview   = document.getElementById('photoPreview');
    el.photoText      = document.getElementById('photoText');
    el.sealBtn        = document.getElementById('sealBtn');
    el.sealHint       = document.getElementById('sealHint');
    el.sealStatus     = document.getElementById('sealStatus');
    el.sealResult     = document.getElementById('sealResult');
    el.sealResultDate = document.getElementById('sealResultDate');
    el.sealResultLink = document.getElementById('sealResultLink');
    el.copyLinkBtn    = document.getElementById('copyLinkBtn');
    el.writeAnotherBtn= document.getElementById('writeAnotherBtn');
    el.copyStatus     = document.getElementById('copyStatus');
    el.vaultList      = document.getElementById('vaultList');
    el.vaultTimeline  = document.querySelector('.vault__timeline');
    el.paperSerial    = document.getElementById('paperSerial');
    el.vaultExportBtn   = document.getElementById('vaultExportBtn');
    el.vaultImportBtn   = document.getElementById('vaultImportBtn');
    el.vaultImportInput = document.getElementById('vaultImportInput');
    el.vaultBackupReport = document.getElementById('vaultBackupReport');
    el.sealOverlay    = document.getElementById('sealOverlay');
    el.sealReceipt    = document.getElementById('sealReceipt');
    el.openIntro      = document.getElementById('openIntro');
    el.openIntroDate  = document.getElementById('openIntroDate');
    el.openEnvelopeBtn= document.getElementById('openEnvelopeBtn');
    el.letterReveal   = document.getElementById('letterReveal');
    el.openedRecipient= document.getElementById('openedRecipient');
    el.openedDate     = document.getElementById('openedDate');
    el.openedMessage  = document.getElementById('openedMessage');
    el.deliveredDays  = document.getElementById('deliveredDays');
    el.openedPhoto    = document.getElementById('openedPhoto');
    el.backToVaultBtn = document.getElementById('backToVaultBtn');
    el.toast          = document.getElementById('toast');
    el.homeVaultCount = document.getElementById('homeVaultCount');
    el.homeVaultLabel = document.getElementById('homeVaultLabel');
    el.homePostmarkDate = document.getElementById('homePostmarkDate');
    el.homeEnvelope   = document.getElementById('homeEnvelope');
    el.navToggle      = document.querySelector('.nav-toggle');
    el.siteNav        = document.querySelector('.site-nav');
  }

  /* ----------------------------------------------------------
     UTILITIES
  ---------------------------------------------------------- */
  function showToast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('is-visible');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.remove('is-visible'), 3200);
  }

  function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML;
  }

  function formatLongDate(d) {
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  }

  function localDateISO(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    const y   = d.getFullYear();
    const m   = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // Tomorrow's calendar date in Asia/Kathmandu (UTC+05:45, no DST),
  // as "YYYY-MM-DD". For visitors outside Nepal this can differ from
  // the browser's local "tomorrow".
  function ktmTomorrowISO() {
    const KTM_OFFSET_MS = 5 * 60 * 60 * 1000 + 45 * 60 * 1000;
    const ktmNow = new Date(Date.now() + KTM_OFFSET_MS); // UTC fields = KTM clock
    const t = new Date(Date.UTC(ktmNow.getUTCFullYear(), ktmNow.getUTCMonth(), ktmNow.getUTCDate() + 1));
    return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
  }

  function countWords(text) {
    const m = String(text).trim().split(/\s+/);
    return m.length && m[0] !== '' ? m.length : 0;
  }

  /* ----------------------------------------------------------
     STORAGE
  ---------------------------------------------------------- */
  function loadCapsules() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      console.warn('Bad storage; resetting.');
      return [];
    }
  }

  function saveCapsules(list, quiet) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      console.error('Storage full', e);
      if (!quiet) showToast('The drawer is too full. Try removing older letters.');
      return false;
    }
  }

  function getCapsule(id) {
    return loadCapsules().find(c => c.id === id) || null;
  }

  function deleteCapsule(id) {
    saveCapsules(loadCapsules().filter(c => c.id !== id));
  }

  function updateCapsule(id, patch) {
    const list = loadCapsules();
    const i = list.findIndex(c => c.id === id);
    if (i === -1) return null;
    list[i] = Object.assign({}, list[i], patch);
    saveCapsules(list);
    return list[i];
  }

  /* ----------------------------------------------------------
     CAPSULE STATE
  ---------------------------------------------------------- */
  function getCapsuleState(c) {
    if (c.status === 'draft') return 'draft';
    if (c.openedAt) return 'opened';
    if (new Date(c.openDate) <= new Date()) return 'ready';
    return 'waiting';
  }

  function stateMeta(s) {
    switch (s) {
      case 'waiting': return { label: 'IN TRANSIT', cls: 'waiting' };
      case 'ready':   return { label: 'DELIVERED', cls: 'ready'   };
      case 'opened':  return { label: 'ARCHIVED',  cls: 'opened'  };
      case 'draft':   return { label: 'DRAFT',    cls: 'draft'   };
      case 'sent':    return { label: 'IN TRANSIT', cls: 'sent'    };
      default:        return { label: '—',      cls: ''        };
    }
  }

  /* ----------------------------------------------------------
     VIEW ROUTER
  ---------------------------------------------------------- */
  // Per-view titles (unique per page — index.html is the only HTML file).
  const VIEW_TITLES = {
    home:    'Time Capsule — Letters for another day',
    compose: 'Write a letter — Time Capsule',
    vault:   'The Vault — Time Capsule',
    about:   'Colophon — Time Capsule',
    open:    'Open your letter — Time Capsule',
  };

  function showView(name) {
    Object.keys(el.views).forEach(k => {
      if (el.views[k]) el.views[k].hidden = (k !== name);
    });
    el.navLinks.forEach(l => {
      l.classList.toggle('is-active', l.dataset.view === name);
    });
    el.homeNavLinks.forEach(l => {
      l.classList.toggle('is-active', l.dataset.view === name);
    });
    if (name === 'home') {
      updateHomeVaultCount();
      updateHomePostmarkDate();
    }
    if (name === 'vault') renderVault();
    if (name === 'compose') {
      updatePostmarkDate();
      updatePaperDate();
      restoreDraft();
      checkSealReady();
    }
    if (name !== 'home' && el.homeEnvelope) {
      // Fold the home envelope back shut before leaving so it is never
      // stranded in the open state on another view.
      const envelopeWrapper = el.homeEnvelope.closest('.home-envelope');
      if (envelopeWrapper && envelopeWrapper.classList.contains('is-open')) {
        envelopeWrapper.classList.remove('is-open');
        el.homeEnvelope.setAttribute('aria-expanded', 'false');
        el.homeEnvelope.setAttribute('aria-label', 'Open the envelope');
        const letter = envelopeWrapper.querySelector('.env__letter');
        if (letter) {
          if ('inert' in letter) letter.inert = true;
          else letter.setAttribute('inert', 'true');
        }
        const cta = letter ? letter.querySelector('.env__letter-cta') : null;
        if (cta) cta.tabIndex = -1;
      }
    }
    if (name !== 'open') {
      el.openIntro.hidden = false;
      el.letterReveal.hidden = true;
    }
    document.title = VIEW_TITLES[name] || VIEW_TITLES.home;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startNewLetter() {
    // Only reset the form when a Sealed screen is showing from a
    // finished send — never wipe a saved draft when arriving mid-letter.
    if (!el.sealResult.hidden || state.lastSealed) writeAnotherLetter();
    showView('compose');
  }

  /* ----------------------------------------------------------
     COMPOSE INITIALISATION
  ---------------------------------------------------------- */
  function initCompose() {
    // Delivery date: tomorrow in Asia/Kathmandu (UTC+05:45). For
    // visitors outside Nepal this differs from the browser's local
    // "tomorrow" — the input min reflects KTM, not local time.
    el.letterDate.min = ktmTomorrowISO();
    updatePaperDate();
    updatePostmarkDate();

    // Live word count
    el.message.addEventListener('input', () => {
      el.wordCount.textContent = countWords(el.message.value);
      checkSealReady();
      saveDraft();
    });

    el.recipient.addEventListener('input', () => { checkSealReady(); saveDraft(); });
    el.sender.addEventListener('input', () => { checkSealReady(); saveDraft(); });
    el.subject.addEventListener('input', saveDraft); // optional — never blocks sealing

    // Enclosed photograph (EXIF stripped)
    el.photoInput.addEventListener('change', handlePhotoUpload);

    // Date change
    el.letterDate.addEventListener('change', () => {
      updateArrivalText();
      checkSealReady();
      saveDraft();
      el.presets.forEach(p => p.classList.remove('is-active'));
    });

    // Presets
    el.presets.forEach(btn => {
      btn.addEventListener('click', () => {
        const months = parseInt(btn.dataset.months, 10);
        const d = new Date();
        d.setMonth(d.getMonth() + months);
        el.letterDate.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        updateArrivalText();
        checkSealReady();
        el.presets.forEach(p => p.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });

    // Seal
    el.sealBtn.addEventListener('click', handleSeal);
    el.copyLinkBtn.addEventListener('click', copySealedLink);
    el.writeAnotherBtn.addEventListener('click', writeAnotherLetter);

    // Draft warning on unload
    window.addEventListener('beforeunload', (e) => {
      if (el.views.compose && !el.views.compose.hidden) {
        const hasContent = el.message.value.trim() || el.recipient.value.trim();
        if (hasContent) {
          e.preventDefault();
          e.returnValue = '';
        }
      }
    });
  }

  function updatePaperDate() {
    el.paperDate.textContent = formatLongDate(new Date());
    updatePaperSerial();
  }

  // Serial "Nº 0001" — the next letter number, padded to 4 digits.
  function updatePaperSerial() {
    if (!el.paperSerial) return;
    const n = loadCapsules().length + 1;
    el.paperSerial.textContent = 'Nº ' + String(n).padStart(4, '0');
  }

  // Postmark date, human case: "13 Dec 2026" (was "13 DEC 2026").
  function updatePostmarkDate() {
    if (!el.postmarkDate) return;
    const d = new Date();
    el.postmarkDate.textContent = d.toLocaleDateString('en-GB',
      { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function updateHomePostmarkDate() {
    if (!el.homePostmarkDate) return;
    const d = new Date();
    el.homePostmarkDate.textContent = d.toLocaleDateString('en-GB',
      { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function updateHomeVaultCount() {
    if (!el.homeVaultCount) return;
    const n = loadCapsules().filter(c => {
      const s = getCapsuleState(c);
      return s === 'waiting' || s === 'ready';
    }).length;
    el.homeVaultCount.textContent = String(n);
    if (el.homeVaultLabel) el.homeVaultLabel.textContent = n === 1 ? 'letter is waiting in your vault' : 'letters are waiting in your vault';
  }

  function initHomeEnvelope() {
    if (!el.homeEnvelope) return;
    const envelopeWrapper = el.homeEnvelope.closest('.home-envelope');
    const letter = envelopeWrapper ? envelopeWrapper.querySelector('.env__letter') : null;
    const cta = letter ? letter.querySelector('.env__letter-cta') : null;
    const isOpen = () => envelopeWrapper?.classList.contains('is-open') ?? false;

    function setOpen(open) {
      const wasOpen = isOpen();
      if (envelopeWrapper) {
        envelopeWrapper.classList.toggle('is-open', open);
      }
      el.homeEnvelope.setAttribute('aria-expanded', open ? 'true' : 'false');
      el.homeEnvelope.setAttribute('aria-label', open ? 'Close the envelope' : 'Open the envelope');
      if (letter) {
        if ('inert' in letter) letter.inert = !open;
        else letter.setAttribute('inert', open ? '' : 'true');
      }
      if (cta) cta.tabIndex = open ? 0 : -1;
      // Move focus: onto the CTA when opening, back to the button when
      // closing (so keyboard users are never stranded in the card).
      if (open && !wasOpen && cta) cta.focus({ preventScroll: true });
      if (!open && wasOpen) el.homeEnvelope.focus({ preventScroll: true });
    }

    // A real <button> already handles click + Enter + Space, so no
    // keyboard keydown is needed for opening. The CTA lives outside the
    // button (sibling div), so stop its click from bubbling up to toggle the envelope.
    if (cta) cta.addEventListener('click', (e) => e.stopPropagation());

    el.homeEnvelope.addEventListener('click', () => {
      setOpen(!isOpen());
    });

    // Escape closes; it does not re-open when already closed.
    el.homeEnvelope.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) {
        e.stopPropagation();
        setOpen(false);
      }
    });

    // A click anywhere outside the envelope wrapper closes it.
    document.addEventListener('click', (e) => {
      if (isOpen() && envelopeWrapper && !envelopeWrapper.contains(e.target)) setOpen(false);
    });
  }

  function initNavToggle() {
    if (!el.navToggle || !el.siteNav) return;
    el.navToggle.addEventListener('click', () => {
      const isOpen = el.siteNav.classList.toggle('is-open');
      el.navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    el.navLinks.forEach(link => {
      link.addEventListener('click', () => {
        el.siteNav.classList.remove('is-open');
        el.navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ----------------------------------------------------------
     ARRIVAL COUNTDOWN PREVIEW
  ---------------------------------------------------------- */
  // Plain-language date next to the picker, e.g. "11 Dec 2031".
  function updateLongDate() {
    if (!el.letterDateLong) return;
    const value = el.letterDate.value;
    if (!value) {
      el.letterDateLong.textContent = 'no date chosen';
      return;
    }
    const d = new Date(value + 'T00:00:00');
    el.letterDateLong.textContent = d.toLocaleDateString('en-GB',
      { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function updateArrivalText() {
    updateLongDate();
    const value = el.letterDate.value;
    el.arrivalBlock.classList.remove('is-error');

    if (!value) {
      el.arrivalText.textContent = '—';
      return;
    }

    const target = new Date(value);
    const now = new Date();

    if (target <= now) {
      el.arrivalText.textContent = 'please choose a future date';
      el.arrivalBlock.classList.add('is-error');
      return;
    }

    // Precise Y / M / D
    let years = target.getFullYear() - now.getFullYear();
    let months = target.getMonth() - now.getMonth();
    let days = target.getDate() - now.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(target.getFullYear(), target.getMonth(), 0).getDate();
      days += prevMonth;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const parts = [];
    if (years > 0)  parts.push(years  + (years  === 1 ? ' year'  : ' years'));
    if (months > 0) parts.push(months + (months === 1 ? ' month' : ' months'));
    if (days > 0 || parts.length === 0) parts.push(days + (days === 1 ? ' day' : ' days'));

    el.arrivalText.textContent = parts.join(', ');
  }

  /* ----------------------------------------------------------
     DRAFT AUTOSAVE
  ---------------------------------------------------------- */
  function saveDraft() {
    try {
      const draft = {
        recipient: el.recipient.value,
        sender:    el.sender.value,
        subject:   el.subject.value,
        message:   el.message.value,
        date:      el.letterDate.value,
        photo:     state.currentPhotoDataUrl,
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (_) {}
  }

  function restoreDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;

      // Only restore if fields are empty (don't clobber user input)
      if (!el.recipient.value && d.recipient) el.recipient.value = d.recipient;
      if (!el.sender.value && d.sender) el.sender.value = d.sender;
      if (!el.subject.value && d.subject) el.subject.value = d.subject;
      if (!el.message.value && d.message) {
        el.message.value = d.message;
        el.wordCount.textContent = countWords(d.message);
      }
      if (!el.letterDate.value && d.date) el.letterDate.value = d.date;
      if (d.photo && !state.currentPhotoDataUrl) {
        state.currentPhotoDataUrl = d.photo;
        el.photoPreview.src = d.photo;
        el.photoPreview.hidden = false;
        el.photoText.textContent = d.photoName || 'A photograph is enclosed';
        el.photoText.dataset.empty = 'false';
      }
      updateArrivalText();
    } catch (_) {}
  }

  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
  }

  /* ----------------------------------------------------------
     SCOPE (see TASKS.md → DECISIONS CUT):
       - mood tags: cut (decoration, no effect on anything)
       - email delivery: cut (no backend — this site cannot send mail)
       - photo attach: kept, constrained — one per letter,
         1200px long edge, under 250KB after compression
  ---------------------------------------------------------- */

  /* ----------------------------------------------------------
     PHOTO — attach a memory, EXIF-stripped
     The image is redrawn onto a canvas and re-encoded as
     JPEG. A canvas never carries the file's EXIF block, so
     geolocation, camera model and timestamps do not travel
     with the letter.
  ---------------------------------------------------------- */
  function handlePhotoUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const check = window.TCImage.acceptedImage(file.type, file.size);
    if (!check.ok) {
      showToast(check.reason);
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const size = window.TCImage.computeResize(img.width, img.height);
        const canvas = document.createElement('canvas');
        canvas.width  = size.width;
        canvas.height = size.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size.width, size.height);

        const encoded = encodePhotoUnderCap(canvas);
        if (!encoded.ok) {
          showToast(encoded.reason);
          e.target.value = '';
          return;
        }

        state.currentPhotoDataUrl = encoded.url;
        el.photoPreview.src = encoded.url;
        el.photoPreview.hidden = false;
        el.photoText.textContent = file.name;
        el.photoText.dataset.empty = 'false';
        saveDraft();
      };
      img.onerror = () => showToast('That image could not be read.');
      img.src = ev.target.result;
    };
    reader.onerror = () => showToast('That file could not be read.');
    reader.readAsDataURL(file);
  }

  /* One photo per letter, kept under MAX_COMPRESSED_BYTES.
     Step the JPEG quality down until the encoded photo fits the
     cap, keeping the highest quality that does. If even the
     lowest is still over, hand back the plain reason instead of
     keeping it — no silent failure. */
  function encodePhotoUnderCap(canvas) {
    const cap = window.TCImage.MAX_COMPRESSED_BYTES;
    const qualities = [0.8, 0.7, 0.6, 0.5, 0.4, 0.3];
    let last = '';
    try {
      for (let i = 0; i < qualities.length; i++) {
        last = canvas.toDataURL('image/jpeg', qualities[i]);
        if (window.TCImage.fitsWithinLimit(last, cap).ok) {
          return { ok: true, url: last };
        }
      }
    } catch (_) {
      return { ok: false, url: '', reason: 'The photograph could not be kept.' };
    }
    return { ok: false, url: '', reason: window.TCImage.fitsWithinLimit(last, cap).reason };
  }

  /* ----------------------------------------------------------
     SEAL READINESS
  ---------------------------------------------------------- */
  function checkSealReady() {
    const hasRecipient = el.recipient.value.trim().length > 0;
    const hasMessage   = el.message.value.trim().length > 0;
    const hasDate      = !!el.letterDate.value;
    const futureDate   = hasDate && new Date(el.letterDate.value) > new Date();

    // Subject is optional and never blocks sealing.
    const ready = hasRecipient && hasMessage && hasDate && futureDate;
    el.sealBtn.disabled = !ready;

    if (ready) {
      el.sealHint.textContent = 'Your letter is ready to be sealed in wax.';
    } else if (!hasRecipient) {
      el.sealHint.textContent = 'Who is this letter addressed to?';
    } else if (!hasMessage) {
      el.sealHint.textContent = 'Your letter needs a few words before it can be sealed.';
    } else if (!hasDate) {
      el.sealHint.textContent = 'Choose the day your letter should arrive.';
    } else if (!futureDate) {
      el.sealHint.textContent = 'Pray, choose a date in the future.';
    } else {
      el.sealHint.textContent = 'Fill in the recipient, date, and letter to seal.';
    }
  }

  /* ----------------------------------------------------------
     SEAL
  ---------------------------------------------------------- */
  /* ----------------------------------------------------------
     SEAL — sender-side delivery.
     The letter is encrypted in THIS browser. The server store
     only ever receives { id, unlockAt, iv, ct } (scrambled,
     keyless). The key and the link live in your browser and in
     the link you copy — nowhere else.
  ---------------------------------------------------------- */

  // Is the server reachable for this build? js/config.js carries the
  // publishable key; the URL must be a plain https address (anything
  // else — a PASTE_ placeholder, empty, or malformed — means sealing
  // is not set up and NOTHING is changed locally).
  function sendingConfigured() {
    const cfg = window.TC_CONFIG || {};
    if (!cfg.SUPABASE_URL || String(cfg.SUPABASE_URL).indexOf('PASTE_') === 0) return false;
    if (!cfg.SUPABASE_PUBLISHABLE_KEY || String(cfg.SUPABASE_PUBLISHABLE_KEY).indexOf('PASTE_') === 0) return false;
    try {
      new URL(cfg.SUPABASE_URL);
    } catch (e) {
      return false; // malformed URL — treat as not set up
    }
    return true;
  }

  // Link base that survives GitHub Pages sub-paths:
  // location.origin + location.pathname, minus a trailing "/"
  // and minus a literal "index.html".
  function linkBase() {
    let p = (window.location.origin || '') + window.location.pathname;
    p = p.replace(/\/index\.html$/i, '');
    p = p.replace(/\/+$/, '');
    return p;
  }

  async function handleSeal() {
    const recipient = el.recipient.value.trim();
    const sender    = el.sender.value.trim();
    const subject   = el.subject.value.trim();
    const message   = el.message.value.trim();
    const openDate  = el.letterDate.value;

    if (!recipient || !message || !openDate) {
      showToast('Please complete the letter first.');
      return;
    }
    if (new Date(openDate) <= new Date()) {
      showToast('Pray, choose a date in the future.');
      return;
    }

    if (!sendingConfigured()) {
      setSealStatus('Sending is not set up yet.', true);
      return; // draft untouched
    }

    el.sealBtn.disabled = true;
    setSealStatus('Sealing...', false);

    // The letter object that gets encrypted: names, body, optional
    // photo and the written-at stamp. (The subject is kept in your
    // local copy below; it is not part of the encrypted letter.)
    const nowIso = new Date().toISOString();
    const letter = {
      to: recipient,
      from: sender || 'A stranger, once',
      body: message,
      photo: state.currentPhotoDataUrl || null,
      writtenAt: nowIso,
    };

    const r = await window.TCSend.prepareSend({
      letter,
      dateStr: openDate,
      deps: {
        store: window.TCStore.ServerStore(window.TC_CONFIG),
        crypto: window.TCCrypto,
        link: window.TCLink,
        unlock: window.TCUnlock,
        randomBytes: window.TCCrypto.randomBytes.bind(window.TCCrypto),
        b64url: window.TCCrypto.toBase64Url.bind(window.TCCrypto),
      },
    });

    if (!r.ok) {
      el.sealBtn.disabled = false;
      setSealStatus(r.error || 'Something went wrong sealing this letter.', true);
      return; // failure: keep the draft, change nothing
    }

    // Success: keep the sender's copy in the EXISTING local format,
    // plus the delivery fields. Old letters without these fields
    // still load unchanged.
    const capsule = {
      id: r.id,
      recipient,
      sender: sender || null,
      subject: subject || null,
      message,
      openDate,
      image: state.currentPhotoDataUrl || null,
      createdAt: nowIso,
      sealedAt: nowIso,
      openedAt: null,
      status: 'sealed',
      // Delivery fields (only for sent letters):
      keyB64: r.keyB64,
      unlockAt: r.unlockAt,
      sent: true,
    };

    const list = loadCapsules();
    list.push(capsule);
    if (!saveCapsules(list)) {
      el.sealBtn.disabled = false;
      setSealStatus('Your letter was sent, but your local copy could not be saved. The drawer may be full.', true);
      return;
    }

    clearDraft();
    resetComposeForm();

    const shareLink = window.TCLink.buildLink(linkBase(), r.id, r.keyB64);
    showSealedScreen(capsule, shareLink);
  }

  function setSealStatus(msg, isError) {
    if (!el.sealStatus) return;
    el.sealStatus.textContent = msg;
    el.sealStatus.classList.toggle('is-error', !!isError);
  }

  function clearSealStatus() {
    if (!el.sealStatus) return;
    el.sealStatus.textContent = '';
    el.sealStatus.classList.remove('is-error');
  }

  function showSealedScreen(capsule, shareLink) {
    state.lastSealed = capsule;
    el.sealResultDate.textContent = formatLongDate(capsule.openDate);
    el.sealResultLink.textContent = shareLink;
    el.copyStatus.textContent = '';
    el.sealResult.hidden = false;
    el.sealBtn.disabled = true;
    clearSealStatus();
    // Bring the sealed screen into view on small layouts.
    if (el.sealResult.scrollIntoView) {
      el.sealResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  async function copySealedLink() {
    if (!state.lastSealed) return;
    const link = window.TCLink.buildLink(linkBase(), state.lastSealed.id, state.lastSealed.keyB64);
    let done = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
        done = true;
      }
    } catch (e) { done = false; }
    if (done) {
      el.copyStatus.textContent = 'Link copied.';
    } else {
      // Fallback: make the link text selectable so it can be copied by hand.
      try {
        const node = el.sealResultLink;
        node.contentEditable = 'true';
        node.focus();
        const range = document.createRange();
        range.selectNodeContents(node);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (e) {}
      el.copyStatus.textContent = 'Copy the link from the box above.';
    }
  }

  function writeAnotherLetter() {
    state.lastSealed = null;
    el.sealResult.hidden = true;
    el.sealResultLink.contentEditable = 'false';
    el.copyStatus.textContent = '';
    resetComposeForm(); // re-enables the seal button from the current form state
    showView('compose');
  }

  // Rebuild the private link for a sent letter from its saved id + key
  // and put it on the clipboard.
  async function copyCapsuleLink(capsule, btn) {
    const link = window.TCLink.buildLink(linkBase(), capsule.id, capsule.keyB64);
    let done = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
        done = true;
      }
    } catch (e) { done = false; }
    if (done) {
      showToast('Link copied.');
    } else {
      showToast('Copy the letter link from the Sealed screen, or share the link text from your notes.');
    }
  }

  function resetComposeForm() {
    el.recipient.value = '';
    el.sender.value = '';
    el.subject.value = '';
    el.message.value = '';
    el.letterDate.value = '';
    el.wordCount.textContent = '0';
    el.arrivalText.textContent = '—';
    el.arrivalBlock.classList.remove('is-error');
    el.presets.forEach(p => p.classList.remove('is-active'));
    el.photoPreview.hidden = true;
    el.photoPreview.src = '';
    el.photoInput.value = '';
    el.photoText.textContent = 'Choose a photograph to enclose';
    state.currentPhotoDataUrl = null;
    checkSealReady();
  }

  /* ----------------------------------------------------------
     VAULT
  ---------------------------------------------------------- */
  function renderVault() {
    // Clear any running countdowns
    state.countdownTimers.forEach(t => clearInterval(t));
    state.countdownTimers.clear();

    const capsules = loadCapsules().sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    el.vaultList.innerHTML = '';
    renderTimeline(capsules);

    if (capsules.length === 0) {
      el.vaultList.innerHTML = `
        <div class="vault-empty">
          <div class="vault-empty__icon">✉</div>
          <p class="vault-empty__text">The vault is empty. Your first letter awaits.</p>
          <button class="btn btn--wax" onclick="TC.startNewLetter()">Compose a Letter</button>
        </div>`;
      return;
    }

    capsules.forEach(c => el.vaultList.appendChild(buildCapsuleCard(c)));
  }

  // TIMELINE rail: one node per openDate, spread down the brass
  // hairline. The helper is loaded in index.html; without it the
  // rail simply stays hidden (its CSS default).
  function renderTimeline(capsules) {
    const rail = el.vaultTimeline;
    if (!rail || !window.TimeCapsuleTimelineNode) return;
    const nodes = window.TimeCapsuleTimelineNode.buildNodes(capsules, new Date());
    const els = window.TimeCapsuleTimelineNode.renderNodes(nodes);
    rail.replaceChildren(...els);
    rail.classList.toggle('is-live', nodes.length > 0);
  }

  function buildCapsuleCard(capsule) {
    const s = getCapsuleState(capsule);
    const meta = stateMeta(s);
    // Sent letters carry the "Sent" badge and a live delivery date;
    // local-only old letters keep their Sealed/Ready/Opened labels.
    const badge = capsule.sent ? stateMeta('sent') : meta;
    const canCopy = !!(capsule.sent && capsule.keyB64);

    const card = document.createElement('article');
    card.className = 'capsule';
    if (s === 'waiting') card.classList.add('is-locked');

    // Countdown / status block
    let statusHtml;
    if (capsule.sent) {
      statusHtml = `<div class="capsule__countdown">Sent · arrives ${formatLongDate(capsule.openDate)}</div>`;
    } else {
      statusHtml = (s === 'waiting')
        ? `<div class="capsule__countdown" data-countdown="${capsule.id}">Opens in — </div>`
        : (s === 'ready'
          ? `<div class="capsule__countdown">The day has arrived.</div>`
          : `<div class="capsule__countdown">Kept safely.</div>`);
    }

    const copyLinkBtn = canCopy
      ? `<button class="capsule__btn" data-act="copylink">Copy link</button>`
      : '';

    let actionsHtml = '';
    if (s === 'ready') {
      actionsHtml = `
        <button class="capsule__btn capsule__btn--primary" data-act="open">Break the seal</button>
        ${copyLinkBtn}
        <button class="capsule__btn capsule__btn--danger" data-act="delete">Discard</button>`;
    } else if (s === 'opened') {
      actionsHtml = `
        <button class="capsule__btn" data-act="read">Read again</button>
        ${copyLinkBtn}
        <button class="capsule__btn capsule__btn--danger" data-act="delete">Discard</button>`;
    } else {
      actionsHtml = `
        <button class="capsule__btn" disabled>Sealed — cannot be edited</button>
        ${copyLinkBtn}
        <button class="capsule__btn capsule__btn--danger" data-act="delete">Discard</button>`;
    }

    card.innerHTML = `
      <div class="capsule__head">
        <div class="capsule__to"><span>To:</span>${escapeHtml(capsule.recipient)}</div>
        <div class="capsule__wax" aria-hidden="true">TC</div>
      </div>
      <span class="capsule__badge capsule__badge--${badge.cls}">${badge.label}</span>
      ${statusHtml}
      <div class="capsule__dates">
        <div>
          <span class="capsule__date-label">Written</span>
          <span class="capsule__date-value">${formatLongDate(capsule.createdAt)}</span>
        </div>
        <div>
          <span class="capsule__date-label">Opens</span>
          <span class="capsule__date-value">${formatLongDate(capsule.openDate)}</span>
        </div>
      </div>
      <div class="capsule__actions">${actionsHtml}</div>
    `;

    // Locked shake on hover
    if (s === 'waiting') {
      card.addEventListener('mouseenter', () => {
        card.classList.add('is-locked');
      });
    }

    // Actions
    card.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const act = btn.dataset.act;
        if (act === 'delete') {
          if (confirm('Discard this capsule? This cannot be undone.')) {
            deleteCapsule(capsule.id);
            renderVault();
            showToast('Capsule discarded.');
          }
        } else if (act === 'copylink') {
          copyCapsuleLink(capsule, btn);
        } else if (act === 'open' || act === 'read') {
          openCapsuleExperience(capsule.id);
        }
      });
    });

    // Start live countdown
    if (s === 'waiting') {
      const cd = card.querySelector(`[data-countdown="${capsule.id}"]`);
      startLiveCountdown(capsule, cd);
    }

    return card;
  }

  function startLiveCountdown(capsule, node) {
    if (!node) return;
    const tick = () => {
      const now = Date.now();
      const target = new Date(capsule.openDate).getTime();
      const diff = target - now;
      if (diff <= 0) {
        node.textContent = 'The day has arrived.';
        clearInterval(state.countdownTimers.get(capsule.id));
        state.countdownTimers.delete(capsule.id);
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      const pad = (n) => String(n).padStart(2, '0');
      node.textContent = `Opens in ${d} d ${pad(h)}:${pad(m)}:${pad(s)}`;
    };
    tick();
    const t = setInterval(tick, 1000); // every second, chronometer style
    state.countdownTimers.set(capsule.id, t);
  }

  /* ----------------------------------------------------------
     BACKUP — export / import (P3)
     Pure work (serialise / parse / merge) lives in lib/backup.js;
     this is the browser edge: the download, the file input, and
     the plain report. Photos ride inside the backup, so a backup
     that drops them is not a backup.
  ---------------------------------------------------------- */
  function exportBackup() {
    const letters = loadCapsules();
    const r = window.TCBackup.serialise(letters);
    if (!r.ok) {
      showToast(r.reason);
      return;
    }

    const blob = new Blob([r.json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'time-capsule-backup-' + localDateISO(0) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    // Tell the visitor how many letters are in the file, so an
    // empty backup cannot pass as a real one.
    showToast(r.count === 0
      ? '0 letters saved — the drawer is empty, so this backup holds nothing.'
      : r.count + (r.count === 1 ? ' letter' : ' letters') + ' saved to this backup.');
  }

  function importBackupFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = window.TCBackup.parse(String(reader.result));
      if (!parsed.ok) {
        // Plain refusal — no stack traces, no raw JSON.
        showBackupRefusal(parsed.reason);
        return;
      }

      const existing = loadCapsules();
      const m = window.TCBackup.merge(existing, parsed.letters);
      const newly = m.letters.filter(
        l => existing.findIndex(e => e.id === l.id) === -1
      );

      // 1. Try to save the whole merged list at once.
      if (saveCapsules(m.letters, true)) {
        showImportReport(m, null, null);
        renderVault();
        return;
      }

      // 2. The drawer is full: keep what fits, letter by letter,
      //    and name exactly what did and did not save.
      let kept = existing.slice();
      const didSave = [];
      const didNotSave = [];
      newly.forEach((l) => {
        const trial = kept.concat([l]);
        if (saveCapsules(trial, true)) {
          kept = trial;
          didSave.push(l);
        } else {
          didNotSave.push(l);
        }
      });
      showImportReport(m, didSave, didNotSave);
      renderVault();
    };
    reader.onerror = () => {
      showBackupRefusal('I could not read that file. Leave it as it is and try again.');
    };
    reader.readAsText(file);
  }

  function letterLine(c) {
    return 'To: ' + (c.recipient || '—');
  }

  function showBackupRefusal(reason) {
    el.vaultBackupReport.hidden = false;
    el.vaultBackupReport.innerHTML =
      '<p class="vault-report__title vault-report__title--bad">Not imported.</p>' +
      '<p>' + escapeHtml(reason) + '</p>';
  }

  function showImportReport(m, didSave, didNotSave) {
    let html = '';
    if (didSave) {
      // Quota path: say exactly what did and did not save.
      html += '<p class="vault-report__title vault-report__title--bad">The drawer is too full — some new letters did not save.</p>';
      html += '<p>' + didSave.length + ' new letter' + (didSave.length === 1 ? '' : 's') + ' saved' +
        (didSave.length ? ': ' + didSave.map(letterLine).join(', ') : '') + '.</p>';
      if (didNotSave.length) {
        html += '<p>' + didNotSave.length + ' did not save: ' +
          didNotSave.map(letterLine).join(', ') +
          ' — make room in the drawer and bring this file back; the letters already here are untouched.</p>';
      }
    } else {
      html += '<p class="vault-report__title">Import finished: ' +
        m.added + ' added, ' + m.skipped + ' skipped, ' + m.refused + ' refused.</p>';
      if (m.conflicts.length) {
        // Conflicts are reported by the To: line and delivery date —
        // the visitor resolves them; the existing letter was kept.
        html += '<p>Refused, and left as they were: ' +
          m.conflicts.map(c => 'To: ' + escapeHtml(c.recipient || '—') +
            ' — opens ' + formatLongDate(c.openDate)).join('; ') +
          '.</p>';
      }
    }
    el.vaultBackupReport.hidden = false;
    el.vaultBackupReport.innerHTML = html;
  }

  /* ----------------------------------------------------------
     OPEN EXPERIENCE
  ---------------------------------------------------------- */
  function openCapsuleExperience(id) {
    const capsule = getCapsule(id);
    if (!capsule) { showToast('Capsule not found.'); return; }

    const s = getCapsuleState(capsule);
    if (s === 'waiting') {
      showToast('Not yet — this letter is still sealed.');
      return;
    }

    el.openIntroDate.textContent = formatLongDate(capsule.openDate);
    el.openedRecipient.textContent = capsule.recipient;
    el.openedDate.textContent = formatLongDate(capsule.sealedAt || capsule.createdAt);
    // "Delivered after N days": from seal to the day it was broken.
    if (el.deliveredDays) {
      const sealed = new Date(capsule.sealedAt || capsule.createdAt).getTime();
      const delivered = new Date(capsule.openedAt || new Date()).getTime();
      const n = Math.max(0, Math.round((delivered - sealed) / (1000 * 60 * 60 * 24)));
      el.deliveredDays.textContent = `Delivered after ${n} day${n === 1 ? '' : 's'}`;
      el.deliveredDays.hidden = false;
    }
    el.openedMessage.textContent = capsule.message;

    if (capsule.image) {
      el.openedPhoto.src = capsule.image;
      el.openedPhoto.hidden = false;
      el.openedPhoto.alt = `Memory attached to the letter for ${capsule.recipient}`;
    } else {
      el.openedPhoto.hidden = true;
      el.openedPhoto.src = '';
    }

    el.openIntro.hidden = false;
    el.letterReveal.hidden = true;

    el.openEnvelopeBtn.onclick = () => {
      el.openIntro.hidden = true;
      el.letterReveal.hidden = false;
      if (!capsule.openedAt) {
        updateCapsule(capsule.id, { openedAt: new Date().toISOString(), status: 'opened' });
      }
    };

    showView('open');
  }

  /* ----------------------------------------------------------
     INIT
  ---------------------------------------------------------- */
  function init() {
    cacheDom();

    // Nav
    el.navLinks.forEach(link => {
      link.addEventListener('click', () => showView(link.dataset.view));
    });
    el.homeNavLinks.forEach(link => {
      link.addEventListener('click', () => showView(link.dataset.view));
    });

    initCompose();
    initHomeEnvelope();
    initNavToggle();
    updateHomeVaultCount();
    updateHomePostmarkDate();

    // Back button from open view
    el.backToVaultBtn.addEventListener('click', () => showView('vault'));

    // Vault backup actions (P3)
    el.vaultExportBtn.addEventListener('click', exportBackup);
    el.vaultImportBtn.addEventListener('click', () => el.vaultImportInput.click());
    el.vaultImportInput.addEventListener('change', () => {
      const f = el.vaultImportInput.files && el.vaultImportInput.files[0];
      if (f) importBackupFile(f);
      el.vaultImportInput.value = ''; // allow the same file to be chosen again
    });

    // Initial route
    showView('home');

    // Default seal hint
    checkSealReady();
  }

  document.addEventListener('DOMContentLoaded', init);

  // Expose minimal API for inline handlers
  window.TC = {
    showView,
    startNewLetter,
  };
})();