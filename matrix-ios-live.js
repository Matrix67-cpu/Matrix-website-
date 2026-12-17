/* Batch 5: iOS-live layer — floating nav with sparkles-only AI button,
   optional sound (off by default), confetti celebration. Additive; uses
   existing app functions only, no data/feature changes. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Optional sound: OFF by default, toggle stored locally ---- */
  var SOUND_KEY = 'matrix-live-sound';
  function soundOn() { try { return localStorage.getItem(SOUND_KEY) === '1'; } catch (e) { return false; } }
  var audioCtx = null;
  function blip(freq, delay, dur) {
    if (!soundOn()) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var t = audioCtx.currentTime + (delay || 0);
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.18));
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + (dur || 0.18) + 0.05);
    } catch (e) { /* sound is optional */ }
  }
  function playTap() { blip(660, 0, 0.12); }
  function playCelebrate() { [523, 659, 784, 1047].forEach(function (f, i) { blip(f, i * 0.09, 0.22); }); }

  /* ---- Confetti celebration (light, reduced-motion safe) ---- */
  function confetti() {
    if (reduced) return;
    var host = document.createElement('div');
    host.className = 'matrix-live-confetti';
    host.setAttribute('aria-hidden', 'true');
    var colors = ['#e50914', '#ff6b73', '#ffb14b', '#ffd166', '#ffffff', '#ff8fab'];
    for (var i = 0; i < 42; i++) {
      var p = document.createElement('i');
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--spin', (360 + Math.random() * 540) + 'deg');
      p.style.setProperty('--fall', (1.25 + Math.random() * 0.9) + 's');
      p.style.animationDelay = (Math.random() * 0.25) + 's';
      if (i % 3 === 0) p.style.borderRadius = '50%';
      host.appendChild(p);
    }
    document.body.appendChild(host);
    setTimeout(function () { host.remove(); }, 2600);
  }
  window.matrixLiveCelebrate = function () { confetti(); playCelebrate(); };

  /* Hook existing exam celebration: add confetti + sound on correct answers */
  function hookCelebration() {
    if (typeof window.showMatrixExamCelebration !== 'function' || window.showMatrixExamCelebration.__liveHooked) return;
    var original = window.showMatrixExamCelebration;
    window.showMatrixExamCelebration = function (kind) {
      original(kind);
      if (kind !== 'wrong') window.matrixLiveCelebrate();
    };
    window.showMatrixExamCelebration.__liveHooked = true;
  }

  /* ---- Floating nav: sparkles-only AI button centered, no text ---- */
  var ICONS = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 9.5V20h11V9.5"/></svg>',
    files: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.7 4.8 2.2 6.9 7 7.6-4.8.7-6.3 2.8-7 7.6-.7-4.8-2.2-6.9-7-7.6 4.8-.7 6.3-2.8 7-7.6Z"/><path d="M19 14.5c.3 2 .9 2.8 2.8 3.1-1.9.3-2.5 1.1-2.8 3.1-.3-2-.9-2.8-2.8-3.1 1.9-.3 2.5-1.1 2.8-3.1Z"/><path d="M5.2 3.2c.25 1.6.75 2.25 2.3 2.5-1.55.25-2.05.9-2.3 2.5-.25-1.6-.75-2.25-2.3-2.5 1.55-.25 2.05-.9 2.3-2.5Z"/></svg>',
    exams: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4v13H7Z"/><path d="M14 3.5v4h4M9.5 12h5M9.5 15.5h5"/></svg>',
    account: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/></svg>'
  };
  function call(name, arg) {
    playTap();
    if (typeof window[name] === 'function') window[name](arg);
  }
  function buildNav() {
    if (document.querySelector('.matrix-live-nav')) return;
    var nav = document.createElement('nav');
    nav.className = 'matrix-live-nav';
    nav.setAttribute('aria-label', 'التنقل الرئيسي');
    nav.innerHTML =
      '<button type="button" class="is-active" data-live-nav="home">' + ICONS.home + '<span>الرئيسية</span></button>' +
      '<button type="button" data-live-nav="library">' + ICONS.files + '<span>ملفات</span></button>' +
      '<button type="button" class="matrix-live-ai" data-live-nav="ai" aria-label="مساعد MATRIX الذكي" title="مساعد MATRIX الذكي">' + ICONS.sparkles + '</button>' +
      '<button type="button" data-live-nav="exams">' + ICONS.exams + '<span>اختبارات</span></button>' +
      '<button type="button" data-live-nav="account">' + ICONS.account + '<span>حسابي</span></button>';
    nav.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-live-nav]');
      if (!btn) return;
      var target = btn.getAttribute('data-live-nav');
      nav.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-active', b === btn && target !== 'ai'); });
      if (target === 'home') call('goHome');
      else if (target === 'library') call('openSection', 'library');
      else if (target === 'exams') call('openSection', 'exams');
      else if (target === 'account') call('handleMenuAuthAction');
      else if (target === 'ai') call('openMatrixAIEntry');
    });
    document.body.appendChild(nav);
  }

  /* ---- Sound toggle inside the side menu ---- */
  function buildSoundToggle() {
    var menu = document.querySelector('.site-menu-list');
    if (!menu || menu.querySelector('.matrix-live-sound')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'matrix-live-sound';
    btn.setAttribute('aria-pressed', soundOn() ? 'true' : 'false');
    function render() {
      btn.innerHTML = '<span aria-hidden="true">' + (soundOn() ? '🔊' : '🔇') + '</span><span>المؤثرات الصوتية</span>' +
        '<span class="live-sound-state">' + (soundOn() ? 'مفعّلة' : 'مغلقة') + '</span>';
      btn.setAttribute('aria-pressed', soundOn() ? 'true' : 'false');
    }
    btn.addEventListener('click', function () {
      try { localStorage.setItem(SOUND_KEY, soundOn() ? '0' : '1'); } catch (e) {}
      render();
      if (soundOn()) playCelebrate();
    });
    render();
    var themeToggle = menu.querySelector('#matrixAppearanceToggle');
    if (themeToggle && themeToggle.parentNode === menu) menu.insertBefore(btn, themeToggle.nextSibling);
    else menu.appendChild(btn);
  }

  function init() { buildNav(); buildSoundToggle(); hookCelebration(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  /* App scripts may define celebration after us; retry hook briefly */
  var tries = 0;
  var timer = setInterval(function () {
    hookCelebration();
    if (++tries > 20 || (window.showMatrixExamCelebration && window.showMatrixExamCelebration.__liveHooked)) clearInterval(timer);
  }, 500);
})();

/* Batch 6: galaxy stars + teleport indicator, Dynamic Island study timer,
   AI quick-suggestion chips. Additive, existing functions only. */
(function () {
  'use strict';
  function galaxyNav() {
    var nav = document.querySelector('.matrix-live-nav');
    if (!nav || nav.querySelector('.live-stars')) return;
    var stars = document.createElement('span');
    stars.className = 'live-stars'; stars.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 26; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 98) + '%';
      s.style.top = (Math.random() * 82) + '%';
      s.style.animationDelay = (Math.random() * 2.6) + 's';
      stars.appendChild(s);
    }
    var tele = document.createElement('span');
    tele.className = 'live-teleport'; tele.setAttribute('aria-hidden', 'true');
    nav.prepend(stars); nav.prepend(tele);
    function move(btn) {
      if (!btn || btn.classList.contains('matrix-live-ai')) { tele.classList.remove('on'); return; }
      tele.style.left = btn.offsetLeft + 'px';
      tele.style.width = btn.offsetWidth + 'px';
      tele.classList.add('on');
    }
    nav.addEventListener('click', function (e) { move(e.target.closest('[data-live-nav]')); });
    var active = nav.querySelector('button.is-active');
    if (active) requestAnimationFrame(function () { move(active); });
  }

  function dynamicIsland() {
    /* Notification-only island: hidden until a real notification event.
       No permanent study timer bar (Mohammed, 2026-12-17). */
    if (document.querySelector('.matrix-live-island')) return;
    var island = document.createElement('div');
    island.className = 'matrix-live-island island-notify';
    island.setAttribute('role', 'status');
    island.setAttribute('aria-live', 'polite');
    island.innerHTML = '<span class="island-dot" aria-hidden="true"></span>' +
      '<span class="island-label"></span>';
    document.body.appendChild(island);
    var label = island.querySelector('.island-label');
    var hideTimer = null;
    function show(message) {
      if (!message) return;
      label.textContent = String(message).slice(0, 90);
      island.classList.add('show');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { island.classList.remove('show'); }, 4200);
    }
    island.addEventListener('click', function () { island.classList.remove('show'); });
    window.addEventListener('matrix:notify', function (e) { show(e.detail && e.detail.message); });
    var tries = 0;
    var wrapTimer = setInterval(function () {
      tries++;
      if (typeof window.MATRIXNotify === 'function' && !window.MATRIXNotify.__islandWrapped) {
        var orig = window.MATRIXNotify;
        var wrapped = function (message, type, options) {
          show(message);
          return orig.apply(this, arguments);
        };
        wrapped.__islandWrapped = true;
        window.MATRIXNotify = wrapped;
        clearInterval(wrapTimer);
      } else if (tries > 40) clearInterval(wrapTimer);
    }, 250);
  }

  function aiChips() {
    var form = document.querySelector('#matrixAssistantOverlay .assistant-chat-form');
    var input = document.getElementById('matrixAssistantInput');
    if (!form || !input || document.querySelector('.matrix-live-chips')) return;
    var chips = document.createElement('div');
    chips.className = 'matrix-live-chips';
    ['اشرح لي درسًا', 'لخّص لي ملفًا', 'اعمل لي اختبارًا سريعًا', 'إزاي أستخدم المنصة؟'].forEach(function (text) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = text;
      b.addEventListener('click', function () {
        input.value = text; input.focus();
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      chips.appendChild(b);
    });
    form.parentNode.insertBefore(chips, form);
  }

  function init6() { galaxyNav(); dynamicIsland(); aiChips(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init6, 60); });
  else setTimeout(init6, 60);
})();

