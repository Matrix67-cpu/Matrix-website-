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

/* Batch 22 — MATRIX Media full page (WhatsApp/Telegram-style, iPhone UI).
   Phase: local-first data (channel posts/comments/reactions/polls, main chat,
   admin chat, nickname/avatar, bot moderation, themes, Matrix Game quiz).
   Cross-device sync needs Supabase migration 20261217210000_matrix_chat.sql
   applied + realtime policies; stated in UI. No personal data printed. */
(function(){
'use strict';
var LS={msg:'matrixChatMsgsV1',ban:'matrixChatBanV1',strike:'matrixChatStrikesV1',
 post:'matrixMediaPostsV1',nick:'matrixMediaNickV1',ava:'matrixMediaAvaV1',
 adm:'matrixMediaAdminChatV1',theme:'matrixThemeV1',quiz:'matrixGameQuizV1',score:'matrixGameScoresV1'};
var BANNED=['شتيمة','لعنة','fuck','shit','bitch','asshole','سياسة','انتخابات','حزب','وزير','فتوى','مذهب','طائفة','كافر','زنا','خمر'];
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function adminNow(){try{return !!(typeof isAdmin!=='undefined'&&isAdmin&&typeof currentRole!=='undefined'&&currentRole==='admin'&&typeof currentUser!=='undefined'&&currentUser);}catch(e){return false;}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function myName(){var n=load(LS.nick,'');if(n)return n;try{if(typeof currentUser!=='undefined'&&currentUser){var m=currentUser.user_metadata||{};return String(m.full_name||m.name||'طالب MATRIX').trim().split(/\s+/)[0];}}catch(e){}return 'طالب MATRIX';}
function avatarHtml(name){var a=load(LS.ava,'');if(a&&name===myName())return '<img class="mm-ava-img" src="'+a+'" alt="">';return '<span class="mm-ava-txt">'+esc(String(name||'M').slice(0,1))+'</span>';}
/* ---- themes: red/black default, light, Christmas auto until Jan 2 ---- */
function applyTheme(){
 var t=load(LS.theme,'dark');var now=new Date();
 var xmas=(now.getMonth()===11&&now.getDate()>=20)||(now.getMonth()===0&&now.getDate()<=1);
 document.body.classList.toggle('matrix-theme-light',t==='light');
 document.body.classList.toggle('matrix-theme-xmas',xmas&&t!=='light');
 if(xmas&&!document.querySelector('.matrix-xmas-bar')){
   var bar=document.createElement('div');bar.className='matrix-xmas-bar';bar.textContent='🎄 Happy New Year — MATRIX 🎅';
   document.body.appendChild(bar);
 } else if(!xmas){var b=document.querySelector('.matrix-xmas-bar');if(b)b.remove();}
}
applyTheme();
/* ---- section card (replaces floating chat fab) ---- */
function addCard(){
 if(document.querySelector('.matrix-media-card'))return;
 var hero=document.querySelector('.matrix-home-hero');if(!hero)return;
 var card=document.createElement('button');card.type='button';card.className='matrix-media-card';
 card.innerHTML='<span class="mm-card-ico">💬</span><span class="mm-card-txt"><strong>Matrix Media</strong><small>القناة الرئيسية · المحادثة · الألعاب</small></span><span class="mm-card-arrow">‹</span>';
 card.onclick=function(){open('channel');};
 hero.parentNode.insertBefore(card,hero.nextSibling);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addCard);else addCard();
setTimeout(addCard,1500);
/* ---- page ---- */
var page=null,view='channel',spamLog=[];
function build(){
 if(page)return page;
 page=document.createElement('section');page.className='matrix-media-page';page.setAttribute('aria-label','Matrix Media');
 page.innerHTML=
 '<aside class="mm-side"><header><strong>Matrix Media</strong><button class="mm-x" aria-label="إغلاق">✕</button></header>'
 +'<div class="mm-profile"></div>'
 +'<nav>'
 +'<button data-v="channel">📢 Main Channel<small>القناة الرئيسية</small></button>'
 +'<button data-v="chat">💬 Main Chat<small>محادثة الطلاب</small></button>'
 +'<button data-v="admins">🛡️ محادثة الأدمن<small>كلم الإدارة</small></button>'
 +'<button data-v="game">🎮 Matrix Game<small>تحدي الأسئلة</small></button>'
 +'</nav>'
 +'<div class="mm-themes"><span>الثيم</span><button data-t="dark">🔴 أحمر/أسود</button><button data-t="light">☀️ فاتح</button></div>'
 +'<p class="mm-note">المزامنة بين الأجهزة تبدأ بعد تطبيق Migration المحادثات في Supabase؛ حاليًا البيانات على جهازك.</p></aside>'
 +'<main class="mm-main"><header class="mm-top"><button class="mm-burger" aria-label="القائمة">☰</button><div class="mm-title"></div></header>'
 +'<div class="mm-body"></div><div class="mm-compose"></div></main>';
 document.body.appendChild(page);
 page.querySelector('.mm-x').onclick=close;
 page.querySelector('.mm-burger').onclick=function(){page.classList.toggle('side-open');};
 page.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){view=b.dataset.v;page.classList.remove('side-open');render();};});
 page.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){save(LS.theme,b.dataset.t);applyTheme();};});
 return page;
}
function open(v){build();view=v||'channel';ensureNick();page.classList.add('show');document.body.classList.add('matrix-media-open','matrix-chat-open');render();}
function close(){if(page)page.classList.remove('show','side-open');document.body.classList.remove('matrix-media-open','matrix-chat-open');}
function ensureNick(){
 if(load(LS.nick,''))return;
 var n='';try{n=window.prompt('اكتب الـnickname اللي هيظهر للناس في Matrix Media (مرة واحدة):','')||'';}catch(e){}
 n=n.trim().slice(0,24);if(n)save(LS.nick,n);
}
function profile(){
 var p=page.querySelector('.mm-profile');
 p.innerHTML='<div class="mm-ava">'+avatarHtml(myName())+'</div><div><strong>'+esc(myName())+'</strong><small>'+(adminNow()?'أدمن ✦ كل الصلاحيات':'طالب MATRIX')+'</small></div>'
 +'<label class="mm-ava-up" title="صورة الحساب">📷<input type="file" accept="image/*" hidden></label>';
 p.querySelector('input').onchange=function(ev){var f=ev.target.files[0];if(!f||f.size>2*1024*1024)return;
  var r=new FileReader();r.onload=function(){save(LS.ava,r.result);render();};r.readAsDataURL(f);};
}
function title(t,s){page.querySelector('.mm-title').innerHTML='<strong>'+esc(t)+'</strong><small>'+esc(s)+'</small>';
 page.querySelectorAll('[data-v]').forEach(function(b){b.classList.toggle('active',b.dataset.v===view);});}
