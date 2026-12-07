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
  const MAX_IMAGE_WIDTH = 640;
  const IMAGE_QUALITY   = 0.7;

  /* ----------------------------------------------------------
     STATE
  ---------------------------------------------------------- */
  const state = {
    currentPhotoDataUrl: null,
    recipientType: 'self',
    moods: [],
    countdownTimers: new Map(),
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
    el.postmarkDate   = document.getElementById('postmarkDate');
    el.paperDate      = document.getElementById('paperDate');
    el.recipient      = document.getElementById('recipientName');
    el.recipientEmail = document.getElementById('recipientEmail');
    el.recipientBtns  = document.querySelectorAll('.recipient-btn');
    el.sender         = document.getElementById('senderName');
    el.message        = document.getElementById('letterMessage');
    el.charCount      = document.getElementById('charCount');
    el.letterDate     = document.getElementById('letterDate');
    el.arrivalText    = document.getElementById('arrivalText');
    el.arrivalBlock   = document.querySelector('.arrival');
    el.presets        = document.querySelectorAll('.preset');
    el.photoInput     = document.getElementById('photoInput');
    el.photoPreview   = document.getElementById('photoPreview');
    el.photoText      = document.getElementById('photoText');
    el.moodChips      = document.querySelectorAll('.mood-chip');
    el.sealBtn        = document.getElementById('sealBtn');
    el.sealHint       = document.getElementById('sealHint');
    el.vaultList      = document.getElementById('vaultList');
    el.sealOverlay    = document.getElementById('sealOverlay');
    el.sealReceipt    = document.getElementById('sealReceipt');
    el.openIntro      = document.getElementById('openIntro');
    el.openIntroDate  = document.getElementById('openIntroDate');
    el.openEnvelopeBtn= document.getElementById('openEnvelopeBtn');
    el.letterReveal   = document.getElementById('letterReveal');
    el.openedRecipient= document.getElementById('openedRecipient');
    el.openedDate     = document.getElementById('openedDate');
    el.openedMessage  = document.getElementById('openedMessage');
    el.openedPhoto    = document.getElementById('openedPhoto');
    el.backToVaultBtn = document.getElementById('backToVaultBtn');
    el.toast          = document.getElementById('toast');
    el.homeVaultCount = document.getElementById('homeVaultCount');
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

  function todayISO() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString().split('T')[0];
  }

  function uid() {
    const d = new Date();
    const stamp = d.getFullYear().toString().slice(2)
      + String(d.getMonth() + 1).padStart(2, '0')
      + String(d.getDate()).padStart(2, '0');
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `TC-${stamp}-${rand}`;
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

  function saveCapsules(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      console.error('Storage full', e);
      showToast('The drawer is too full. Try removing older letters.');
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
      case 'waiting': return { label: 'Sealed', cls: 'waiting' };
      case 'ready':   return { label: 'Ready',  cls: 'ready'   };
      case 'opened':  return { label: 'Opened', cls: 'opened'  };
      case 'draft':   return { label: 'Draft',  cls: 'draft'   };
      default:        return { label: '—',      cls: ''        };
    }
  }

  /* ----------------------------------------------------------
     VIEW ROUTER
  ---------------------------------------------------------- */
  function showView(name) {
    Object.keys(el.views).forEach(k => {
      if (el.views[k]) el.views[k].hidden = (k !== name);
    });
    el.navLinks.forEach(l => {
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
    if (name !== 'open') {
      el.openIntro.hidden = false;
      el.letterReveal.hidden = true;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startNewLetter() {
    showView('compose');
  }

  /* ----------------------------------------------------------
     COMPOSE INITIALISATION
  ---------------------------------------------------------- */
  function initCompose() {
    el.letterDate.min = todayISO();
    updatePaperDate();
    updatePostmarkDate();

    // Character count
    el.message.addEventListener('input', () => {
      el.charCount.textContent = el.message.value.length;
      checkSealReady();
      saveDraft();
    });

    el.recipient.addEventListener('input', checkSealReady);
    el.sender.addEventListener('input', checkSealReady);

    // Date change
    el.letterDate.addEventListener('change', () => {
      updateArrivalText();
      checkSealReady();
      el.presets.forEach(p => p.classList.remove('is-active'));
    });

    // Presets
    el.presets.forEach(btn => {
      btn.addEventListener('click', () => {
        const months = parseInt(btn.dataset.months, 10);
        const d = new Date();
        d.setMonth(d.getMonth() + months);
        el.letterDate.value = d.toISOString().split('T')[0];
        updateArrivalText();
        checkSealReady();
        el.presets.forEach(p => p.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });

    // Photo
    el.photoInput.addEventListener('change', handlePhotoUpload);

    // Recipient toggle
    el.recipientBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        el.recipientBtns.forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        state.recipientType = btn.dataset.recipient;
        if (state.recipientType === 'other') {
          el.recipientEmail.hidden = false;
        } else {
          el.recipientEmail.hidden = true;
          el.recipientEmail.value = '';
        }
        checkSealReady();
      });
    });

    // Mood chips
    el.moodChips.forEach(chip => {
      chip.addEventListener('click', () => {
        chip.classList.toggle('is-active');
        const mood = chip.dataset.mood;
        if (state.moods.includes(mood)) {
          state.moods = state.moods.filter(m => m !== mood);
        } else {
          state.moods.push(mood);
        }
      });
    });

    // Seal
    el.sealBtn.addEventListener('click', handleSeal);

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
  }

  function updatePostmarkDate() {
    if (!el.postmarkDate) return;
    const d = new Date();
    const day  = String(d.getDate()).padStart(2, '0');
    const mon  = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    const yr   = d.getFullYear();
    el.postmarkDate.textContent = `${day} ${mon} ${yr}`;
  }

  function updateHomePostmarkDate() {
    if (!el.homePostmarkDate) return;
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const mon = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    el.homePostmarkDate.textContent = `${day} ${mon} ${d.getFullYear()}`;
  }

  function updateHomeVaultCount() {
    if (!el.homeVaultCount) return;
    const n = loadCapsules().filter(c => {
      const s = getCapsuleState(c);
      return s === 'waiting' || s === 'ready';
    }).length;
    const verb = n === 1 ? 'letter is' : 'letters are';
    el.homeVaultCount.innerHTML = `<strong>${n}</strong> ${verb} waiting in your vault.`;
  }

  function initHomeEnvelope() {
    if (!el.homeEnvelope) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    el.homeEnvelope.addEventListener('click', () => {
      if (reducedMotion) {
        startNewLetter();
        return;
      }
      el.homeEnvelope.classList.add('is-opening');
      window.setTimeout(() => {
        el.homeEnvelope.classList.remove('is-opening');
        startNewLetter();
      }, 680);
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
  function updateArrivalText() {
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
        sender: el.sender.value,
        message: el.message.value,
        date: el.letterDate.value,
        photo: state.currentPhotoDataUrl,
        moods: state.moods,
        recipientType: state.recipientType,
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
      if (!el.message.value && d.message) {
        el.message.value = d.message;
        el.charCount.textContent = d.message.length;
      }
      if (!el.letterDate.value && d.date) el.letterDate.value = d.date;
      if (d.photo && !state.currentPhotoDataUrl) {
        state.currentPhotoDataUrl = d.photo;
        el.photoPreview.src = d.photo;
        el.photoPreview.hidden = false;
        el.photoText.textContent = 'Change photograph';
      }
      if (Array.isArray(d.moods)) {
        state.moods = d.moods;
        el.moodChips.forEach(c => {
          if (d.moods.includes(c.dataset.mood)) c.classList.add('is-active');
        });
      }
      if (d.recipientType === 'other') {
        state.recipientType = 'other';
        el.recipientBtns.forEach(b => b.classList.toggle('is-active', b.dataset.recipient === 'other'));
        el.recipientEmail.hidden = false;
      }
      updateArrivalText();
    } catch (_) {}
  }

  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
  }

  /* ----------------------------------------------------------
     PHOTO HANDLING
  ---------------------------------------------------------- */
  function handlePhotoUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Only photographic memories, please.');
      el.photoInput.value = '';
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showToast('That image is too large (max 8 MB).');
      el.photoInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > MAX_IMAGE_WIDTH) {
          height = Math.round((height * MAX_IMAGE_WIDTH) / width);
          width = MAX_IMAGE_WIDTH;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        try {
          state.currentPhotoDataUrl = canvas.toDataURL('image/jpeg', IMAGE_QUALITY);
          el.photoPreview.src = state.currentPhotoDataUrl;
          el.photoPreview.hidden = false;
          el.photoText.textContent = 'Change photograph';
          saveDraft();
        } catch (_) {
          showToast('The photograph could not be kept.');
        }
      };
      img.onerror = () => showToast('That image could not be read.');
      img.src = ev.target.result;
    };
    reader.onerror = () => showToast('That file could not be read.');
    reader.readAsDataURL(file);
  }

  /* ----------------------------------------------------------
     SEAL READINESS
  ---------------------------------------------------------- */
  function checkSealReady() {
    const hasRecipient = el.recipient.value.trim().length > 0;
    const hasMessage   = el.message.value.trim().length > 0;
    const hasDate      = !!el.letterDate.value;
    const futureDate   = hasDate && new Date(el.letterDate.value) > new Date();
    const needsEmail   = state.recipientType === 'other';
    const hasEmail     = !needsEmail || /\S+@\S+\.\S+/.test(el.recipientEmail.value.trim());

    const ready = hasRecipient && hasMessage && hasDate && futureDate && hasEmail;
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
    } else if (!hasEmail) {
      el.sealHint.textContent = 'Add a valid email for your recipient.';
    } else {
      el.sealHint.textContent = 'Fill in the recipient, date, and letter to seal.';
    }
  }

  /* ----------------------------------------------------------
     SEAL
  ---------------------------------------------------------- */
  async function handleSeal() {
    const recipient = el.recipient.value.trim();
    const sender    = el.sender.value.trim();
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

    el.sealBtn.disabled = true;

    const capsule = {
      id: uid(),
      recipient,
      sender,
      message,
      openDate,
      createdAt: new Date().toISOString(),
      sealedAt:  new Date().toISOString(),
      openedAt:  null,
      status: 'sealed',
      image: state.currentPhotoDataUrl || null,
      moods: state.moods.slice(),
      recipientType: state.recipientType,
      recipientEmail: state.recipientType === 'other' ? el.recipientEmail.value.trim() : null,
    };

    const list = loadCapsules();
    list.push(capsule);
    if (!saveCapsules(list)) {
      el.sealBtn.disabled = false;
      return;
    }

    // Show the sealing overlay animation
    await playSealAnimation(capsule.id);

    // Clean up
    clearDraft();
    resetComposeForm();
    showView('vault');
    showToast('Your letter has been sealed.');
  }

  function playSealAnimation(capsuleId) {
    return new Promise(resolve => {
      el.sealOverlay.hidden = false;
      void el.sealOverlay.offsetWidth;
      el.sealOverlay.classList.add('is-visible');

      el.sealReceipt.textContent = `№ ${capsuleId}`;

      // Reset animation by cloning the stage
      const stage = el.sealOverlay.querySelector('.seal-overlay__stage');
      const fresh = stage.cloneNode(true);
      stage.parentNode.replaceChild(fresh, stage);

      // After ~3.7s, close
      setTimeout(() => {
        el.sealOverlay.classList.remove('is-visible');
        setTimeout(() => {
          el.sealOverlay.hidden = true;
          resolve();
        }, 400);
      }, 3700);
    });
  }

  function resetComposeForm() {
    el.recipient.value = '';
    el.sender.value = '';
    el.message.value = '';
    el.letterDate.value = '';
    el.recipientEmail.value = '';
    el.recipientEmail.hidden = true;
    el.charCount.textContent = '0';
    el.arrivalText.textContent = '—';
    el.arrivalBlock.classList.remove('is-error');
    el.photoPreview.hidden = true;
    el.photoPreview.src = '';
    el.photoInput.value = '';
    el.photoText.textContent = 'Attach a photograph';
    state.currentPhotoDataUrl = null;
    state.moods = [];
    state.recipientType = 'self';
    el.moodChips.forEach(c => c.classList.remove('is-active'));
    el.recipientBtns.forEach(b => b.classList.toggle('is-active', b.dataset.recipient === 'self'));
    el.presets.forEach(p => p.classList.remove('is-active'));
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

  function buildCapsuleCard(capsule) {
    const s = getCapsuleState(capsule);
    const meta = stateMeta(s);

    const card = document.createElement('article');
    card.className = 'capsule';
    if (s === 'waiting') card.classList.add('is-locked');

    const moodHtml = (capsule.moods && capsule.moods.length)
      ? `<span class="capsule__mood">${escapeHtml(capsule.moods[0])}</span>`
      : '';

    const photoHtml = capsule.image
      ? `<span class="capsule__photo">✧ photograph enclosed</span>`
      : '';

    // Countdown block
    const countdownHtml = (s === 'waiting')
      ? `<div class="capsule__countdown" data-countdown="${capsule.id}">Opens in — </div>`
      : (s === 'ready'
        ? `<div class="capsule__countdown">The day has arrived.</div>`
        : `<div class="capsule__countdown">Kept safely.</div>`);

    let actionsHtml = '';
    if (s === 'ready') {
      actionsHtml = `
        <button class="capsule__btn capsule__btn--primary" data-act="open">Break the seal</button>
        <button class="capsule__btn capsule__btn--danger" data-act="delete">Discard</button>`;
    } else if (s === 'opened') {
      actionsHtml = `
        <button class="capsule__btn" data-act="read">Read again</button>
        <button class="capsule__btn capsule__btn--danger" data-act="delete">Discard</button>`;
    } else {
      actionsHtml = `
        <button class="capsule__btn" disabled>Sealed — cannot be edited</button>
        <button class="capsule__btn capsule__btn--danger" data-act="delete">Discard</button>`;
    }

    card.innerHTML = `
      <div class="capsule__head">
        <div class="capsule__to"><span>To:</span>${escapeHtml(capsule.recipient)}</div>
        <div class="capsule__wax" aria-hidden="true">TC</div>
      </div>
      <span class="capsule__badge capsule__badge--${meta.cls}">${meta.label}</span>
      ${moodHtml}
      ${countdownHtml}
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
      ${photoHtml}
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
      node.textContent = `Opens in ${d} day${d === 1 ? '' : 's'}, ${h}h ${m}m`;
    };
    tick();
    const t = setInterval(tick, 60000); // every minute
    state.countdownTimers.set(capsule.id, t);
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

    initCompose();
    initHomeEnvelope();
    initNavToggle();
    updateHomeVaultCount();
    updateHomePostmarkDate();

    // Back button from open view
    el.backToVaultBtn.addEventListener('click', () => showView('vault'));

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