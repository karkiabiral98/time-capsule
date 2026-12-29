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
      arrival: document.getElementById('view-arrival'),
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
    el.letterDateText = document.getElementById('letterDateText');
    el.dateCalendarBtn = document.getElementById('dateCalendarBtn');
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

    // Recipient-side arrival view
    el.arrivalHeading   = document.getElementById('arrivalHeading');
    el.arrivalStatus    = document.getElementById('arrivalStatus');
    el.arrivalSealed    = document.getElementById('arrivalSealed');
    el.arrivalUntil     = document.getElementById('arrivalUntil');
    el.arrivalCount     = document.getElementById('arrivalCount');
    el.arrivalLetter    = document.getElementById('arrivalLetter');
    el.arrivalTo        = document.getElementById('arrivalTo');
    el.arrivalFrom      = document.getElementById('arrivalFrom');
    el.arrivalWritten   = document.getElementById('arrivalWritten');
    el.arrivalDelivered = document.getElementById('arrivalDelivered');
    el.arrivalBody      = document.getElementById('arrivalBody');
    el.arrivalPhoto     = document.getElementById('arrivalPhoto');
    el.arrivalSaveBtn   = document.getElementById('arrivalSaveBtn');
    el.arrivalPrintBtn  = document.getElementById('arrivalPrintBtn');
    el.arrivalWriteBackBtn = document.getElementById('arrivalWriteBackBtn');
    el.arrivalRetryBtn  = document.getElementById('arrivalRetryBtn');
    el.arrivalActions   = document.getElementById('arrivalActions');
    el.shareLinkBtn     = document.getElementById('shareLinkBtn');
    el.toast            = document.getElementById('toast');
    el.homeVaultCount = document.getElementById('homeVaultCount');
    el.homeVaultLabel = document.getElementById('homeVaultLabel');
    el.homeVaultSub = document.getElementById('homeVaultSub');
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
    arrival: 'Your letter has arrived — Time Capsule',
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
      const flap = envelopeWrapper?.querySelector('.env__flap');
      if (envelopeWrapper && envelopeWrapper.classList.contains('is-open')) {
        envelopeWrapper.classList.remove('is-open');
        el.homeEnvelope.setAttribute('aria-expanded', 'false');
        el.homeEnvelope.setAttribute('aria-label', 'Write a letter');
      }
      // Also remove the flap's is-open class if it was added by the click handler.
      if (flap) flap.classList.remove('is-open');
    }
    if (name !== 'open') {
      el.openIntro.hidden = false;
      el.letterReveal.hidden = true;
    }
    if (name !== 'arrival') {
      // Route change away from the arrival view: stop the countdown and
      // drop any pending retry/decrypt work for it.
      cancelArrival();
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

    // Calendar button: the text field is the VISIBLE control; this hidden
    // native input drives the browser's date picker.
    el.dateCalendarBtn.addEventListener('click', () => {
      try {
        if (typeof el.letterDate.showPicker === 'function') {
          el.letterDate.showPicker();
        } else {
          el.letterDate.focus();
          el.letterDate.click();
        }
      } catch (_) {
        el.letterDate.focus();
        el.letterDate.click();
      }
    });

    // Date typing: auto-insert "/" as digits come in; a typed or pasted
    // "2027-01-20" / "2027/1/20" normalises to the same slash form.
    el.letterDateText.addEventListener('input', () => {
      const formatted = window.TCDateField.formatTyping(el.letterDateText.value);
      if (formatted !== el.letterDateText.value) {
        el.letterDateText.value = formatted;
        el.letterDateText.setSelectionRange(formatted.length, formatted.length);
      }
      syncIsoFromText();
      updateArrivalText();
      checkSealReady();
      saveDraft();
      el.presets.forEach(p => p.classList.remove('is-active'));
    });

    // Blur: the day is no longer being typed, so pad it ("2027/1/5" -> "2027/01/05").
    el.letterDateText.addEventListener('blur', () => {
      const final = window.TCDateField.normalizeFinal(el.letterDateText.value);
      if (final !== el.letterDateText.value) {
        el.letterDateText.value = final;
      }
      syncIsoFromText();
      updateArrivalText();
      checkSealReady();
      saveDraft();
    });

    // Paste: insert the pasted text where the cursor is; a complete pasted
    // date ("2027-01-20") gets the final padded form, anything else keeps
    // the while-typing form.
    el.letterDateText.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = e.clipboardData && e.clipboardData.getData ?
        (e.clipboardData.getData('text') || '') : '';
      if (pasted === '') return;
      const v = el.letterDateText.value;
      const start = el.letterDateText.selectionStart != null ? el.letterDateText.selectionStart : v.length;
      const end = el.letterDateText.selectionEnd != null ? el.letterDateText.selectionEnd : start;
      const next = v.slice(0, start) + pasted + v.slice(end);
      const isFullDate = window.TCDateField.parseYmd(window.TCDateField.formatTyping(pasted)) != null;
      const value = isFullDate ? window.TCDateField.normalizeFinal(next) : window.TCDateField.formatTyping(next);
      el.letterDateText.value = value;
      el.letterDateText.setSelectionRange(value.length, value.length);
      syncIsoFromText();
      updateArrivalText();
      checkSealReady();
      saveDraft();
      el.presets.forEach(p => p.classList.remove('is-active'));
    });

    // Date change (calendar picker; presets set both fields directly)
    el.letterDate.addEventListener('change', () => {
      syncDateTextFromIso();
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
        setDeliveryDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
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
    if (el.homeVaultLabel) {
      el.homeVaultLabel.textContent = n === 0 ? 'Your vault is empty.' : (n === 1 ? 'letter is waiting in your vault' : 'letters are waiting in your vault');
    }
    if (el.homeVaultSub) {
      el.homeVaultSub.textContent = n === 0 ? "Seal your first letter and it will wait here." : 'Your letters stay locked until their unlock dates.';
    }
  }

  function initHomeEnvelope() {
    if (!el.homeEnvelope) return;

    const envelopeWrapper = el.homeEnvelope.closest('.home-envelope');
    const flap = envelopeWrapper?.querySelector('.env__flap');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let navigating = false; // guard against double-clicks

    // Play the flap-open animation, then navigate to Write view.
    async function openAndNavigate(e) {
      // Let browser handle modifier keys and middle click.
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;

      if (navigating) return;
      navigating = true;

      if (flap && !prefersReduced) {
        flap.classList.add('is-open');
        // Wait for the flap animation (~500ms) then navigate.
        await new Promise(resolve => {
          const onEnd = () => {
            flap.removeEventListener('transitionend', onEnd);
            resolve();
          };
          flap.addEventListener('transitionend', onEnd);
          // Fallback: navigate after 800ms if transition never fires.
          setTimeout(resolve, 800);
        });
      }

      // Navigate to Write view using the same mechanism as the Compose button.
      if (window.TC && typeof window.TC.startNewLetter === 'function') {
        window.TC.startNewLetter();
      } else {
        // Fallback if TC isn't ready yet.
        showView('compose');
      }
    }

    el.homeEnvelope.addEventListener('click', openAndNavigate);
  }

  function initNavToggle() {
    if (!el.navToggle || !el.siteNav) return;

    function setNavOpen(open) {
      el.siteNav.classList.toggle('is-open', open);
      el.navToggle.classList.toggle('is-open', open);
      el.navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    el.navToggle.addEventListener('click', () => {
      setNavOpen(!el.siteNav.classList.contains('is-open'));
    });

    el.navLinks.forEach(link => {
      link.addEventListener('click', () => setNavOpen(false));
    });

    // Close on Escape or a tap outside the panel + toggle button.
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && el.siteNav.classList.contains('is-open')) {
        setNavOpen(false);
        el.navToggle.focus();
      }
    });
    document.addEventListener('click', e => {
      if (!el.siteNav.classList.contains('is-open')) return;
      const inside = e.target.closest && e.target.closest('.site-nav');
      const onToggle = e.target.closest && e.target.closest('.nav-toggle');
      if (!inside && !onToggle) setNavOpen(false);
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
     DELIVERY DATE — visible text field <-> hidden native picker
     The VISIBLE value is "YYYY/MM/DD"; the canonical internal
     value (el.letterDate.value) stays "YYYY-MM-DD" everywhere
     else (drafts, preview, days-left, openDate -> prepareSend).
  ---------------------------------------------------------- */
  // Text field -> ISO: strict parse; only a complete real date is kept.
  // Incomplete/invalid text leaves the ISO value empty so nothing
  // downstream changes and Seal stays disabled.
  function syncIsoFromText() {
    const parts = window.TCDateField.parseYmd(el.letterDateText.value);
    el.letterDate.value = parts ? window.TCDateField.toIso(parts) : '';
  }

  // ISO -> text field: show "YYYY/MM/DD" (or clear when empty).
  function syncDateTextFromIso() {
    const iso = el.letterDate.value;
    const parts = iso ? window.TCDateField.fromIso(iso) : null;
    el.letterDateText.value = parts
      ? parts.y + '/' + String(parts.m).padStart(2, '0') + '/' + String(parts.d).padStart(2, '0')
      : '';
  }

  // Write an ISO date into BOTH controls (presets, drafts, reset).
  function setDeliveryDate(iso) {
    el.letterDate.value = iso || '';
    syncDateTextFromIso();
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
      // Old drafts store the canonical "YYYY-MM-DD"; show it as YYYY/MM/DD.
      // Guard on both controls so half-typed text is never clobbered.
      if (!el.letterDate.value && !el.letterDateText.value && d.date) setDeliveryDate(d.date);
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
    } else if (el.letterDateText.value && !hasDate) {
      // Something typed but not a complete valid date: ask for the form.
      el.sealHint.textContent = 'Enter the delivery date as YYYY/MM/DD.';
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
    el.letterDateText.value = '';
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
          <button class="btn btn--wax" data-tc-action="compose">Compose a Letter</button>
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
        ? `<div class="capsule__countdown" data-countdown="${escapeHtml(capsule.id).replace(/"/g, '&quot;')}">Opens in — </div>`
        : (s === 'ready'
          ? `<div class="capsule__countdown">The day has arrived.</div>`
          : `<div class="capsule__countdown">Kept safely.</div>`);
    }

    const copyLinkBtn = canCopy
      ? `<button class="capsule__btn" data-act="copylink">Copy link</button>`
      : '';
    const shareBtn = canCopy
      ? `<button class="capsule__btn" data-act="share">Share</button>`
      : '';

    let sealedNote = '';
    let actionsHtml = '';
    if (s === 'ready') {
      actionsHtml = `
        <button class="capsule__btn capsule__btn--primary" data-act="open">Break the seal</button>
        ${copyLinkBtn}${shareBtn}
        <button class="capsule__btn capsule__btn--danger" data-act="delete">Discard</button>`;
    } else if (s === 'opened') {
      actionsHtml = `
        <button class="capsule__btn" data-act="read">Read again</button>
        ${copyLinkBtn}${shareBtn}
        <button class="capsule__btn capsule__btn--danger" data-act="delete">Discard</button>`;
    } else {
      sealedNote = `<p class="capsule__sealed">Sealed — cannot be edited</p>`;
      actionsHtml = `
        ${copyLinkBtn}${shareBtn}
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
      ${sealedNote}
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
        } else if (act === 'share') {
          shareLetterLink(capsule, () => copyCapsuleLink(capsule, btn));
        } else if (act === 'open' || act === 'read') {
          openCapsuleExperience(capsule.id);
        }
      });
    });

    // Start live countdown
    if (s === 'waiting') {
      const cd = card.querySelector(`[data-countdown="${CSS.escape(String(capsule.id))}"]`);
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
        (didSave.length ? ': ' + didSave.map(c => escapeHtml(letterLine(c))).join(', ') : '') + '.</p>';
      if (didNotSave.length) {
        html += '<p>' + didNotSave.length + ' did not save: ' +
          didNotSave.map(c => escapeHtml(letterLine(c))).join(', ') +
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
     ARRIVAL — recipient side (a private link #/l/<id>.<key>)
     No account. The server holds only scrambled text; we open it
     here with the key from the link. Letter text is rendered with
     textContent only — never innerHTML. The key is never stored
     anywhere unless the visitor clicks "Save a copy".
  ---------------------------------------------------------- */
  const arrival = {
    id: null, key: null,
    receivedAtMs: 0,
    unlockAt: null,
    timer: null,
    tries: 0,
    paused: false,
    gen: 0, // bumps on every route entry / manual retry, so a pending
    letter: null,
  };
  let arrivalSealedRow = null; // the row we are counting down from
  const RETRY_DELAYS = [2000, 5000, 10000, 10000, 10000]; // 2/5/10 s, cap 5 tries

  function cancelArrival() {
    stopArrivalTimer();
    arrivalSealedRow = null;
    arrival.tries = 0;
    arrival.paused = false;
  }

  function stopArrivalTimer() {
    if (arrival.timer) { clearInterval(arrival.timer); arrival.timer = null; }
  }

  function focusArrivalHeading() {
    if (el.arrivalHeading && el.arrivalHeading.focus) el.arrivalHeading.focus();
  }

  function resetArrivalDom() {
    el.arrivalSealed.hidden = true;
    el.arrivalLetter.hidden = true;
    el.arrivalActions.hidden = true;
    el.arrivalStatus.textContent = 'Checking...';
    el.arrivalHeading.textContent = 'A letter is waiting';
    el.arrivalTo.textContent = '—';
    el.arrivalFrom.textContent = '—';
    el.arrivalWritten.textContent = '—';
    el.arrivalUntil.textContent = '—';
    el.arrivalCount.textContent = '—';
    el.arrivalDelivered.hidden = true;
    el.arrivalBody.replaceChildren();
    el.arrivalPhoto.hidden = true;
    el.arrivalPhoto.removeAttribute('src');
    el.arrivalSaveBtn.disabled = false;
    el.arrivalSaveBtn.textContent = 'Save a copy to my Vault';
    arrival.letter = null;
  }

  function startArrivalRoute(id, key) {
    cancelArrival();
    arrival.gen++;
    arrival.id = id;
    arrival.key = key;
    arrival.receivedAtMs = Date.now();
    resetArrivalDom();
    showView('arrival');
    fetchArrival();
  }

  function manualArrivalRetry() {
    if (!arrival.id) return;
    arrival.tries = 0;
    arrival.gen++;
    resetArrivalDom();
    fetchArrival();
  }

  function fetchArrival() {
    const gen = arrival.gen;
    window.TCStore.ServerStore(window.TC_CONFIG).get(arrival.id)
      .then(row => {
        if (gen !== arrival.gen) return; // route changed mid-flight
        if (row === null) {
          showArrivalError('We could not find this letter. The link may be incomplete or the letter may not exist.');
          return;
        }
        arrival.unlockAt = row.unlockAt;
        const st = window.TCArrival.arrivalState({
          unlockAt: row.unlockAt,
          serverNow: row.serverNow,
          receivedAtMs: arrival.receivedAtMs,
          nowMs: Date.now(),
        });
        if (st.due) {
          if (row.released && row.iv && row.ct) {
            stopArrivalTimer();
            decryptAndRender(row);
          } else {
            // Past the clock but not released yet — check again.
            showArrivalChecking();
            scheduleRetry(gen);
          }
        } else {
          showArrivalSealed(row);
        }
      })
      .catch(e => {
        if (gen !== arrival.gen) return; // route changed mid-flight
        // ServerStore's plain error text: not configured, or network.
        if (e && e.message === 'ServerStore not configured') {
          showArrivalError(e.message);
        } else {
          showArrivalChecking();
          scheduleRetry(gen);
        }
      });
  }

  function showArrivalChecking() {
    el.arrivalStatus.textContent = 'Almost there. Checking again...';
  }

  function scheduleRetry(gen) {
    if (arrival.tries >= RETRY_DELAYS.length) {
      showArrivalError('Almost there. We could not reach the letter yet.');
      return;
    }
    arrival.tries++;
    setTimeout(() => {
      if (gen !== arrival.gen) return; // route changed while we waited
      if (arrival.tries === RETRY_DELAYS.length) el.arrivalActions.hidden = false;
      fetchArrival();
    }, RETRY_DELAYS[arrival.tries - 1]);
  }

  function showArrivalError(msg, showRetry = true) {
    stopArrivalTimer();
    arrivalSealedRow = null;
    el.arrivalSealed.hidden = true;
    el.arrivalLetter.hidden = true;
    el.arrivalStatus.textContent = msg;
    el.arrivalHeading.textContent = 'A letter is waiting';
    el.arrivalActions.hidden = !showRetry;
    focusArrivalHeading();
  }

  /* A link that does not parse cannot be retried — the address itself
     is what is wrong. Stay on the arrival view, explain, no Retry. */
  function showArrivalIncompleteLink() {
    cancelArrival();
    arrival.gen++;
    arrival.id = null;
    arrival.key = null;
    resetArrivalDom();
    showView('arrival');
    showArrivalError('This link looks incomplete. Ask the sender to share it again.', false);
  }

  function showArrivalSealed(row) {
    el.arrivalStatus.textContent = '';
    el.arrivalSealed.hidden = false;
    el.arrivalLetter.hidden = true;
    el.arrivalActions.hidden = true;
    el.arrivalHeading.textContent = 'A letter is waiting';
    el.arrivalUntil.textContent = 'Sealed until ' + formatDateTimeLocal(row.unlockAt);
    el.arrivalCount.textContent = window.TCArrival.formatChronometer(
      window.TCArrival.arrivalState({
        unlockAt: row.unlockAt,
        serverNow: row.serverNow,
        receivedAtMs: arrival.receivedAtMs,
        nowMs: Date.now(),
      }).msRemaining
    );
    startArrivalCountdown(row);
    focusArrivalHeading();
  }

  function startArrivalCountdown(row) {
    stopArrivalTimer();
    arrivalSealedRow = row;
    arrival.timer = setInterval(tickArrival, 1000); // 1 s chronometer
  }

  function tickArrival() {
    if (!arrivalSealedRow) return;
    const st = window.TCArrival.arrivalState({
      unlockAt: arrivalSealedRow.unlockAt,
      serverNow: arrivalSealedRow.serverNow,
      receivedAtMs: arrival.receivedAtMs,
      nowMs: Date.now(),
    });
    el.arrivalCount.textContent = window.TCArrival.formatChronometer(st.msRemaining);
    if (st.due) {
      stopArrivalTimer();
      arrivalSealedRow = null;
      fetchArrival(); // the clock says due — refetch for the release
    }
  }

  // Pause the countdown while the tab is hidden, resume on return.
  function handleArrivalVisibility() {
    if (document.visibilityState === 'hidden') {
      stopArrivalTimer();
      arrival.paused = !!arrivalSealedRow;
    } else if (arrival.paused) {
      arrival.paused = false;
      if (arrivalSealedRow) startArrivalCountdown(arrivalSealedRow);
    }
  }

  async function decryptAndRender(row) {
    const gen = arrival.gen;
    el.arrivalStatus.textContent = 'Opening your letter...';
    let key;
    try {
      key = await window.TCCrypto.importKey(arrival.key);
    } catch (e) {
      if (gen !== arrival.gen) return;
      showArrivalError(e && e.message ? e.message : 'Could not open this letter.');
      return;
    }
    if (gen !== arrival.gen) return;
    let letter;
    try {
      letter = await window.TCCrypto.decryptLetter({ v: 1, iv: row.iv, ct: row.ct }, key);
    } catch (e) {
      if (gen !== arrival.gen) return;
      showArrivalError(e && e.message ? e.message : 'Could not open this letter.');
      return;
    }
    if (gen !== arrival.gen) return;
    renderArrivalLetter(letter);
  }

  function renderArrivalLetter(letter) {
    el.arrivalSealed.hidden = true;
    el.arrivalStatus.textContent = 'Your letter has arrived.';
    el.arrivalHeading.textContent = 'Your letter has arrived';
    el.arrivalLetter.hidden = false;
    el.arrivalActions.hidden = true;

    el.arrivalTo.textContent = letter.to || '—';
    el.arrivalFrom.textContent = letter.from || '—';
    el.arrivalWritten.textContent = letter.writtenAt ? formatLongDate(letter.writtenAt) : '—';

    // Body split on newlines into <p>, each via textContent only.
    el.arrivalBody.replaceChildren();
    String(letter.body || '').split('\n').forEach(line => {
      const p = document.createElement('p');
      p.textContent = line;
      el.arrivalBody.appendChild(p);
    });

    const photo = window.TCArrival.safePhotoSrc(letter.photo);
    if (photo) {
      el.arrivalPhoto.src = photo;
      el.arrivalPhoto.hidden = false;
    } else {
      el.arrivalPhoto.hidden = true;
      el.arrivalPhoto.removeAttribute('src');
    }

    if (letter.writtenAt) {
      const days = window.TCArrival.deliveredDays(letter.writtenAt, Date.now());
      el.arrivalDelivered.textContent = `Delivered after ${days} day${days === 1 ? '' : 's'}`;
      el.arrivalDelivered.hidden = false;
    } else {
      el.arrivalDelivered.hidden = true;
    }

    arrival.letter = letter;
    focusArrivalHeading();
  }

  function saveArrivalCopy() {
    if (!arrival.letter) return;
    const letter = arrival.letter;
    const nowIso = new Date().toISOString();
    const openDate = arrival.unlockAt
      ? new Date(arrival.unlockAt).toISOString().slice(0, 10)
      : nowIso.slice(0, 10);
    const capsule = {
      id: 'recv-' + arrival.id,
      recipient: letter.to || '',
      sender: letter.from || null,
      subject: null,
      message: String(letter.body || ''),
      openDate,
      image: window.TCArrival.safePhotoSrc(letter.photo) || null,
      createdAt: nowIso,
      sealedAt: nowIso,
      openedAt: nowIso,
      status: 'opened',
      received: true,
      receivedFrom: arrival.id,
    };
    const list = loadCapsules();
    list.push(capsule);
    if (!saveCapsules(list)) return; // quota toast already shown
    el.arrivalSaveBtn.disabled = true;
    el.arrivalSaveBtn.textContent = 'Saved to your Vault';
    showToast('Saved a copy to your Vault.');
  }

  function formatDateTimeLocal(value) {
    return new Date(value).toLocaleString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  /* ----------------------------------------------------------
     SHARE (sender side) — Web Share API with a copy fallback
  ---------------------------------------------------------- */
  function shareLetterLink(capsule, onFallback) {
    if (!capsule || !capsule.keyB64) { onFallback(); return; }
    const link = window.TCLink.buildLink(linkBase(), capsule.id, capsule.keyB64);
    const text = 'A letter for you. It opens on ' + formatLongDate(capsule.openDate) + '.';
    if (navigator.share) {
      navigator.share({ title: 'A letter for you', text, url: link }).catch(() => {});
    } else {
      onFallback();
    }
  }

  function shareSealedLetter() {
    if (!state.lastSealed) return;
    shareLetterLink(state.lastSealed, copySealedLink);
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

    // Delegated view actions (data-tc-action) — replaces the old inline
    // onclick handlers so the page works under a script-src 'self' CSP.
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-tc-action]');
      if (!target) return;
      // Let the browser handle new tabs / new windows / middle-click.
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
      const action = target.dataset.tcAction;
      const handler = {
        home: () => showView('home'),
        compose: () => startNewLetter(),
        vault: () => showView('vault'),
      }[action];
      if (!handler) return;
      if (target.tagName === 'A') e.preventDefault();
      handler();
    });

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

    // Recipient-side arrival view actions
    el.arrivalRetryBtn.addEventListener('click', manualArrivalRetry);
    el.arrivalSaveBtn.addEventListener('click', saveArrivalCopy);
    el.arrivalPrintBtn.addEventListener('click', () => window.print());
    el.arrivalWriteBackBtn.addEventListener('click', startNewLetter);

    // Sender-side Share button (Sealed screen)
    el.shareLinkBtn.addEventListener('click', shareSealedLetter);

    // Pause the sealed countdown while the tab is hidden
    document.addEventListener('visibilitychange', handleArrivalVisibility);

    // Recipient links (#/l/<id>.<key>): run on load and on hashchange.
    window.addEventListener('hashchange', handleHashRoute);

    // Initial route
    const boot = window.TCLink.parseLink(window.location.hash);
    if (boot) {
      startArrivalRoute(boot.id, boot.key);
    } else if (/^#?\/l\//.test(window.location.hash)) {
      showArrivalIncompleteLink();
    } else {
      showView('home');
    }

    // Vault backup actions (P3)
    el.vaultExportBtn.addEventListener('click', exportBackup);
    el.vaultImportBtn.addEventListener('click', () => el.vaultImportInput.click());
    el.vaultImportInput.addEventListener('change', () => {
      const f = el.vaultImportInput.files && el.vaultImportInput.files[0];
      if (f) importBackupFile(f);
      el.vaultImportInput.value = ''; // allow the same file to be chosen again
    });

    // Default seal hint
    checkSealReady();
  }

  /* ----------------------------------------------------------
     ROUTING — recipient links
  ---------------------------------------------------------- */
  function handleHashRoute() {
    const hash = window.location.hash;
    const parsed = window.TCLink.parseLink(hash);
    if (parsed) {
      startArrivalRoute(parsed.id, parsed.key);
      return;
    }
    if (/^#?\/l\//.test(hash)) {
      // Looks like a recipient link but does not parse: stay on the
      // arrival view and explain, do not silently drop to home.
      showArrivalIncompleteLink();
      return;
    }
    if (!el.views.arrival.hidden) {
      // The link is gone (browser Back to a non-link URL): settle to home.
      cancelArrival();
      showView('home');
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  // Expose minimal API (used by the home-envelope fallback and tests)
  window.TC = {
    showView,
    startNewLetter,
  };
})();