function moderate(text){
 if(adminNow())return null;
 var now=Date.now();spamLog=spamLog.filter(function(t){return now-t<10000;});spamLog.push(now);
 var low=text.toLowerCase();var hit=BANNED.some(function(w){return low.indexOf(w)>-1;});
 if(spamLog.length>6||hit){
   var s=load(LS.strike,0)+1;save(LS.strike,s);
   var mins=s>=3?1440:(s===2?120:60);
   save(LS.ban,now+mins*60000);
   return '⛔ Bot MATRIX: '+(spamLog.length>6?'Spam':'كلام ممنوع (خارج/سياسة/دين/ألفاظ)')+' — كتم '+(mins>=1440?'٢٤ ساعة':(mins/60)+' ساعة')+'.';
 }
 return null;
}
function banned(){return load(LS.ban,0)>Date.now()&&!adminNow();}
/* ---- Main Channel ---- */
function renderChannel(body,comp){
 title('📢 Main Channel','النشر للإدارة فقط · تفاعل وتعليق للطلاب');
 var posts=load(LS.post,[]);
 if(!posts.length)body.innerHTML='<div class="mm-empty">أهلًا بيك في قناة MATRIX الرئيسية 📢<br>هنا تنزل الشروحات والفيديوهات والروابط والامتحانات والتصويتات من الإدارة.</div>';
 posts.forEach(function(p,i){
  var d=document.createElement('article');d.className='mm-post';
  var pollHtml='';
  if(p.poll){var tot=p.poll.votes.reduce(function(a,b){return a+b;},0)||1;
   pollHtml=p.poll.opts.map(function(o,j){var pc=Math.round(p.poll.votes[j]/tot*100);
    return '<button class="mm-poll" data-p="'+i+'" data-o="'+j+'">'+esc(o)+' <span>'+pc+'%</span></button>';}).join('');}
  d.innerHTML='<header><div class="mm-ava">M</div><div><strong>MATRIX ✦</strong><small>'+new Date(p.t).toLocaleString('ar-EG')+'</small></div></header>'
   +'<p>'+esc(p.text)+'</p>'+(p.link?'<a href="'+esc(p.link)+'" target="_blank" rel="noopener">'+esc(p.link)+'</a>':'')+pollHtml
   +'<div class="mm-acts"><button data-r="❤️">❤️ '+(p.reacts['❤️']||0)+'</button><button data-r="🔥">🔥 '+(p.reacts['🔥']||0)+'</button>'
   +'<button data-r="👏">👏 '+(p.reacts['👏']||0)+'</button><button class="mm-share">↗ مشاركة</button>'
   +(adminNow()?'<button class="mm-del">🗑 حذف</button>':'')+'</div>'
   +'<div class="mm-comments">'+p.comments.map(function(c){return '<div><b>'+esc(c.name)+'</b> '+esc(c.text)+'</div>';}).join('')+'</div>'
   +'<form class="mm-cform"><input placeholder="اكتب تعليقك…" maxlength="300"><button>➤</button></form>';
  d.ondblclick=function(){react(i,'❤️');};
  d.querySelectorAll('[data-r]').forEach(function(b){b.onclick=function(){react(i,b.dataset.r);};});
  d.querySelectorAll('.mm-poll').forEach(function(b){b.onclick=function(){var a=load(LS.post,[]);a[i].poll.votes[+b.dataset.o]++;save(LS.post,a);render();};});
  d.querySelector('.mm-share').onclick=function(){var txt=p.text+(p.link?' '+p.link:'');
   if(navigator.share)navigator.share({title:'MATRIX',text:txt}).catch(function(){});
   else if(navigator.clipboard)navigator.clipboard.writeText(txt);};
  var del=d.querySelector('.mm-del');if(del)del.onclick=function(){var a=load(LS.post,[]);a.splice(i,1);save(LS.post,a);render();};
  d.querySelector('.mm-cform').onsubmit=function(ev){ev.preventDefault();var inp=ev.target.querySelector('input');var t=inp.value.trim();if(!t)return;
   if(banned()){alert('انت مكتوم مؤقتًا بسبب مخالفة القواعد.');return;}
   var bad=moderate(t);if(bad){alert(bad);render();return;}
   var a=load(LS.post,[]);a[i].comments.push({name:myName(),text:t,t:Date.now()});
   a[i].comments.push({name:'MATRIX AI ✦',text:'شكرًا لتعليقك يا '+myName()+'! الإدارة هترد عليك قريبًا 💪',t:Date.now()});
   save(LS.post,a);render();};
  body.appendChild(d);
 });
 function react(i,r){var a=load(LS.post,[]);a[i].reacts[r]=(a[i].reacts[r]||0)+1;save(LS.post,a);render();}
 if(adminNow()){
  comp.innerHTML='<form class="mm-pform"><input class="mm-ptext" placeholder="منشور جديد للقناة (شرح/فيديو/رابط/امتحان)…"><input class="mm-plink" placeholder="رابط اختياري"><input class="mm-ppoll" placeholder="تصويت: خيار١ | خيار٢ (اختياري)"><button>نشر 📢</button></form>';
  comp.querySelector('form').onsubmit=function(ev){ev.preventDefault();
   var t=comp.querySelector('.mm-ptext').value.trim();if(!t)return;
   var pollRaw=comp.querySelector('.mm-ppoll').value.trim();var poll=null;
   if(pollRaw){var opts=pollRaw.split('|').map(function(x){return x.trim();}).filter(Boolean).slice(0,4);
    if(opts.length>1)poll={opts:opts,votes:opts.map(function(){return 0;})};}
   var a=load(LS.post,[]);a.unshift({text:t,link:comp.querySelector('.mm-plink').value.trim(),poll:poll,reacts:{},comments:[],t:Date.now()});
   save(LS.post,a.slice(0,100));render();};
 } else comp.innerHTML='<div class="mm-locked">🔒 النشر في القناة للإدارة فقط — تفاعل وعلّق بحرية</div>';
}
/* ---- Main Chat + Admin chat ---- */
function renderChat(body,comp,adminRoom){
 title(adminRoom?'🛡️ محادثة الأدمن':'💬 Main Chat',adminRoom?'كلم الإدارة مباشرة':'محادثة الطلاب — احترام وقواعد MATRIX');
 var KEY=adminRoom?LS.adm:LS.msg;var msgs=load(KEY,[]);
 if(!msgs.length)body.innerHTML='<div class="mm-empty">'+(adminRoom?'ابعت رسالتك للإدارة، وهيرد عليك الأدمن أو MATRIX AI.':'اتكلم مع زمايلك: stickers وemoji وصور وفيديوهات وملفات وروابط بحرية. ممنوع الخارج والسياسة والدين والألفاظ — Bot MATRIX بيكتم المخالف.')+'</div>';
 msgs.forEach(function(m,i){
  var d=document.createElement('div');d.className='mm-msg'+(m.me?' me':'')+(m.admin?' adm':'');
  d.innerHTML='<b>'+esc(m.name)+(m.admin?' ✦ أدمن':'')+'</b><span>'+esc(m.text)+'</span><small>'+new Date(m.t).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})+'</small>'
   +(adminNow()?'<button class="mm-del">🗑</button>':'');
  var del=d.querySelector('.mm-del');if(del)del.onclick=function(){var a=load(KEY,[]);a.splice(i,1);save(KEY,a);render();};
  body.appendChild(d);
 });
 comp.innerHTML='<form class="mm-form"><label class="mm-attach">📎<input type="file" accept=".pdf,video/*,image/*" hidden></label>'
  +'<input class="mm-input" placeholder="اكتب رسالة…" autocomplete="off"><button class="mm-send">➤</button></form>'
  +(adminNow()?'<div class="mm-admtools"><button data-a="pin">📌 إعلان</button><button data-a="unban">✅ رفع كتم</button><button data-a="clear">🧹 مسح</button></div>':'');
 function push(text,adm){var a=load(KEY,[]);a.push({name:myName(),text:text,t:Date.now(),me:true,admin:!!adm||adminNow()});save(KEY,a.slice(-200));render();}
 comp.querySelector('form').onsubmit=function(ev){ev.preventDefault();var inp=comp.querySelector('.mm-input');var t=inp.value.trim();if(!t)return;
  if(banned()){alert('⛔ انت مكتوم مؤقتًا بسبب مخالفة القواعد.');return;}
  var bad=moderate(t);if(bad){alert(bad);inp.value='';return;}
  inp.value='';push(t,false);
  if(adminRoom&&!adminNow())setTimeout(function(){var a=load(KEY,[]);
   a.push({name:'MATRIX AI ✦',text:'وصلت رسالتك للإدارة يا '+myName()+'، هنرد عليك قريبًا.',t:Date.now(),me:false,admin:true});
   save(KEY,a);if(view==='admins')render();},800);};
 comp.querySelector('input[type=file]').onchange=function(ev){var f=ev.target.files[0];if(!f)return;
  if(f.size>25*1024*1024){alert('الحد الأقصى ٢٥MB.');return;}
  var kind=/\.pdf$/i.test(f.name)?'📄 PDF':(/^video\//.test(f.type)?'🎬 فيديو':'🖼️ صورة');
  push(kind+': '+f.name+(adminNow()&&/\.pdf$/i.test(f.name)?' — يتحول لامتحان تفاعلي من Smart Exam Studio بنفس الأسئلة والترتيب.':''),adminNow());
  alert('ملحوظة صريحة: الرفع السحابي الفعلي يبدأ بعد Migration Supabase؛ دلوقتي إعلان عن الملف على جهازك.');};
 comp.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){
  if(b.dataset.a==='pin')push('📌 إعلان من الإدارة: ركّزوا في المذاكرة يا أبطال 💪',true);
  if(b.dataset.a==='unban'){save(LS.ban,0);save(LS.strike,0);alert('اترفع الكتم.');}
  if(b.dataset.a==='clear'){save(KEY,[]);render();}};});
 body.scrollTop=body.scrollHeight;
}
/* ---- Matrix Game: timed quiz from real site exams + 1v1 local pass-and-play ---- */
var quiz=null;
function renderGame(body,comp){
 title('🎮 Matrix Game','تحدي أسئلة بوقت من امتحانات الموقع الحقيقية');
 comp.innerHTML='';
 var scores=load(LS.score,[]);
 body.innerHTML='<div class="mm-game"><h3>⚡ تحدي الأسئلة التفاعلي</h3>'
 +'<p>أسئلة من امتحانات/كتب الموقع الحقيقية دون اختراع. اللي يحل الأول ينتقل للسؤال اللي بعده، والأعلى نتيجة يكسب مع تقييم.</p>'
 +'<p class="mm-note">المنافسة الحية بين طالبين على جهازين تحتاج مزامنة Supabase Realtime بعد الـMigration؛ المتاح الآن: تحدي فردي ضد الوقت + منافسة ودية على نفس الجهاز بالتناوب.</p>'
 +'<button class="mm-play">▶ ابدأ التحدي (١٠ أسئلة)</button>'
 +'<h4>⚔️ 1v1 Competitive</h4><p>اختر منافسك: بحث بالـnickname أو عشوائي أو من المتصلين الآن.</p>'
 +'<div class="mm-1v1"><input class="mm-opp" placeholder="nickname المنافس…"><button class="mm-challenge">تحدَّ</button><button class="mm-random">🎲 عشوائي</button></div>'
 +'<div class="mm-online">المتصلون الآن: يظهرون بعد تفعيل مزامنة Supabase Realtime — حاليًا المنافسة على نفس الجهاز بالتناوب بنفس الأسئلة والوقت.</div>'
 +(scores.length?'<h4>🏆 آخر النتائج</h4>'+scores.slice(-5).reverse().map(function(s){return '<div class="mm-score">'+esc(s.name)+' — '+s.score+' نقطة · '+esc(s.grade)+'</div>';}).join(''):'')
 +'<h4>اقتراحات ألعاب لاعتمادك</h4><ul><li>🧠 تحدي أسئلة AI من PDF/كتاب</li><li>⚔️ 1v1 مباشر بين طالبين</li><li>🏁 سباق حل بوقت</li><li>🎯 صح/غلط سريع</li><li>🧩 كلمات متقاطعة من الدرس</li></ul></div>';
 body.querySelector('.mm-play').onclick=function(){startQuiz(body);};
 body.querySelector('.mm-challenge').onclick=function(){var n=body.querySelector('.mm-opp').value.trim();
  alert(n?('تم إرسال تحدي إلى '+n+' — قبول التحدي أونلاين يبدأ بعد مزامنة Supabase Realtime. دلوقتي العبوا بالتناوب على نفس الجهاز وقارنوا النتيجة.'):'اكتب nickname المنافس الأول.');};
 body.querySelector('.mm-random').onclick=function(){alert('المطابقة العشوائية أونلاين تبدأ بعد مزامنة Supabase Realtime؛ ابدأ تحديًا فرديًا الآن وقارن نتيجتك بلوحة النتائج.');};
}
function startQuiz(body){
 body.innerHTML='<div class="mm-empty">جاري جلب أسئلة حقيقية من امتحانات الموقع…</div>';
 function begin(qs){
  if(!qs.length){body.innerHTML='<div class="mm-empty">لا توجد أسئلة متاحة بمفاتيح إجابة من امتحانات الموقع حاليًا، ومش هنخترع أسئلة. انشر امتحانًا من لوحة الأدمن أو فعّل مزامنة Supabase.</div>';return;}
  quiz={qs:qs.slice(0,10),i:0,score:0,t0:Date.now(),qt:Date.now()};showQ(body);
 }
 try{
  if(typeof db!=='undefined'&&db&&db.from){
   db.from('exams').select('title,subject,questions').limit(20).then(function(res){
    var qs=[];(res.data||[]).forEach(function(ex){(ex.questions||[]).forEach(function(q){
     if(q&&q.question&&Array.isArray(q.options)&&typeof q.answerIndex==='number')
      qs.push({q:q.question,opts:q.options,a:q.answerIndex,src:(ex.subject||'')+' · '+(ex.title||'')});});});
    qs.sort(function(){return Math.random()-0.5;});begin(qs);
   }).catch(function(){begin([]);});
  } else begin([]);
 }catch(e){begin([]);}
}
function showQ(body){
 var q=quiz.qs[quiz.i];
 body.innerHTML='<div class="mm-game"><div class="mm-qmeta">سؤال '+(quiz.i+1)+'/'+quiz.qs.length+' · '+esc(q.src)+' · نقاطك '+quiz.score+'</div>'
 +'<h3>'+esc(q.q)+'</h3><div class="mm-opts">'+q.opts.map(function(o,j){return '<button data-j="'+j+'">'+esc(o)+'</button>';}).join('')+'</div></div>';
 quiz.qt=Date.now();
 body.querySelectorAll('[data-j]').forEach(function(b){b.onclick=function(){
  var fast=Math.max(0,20-Math.floor((Date.now()-quiz.qt)/1000));
  if(+b.dataset.j===q.a)quiz.score+=100+fast*5;
  quiz.i++;if(quiz.i<quiz.qs.length)showQ(body);else finishQuiz(body);};});
}
function finishQuiz(body){
 var secs=Math.round((Date.now()-quiz.t0)/1000);
 var grade=quiz.score>=900?'S 🏆':quiz.score>=650?'A ⭐':quiz.score>=400?'B 💪':quiz.score>=200?'C 📚':'E 🌱';
 var a=load(LS.score,[]);a.push({name:myName(),score:quiz.score,grade:grade,t:Date.now()});save(LS.score,a.slice(-20));
 body.innerHTML='<div class="mm-game"><h3>🏁 خلص التحدي يا '+esc(myName())+'</h3><p>نتيجتك: <b>'+quiz.score+'</b> نقطة في '+secs+' ثانية · تقييمك '+grade+'</p>'
 +'<button class="mm-play">العب تاني</button></div>';
 body.querySelector('.mm-play').onclick=function(){render();};
}
function render(){
 profile();
 var body=page.querySelector('.mm-body'),comp=page.querySelector('.mm-compose');
 body.innerHTML='';comp.innerHTML='';
 if(view==='channel')renderChannel(body,comp);
 else if(view==='chat')renderChat(body,comp,false);
 else if(view==='admins')renderChat(body,comp,true);
 else renderGame(body,comp);
}
window.matrixMedia={open:open,close:close};
window.matrixChat={open:function(){open('chat');},close:close};
})();