/* Batch 7: approved student-home shape — progress ring, streak chip,
   continue button, AI banner, study sections. Real links only, no fake data:
   ring reflects the student hub when present, otherwise invites sign-in. */
(function () {
  'use strict';
  var SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.7 4.8 2.2 6.9 7 7.6-4.8.7-6.3 2.8-7 7.6-.7-4.8-2.2-6.9-7-7.6 4.8-.7 6.3-2.8 7-7.6Z"/></svg>';
  function go(fn, arg) { if (typeof window[fn] === 'function') window[fn](arg); }
  function build() {
    var hero = document.querySelector('.matrix-home-hero');
    var home = document.getElementById('homeView');
    if (!hero || !home || document.querySelector('.matrix-live-progress')) return;
    var copy = hero.querySelector('.matrix-home-hero-copy') || hero;
    var prog = document.createElement('div');
    prog.className = 'matrix-live-progress';
    prog.innerHTML =
      '<div class="matrix-live-ring" style="--ring:0%"><span><b>—</b><small>XP</small></span></div>' +
      '<div class="matrix-live-progress-copy">' +
      '<button type="button" class="matrix-live-chip" data-live-home="quests">🔥 سلسلة المذاكرة · مهامك اليومية</button>' +
      '<button type="button" class="matrix-live-continue" data-live-home="continue">أكمل المذاكرة ←</button>' +
      '<small style="opacity:.78">سجّل دخولك عشان يظهر تقدمك ونقاطك هنا</small></div>';
    copy.appendChild(prog);
    window.addEventListener('matrix:progress', function (e) {
      var d = (e && e.detail) || {};
      var xp = Math.max(0, Number(d.total_xp || 0));
      var ring = prog.querySelector('.matrix-live-ring');
      if (ring) {
        ring.style.setProperty('--ring', Math.min(100, xp % 100) + '%');
        var b = ring.querySelector('b'); if (b) b.textContent = xp.toLocaleString('en-US');
      }
      var chip = prog.querySelector('[data-live-home="quests"]');
      if (chip && d.current_streak != null)
        chip.textContent = '🔥 سلسلة المذاكرة · ' + Number(d.current_streak || 0) + ' يوم';
      var hint = prog.querySelector('small');
      if (hint) hint.textContent = 'رتبتك ' + (d.rank || 'E') + ' · أكمل مهامك اليومية لرفع XP';
    });

    /* No AI banner/text: sparkles star in bottom nav is the only AI button. */

    /* Subjects grid removed from home per Mohammed; subject pages/data untouched. */

    home.addEventListener('click', function (e) {
      var el = e.target.closest('[data-live-home]');
      if (!el) return;
      var t = el.getAttribute('data-live-home');
      if (t === 'ai') go('openMatrixAIEntry');
      else if (t === 'quests') go('openMatrixDailyQuests');
      else if (t === 'continue') go('openSection', 'summaries');
      else if (t === 'all') go('openSection', 'library');
      else go('openSection', t);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(build, 80); });
  else setTimeout(build, 80);
})();

/* Batch 8: alive motion — reveal on scroll, hero glow follows touch/mouse,
   gentle haptics on nav, section enter animation. Simple for students. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reveal() {
    if (reduced || !('IntersectionObserver' in window)) return;
    var els = document.querySelectorAll('.quick-card,.home-card,.matrix-live-ai-banner,.matrix-live-subjects button,.matrix-live-progress,.countdown-hero');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en, i) {
        if (en.isIntersecting) {
          en.target.style.transitionDelay = Math.min(i * 60, 240) + 'ms';
          en.target.classList.add('live-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    els.forEach(function (el) { el.classList.add('live-reveal'); io.observe(el); });
  }
  function heroGlow() {
    var hero = document.querySelector('.matrix-home-hero');
    if (!hero || reduced) return;
    hero.style.position = hero.style.position || 'relative';
    function move(e) {
      var r = hero.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width) * 100;
      var y = ((e.clientY - r.top) / r.height) * 100;
      hero.style.setProperty('--glow-x', x + '%');
      hero.style.setProperty('--glow-y', y + '%');
    }
    hero.addEventListener('pointermove', move, { passive: true });
  }
  function haptics() {
    document.addEventListener('click', function (e) {
      if (e.target.closest('.matrix-live-nav button,.matrix-live-continue,.matrix-live-ai-banner')) {
        if (navigator.vibrate) navigator.vibrate(8);
      }
    }, { passive: true });
  }
  function sectionEnter() {
    if (reduced) return;
    var obs = new MutationObserver(function () {
      document.querySelectorAll('.section-view').forEach(function (s) {
        if (s.offsetParent !== null && !s.classList.contains('live-enter')) s.classList.add('live-enter');
      });
    });
    obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style', 'class', 'hidden'] });
  }
  function init8() { reveal(); heroGlow(); haptics(); sectionEnter(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init8, 120); });
  else setTimeout(init8, 120);
})();

/* Batch 9c: inside the APK (WebView) hide "install", show "update" only
   when a newer version exists, with a Dynamic Island notification.
   On the website the install button stays as-is. */
(function () {
  'use strict';
  var ua = navigator.userAgent || '';
  var inApp = /MATRIXApp\//.test(ua) || /;\s*wv\)/.test(ua) ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  if (!inApp) return;
  function apply() {
    var btn = document.getElementById('installMatrixButton');
    if (!btn) return;
    btn.style.display = 'none';
    fetch('/version.json', { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (v) {
        var m = ua.match(/MATRIXApp\/([0-9.]+)/);
        var mine = m ? m[1].split('.').map(Number) : null;
        var theirs = String(v.versionName || '').split('.').map(Number);
        var newer = false;
        if (mine && theirs.length) {
          for (var i = 0; i < Math.max(mine.length, theirs.length); i++) {
            if ((theirs[i] || 0) !== (mine[i] || 0)) { newer = (theirs[i] || 0) > (mine[i] || 0); break; }
          }
        } else {
          var known = 1;
          try { known = parseInt(localStorage.getItem('matrix-apk-version') || '1', 10) || 1; } catch (e) {}
          newer = !!(v && v.versionCode > known);
        }
        if (newer) {
          btn.style.display = '';
          btn.disabled = false;
          btn.innerHTML = '<span aria-hidden="true">⬆️</span><span><strong>تحديث التطبيق</strong><small>نسخة ' +
            (v.versionName || v.versionCode) + ' متاحة — اضغط للتحميل</small></span>';
          btn.onclick = function () {
            if (window.MATRIXNotify) window.MATRIXNotify('جاري تحميل تحديث التطبيق…', 'success');
            var a = document.createElement('a');
            a.href = v.apkUrl || '/matrix.apk'; a.download = 'matrix.apk';
            document.body.appendChild(a); a.click(); a.remove();
          };
          window.dispatchEvent(new CustomEvent('matrix:notify', {
            detail: { message: 'في تحديث جديد لتطبيق MATRIX — من القائمة الجانبية' }
          }));
        }
      }).catch(function () { /* offline: keep install hidden inside app */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(apply, 120); });
  else setTimeout(apply, 120);
})();


/* Batch 13: electric contact sheet + admin-only contact editor.
   Student: picks a suggestion number -> WhatsApp opens directly.
   Admin (real session role via ensureAdmin + site_settings RLS): edit
   names/numbers and WhatsApp group links, saved to site settings.
   Students never see the edit tools. No numbers are printed in the sheet. */
(function () {
  'use strict';
  var WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function adminNow() {
    try { return !!(typeof isAdmin !== 'undefined' && isAdmin &&
      typeof currentRole !== 'undefined' && currentRole === 'admin' &&
      typeof currentUser !== 'undefined' && currentUser); }
    catch (e) { return false; }
  }
  function phones() {
    try { return (typeof getWhatsappPhones === 'function' ? getWhatsappPhones() : [])
      .filter(function (p) { return p && p.name && String(p.phone || '').replace(/\D/g, '').length >= 10; }); }
    catch (e) { return []; }
  }
  function groups() {
    try { return ((typeof siteSettings !== 'undefined' && siteSettings.groups) || [])
      .filter(function (g) { return g && g.name && /^https:\/\//i.test(g.url || ''); }); }
    catch (e) { return []; }
  }
  function waLink(phone) {
    var n = String(phone || '').replace(/[^0-9]/g, '').replace(/^0/, '20');
    return 'https://wa.me/' + n + '?text=' +
      encodeURIComponent('السلام عليكم، عندي اقتراح لتطوير منصة MATRIX: ');
  }
  function renderCards(box) {
    var list = phones(), gs = groups(), html = '';
    html += list.map(function (p) {
      return '<a class="matrix-electric-card" href="' + waLink(p.phone) +
        '" target="_blank" rel="noopener noreferrer" aria-label="إرسال اقتراح عبر واتساب إلى ' +
        esc(p.name) + '"><span class="wa-badge">' + WA_SVG + '</span><span><strong>' +
        esc(p.name) + '</strong><small>مسؤول الاقتراحات — اضغط وابعث اقتراحك</small></span>' +
        '<span class="go">اقترح ‹</span></a>';
    }).join('') || '<p class="matrix-contact-intro">لا توجد أرقام اقتراحات مضافة حاليًا.</p>';
    if (gs.length) {
      html += '<div class="matrix-group-cards">' + gs.map(function (g) {
        return '<a class="matrix-electric-card" href="' + esc(g.url) +
          '" target="_blank" rel="noopener noreferrer"><span class="wa-badge">' + WA_SVG +
          '</span><span><strong>' + esc(g.name) + '</strong><small>جروب واتساب</small></span>' +
          '<span class="go">انضم ‹</span></a>';
      }).join('') + '</div>';
    }
    box.innerHTML = html;
  }
  function rowHtml(kind, name, value) {
    return '<div class="matrix-admin-row" data-kind="' + kind + '">' +
      '<input data-f="name" value="' + esc(name) + '" placeholder="الاسم الظاهر" aria-label="الاسم الظاهر">' +
      '<input data-f="value" value="' + esc(value) + '" placeholder="' +
      (kind === 'phone' ? 'رقم واتساب' : 'رابط الجروب https://chat.whatsapp.com/...') +
      '" aria-label="' + (kind === 'phone' ? 'رقم واتساب' : 'رابط الجروب') + '">' +
      '<button type="button" class="del" aria-label="حذف">×</button></div>';
  }
  function renderPanel(panel) {
    panel.innerHTML =
      '<h3>أرقام الاقتراحات (الاسم + الرقم)</h3><div data-list="phone">' +
      phones().map(function (p) { return rowHtml('phone', p.name, p.phone); }).join('') + '</div>' +
      '<h3>جروبات واتساب (الاسم + الرابط)</h3><div data-list="group">' +
      groups().map(function (g) { return rowHtml('group', g.name, g.url); }).join('') + '</div>' +
      '<div class="matrix-admin-actions">' +
      '<button type="button" data-act="add-phone">＋ إضافة رقم</button>' +
      '<button type="button" data-act="add-group">＋ إضافة جروب</button>' +
      '<button type="button" class="save" data-act="save">حفظ التعديلات</button></div>' +
      '<div class="matrix-admin-msg" role="status"></div>';
    panel.querySelectorAll('.del').forEach(function (b) {
      b.onclick = function () { b.closest('.matrix-admin-row').remove(); };
    });
    panel.querySelector('[data-act="add-phone"]').onclick = function () {
      panel.querySelector('[data-list="phone"]').insertAdjacentHTML('beforeend', rowHtml('phone', '', ''));
      bindDeletes(panel);
    };
    panel.querySelector('[data-act="add-group"]').onclick = function () {
      panel.querySelector('[data-list="group"]').insertAdjacentHTML('beforeend', rowHtml('group', '', ''));
      bindDeletes(panel);
    };
    panel.querySelector('[data-act="save"]').onclick = function () { save(panel); };
  }
  function bindDeletes(panel) {
    panel.querySelectorAll('.del').forEach(function (b) {
      b.onclick = function () { b.closest('.matrix-admin-row').remove(); };
    });
  }
  function collect(panel, kind) {
    return Array.prototype.map.call(
      panel.querySelectorAll('[data-list="' + kind + '"] .matrix-admin-row'),
      function (r) {
        return { name: r.querySelector('[data-f="name"]').value.trim(),
                 value: r.querySelector('[data-f="value"]').value.trim() };
      }).filter(function (x) { return x.name || x.value; });
  }
  async function save(panel) {
    var msg = panel.querySelector('.matrix-admin-msg');
    if (typeof ensureAdmin !== 'function' || !ensureAdmin()) return;
    var ph = collect(panel, 'phone').map(function (x) { return { name: x.name, phone: x.value }; });
    var gr = collect(panel, 'group').map(function (x) { return { name: x.name, url: x.value }; });
    if (ph.some(function (p) { return !p.name || p.phone.replace(/\D/g, '').length < 10; })) {
      msg.textContent = 'أكمل اسم ورقم كل مسؤول اقتراحات.'; return;
    }
    if (gr.some(function (g) { return !g.name || !/^https:\/\//i.test(g.url); })) {
      msg.textContent = 'أكمل اسم ورابط كل جروب (يبدأ بـ https://).'; return;
    }
    try {
      var settings = Object.assign({}, siteSettings, {
        phones: ph, groups: gr, phone: (ph[0] && ph[0].phone) || ''
      });
      var res = await db.from('site_settings').upsert({ id: true, settings: settings }, { onConflict: 'id' });
      if (res.error) throw res.error;
      siteSettings = settings;
      if (typeof renderContactSettings === 'function') renderContactSettings();
      var box = document.querySelector('#matrixContactOverlay .matrix-electric-cards');
      if (box) renderCards(box);
      msg.textContent = 'تم الحفظ ✓ الطلاب هيشوفوا التعديل فورًا.';
    } catch (e) { msg.textContent = 'تعذر الحفظ: ' + (e && e.message ? e.message : e); }
  }
  function build() {
    var dialog = document.querySelector('#matrixContactOverlay .matrix-contact-dialog');
    if (!dialog || dialog.dataset.electricSheet === '1') return;
    dialog.dataset.electricSheet = '1';
    dialog.insertAdjacentHTML('afterbegin', '<div class="matrix-sheet-grab" aria-hidden="true"></div>');
    var title = document.getElementById('matrixContactTitle');
    if (title) title.textContent = 'قائمة التواصل MATRIX — اقترح علينا';
    var intro = dialog.querySelector('.matrix-contact-intro');
    if (intro) intro.textContent = 'اختر الرقم اللي عايز تقترح عليه، وهيفتح واتساب مباشرة.';
    var cards = document.createElement('div');
    cards.className = 'matrix-electric-cards';
    var options = dialog.querySelector('.matrix-contact-options');
    if (options) dialog.insertBefore(cards, options); else dialog.appendChild(cards);
    renderCards(cards);
    // Admin-only edit tools: created only for a real admin session, and
    // saving is gated again by ensureAdmin() + site_settings RLS.
    var adminZone = document.createElement('div');
    adminZone.className = 'matrix-admin-zone';
    dialog.appendChild(adminZone);
    function syncAdmin() {
      if (!adminNow()) { adminZone.innerHTML = ''; return; }
      if (adminZone.dataset.ready === '1') return;
      adminZone.dataset.ready = '1';
      adminZone.innerHTML =
        '<button type="button" class="matrix-admin-edit-btn">✎ تعديل قائمة التواصل (أدمن فقط)</button>' +
        '<div class="matrix-admin-panel" hidden></div>';
      var btn = adminZone.querySelector('.matrix-admin-edit-btn');
      var panel = adminZone.querySelector('.matrix-admin-panel');
      btn.onclick = function () {
        if (typeof ensureAdmin !== 'function' || !ensureAdmin()) return;
        panel.hidden = !panel.hidden;
        if (!panel.hidden) renderPanel(panel);
      };
    }
    syncAdmin();
    setInterval(syncAdmin, 1500);
    var overlay = document.getElementById('matrixContactOverlay');
    if (overlay && window.MutationObserver) {
      new MutationObserver(function () {
        if (overlay.classList.contains('show')) { renderCards(cards); syncAdmin(); }
      }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();

/* Batch 14b: permanently remove personal owner card from suggestion sheet. */
(function(){function kill(){var el=document.getElementById('matrixContactOwnerLink');if(el)el.remove();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',kill);else kill();})();

/* Batch 15: expanded admin powers — announcement for students and
   show/hide sections, saved to site_settings (ensureAdmin + RLS).
   WhatsApp groups already show name only; tap opens the group. */
(function () {
  'use strict';
  var lastSig = '';
  function tools() {
    try { return (typeof siteSettings !== 'undefined' && siteSettings.adminTools) || {}; }
    catch (e) { return {}; }
  }
  function apply() {
    var t = tools(), sig = JSON.stringify(t);
    if (sig === lastSig) return; lastSig = sig;
    var old = document.querySelector('.matrix-announce'); if (old) old.remove();
    if (t.announcement) {
      var b = document.createElement('div'); b.className = 'matrix-announce';
      b.textContent = t.announcement;
      var main = document.querySelector('main') || document.body;
      main.insertBefore(b, main.firstChild);
    }
    [['countdownSection', t.hideCountdown], ['contentSection', t.hideContent]].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) el.style.display = pair[1] ? 'none' : '';
    });
  }
  function adminNow() {
    try { return !!(typeof isAdmin !== 'undefined' && isAdmin &&
      typeof currentRole !== 'undefined' && currentRole === 'admin' &&
      typeof currentUser !== 'undefined' && currentUser); } catch (e) { return false; }
  }
  function injectTools(panel) {
    if (!adminNow() || panel.querySelector('.matrix-admin-tools')) return;
    var t = tools(), box = document.createElement('div');
    box.className = 'matrix-admin-tools';
    box.innerHTML = '<h3>أدوات الأدمن الإضافية</h3>' +
      '<textarea data-t="announce" placeholder="إعلان يظهر للطلاب أعلى الموقع (اتركه فارغًا للإخفاء)"></textarea>' +
      '<label><input type="checkbox" data-t="hideCountdown"> إخفاء قسم العد التنازلي عن الطلاب</label>' +
      '<label><input type="checkbox" data-t="hideContent"> إخفاء قسم المحتوى عن الطلاب</label>' +
      '<div class="matrix-admin-actions"><button type="button" class="save" data-t="save">حفظ أدوات الأدمن</button></div>' +
      '<div class="matrix-admin-msg" role="status"></div>';
    box.querySelector('[data-t="announce"]').value = t.announcement || '';
    box.querySelector('[data-t="hideCountdown"]').checked = !!t.hideCountdown;
    box.querySelector('[data-t="hideContent"]').checked = !!t.hideContent;
    box.querySelector('[data-t="save"]').onclick = async function () {
      var msg = box.querySelector('.matrix-admin-msg');
      if (typeof ensureAdmin !== 'function' || !ensureAdmin()) return;
      var next = { announcement: box.querySelector('[data-t="announce"]').value.trim(),
        hideCountdown: box.querySelector('[data-t="hideCountdown"]').checked,
        hideContent: box.querySelector('[data-t="hideContent"]').checked };
      try {
        var settings = Object.assign({}, siteSettings, { adminTools: next });
        var res = await db.from('site_settings').upsert({ id: true, settings: settings }, { onConflict: 'id' });
        if (res.error) throw res.error;
        siteSettings = settings; lastSig = ''; apply();
        msg.textContent = 'تم الحفظ ✓';
      } catch (e) { msg.textContent = 'تعذر الحفظ: ' + (e && e.message ? e.message : e); }
    };
    panel.appendChild(box);
  }
  setInterval(function () {
    apply();
    var panel = document.querySelector('.matrix-admin-panel');
    if (panel && !panel.hidden) injectTools(panel);
  }, 1500);
  apply();
})();

/* Batch 16: keep admin edit zone reachable — move it right after the
   suggestion cards so the admin sees it without long scrolling. */
(function () {
  function place() {
    var dialog = document.querySelector('#matrixContactOverlay .matrix-contact-dialog');
    var zone = dialog && dialog.querySelector('.matrix-admin-zone');
    var cards = dialog && dialog.querySelector('.matrix-electric-cards');
    if (zone && cards && zone.previousElementSibling !== cards) cards.after(zone);
  }
  setInterval(place, 1200); place();
})();

/* ===== Batch 17 performance ===== */
(function(){
  try{
    document.addEventListener('visibilitychange',function(){
      document.body.classList.toggle('perf-hidden',document.hidden);
    },{passive:true});
    function tune(scope){
      (scope||document).querySelectorAll('img:not([loading])').forEach(function(img){
        img.loading='lazy'; img.decoding='async';
      });
    }
    tune(document);
    if('MutationObserver' in window){
      var pending=false;
      new MutationObserver(function(){
        if(pending)return; pending=true;
        (window.requestIdleCallback||function(f){setTimeout(f,200)})(function(){pending=false;tune(document)});
      }).observe(document.body,{childList:true,subtree:true});
    }
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(entries){
        entries.forEach(function(e){e.target.classList.toggle('perf-offscreen',!e.isIntersecting)});
      },{rootMargin:'120px'});
      document.querySelectorAll('section,main>div').forEach(function(el){io.observe(el)});
    }
  }catch(e){}
})();
/* Lazy-load heavy non-critical modules on idle / first interaction */
(function(){
  var loaded=false;
  function load(){
    if(loaded)return; loaded=true;
    document.querySelectorAll('script[data-lazy-src]').forEach(function(tag){
      var s=document.createElement('script');
      s.src=tag.getAttribute('data-lazy-src'); s.defer=true;
      document.body.appendChild(s);
    });
  }
  if('requestIdleCallback' in window) requestIdleCallback(load,{timeout:2500});
  else setTimeout(load,1800);
  ['pointerdown','keydown'].forEach(function(ev){
    window.addEventListener(ev,load,{once:true,passive:true});
  });
})();

/* Batch 19: admin-only AI command mode on the sparkles star.
   Admin session only (real role check + ensureAdmin + site_settings RLS
   on save). Arabic voice input (Web Speech where supported) + spoken
   replies, text fallback always. Safe site-settings actions only
   (announcement, show/hide sections, suggestion contacts/groups),
   every action confirmed before execution. Students keep the normal
   study assistant. No live Muse connection is claimed: free-form
   questions go to the site's existing matrix-assistant function. */
(function () {
  'use strict';
  function adminNow() {
    try { return !!(typeof isAdmin !== 'undefined' && isAdmin &&
      typeof currentRole !== 'undefined' && currentRole === 'admin' &&
      typeof currentUser !== 'undefined' && currentUser); } catch (e) { return false; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var speakOn = true, pending = null, sheet = null, recog = null;

  function say(text) {
    if (!speakOn || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text).slice(0, 320));
      u.lang = 'ar-EG'; u.rate = 1.02;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function bubble(text, who) {
    var box = sheet.querySelector('.admin-ai-msgs');
    var d = document.createElement('div');
    d.className = 'admin-ai-bubble ' + (who || 'bot');
    d.textContent = text;
    box.appendChild(d); box.scrollTop = box.scrollHeight;
    if (who !== 'user') say(text);
    return d;
  }
  function tools() {
    try { return (typeof siteSettings !== 'undefined' && siteSettings.adminTools) || {}; }
    catch (e) { return {}; }
  }
  async function saveSettings(patch, doneText) {
    if (typeof ensureAdmin !== 'function' || !ensureAdmin()) {
      bubble('لازم تكون مسجل دخول بحساب الأدمن عشان أنفذ.'); return;
    }
    try {
      var settings = Object.assign({}, siteSettings, patch);
      var res = await db.from('site_settings').upsert({ id: true, settings: settings }, { onConflict: 'id' });
      if (res.error) throw res.error;
      siteSettings = settings;
      if (typeof renderContactSettings === 'function') renderContactSettings();
      bubble('تم التنفيذ ✓ ' + doneText);
    } catch (e) { bubble('تعذر التنفيذ: ' + (e && e.message ? e.message : e)); }
  }
  function confirmAction(label, run) {
    pending = run;
    var box = sheet.querySelector('.admin-ai-msgs');
    var card = document.createElement('div');
    card.className = 'admin-ai-confirm';
    card.innerHTML = '<strong>تأكيد التنفيذ</strong><p>' + esc(label) + '</p>' +
      '<div><button type="button" data-yes>تنفيذ ✓</button>' +
      '<button type="button" data-no>إلغاء</button></div>';
    box.appendChild(card); box.scrollTop = box.scrollHeight;
    say('أكد التنفيذ: ' + label);
    card.querySelector('[data-yes]').onclick = function () {
      card.remove(); var fn = pending; pending = null; if (fn) fn();
    };
    card.querySelector('[data-no]').onclick = function () {
      card.remove(); pending = null; bubble('تمام، اتلغى ومفيش حاجة اتغيرت.');
    };
  }
  function statusText() {
    var t = tools();
    var phones = (siteSettings.phones || []).length, groups = (siteSettings.groups || []).length;
    return 'حالة الموقع: الإعلان ' + (t.announcement ? 'ظاهر («' + t.announcement + '»)' : 'مش ظاهر') +
      '، العد التنازلي ' + (t.hideCountdown ? 'مخفي' : 'ظاهر') +
      '، قسم المحتوى ' + (t.hideContent ? 'مخفي' : 'ظاهر') +
      '، أرقام الاقتراحات ' + phones + '، الجروبات ' + groups + '.';
  }
  async function freeChat(text) {
    bubble('بفكر…');
    try {
      var res = await db.functions.invoke('matrix-assistant', {
        body: { message: '[وضع أدمن MATRIX] ' + text } });
      if (res.error) throw res.error;
      var reply = (res.data && (res.data.reply || res.data.message || res.data.answer)) || '';
      if (!reply) throw new Error('empty');
      bubble(reply);
    } catch (e) {
      bubble('أنا وضع أوامر الأدمن داخل الموقع، وبنفذ فعليًا: الإعلان، إظهار/إخفاء الأقسام، وأرقام وجروبات الاقتراحات. ' +
        'المحادثة الحرة بأعلى ذكاء محتاجة ربط نموذج بمفتاح يملكه صاحب الموقع على الخادم، وده لسه مش مربوط. جرّب: «حالة الموقع» أو «انشر إعلان …».');
    }
  }
  function handle(raw) {
    var text = String(raw || '').trim();
    if (!text) return;
    bubble(text, 'user');
    var t = text.replace(/[ً-ٰٟ]/g, '');
    var m;
    if (/^(نفذ|أكد|اكد|تمام نفذ|ايوه نفذ)/.test(t) && pending) {
      var fn = pending; pending = null;
      var card = sheet.querySelector('.admin-ai-confirm'); if (card) card.remove();
      fn(); return;
    }
    if (/حالة الموقع|ايه الحالة|وضع الموقع/.test(t)) { bubble(statusText()); return; }
    if (/اقتراحات|تقترح ايه|اعمل ايه/.test(t)) {
      bubble('اقتراحاتي دلوقتي: راجع حالة الموقع، انشر إعلان لو في امتحان قرب، واتأكد إن أرقام الاقتراحات محدثة. قول لي أمر وأنا أنفذه بعد تأكيدك.'); return;
    }
    if (m = t.match(/(?:انشر|حط|اكتب|اعمل)?\s*إعلان[:\s]+(.+)/)) {
      var ann = m[1].trim();
      confirmAction('نشر إعلان للطلاب: «' + ann + '»', function () {
        saveSettings({ adminTools: Object.assign({}, tools(), { announcement: ann }) },
          'الإعلان بقى ظاهر أعلى الموقع.');
      }); return;
    }
    if (/شيل الإعلان|امسح الإعلان|اخفي الإعلان/.test(t)) {
      confirmAction('إزالة إعلان الطلاب', function () {
        saveSettings({ adminTools: Object.assign({}, tools(), { announcement: '' }) }, 'الإعلان اتشال.');
      }); return;
    }
    var hide = /اخفي|إخفاء|خفي/.test(t), show = /اظهر|إظهار|بين|رجع/.test(t);
    if ((hide || show) && /العد التنازلي|العد|الجدول/.test(t)) {
      confirmAction((hide ? 'إخفاء' : 'إظهار') + ' قسم العد التنازلي عن الطلاب', function () {
        saveSettings({ adminTools: Object.assign({}, tools(), { hideCountdown: hide }) },
          'قسم العد التنازلي بقى ' + (hide ? 'مخفي.' : 'ظاهر.'));
      }); return;
    }
    if ((hide || show) && /المحتوى|الملفات/.test(t)) {
      confirmAction((hide ? 'إخفاء' : 'إظهار') + ' قسم المحتوى عن الطلاب', function () {
        saveSettings({ adminTools: Object.assign({}, tools(), { hideContent: hide }) },
          'قسم المحتوى بقى ' + (hide ? 'مخفي.' : 'ظاهر.'));
      }); return;
    }
    if (m = t.match(/ضيف رقم\s+(\S+)\s+([0-9+\s]{10,})/)) {
      var name1 = m[1], num = m[2].replace(/\D/g, '');
      confirmAction('إضافة رقم اقتراحات باسم «' + name1 + '»', function () {
        var phones = (siteSettings.phones || []).concat([{ name: name1, phone: num }]);
        saveSettings({ phones: phones, phone: phones[0].phone }, 'الرقم اتضاف وهيظهر للطلاب بالاسم بس.');
      }); return;
    }
    if (m = t.match(/(?:احذف|شيل) رقم\s+(\S+)/)) {
      var name2 = m[1];
      confirmAction('حذف رقم الاقتراحات «' + name2 + '»', function () {
        var phones = (siteSettings.phones || []).filter(function (p) { return p.name !== name2; });
        saveSettings({ phones: phones, phone: (phones[0] && phones[0].phone) || '' }, 'الرقم اتحذف.');
      }); return;
    }
    if (m = t.match(/ضيف جروب\s+(\S+)\s+(https:\/\/\S+)/)) {
      var gname = m[1], gurl = m[2];
      confirmAction('إضافة جروب واتساب «' + gname + '» (يظهر اسمه بس للطلاب)', function () {
        var groups = (siteSettings.groups || []).concat([{ name: gname, url: gurl }]);
        saveSettings({ groups: groups }, 'الجروب اتضاف باسمه بس.');
      }); return;
    }
    if (m = t.match(/(?:احذف|شيل) جروب\s+(\S+)/)) {
      var gname2 = m[1];
      confirmAction('حذف جروب «' + gname2 + '»', function () {
        var groups = (siteSettings.groups || []).filter(function (g) { return g.name !== gname2; });
        saveSettings({ groups: groups }, 'الجروب اتحذف.');
      }); return;
    }
    freeChat(text);
  }
  function build() {
    if (sheet) return sheet;
    sheet = document.createElement('div');
    sheet.className = 'matrix-admin-ai';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'مساعد الأدمن');
    sheet.innerHTML =
      '<div class="admin-ai-card"><div class="admin-ai-head">' +
      '<strong>✦ مساعد الأدمن</strong><span>وضع خاص بالأدمن فقط</span>' +
      '<button type="button" class="admin-ai-speak" aria-pressed="true" title="نطق الردود">🔊</button>' +
      '<button type="button" class="admin-ai-close" aria-label="إغلاق">×</button></div>' +
      '<div class="admin-ai-msgs"></div>' +
      '<div class="admin-ai-chips">' +
      ['حالة الموقع', 'اقتراحات', 'انشر إعلان ', 'اخفي العد التنازلي', 'اظهر العد التنازلي']
        .map(function (c) { return '<button type="button">' + c + '</button>'; }).join('') +
      '</div><form class="admin-ai-form">' +
      '<button type="button" class="admin-ai-mic" aria-label="تكلم بالصوت">🎙️</button>' +
      '<input type="text" placeholder="اتكلم أو اكتب أمرك… مثال: انشر إعلان الامتحان قرب" aria-label="أمر الأدمن">' +
      '<button type="submit" class="admin-ai-send">إرسال</button></form>' +
      '<small class="admin-ai-note">الصوت يعتمد على دعم المتصفح (Chrome غالبًا)؛ الكتابة شغالة دايمًا. كل تنفيذ بيطلب تأكيدك الأول.</small></div>';
    document.body.appendChild(sheet);
    sheet.querySelector('.admin-ai-close').onclick = close;
    sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
    var speakBtn = sheet.querySelector('.admin-ai-speak');
    speakBtn.onclick = function () {
      speakOn = !speakOn;
      speakBtn.textContent = speakOn ? '🔊' : '🔇';
      speakBtn.setAttribute('aria-pressed', String(speakOn));
      if (!speakOn && 'speechSynthesis' in window) speechSynthesis.cancel();
    };
    sheet.querySelectorAll('.admin-ai-chips button').forEach(function (b) {
      b.onclick = function () {
        var input = sheet.querySelector('input');
        input.value = b.textContent.trim() + (b.textContent.endsWith(' ') ? '' : '');
        input.focus();
        if (!b.textContent.endsWith(' ')) handle(b.textContent.trim());
      };
    });
    sheet.querySelector('.admin-ai-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = sheet.querySelector('input');
      handle(input.value); input.value = '';
    });
    var mic = sheet.querySelector('.admin-ai-mic');
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      mic.disabled = true; mic.title = 'المتصفح ده مش بيدعم الإدخال الصوتي، اكتب الأمر';
      mic.textContent = '🎙️✕';
    } else {
      mic.onclick = function () {
        try {
          recog = new SR();
          recog.lang = 'ar-EG'; recog.interimResults = false;
          mic.classList.add('listening'); mic.textContent = '🔴';
          recog.onresult = function (ev) {
            var said = ev.results[0][0].transcript;
            sheet.querySelector('input').value = said;
            handle(said);
          };
          recog.onend = recog.onerror = function () {
            mic.classList.remove('listening'); mic.textContent = '🎙️';
          };
          recog.start();
        } catch (e) { bubble('تعذر تشغيل الميكروفون، اكتب الأمر بدل الصوت.'); }
      };
    }
    return sheet;
  }
  function open() {
    build();
    sheet.classList.add('show');
    document.body.classList.add('admin-ai-open');
    if (!sheet.dataset.greeted) {
      sheet.dataset.greeted = '1';
      bubble('أهلًا بيك يا أدمن ✦ أنا وضعك الخاص: اتكلم بالصوت أو اكتب، وأنا أنفذ أوامر الموقع الآمنة بعد تأكيدك: إعلان، إظهار/إخفاء أقسام، أرقام وجروبات الاقتراحات. جرّب تقول: حالة الموقع.');
    }
    setTimeout(function () { sheet.querySelector('input').focus(); }, 80);
  }
  function close() {
    if (!sheet) return;
    sheet.classList.remove('show');
    document.body.classList.remove('admin-ai-open');
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (recog) try { recog.stop(); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var star = e.target.closest && e.target.closest('[data-live-nav="ai"]');
    if (star && adminNow()) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      open();
    }
  }, true);
  window.matrixAdminAI = { open: open, close: close };
})();

/* Batch 20 — MATRIX Chat (WhatsApp-style) phase 1.
   Honest scope: messages persist locally on this device until a Supabase
   chat table + RLS migration is applied (documented in batch-log);
   moderation filter + strikes + temporary ban enforced in UI now,
   admin tools gated by real admin session. No personal data printed. */
(function () {
  'use strict';
  var LS_MSG = 'matrixChatMsgsV1', LS_BAN = 'matrixChatBanV1', LS_STRIKE = 'matrixChatStrikesV1';
  var BANNED = ['شتيمة','سب','لعنة','fuck','shit','bitch','asshole','سياسة','انتخابات','حزب','رئيس','وزير','دين','فتوى','مذهب','طائفة'];
  function adminNow(){try{return !!(typeof isAdmin!=='undefined'&&isAdmin&&typeof currentRole!=='undefined'&&currentRole==='admin'&&typeof currentUser!=='undefined'&&currentUser);}catch(e){return false;}}
  function myName(){try{if(typeof currentUser!=='undefined'&&currentUser){var m=currentUser.user_metadata||{};return String(m.full_name||m.name||m.display_name||'طالب MATRIX').trim().split(/\s+/)[0];}}catch(e){}return 'طالب MATRIX';}
  function load(k,d){try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}}
  function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function bannedUntil(){return load(LS_BAN,0);}
  var fab=document.createElement('button');fab.className='matrix-chat-fab';fab.type='button';
  fab.setAttribute('aria-label','محادثات MATRIX');fab.textContent='💬';
  document.body.appendChild(fab);
  var sheet=null;
  function build(){
    if(sheet)return sheet;
    sheet=document.createElement('section');sheet.className='matrix-chat-sheet';sheet.setAttribute('aria-label','محادثات MATRIX');
    sheet.innerHTML='<header><button class="mc-close" aria-label="إغلاق">✕</button><div class="mc-ava">M</div><div class="mc-head"><strong>MATRIX Media — جروب المذاكرة</strong><small class="mc-sub"></small></div></header>'
      +'<div class="mc-msgs" role="log" aria-live="polite"></div>'
      +'<div class="mc-admin"></div>'
      +'<form class="mc-form"><label class="mc-attach" title="إرفاق PDF أو فيديو">📎<input type="file" accept=".pdf,video/*" hidden></label>'
      +'<input class="mc-input" placeholder="اكتب رسالة…" autocomplete="off"><button class="mc-send" aria-label="إرسال">➤</button></form>';
    document.body.appendChild(sheet);
    sheet.querySelector('.mc-close').onclick=close;
    sheet.querySelector('.mc-form').onsubmit=function(ev){ev.preventDefault();send();};
    sheet.querySelector('input[type=file]').onchange=attach;
    return sheet;
  }
  function render(){
    var box=sheet.querySelector('.mc-msgs');box.innerHTML='';
    sheet.querySelector('.mc-sub').textContent=adminNow()?'وضع الأدمن — كل الصلاحيات':'محادثة الطلاب — احترام وقواعد MATRIX';
    var msgs=load(LS_MSG,[]);
    if(!msgs.length)box.innerHTML='<div class="mc-empty">أهلًا بيك في MATRIX Media 💬<br>اتكلم مع زمايلك في المذاكرة. ممنوع الكلام الخارج والسياسة والدين والألفاظ البذيئة — المخالفة = حظر.</div>';
    msgs.forEach(function(m,i){
      var d=document.createElement('div');d.className='mc-msg'+(m.me?' me':'')+(m.admin?' adm':'');
      var who=document.createElement('b');who.textContent=m.name+(m.admin?' ✦ أدمن':'');
      var body=document.createElement('span');body.textContent=m.text;
      var time=document.createElement('small');time.textContent=new Date(m.t).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});
      d.appendChild(who);d.appendChild(body);d.appendChild(time);
      if(adminNow()){var del=document.createElement('button');del.className='mc-del';del.textContent='🗑';del.title='حذف (أدمن)';
        del.onclick=function(){var a=load(LS_MSG,[]);a.splice(i,1);save(LS_MSG,a);render();};d.appendChild(del);}
      box.appendChild(d);
    });
    var adm=sheet.querySelector('.mc-admin');adm.innerHTML='';
    if(adminNow()){
      adm.innerHTML='<span>أدوات الأدمن:</span>';
      [['📌 تثبيت إعلان',function(){push('📌 إعلان من الإدارة: ركّزوا في المذاكرة يا أبطال 💪',true);}],
       ['🚫 حظر مؤقت لنفسي للتجربة',function(){save(LS_BAN,Date.now()+60000);note('اتحظرت دقيقة للتجربة.');}],
       ['✅ رفع الحظر',function(){save(LS_BAN,0);save(LS_STRIKE,0);note('اترفع الحظر.');}],
       ['🧹 مسح المحادثة',function(){save(LS_MSG,[]);render();}]
      ].forEach(function(pair){var b=document.createElement('button');b.type='button';b.textContent=pair[0];b.onclick=pair[1];adm.appendChild(b);});
    }
    box.scrollTop=box.scrollHeight;
  }
  function note(t){var box=sheet.querySelector('.mc-msgs');var d=document.createElement('div');d.className='mc-note';d.textContent=t;box.appendChild(d);box.scrollTop=box.scrollHeight;}
  function push(text,adm){var a=load(LS_MSG,[]);a.push({name:myName(),text:text,t:Date.now(),me:true,admin:!!adm||adminNow()});save(LS_MSG,a.slice(-200));render();}
  function send(){
    var inp=sheet.querySelector('.mc-input');var text=inp.value.trim();if(!text)return;
    if(bannedUntil()>Date.now()&&!adminNow()){note('⛔ انت محظور مؤقتًا بسبب مخالفة قواعد المحادثة.');return;}
    var low=text.toLowerCase();var hit=BANNED.some(function(w){return low.indexOf(w)>-1;});
    if(hit&&!adminNow()){
      var s=load(LS_STRIKE,0)+1;save(LS_STRIKE,s);inp.value='';
      if(s>=3){save(LS_BAN,Date.now()+24*3600*1000);note('⛔ حظر ٢٤ ساعة: كلام خارج/سياسة/دين/ألفاظ بذيئة ممنوعة في MATRIX.');}
      else note('⚠️ تنبيه '+s+'/3: الكلام الخارج والسياسة والدين والألفاظ البذيئة ممنوعة، والتكرار = حظر.');
      return;
    }
    inp.value='';push(text,false);
  }
  function attach(ev){
    var f=ev.target.files[0];if(!f)return;
    var isPdf=/\.pdf$/i.test(f.name),isVid=/^video\//.test(f.type);
    if(!isPdf&&!isVid){note('المسموح: PDF أو فيديو بس.');return;}
    if(f.size>25*1024*1024){note('الحد الأقصى ٢٥MB في المرحلة دي.');return;}
    if(isPdf)push('📄 '+(adminNow()?'الأدمن رفع ملف PDF: ':'ملف PDF: ')+f.name+(adminNow()?' — يتحول لامتحان تفاعلي من Smart Exam Studio بنفس الأسئلة والترتيب.':''),adminNow());
    else push('🎬 '+(adminNow()?'الأدمن نشر فيديو في الجروب: ':'فيديو: ')+f.name,adminNow());
    note('ملحوظة صريحة: الرفع الفعلي للتخزين السحابي يبدأ بعد Migration جداول المحادثات في Supabase؛ دلوقتي الإعلان عن الملف بس.');
    ev.target.value='';
  }
  function open(){build();render();sheet.classList.add('show');document.body.classList.add('matrix-chat-open');}
  function close(){if(sheet)sheet.classList.remove('show');document.body.classList.remove('matrix-chat-open');}
  fab.onclick=open;
  window.matrixChat={open:open,close:close};
})();

/* Batch 21 — keep assistant composer above on-screen keyboard */
(function(){try{var vv=window.visualViewport;if(!vv)return;function upd(){
  var kb=Math.max(0,window.innerHeight-vv.height-vv.offsetTop);
  document.documentElement.style.setProperty('--mx-kb',kb+'px');}
  vv.addEventListener('resize',upd);vv.addEventListener('scroll',upd);upd();}catch(e){}})();