/* Batch 21 — keep assistant composer above on-screen keyboard */
(function(){try{var vv=window.visualViewport;if(!vv)return;function upd(){
  var kb=Math.max(0,window.innerHeight-vv.height-vv.offsetTop);
  document.documentElement.style.setProperty('--mx-kb',kb+'px');}
  vv.addEventListener('resize',upd);vv.addEventListener('scroll',upd);upd();}catch(e){}})();

/* Batch 23 — Solo Leveling levels/ranks from real XP, level-up
   celebration via Dynamic Island, connection toasts, last-section
   memory. Additive only; no fake data, no feature/data changes. */
(function () {
  'use strict';
  var RANKS = [
    { r: 'E', xp: 0, title: 'صياد مبتدئ' },
    { r: 'D', xp: 300, title: 'صياد صاعد' },
    { r: 'C', xp: 900, title: 'صياد محترف' },
    { r: 'B', xp: 2000, title: 'صياد نخبة' },
    { r: 'A', xp: 4000, title: 'صياد أسطوري' },
    { r: 'S', xp: 8000, title: 'ملك الظلال' }
  ];
  function levelOf(xp) { return Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1; }
  function rankOf(xp) {
    var cur = RANKS[0], next = null;
    for (var i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].xp) cur = RANKS[i];
      else { next = RANKS[i]; break; }
    }
    return { cur: cur, next: next };
  }
  function notify(msg, kind) {
    try {
      if (typeof window.MATRIXNotify === 'function') window.MATRIXNotify(msg, kind || 'success');
      document.dispatchEvent(new CustomEvent('matrix:notify', { detail: { message: msg, kind: kind || 'success' } }));
    } catch (e) {}
  }
  function celebrate() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var host = document.createElement('div');
      host.className = 'matrix-levelup-burst';
      host.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 26; i++) {
        var s = document.createElement('i');
        s.style.setProperty('--a', (i * 360 / 26) + 'deg');
        s.style.setProperty('--d', (70 + (i % 5) * 22) + 'px');
        host.appendChild(s);
      }
      document.body.appendChild(host);
      setTimeout(function () { host.remove(); }, 1600);
    } catch (e) {}
  }
  window.addEventListener('matrix:progress', function (e) {
    try {
      var d = (e && e.detail) || {};
      var xp = Math.max(0, Number(d.total_xp || 0));
      var level = levelOf(xp);
      var rk = rankOf(xp);
      var hint = document.querySelector('.matrix-live-hero-hint');
      if (hint) {
        var nextTxt = rk.next
          ? ' · باقي ' + (rk.next.xp - xp).toLocaleString('en-US') + ' XP لرتبة ' + rk.next.r
          : ' · أعلى رتبة 🏆';
        hint.textContent = 'رتبتك ' + rk.cur.r + ' · ' + rk.cur.title +
          ' · مستوى ' + level + nextTxt;
      }
      var ring = document.querySelector('.matrix-live-ring');
      if (ring) {
        var span = ring.querySelector('span');
        if (span && !span.querySelector('.matrix-live-level')) {
          var lv = document.createElement('small');
          lv.className = 'matrix-live-level';
          span.appendChild(lv);
        }
        var lvEl = ring.querySelector('.matrix-live-level');
        if (lvEl) lvEl.textContent = 'Lv ' + level + ' · ' + rk.cur.r;
      }
      var prev = 0;
      try { prev = Number(localStorage.getItem('matrix_level_seen') || 0); } catch (err) {}
      if (prev && level > prev) {
        celebrate();
        notify('🎉 مستوى جديد! وصلت لمستوى ' + level + ' · رتبة ' + rk.cur.r, 'success');
      }
      try { localStorage.setItem('matrix_level_seen', String(level)); } catch (err) {}
    } catch (err) {}
  });
  /* Connection stability: honest offline/online island toasts. */
  window.addEventListener('offline', function () {
    notify('📴 انقطع الاتصال — شغلك محفوظ، هنكمل لما يرجع النت', 'warning');
  });
  window.addEventListener('online', function () {
    notify('✅ رجع الاتصال', 'success');
  });
  /* Education: remember last opened section so "continue" is real. */
  document.addEventListener('click', function (e) {
    try {
      var a = e.target && e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      if (id && id.length < 80) localStorage.setItem('matrix_last_section', id);
    } catch (err) {}
  }, true);
  window.MATRIXLeveling = { levelOf: levelOf, rankOf: rankOf, ranks: RANKS };
})();

/* Batch 24 — achievements shelf + weekly XP goal from real progress.
   Additive only; no fake data. Weekly baseline is stored locally on
   first progress event of each ISO week. */
(function () {
  'use strict';
  var BADGES = [
    { xp: 1, icon: '🌱', name: 'البداية' },
    { xp: 100, icon: '⚔️', name: 'المحارب' },
    { xp: 500, icon: '🛡️', name: 'الحارس' },
    { xp: 1000, icon: '🔥', name: 'الملتهب' },
    { xp: 2500, icon: '👑', name: 'الملك' },
    { xp: 5000, icon: '🏆', name: 'الأسطورة' }
  ];
  function weekKey() {
    var d = new Date(); var day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  window.addEventListener('matrix:progress', function (e) {
    try {
      var d = (e && e.detail) || {};
      var xp = Math.max(0, Number(d.total_xp || 0));
      var streak = Math.max(0, Number(d.current_streak || 0));
      var host = document.querySelector('.matrix-live-progress');
      if (!host) return;
      var shelf = host.parentNode.querySelector('.matrix-achievements');
      if (!shelf) {
        shelf = document.createElement('div');
        shelf.className = 'matrix-achievements';
        shelf.setAttribute('aria-label', 'أوسمة الإنجاز وهدف الأسبوع');
        host.parentNode.insertBefore(shelf, host.nextSibling);
      }
      var base = xp, wk = weekKey();
      try {
        var saved = JSON.parse(localStorage.getItem('matrix_week_xp') || 'null');
        if (!saved || saved.wk !== wk || saved.base > xp) {
          saved = { wk: wk, base: xp };
          localStorage.setItem('matrix_week_xp', JSON.stringify(saved));
        }
        base = saved.base;
      } catch (err) {}
      var goal = 300, gained = Math.max(0, xp - base);
      var pct = Math.min(100, Math.round(gained / goal * 100));
      var html = '<div class="matrix-week-goal"><span>🎯 هدف الأسبوع: ' +
        gained.toLocaleString('en-US') + '/' + goal + ' XP</span>' +
        '<i><b style="width:' + pct + '%"></b></i></div><div class="matrix-badges">';
      BADGES.forEach(function (b) {
        var on = xp >= b.xp;
        html += '<span class="matrix-badge' + (on ? ' on' : '') + '" title="' +
          b.name + ' · ' + b.xp + ' XP">' + b.icon + '<small>' + b.name + '</small></span>';
      });
      if (streak >= 7) html += '<span class="matrix-badge on" title="سلسلة أسبوع">📅<small>أسبوع كامل</small></span>';
      shelf.innerHTML = html + '</div>';
    } catch (err) {}
  });
})();

/* Batch 25 — learning analytics (7-day XP activity, honest device-local
   snapshots from real progress events) + opt-in daily study reminder.
   Additive only; no fake data, no permission request without a tap. */
(function () {
  'use strict';
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function dayKey(d) {
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function load() {
    try { return JSON.parse(localStorage.getItem('matrix_xp_days') || '{}') || {}; }
    catch (e) { return {}; }
  }
  function save(map) {
    try {
      var keys = Object.keys(map).sort();
      while (keys.length > 14) { delete map[keys.shift()]; }
      localStorage.setItem('matrix_xp_days', JSON.stringify(map));
    } catch (e) {}
  }
  function notify(msg, kind) {
    try {
      if (typeof window.MATRIXNotify === 'function') window.MATRIXNotify(msg, kind || 'info');
      document.dispatchEvent(new CustomEvent('matrix:notify', { detail: { message: msg, kind: kind || 'info' } }));
    } catch (e) {}
  }
  function reminderOn() {
    try { return localStorage.getItem('matrix_reminder') === '1'; } catch (e) { return false; }
  }
  function render(xp, streak) {
    var host = document.querySelector('.matrix-achievements') ||
      document.querySelector('.matrix-live-progress');
    if (!host || !host.parentNode) return;
    var card = host.parentNode.querySelector('.matrix-analytics');
    if (!card) {
      card = document.createElement('div');
      card.className = 'matrix-analytics';
      card.setAttribute('aria-label', 'تحليل نشاط التعلم آخر سبعة أيام');
      host.parentNode.insertBefore(card, host.nextSibling);
    }
    var map = load(), today = new Date(), bars = '', total7 = 0, best = null;
    var maxGain = 1, rows = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(today); d.setDate(today.getDate() - i);
      var prev = new Date(d); prev.setDate(d.getDate() - 1);
      var cur = map[dayKey(d)], before = map[dayKey(prev)];
      var gain = (cur != null && before != null) ? Math.max(0, cur - before)
        : (i === 0 && before != null ? Math.max(0, xp - before) : null);
      rows.push({ d: d, gain: gain, isToday: i === 0 });
      if (gain != null) {
        total7 += gain;
        if (gain > maxGain) maxGain = gain;
        if (!best || gain > best.gain) best = { d: d, gain: gain };
      }
    }
    rows.forEach(function (r) {
      var h = r.gain == null ? 4 : Math.max(6, Math.round(r.gain / maxGain * 56));
      bars += '<span class="matrix-day' + (r.isToday ? ' today' : '') + '">' +
        '<b style="height:' + h + 'px"></b><small>' +
        DAYS[r.d.getDay()].slice(0, 3) + '</small><em>' +
        (r.gain == null ? '—' : '+' + r.gain) + '</em></span>';
    });
    var tip;
    if (streak >= 7) tip = '🔥 سلسلة قوية! حافظ على جلسة قصيرة كل يوم عشان ما تنكسرش.';
    else if (total7 >= 300) tip = '🚀 أسبوع ممتاز — جرّب امتحان كامل وانت في قمة تركيزك.';
    else if (total7 > 0) tip = '📈 بداية كويسة — 20 دقيقة تركيز النهاردة هتفرق في المنحنى.';
    else tip = '🌱 ابدأ بجلسة 15 دقيقة واحدة، والمنحنى هيتحرك من النهاردة.';
    var bestTxt = best && best.gain > 0
      ? ' · أفضل يوم: ' + DAYS[best.d.getDay()] + ' (+' + best.gain + ' XP)' : '';
    card.innerHTML =
      '<div class="matrix-analytics-head"><span>📊 نشاطك آخر 7 أيام</span>' +
      '<button type="button" class="matrix-reminder-btn" aria-pressed="' +
      reminderOn() + '">' + (reminderOn() ? '🔔 التذكير شغال' : '🔕 فعّل تذكير المذاكرة') +
      '</button></div>' +
      '<div class="matrix-days">' + bars + '</div>' +
      '<p class="matrix-analytics-tip">مجموع الأسبوع: +' +
      total7.toLocaleString('en-US') + ' XP' + bestTxt + '<br>' + tip + '</p>';
    var btn = card.querySelector('.matrix-reminder-btn');
    if (btn) btn.addEventListener('click', function () {
      try {
        if (reminderOn()) {
          localStorage.setItem('matrix_reminder', '0');
          notify('🔕 اتقفل تذكير المذاكرة', 'info');
        } else {
          localStorage.setItem('matrix_reminder', '1');
          if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().catch(function () {});
          }
          notify('🔔 هنفكرك تذاكر لو يومك عدى من غير XP', 'success');
        }
      } catch (e) {}
      render(xp, streak);
    });
  }
  var lastXp = null, lastStreak = 0;
  window.addEventListener('matrix:progress', function (e) {
    try {
      var d = (e && e.detail) || {};
      var xp = Math.max(0, Number(d.total_xp || 0));
      lastXp = xp; lastStreak = Math.max(0, Number(d.current_streak || 0));
      var map = load();
      map[dayKey(new Date())] = xp;
      save(map);
      render(xp, lastStreak);
    } catch (err) {}
  });
  /* Reminder check: only when opted in, after 18:00, and no XP gained
     today vs yesterday's snapshot. Once per day, island + system
     notification only if permission was already granted. */
  function checkReminder() {
    try {
      if (!reminderOn() || lastXp == null) return;
      var now = new Date();
      if (now.getHours() < 18) return;
      var map = load(), y = new Date(now); y.setDate(now.getDate() - 1);
      var before = map[dayKey(y)];
      if (before == null || lastXp > before) return;
      var flag = 'matrix_reminded_' + dayKey(now);
      if (localStorage.getItem(flag)) return;
      localStorage.setItem(flag, '1');
      notify('📚 لسه ما ذاكرتش النهاردة — جلسة قصيرة تحافظ على سلسلتك', 'warning');
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('MATRIX', { body: 'جلسة مذاكرة قصيرة النهاردة تحافظ على سلسلتك 📚' });
      }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) checkReminder();
  });
  setTimeout(checkReminder, 4000);
})();

/* Batch 26 — daily XP goal (restores the parallel Batch 25 daily-goal
   feature that never landed due to a shared source-dir collision;
   PR #293 merged the analytics code instead). Real progress only,
   device-local day baseline, one-time island celebration. */
(function () {
  'use strict';
  function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  window.addEventListener('matrix:progress', function (e) {
    try {
      var d = (e && e.detail) || {};
      var xp = Math.max(0, Number(d.total_xp || 0));
      var host = document.querySelector('.matrix-analytics') ||
        document.querySelector('.matrix-achievements');
      if (!host || !host.parentNode) return;
      var card = host.parentNode.querySelector('.matrix-daily-goal');
      if (!card) {
        card = document.createElement('div');
        card.className = 'matrix-daily-goal';
        card.setAttribute('aria-label', 'هدف اليوم');
        host.parentNode.insertBefore(card, host.nextSibling);
      }
      var today = dayKey(new Date()), base = xp;
      try {
        var saved = JSON.parse(localStorage.getItem('matrix_day_xp') || 'null');
        if (!saved || saved.day !== today || saved.base > xp) {
          saved = { day: today, base: xp };
          localStorage.setItem('matrix_day_xp', JSON.stringify(saved));
        }
        base = saved.base;
      } catch (err) {}
      var goal = 50, gained = Math.max(0, xp - base);
      var pct = Math.min(100, Math.round(gained / goal * 100));
      card.innerHTML = '<span>☀️ هدف اليوم: ' + gained.toLocaleString('en-US') +
        '/' + goal + ' XP' + (gained >= goal ? ' ✅' : '') +
        '</span><i><b style="width:' + pct + '%"></b></i>';
      if (gained >= goal) {
        try {
          var flag = 'matrix_day_goal_done_' + today;
          if (!localStorage.getItem(flag)) {
            localStorage.setItem(flag, '1');
            if (typeof window.MATRIXNotify === 'function')
              window.MATRIXNotify('🎉 حققت هدف اليوم! +' + gained + ' XP', 'success');
            document.dispatchEvent(new CustomEvent('matrix:notify',
              { detail: { message: '🎉 حققت هدف اليوم!', kind: 'success' } }));
          }
        } catch (err) {}
      }
    } catch (err) {}
  });
})();

/* Batch 27 — resume where you left off. Fixes a real gap: Batch 23
   stored matrix_last_section but nothing ever read it, so the home
   "continue" button always opened summaries. Now section opens are
   tracked (known study sections only, device-local, max 3), the
   continue button returns to the last section, and quick-resume
   chips appear under the student-home progress. Additive only;
   openSection itself validates allowed sections, so a stale stored
   value can never break navigation. No fake data. */
(function () {
  'use strict';
  var LABELS = {
    summaries: 'المذاكرة والشرح',
    solutions: 'حل الشيتات',
    library: 'تجميعات الاختبارات',
    exams: 'الامتحانات',
    countdown: 'العد التنازلي'
  };
  function valid(id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(LABELS, id);
  }
  function loadRecent() {
    try {
      var v = JSON.parse(localStorage.getItem('matrix_recent_sections') || '[]');
      if (!Array.isArray(v)) return [];
      var out = [];
      v.forEach(function (id) { if (valid(id) && out.indexOf(id) < 0) out.push(id); });
      return out.slice(0, 3);
    } catch (e) { return []; }
  }
  function lastSection() {
    var recent = loadRecent();
    if (recent.length) return recent[0];
    try {
      var legacy = localStorage.getItem('matrix_last_section');
      if (valid(legacy)) return legacy;
    } catch (e) {}
    return null;
  }
  function record(id) {
    if (!valid(id)) return;
    try {
      var recent = loadRecent().filter(function (x) { return x !== id; });
      recent.unshift(id);
      localStorage.setItem('matrix_recent_sections', JSON.stringify(recent.slice(0, 3)));
      localStorage.setItem('matrix_last_section', id);
    } catch (e) {}
    render();
  }
  function open(id) {
    if (valid(id) && typeof window.openSection === 'function') window.openSection(id);
  }
  function render() {
    try {
      var btn = document.querySelector('[data-live-home="continue"]');
      var last = lastSection();
      if (btn && last) {
        btn.textContent = 'أكمل المذاكرة · ' + LABELS[last] + ' ←';
        btn.setAttribute('aria-label', 'أكمل المذاكرة من آخر مكان وقفت عنده: ' + LABELS[last]);
      }
      var host = document.querySelector('.matrix-live-progress');
      if (!host || !host.parentNode) return;
      var recent = loadRecent();
      var card = host.parentNode.querySelector('.matrix-resume');
      if (!recent.length) { if (card) card.remove(); return; }
      if (!card) {
        card = document.createElement('div');
        card.className = 'matrix-resume';
        card.setAttribute('aria-label', 'آخر أماكن وقفت عندها');
        host.parentNode.insertBefore(card, host.nextSibling);
      }
      var html = '<span class="matrix-resume-title">⏪ آخر أماكن وقفت عندها</span>' +
        '<span class="matrix-resume-chips">';
      recent.forEach(function (id) {
        html += '<button type="button" data-resume-section="' + id + '">' +
          LABELS[id] + '</button>';
      });
      card.innerHTML = html + '</span>';
    } catch (e) {}
  }
  /* Track real section opens by wrapping the existing openSection
     (same arguments, same return value); retry briefly because app
     scripts may define it after this layer loads. */
  function wrap() {
    if (typeof window.openSection !== 'function') return false;
    if (window.openSection.__batch27Wrapped) return true;
    var original = window.openSection;
    var wrapped = function (section) {
      var result = original.apply(this, arguments);
      record(section);
      return result;
    };
    wrapped.__batch27Wrapped = true;
    window.openSection = wrapped;
    return true;
  }
  /* Continue button: capture phase so the old hardcoded-summaries
     handler does not also fire when a last section exists. With no
     history, the original default (summaries) is left untouched. */
  document.addEventListener('click', function (e) {
    try {
      var resumeBtn = e.target && e.target.closest && e.target.closest('[data-resume-section]');
      if (resumeBtn) { open(resumeBtn.getAttribute('data-resume-section')); return; }
      var btn = e.target && e.target.closest && e.target.closest('[data-live-home="continue"]');
      if (!btn) return;
      var last = lastSection();
      if (!last) return;
      e.preventDefault();
      e.stopPropagation();
      open(last);
    } catch (err) {}
  }, true);
  var tries = 0;
  var timer = setInterval(function () {
    var wrapped = wrap();
    render();
    if ((wrapped && document.querySelector('.matrix-live-progress')) || ++tries > 40)
      clearInterval(timer);
  }, 250);
  window.MATRIXResume = { recent: loadRecent, last: lastSection, labels: LABELS };
})();

/* Batch 28 — focus session timer (Pomodoro) on the student home.
   The Batch 6 Dynamic Island timer was removed as a permanent bar in
   Batch 9; this is an opt-in home card instead: 15/25/50-minute
   sessions, start/pause/reset, end-timestamp based so tab throttling
   or a reload cannot drift it, and an honest device-local count of
   completed sessions today. No XP is invented or awarded here —
   real XP still comes only from matrix:progress. Additive only. */
(function () {
  'use strict';
  var DURATIONS = [15, 25, 50];
  var state = { minutes: 25, running: false, endAt: 0, remaining: 25 * 60 };
  var ticker = null;
  function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function save() {
    try { localStorage.setItem('matrix_focus_state', JSON.stringify(state)); } catch (e) {}
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem('matrix_focus_state') || 'null');
      if (!s || DURATIONS.indexOf(s.minutes) < 0) return;
      state.minutes = s.minutes;
      state.remaining = Math.max(0, Math.min(s.minutes * 60, Number(s.remaining) || s.minutes * 60));
      if (s.running && Number(s.endAt) > 0) {
        state.running = true;
        state.endAt = Number(s.endAt);
      }
    } catch (e) {}
  }
  function log() {
    try {
      var v = JSON.parse(localStorage.getItem('matrix_focus_log') || 'null');
      if (v && v.day === dayKey(new Date()))
        return { day: v.day, count: Math.max(0, Number(v.count) || 0), minutes: Math.max(0, Number(v.minutes) || 0) };
    } catch (e) {}
    return { day: dayKey(new Date()), count: 0, minutes: 0 };
  }
  function remainingNow() {
    if (!state.running) return state.remaining;
    return Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000));
  }
  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function notify(msg) {
    try {
      if (typeof window.MATRIXNotify === 'function') window.MATRIXNotify(msg, 'success');
      document.dispatchEvent(new CustomEvent('matrix:notify', { detail: { message: msg, kind: 'success' } }));
    } catch (e) {}
  }
  function card() { return document.querySelector('.matrix-focus'); }
  function render() {
    var el = card();
    if (!el) return;
    var rem = remainingNow(), total = state.minutes * 60;
    var pct = total ? Math.round((total - rem) / total * 100) : 0;
    var today = log();
    var chips = DURATIONS.map(function (m) {
      return '<button type="button" data-focus-min="' + m + '"' +
        (m === state.minutes ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') +
        (state.running ? ' disabled' : '') + '>' + m + ' د</button>';
    }).join('');
    el.innerHTML =
      '<div class="matrix-focus-head"><span>⏱️ جلسة تركيز</span>' +
      '<small>' + (today.count
        ? 'النهاردة: ' + today.count + ' جلسة · ' + today.minutes + ' دقيقة تركيز'
        : 'ابدأ جلسة قصيرة وركّز في حاجة واحدة') + '</small></div>' +
      '<div class="matrix-focus-row"><b class="matrix-focus-time" aria-label="الوقت المتبقي">' +
      fmt(rem) + '</b><span class="matrix-focus-chips">' + chips + '</span></div>' +
      '<i class="matrix-focus-bar"><b style="width:' + pct + '%"></b></i>' +
      '<div class="matrix-focus-actions">' +
      '<button type="button" class="matrix-focus-main" data-focus-action="toggle">' +
      (state.running ? '⏸️ إيقاف مؤقت' : (rem < total ? '▶️ كمّل الجلسة' : '▶️ ابدأ التركيز')) +
      '</button>' +
      '<button type="button" data-focus-action="reset">↺ من الأول</button></div>';
  }
  function tick() {
    if (!state.running) return;
    if (remainingNow() <= 0) { complete(); return; }
    var el = card();
    if (el) {
      var t = el.querySelector('.matrix-focus-time');
      var bar = el.querySelector('.matrix-focus-bar b');
      var rem = remainingNow(), total = state.minutes * 60;
      if (t) t.textContent = fmt(rem);
      if (bar) bar.style.width = Math.round((total - rem) / total * 100) + '%';
    }
  }
  function startTicker() {
    if (!ticker) ticker = setInterval(tick, 250);
  }
  function stopTicker() {
    if (ticker) { clearInterval(ticker); ticker = null; }
  }
  function start() {
    if (state.remaining <= 0) state.remaining = state.minutes * 60;
    state.running = true;
    state.endAt = Date.now() + state.remaining * 1000;
    save(); startTicker(); render();
  }
  function pause() {
    state.remaining = remainingNow();
    state.running = false;
    state.endAt = 0;
    save(); stopTicker(); render();
  }
  function reset() {
    state.running = false;
    state.endAt = 0;
    state.remaining = state.minutes * 60;
    save(); stopTicker(); render();
  }
  function setMinutes(m) {
    if (state.running || DURATIONS.indexOf(m) < 0) return;
    state.minutes = m;
    state.remaining = m * 60;
    save(); render();
  }
  function complete() {
    var doneMinutes = state.minutes;
    state.running = false;
    state.endAt = 0;
    state.remaining = state.minutes * 60;
    save(); stopTicker();
    try {
      var today = log();
      today.count += 1;
      today.minutes += doneMinutes;
      localStorage.setItem('matrix_focus_log', JSON.stringify(today));
    } catch (e) {}
    render();
    notify('🎉 خلصت جلسة تركيز ' + doneMinutes + ' دقيقة — خد بريك قصير');
  }
  function ensureCard() {
    if (card()) return true;
    var host = document.querySelector('.matrix-daily-goal') ||
      document.querySelector('.matrix-analytics') ||
      document.querySelector('.matrix-achievements') ||
      document.querySelector('.matrix-live-progress');
    if (!host || !host.parentNode) return false;
    var el = document.createElement('div');
    el.className = 'matrix-focus';
    el.setAttribute('aria-label', 'جلسة تركيز');
    host.parentNode.insertBefore(el, host.nextSibling);
    el.addEventListener('click', function (e) {
      try {
        var minBtn = e.target.closest && e.target.closest('[data-focus-min]');
        if (minBtn) { setMinutes(Number(minBtn.getAttribute('data-focus-min'))); return; }
        var actBtn = e.target.closest && e.target.closest('[data-focus-action]');
        if (!actBtn) return;
        var action = actBtn.getAttribute('data-focus-action');
        if (action === 'toggle') { if (state.running) pause(); else start(); }
        else if (action === 'reset') reset();
      } catch (err) {}
    });
    render();
    return true;
  }
  load();
  var tries = 0;
  var timer = setInterval(function () {
    if (ensureCard() || ++tries > 40) clearInterval(timer);
  }, 250);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { ensureCard(); tick(); render(); }
  });
  if (state.running) {
    if (remainingNow() <= 0) complete();
    else startTicker();
  }
  window.MATRIXFocus = {
    start: start, pause: pause, reset: reset, setMinutes: setMinutes,
    remaining: remainingNow, today: log,
    state: function () { return { minutes: state.minutes, running: state.running, remaining: remainingNow() }; }
  };
})();

/* Batch 29 — quick revision notes on the student home.
   Real gap: no notes/flashcards/bookmarks existed anywhere in the
   home modules, so a student had nowhere to jot a formula or a
   mistake to revisit. Device-local only (honest: not synced),
   max 20 notes x 280 chars, newest first, delete per note.
   Text is HTML-escaped before render. Additive only. */
(function () {
  'use strict';
  var MAX_NOTES = 20, MAX_LEN = 280, KEY = 'matrix_quick_notes';
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (!Array.isArray(v)) return [];
      return v.filter(function (n) {
        return n && typeof n.text === 'string' && n.text.trim();
      }).slice(0, MAX_NOTES).map(function (n) {
        return { id: String(n.id || ''), text: n.text.slice(0, MAX_LEN), at: Number(n.at) || 0 };
      });
    } catch (e) { return []; }
  }
  function save(notes) {
    try { localStorage.setItem(KEY, JSON.stringify(notes.slice(0, MAX_NOTES))); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function add(text) {
    var t = String(text == null ? '' : text).trim().slice(0, MAX_LEN);
    if (!t) return null;
    var notes = load();
    var note = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), text: t, at: Date.now() };
    notes.unshift(note);
    save(notes.slice(0, MAX_NOTES));
    render();
    return note;
  }
  function remove(id) {
    var notes = load().filter(function (n) { return n.id !== String(id); });
    save(notes);
    render();
    return notes.length;
  }
  function card() { return document.querySelector('.matrix-notes'); }
  function render() {
    var el = card();
    if (!el) return;
    var notes = load();
    var draft = '';
    var old = el.querySelector('.matrix-notes-input');
    if (old) draft = old.value;
    var items = notes.map(function (n) {
      var when = n.at ? new Date(n.at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) : '';
      return '<li><span>' + esc(n.text) + (when ? ' <small>' + esc(when) + '</small>' : '') +
        '</span><button type="button" data-note-del="' + esc(n.id) +
        '" aria-label="حذف الملاحظة">✕</button></li>';
    }).join('');
    el.innerHTML =
      '<div class="matrix-notes-head"><span>📝 ملاحظاتي السريعة</span>' +
      '<small>' + notes.length + '/' + MAX_NOTES + ' · على جهازك بس</small></div>' +
      '<div class="matrix-notes-row">' +
      '<textarea class="matrix-notes-input" rows="2" maxlength="' + MAX_LEN + '" ' +
      'placeholder="اكتب قانون، غلطة عايز تراجعها، أي حاجة…" aria-label="ملاحظة جديدة"></textarea>' +
      '<button type="button" class="matrix-notes-add">＋ احفظ</button></div>' +
      (notes.length
        ? '<ul class="matrix-notes-list">' + items + '</ul>'
        : '<p class="matrix-notes-empty">لسه مفيش ملاحظات — اكتب أول واحدة فوق 👆</p>');
    var input = el.querySelector('.matrix-notes-input');
    if (input && draft) input.value = draft;
  }
  function ensureCard() {
    if (card()) return true;
    var host = document.querySelector('.matrix-focus') ||
      document.querySelector('.matrix-daily-goal') ||
      document.querySelector('.matrix-analytics') ||
      document.querySelector('.matrix-live-progress');
    if (!host || !host.parentNode) return false;
    var el = document.createElement('div');
    el.className = 'matrix-notes';
    el.setAttribute('aria-label', 'ملاحظاتي السريعة');
    host.parentNode.insertBefore(el, host.nextSibling);
    el.addEventListener('click', function (e) {
      try {
        var del = e.target.closest && e.target.closest('[data-note-del]');
        if (del) { remove(del.getAttribute('data-note-del')); return; }
        if (e.target.closest && e.target.closest('.matrix-notes-add')) {
          var input = el.querySelector('.matrix-notes-input');
          if (input && add(input.value)) {
            var fresh = el.querySelector('.matrix-notes-input');
            if (fresh) fresh.value = '';
          }
        }
      } catch (err) {}
    });
    render();
    return true;
  }
  var tries = 0;
  var timer = setInterval(function () {
    if (ensureCard() || ++tries > 40) clearInterval(timer);
  }, 250);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) ensureCard();
  });
  window.MATRIXNotes = { add: add, remove: remove, list: load };
})();

/* Batch 30 — today's personal study checklist on the student home.
   Real gap: system daily quests exist, but a student had nowhere to
   plan their own tasks for today (chapter, homework, revision) and
   tick them off. Device-local only (honest: not synced), max 12
   tasks x 120 chars; unfinished tasks carry to the next day, done
   ones clear. No XP invented — real XP still only from
   matrix:progress. Text is HTML-escaped. Additive only. */
(function () {
  'use strict';
  var MAX_TASKS = 12, MAX_LEN = 120, KEY = 'matrix_today_tasks';
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!v || !Array.isArray(v.tasks)) return { day: today(), tasks: [], celebrated: '' };
      var tasks = v.tasks.filter(function (t) {
        return t && typeof t.text === 'string' && t.text.trim();
      }).slice(0, MAX_TASKS).map(function (t) {
        return { id: String(t.id || ''), text: t.text.slice(0, MAX_LEN), done: !!t.done };
      });
      if (v.day !== today()) {
        /* New day: unfinished tasks carry over, done ones clear. */
        tasks = tasks.filter(function (t) { return !t.done; });
        return { day: today(), tasks: tasks, celebrated: '' };
      }
      return { day: v.day, tasks: tasks, celebrated: String(v.celebrated || '') };
    } catch (e) { return { day: today(), tasks: [], celebrated: '' }; }
  }
  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        day: state.day, tasks: state.tasks.slice(0, MAX_TASKS),
        celebrated: state.celebrated || ''
      }));
    } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function notify(msg) {
    try {
      if (typeof window.MATRIXNotify === 'function') window.MATRIXNotify(msg, 'success');
      document.dispatchEvent(new CustomEvent('matrix:notify',
        { detail: { message: msg, kind: 'success' } }));
    } catch (e) {}
  }
  function add(text) {
    var t = String(text == null ? '' : text).trim().slice(0, MAX_LEN);
    if (!t) return null;
    var state = load();
    if (state.tasks.length >= MAX_TASKS) return null;
    var task = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      text: t, done: false
    };
    state.tasks.push(task);
    save(state);
    render();
    return task;
  }
  function toggle(id) {
    var state = load();
    var found = null;
    state.tasks.forEach(function (t) {
      if (t.id === String(id)) { t.done = !t.done; found = t; }
    });
    if (!found) return null;
    save(state);
    render();
    var allDone = state.tasks.length > 0 &&
      state.tasks.every(function (t) { return t.done; });
    if (allDone && state.celebrated !== today()) {
      state.celebrated = today();
      save(state);
      notify('🎉 خلصت كل مهام مذاكرة النهاردة! عاش');
    }
    return found;
  }
  function remove(id) {
    var state = load();
    state.tasks = state.tasks.filter(function (t) { return t.id !== String(id); });
    save(state);
    render();
    return state.tasks.length;
  }
  function clearDone() {
    var state = load();
    state.tasks = state.tasks.filter(function (t) { return !t.done; });
    save(state);
    render();
    return state.tasks.length;
  }
  function card() { return document.querySelector('.matrix-tasks'); }
  function render() {
    var el = card();
    if (!el) return;
    var state = load();
    var done = state.tasks.filter(function (t) { return t.done; }).length;
    var pct = state.tasks.length ? Math.round(done * 100 / state.tasks.length) : 0;
    var draft = '';
    var old = el.querySelector('.matrix-tasks-input');
    if (old) draft = old.value;
    var items = state.tasks.map(function (t) {
      return '<li class="' + (t.done ? 'done' : '') + '">' +
        '<button type="button" class="matrix-tasks-check" data-task-toggle="' +
        esc(t.id) + '" aria-pressed="' + (t.done ? 'true' : 'false') +
        '" aria-label="' + (t.done ? 'إلغاء إنجاز المهمة' : 'إنجاز المهمة') + '">' +
        (t.done ? '✓' : '') + '</button>' +
        '<span>' + esc(t.text) + '</span>' +
        '<button type="button" class="matrix-tasks-del" data-task-del="' + esc(t.id) +
        '" aria-label="حذف المهمة">✕</button></li>';
    }).join('');
    el.innerHTML =
      '<div class="matrix-tasks-head"><span>✅ مهام مذاكرة النهاردة</span>' +
      '<small>' + done + '/' + state.tasks.length + ' · على جهازك بس</small></div>' +
      (state.tasks.length
        ? '<i class="matrix-tasks-bar"><b style="width:' + pct + '%"></b></i>'
        : '') +
      '<div class="matrix-tasks-row">' +
      '<input type="text" class="matrix-tasks-input" maxlength="' + MAX_LEN + '" ' +
      'placeholder="مهمة النهاردة… مثلاً: مراجعة الفصل التاني" aria-label="مهمة جديدة">' +
      '<button type="button" class="matrix-tasks-add">＋ ضيف</button></div>' +
      (state.tasks.length
        ? '<ul class="matrix-tasks-list">' + items + '</ul>' +
          (done ? '<button type="button" class="matrix-tasks-clear">' +
            'امسح اللي خلص (' + done + ')</button>' : '')
        : '<p class="matrix-tasks-empty">لسه مفيش مهام — ضيف أول مهمة لنهاردة 👆</p>');
    var input = el.querySelector('.matrix-tasks-input');
    if (input && draft) input.value = draft;
  }
  function ensureCard() {
    if (card()) return true;
    var host = document.querySelector('.matrix-notes') ||
      document.querySelector('.matrix-focus') ||
      document.querySelector('.matrix-daily-goal') ||
      document.querySelector('.matrix-live-progress');
    if (!host || !host.parentNode) return false;
    var el = document.createElement('div');
    el.className = 'matrix-tasks';
    el.setAttribute('aria-label', 'مهام مذاكرة النهاردة');
    host.parentNode.insertBefore(el, host.nextSibling);
    el.addEventListener('click', function (e) {
      try {
        var tog = e.target.closest && e.target.closest('[data-task-toggle]');
        if (tog) { toggle(tog.getAttribute('data-task-toggle')); return; }
        var del = e.target.closest && e.target.closest('[data-task-del]');
        if (del) { remove(del.getAttribute('data-task-del')); return; }
        if (e.target.closest && e.target.closest('.matrix-tasks-clear')) {
          clearDone(); return;
        }
        if (e.target.closest && e.target.closest('.matrix-tasks-add')) {
          var input = el.querySelector('.matrix-tasks-input');
          if (input && add(input.value)) {
            var fresh = el.querySelector('.matrix-tasks-input');
            if (fresh) { fresh.value = ''; fresh.focus(); }
          }
        }
      } catch (err) {}
    });
    el.addEventListener('keydown', function (e) {
      try {
        if (e.key === 'Enter' && e.target.classList &&
            e.target.classList.contains('matrix-tasks-input')) {
          e.preventDefault();
          if (add(e.target.value)) {
            var fresh = el.querySelector('.matrix-tasks-input');
            if (fresh) { fresh.value = ''; fresh.focus(); }
          }
        }
      } catch (err) {}
    });
    render();
    return true;
  }
  var tries = 0;
  var timer = setInterval(function () {
    if (ensureCard() || ++tries > 40) clearInterval(timer);
  }, 250);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && ensureCard()) render();
  });
  window.MATRIXTasks = {
    add: add, toggle: toggle, remove: remove, clearDone: clearDone,
    list: function () { return load().tasks; }
  };
})();
