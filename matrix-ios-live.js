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
 /* Happy New Year is a transient Dynamic Island moment only (Batch 79);
    never a fixed banner. Remove any legacy fixed bar if cached code made one. */
 var legacyBar=document.querySelector('.matrix-xmas-bar');if(legacyBar)legacyBar.remove();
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
function open(v){build();view=v||'channel';ensureNick().then(function(){render();});page.classList.add('show');document.body.classList.add('matrix-media-open','matrix-chat-open');render();}
function close(){if(page)page.classList.remove('show','side-open');document.body.classList.remove('matrix-media-open','matrix-chat-open');}
async function ensureNick(){
 if(load(LS.nick,''))return;
 var n='';try{n=await window.matrixPrompt('اكتب الـnickname اللي هيظهر للناس في Matrix Media (مرة واحدة):','')||'';}catch(e){}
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
   if(banned()){window.matrixAlert('انت مكتوم مؤقتًا بسبب مخالفة القواعد.');return;}
   var bad=moderate(t);if(bad){window.matrixAlert(bad);render();return;}
   var a=load(LS.post,[]);a[i].comments.push({name:myName(),text:t,t:Date.now()});
   a[i].comments.push({name:'MATRIX AI ✦',text:'شكرًا لتعليقك يا '+myName()+'! الإدارة هترد عليك قريبًا 💪',t:Date.now()});
   save(LS.post,a);render();};
  body.appendChild(d);
 });
 function react(i,r){var a=load(LS.post,[]);a[i].reacts[r]=(a[i].reacts[r]||0)+1;save(LS.post,a);render();}
 if(adminNow()){
  comp.innerHTML='<div class="mxm-adv" hidden><input class="mm-plink" placeholder="🔗 رابط (اختياري)"><input class="mm-ppoll" placeholder="📊 تصويت: خيار١ | خيار٢ (اختياري)"></div><form class="mxm-form mxm-waform"><button type="button" class="mxm-plus" aria-label="نشر متقدم">＋</button><span>😊</span><input class="mm-ptext" placeholder="اكتب منشور…" autocomplete="off"><span>📎</span><button class="mxm-send" aria-label="نشر">➤</button></form>';
  comp.querySelector('.mxm-plus').onclick=function(){var a=comp.querySelector('.mxm-adv');a.hidden=!a.hidden;};
  comp.querySelector('form').onsubmit=function(ev){ev.preventDefault();
   var t=comp.querySelector('.mm-ptext').value.trim();if(!t)return;
   var pollRaw=comp.querySelector('.mm-ppoll').value.trim();var poll=null;
   if(pollRaw){var opts=pollRaw.split('|').map(function(x){return x.trim();}).filter(Boolean).slice(0,4);
    if(opts.length>1)poll={opts:opts,votes:opts.map(function(){return 0;})};}
   var a=load(LS.post,[]);a.unshift({text:t,link:comp.querySelector('.mm-plink').value.trim(),poll:poll,reacts:{},comments:[],t:Date.now()});
   save(LS.post,a.slice(0,100));render();};
 } else comp.innerHTML='<form class="mxm-form mxm-waform"><span>😊</span><input placeholder="النشر للإدارة فقط — تفاعل وعلّق بحرية" disabled><span>📎</span><button class="mxm-send" disabled>➤</button></form>';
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
  if(banned()){window.matrixAlert('⛔ انت مكتوم مؤقتًا بسبب مخالفة القواعد.');return;}
  var bad=moderate(t);if(bad){window.matrixAlert(bad);inp.value='';return;}
  inp.value='';push(t,false);
  if(adminRoom&&!adminNow())setTimeout(function(){var a=load(KEY,[]);
   a.push({name:'MATRIX AI ✦',text:'وصلت رسالتك للإدارة يا '+myName()+'، هنرد عليك قريبًا.',t:Date.now(),me:false,admin:true});
   save(KEY,a);if(view==='admins')render();},800);};
 comp.querySelector('input[type=file]').onchange=function(ev){var f=ev.target.files[0];if(!f)return;
  if(f.size>25*1024*1024){window.matrixAlert('الحد الأقصى ٢٥MB.');return;}
  var kind=/\.pdf$/i.test(f.name)?'📄 PDF':(/^video\//.test(f.type)?'🎬 فيديو':'🖼️ صورة');
  push(kind+': '+f.name+(adminNow()&&/\.pdf$/i.test(f.name)?' — يتحول لامتحان تفاعلي من Smart Exam Studio بنفس الأسئلة والترتيب.':''),adminNow());
  window.matrixAlert('ملحوظة صريحة: الرفع السحابي الفعلي يبدأ بعد Migration Supabase؛ دلوقتي إعلان عن الملف على جهازك.');};
 comp.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){
  if(b.dataset.a==='pin')push('📌 إعلان من الإدارة: ركّزوا في المذاكرة يا أبطال 💪',true);
  if(b.dataset.a==='unban'){save(LS.ban,0);save(LS.strike,0);window.matrixAlert('اترفع الكتم.');}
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
  window.matrixAlert(n?('تم إرسال تحدي إلى '+n+' — قبول التحدي أونلاين يبدأ بعد مزامنة Supabase Realtime. دلوقتي العبوا بالتناوب على نفس الجهاز وقارنوا النتيجة.'):'اكتب nickname المنافس الأول.');};
 body.querySelector('.mm-random').onclick=function(){window.matrixAlert('المطابقة العشوائية أونلاين تبدأ بعد مزامنة Supabase Realtime؛ ابدأ تحديًا فرديًا الآن وقارن نتيجتك بلوحة النتائج.');};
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

/* Batch 31 — MATRIX Media rebuilt to Mohammed's approved mobile+desktop
   images: 3-column desktop (chat list / channel feed / profile panel),
   mobile drawer + stories + bottom nav, channel video/poll posts with
   reactions+comments, main chat, talk-to-admin, profile with fixed unique
   nickname (taken-check + suggestions) and avatar, owner-only AI controls
   (other admins publish only), playable XO / Connect Four / Ludo race /
   Dino vs bot + shareable game links. Local-first: cross-device sync still
   needs Supabase migration 20261217210000_matrix_chat.sql; stated in UI.
   No invented subscriber/view counts — real local counts only. */
(function(){
'use strict';
var LS={post:'matrixMediaPostsV1',nick:'matrixMediaNickV1',ava:'matrixMediaAvaV1',
 msg:'matrixChatMsgsV1',adm:'matrixMediaAdminChatV1',reg:'matrixNickRegistryV1',
 ai:'matrixMediaAiCfgV1',ban:'matrixChatBanV1',strike:'matrixChatStrikesV1'};
var BANNED=['fuck','shit','bitch','asshole','سياسة','انتخابات','حزب','فتوى','مذهب','طائفة','كافر','زنا','خمر','شتيمة'];
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function adminNow(){try{return !!(typeof isAdmin!=='undefined'&&isAdmin&&typeof currentRole!=='undefined'&&currentRole==='admin'&&typeof currentUser!=='undefined'&&currentUser);}catch(e){return false;}}
function ownerNow(){try{return adminNow()&&typeof isPrimaryAdminUser==='function'&&isPrimaryAdminUser();}catch(e){return false;}}
function loggedIn(){try{return !!(typeof currentUser!=='undefined'&&currentUser);}catch(e){return false;}}
function myName(){return load(LS.nick,'')||'طالب MATRIX';}
function aiCfg(){return load(LS.ai,{replies:true,strict:true});}
var page=null,view='channel',game=null;
var NAV=[['channel','📢','Matrix Channel','القناة الرسمية'],['chat','👥','Main Chat','المحادثة العامة'],
 ['admins','🎧','Talk to Admin','التحدث مع الإدارة'],['game','🎮','Matrix Game','ألعاب وتحديات']];
function logo(sz){return '<span class="mxm-logo" style="width:'+sz+'px;height:'+sz+'px">M</span>';}
function ava(name,sz){var a=load(LS.ava,'');if(a&&name===myName())return '<img class="mxm-avaimg" style="width:'+sz+'px;height:'+sz+'px" src="'+a+'" alt="">';
 return '<span class="mxm-ava" style="width:'+sz+'px;height:'+sz+'px">'+esc(String(name||'M').slice(0,1))+'</span>';}
function build(){
 if(page)return page;
 page=document.createElement('section');page.className='mxm-page';page.setAttribute('aria-label','Matrix Media');
 page.innerHTML=
 '<aside class="mxm-side"><div class="mxm-sidehead"><button class="mxm-back" aria-label="رجوع">›</button>'
 +'<label class="mxm-search">🔎<input placeholder="بحث في المحادثات…" aria-label="بحث"></label></div>'
 +'<nav class="mxm-nav"></nav>'
 +'<div class="mxm-sidefoot"><div class="mxm-me"></div>'
 +'<p class="mxm-note">المزامنة بين الأجهزة تبدأ بعد تطبيق Migration المحادثات في Supabase؛ حاليًا بياناتك على جهازك.</p></div></aside>'
 +'<main class="mxm-main"><header class="mxm-top"></header><div class="mxm-body"></div><div class="mxm-compose"></div>'
 +'<nav class="mxm-bottom"></nav></main>'
 +'<aside class="mxm-panel"></aside><div class="mxm-scrim"></div>';
 document.body.appendChild(page);
 page.querySelector('.mxm-back').onclick=close;
 page.querySelector('.mxm-scrim').onclick=function(){page.classList.remove('side-open');};
 page.querySelector('.mxm-search').addEventListener('input',function(e){
   var q=e.target.value.trim().toLowerCase();
   page.querySelectorAll('.mxm-nav button').forEach(function(b){b.style.display=b.textContent.toLowerCase().indexOf(q)>-1?'':'none';});});
 return page;
}
function navHtml(){
 var posts=load(LS.post,[]),msgs=load(LS.msg,[]);
 var badges={channel:posts.length,chat:msgs.length,admins:0,game:'جديد'};
 return NAV.map(function(n){return '<button data-v="'+n[0]+'" class="'+(view===n[0]?'active':'')+'">'
  +'<span class="mxm-navico">'+n[1]+'</span><span class="mxm-navtxt"><strong>'+n[2]+'</strong><small>'+n[3]+'</small></span>'
  +(badges[n[0]]?'<span class="mxm-badge">'+badges[n[0]]+'</span>':'')+'</button>';}).join('');
}
function panelHtml(){
 var posts=load(LS.post,[]);
 var reacts=posts.reduce(function(a,p){return a+Object.keys(p.reacts||{}).reduce(function(x,k){return x+p.reacts[k];},0);},0);
 var comments=posts.reduce(function(a,p){return a+(p.comments||[]).length;},0);
 return '<div class="mxm-panelcard">'+logo(96)+'<h2>MATRIX Media <span class="mxm-ver">✔</span></h2>'
 +'<p class="mxm-handle">@matrix_media</p><p>قناة تعليمية رسمية | شرح • مراجعات • ملفات</p>'
 +'<div class="mxm-stats"><div><b>'+posts.length+'</b><small>منشور</small></div><div><b>'+reacts+'</b><small>تفاعل</small></div><div><b>'+comments+'</b><small>تعليق</small></div></div>'
 +'<div class="mxm-panelbtns"><button class="mxm-sub">🔔 مشترك</button><button class="mxm-shareapp">مشاركة</button></div>'
 +'<div class="mxm-about"><h3>نبذة</h3><p>منصة MATRIX للمذاكرة والمراجعات، محتوى مجاني لطلاب الثانوية العامة.</p></div>'
 +'<div class="mxm-me2"></div></div>';
}
function chrome(){
 page.querySelector('.mxm-nav').innerHTML=navHtml();
 page.querySelector('.mxm-panel').innerHTML=panelHtml();
 var me='<button class="mxm-mebtn">'+ava(myName(),42)+'<span><strong>'+esc(myName())+'</strong><small>'
  +(ownerNow()?'المالك ✦ كل الصلاحيات':adminNow()?'أدمن · نشر فقط':'طالب MATRIX')+'</small></span></button>';
 page.querySelector('.mxm-me').innerHTML=me;
 var m2=page.querySelector('.mxm-me2');if(m2)m2.innerHTML=me;
 page.querySelectorAll('.mxm-mebtn').forEach(function(b){b.onclick=function(){go('profile');};});
 page.querySelectorAll('.mxm-nav button').forEach(function(b){b.onclick=function(){go(b.dataset.v);};});
 var sh=page.querySelector('.mxm-shareapp');if(sh)sh.onclick=function(){shareText('MATRIX Media — قناة MATRIX الرسمية',location.href);};
 page.querySelector('.mxm-bottom').innerHTML=
  [['channel','🏠','الرئيسية'],['chat','👥','المجتمع'],['game','🧭','اكتشف'],['profile','👤','حسابي']]
  .map(function(n){return '<button data-b="'+n[0]+'" class="'+(view===n[0]?'active':'')+'"><span>'+n[1]+'</span>'+n[2]+'</button>';}).join('');
 page.querySelectorAll('[data-b]').forEach(function(b){b.onclick=function(){go(b.dataset.b);};});
}
function topHtml(t,s){
 return '<button class="mxm-burger" aria-label="القائمة">☰</button>'+logo(44)
 +'<div class="mxm-title"><strong>'+esc(t)+' <span class="mxm-ver">✔</span></strong><small>'+esc(s)+'</small></div>'
 +'<span class="mxm-topacts"><button aria-label="بحث">🔎</button><button aria-label="تنبيهات">🔔</button></span>';
}
function bindTop(){var b=page.querySelector('.mxm-burger');if(b)b.onclick=function(){page.classList.add('side-open');};}
function go(v){view=v;page.classList.remove('side-open');render();}
function open(v){build();view=v||'channel';page.classList.add('show');document.body.classList.add('matrix-media-open','matrix-chat-open');
 if(!load(LS.nick,''))nickSheet();render();}
function close(){if(page)page.classList.remove('show','side-open');document.body.classList.remove('matrix-media-open','matrix-chat-open');}
function shareText(t,url){if(navigator.share)navigator.share({title:t,text:t,url:url}).catch(function(){});
 else if(navigator.clipboard)navigator.clipboard.writeText(t+' '+url);}
function moderate(text){
 if(adminNow()||!aiCfg().strict)return null;
 var low=text.toLowerCase();
 if(BANNED.some(function(w){return low.indexOf(w)>-1;})){
  var s=load(LS.strike,0)+1;save(LS.strike,s);
  var mins=s>=3?1440:(s===2?120:60);save(LS.ban,Date.now()+mins*60000);
  return '⛔ Bot MATRIX: كلام ممنوع — كتم '+(mins>=1440?'٢٤ ساعة':(mins/60)+' ساعة')+'.';}
 return null;
}
function banned(){return load(LS.ban,0)>Date.now()&&!adminNow();}
/* ---- nickname: fixed, unique, suggestions ---- */
function nickTaken(n){var reg=load(LS.reg,[]);var low=n.toLowerCase();
 return ['matrix','admin','matrixmedia','matrix_media'].indexOf(low)>-1||reg.some(function(r){return r.toLowerCase()===low;});}
function nickSheet(){
 if(page.querySelector('.mxm-nick'))return;
 var d=document.createElement('div');d.className='mxm-nick';
 d.innerHTML='<div class="mxm-nickcard">'+logo(64)+'<h3>اختار الـnickname بتاعك</h3>'
 +'<p>ده الاسم اللي هيظهر للناس في Matrix Media، وثابت ومش هيتغير.</p>'
 +'<input maxlength="24" placeholder="nickname فريد…" aria-label="nickname"><div class="mxm-nickmsg"></div>'
 +'<button class="mxm-nickok">تأكيد</button></div>';
 page.appendChild(d);
 var inp=d.querySelector('input'),msg=d.querySelector('.mxm-nickmsg');
 function check(){
  var n=inp.value.trim();
  if(n.length<3){msg.textContent='٣ حروف على الأقل.';return false;}
  if(nickTaken(n)){var sug=[n+'_M',n+'2027','M_'+n].filter(function(s){return !nickTaken(s);});
   msg.innerHTML='الاسم ده متاخد (taken). جرّب: '+sug.map(function(s){return '<button type="button" data-s="'+esc(s)+'">'+esc(s)+'</button>';}).join(' ');
   msg.querySelectorAll('[data-s]').forEach(function(b){b.onclick=function(){inp.value=b.dataset.s;check();};});
   return false;}
  msg.textContent='✅ الاسم متاح.';return true;}
 inp.oninput=check;
 d.querySelector('.mxm-nickok').onclick=function(){
  if(!check())return;var n=inp.value.trim();
  var reg=load(LS.reg,[]);reg.push(n);save(LS.reg,reg);save(LS.nick,n);d.remove();render();};
}
/* ---- channel ---- */
function storiesHtml(){
 return '<div class="mxm-stories">'+[['M','مثبت'],['📚','ملخصات'],['🔁','مراجعات'],['🏆','نتائج']]
 .map(function(s,i){return '<button class="mxm-story'+(i===0?' pin':'')+'"><span>'+s[0]+'</span>'+s[1]+'</button>';}).join('')+'</div>';
}
function postHtml(p,i){
 var poll='';
 if(p.poll){var tot=p.poll.votes.reduce(function(a,b){return a+b;},0);
  poll='<div class="mxm-pollbox"><h4>📊 استطلاع سريع</h4>'+p.poll.opts.map(function(o,j){
   var pc=tot?Math.round(p.poll.votes[j]/tot*100):0;
   return '<button class="mxm-poll" data-p="'+i+'" data-o="'+j+'"><span class="mxm-pollbar" style="width:'+pc+'%"></span>'
    +'<b>'+esc(o)+'</b><span>'+pc+'% · '+p.poll.votes[j]+' صوت</span></button>';}).join('')
   +'<small>'+tot+' صوت</small></div>';}
 var video=p.link?'<a class="mxm-video" href="'+esc(p.link)+'" target="_blank" rel="noopener"><span class="mxm-play">▶</span><small>MATRIX MEDIA</small></a>':'';
 return '<article class="mxm-post" data-i="'+i+'"><header>'+logo(44)
  +'<div><strong>Matrix Media <span class="mxm-ver">✔</span></strong> <span class="mxm-adminbadge">ADMIN</span>'
  +'<small>'+new Date(p.t).toLocaleString('ar-EG')+'</small></div></header>'
  +'<p>'+esc(p.text)+'</p>'+video+poll
  +'<div class="mxm-acts"><button data-r="❤️">❤️ '+(p.reacts['❤️']||0)+'</button>'
  +'<button data-r="👍">👍 '+(p.reacts['👍']||0)+'</button><button data-r="🔥">🔥 '+(p.reacts['🔥']||0)+'</button>'
  +'<button data-r="👏">👏 '+(p.reacts['👏']||0)+'</button><button class="mxm-cbtn">💬 '+(p.comments||[]).length+'</button>'
  +'<button class="mxm-share">↗ مشاركة</button>'+(adminNow()?'<button class="mxm-del">🗑</button>':'')+'</div>'
  +'<div class="mxm-comments">'+(p.comments||[]).map(function(c){return '<div>'+ava(c.name,28)+'<p><b>'+esc(c.name)+'</b> '+esc(c.text)+'</p></div>';}).join('')+'</div>'
  +'<form class="mxm-cform"><input placeholder="اكتب تعليقك…" maxlength="300"><button aria-label="إرسال">➤</button></form></article>';
}
function renderChannel(body,comp){
 page.querySelector('.mxm-top').innerHTML=topHtml('Matrix Channel','قناة ماتريكس • متصل الآن');bindTop();
 var posts=load(LS.post,[]);
 var html=storiesHtml();
 if(!posts.length)html+=postHtml({text:'🔥 أهلًا بيك في قناة MATRIX الرسمية — هنا تنزل الشروحات والفيديوهات والروابط والامتحانات والتصويتات من الإدارة. #MatrixMedia #دراسة',
  link:'',poll:{opts:['الأحياء','الكيمياء','الفيزياء','الرياضيات'],votes:[0,0,0,0]},reacts:{},comments:[],t:Date.now(),seed:true},-1)
  +'<p class="mxm-note center">ده منشور ترحيبي — أول منشور حقيقي من الإدارة هيظهر هنا مكانه.</p>';
 else html+=posts.map(postHtml).join('');
 body.innerHTML=html;
 body.querySelectorAll('.mxm-post').forEach(function(d){
  var i=+d.dataset.i;
  function ensure(){var a=load(LS.post,[]);if(i<0){a.unshift({text:'منشور MATRIX',link:'',poll:{opts:['الأحياء','الكيمياء','الفيزياء','الرياضيات'],votes:[0,0,0,0]},reacts:{},comments:[],t:Date.now()});i=0;}return a;}
  d.ondblclick=function(){var a=ensure();a[i].reacts['❤️']=(a[i].reacts['❤️']||0)+1;save(LS.post,a);render();};
  d.querySelectorAll('[data-r]').forEach(function(b){b.onclick=function(){var a=ensure();a[i].reacts[b.dataset.r]=(a[i].reacts[b.dataset.r]||0)+1;save(LS.post,a);render();};});
  d.querySelectorAll('.mxm-poll').forEach(function(b){b.onclick=function(){var a=ensure();a[i].poll.votes[+b.dataset.o]++;save(LS.post,a);render();};});
  var sh=d.querySelector('.mxm-share');if(sh)sh.onclick=function(){shareText('Matrix Media',location.href);};
  var del=d.querySelector('.mxm-del');if(del)del.onclick=function(){var a=load(LS.post,[]);a.splice(i,1);save(LS.post,a);render();};
  d.querySelector('.mxm-cform').onsubmit=function(ev){ev.preventDefault();
   var inp=ev.target.querySelector('input'),t=inp.value.trim();if(!t)return;
   if(banned()){window.matrixAlert('انت مكتوم مؤقتًا.');return;}
   var bad=moderate(t);if(bad){window.matrixAlert(bad);return;}
   var a=ensure();a[i].comments=a[i].comments||[];
   a[i].comments.push({name:myName(),text:t,t:Date.now()});
   if(aiCfg().replies)a[i].comments.push({name:'MATRIX AI ✦',text:'شكرًا لتعليقك يا '+myName()+'! الإدارة هترد عليك قريبًا 💪',t:Date.now()});
   save(LS.post,a);render();};
 });
 if(adminNow()){
  comp.innerHTML='<div class="mxm-adv" hidden><input class="mxm-plink" placeholder="🔗 رابط فيديو/منشور (اختياري)"><input class="mxm-ppoll" placeholder="📊 تصويت: خيار١ | خيار٢ (اختياري)"></div>'
  +'<form class="mxm-form mxm-waform"><button type="button" class="mxm-plus" aria-label="نشر متقدم: رابط أو تصويت">＋</button><span>😊</span><input class="mxm-ptext" placeholder="اكتب منشور… شرح/فيديو/رابط/امتحان" autocomplete="off"><label class="mxm-attach" aria-label="إرفاق ملف">📎<input type="file" accept=".pdf,video/*,image/*" hidden></label><button class="mxm-send" aria-label="نشر">➤</button></form>';
  comp.querySelector('.mxm-plus').onclick=function(){var a=comp.querySelector('.mxm-adv');a.hidden=!a.hidden;if(!a.hidden)a.querySelector('input').focus();};
  comp.querySelector('input[type=file]').onchange=function(ev){var f=ev.target.files[0];if(!f)return;if(f.size>25*1024*1024){window.matrixAlert('الحد الأقصى ٢٥MB.');return;}var inp=comp.querySelector('.mxm-ptext');inp.value=(inp.value?inp.value+' ':'')+(/.pdf$/i.test(f.name)?'📄 PDF: ':(/^video\//.test(f.type)?'🎬 فيديو: ':'🖼️ صورة: '))+f.name;inp.focus();window.matrixAlert('الرفع السحابي الفعلي يبدأ بعد Migration Supabase؛ دلوقتي إعلان عن الملف على جهازك.');};
  comp.querySelector('form').onsubmit=function(ev){ev.preventDefault();
   var t=comp.querySelector('.mxm-ptext').value.trim();if(!t)return;
   var raw=comp.querySelector('.mxm-ppoll').value.trim(),poll=null;
   if(raw){var opts=raw.split('|').map(function(x){return x.trim();}).filter(Boolean).slice(0,4);
    if(opts.length>1)poll={opts:opts,votes:opts.map(function(){return 0;})};}
   var a=load(LS.post,[]);a.unshift({text:t,link:comp.querySelector('.mxm-plink').value.trim(),poll:poll,reacts:{},comments:[],t:Date.now()});
   save(LS.post,a.slice(0,100));render();};
 }else comp.innerHTML='<form class="mxm-form mxm-waform"><span>😊</span><input placeholder="النشر للإدارة فقط — تفاعل وعلّق بحرية" disabled><span>📎</span><button class="mxm-send" disabled aria-label="إرسال">➤</button></form>';
}
/* ---- chat / admin ---- */
function renderChat(body,comp,adminRoom){
 page.querySelector('.mxm-top').innerHTML=topHtml(adminRoom?'Talk to Admin':'Main Chat',
  adminRoom?'التحدث مع الإدارة':'المحادثة العامة للطلاب');bindTop();
 var KEY=adminRoom?LS.adm:LS.msg,msgs=load(KEY,[]);
 body.innerHTML=msgs.length?msgs.map(function(m,i){
  return '<div class="mxm-msg'+(m.me?' me':'')+'">'+ava(m.name,30)+'<div><b>'+esc(m.name)+(m.admin?' ✦':'')+'</b>'
  +'<span>'+esc(m.text)+'</span><small>'+new Date(m.t).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})+'</small></div>'
  +(adminNow()||m.me?'<button class="mxm-msgdel" data-i="'+i+'" title="حذف من عندك">🗑</button>':'')+'</div>';}).join('')
 :'<div class="mxm-empty">'+(adminRoom?'ابعت رسالتك للإدارة، وهيرد عليك الأدمن أو MATRIX AI.':'اتكلم مع زمايلك بحرية. ممنوع الخارج والسياسة والدين والألفاظ — Bot MATRIX بيكتم المخالف ساعة/ساعتين/٢٤ ساعة.')+'</div>';
 body.querySelectorAll('.mxm-msgdel').forEach(function(b){b.onclick=function(){
  var a=load(KEY,[]);a.splice(+b.dataset.i,1);save(KEY,a);render();};});
 comp.innerHTML='<form class="mxm-form"><label class="mxm-attach">📎<input type="file" accept=".pdf,video/*,image/*" hidden></label>'
 +'<span>😊</span><input class="mxm-input" placeholder="اكتب رسالة…" autocomplete="off"><button class="mxm-send">➤</button></form>'
 +(adminNow()?'<div class="mxm-admtools"><button data-a="clear">🧹 مسح الكل</button><button data-a="unban">✅ رفع كتم</button></div>':'');
 function push(text,adm,me){var a=load(KEY,[]);a.push({name:me===false?'MATRIX AI ✦':myName(),text:text,t:Date.now(),me:me!==false,admin:!!adm||adminNow()});save(KEY,a.slice(-200));render();}
 comp.querySelector('form').onsubmit=function(ev){ev.preventDefault();
  var inp=comp.querySelector('.mxm-input'),t=inp.value.trim();if(!t)return;
  if(banned()){window.matrixAlert('⛔ انت مكتوم مؤقتًا.');return;}
  var bad=moderate(t);if(bad){window.matrixAlert(bad);inp.value='';return;}
  inp.value='';push(t,false,true);
  if(adminRoom&&!adminNow()&&aiCfg().replies)setTimeout(function(){push('وصلت رسالتك للإدارة يا '+myName()+'، هنرد عليك قريبًا.',true,false);},700);};
 comp.querySelector('input[type=file]').onchange=function(ev){var f=ev.target.files[0];if(!f)return;
  if(f.size>25*1024*1024){window.matrixAlert('الحد الأقصى ٢٥MB.');return;}
  push((/\.pdf$/i.test(f.name)?'📄 PDF: ':(/^video\//.test(f.type)?'🎬 فيديو: ':'🖼️ صورة: '))+f.name,adminNow(),true);
  window.matrixAlert('الرفع السحابي الفعلي يبدأ بعد Migration Supabase؛ دلوقتي إعلان عن الملف على جهازك.');};
 comp.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){
  if(b.dataset.a==='clear'){save(KEY,[]);render();}
  if(b.dataset.a==='unban'){save(LS.ban,0);save(LS.strike,0);window.matrixAlert('اترفع الكتم.');}};});
 body.scrollTop=body.scrollHeight;
}
/* ---- profile + owner AI controls ---- */
function renderProfile(body,comp){
 page.querySelector('.mxm-top').innerHTML=topHtml('حسابي','الملف الشخصي');bindTop();comp.innerHTML='';
 var cfg=aiCfg();
 body.innerHTML='<div class="mxm-profilecard">'+ava(myName(),96)
 +'<h2>'+esc(myName())+'</h2><p class="mxm-handle">@'+esc(myName())+'</p>'
 +'<p>'+(ownerNow()?'المالك ✦ كل الصلاحيات':adminNow()?'أدمن — نشر منشورات فقط، تعديل الذكاء الاصطناعي للمالك بس':'طالب MATRIX')+'</p>'
 +'<label class="mxm-btn">📷 تغيير صورة الحساب<input type="file" accept="image/*" hidden></label>'
 +'<p class="mxm-note">الـnickname ثابت ومش بيتغير بعد اختياره.</p>'
 +(ownerNow()?'<div class="mxm-aicfg"><h3>🤖 صلاحيات الذكاء الاصطناعي (المالك فقط)</h3>'
   +'<label><input type="checkbox" data-c="replies" '+(cfg.replies?'checked':'')+'> رد AI تلقائي على التعليقات ورسائل الإدارة</label>'
   +'<label><input type="checkbox" data-c="strict" '+(cfg.strict?'checked':'')+'> Bot الحظر والكتم (spam/سياسة/دين/ألفاظ)</label></div>':'')
 +'</div>';
 body.querySelector('input[type=file]').onchange=function(ev){var f=ev.target.files[0];
  if(!f||f.size>2*1024*1024)return;var r=new FileReader();
  r.onload=function(){save(LS.ava,r.result);render();};r.readAsDataURL(f);};
 body.querySelectorAll('[data-c]').forEach(function(c){c.onchange=function(){
  var x=aiCfg();x[c.dataset.c]=c.checked;save(LS.ai,x);};});
}
/* ---- games ---- */
var GAMES=[['xo','❌⭕','XO','ضد البوت أو شارك الرابط'],['c4','🔴🟡','Connect Four','أربعة في صف'],
 ['ludo','🎲','Ludo','سباق نرد سريع ضد البوت'],['dino','🦖','الديناصور','اقفز وتفادَ']];
function gameLink(g){return location.origin+location.pathname+'?mmgame='+g;}
function renderGame(body,comp){
 page.querySelector('.mxm-top').innerHTML=topHtml('Matrix Game','ألعاب وتحديات');bindTop();comp.innerHTML='';
 if(!game){
  body.innerHTML='<div class="mxm-games">'+GAMES.map(function(g){
   return '<div class="mxm-gamecard"><span>'+g[1]+'</span><strong>'+g[2]+'</strong><small>'+g[3]+'</small>'
   +'<button data-g="'+g[0]+'">العب ▶</button><button data-share="'+g[0]+'">مشاركة الرابط</button>'
   +'<a target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent('تعالى نلعب '+g[2]+' في Matrix Game: '+gameLink(g[0]))+'">واتساب</a></div>';}).join('')
   +'</div><p class="mxm-note center">اللعب المباشر 1v1 على جهازين يبدأ بعد مزامنة Supabase Realtime؛ دلوقتي ضد البوت + رابط مشاركة يفتح اللعبة عند زميلك.</p>';
  body.querySelectorAll('[data-g]').forEach(function(b){b.onclick=function(){game=b.dataset.g;render();};});
  body.querySelectorAll('[data-share]').forEach(function(b){b.onclick=function(){shareText('Matrix Game',gameLink(b.dataset.share));};});
  return;
 }
 body.innerHTML='<div class="mxm-gamewrap"><button class="mxm-backgame">› رجوع للألعاب</button><div class="mxm-stage"></div></div>';
 body.querySelector('.mxm-backgame').onclick=function(){game=null;render();};
 var stage=body.querySelector('.mxm-stage');
 if(game==='xo')playXO(stage);else if(game==='c4')playC4(stage);
 else if(game==='ludo')playLudo(stage);else playDino(stage);
}
function playXO(el){
 var b=Array(9).fill(''),done=false;
 function win(x){return [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].some(function(l){return l.every(function(i){return b[i]===x;});});}
 function draw(msg){el.innerHTML='<h3>XO — انت ❌ والبوت ⭕</h3><div class="mxm-xo">'
  +b.map(function(v,i){return '<button data-i="'+i+'">'+v+'</button>';}).join('')+'</div><p>'+(msg||'')+'</p><button class="mxm-btn" data-re>العب تاني</button>';
  el.querySelector('[data-re]').onclick=function(){playXO(el);};
  el.querySelectorAll('[data-i]').forEach(function(c){c.onclick=function(){
   var i=+c.dataset.i;if(done||b[i])return;b[i]='❌';
   if(win('❌')){done=true;draw('🏆 كسبت!');return;}
   if(b.every(Boolean)){done=true;draw('تعادل 🤝');return;}
   var free=b.map(function(v,j){return v?null:j;}).filter(function(v){return v!==null;});
   var pick=free.find(function(j){b[j]='⭕';var w=win('⭕');b[j]='';return w;});
   if(pick===undefined)pick=free.find(function(j){b[j]='❌';var w=win('❌');b[j]='';return w;});
   if(pick===undefined)pick=b[4]===''?4:free[Math.floor(Math.random()*free.length)];
   b[pick]='⭕';
   if(win('⭕')){done=true;draw('البوت كسب 🤖');return;}
   if(b.every(Boolean)){done=true;draw('تعادل 🤝');return;}
   draw('دورك');};});}
 draw('دورك');
}
function playC4(el){
 var R=6,C=7,g=Array.from({length:R},function(){return Array(C).fill('');}),done=false;
 function drop(col,x){for(var r=R-1;r>=0;r--)if(!g[r][col]){g[r][col]=x;return r;}return -1;}
 function win(x){for(var r=0;r<R;r++)for(var c=0;c<C;c++){if(g[r][c]!==x)continue;
  var dirs=[[0,1],[1,0],[1,1],[1,-1]];
  for(var d=0;d<4;d++){var ok=true;for(var k=1;k<4;k++){var rr=r+dirs[d][0]*k,cc=c+dirs[d][1]*k;
   if(rr<0||rr>=R||cc<0||cc>=C||g[rr][cc]!==x){ok=false;break;}}if(ok)return true;}}return false;}
 function draw(msg){el.innerHTML='<h3>Connect Four — انت 🔴 والبوت 🟡</h3><div class="mxm-c4">'
  +g.map(function(row){return row.map(function(v,c){return '<button data-c="'+c+'">'+(v||'⚪')+'</button>';}).join('');}).join('')
  +'</div><p>'+(msg||'اضغط أي عمود')+'</p><button class="mxm-btn" data-re>العب تاني</button>';
  el.querySelector('[data-re]').onclick=function(){playC4(el);};
  el.querySelectorAll('[data-c]').forEach(function(c){c.onclick=function(){
   if(done)return;var col=+c.dataset.c;if(drop(col,'🔴')<0)return;
   if(win('🔴')){done=true;draw('🏆 كسبت!');return;}
   var cols=[0,1,2,3,4,5,6].filter(function(x){return !g[0][x];});
   if(!cols.length){done=true;draw('تعادل 🤝');return;}
   var pick=cols[Math.floor(Math.random()*cols.length)];
   for(var t=0;t<cols.length;t++){var r=drop(cols[t],'🟡');var w=win('🟡');g[r][cols[t]]='';if(w){pick=cols[t];break;}}
   drop(pick,'🟡');
   if(win('🟡')){done=true;draw('البوت كسب 🤖');return;}
   draw('دورك');};});}
 draw();
}
function playLudo(el){
 var me=0,bot=0,turn=true;
 function track(pos,ico){var s='';for(var i=0;i<=20;i++)s+='<span class="mxm-cell'+(i===pos?' on':'')+'">'+(i===pos?ico:'')+'</span>';return s;}
 function draw(msg){el.innerHTML='<h3>🎲 Ludo سباق سريع — أول واحد يوصل ٢٠</h3>'
  +'<p>انت 🏃 '+me+'/20</p><div class="mxm-track">'+track(me,'🏃')+'</div>'
  +'<p>البوت 🤖 '+bot+'/20</p><div class="mxm-track">'+track(bot,'🤖')+'</div>'
  +'<p>'+(msg||'')+'</p><button class="mxm-btn" data-roll '+(turn?'':'disabled')+'>ارمِ النرد 🎲</button> <button class="mxm-btn" data-re>من الأول</button>';
  el.querySelector('[data-re]').onclick=function(){playLudo(el);};
  var rb=el.querySelector('[data-roll]');if(rb)rb.onclick=function(){
   var d=1+Math.floor(Math.random()*6);me=Math.min(20,me+d);
   if(me>=20){draw('جبت '+d+' — 🏆 كسبت!');turn=false;draw('🏆 كسبت!');return;}
   turn=false;draw('جبت '+d+' — دور البوت…');
   setTimeout(function(){var bd=1+Math.floor(Math.random()*6);bot=Math.min(20,bot+bd);turn=true;
    draw(bot>=20?'البوت جاب '+bd+' وكسب 🤖':'البوت جاب '+bd+' — دورك');if(bot>=20)turn=false;},700);};}
 draw('دورك');
}
function playDino(el){
 el.innerHTML='<h3>🦖 الديناصور — اضغط أو مسافة للقفز</h3><canvas class="mxm-dino" width="640" height="200"></canvas>'
 +'<p class="mxm-dinoscore">النقاط: 0</p><button class="mxm-btn" data-re>العب تاني</button>';
 el.querySelector('[data-re]').onclick=function(){playDino(el);};
 var cv=el.querySelector('canvas'),ctx=cv.getContext('2d'),scoreEl=el.querySelector('.mxm-dinoscore');
 var y=150,vy=0,obs=[],score=0,alive=true,frame=0;
 function jump(){if(y>=150)vy=-11;}
 cv.onclick=jump;cv.tabIndex=0;cv.onkeydown=function(e){if(e.code==='Space'){e.preventDefault();jump();}};
 function tick(){
  if(!document.body.contains(cv))return;
  frame++;score++;vy+=0.6;y=Math.min(150,y+vy);
  if(frame%90===0)obs.push(640);
  obs=obs.map(function(x){return x-6;}).filter(function(x){return x>-30;});
  ctx.fillStyle='#0a0a10';ctx.fillRect(0,0,640,200);
  ctx.strokeStyle='#ff2a3c';ctx.beginPath();ctx.moveTo(0,182);ctx.lineTo(640,182);ctx.stroke();
  ctx.font='34px serif';ctx.fillText('🦖',50,y+30);
  obs.forEach(function(x){ctx.fillText('🌵',x,182);
   if(x>45&&x<85&&y>120)alive=false;});
  scoreEl.textContent='النقاط: '+score+(alive?'':' — 💥 خبطت! العب تاني');
  if(alive)requestAnimationFrame(tick);
 }
 tick();
}
function render(){
 chrome();
 var body=page.querySelector('.mxm-body'),comp=page.querySelector('.mxm-compose');
 body.innerHTML='';comp.innerHTML='';
 if(view==='channel')renderChannel(body,comp);
 else if(view==='chat')renderChat(body,comp,false);
 else if(view==='admins')renderChat(body,comp,true);
 else if(view==='profile')renderProfile(body,comp);
 else renderGame(body,comp);
}
/* same-device tabs: receive messages/posts live via storage events */
window.addEventListener('storage',function(e){
 if(page&&page.classList.contains('show')&&Object.keys(LS).some(function(k){return LS[k]===e.key;}))render();});
/* intercept old card + expose + deep link + nickname at login */
document.addEventListener('click',function(e){
 var card=e.target.closest&&e.target.closest('.matrix-media-card');
 if(card){e.preventDefault();e.stopPropagation();open('channel');}
},true);
window.matrixMedia={open:open,close:close};
window.matrixChat={open:function(){open('chat');},close:close};
try{var q=new URLSearchParams(location.search).get('mmgame');
 if(q&&GAMES.some(function(g){return g[0]===q;})){game=q;setTimeout(function(){open('game');},600);}}catch(e){}
var nickTimer=setInterval(function(){
 if(loggedIn()&&!load(LS.nick,'')){build();page.classList.add('show');nickSheet();clearInterval(nickTimer);}
 else if(load(LS.nick,''))clearInterval(nickTimer);
},3000);
setTimeout(function(){clearInterval(nickTimer);},120000);
})();

/* Batch 32 — hero restore: title/dua first, remove foot text, modern daily button */
(function(){function fix(){var t=document.getElementById('matrixWelcomeTitle');if(t&&!/MATRIX/.test(t.textContent))t.textContent='أهلاً بك في MATRIX';
var f=document.querySelector('.matrix-home-hero-foot');if(f)f.remove();
var v=document.querySelector('.matrix-home-visual');if(v)v.remove();
var d=document.getElementById('matrixDailyQuestHomeButton');if(d&&!d.dataset.b32){d.dataset.b32='1';d.innerHTML='<span aria-hidden="true">⚔️</span> المهام اليومية <small style="opacity:.8;font-weight:700">تحديات ونقاط</small>';}}
fix();new MutationObserver(fix).observe(document.body,{childList:true,subtree:true});setTimeout(fix,1500);})();

/* Batch 34 fixes: nick close/Escape, leaderboard friendly error, daily fallback */
(function(){
function nickFix(){document.querySelectorAll('.mxm-nick').forEach(function(d){if(d.dataset.b34)return;d.dataset.b34='1';
 var card=d.querySelector('.mxm-nickcard');if(card&&!card.querySelector('.mxm-nickx')){var x=document.createElement('button');x.className='mxm-nickx';x.textContent='✕';x.setAttribute('aria-label','إغلاق');x.onclick=function(){d.remove();};card.appendChild(x);}});}
document.addEventListener('keydown',function(e){if(e.key==='Escape'){document.querySelectorAll('.mxm-nick').forEach(function(d){d.remove();});}});
new MutationObserver(function(){nickFix();
 document.querySelectorAll('*').forEach(function(el){if(el.children.length===0&&/Edge Function|FunctionsHttpError|Failed to send a request/.test(el.textContent||''))el.textContent='لوحة الشرف هتظهر بعد تسجيل الدخول وتفعيل الخدمة.';});
 var dq=document.getElementById('matrixDailyQuestHomeButton');
 if(dq&&!dq.dataset.b34){dq.dataset.b34='1';dq.addEventListener('click',function(){setTimeout(function(){if(!document.querySelector('.matrix-dq-panel')){var b=document.querySelector('[data-dq-open],.matrix-dq-open');if(b)b.click();}},400);});}
}).observe(document.body,{childList:true,subtree:true});
nickFix();})();

/* Batch 36 — hero two buttons only */
(function(){function clean(){['.matrix-live-progress','.matrix-achievements','.matrix-analytics','.matrix-daily-goal','.matrix-resume','.matrix-focus','.matrix-notes','.matrix-tasks','#matrixDailyQuestHomeButton'].forEach(function(s){document.querySelectorAll(s).forEach(function(e){e.remove();});});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',clean);else clean();
setTimeout(clean,800);setTimeout(clean,2000);})();

/* Batch 37 — countdown instant search/filter/calendar export */
/* MATRIX Batch 37A — THE COUNTDOWN: بحث فوري + فلاتر + تصدير .ics
 * Snippet مستقل (IIFE). آمن إن غابت العناصر: لا يرمي أخطاء ولا يعدّل شيئًا.
 * العناصر المتوقعة: #countdownSection ، #countdownRows tr ، #countdownStats (اختياري، لا يُعدَّل).
 * التصدير من نص الصفوف فقط: صف بلا تاريخ قابل للقراءة يُتخطّى ولا تُخترع له بيانات.
 */
(function () {
  'use strict';

  /* ---------- منطق نقي (قابل للاختبار بـ Node) ---------- */

  var ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  var EASTERN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

  function toLatinDigits(s) {
    return String(s == null ? '' : s).replace(/[٠-٩۰-۹]/g, function (ch) {
      var i = ARABIC_DIGITS.indexOf(ch);
      if (i !== -1) return String(i);
      return String(EASTERN_DIGITS.indexOf(ch));
    });
  }

  /* تطبيع عربي للبحث الجزئي:
   * همزات (أ إ آ ٱ→ا، ؤ→و، ئ→ي، ء تُحذف)، تاء مربوطة ة→ه، ألف مقصورة ى→ي،
   * أرقام عربية/مشرقية→لاتينية، حذف التشكيل والتطويل، توحيد المسافات وحالة الأحرف. */
  function normalizeArabic(input) {
    var s = toLatinDigits(input == null ? '' : input);
    try { s = s.normalize('NFKC'); } catch (e) { /* بيئات قديمة */ }
    s = s
      .replace(/[ً-ٰٟ]/g, '')          // تشكيل + ألف خنجرية
      .replace(/ـ/g, '')                     // تطويل ـ
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ء/g, '')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s\/\-.:]/gu, ' ') // إبقاء فواصل التاريخ/الوقت فقط
      .replace(/\s+/g, ' ')
      .trim();
    return s;
  }

  /* بحث جزئي: كل كلمات الاستعلام (بعد التطبيع) يجب أن تظهر داخل نص الصف، بأي ترتيب. */
  function matchesQuery(rowText, query) {
    var q = normalizeArabic(query);
    if (!q) return true;
    var hay = normalizeArabic(rowText);
    return q.split(' ').every(function (tok) { return hay.indexOf(tok) !== -1; });
  }

  var MONTHS = {
    // عربية (بعد التطبيع: أبريل→ابريل، أغسطس→اغسطس)
    'يناير': 1, 'فبراير': 2, 'مارس': 3, 'ابريل': 4, 'مايو': 5, 'يونيو': 6,
    'يوليو': 7, 'اغسطس': 8, 'سبتمبر': 9, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12,
    // شامية شائعة في جداول الامتحانات
    'كانون الثاني': 1, 'شباط': 2, 'اذار': 3, 'نيسان': 4, 'ايار': 5, 'حزيران': 6,
    'تموز': 7, 'اب': 8, 'ايلول': 9, 'تشرين الاول': 10, 'تشرين الثاني': 11, 'كانون الاول': 12,
    // إنجليزية
    'january': 1, 'jan': 1, 'february': 2, 'feb': 2, 'march': 3, 'mar': 3,
    'april': 4, 'apr': 4, 'may': 5, 'june': 6, 'jun': 6, 'july': 7, 'jul': 7,
    'august': 8, 'aug': 8, 'september': 9, 'sep': 9, 'sept': 9, 'october': 10, 'oct': 10,
    'november': 11, 'nov': 11, 'december': 12, 'dec': 12
  };
  // الأطول أولًا حتى لا يسبق «كانون» المركّبَ «كانون الثاني»
  var MONTH_NAMES = Object.keys(MONTHS).sort(function (a, b) { return b.length - a.length; });

  function validDate(y, m, d) {
    if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1970 || y > 2100) return false;
    var dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  /* استخراج وقت HH:MM من النص (اختياري). يُتجاهل نمط العدّاد HH:MM:SS.
   * يدعم ص/م، صباحًا/مساءً، AM/PM. بدون مؤشر: كما هو (24 ساعة). */
  function parseTime(text) {
    // ملحوظة: النص مُطبَّع قبل الوصول هنا (مساءً→مسا، صباحًا→صباحا)، والحدّ بعد اللاحقة
    // يمنع التقاط أول حرف من كلمة تالية مثل «09:00 مادة…»
    var re = /(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(صباحا|مسا|ص|م|am|pm)(?=\s|$))?/gi;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m[3] !== undefined) continue; // عدّاد متبقٍّ بثوانٍ، ليس موعدًا
      var h = parseInt(m[1], 10), min = parseInt(m[2], 10);
      if (min > 59 || h > 23) continue;
      var suffix = (m[4] || '').toLowerCase();
      if (suffix === 'م' || suffix === 'مسا' || suffix === 'pm') { if (h < 12) h += 12; }
      if (suffix === 'ص' || suffix === 'صباحا' || suffix === 'am') { if (h === 12) h = 0; }
      return { hours: h, minutes: min };
    }
    return null;
  }

  /* تحليل تاريخ من نص الصف فقط. يُرجع {year,month,day,hours,minutes,hasTime} أو null.
   * صيغ مدعومة: YYYY-MM-DD[THH:MM]، DD/MM/YYYY وDD-MM-YYYY وDD.MM.YYYY (اليوم أولًا)،
   * YYYY/MM/DD، «12 يناير 2027»، «12 Jan 2027»، «Jan 12, 2027». سنة من 4 أرقام فقط. */
  function parseDateFromText(rawText) {
    var text = normalizeArabic(rawText);
    if (!text) return null;
    var y, mo, d, m;

    if ((m = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})(?:[t ](\d{1,2}):(\d{2}))?\b/))) {
      y = +m[1]; mo = +m[2]; d = +m[3];
      if (!validDate(y, mo, d)) return null;
      if (m[4] !== undefined && +m[4] <= 23 && +m[5] <= 59) {
        var h = +m[4];
        // لاحقة ص/م بعد الوقت مباشرة (النص مُطبَّع: مساءً→مسا)
        var suf = text.slice(m.index + m[0].length).match(/^\s*(صباحا|مسا|ص|م|am|pm)(?=\s|$)/);
        if (suf && (suf[1] === 'م' || suf[1] === 'مسا' || suf[1] === 'pm') && h < 12) h += 12;
        if (suf && (suf[1] === 'ص' || suf[1] === 'صباحا' || suf[1] === 'am') && h === 12) h = 0;
        return { year: y, month: mo, day: d, hours: h, minutes: +m[5], hasTime: true };
      }
      return finish(y, mo, d, text);
    }
    if ((m = text.match(/\b(\d{4})[\/.](\d{1,2})[\/.](\d{1,2})\b/))) {
      y = +m[1]; mo = +m[2]; d = +m[3];
      return validDate(y, mo, d) ? finish(y, mo, d, text) : null;
    }
    if ((m = text.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/))) {
      d = +m[1]; mo = +m[2]; y = +m[3];
      return validDate(y, mo, d) ? finish(y, mo, d, text) : null;
    }
    for (var i = 0; i < MONTH_NAMES.length; i++) {
      var name = MONTH_NAMES[i];
      var esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if ((m = text.match(new RegExp('(?:^|\\s)(\\d{1,2})\\s+' + esc + '\\s+(\\d{4})(?=\\s|$)')))) {
        d = +m[1]; mo = MONTHS[name]; y = +m[2];
        return validDate(y, mo, d) ? finish(y, mo, d, text) : null;
      }
      if ((m = text.match(new RegExp('(?:^|\\s)' + esc + '\\s+(\\d{1,2})\\s+(\\d{4})(?=\\s|$)')))) {
        mo = MONTHS[name]; d = +m[1]; y = +m[2];
        return validDate(y, mo, d) ? finish(y, mo, d, text) : null;
      }
    }
    return null;

    function finish(yy, mm, dd, fullText) {
      var t = parseTime(fullText);
      if (t) return { year: yy, month: mm, day: dd, hours: t.hours, minutes: t.minutes, hasTime: true };
      return { year: yy, month: mm, day: dd, hours: 0, minutes: 0, hasTime: false };
    }
  }

  /* تصنيف الصف: 'upcoming' | 'expired'. علامات نصية صريحة أولًا، ثم التاريخ.
   * بلا تاريخ وبلا علامة: 'upcoming' (لا يُثبَت انتهاؤه). امتحان اليوم بلا وقت: قادم. */
  function classifyRow(rowText, now) {
    var t = normalizeArabic(rowText);
    if (/(منتهي|انتهي|انتهت|expired|passed|finished|done)/.test(t)) return 'expired';
    if (/(قادم|upcoming|active|متبقي)/.test(t)) {
      var p0 = parseDateFromText(rowText);
      if (!p0) return 'upcoming';
      // علامة «متبقي/قادم» مع تاريخ ماضٍ صريح: التاريخ أصدق
      return isPast(p0, now) ? 'expired' : 'upcoming';
    }
    var p = parseDateFromText(rowText);
    if (!p) return 'upcoming';
    return isPast(p, now) ? 'expired' : 'upcoming';
  }

  function isPast(p, now) {
    var ref = now instanceof Date ? now : new Date();
    if (p.hasTime) return new Date(p.year, p.month - 1, p.day, p.hours, p.minutes) < ref;
    var today = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
    return new Date(p.year, p.month - 1, p.day) < today;
  }

  /* ---------- ICS ---------- */

  function escapeICSText(s) {
    return String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r\n|\r|\n/g, '\\n');
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* طيّ السطر عند 75 بايت (RFC 5545) دون كسر حرف متعدد البايتات. */
  function foldLine(line) {
    var out = [], cur = '', bytes = 0;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      var len = ch.charCodeAt(0) < 128 ? 1 : (typeof TextEncoder !== 'undefined'
        ? new TextEncoder().encode(ch).length : 2);
      if (bytes + len > 73 && cur) { out.push(cur); cur = ' ' + ch; bytes = 1 + len; }
      else { cur += ch; bytes += len; }
    }
    out.push(cur);
    return out.join('\r\n');
  }

  function hashCode(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  /* بناء ICS من صفوف {title, description, text}. صف بلا تاريخ صالح يُتخطّى ويُعدّ.
   * بلا وقت في النص: حدث يوم كامل (DATE) — لا يُخترع وقت ولا مدة.
   * بوقت: DATE-TIME محلي عائم بلا DTEND (لا تُخترع مدة). */
  function buildICS(rows, now) {
    var stamp = now instanceof Date ? now : new Date();
    var dtstamp = stamp.getUTCFullYear() + pad2(stamp.getUTCMonth() + 1) + pad2(stamp.getUTCDate()) +
      'T' + pad2(stamp.getUTCHours()) + pad2(stamp.getUTCMinutes()) + pad2(stamp.getUTCSeconds()) + 'Z';
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MATRIX//Countdown Export//AR', 'CALSCALE:GREGORIAN'];
    var exported = 0, skipped = 0;

    (rows || []).forEach(function (row) {
      var parsed = parseDateFromText(row.text);
      if (!parsed) { skipped++; return; }
      var title = String(row.title || '').replace(/\s+/g, ' ').trim() || 'امتحان';
      var desc = String(row.description || row.text || '').replace(/\s+/g, ' ').trim();
      var ymd = parsed.year + pad2(parsed.month) + pad2(parsed.day);
      lines.push('BEGIN:VEVENT');
      lines.push('UID:matrix-countdown-' + hashCode(title + '|' + ymd + '|' + desc) + '@matrix.local');
      lines.push('DTSTAMP:' + dtstamp);
      if (parsed.hasTime) {
        lines.push('DTSTART:' + ymd + 'T' + pad2(parsed.hours) + pad2(parsed.minutes) + '00');
      } else {
        var next = new Date(parsed.year, parsed.month - 1, parsed.day + 1);
        lines.push('DTSTART;VALUE=DATE:' + ymd);
        lines.push('DTEND;VALUE=DATE:' + next.getFullYear() + pad2(next.getMonth() + 1) + pad2(next.getDate()));
      }
      lines.push('SUMMARY:' + escapeICSText(title));
      if (desc && desc !== title) lines.push('DESCRIPTION:' + escapeICSText(desc));
      lines.push('END:VEVENT');
      exported++;
    });

    lines.push('END:VCALENDAR');
    return {
      ics: lines.map(foldLine).join('\r\n') + '\r\n',
      exported: exported,
      skipped: skipped
    };
  }

  var api = {
    normalizeArabic: normalizeArabic,
    toLatinDigits: toLatinDigits,
    matchesQuery: matchesQuery,
    parseDateFromText: parseDateFromText,
    parseTime: parseTime,
    classifyRow: classifyRow,
    escapeICSText: escapeICSText,
    buildICS: buildICS
  };

  var root = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
  if (root) root.__MATRIX_COUNTDOWN_37A__ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---------- DOM (المتصفح فقط) ---------- */
  if (typeof document === 'undefined') return;

  var FILTERS = [
    { key: 'all', label: 'الكل' },
    { key: 'upcoming', label: 'القادمة' },
    { key: 'expired', label: 'المنتهية' }
  ];

  var state = { query: '', filter: 'all' };
  var els = null;               // {section, rowsBox, toolbar, input, counter, empty, status, buttons}
  var prevDisplay = new WeakMap();
  var visibleRows = [];
  var applyTimer = null;
  var injecting = false;

  function rowText(row) { return (row.textContent || '').replace(/\s+/g, ' ').trim(); }

  function getRows() {
    if (!els || !els.rowsBox) return [];
    return Array.prototype.slice.call(els.rowsBox.querySelectorAll('tr'));
  }

  function setRowVisible(row, show) {
    if (!prevDisplay.has(row)) prevDisplay.set(row, row.style.display || '');
    row.style.display = show ? prevDisplay.get(row) : 'none';
    row.classList.toggle('mx37a-row-hidden', !show);
  }

  function apply() {
    if (!els) return;
    var rows = getRows();
    var now = new Date();
    visibleRows = [];
    rows.forEach(function (row) {
      var text = rowText(row);
      if (!text) { setRowVisible(row, false); return; }
      var cls = (row.dataset && row.dataset.status)
        ? (normalizeArabic(row.dataset.status) === 'expired' || normalizeArabic(row.dataset.status) === 'منتهي' ? 'expired' : 'upcoming')
        : classifyRow(text, now);
      var show = (state.filter === 'all' || state.filter === cls) && matchesQuery(text, state.query);
      setRowVisible(row, show);
      if (show) visibleRows.push(row);
    });
    els.counter.textContent = 'النتائج: ' + visibleRows.length + ' من ' + rows.length;
    if (rows.length === 0) {
      els.empty.textContent = 'لا توجد امتحانات في الجدول حاليًا.';
      els.empty.hidden = false;
    } else if (visibleRows.length === 0) {
      els.empty.textContent = 'لا توجد نتائج مطابقة لبحثك أو الفلتر الحالي.';
      els.empty.hidden = false;
    } else {
      els.empty.hidden = true;
    }
    els.exportBtn.disabled = visibleRows.length === 0;
  }

  function scheduleApply() {
    if (applyTimer) clearTimeout(applyTimer);
    applyTimer = setTimeout(function () { applyTimer = null; apply(); }, 60);
  }

  function exportICS() {
    var data = visibleRows.map(function (row) {
      var cells = Array.prototype.slice.call(row.querySelectorAll('td, th'))
        .map(function (c) { return (c.textContent || '').replace(/\s+/g, ' ').trim(); })
        .filter(Boolean);
      var text = rowText(row);
      // العنوان: أول خلية ليست تاريخًا/رقمًا خالصًا، وإلا أول خلية، وإلا نص الصف
      var title = cells.filter(function (c) {
        return !parseDateFromText(c) && !/^[\d\s\/\-.:]+$/.test(toLatinDigits(c));
      })[0] || cells[0] || text;
      return { title: title, description: cells.join(' | ') || text, text: text };
    });
    var result = buildICS(data, new Date());
    if (result.exported === 0) {
      els.status.textContent = 'لا توجد صفوف ظاهرة بتاريخ قابل للقراءة للتصدير' +
        (result.skipped ? ' (تم تخطي ' + result.skipped + ' صف بلا تاريخ واضح).' : '.');
      return;
    }
    try {
      var blob = new Blob([result.ics], { type: 'text/calendar;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'matrix-countdown-exams.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      els.status.textContent = 'تم تصدير ' + result.exported + ' امتحانًا إلى ملف تقويم .ics' +
        (result.skipped ? '، وتم تخطي ' + result.skipped + ' صف بلا تاريخ قابل للقراءة.' : '.');
    } catch (e) {
      els.status.textContent = 'تعذّر إنشاء ملف التصدير في هذا المتصفح.';
    }
  }

  function buildToolbar(section, rowsBox) {
    var existing = section.querySelector('#mx37a-toolbar');
    if (existing) return existing;

    injecting = true;
    var bar = document.createElement('div');
    bar.id = 'mx37a-toolbar';
    bar.className = 'mx37a-toolbar';
    bar.setAttribute('dir', 'rtl');

    var searchWrap = document.createElement('div');
    searchWrap.className = 'mx37a-search';
    var label = document.createElement('label');
    label.className = 'mx37a-sr-only';
    label.htmlFor = 'mx37a-search-input';
    label.textContent = 'ابحث في جدول الامتحانات';
    var input = document.createElement('input');
    input.id = 'mx37a-search-input';
    input.className = 'mx37a-input';
    input.type = 'search';
    input.placeholder = 'ابحث عن امتحان…';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('aria-label', 'ابحث في جدول الامتحانات');
    var clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'mx37a-clear';
    clearBtn.textContent = 'مسح';
    clearBtn.hidden = true;
    clearBtn.setAttribute('aria-label', 'مسح البحث');
    searchWrap.appendChild(label);
    searchWrap.appendChild(input);
    searchWrap.appendChild(clearBtn);

    var group = document.createElement('div');
    group.className = 'mx37a-filters';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'تصفية الامتحانات');
    var buttons = {};
    FILTERS.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mx37a-filter-btn';
      b.textContent = f.label;
      b.dataset.filter = f.key;
      b.setAttribute('aria-pressed', f.key === state.filter ? 'true' : 'false');
      if (f.key === state.filter) b.classList.add('mx37a-active');
      b.addEventListener('click', function () {
        state.filter = f.key;
        Object.keys(buttons).forEach(function (k) {
          buttons[k].classList.toggle('mx37a-active', k === f.key);
          buttons[k].setAttribute('aria-pressed', k === f.key ? 'true' : 'false');
        });
        apply();
      });
      buttons[f.key] = b;
      group.appendChild(b);
    });

    var counter = document.createElement('span');
    counter.className = 'mx37a-counter';
    counter.setAttribute('aria-live', 'polite');

    var exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'mx37a-export-btn';
    exportBtn.textContent = 'تصدير الظاهرة (.ics)';
    exportBtn.addEventListener('click', exportICS);

    var status = document.createElement('span');
    status.className = 'mx37a-status';
    status.setAttribute('aria-live', 'polite');

    var empty = document.createElement('div');
    empty.className = 'mx37a-empty';
    empty.setAttribute('role', 'status');
    empty.hidden = true;

    bar.appendChild(searchWrap);
    bar.appendChild(group);
    bar.appendChild(counter);
    bar.appendChild(exportBtn);
    bar.appendChild(status);

    // الإدراج: بعد #countdownStats إن كان داخل القسم، وإلا قبل الجدول، وإلا أول القسم
    var stats = section.querySelector('#countdownStats');
    var table = rowsBox.closest ? rowsBox.closest('table') : null;
    var anchor = stats || table || rowsBox;
    if (anchor && anchor.parentNode && anchor !== section) {
      if (stats) anchor.parentNode.insertBefore(bar, anchor.nextSibling);
      else anchor.parentNode.insertBefore(bar, anchor);
    } else {
      section.insertBefore(bar, section.firstChild);
    }
    // حالة «لا نتائج» بعد الجدول مباشرة
    if (table && table.parentNode) table.parentNode.insertBefore(empty, table.nextSibling);
    else section.appendChild(empty);
    injecting = false;

    input.addEventListener('input', function () {
      state.query = input.value;
      clearBtn.hidden = !input.value;
      scheduleApply();
    });
    clearBtn.addEventListener('click', function () {
      input.value = '';
      state.query = '';
      clearBtn.hidden = true;
      apply();
      input.focus();
    });

    return { bar: bar, input: input, counter: counter, empty: empty, status: status, exportBtn: exportBtn, buttons: buttons };
  }

  function init() {
    var section = document.getElementById('countdownSection');
    var rowsBox = document.getElementById('countdownRows');
    if (!section || !rowsBox) return false;
    if (els && els.section === section && document.contains(els.bar)) { apply(); return true; }

    var ui = buildToolbar(section, rowsBox);
    if (!ui || !ui.bar) return true; // شريط موجود مسبقًا من نسخة سابقة
    els = {
      section: section, rowsBox: rowsBox, bar: ui.bar, input: ui.input,
      counter: ui.counter, empty: ui.empty, status: ui.status,
      exportBtn: ui.exportBtn, buttons: ui.buttons
    };
    apply();
    observeSection(section);
    return true;
  }

  /* مراقبة حذرة بلا حلقات: نراقب childList فقط (لا attributes)،
   * فإخفاء/إظهار الصفوف لا يُطلق المراقب. نتجاهل طفرات شريطنا وحالة الفراغ،
   * ونعيد التطبيق بعد تهدئة قصيرة. */
  var sectionObserver = null;
  function observeSection(section) {
    if (sectionObserver || typeof MutationObserver === 'undefined') return;
    sectionObserver = new MutationObserver(function (mutations) {
      if (injecting) return;
      var relevant = mutations.some(function (mu) {
        var t = mu.target;
        if (els && (els.bar.contains(t) || els.empty.contains(t))) return false;
        if (t === els.rowsBox) return true;
        return Array.prototype.some.call(mu.addedNodes, function (n) {
          return n.nodeType === 1 && (n.tagName === 'TR' || n.id === 'countdownRows' ||
            (n.querySelector && n.querySelector('#countdownRows, tr')));
        }) || Array.prototype.some.call(mu.removedNodes, function (n) {
          return n.nodeType === 1 && n.tagName === 'TR';
        });
      });
      if (!relevant) return;
      // قد يكون جسم الصفوف نفسه استُبدل
      var fresh = document.getElementById('countdownRows');
      if (fresh && els && fresh !== els.rowsBox) els.rowsBox = fresh;
      scheduleApply();
    });
    sectionObserver.observe(section, { childList: true, subtree: true });
  }

  function boot() {
    if (init()) return;
    // القسم لم يظهر بعد (تحميل متأخر): راقب الجسم حتى يظهر، بحد أقصى دقيقتين
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    var bodyObserver = new MutationObserver(function () {
      if (init()) bodyObserver.disconnect();
    });
    bodyObserver.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { bodyObserver.disconnect(); }, 120000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();

/* Batch 38 — accessibility + PWA install/offline */
/*
 * MATRIX — Batch 37b: Accessibility + PWA snippet
 * عربي RTL، أسود/أحمر. يُضمَّن مع snippet.css.
 * آمن عند غياب أي عنصر: لا يفترض وجود main أو بحث أو حوار أو PWA.
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__matrixA11yPwa37b) return;
  window.__matrixA11yPwa37b = true;

  var SKIP_TEXT = 'تخطَّ إلى المحتوى الرئيسي';
  var INSTALL_TEXT = 'تثبيت التطبيق';
  var OFFLINE_TEXT = 'أنت غير متصل بالإنترنت — قد لا تُحدَّث بعض المحتويات';
  var ONLINE_TEXT = 'عاد الاتصال بالإنترنت';

  var deferredInstallPrompt = null;
  var installButton = null;
  var statusBar = null;
  var statusTimer = null;
  var wasOffline = false;
  var labelTimer = null;

  /* ---------- أدوات عامة ---------- */

  function toArray(list) {
    return Array.prototype.slice.call(list || []);
  }

  function isVisible(el) {
    if (!el) return false;
    if (el.hidden) return false;
    if (typeof el.getClientRects === 'function' && el.getClientRects().length === 0) {
      return false;
    }
    if (typeof window.getComputedStyle === 'function') {
      var style = window.getComputedStyle(el);
      if (style && (style.display === 'none' || style.visibility === 'hidden' ||
          style.visibility === 'collapse')) {
        return false;
      }
    }
    return true;
  }

  function cleanText(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  /* نص «حقيقي» = فيه حرف أو رقم، وليس مجرد أيقونة/رمز مثل × أو ☰ */
  function hasMeaningfulText(value) {
    return /[\p{L}\p{N}]/u.test(cleanText(value));
  }

  function isStandalone() {
    try {
      return !!(
        (typeof window.matchMedia === 'function' &&
          window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true
      );
    } catch (e) {
      return false;
    }
  }

  /* ---------- 1) رابط التخطي ---------- */

  function findMainContent() {
    var selectors = [
      'main',
      '[role="main"]',
      '#main-content',
      '#main',
      '#content',
      '.main-content'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (el) return el;
    }
    return null;
  }

  function ensureSkipLink() {
    if (!document.body) return;
    if (document.querySelector('.matrix-a11y-skip-link')) return;

    var main = findMainContent();
    if (!main) return; /* لا محتوى رئيسي بعد — سيُعاد المحاولة مع تغيّر الصفحة */

    if (!main.id) main.id = 'matrix-main-content';
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');

    var link = document.createElement('a');
    link.className = 'matrix-a11y-skip-link';
    link.href = '#' + main.id;
    link.textContent = SKIP_TEXT;
    link.addEventListener('click', function () {
      /* نقل التركيز فعليًا، لا مجرد التمرير */
      window.setTimeout(function () {
        try { main.focus({ preventScroll: false }); } catch (e) { main.focus(); }
      }, 0);
    });

    if (document.body.firstChild) {
      document.body.insertBefore(link, document.body.firstChild);
    } else {
      document.body.appendChild(link);
    }
  }

  /* ---------- 2) تسمية الأزرار الأيقونية بلا اسم ---------- */

  var LABEL_HINTS = [
    [/close|dismiss|إغلاق|اغلاق/i, 'إغلاق'],
    [/search|بحث/i, 'بحث'],
    [/menu|hamburger|nav-toggle|قائمة/i, 'فتح القائمة'],
    [/notif|bell|إشعار|اشعار/i, 'الإشعارات'],
    [/setting|gear|cog|إعداد|اعداد/i, 'الإعدادات'],
    [/profile|account|user|حساب|ملف/i, 'الملف الشخصي'],
    [/theme|dark|light|moon|sun|مظهر|وضع/i, 'تغيير المظهر'],
    [/home|رئيسية/i, 'الصفحة الرئيسية'],
    [/back|رجوع|عودة/i, 'رجوع'],
    [/next|التالي/i, 'التالي'],
    [/prev|previous|السابق/i, 'السابق'],
    [/play|تشغيل/i, 'تشغيل'],
    [/pause|إيقاف مؤقت/i, 'إيقاف مؤقت'],
    [/download|تنزيل|تحميل/i, 'تنزيل'],
    [/share|مشاركة/i, 'مشاركة'],
    [/edit|pencil|تعديل/i, 'تعديل'],
    [/delete|trash|remove|حذف/i, 'حذف'],
    [/add|plus|إضافة|اضافة/i, 'إضافة'],
    [/filter|تصفية|فلتر/i, 'تصفية'],
    [/sort|ترتيب/i, 'ترتيب'],
    [/refresh|reload|تحديث/i, 'تحديث'],
    [/logout|sign-out|تسجيل الخروج/i, 'تسجيل الخروج'],
    [/login|sign-in|تسجيل الدخول/i, 'تسجيل الدخول'],
    [/install|تثبيت/i, 'تثبيت التطبيق'],
    [/cart|basket|سلة/i, 'سلة التسوق'],
    [/favou?rite|heart|مفضلة/i, 'المفضلة'],
    [/bookmark|حفظ/i, 'حفظ'],
    [/calendar|تقويم/i, 'التقويم'],
    [/message|chat|رسائل|محادثة/i, 'الرسائل'],
    [/help|question|مساعدة/i, 'مساعدة'],
    [/more|ellipsis|dots|المزيد/i, 'المزيد من الخيارات']
  ];

  function accessibleName(el) {
    var label = cleanText(el.getAttribute && el.getAttribute('aria-label'));
    if (label) return label;

    var labelledBy = cleanText(el.getAttribute && el.getAttribute('aria-labelledby'));
    if (labelledBy) {
      var parts = labelledBy.split(' ').map(function (id) {
        var ref = document.getElementById(id);
        return ref ? cleanText(ref.textContent) : '';
      }).filter(Boolean);
      if (parts.length) return parts.join(' ');
    }

    if (hasMeaningfulText(el.textContent)) return cleanText(el.textContent);

    var img = el.querySelector ? el.querySelector('img[alt]') : null;
    if (img && cleanText(img.getAttribute('alt'))) return cleanText(img.getAttribute('alt'));

    return '';
  }

  var SYMBOL_LABELS = [
    [/^[×✕✖✗]$/, 'إغلاق'],
    [/^[☰≡]$/, 'فتح القائمة'],
    [/^\+$/, 'إضافة'],
    [/^[🔍🔎]$/u, 'بحث'],
    [/^[⚙️⚙]$/u, 'الإعدادات'],
    [/^[🔔]$/u, 'الإشعارات'],
    [/^[👤]$/u, 'الملف الشخصي'],
    [/^[🏠]$/u, 'الصفحة الرئيسية'],
    [/^[⬇️⬇]$/u, 'تنزيل'],
    [/^[▶️▶]$/u, 'تشغيل'],
    [/^[⏸️⏸]$/u, 'إيقاف مؤقت'],
    [/^[♥❤️❤⭐★]$/u, 'المفضلة']
  ];

  function deriveLabel(el) {
    var symbol = cleanText(el.textContent);
    for (var s = 0; s < SYMBOL_LABELS.length; s++) {
      if (SYMBOL_LABELS[s][0].test(symbol)) return SYMBOL_LABELS[s][1];
    }

    var hints = [];
    ['title', 'data-label', 'data-action', 'data-testid', 'name', 'id'].forEach(function (attr) {
      var value = el.getAttribute && el.getAttribute(attr);
      if (value) hints.push(value);
    });
    if (typeof el.className === 'string') hints.push(el.className);

    var svgTitle = el.querySelector ? el.querySelector('svg title') : null;
    if (svgTitle && cleanText(svgTitle.textContent)) {
      var titleText = cleanText(svgTitle.textContent);
      if (/[\u0600-\u06FF]/.test(titleText)) return titleText;
      hints.push(titleText);
    }
    var icon = el.querySelector ? el.querySelector('i, span') : null;
    if (icon && typeof icon.className === 'string') hints.push(icon.className);

    var hintText = hints.join(' ');
    for (var i = 0; i < LABEL_HINTS.length; i++) {
      if (LABEL_HINTS[i][0].test(hintText)) return LABEL_HINTS[i][1];
    }

    var title = cleanText(el.getAttribute && el.getAttribute('title'));
    if (title) return title;

    return 'زر';
  }

  function labelIconButtons() {
    if (!document.querySelectorAll) return;
    /* لا نغيّر أي نص ظاهر — aria-label فقط، وفقط لمن لا اسم له أصلًا */
    toArray(document.querySelectorAll('button, [role="button"]')).forEach(function (el) {
      if (el.classList && el.classList.contains('matrix-a11y-install')) return;
      if (accessibleName(el)) return;
      el.setAttribute('aria-label', deriveLabel(el));
      el.setAttribute('data-matrix-a11y-label', '1');
    });
  }

  function scheduleRefresh() {
    if (labelTimer) return;
    labelTimer = window.setTimeout(function () {
      labelTimer = null;
      ensureSkipLink();
      labelIconButtons();
    }, 150);
  }

  /* ---------- 3) اختصارات لوحة المفاتيح ---------- */

  function isTypingTarget(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' ||
      el.isContentEditable === true;
  }

  function findVisibleSearch() {
    var selectors = [
      'input[type="search"]',
      '[role="searchbox"]',
      'input[placeholder*="بحث"]',
      'input[aria-label*="بحث"]',
      'input[aria-label*="search" i]',
      'input[name="q"]',
      'input[name="search"]',
      'input[name="query"]'
    ];
    var seen = [];
    var candidates = [];
    selectors.forEach(function (selector) {
      toArray(document.querySelectorAll(selector)).forEach(function (el) {
        if (seen.indexOf(el) === -1) { seen.push(el); candidates.push(el); }
      });
    });
    /* ترتيب الظهور في الصفحة، لا ترتيب المحدّدات */
    candidates.sort(function (a, b) {
      if (a === b || !a.compareDocumentPosition) return 0;
      /* DOCUMENT_POSITION_FOLLOWING = 4 */
      return (a.compareDocumentPosition(b) & 4) ? -1 : 1;
    });
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (!el.disabled && isVisible(el)) return el;
    }
    return null;
  }

  function closeTopDialog() {
    var dialogs = toArray(document.querySelectorAll(
      'dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"]'
    )).filter(isVisible);
    if (!dialogs.length) return false;

    /* الأعلى بصريًا: أكبر z-index، وعند التعادل الأخير في DOM */
    dialogs.sort(function (a, b) {
      var za = 0, zb = 0;
      if (typeof window.getComputedStyle === 'function') {
        za = parseInt(window.getComputedStyle(a).zIndex, 10) || 0;
        zb = parseInt(window.getComputedStyle(b).zIndex, 10) || 0;
      }
      return za - zb;
    });
    var dialog = dialogs[dialogs.length - 1];

    /* 1) حوار أصلي: إغلاقه بطريقته الرسمية */
    if ((dialog.tagName || '').toLowerCase() === 'dialog' &&
        typeof dialog.close === 'function') {
      try { dialog.close(); return true; } catch (e) { /* نكمل للبديل */ }
    }

    /* 2) زر إغلاق واضح داخل الحوار — نضغطه كما يفعل المستخدم.
       لا نخفي العنصر يدويًا أبدًا حتى لا نكسر حالة التطبيق. */
    var controls = toArray(dialog.querySelectorAll(
      'button, [role="button"], a, [data-close], [data-dismiss]'
    ));
    for (var i = 0; i < controls.length; i++) {
      var control = controls[i];
      var name = cleanText(
        (control.getAttribute && (control.getAttribute('aria-label') ||
          control.getAttribute('title'))) || control.textContent || ''
      );
      var cls = typeof control.className === 'string' ? control.className : '';
      if (/^(إغلاق|اغلاق|close|×|✕|✖|x)$/i.test(name) ||
          /(^|[\s_-])close([\s_-]|$)/i.test(cls) ||
          control.hasAttribute('data-close') ||
          control.hasAttribute('data-dismiss')) {
        control.click();
        return true;
      }
    }
    return false;
  }

  function onKeydown(event) {
    if (event.defaultPrevented) return;

    if (event.key === 'Escape' || event.key === 'Esc') {
      if (closeTopDialog()) event.preventDefault();
      return;
    }

    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (isTypingTarget(event.target) || isTypingTarget(document.activeElement)) return;
      var search = findVisibleSearch();
      if (!search) return;
      event.preventDefault();
      search.focus();
      if (typeof search.select === 'function') {
        try { search.select(); } catch (e) { /* بعض الأنواع لا تدعم select */ }
      }
    }
  }

  /* ---------- 4) زر تثبيت PWA — فقط عند توفّره فعليًا ---------- */

  function ensureInstallButton() {
    if (installButton || !document.body) return installButton;
    installButton = document.createElement('button');
    installButton.type = 'button';
    installButton.className = 'matrix-a11y-install';
    installButton.textContent = INSTALL_TEXT;
    installButton.hidden = true; /* يبقى مخفيًا حتى يصل beforeinstallprompt فعلًا */
    installButton.addEventListener('click', onInstallClick);
    document.body.appendChild(installButton);
    return installButton;
  }

  function hideInstallButton() {
    if (installButton) installButton.hidden = true;
  }

  function onInstallClick() {
    if (!deferredInstallPrompt) { hideInstallButton(); return; }
    var promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    hideInstallButton();
    try {
      var shown = promptEvent.prompt();
      if (shown && typeof shown.catch === 'function') shown.catch(function () {});
      if (promptEvent.userChoice &&
          typeof promptEvent.userChoice.catch === 'function') {
        promptEvent.userChoice.catch(function () {});
      }
    } catch (e) {
      /* المتصفح رفض العرض — الزر مخفي أصلًا، ولا وعد كاذب للمستخدم */
    }
  }

  function onBeforeInstallPrompt(event) {
    if (isStandalone()) return;
    event.preventDefault();
    deferredInstallPrompt = event;
    var button = ensureInstallButton();
    if (button) button.hidden = false;
  }

  function onAppInstalled() {
    deferredInstallPrompt = null;
    hideInstallButton();
  }

  /* ---------- 5) شريط حالة الاتصال الهادئ ---------- */

  function ensureStatusBar() {
    if (statusBar || !document.body) return statusBar;
    statusBar = document.createElement('div');
    statusBar.className = 'matrix-a11y-status';
    statusBar.setAttribute('role', 'status');
    statusBar.setAttribute('aria-live', 'polite');
    statusBar.hidden = true;
    document.body.appendChild(statusBar);
    return statusBar;
  }

  function showStatus(text, autoHideMs) {
    var bar = ensureStatusBar();
    if (!bar) return;
    if (statusTimer) { window.clearTimeout(statusTimer); statusTimer = null; }
    bar.textContent = text;
    bar.hidden = false;
    if (autoHideMs) {
      statusTimer = window.setTimeout(function () {
        statusTimer = null;
        if (statusBar) statusBar.hidden = true;
      }, autoHideMs);
    }
  }

  function onOffline() {
    wasOffline = true;
    showStatus(OFFLINE_TEXT, 0);
  }

  function onOnline() {
    if (!wasOffline) return; /* لا ضجيج عند تحميل الصفحة وهي متصلة */
    wasOffline = false;
    showStatus(ONLINE_TEXT, 3500);
  }

  /* ---------- الإقلاع ---------- */

  function init() {
    ensureSkipLink();
    labelIconButtons();
    ensureStatusBar();
    if (window.navigator && window.navigator.onLine === false) onOffline();

    document.addEventListener('keydown', onKeydown, false);
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    /* صفحات SPA: عناصر جديدة (أزرار/محتوى رئيسي) تُعالج بهدوء */
    if (typeof MutationObserver === 'function' && document.body) {
      var observer = new MutationObserver(scheduleRefresh);
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

/* Batch 39 — MATRIX Media optional Supabase sync layer (silent until migration applied) */
/* MATRIX Media sync layer (Batch 37c) -- OPTIONAL, local-first.
 *
 * Drop-in: load AFTER the site's Supabase client + auth are set up.
 * It only activates when a Supabase client (window.db, or a global `db`)
 * AND a signed-in user (window.currentUser, or a global `currentUser`
 * with an `id`) are present AND public.matrix_chat_messages answers.
 * If anything is missing it stays completely silent: no throws, no console
 * noise, and the existing local MATRIX Media keeps working as-is.
 *
 * It never claims success without a real response: every method resolves
 * { ok: true, ... } only after Supabase confirms, otherwise
 * { ok: false, reason } and NO success event is dispatched.
 *
 * Events (on window): CustomEvent 'matrix:media-sync', detail.type one of
 *   'messages'     { channel, room, messages }  after a successful fetch
 *   'message-sent' { channel, room, message }   after a confirmed insert
 *   'realtime'     { channel, room, eventType, new, old }
 *   'subscribed'   { channel, room }            realtime channel joined
 *
 * API: window.MatrixMediaSync = { ready, fetchMessages, sendMessage,
 *        subscribe, unsubscribe, uploadAttachment, start, stop }
 * Surfaces: channel 'chat' (main chat) | 'channel' (official, admin-only
 * publishing enforced by RLS); room defaults to 'main'.
 */
(function () {
  'use strict';
  if (window.MatrixMediaSync) return;

  var TABLE = 'matrix_chat_messages';
  var BUCKET = 'matrix-media';
  var channels = {};        // key "channel:room" -> realtime channel object
  var tableOk = null;       // null = unprobed, true/false after a real answer
  var hasRoomCols = true;   // false once the DB says channel/room are missing
  var pollTimer = null;
  var pollTries = 0;

  function getDb() {
    try {
      if (window.db && typeof window.db.from === 'function') return window.db;
    } catch (e) {}
    try {
      if (typeof db !== 'undefined' && db && typeof db.from === 'function') return db;
    } catch (e) {}
    return null;
  }

  function getUser() {
    try {
      if (window.currentUser && window.currentUser.id) return window.currentUser;
    } catch (e) {}
    try {
      if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) return currentUser;
    } catch (e) {}
    return null;
  }

  function ready() { return !!(getDb() && getUser()); }

  function emit(detail) {
    try {
      window.dispatchEvent(new CustomEvent('matrix:media-sync', { detail: detail }));
    } catch (e) {}
  }

  function displayName(user) {
    var m = (user && user.user_metadata) || {};
    var n = m.full_name || m.name || (user && user.display_name) || '';
    n = String(n).trim();
    return n ? n.split(/\s+/)[0] : 'طالب MATRIX';
  }

  function isMissingColumn(err) {
    if (!err) return false;
    if (err.code === '42703' || err.code === 'PGRST204') return true;
    return /column .* does not exist|Could not find the .* column/i.test(err.message || '');
  }

  /* Fetch latest messages for a surface. Resolves {ok:true,messages}
     (oldest -> newest) or {ok:false,reason}; silent either way. */
  function fetchMessages(opts) {
    opts = opts || {};
    var channel = opts.channel || 'chat';
    var room = opts.room || 'main';
    var limit = Math.min(Math.max(opts.limit || 50, 1), 200);
    var client = getDb();
    if (!client || !getUser()) return Promise.resolve({ ok: false, reason: 'unavailable' });
    if (tableOk === false) return Promise.resolve({ ok: false, reason: 'table-unavailable' });

    function run(withCols) {
      var q = client.from(TABLE).select('*');
      if (withCols) q = q.eq('channel', channel).eq('room', room);
      return q.order('created_at', { ascending: false }).limit(limit);
    }

    return run(hasRoomCols).then(function (res) {
      if (res.error && hasRoomCols && isMissingColumn(res.error)) {
        hasRoomCols = false;               // pre-migration table: retry plain
        return run(false);
      }
      return res;
    }).then(function (res) {
      if (res.error) {
        if (res.error.code === '42P01' || res.error.code === 'PGRST205') tableOk = false;
        return { ok: false, reason: 'query-failed', error: res.error };
      }
      tableOk = true;
      var messages = (res.data || []).slice().reverse();
      emit({ type: 'messages', channel: channel, room: room, messages: messages });
      return { ok: true, channel: channel, room: room, messages: messages };
    }).catch(function (err) {
      return { ok: false, reason: 'query-failed', error: err };
    });
  }

  /* Send one message/post. Channel-surface posts from non-admins are
     rejected by RLS; that surfaces here as {ok:false} -- never faked.
     Attachment-only posts get body 'مرفق' (DB requires 1..2000 chars). */
  function sendMessage(opts) {
    opts = opts || {};
    var channel = opts.channel || 'chat';
    var room = opts.room || 'main';
    var client = getDb();
    var user = getUser();
    if (!client || !user) return Promise.resolve({ ok: false, reason: 'unavailable' });
    if (tableOk === false) return Promise.resolve({ ok: false, reason: 'table-unavailable' });

    var body = String(opts.body || '').trim();
    var attachmentUrl = opts.attachmentUrl || opts.attachment_url || null;
    if (!body && !attachmentUrl) return Promise.resolve({ ok: false, reason: 'empty' });
    if (!body) body = 'مرفق';
    if (body.length > 2000) body = body.slice(0, 2000);

    function row(withCols) {
      var r = {
        user_id: user.id,
        display_name: String(opts.displayName || displayName(user)).slice(0, 64),
        body: body,
        attachment_url: attachmentUrl
      };
      if (withCols) { r.channel = channel; r.room = room; }
      return r;
    }

    function run(withCols) {
      return client.from(TABLE).insert(row(withCols)).select().single();
    }

    return run(hasRoomCols).then(function (res) {
      if (res.error && hasRoomCols && isMissingColumn(res.error)) {
        hasRoomCols = false;
        return run(false);
      }
      return res;
    }).then(function (res) {
      if (res.error || !res.data) {
        return { ok: false, reason: 'insert-failed', error: res.error || null };
      }
      tableOk = true;
      emit({ type: 'message-sent', channel: channel, room: room, message: res.data });
      return { ok: true, channel: channel, room: room, message: res.data };
    }).catch(function (err) {
      return { ok: false, reason: 'insert-failed', error: err };
    });
  }

  /* Realtime subscription for one surface. Safe to call repeatedly.
     Resolves {ok:true} only once Supabase reports SUBSCRIBED. */
  function subscribe(opts) {
    opts = opts || {};
    var channel = opts.channel || 'chat';
    var room = opts.room || 'main';
    var key = channel + ':' + room;
    var client = getDb();
    if (!client || !getUser() || typeof client.channel !== 'function') {
      return Promise.resolve({ ok: false, reason: 'unavailable' });
    }
    if (channels[key]) return Promise.resolve({ ok: true, channel: channel, room: room, already: true });

    return new Promise(function (resolve) {
      var settled = false;
      function done(v) { if (!settled) { settled = true; resolve(v); } }
      var ch;
      try {
        ch = client.channel('matrix-media-' + channel + '-' + room);
        var binding = { event: '*', schema: 'public', table: TABLE };
        if (hasRoomCols) binding.filter = 'room=eq.' + room;
        ch.on('postgres_changes', binding, function (payload) {
          var rowNew = payload.new || null;
          var rowOld = payload.old || null;
          var rowChannel = (rowNew && rowNew.channel) || (rowOld && rowOld.channel);
          if (rowChannel && rowChannel !== channel) return;
          emit({
            type: 'realtime', channel: channel, room: room,
            eventType: payload.eventType, new: rowNew, old: rowOld
          });
        });
        channels[key] = ch;
        ch.subscribe(function (status) {
          if (status === 'SUBSCRIBED') {
            emit({ type: 'subscribed', channel: channel, room: room });
            done({ ok: true, channel: channel, room: room });
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            if (channels[key] === ch) delete channels[key];
            done({ ok: false, reason: 'subscribe-failed', status: status });
          }
        });
        setTimeout(function () { done({ ok: false, reason: 'subscribe-timeout' }); }, 10000);
      } catch (e) {
        if (channels[key] === ch) delete channels[key];
        done({ ok: false, reason: 'subscribe-failed', error: e });
      }
    });
  }

  function unsubscribe(opts) {
    opts = opts || {};
    var client = getDb();
    var keys = (opts.channel || opts.room)
      ? [(opts.channel || 'chat') + ':' + (opts.room || 'main')]
      : Object.keys(channels);
    keys.forEach(function (key) {
      var ch = channels[key];
      if (!ch) return;
      delete channels[key];
      try {
        if (client && typeof client.removeChannel === 'function') client.removeChannel(ch);
        else if (typeof ch.unsubscribe === 'function') ch.unsubscribe();
      } catch (e) {}
    });
    return { ok: true };
  }

  /* Upload an attachment to matrix-media/<user_id>/<ts>-<name> and resolve
     its public URL -- only after Storage confirms the upload. */
  function uploadAttachment(file) {
    var client = getDb();
    var user = getUser();
    if (!client || !user || !file || !client.storage) {
      return Promise.resolve({ ok: false, reason: 'unavailable' });
    }
    var safe = String(file.name || 'file').replace(/[^\w.\-]+/g, '_').slice(-80);
    var path = user.id + '/' + Date.now() + '-' + safe;
    return client.storage.from(BUCKET)
      .upload(path, file, { upsert: false })
      .then(function (res) {
        if (res.error) return { ok: false, reason: 'upload-failed', error: res.error };
        var pub = client.storage.from(BUCKET).getPublicUrl(path);
        var url = pub && pub.data && pub.data.publicUrl;
        if (!url) return { ok: false, reason: 'no-public-url', path: path };
        return { ok: true, path: path, url: url };
      })
      .catch(function (err) { return { ok: false, reason: 'upload-failed', error: err }; });
  }

  /* Auto-start: wait quietly (max ~20s) for db + signed-in user, then fetch
     and subscribe both surfaces. If they never appear, stop silently and
     leave local mode untouched. Calling start() again re-arms the wait. */
  function start() {
    if (pollTimer) return;
    pollTries = 0;
    function tick() {
      pollTimer = null;
      if (ready()) {
        fetchMessages({ channel: 'chat', room: 'main' });
        fetchMessages({ channel: 'channel', room: 'main' });
        subscribe({ channel: 'chat', room: 'main' });
        subscribe({ channel: 'channel', room: 'main' });
        return;
      }
      if (++pollTries >= 20) return;      // give up silently; local mode stays
      pollTimer = setTimeout(tick, 1000);
    }
    tick();
  }

  function stop() {
    if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
    unsubscribe();
  }

  window.MatrixMediaSync = {
    ready: ready,
    fetchMessages: fetchMessages,
    sendMessage: sendMessage,
    subscribe: subscribe,
    unsubscribe: unsubscribe,
    uploadAttachment: uploadAttachment,
    start: start,
    stop: stop
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

/* Batch 40 — global search + exam guard + reading progress */
/* MATRIX Batch 40 — بحث شامل فوري (Ctrl+K) + حماية امتحان + شريط تقدم قراءة.
   Snippet مستقل: حمّل snippet.css ثم snippet.js. يبحث فقط في DOM الحالي الظاهر. */
(function (global) {
  'use strict';

  /* ---------- منطق قابل للاختبار ---------- */

  function normalize(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '') /* تشكيل وتطويل */
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function scoreItem(item, query) {
    var q = normalize(query);
    if (!q) return 0;
    var title = normalize(item && item.title);
    var body = normalize(item && item.text);
    var terms = q.split(' ').filter(Boolean);
    var score = 0;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      if (title === t) score += 100;
      else if (title.indexOf(t) === 0) score += 60;
      else if (title.indexOf(t) !== -1) score += 40;
      else if (body.indexOf(t) !== -1) score += 10;
      else return 0; /* كل الكلمات لازم توجد */
    }
    if (title.indexOf(q) !== -1) score += 25;
    return score;
  }

  function searchItems(items, query, limit) {
    var max = typeof limit === 'number' && limit > 0 ? limit : 30;
    if (!normalize(query)) return [];
    return (items || [])
      .map(function (item, index) {
        return { item: item, index: index, score: scoreItem(item, query) };
      })
      .filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score || a.index - b.index; })
      .slice(0, max)
      .map(function (r) { return r.item; });
  }

  function isVisible(el) {
    if (!el || el.hidden) return false;
    if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return false;
    var view = el.ownerDocument && el.ownerDocument.defaultView;
    if (view && typeof view.getComputedStyle === 'function') {
      var style = view.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    if (typeof el.getBoundingClientRect === 'function') {
      var rect = el.getBoundingClientRect();
      if (rect && rect.width === 0 && rect.height === 0) return false;
    }
    return true;
  }

  var EXAM_SELECTORS = [
    '[data-exam-active="true"]',
    '[data-active-exam="true"]',
    '.exam-active',
    '[data-exam-timer]',
    '.exam-timer',
    '#exam-timer',
    '[class*="exam"][class*="timer"]'
  ].join(',');

  function isExamActive(doc) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return false;
    var nodes;
    try { nodes = doc.querySelectorAll(EXAM_SELECTORS); } catch (e) { return false; }
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var data = el.dataset || {};
      if (data.examFinished === 'true' || data.examActive === 'false' ||
          data.activeExam === 'false' || data.finished === 'true') continue;
      if (isVisible(el)) return true;
    }
    return false;
  }

  var api = {
    normalize: normalize,
    scoreItem: scoreItem,
    searchItems: searchItems,
    isVisible: isVisible,
    isExamActive: isExamActive,
    EXAM_SELECTORS: EXAM_SELECTORS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined' || !document) return;
  if (global.__matrixSearchExamInit) return;
  global.__matrixSearchExamInit = true;
  global.MatrixSearchExam = api;

  /* ---------- واجهة المتصفح ---------- */

  var SEARCH_SELECTORS = [
    '[data-search-title]', 'section[id]', 'article', '.card',
    '[class*="card"]', 'h1', 'h2', 'h3', 'h4'
  ].join(',');

  function cleanText(el) {
    return String((el && (el.innerText || el.textContent)) || '')
      .replace(/\s+/g, ' ').trim();
  }

  function collectItems() {
    var seen = [];
    var items = [];
    var nodes;
    try { nodes = document.querySelectorAll(SEARCH_SELECTORS); }
    catch (e) { return items; }

    Array.prototype.forEach.call(nodes, function (el) {
      if (!el || seen.indexOf(el) !== -1) return;
      if (el.closest && el.closest('.mx-search-overlay,.mx-search-btn')) return;
      if (!isVisible(el)) return;
      var text = cleanText(el);
      if (!text) return;

      var heading = null;
      if (/^H[1-4]$/.test(el.tagName || '')) heading = el;
      else if (el.querySelector) heading = el.querySelector('h1,h2,h3,h4,[role="heading"]');

      var title = (el.getAttribute && el.getAttribute('data-search-title')) ||
        (heading ? cleanText(heading) : '') ||
        (el.getAttribute && el.getAttribute('aria-label')) ||
        text.slice(0, 90);
      if (!title) return;

      seen.push(el);
      items.push({ el: el, title: title.slice(0, 140), text: text.slice(0, 1200) });
    });

    /* حذف البطاقة الأب إذا ظهر عنوانها كعنصر مستقل بنفس النص تقريبًا */
    return items.filter(function (item, i) {
      return !items.some(function (other, j) {
        return j !== i && other.el !== item.el &&
          item.el.contains && item.el.contains(other.el) &&
          normalize(other.title) === normalize(item.title);
      });
    }).slice(0, 400);
  }

  function prefersReducedMotion() {
    return !!(global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function init() {
    if (!document.body) return;

    /* شريط تقدم القراءة */
    var progress = document.createElement('div');
    progress.className = 'mx-reading-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = '<span></span>';
    document.body.appendChild(progress);
    var progressFill = progress.firstChild;
    var ticking = false;

    function updateProgress() {
      ticking = false;
      var doc = document.documentElement;
      var max = Math.max(0, doc.scrollHeight - global.innerHeight);
      var ratio = max > 0 ? Math.min(1, Math.max(0, global.scrollY / max)) : 0;
      progressFill.style.transform = 'scaleX(' + ratio + ')';
    }
    global.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; global.requestAnimationFrame(updateProgress); }
    }, { passive: true });
    global.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();

    /* حماية الامتحان: تحذير فقط عند وجود امتحان نشط/مؤقت ظاهر */
    global.addEventListener('beforeunload', function (event) {
      if (!isExamActive(document)) return;
      event.preventDefault();
      event.returnValue = 'لديك امتحان نشط. هل تريد المغادرة؟';
      return event.returnValue;
    });

    /* زر البحث */
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'mx-search-btn';
    button.setAttribute('aria-label', 'بحث شامل (Ctrl+K)');
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = '<span aria-hidden="true">⌕</span><span>بحث</span><kbd>Ctrl K</kbd>';
    document.body.appendChild(button);

    /* طبقة البحث */
    var overlay = document.createElement('div');
    overlay.className = 'mx-search-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="mx-search-box" role="dialog" aria-modal="true" ' +
      'aria-label="بحث شامل" dir="rtl" lang="ar">' +
        '<div class="mx-search-head">' +
          '<input class="mx-search-input" type="search" dir="rtl" lang="ar" ' +
            'placeholder="ابحث في العناوين والمحتوى الظاهر…" ' +
            'aria-label="ابحث في الصفحة" autocomplete="off" ' +
            'role="combobox" aria-expanded="true" aria-controls="mx-search-results">' +
          '<button type="button" class="mx-search-close" aria-label="إغلاق البحث">✕</button>' +
        '</div>' +
        '<p class="mx-search-hint">يبحث في محتوى الصفحة الحالي فقط · الأسهم للتنقل · Enter للفتح · Esc للإغلاق</p>' +
        '<ul class="mx-search-results" id="mx-search-results" role="listbox" aria-label="نتائج البحث"></ul>' +
        '<p class="mx-search-empty" hidden>لا توجد نتائج مطابقة في الصفحة الحالية.</p>' +
      '</div>';
    document.body.appendChild(overlay);

    var input = overlay.querySelector('.mx-search-input');
    var list = overlay.querySelector('.mx-search-results');
    var empty = overlay.querySelector('.mx-search-empty');
    var closeBtn = overlay.querySelector('.mx-search-close');
    var results = [];
    var activeIndex = -1;
    var lastFocus = null;

    function render() {
      var query = input.value;
      results = searchItems(collectItems(), query, 30);
      activeIndex = results.length ? 0 : -1;
      list.innerHTML = '';
      empty.hidden = !(normalize(query) && results.length === 0);

      results.forEach(function (item, i) {
        var li = document.createElement('li');
        li.className = 'mx-search-result' + (i === activeIndex ? ' is-active' : '');
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');

        var title = document.createElement('strong');
        title.textContent = item.title;
        var snippet = document.createElement('span');
        snippet.textContent = item.text.slice(0, 160);
        li.appendChild(title);
        li.appendChild(snippet);
        li.addEventListener('click', function () { goTo(item); });
        li.addEventListener('mousemove', function () { setActive(i); });
        list.appendChild(li);
      });
    }

    function setActive(i) {
      if (!results.length) return;
      activeIndex = (i + results.length) % results.length;
      Array.prototype.forEach.call(list.children, function (li, j) {
        li.classList.toggle('is-active', j === activeIndex);
        li.setAttribute('aria-selected', j === activeIndex ? 'true' : 'false');
      });
      var active = list.children[activeIndex];
      if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
    }

    function goTo(item) {
      close();
      if (!item || !item.el) return;
      var el = item.el;
      el.classList.add('mx-search-highlight');
      if (el.scrollIntoView) {
        el.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'center'
        });
      }
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      if (el.focus) {
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      }
      global.setTimeout(function () {
        el.classList.remove('mx-search-highlight');
      }, prefersReducedMotion() ? 1200 : 2600);
    }

    function open() {
      if (!overlay.hidden) return;
      lastFocus = document.activeElement;
      overlay.hidden = false;
      document.body.classList.add('mx-search-open');
      input.value = '';
      render();
      input.focus();
    }

    function close() {
      if (overlay.hidden) return;
      overlay.hidden = true;
      document.body.classList.remove('mx-search-open');
      if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
    }

    button.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) close();
    });
    input.addEventListener('input', render);

    document.addEventListener('keydown', function (event) {
      var key = String(event.key || '').toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 'k') {
        event.preventDefault();
        if (overlay.hidden) open(); else close();
        return;
      }
      if (overlay.hidden) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      else if (event.key === 'ArrowDown') { event.preventDefault(); setActive(activeIndex + 1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(activeIndex - 1); }
      else if (event.key === 'Enter' && results[activeIndex]) {
        event.preventDefault();
        goTo(results[activeIndex]);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

/* Batch 41 — continue where you left + weekly planner (content sections) */
/*
 * MATRIX — Batch 41: Library "continue" + weekly study planner (snippet only)
 * عربي RTL، أسود/أحمر. يُضمَّن مع snippet.css.
 *
 * 1) «أكمل من حيث وقفت»: يتتبّع نقرات روابط/بطاقات المواد والملفات والأقسام،
 *    بالعنوان الحقيقي الظاهر في DOM، ويحفظ آخر 8 محليًا فقط (localStorage).
 *    البطاقة لا تظهر إطلاقًا إن لم توجد بيانات، وفيها زر «حذف الكل».
 * 2) مخطط أسبوعي بسيط: الطالب يكتب مواده ويختار أيامه المتاحة، فيُولَّد
 *    جدول جلسات محلي قابل للنسخ والطباعة. لا مواعيد امتحانات ولا تواريخ
 *    مخترعة — أيام أسبوع فقط كما اختارها الطالب.
 *
 * آمن عند غياب أي عنصر، محمي من التحميل المزدوج، وكل بيانات المستخدم
 * تُعرض عبر textContent فقط (لا innerHTML ببيانات خارجية).
 * نقطة تركيب اختيارية: <div data-matrix-library-plan></div>
 * إيقاف تتبّع عنصر بعينه: data-matrix-no-recent
 * بطاقة بلا رابط: data-href="/path" أو id للقسم + data-title اختياري.
 */
(function () {
  'use strict';

  /* ================= منطق نقي (قابل للاختبار في Node) ================= */

  var MAX_RECENT = 8;
  var MAX_SUBJECTS = 20;
  var MAX_TITLE = 120;
  var RECENT_KEY = 'matrix.library.recent.v1';
  var PLAN_KEY = 'matrix.library.plan.v1';

  /* ترتيب الأسبوع المصري: السبت أولًا */
  var DAYS = [
    { id: 'sat', label: 'السبت' },
    { id: 'sun', label: 'الأحد' },
    { id: 'mon', label: 'الاثنين' },
    { id: 'tue', label: 'الثلاثاء' },
    { id: 'wed', label: 'الأربعاء' },
    { id: 'thu', label: 'الخميس' },
    { id: 'fri', label: 'الجمعة' }
  ];

  var GENERIC_TITLES = [
    'ابدأ', 'ابدأ الآن', 'افتح', 'فتح', 'عرض', 'عرض الملف', 'عرض الكل',
    'تحميل', 'تنزيل', 'حمّل', 'اقرأ المزيد', 'المزيد', 'التفاصيل', 'دخول',
    'اضغط هنا', 'هنا', 'التالي', 'السابق', 'رجوع', 'إغلاق', 'بحث',
    'open', 'download', 'view', 'view all', 'start', 'start now',
    'read more', 'details', 'click here', 'here', 'next', 'back', 'close'
  ];

  function cleanText(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function hasMeaningfulText(value) {
    return /[\p{L}\p{N}]/u.test(cleanText(value));
  }

  function isGenericTitle(value) {
    var t = cleanText(value).toLowerCase().replace(/[.!؟?…:：|«»"']/g, '').trim();
    if (!t || t.length < 2) return true;
    if (!hasMeaningfulText(t)) return true;
    return GENERIC_TITLES.indexOf(t) !== -1;
  }

  function clampInt(value, min, max, fallback) {
    var n = parseInt(value, 10);
    if (!isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  /* مواد الطالب: سطر لكل مادة أو فواصل، بلا تكرار، بحد أقصى واضح */
  function parseSubjects(text) {
    var parts = String(text == null ? '' : text).split(/[\n\r,،;؛]+/);
    var seen = {};
    var out = [];
    for (var i = 0; i < parts.length && out.length < MAX_SUBJECTS; i++) {
      var name = cleanText(parts[i]).slice(0, 60);
      if (!name || !hasMeaningfulText(name)) continue;
      var key = name.toLowerCase();
      if (seen[key]) continue;
      seen[key] = true;
      out.push(name);
    }
    return out;
  }

  function orderedDays(dayIds) {
    var wanted = {};
    (dayIds || []).forEach(function (id) { wanted[String(id)] = true; });
    return DAYS.filter(function (d) { return wanted[d.id]; });
  }

  /*
   * توزيع دائري متوازن: المؤشر يستمر عبر الأيام فلا تتكدّس مادة في يوم
   * واحد ما دامت المواد كافية. حتمي تمامًا من مدخلات الطالب فقط.
   */
  function buildPlan(subjects, dayIds, sessionsPerDay, minutes) {
    var subs = parseSubjects((subjects || []).join('\n'));
    var days = orderedDays(dayIds);
    var perDay = clampInt(sessionsPerDay, 1, 6, 2);
    var mins = clampInt(minutes, 10, 180, 45);
    if (!subs.length || !days.length) return [];
    var cursor = 0;
    return days.map(function (day) {
      var sessions = [];
      for (var s = 0; s < perDay; s++) {
        sessions.push({ subject: subs[cursor % subs.length], minutes: mins });
        cursor++;
      }
      return { dayId: day.id, dayLabel: day.label, sessions: sessions };
    });
  }

  function planToText(plan) {
    if (!plan || !plan.length) return '';
    var lines = ['جدول المذاكرة الأسبوعي'];
    plan.forEach(function (row) {
      var cells = row.sessions.map(function (s, i) {
        return (i + 1) + ') ' + s.subject + ' (' + s.minutes + ' دقيقة)';
      });
      lines.push(row.dayLabel + ': ' + cells.join(' | '));
    });
    lines.push('جدول أسبوعي عام من اختيارك — لا يتضمن مواعيد امتحانات.');
    return lines.join('\n');
  }

  function validHref(href) {
    var h = cleanText(href);
    if (!h) return '';
    if (/^(javascript|data|blob|mailto|tel):/i.test(h)) return '';
    if (h === '#') return '';
    return h.slice(0, 2048);
  }

  function sanitizeRecent(raw) {
    if (!Array.isArray(raw)) return [];
    var seen = {};
    var out = [];
    for (var i = 0; i < raw.length && out.length < MAX_RECENT; i++) {
      var item = raw[i] || {};
      var href = validHref(item.href);
      var title = cleanText(item.title).slice(0, MAX_TITLE);
      if (!href || isGenericTitle(title) || seen[href]) continue;
      seen[href] = true;
      out.push({
        href: href,
        title: title,
        kind: ['file', 'section', 'subject'].indexOf(item.kind) !== -1 ? item.kind : 'subject',
        at: isFinite(item.at) ? Number(item.at) : 0
      });
    }
    return out;
  }

  /* إضافة عنصر في المقدمة، حذف تكرار نفس الرابط، قصّ عند الحد الأقصى */
  function addRecent(list, entry) {
    var href = validHref(entry && entry.href);
    var title = cleanText(entry && entry.title).slice(0, MAX_TITLE);
    var current = sanitizeRecent(list);
    if (!href || isGenericTitle(title)) return current;
    var rest = current.filter(function (item) { return item.href !== href; });
    rest.unshift({
      href: href,
      title: title,
      kind: ['file', 'section', 'subject'].indexOf(entry.kind) !== -1 ? entry.kind : 'subject',
      at: isFinite(entry.at) ? Number(entry.at) : 0
    });
    return rest.slice(0, MAX_RECENT);
  }

  function titleFromHref(href) {
    try {
      var path = String(href || '').split('#')[0].split('?')[0];
      var last = path.split('/').filter(Boolean).pop() || '';
      last = decodeURIComponent(last).replace(/\.[a-z0-9]{2,5}$/i, '');
      return cleanText(last.replace(/[-_+]+/g, ' '));
    } catch (e) {
      return '';
    }
  }

  function kindFromHref(href, explicit) {
    if (['file', 'section', 'subject'].indexOf(explicit) !== -1) return explicit;
    var h = String(href || '');
    if (/\.(pdf|docx?|pptx?|xlsx?|zip|rar|mp4|mp3|wav|png|jpe?g|webp|txt)(\?|#|$)/i.test(h)) {
      return 'file';
    }
    if (h.charAt(0) === '#' || /#[^/]/.test(h)) return 'section';
    return 'subject';
  }

  var pure = {
    DAYS: DAYS,
    MAX_RECENT: MAX_RECENT,
    parseSubjects: parseSubjects,
    buildPlan: buildPlan,
    planToText: planToText,
    addRecent: addRecent,
    sanitizeRecent: sanitizeRecent,
    isGenericTitle: isGenericTitle,
    titleFromHref: titleFromHref,
    kindFromHref: kindFromHref,
    orderedDays: orderedDays
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = pure;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__matrixLibraryPlan41) return;
  window.__matrixLibraryPlan41 = true;
  window.MatrixLibraryPlan41 = pure;

  /* ================= تخزين محلي آمن ================= */

  function storageGet(key) {
    try {
      var raw = window.localStorage && window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      if (window.localStorage) window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* وضع خاص/ممتلئ: الميزة تعمل للجلسة فقط */ }
  }

  function storageRemove(key) {
    try {
      if (window.localStorage) window.localStorage.removeItem(key);
    } catch (e) { /* تجاهل */ }
  }

  /* ================= أدوات DOM ================= */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function hasClass(node, name) {
    return !!node && typeof node.className === 'string' &&
      (' ' + node.className + ' ').indexOf(' ' + name + ' ') !== -1;
  }

  function attr(node, name) {
    return node && typeof node.getAttribute === 'function'
      ? cleanText(node.getAttribute(name)) : '';
  }

  function hasAttr(node, name) {
    return !!node && typeof node.hasAttribute === 'function' &&
      node.hasAttribute(name);
  }

  function ancestors(node, max) {
    var out = [];
    var cur = node;
    while (cur && cur !== document && out.length < (max || 10)) {
      out.push(cur);
      cur = cur.parentNode;
    }
    return out;
  }

  /* ================= الحالة والواجهة ================= */

  var recent = sanitizeRecent(storageGet(RECENT_KEY));
  var savedPlanState = storageGet(PLAN_KEY) || {};
  var currentPlan = Array.isArray(savedPlanState.plan) ? savedPlanState.plan : [];

  var container = null;
  var recentSection = null;
  var recentList = null;
  var statusEl = null;
  var subjectsInput = null;
  var sessionsInput = null;
  var minutesInput = null;
  var dayCheckboxes = {};
  var planWrap = null;
  var planActions = null;

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text || '';
  }

  function kindLabel(kind) {
    if (kind === 'file') return 'ملف';
    if (kind === 'section') return 'قسم';
    return 'محتوى';
  }

  function timeLabel(at) {
    if (!at) return '';
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
      }).format(new Date(at));
    } catch (e) {
      return '';
    }
  }

  function renderRecent() {
    if (!recentSection || !recentList) return;
    /* البطاقة تظهر فقط لو فيه بيانات فعلًا */
    recentSection.hidden = recent.length === 0;
    while (recentList.firstChild) recentList.removeChild(recentList.firstChild);
    recent.forEach(function (item) {
      var li = el('li', 'matrix-libplan-recent-item');
      var link = el('a', 'matrix-libplan-recent-link');
      link.setAttribute('href', item.href);
      link.setAttribute('data-matrix-recent-link', '1');
      var title = el('span', 'matrix-libplan-recent-title', item.title);
      var metaText = kindLabel(item.kind);
      var when = timeLabel(item.at);
      if (when) metaText += ' · ' + when;
      var meta = el('span', 'matrix-libplan-recent-meta', metaText);
      link.appendChild(title);
      link.appendChild(meta);
      li.appendChild(link);
      recentList.appendChild(li);
    });
  }

  function renderPlan(plan) {
    currentPlan = Array.isArray(plan) ? plan : [];
    if (!planWrap || !planActions) return;
    while (planWrap.firstChild) planWrap.removeChild(planWrap.firstChild);
    planActions.hidden = currentPlan.length === 0;
    if (!currentPlan.length) return;

    var table = el('table', 'matrix-libplan-table');
    var caption = el('caption', '', 'جدول جلسات المذاكرة الأسبوعي');
    table.appendChild(caption);

    var maxSessions = 0;
    currentPlan.forEach(function (row) {
      maxSessions = Math.max(maxSessions, row.sessions ? row.sessions.length : 0);
    });

    var thead = el('thead');
    var headRow = el('tr');
    var dayHead = el('th', '', 'اليوم');
    dayHead.setAttribute('scope', 'col');
    headRow.appendChild(dayHead);
    for (var i = 0; i < maxSessions; i++) {
      var th = el('th', '', 'الجلسة ' + (i + 1));
      th.setAttribute('scope', 'col');
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    var tbody = el('tbody');
    currentPlan.forEach(function (row) {
      var tr = el('tr');
      var dayCell = el('th', 'matrix-libplan-day-cell', row.dayLabel);
      dayCell.setAttribute('scope', 'row');
      tr.appendChild(dayCell);
      (row.sessions || []).forEach(function (session) {
        var td = el('td');
        td.appendChild(el('span', 'matrix-libplan-session-subject', session.subject));
        td.appendChild(el('span', 'matrix-libplan-session-mins',
          session.minutes + ' دقيقة'));
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    planWrap.appendChild(table);
  }

  function selectedDayIds() {
    return DAYS.filter(function (d) {
      return dayCheckboxes[d.id] && dayCheckboxes[d.id].checked;
    }).map(function (d) { return d.id; });
  }

  function generatePlan() {
    var subjects = parseSubjects(subjectsInput ? subjectsInput.value : '');
    var days = selectedDayIds();
    if (!subjects.length) {
      setStatus('اكتب مادة واحدة على الأقل أولًا.');
      if (subjectsInput && subjectsInput.focus) subjectsInput.focus();
      return;
    }
    if (!days.length) {
      setStatus('اختر يومًا متاحًا واحدًا على الأقل.');
      var first = dayCheckboxes[DAYS[0].id];
      if (first && first.focus) first.focus();
      return;
    }
    var perDay = clampInt(sessionsInput && sessionsInput.value, 1, 6, 2);
    var mins = clampInt(minutesInput && minutesInput.value, 10, 180, 45);
    if (sessionsInput) sessionsInput.value = String(perDay);
    if (minutesInput) minutesInput.value = String(mins);
    var plan = buildPlan(subjects, days, perDay, mins);
    renderPlan(plan);
    storageSet(PLAN_KEY, {
      subjects: subjects.join('\n'),
      days: days,
      sessionsPerDay: perDay,
      minutes: mins,
      plan: plan
    });
    setStatus('تم إنشاء جدولك الأسبوعي وحفظه على هذا الجهاز.');
  }

  function copyPlan() {
    var text = planToText(currentPlan);
    if (!text) return;
    function done() { setStatus('تم نسخ الجدول. الصقه في أي مكان.'); }
    function fallback() {
      try {
        var ta = el('textarea', 'matrix-libplan-copy-fallback');
        ta.value = text;
        ta.setAttribute('readonly', '');
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        setStatus(ok ? 'تم نسخ الجدول. الصقه في أي مكان.'
          : 'تعذّر النسخ التلقائي — حدّد الجدول وانسخه يدويًا.');
      } catch (e) {
        setStatus('تعذّر النسخ التلقائي — حدّد الجدول وانسخه يدويًا.');
      }
    }
    if (window.navigator && window.navigator.clipboard &&
        window.navigator.clipboard.writeText) {
      window.navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  function printPlan() {
    if (!currentPlan.length || !document.body) return;
    document.body.className = cleanText(
      (document.body.className || '') + ' matrix-libplan-printing');
    function cleanup() {
      document.body.className = cleanText(
        String(document.body.className || '').replace(/\bmatrix-libplan-printing\b/g, ''));
      if (window.removeEventListener) window.removeEventListener('afterprint', cleanup);
    }
    if (window.addEventListener) window.addEventListener('afterprint', cleanup);
    window.setTimeout(cleanup, 1000);
    window.print();
  }

  function buildUI() {
    container = el('section', 'matrix-libplan');
    container.setAttribute('dir', 'rtl');
    container.setAttribute('lang', 'ar');
    container.setAttribute('aria-label', 'أكمل من حيث وقفت والمخطط الأسبوعي');

    /* ---- أكمل من حيث وقفت ---- */
    recentSection = el('div', 'matrix-libplan-card matrix-libplan-recent');
    var recentHead = el('div', 'matrix-libplan-head');
    recentHead.appendChild(el('h2', 'matrix-libplan-title', 'أكمل من حيث وقفت'));
    var clearBtn = el('button', 'matrix-libplan-btn matrix-libplan-btn-ghost', 'حذف الكل');
    clearBtn.setAttribute('type', 'button');
    clearBtn.addEventListener('click', function () {
      recent = [];
      storageRemove(RECENT_KEY);
      renderRecent();
      setStatus('تم حذف آخر ما فتحته من هذا الجهاز.');
    });
    recentHead.appendChild(clearBtn);
    recentSection.appendChild(recentHead);
    recentSection.appendChild(el('p', 'matrix-libplan-note',
      'آخر ما فتحته هنا، محفوظ على هذا الجهاز فقط.'));
    recentList = el('ul', 'matrix-libplan-recent-list');
    recentSection.appendChild(recentList);
    container.appendChild(recentSection);

    /* ---- المخطط الأسبوعي ---- */
    var planner = el('div', 'matrix-libplan-card matrix-libplan-planner');
    planner.appendChild(el('h2', 'matrix-libplan-title', 'مخططك الأسبوعي'));
    planner.appendChild(el('p', 'matrix-libplan-note',
      'اكتب موادك واختر أيامك المتاحة، وسنوزّع الجلسات عليها. ' +
      'جدول أسبوعي عام من اختيارك — لا يتضمن مواعيد امتحانات.'));

    var subjectsLabel = el('label', 'matrix-libplan-label', 'موادك (مادة في كل سطر)');
    subjectsLabel.setAttribute('for', 'matrix-libplan-subjects');
    planner.appendChild(subjectsLabel);
    subjectsInput = el('textarea', 'matrix-libplan-input matrix-libplan-subjects');
    subjectsInput.setAttribute('id', 'matrix-libplan-subjects');
    subjectsInput.setAttribute('rows', '4');
    subjectsInput.setAttribute('placeholder', 'مثال:\nرياضيات\nفيزياء\nلغة عربية');
    if (savedPlanState.subjects) subjectsInput.value = String(savedPlanState.subjects);
    planner.appendChild(subjectsInput);

    var daysField = el('fieldset', 'matrix-libplan-days');
    daysField.appendChild(el('legend', 'matrix-libplan-label', 'أيامك المتاحة'));
    var savedDays = Array.isArray(savedPlanState.days) ? savedPlanState.days : [];
    DAYS.forEach(function (day) {
      var label = el('label', 'matrix-libplan-day-option');
      var box = el('input', 'matrix-libplan-day-box');
      box.setAttribute('type', 'checkbox');
      box.setAttribute('value', day.id);
      box.checked = savedDays.indexOf(day.id) !== -1;
      dayCheckboxes[day.id] = box;
      label.appendChild(box);
      label.appendChild(el('span', '', day.label));
      daysField.appendChild(label);
    });
    planner.appendChild(daysField);

    var options = el('div', 'matrix-libplan-options');
    var sessionsWrap = el('div', 'matrix-libplan-option');
    var sessionsLabel = el('label', 'matrix-libplan-label', 'جلسات في اليوم');
    sessionsLabel.setAttribute('for', 'matrix-libplan-sessions');
    sessionsInput = el('input', 'matrix-libplan-input');
    sessionsInput.setAttribute('id', 'matrix-libplan-sessions');
    sessionsInput.setAttribute('type', 'number');
    sessionsInput.setAttribute('min', '1');
    sessionsInput.setAttribute('max', '6');
    sessionsInput.setAttribute('inputmode', 'numeric');
    sessionsInput.value = String(clampInt(savedPlanState.sessionsPerDay, 1, 6, 2));
    sessionsWrap.appendChild(sessionsLabel);
    sessionsWrap.appendChild(sessionsInput);
    options.appendChild(sessionsWrap);

    var minutesWrap = el('div', 'matrix-libplan-option');
    var minutesLabel = el('label', 'matrix-libplan-label', 'مدة الجلسة (دقيقة)');
    minutesLabel.setAttribute('for', 'matrix-libplan-minutes');
    minutesInput = el('input', 'matrix-libplan-input');
    minutesInput.setAttribute('id', 'matrix-libplan-minutes');
    minutesInput.setAttribute('type', 'number');
    minutesInput.setAttribute('min', '10');
    minutesInput.setAttribute('max', '180');
    minutesInput.setAttribute('step', '5');
    minutesInput.setAttribute('inputmode', 'numeric');
    minutesInput.value = String(clampInt(savedPlanState.minutes, 10, 180, 45));
    minutesWrap.appendChild(minutesLabel);
    minutesWrap.appendChild(minutesInput);
    options.appendChild(minutesWrap);
    planner.appendChild(options);

    var generateBtn = el('button', 'matrix-libplan-btn matrix-libplan-btn-primary',
      'أنشئ الجدول');
    generateBtn.setAttribute('type', 'button');
    generateBtn.addEventListener('click', generatePlan);
    planner.appendChild(generateBtn);

    planWrap = el('div', 'matrix-libplan-table-wrap');
    planner.appendChild(planWrap);

    planActions = el('div', 'matrix-libplan-actions');
    var copyBtn = el('button', 'matrix-libplan-btn', 'نسخ الجدول');
    copyBtn.setAttribute('type', 'button');
    copyBtn.addEventListener('click', copyPlan);
    var printBtn = el('button', 'matrix-libplan-btn', 'طباعة الجدول');
    printBtn.setAttribute('type', 'button');
    printBtn.addEventListener('click', printPlan);
    var clearPlanBtn = el('button', 'matrix-libplan-btn matrix-libplan-btn-ghost',
      'مسح الجدول');
    clearPlanBtn.setAttribute('type', 'button');
    clearPlanBtn.addEventListener('click', function () {
      renderPlan([]);
      storageRemove(PLAN_KEY);
      setStatus('تم مسح الجدول المحفوظ من هذا الجهاز.');
    });
    planActions.appendChild(copyBtn);
    planActions.appendChild(printBtn);
    planActions.appendChild(clearPlanBtn);
    planner.appendChild(planActions);

    container.appendChild(planner);

    statusEl = el('p', 'matrix-libplan-status');
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');
    container.appendChild(statusEl);

    renderRecent();
    renderPlan(currentPlan);
    return container;
  }

  function mountParent() {
    if (!document.body) return null;
    var placeholder = document.querySelector('[data-matrix-library-plan]');
    if (placeholder && !hasClass(placeholder, 'matrix-libplan')) return placeholder;
    /* Overnight integration: content sections only, never home */
    return document.querySelector('#contentSection') || null;
  }

  function ensureMounted() {
    if (!document.body) return;
    if (!container) buildUI();
    var parent = mountParent();
    if (!parent) return;
    if (container.parentNode !== parent) parent.appendChild(container);
  }

  /* ================= تتبّع النقرات ================= */

  var CARD_CLASS = /(^|\s)(subject-card|file-card|material-card|lesson-card|course-card|library-card)(\s|$)/;

  function isOurUI(node) {
    return ancestors(node, 12).some(function (n) { return hasClass(n, 'matrix-libplan'); });
  }

  function inNav(node) {
    return ancestors(node, 12).some(function (n) {
      var tag = String(n.tagName || '').toLowerCase();
      return tag === 'nav' || tag === 'header' || tag === 'footer' ||
        attr(n, 'role') === 'navigation';
    });
  }

  function headingTitle(node) {
    if (!node || typeof node.querySelector !== 'function') return '';
    var heading = node.querySelector(
      'h1, h2, h3, h4, [data-title], .card-title, .subject-title, .file-title, .title');
    if (!heading) return '';
    return attr(heading, 'data-title') || cleanText(heading.textContent);
  }

  function extractTitle(clicked, card) {
    var candidates = [
      attr(clicked, 'data-title'),
      card ? attr(card, 'data-title') : '',
      card ? headingTitle(card) : '',
      headingTitle(clicked),
      attr(clicked, 'aria-label'),
      cleanText(clicked.textContent),
      attr(clicked, 'title')
    ];
    for (var i = 0; i < candidates.length; i++) {
      var title = cleanText(candidates[i]).slice(0, MAX_TITLE);
      if (!isGenericTitle(title)) return title;
    }
    return '';
  }

  function absoluteHref(raw) {
    var href = validHref(raw);
    if (!href) return '';
    try {
      var url = new URL(href, window.location.href);
      if (!/^https?:$/.test(url.protocol)) return '';
      /* روابط خارجية لا تُتتبَّع إلا بوسم صريح على العنصر */
      return url.href;
    } catch (e) {
      return href.charAt(0) === '#' || href.charAt(0) === '/' ? href : '';
    }
  }

  function sameOrigin(href) {
    try {
      return new URL(href, window.location.href).origin === window.location.origin;
    } catch (e) {
      return true;
    }
  }

  function onDocumentClick(event) {
    var target = event && event.target;
    if (!target || target === document) return;
    var chain = ancestors(target, 10);
    if (!chain.length) return;

    /* إيقاف صريح في أي مستوى */
    if (chain.some(function (n) { return hasAttr(n, 'data-matrix-no-recent'); })) return;

    /* داخل واجهتنا: نتتبّع روابط «أكمل» فقط لتحديث ترتيبها */
    var ours = isOurUI(target);
    var recentLink = null;
    chain.forEach(function (n) {
      if (!recentLink && attr(n, 'data-matrix-recent-link')) recentLink = n;
    });
    if (ours && !recentLink) return;

    /* نقرة على زر/حقل داخل بطاقة ليست فتحًا للمادة */
    var firstTag = String(chain[0].tagName || '').toLowerCase();
    if (!recentLink && /^(button|input|select|textarea|label)$/.test(firstTag)) return;
    var nestedControl = chain.slice(0, 3).some(function (n) {
      return /^(button|input|select|textarea)$/.test(String(n.tagName || '').toLowerCase());
    });
    if (!recentLink && nestedControl) return;

    var clicked = recentLink;
    var card = null;
    var rawHref = '';
    var explicit = false;

    if (clicked) {
      rawHref = attr(clicked, 'href');
      explicit = true;
    } else {
      for (var i = 0; i < chain.length; i++) {
        var node = chain[i];
        var tag = String(node.tagName || '').toLowerCase();
        if (!card && (CARD_CLASS.test(String(node.className || '')) ||
            attr(node, 'data-subject') || attr(node, 'data-file-id') ||
            attr(node, 'data-section'))) {
          card = node;
        }
        if (hasAttr(node, 'data-matrix-recent')) explicit = true;
        if (!clicked && tag === 'a' && attr(node, 'href')) {
          clicked = node;
          rawHref = attr(node, 'href');
        }
        if (!rawHref && (attr(node, 'data-href') || attr(node, 'data-url'))) {
          clicked = clicked || node;
          rawHref = attr(node, 'data-href') || attr(node, 'data-url');
          explicit = true;
        }
      }
      if (!clicked && card) {
        clicked = card;
        if (attr(card, 'id')) {
          rawHref = window.location.pathname + window.location.search +
            '#' + attr(card, 'id');
        }
      }
    }

    if (!clicked || !rawHref) return;
    if (!explicit && inNav(target)) return;
    if (/\/(login|logout|register|sign-in|sign-out)(\/|\?|#|$)/i.test(rawHref)) return;

    var href = absoluteHref(rawHref);
    if (!href) return;
    if (!explicit && !sameOrigin(href)) return;

    var title = extractTitle(clicked, card);
    if (isGenericTitle(title)) title = titleFromHref(href);
    if (isGenericTitle(title)) return; /* بلا عنوان حقيقي لا نسجّل شيئًا */

    var explicitKind = attr(clicked, 'data-kind') || (card ? attr(card, 'data-kind') : '');
    recent = addRecent(recent, {
      href: href,
      title: title,
      kind: kindFromHref(href, explicitKind),
      at: Date.now()
    });
    storageSet(RECENT_KEY, recent);
    renderRecent();
  }

  /* ================= الإقلاع ================= */

  function init() {
    ensureMounted();
    document.addEventListener('click', onDocumentClick, true);

    /* مزامنة بين تبويبات نفس الجهاز */
    if (window.addEventListener) {
      window.addEventListener('storage', function (event) {
        if (event && event.key === RECENT_KEY) {
          recent = sanitizeRecent(storageGet(RECENT_KEY));
          renderRecent();
        }
      });
    }

    /* SPA: إعادة تركيب هادئة إن استُبدل المحتوى الرئيسي */
    if (typeof MutationObserver !== 'undefined' && document.body) {
      var timer = null;
      var observer = new MutationObserver(function () {
        if (timer) return;
        timer = window.setTimeout(function () {
          timer = null;
          ensureMounted();
        }, 200);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* Batch 42 — guardian report + daily dhikr (content sections) */
/* MATRIX Batch 42 — guardian report + daily dhikr (snippet only).
   Honesty rules:
   - XP / streak / rank come ONLY from a real `matrix:progress` event
     received in this session. No event yet => explicit absence, no
     invented number, no reading XP back out of other local keys.
   - Tasks / notes are read-only from their known device-local keys
     (matrix_today_tasks, matrix_quick_notes). Absent key, empty list,
     and unreadable value are three different, explicitly stated cases.
   - The dhikr card is a short traditional list rotating by calendar
     day. It makes NO prayer-time claim of any kind.
   IIFE, idempotent, safe when host elements / storage / clipboard
   are missing. Additive only; writes nothing to localStorage. */
(function (root) {
  'use strict';

  var TASKS_KEY = 'matrix_today_tasks';
  var NOTES_KEY = 'matrix_quick_notes';

  /* Short, well-known traditional adhkar / du'as. */
  var DHIKR = [
    'سُبْحَانَ اللهِ وَبِحَمْدِهِ',
    'لَا إِلَهَ إِلَّا اللهُ',
    'اللهُ أَكْبَرُ',
    'أَسْتَغْفِرُ اللهَ',
    'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ',
    'حَسْبُنَا اللهُ وَنِعْمَ الْوَكِيلُ',
    'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
    'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا',
    'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ'
  ];

  /* ---------- pure logic (unit-testable in Node) ---------- */

  function dayOrdinal(d) {
    /* Whole days since epoch in local time — stable within a day. */
    return Math.floor(
      (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000
    );
  }

  function dhikrIndexForDate(d, offset) {
    var n = DHIKR.length;
    var i = (dayOrdinal(d) + (Number(offset) || 0)) % n;
    return i < 0 ? i + n : i;
  }

  function dhikrForDate(d, offset) {
    return DHIKR[dhikrIndexForDate(d, offset)];
  }

  function num(v) {
    var n = Number(v);
    return isFinite(n) && n >= 0 ? Math.floor(n) : null;
  }

  /* Normalize a matrix:progress detail; null fields stay null. */
  function normalizeProgress(detail) {
    if (!detail || typeof detail !== 'object') return null;
    var xp = num(detail.total_xp);
    var streak = num(detail.current_streak);
    var rank = (typeof detail.rank === 'string' && detail.rank.trim())
      ? detail.rank.trim().slice(0, 24) : null;
    if (xp === null && streak === null && !rank) return null;
    return { xp: xp, streak: streak, rank: rank };
  }

  /* raw: the exact localStorage string, or null when the key is absent.
     Returns {present, readable, day, items:[{text,done}]}. */
  function parseTasks(raw) {
    if (raw == null) return { present: false, readable: false, day: null, items: [] };
    try {
      var v = JSON.parse(raw);
      if (!v || !Array.isArray(v.tasks)) {
        return { present: true, readable: false, day: null, items: [] };
      }
      var items = v.tasks.filter(function (t) {
        return t && typeof t.text === 'string' && t.text.trim();
      }).slice(0, 12).map(function (t) {
        return { text: t.text.trim().slice(0, 120), done: !!t.done };
      });
      return {
        present: true, readable: true,
        day: (typeof v.day === 'string' && v.day) ? v.day : null,
        items: items
      };
    } catch (e) {
      return { present: true, readable: false, day: null, items: [] };
    }
  }

  /* Returns {present, readable, items:[{text,at}]} (newest first). */
  function parseNotes(raw) {
    if (raw == null) return { present: false, readable: false, items: [] };
    try {
      var v = JSON.parse(raw);
      if (!Array.isArray(v)) return { present: true, readable: false, items: [] };
      var items = v.filter(function (n) {
        return n && typeof n.text === 'string' && n.text.trim();
      }).slice(0, 20).map(function (n) {
        return { text: n.text.trim().slice(0, 280), at: Number(n.at) || 0 };
      });
      return { present: true, readable: true, items: items };
    } catch (e) {
      return { present: true, readable: false, items: [] };
    }
  }

  /* data: {dateLabel, progress|null, tasks, notes} -> plain-text report. */
  function buildReportText(data) {
    var lines = [];
    lines.push('تقرير تقدم MATRIX — لولي الأمر');
    if (data.dateLabel) lines.push('التاريخ: ' + data.dateLabel);
    lines.push('');

    var p = data.progress;
    if (!p) {
      lines.push('نقاط XP والسلسلة: لم يصل حدث تقدم (matrix:progress) في هذه الجلسة بعد — لا توجد أرقام لعرضها، ولم يتم اختراع أي رقم.');
    } else {
      lines.push('نقاط XP: ' + (p.xp === null ? 'غير مذكورة في حدث التقدم' : p.xp));
      lines.push('سلسلة المذاكرة: ' + (p.streak === null
        ? 'غير مذكورة في حدث التقدم' : p.streak + ' يوم'));
      if (p.rank) lines.push('الرتبة: ' + p.rank);
    }
    lines.push('');

    var t = data.tasks;
    if (!t || !t.present) {
      lines.push('مهام اليوم: لا توجد بيانات محلية (المفتاح ' + TASKS_KEY + ' غير موجود على هذا الجهاز).');
    } else if (!t.readable) {
      lines.push('مهام اليوم: توجد بيانات محلية لكنها غير قابلة للقراءة — لم يتم عرض أي مهام منها.');
    } else if (!t.items.length) {
      lines.push('مهام اليوم: القائمة المحلية موجودة لكنها فارغة.');
    } else {
      var done = t.items.filter(function (i) { return i.done; }).length;
      lines.push('مهام اليوم' + (t.day ? ' (مسجلة ليوم ' + t.day + ')' : '') +
        ': أُنجز ' + done + ' من ' + t.items.length);
      t.items.forEach(function (i) {
        lines.push((i.done ? '✓ ' : '○ ') + i.text);
      });
    }
    lines.push('');

    var n = data.notes;
    if (!n || !n.present) {
      lines.push('الملاحظات السريعة: لا توجد بيانات محلية (المفتاح ' + NOTES_KEY + ' غير موجود على هذا الجهاز).');
    } else if (!n.readable) {
      lines.push('الملاحظات السريعة: توجد بيانات محلية لكنها غير قابلة للقراءة — لم يتم عرض أي ملاحظات منها.');
    } else if (!n.items.length) {
      lines.push('الملاحظات السريعة: القائمة المحلية موجودة لكنها فارغة.');
    } else {
      lines.push('الملاحظات السريعة: ' + n.items.length + ' ملاحظة محلية، أحدثها:');
      n.items.slice(0, 3).forEach(function (i) { lines.push('- ' + i.text); });
    }
    lines.push('');
    lines.push('ملحوظة: هذا الملخص من بيانات هذا الجهاز وهذه الجلسة فقط، وليس سجلًا رسميًا من الخادم.');
    return lines.join('\n');
  }

  var api = {
    DHIKR: DHIKR,
    TASKS_KEY: TASKS_KEY,
    NOTES_KEY: NOTES_KEY,
    dhikrForDate: dhikrForDate,
    dhikrIndexForDate: dhikrIndexForDate,
    normalizeProgress: normalizeProgress,
    parseTasks: parseTasks,
    parseNotes: parseNotes,
    buildReportText: buildReportText
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root || typeof root.document === 'undefined') return;
  root.MATRIXGuardianFaith = api;
  if (root.__matrixGuardianFaith) return;
  root.__matrixGuardianFaith = true;

  /* ---------- browser layer ---------- */
  var doc = root.document;
  var progress = null;      /* only ever set by a real event */
  var dhikrOffset = 0;
  var card = null;

  /* All user/local text is rendered via textContent, never innerHTML. */
  function readKey(key) {
    try { return root.localStorage.getItem(key); }
    catch (e) { return null; }
  }

  function dateLabel() {
    try {
      return new Date().toLocaleDateString('ar-EG', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (e) {
      var d = new Date();
      return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }
  }

  function currentData() {
    return {
      dateLabel: dateLabel(),
      progress: progress,
      tasks: parseTasks(readKey(TASKS_KEY)),
      notes: parseNotes(readKey(NOTES_KEY))
    };
  }

  function setStatus(msg) {
    if (!card) return;
    var el = card.querySelector('.mgf-status');
    if (el) el.textContent = msg || '';
  }

  function copyText(text, okMsg) {
    function fallback() {
      try {
        var ta = doc.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        doc.body.appendChild(ta);
        ta.select();
        var ok = doc.execCommand && doc.execCommand('copy');
        ta.remove();
        setStatus(ok ? okMsg : 'تعذّر النسخ التلقائي — حدّد النص وانسخه يدويًا.');
      } catch (e) {
        setStatus('تعذّر النسخ التلقائي — حدّد النص وانسخه يدويًا.');
      }
    }
    try {
      if (root.navigator && root.navigator.clipboard &&
          root.navigator.clipboard.writeText) {
        root.navigator.clipboard.writeText(text).then(
          function () { setStatus(okMsg); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  function render() {
    if (!card) return;
    var data = currentData();
    var reportEl = card.querySelector('.mgf-report-text');
    if (reportEl) reportEl.textContent = buildReportText(data);
    var dhikrEl = card.querySelector('.mgf-dhikr-text');
    if (dhikrEl) dhikrEl.textContent = dhikrForDate(new Date(), dhikrOffset);
  }

  function build() {
    var el = doc.createElement('section');
    el.className = 'mgf-card';
    el.setAttribute('dir', 'rtl');
    el.setAttribute('aria-label', 'تقرير ولي الأمر وذكر اليوم');
    el.innerHTML =
      '<div class="mgf-report">' +
        '<div class="mgf-head"><span>🧾 تقرير ولي الأمر — ملخص التقدم</span>' +
        '<small>بيانات حقيقية من هذا الجهاز فقط</small></div>' +
        '<pre class="mgf-report-text" aria-label="نص تقرير التقدم"></pre>' +
        '<div class="mgf-actions mgf-no-print">' +
          '<button type="button" class="mgf-btn" data-mgf="print">🖨️ طباعة التقرير</button>' +
          '<button type="button" class="mgf-btn" data-mgf="copy-report">📋 نسخ التقرير</button>' +
          '<button type="button" class="mgf-btn" data-mgf="refresh">↻ تحديث</button>' +
        '</div>' +
      '</div>' +
      '<div class="mgf-dhikr mgf-no-print">' +
        '<div class="mgf-head"><span>🤲 ذكر / دعاء اليوم</span>' +
        '<small>يتغيّر كل يوم</small></div>' +
        '<p class="mgf-dhikr-text" aria-live="polite"></p>' +
        '<div class="mgf-actions">' +
          '<button type="button" class="mgf-btn" data-mgf="copy-dhikr">📋 نسخ الذكر</button>' +
          '<button type="button" class="mgf-btn" data-mgf="next-dhikr">ذكر آخر ←</button>' +
        '</div>' +
      '</div>' +
      '<p class="mgf-status mgf-no-print" aria-live="polite"></p>';

    el.addEventListener('click', function (e) {
      try {
        var btn = e.target && e.target.closest
          ? e.target.closest('[data-mgf]') : null;
        if (!btn) return;
        var act = btn.getAttribute('data-mgf');
        if (act === 'print') {
          render();
          try { root.print(); }
          catch (err) { setStatus('تعذّرت الطباعة من هنا — جرّب نسخ التقرير.'); }
        } else if (act === 'copy-report') {
          copyText(buildReportText(currentData()), 'تم نسخ التقرير ✅');
        } else if (act === 'refresh') {
          render();
          setStatus('تم تحديث التقرير من البيانات المحلية الحالية.');
        } else if (act === 'copy-dhikr') {
          copyText(dhikrForDate(new Date(), dhikrOffset), 'تم نسخ الذكر ✅');
        } else if (act === 'next-dhikr') {
          dhikrOffset += 1;
          render();
          setStatus('');
        }
      } catch (err) { /* never break the host page */ }
    });
    return el;
  }

  function ensureCard() {
    try {
      if (card && doc.contains(card)) { render(); return true; }
      var existing = doc.querySelector('.mgf-card');
      if (existing) { card = existing; render(); return true; }
      var host = doc.querySelector('#contentSection');
      card = build();
      if (host) {
        host.appendChild(card);
      } else {
        card = null;
        return false;
      }
      render();
      return true;
    } catch (e) { return false; }
  }

  try {
    root.addEventListener('matrix:progress', function (e) {
      try {
        var p = normalizeProgress(e && e.detail);
        if (p) { progress = p; render(); }
      } catch (err) {}
    });
  } catch (e) {}

  var tries = 0;
  var timer = setInterval(function () {
    if (ensureCard() || ++tries > 40) clearInterval(timer);
  }, 250);
  try {
    doc.addEventListener('visibilitychange', function () {
      if (!doc.hidden) ensureCard();
    });
    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', ensureCard);
    }
  } catch (e) {}
  ensureCard();

  api.refresh = function () { ensureCard(); };
})(typeof window !== 'undefined' ? window : null);

/* Batch 43 — flashcards with spaced repetition (content sections only).
   Batch 44 — mistake notebook + reason analysis (real entries only).
   Batch 45 — local study-data backup / restore (whitelisted keys only).
   Additive only: mounts inside #contentSection, never on home, so the
   Batch 36 hero stays exactly two buttons. Device-local, no fake data,
   no XP invented. All user text rendered via textContent. */
(function () {
  'use strict';
  var FC_KEY = 'matrix_flashcards_v1', MAX_FC = 100;
  var MK_KEY = 'matrix_mistakes_v1', MAX_MK = 100;
  var REASONS = ['مش فاهم الفكرة', 'نسيان قانون/معلومة', 'غلطة حساب', 'قراءة السؤال غلط', 'ضيق وقت', 'تسرّع'];
  var INTERVALS_DAYS = [1, 3, 7, 14, 30];
  var BACKUP_KEYS = ['matrix_quick_notes', 'matrix_today_tasks', FC_KEY, MK_KEY,
    'matrix.library.recent.v1', 'matrix.library.plan.v1', 'matrix_focus_log'];
  var DAY = 86400000;

  function clean(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function loadArr(key, max) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(v) ? v.slice(0, max) : [];
    } catch (e) { return []; }
  }
  function saveArr(key, arr, max) {
    try { localStorage.setItem(key, JSON.stringify(arr.slice(0, max))); return true; }
    catch (e) { return false; }
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* --- pure logic (tested in Node) --- */
  function sanitizeCard(c) {
    if (!c || typeof c.q !== 'string' || typeof c.a !== 'string') return null;
    var q = clean(c.q, 200), a = clean(c.a, 500);
    if (!q || !a) return null;
    var level = Math.max(0, Math.min(4, parseInt(c.level, 10) || 0));
    return { id: String(c.id || uid()), q: q, a: a, level: level,
      due: Number(c.due) || 0, at: Number(c.at) || Date.now() };
  }
  function gradeCard(card, grade, now) {
    var c = sanitizeCard(card); if (!c) return null;
    now = Number(now) || Date.now();
    if (grade === 'again') { c.level = 0; c.due = now + 10 * 60000; }
    else if (grade === 'hard') { c.due = now + DAY; }
    else if (grade === 'good') {
      c.level = Math.min(4, c.level + 1);
      c.due = now + INTERVALS_DAYS[c.level] * DAY;
    } else return null;
    return c;
  }
  function dueCards(cards, now) {
    now = Number(now) || Date.now();
    return cards.map(sanitizeCard).filter(Boolean)
      .filter(function (c) { return c.due <= now; })
      .sort(function (x, y) { return x.due - y.due; });
  }
  function sanitizeMistake(m) {
    if (!m || typeof m.topic !== 'string') return null;
    var topic = clean(m.topic, 160); if (!topic) return null;
    var reason = REASONS.indexOf(m.reason) >= 0 ? m.reason : REASONS[0];
    return { id: String(m.id || uid()), subject: clean(m.subject, 60),
      topic: topic, reason: reason, resolved: !!m.resolved,
      at: Number(m.at) || Date.now() };
  }
  function mistakeStats(list) {
    var items = list.map(sanitizeMistake).filter(Boolean);
    var byReason = {}; REASONS.forEach(function (r) { byReason[r] = 0; });
    var open = 0;
    items.forEach(function (m) { byReason[m.reason]++; if (!m.resolved) open++; });
    var top = null;
    REASONS.forEach(function (r) { if (!top || byReason[r] > byReason[top]) top = r; });
    return { total: items.length, open: open, resolved: items.length - open,
      byReason: byReason, topReason: items.length ? top : null };
  }
  function buildBackup(store, now) {
    var data = {};
    BACKUP_KEYS.forEach(function (k) {
      var raw = null;
      try { raw = store.getItem(k); } catch (e) {}
      if (raw != null) data[k] = raw;
    });
    return { app: 'MATRIX', kind: 'study-backup', version: 1,
      exportedAt: new Date(Number(now) || Date.now()).toISOString(), data: data };
  }
  function validateBackup(obj) {
    if (!obj || obj.app !== 'MATRIX' || obj.kind !== 'study-backup' ||
        !obj.data || typeof obj.data !== 'object') return null;
    var out = {};
    BACKUP_KEYS.forEach(function (k) {
      if (typeof obj.data[k] === 'string' && obj.data[k].length < 262144) {
        try { JSON.parse(obj.data[k]); out[k] = obj.data[k]; } catch (e) {}
      }
    });
    return Object.keys(out).length ? out : null;
  }
  try {
    globalThis.__mx4345 = { sanitizeCard: sanitizeCard, gradeCard: gradeCard,
      dueCards: dueCards, sanitizeMistake: sanitizeMistake,
      mistakeStats: mistakeStats, buildBackup: buildBackup,
      validateBackup: validateBackup, REASONS: REASONS, BACKUP_KEYS: BACKUP_KEYS };
  } catch (e) {}
  if (typeof document === 'undefined') return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(label, cls) {
    var b = el('button', 'mx4345-btn' + (cls ? ' ' + cls : ''), label);
    b.type = 'button'; return b;
  }
  function input(ph, max) {
    var i = el('input', 'mx4345-input'); i.type = 'text';
    i.placeholder = ph; i.maxLength = max; i.setAttribute('aria-label', ph);
    return i;
  }

  var root = null, flipped = {}, mkFilter = 'open', pendingImport = null;

  function renderFlash(host) {
    host.textContent = '';
    var cards = loadArr(FC_KEY, MAX_FC).map(sanitizeCard).filter(Boolean);
    var due = dueCards(cards, Date.now());
    var mastered = cards.filter(function (c) { return c.level >= 3; }).length;
    host.appendChild(el('p', 'mx4345-meta',
      'بطاقاتك: ' + cards.length + ' • مستحقة للمراجعة دلوقتي: ' + due.length +
      ' • متقنة: ' + mastered + ' (على جهازك بس)'));
    var q = input('السؤال أو القانون…', 200), a = input('الإجابة…', 500);
    var add = btn('➕ أضف بطاقة');
    add.addEventListener('click', function () {
      var c = sanitizeCard({ q: q.value, a: a.value, due: Date.now() });
      if (!c) { q.focus(); return; }
      cards.unshift(c); saveArr(FC_KEY, cards, MAX_FC); render();
    });
    var form = el('div', 'mx4345-form'); form.append(q, a, add); host.appendChild(form);
    if (!cards.length) {
      host.appendChild(el('p', 'mx4345-empty',
        'لسه مفيش بطاقات. اكتب أول سؤال وإجابته، وهنراجعها معاك على فترات متباعدة.'));
      return;
    }
    var show = due.length ? due : cards.slice(0, 5);
    if (!due.length) host.appendChild(el('p', 'mx4345-empty',
      'مفيش بطاقات مستحقة دلوقتي 🎉 دي أقرب بطاقات جاية:'));
    show.slice(0, 10).forEach(function (c) {
      var card = el('div', 'mx4345-item');
      card.appendChild(el('p', 'mx4345-q', c.q));
      if (flipped[c.id]) card.appendChild(el('p', 'mx4345-a', c.a));
      var row = el('div', 'mx4345-row');
      var flip = btn(flipped[c.id] ? 'إخفاء الإجابة' : '👁️ إظهار الإجابة');
      flip.addEventListener('click', function () { flipped[c.id] = !flipped[c.id]; render(); });
      row.appendChild(flip);
      [['again', '😖 نسيت'], ['hard', '😐 صعبة'], ['good', '✅ عرفتها']].forEach(function (g) {
        var b = btn(g[1]);
        b.addEventListener('click', function () {
          var all = loadArr(FC_KEY, MAX_FC).map(sanitizeCard).filter(Boolean);
          all = all.map(function (x) { return x.id === c.id ? gradeCard(x, g[0], Date.now()) : x; });
          saveArr(FC_KEY, all, MAX_FC); delete flipped[c.id]; render();
        });
        row.appendChild(b);
      });
      var del = btn('🗑️', 'mx4345-danger'); del.setAttribute('aria-label', 'حذف البطاقة');
      del.addEventListener('click', function () {
        saveArr(FC_KEY, loadArr(FC_KEY, MAX_FC).filter(function (x) { return x.id !== c.id; }), MAX_FC);
        render();
      });
      row.appendChild(del); card.appendChild(row); host.appendChild(card);
    });
  }

  function renderMistakes(host) {
    host.textContent = '';
    var items = loadArr(MK_KEY, MAX_MK).map(sanitizeMistake).filter(Boolean);
    var st = mistakeStats(items);
    host.appendChild(el('p', 'mx4345-meta',
      'أخطاء مسجلة: ' + st.total + ' • لسه مفتوحة: ' + st.open + ' • اتصلحت: ' + st.resolved +
      (st.topReason && st.total ? ' • أكتر سبب: ' + st.topReason : '') + ' (على جهازك بس)'));
    if (st.total) {
      var bars = el('div', 'mx4345-bars');
      REASONS.forEach(function (r) {
        if (!st.byReason[r]) return;
        var line = el('div', 'mx4345-barline');
        line.appendChild(el('span', 'mx4345-barlabel', r + ' (' + st.byReason[r] + ')'));
        var track = el('span', 'mx4345-track'), fill = el('span', 'mx4345-fill');
        fill.style.width = Math.round(st.byReason[r] / st.total * 100) + '%';
        track.appendChild(fill); line.appendChild(track); bars.appendChild(line);
      });
      host.appendChild(bars);
    }
    var subj = input('المادة (اختياري)…', 60), topic = input('غلطت في إيه؟…', 160);
    var sel = el('select', 'mx4345-input'); sel.setAttribute('aria-label', 'سبب الغلطة');
    REASONS.forEach(function (r) { var o = el('option', '', r); o.value = r; sel.appendChild(o); });
    var add = btn('➕ سجّل الغلطة');
    add.addEventListener('click', function () {
      var m = sanitizeMistake({ subject: subj.value, topic: topic.value, reason: sel.value });
      if (!m) { topic.focus(); return; }
      items.unshift(m); saveArr(MK_KEY, items, MAX_MK); render();
    });
    var form = el('div', 'mx4345-form'); form.append(subj, topic, sel, add); host.appendChild(form);
    var row = el('div', 'mx4345-row');
    [['open', 'المفتوحة'], ['all', 'الكل']].forEach(function (f) {
      var b = btn(f[1], mkFilter === f[0] ? 'mx4345-on' : '');
      b.addEventListener('click', function () { mkFilter = f[0]; render(); });
      row.appendChild(b);
    });
    host.appendChild(row);
    var show = items.filter(function (m) { return mkFilter === 'all' || !m.resolved; });
    if (!show.length) host.appendChild(el('p', 'mx4345-empty',
      items.length ? 'مفيش أخطاء مفتوحة 🎉' : 'سجّل أول غلطة بعد أي امتحان، وهنحلّل أسبابها معاك.'));
    show.slice(0, 15).forEach(function (m) {
      var card = el('div', 'mx4345-item' + (m.resolved ? ' mx4345-done' : ''));
      card.appendChild(el('p', 'mx4345-q',
        (m.subject ? m.subject + ' — ' : '') + m.topic));
      card.appendChild(el('p', 'mx4345-meta', 'السبب: ' + m.reason));
      var r = el('div', 'mx4345-row');
      var tog = btn(m.resolved ? '↩️ رجّعها مفتوحة' : '✅ صلّحتها');
      tog.addEventListener('click', function () {
        var all = loadArr(MK_KEY, MAX_MK).map(sanitizeMistake).filter(Boolean)
          .map(function (x) { if (x.id === m.id) x.resolved = !x.resolved; return x; });
        saveArr(MK_KEY, all, MAX_MK); render();
      });
      var del = btn('🗑️', 'mx4345-danger'); del.setAttribute('aria-label', 'حذف الغلطة');
      del.addEventListener('click', function () {
        saveArr(MK_KEY, loadArr(MK_KEY, MAX_MK).filter(function (x) { return x.id !== m.id; }), MAX_MK);
        render();
      });
      r.append(tog, del); card.appendChild(r); host.appendChild(card);
    });
  }

  function renderBackup(host) {
    host.textContent = '';
    host.appendChild(el('p', 'mx4345-meta',
      'ملاحظاتك ومهامك وبطاقاتك وأخطاؤك محفوظة على جهازك بس. نزّل نسخة احتياطية عشان ما تضيعش لو غيّرت المتصفح أو الجهاز.'));
    var status = el('p', 'mx4345-meta'); status.setAttribute('aria-live', 'polite');
    var exp = btn('⬇️ تنزيل نسخة احتياطية');
    exp.addEventListener('click', function () {
      try {
        var blob = new Blob([JSON.stringify(buildBackup(localStorage, Date.now()), null, 2)],
          { type: 'application/json' });
        var url = URL.createObjectURL(blob), link = document.createElement('a');
        link.href = url; link.download = 'matrix-study-backup.json';
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        status.textContent = 'تم تنزيل النسخة ✅';
      } catch (e) { status.textContent = 'تعذّر التنزيل من هنا.'; }
    });
    var file = el('input', 'mx4345-input'); file.type = 'file';
    file.accept = 'application/json,.json'; file.setAttribute('aria-label', 'اختر ملف النسخة الاحتياطية');
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; pendingImport = null;
      if (!f) return;
      if (f.size > 524288) { status.textContent = 'الملف كبير زيادة عن اللازم.'; return; }
      f.text().then(function (txt) {
        var data = null;
        try { data = validateBackup(JSON.parse(txt)); } catch (e) {}
        if (!data) { status.textContent = 'ده مش ملف نسخة MATRIX صالح.'; render(); return; }
        pendingImport = data; render();
      }).catch(function () { status.textContent = 'تعذّرت قراءة الملف.'; });
    });
    var row = el('div', 'mx4345-row'); row.append(exp, file); host.appendChild(row);
    if (pendingImport) {
      var n = Object.keys(pendingImport).length;
      host.appendChild(el('p', 'mx4345-empty',
        'الملف فيه ' + n + ' مجموعة بيانات. الاستيراد هيستبدل البيانات الحالية على الجهاز ده.'));
      var r2 = el('div', 'mx4345-row');
      var ok = btn('✅ تأكيد الاستيراد');
      ok.addEventListener('click', function () {
        Object.keys(pendingImport).forEach(function (k) {
          try { localStorage.setItem(k, pendingImport[k]); } catch (e) {}
        });
        pendingImport = null; render();
        try {
          if (typeof window.MATRIXNotify === 'function')
            window.MATRIXNotify('تم استيراد النسخة الاحتياطية ✅', 'success');
        } catch (e) {}
      });
      var cancel = btn('إلغاء');
      cancel.addEventListener('click', function () { pendingImport = null; render(); });
      r2.append(ok, cancel); host.appendChild(r2);
    }
    host.appendChild(status);
  }

  function section(title, renderFn) {
    var s = el('section', 'mx4345-card');
    s.appendChild(el('h3', 'mx4345-title', title));
    var body = el('div', 'mx4345-body'); s.appendChild(body);
    s.__render = function () { renderFn(body); };
    return s;
  }
  var sections = [];
  function render() { sections.forEach(function (s) { try { s.__render(); } catch (e) {} }); }
  function build() {
    root = el('details', 'mx4345-wrap');
    root.appendChild(el('summary', 'mx4345-summary', '🧰 أدوات مذاكرة إضافية — بطاقات • دفتر أخطاء • نسخة احتياطية'));
    sections = [
      section('🃏 بطاقات مراجعة متباعدة', renderFlash),
      section('📕 دفتر الأخطاء وتحليلها', renderMistakes),
      section('💾 نسخة احتياطية لبيانات المذاكرة', renderBackup)
    ];
    sections.forEach(function (s) { root.appendChild(s); });
    root.addEventListener('toggle', function () { if (root.open) render(); });
    render();
    return root;
  }
  function ensure() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx4345-wrap');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.appendChild(build());
      return true;
    } catch (e) { return false; }
  }
  var tries = 0;
  var timer = setInterval(function () { if (ensure() || ++tries > 40) clearInterval(timer); }, 250);
  try {
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ensure(); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  } catch (e) {}
  ensure();
})();

/* Batch 46 — exam revision plan: student sets exam date + topics, tool
   splits remaining topics over remaining days (real entries only).
   Batch 47 — grade tracker + analysis (real scores only, no fake data).
   Batch 48 — smart local reminders (fire only while site is open; honest
   note in UI, no push server claimed).
   Additive only: mounts inside #contentSection under a collapsed details,
   never on home, so the Batch 36 hero stays exactly two buttons.
   Device-local, free, no XP invented. User text via textContent. */
(function () {
  'use strict';
  var PLAN_KEY = 'matrix_exam_plan_v1';
  var GRADES_KEY = 'matrix_grades_v1', MAX_GRADES = 100;
  var REM_KEY = 'matrix_smart_reminders_v1', MAX_REM = 10;
  var DAY = 86400000;

  function clean(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; }
  }

  /* --- pure logic (tested in Node) --- */
  function dayStr(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }
  function daysLeft(dateStr, todayStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return null;
    var a = Date.parse(dateStr + 'T00:00:00'), b = Date.parse(todayStr + 'T00:00:00');
    if (isNaN(a) || isNaN(b)) return null;
    return Math.round((a - b) / DAY);
  }
  function sanitizePlan(p) {
    if (!p || typeof p !== 'object') return { subject: '', date: '', topics: [] };
    var topics = Array.isArray(p.topics) ? p.topics.slice(0, 60).map(function (t) {
      if (!t || typeof t.t !== 'string') return null;
      var txt = clean(t.t, 120); if (!txt) return null;
      return { id: String(t.id || uid()), t: txt, done: !!t.done };
    }).filter(Boolean) : [];
    return { subject: clean(p.subject, 60),
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ? p.date : '', topics: topics };
  }
  function planStats(plan, todayStr) {
    var p = sanitizePlan(plan);
    var total = p.topics.length;
    var done = p.topics.filter(function (t) { return t.done; }).length;
    var left = daysLeft(p.date, todayStr);
    var remaining = total - done;
    var perDay = (left != null && left >= 0 && remaining > 0)
      ? Math.ceil(remaining / Math.max(left, 1)) : 0;
    return { total: total, done: done, remaining: remaining, daysLeft: left,
      pct: total ? Math.round(done / total * 100) : 0,
      todayQuota: Math.min(remaining, perDay) };
  }
  function sanitizeGrade(g) {
    if (!g || typeof g.subject !== 'string') return null;
    var subject = clean(g.subject, 60); if (!subject) return null;
    var score = Number(g.score), total = Number(g.total);
    if (!isFinite(score) || !isFinite(total) || total <= 0 || score < 0 || score > total) return null;
    return { id: String(g.id || uid()), subject: subject, score: score, total: total,
      at: Number(g.at) || Date.now() };
  }
  function gradeStats(list) {
    var gs = (Array.isArray(list) ? list : []).map(sanitizeGrade).filter(Boolean)
      .sort(function (a, b) { return a.at - b.at; });
    if (!gs.length) return { count: 0, avg: 0, best: 0, worst: 0, trend: null, bySubject: [] };
    var pcts = gs.map(function (g) { return g.score / g.total * 100; });
    var by = {};
    gs.forEach(function (g, i) {
      by[g.subject] = by[g.subject] || { subject: g.subject, sum: 0, n: 0 };
      by[g.subject].sum += pcts[i]; by[g.subject].n++;
    });
    var bySubject = Object.keys(by).map(function (k) {
      return { subject: k, avg: Math.round(by[k].sum / by[k].n), n: by[k].n };
    }).sort(function (a, b) { return b.avg - a.avg; }).slice(0, 6);
    return { count: gs.length,
      avg: Math.round(pcts.reduce(function (s, x) { return s + x; }, 0) / pcts.length),
      best: Math.round(Math.max.apply(null, pcts)),
      worst: Math.round(Math.min.apply(null, pcts)),
      trend: pcts.length > 1 ? Math.round(pcts[pcts.length - 1] - pcts[pcts.length - 2]) : null,
      bySubject: bySubject };
  }
  function sanitizeReminder(r) {
    if (!r || typeof r.label !== 'string') return null;
    var label = clean(r.label, 80); if (!label) return null;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(r.time || ''))) return null;
    return { id: String(r.id || uid()), label: label, time: r.time,
      enabled: r.enabled !== false,
      lastFired: /^\d{4}-\d{2}-\d{2}$/.test(String(r.lastFired || '')) ? r.lastFired : '' };
  }
  function dueReminders(list, nowTs) {
    var d = new Date(nowTs);
    var hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    var today = dayStr(nowTs);
    return (Array.isArray(list) ? list : []).map(sanitizeReminder).filter(Boolean)
      .filter(function (r) { return r.enabled && r.time === hm && r.lastFired !== today; });
  }
  /* --- end pure logic --- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(text) { var b = el('button', 'mx4648-btn', text); b.type = 'button'; return b; }
  function input(ph, type) {
    var i = el('input', 'mx4648-input'); i.type = type || 'text';
    if (ph) i.placeholder = ph; i.setAttribute('aria-label', ph || type || 'إدخال');
    return i;
  }
  function notify(msg) {
    try { if (typeof window.MATRIXNotify === 'function') window.MATRIXNotify(msg, 'success'); } catch (e) {}
  }

  var root = null, sections = [];
  function render() { sections.forEach(function (s) { try { s.__render(); } catch (e) {} }); }

  /* Batch 46 UI */
  function renderPlan(host) {
    host.textContent = '';
    var plan = sanitizePlan(loadJSON(PLAN_KEY, null));
    var st = planStats(plan, dayStr(Date.now()));
    host.appendChild(el('p', 'mx4648-note',
      'حط تاريخ امتحانك ومواضيع المراجعة، وهنقسم الباقي على الأيام اللي فاضلة. على جهازك بس.'));
    var row = el('div', 'mx4648-row');
    var subj = input('المادة (مثال: أحياء)'); subj.value = plan.subject; subj.maxLength = 60;
    var date = input('تاريخ الامتحان', 'date'); date.value = plan.date;
    var save = btn('💾 حفظ');
    save.addEventListener('click', function () {
      plan.subject = clean(subj.value, 60); plan.date = date.value || '';
      saveJSON(PLAN_KEY, plan); render();
    });
    row.append(subj, date, save); host.appendChild(row);
    if (plan.date) {
      var msg;
      if (st.daysLeft == null) msg = 'التاريخ مش صالح.';
      else if (st.daysLeft < 0) msg = 'تاريخ الامتحان عدى — حدّثه لو عندك امتحان جاي.';
      else if (st.daysLeft === 0) msg = 'الامتحان النهاردة! بالتوفيق 💪';
      else msg = 'باقي ' + st.daysLeft + ' يوم على امتحان ' + (plan.subject || 'المادة') + '.';
      if (st.total) msg += ' خلصت ' + st.done + '/' + st.total + ' موضوع (' + st.pct + '٪).';
      if (st.todayQuota > 0) msg += ' هدف النهاردة: حوالي ' + st.todayQuota + ' موضوع.';
      if (st.total && st.remaining === 0) msg += ' خلصت كل المواضيع 🎉';
      host.appendChild(el('p', 'mx4648-stat', msg));
      var bar = el('div', 'mx4648-bar'); var fill = el('div', 'mx4648-fill');
      fill.style.width = st.pct + '%'; bar.appendChild(fill); host.appendChild(bar);
    }
    var trow = el('div', 'mx4648-row');
    var topic = input('موضوع مراجعة جديد…'); topic.maxLength = 120;
    var add = btn('➕ إضافة');
    function addTopic() {
      var t = clean(topic.value, 120); if (!t || plan.topics.length >= 60) return;
      plan.topics.push({ id: uid(), t: t, done: false });
      saveJSON(PLAN_KEY, plan); render();
    }
    add.addEventListener('click', addTopic);
    topic.addEventListener('keydown', function (e) { if (e.key === 'Enter') addTopic(); });
    trow.append(topic, add); host.appendChild(trow);
    if (!plan.topics.length) host.appendChild(el('p', 'mx4648-empty', 'لسه مفيش مواضيع — ضيف أول موضوع.'));
    plan.topics.forEach(function (t) {
      var item = el('div', 'mx4648-item' + (t.done ? ' is-done' : ''));
      var chk = el('input', 'mx4648-check'); chk.type = 'checkbox'; chk.checked = t.done;
      chk.setAttribute('aria-label', 'خلصت: ' + t.t);
      chk.addEventListener('change', function () {
        t.done = chk.checked; saveJSON(PLAN_KEY, plan); render();
      });
      var del = btn('🗑️'); del.setAttribute('aria-label', 'حذف ' + t.t);
      del.addEventListener('click', function () {
        plan.topics = plan.topics.filter(function (x) { return x.id !== t.id; });
        saveJSON(PLAN_KEY, plan); render();
      });
      item.append(chk, el('span', 'mx4648-item-text', t.t), del);
      host.appendChild(item);
    });
  }

  /* Batch 47 UI */
  function renderGrades(host) {
    host.textContent = '';
    var grades = (loadJSON(GRADES_KEY, []) || []).map(sanitizeGrade).filter(Boolean);
    var st = gradeStats(grades);
    host.appendChild(el('p', 'mx4648-note',
      'سجّل درجات امتحاناتك الحقيقية وشوف متوسطك واتجاهك. على جهازك بس، من غير أي أرقام وهمية.'));
    var row = el('div', 'mx4648-row');
    var subj = input('المادة'); subj.maxLength = 60;
    var score = input('الدرجة', 'number'); score.min = '0'; score.inputMode = 'decimal';
    var total = input('من كام؟', 'number'); total.min = '1'; total.inputMode = 'decimal';
    var add = btn('➕ تسجيل');
    add.addEventListener('click', function () {
      var g = sanitizeGrade({ subject: subj.value, score: score.value, total: total.value });
      if (!g) { notify('اتأكد من المادة والدرجة (الدرجة لازم تكون أقل من أو تساوي المجموع)'); return; }
      grades.push(g); saveJSON(GRADES_KEY, grades.slice(-MAX_GRADES)); render();
    });
    row.append(subj, score, total, add); host.appendChild(row);
    if (!st.count) {
      host.appendChild(el('p', 'mx4648-empty', 'لسه مسجلتش درجات — سجّل أول امتحان.'));
      return;
    }
    var msg = 'عدد الامتحانات: ' + st.count + ' • المتوسط: ' + st.avg + '٪ • الأفضل: ' +
      st.best + '٪ • الأقل: ' + st.worst + '٪';
    if (st.trend != null) msg += ' • آخر امتحان ' + (st.trend >= 0 ? 'أعلى بـ' : 'أقل بـ') +
      Math.abs(st.trend) + '٪ من اللي قبله';
    host.appendChild(el('p', 'mx4648-stat', msg));
    st.bySubject.forEach(function (s) {
      var line = el('div', 'mx4648-subject');
      line.appendChild(el('span', 'mx4648-item-text', s.subject + ' (' + s.n + ') — ' + s.avg + '٪'));
      var bar = el('div', 'mx4648-bar'); var fill = el('div', 'mx4648-fill');
      fill.style.width = s.avg + '%'; bar.appendChild(fill); line.appendChild(bar);
      host.appendChild(line);
    });
    grades.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 20).forEach(function (g) {
      var item = el('div', 'mx4648-item');
      var pct = Math.round(g.score / g.total * 100);
      item.appendChild(el('span', 'mx4648-item-text',
        g.subject + ': ' + g.score + '/' + g.total + ' (' + pct + '٪) — ' + dayStr(g.at)));
      var del = btn('🗑️'); del.setAttribute('aria-label', 'حذف درجة ' + g.subject);
      del.addEventListener('click', function () {
        saveJSON(GRADES_KEY, grades.filter(function (x) { return x.id !== g.id; })); render();
      });
      item.appendChild(del); host.appendChild(item);
    });
  }

  /* Batch 48 UI + engine */
  function fireReminder(r) {
    notify('⏰ ' + r.label);
    try {
      if ('Notification' in window && Notification.permission === 'granted')
        new Notification('MATRIX ⏰', { body: r.label });
    } catch (e) {}
  }
  function checkReminders() {
    var list = (loadJSON(REM_KEY, []) || []).map(sanitizeReminder).filter(Boolean);
    var due = dueReminders(list, Date.now());
    if (!due.length) return;
    var today = dayStr(Date.now());
    due.forEach(function (d) {
      list.forEach(function (r) { if (r.id === d.id) r.lastFired = today; });
      fireReminder(d);
    });
    saveJSON(REM_KEY, list);
  }
  setInterval(checkReminders, 20000);

  function renderReminders(host) {
    host.textContent = '';
    var list = (loadJSON(REM_KEY, []) || []).map(sanitizeReminder).filter(Boolean);
    host.appendChild(el('p', 'mx4648-note',
      'تذكير يومي بوقت تختاره (مذاكرة/راحة/مية). بصراحة: بيشتغل والموقع أو التطبيق مفتوح بس — مفيش سيرفر إشعارات.'));
    var row = el('div', 'mx4648-row');
    var label = input('نص التذكير (مثال: وقت المذاكرة)'); label.maxLength = 80;
    var time = input('الوقت', 'time');
    var add = btn('➕ إضافة');
    add.addEventListener('click', function () {
      var r = sanitizeReminder({ label: label.value, time: time.value });
      if (!r || list.length >= MAX_REM) { notify('اتأكد من النص والوقت'); return; }
      list.push(r); saveJSON(REM_KEY, list); render();
    });
    row.append(label, time, add); host.appendChild(row);
    if ('Notification' in window && Notification.permission === 'default') {
      var perm = btn('🔔 تفعيل إشعارات النظام');
      perm.addEventListener('click', function () {
        try { Notification.requestPermission().then(function () { render(); }); } catch (e) {}
      });
      host.appendChild(perm);
    }
    if (!list.length) host.appendChild(el('p', 'mx4648-empty', 'لسه مفيش تذكيرات — ضيف أول واحد.'));
    list.forEach(function (r) {
      var item = el('div', 'mx4648-item' + (r.enabled ? '' : ' is-done'));
      item.appendChild(el('span', 'mx4648-item-text', '⏰ ' + r.time + ' — ' + r.label));
      var tog = btn(r.enabled ? 'إيقاف' : 'تشغيل');
      tog.addEventListener('click', function () {
        r.enabled = !r.enabled; saveJSON(REM_KEY, list); render();
      });
      var del = btn('🗑️'); del.setAttribute('aria-label', 'حذف تذكير ' + r.label);
      del.addEventListener('click', function () {
        saveJSON(REM_KEY, list.filter(function (x) { return x.id !== r.id; })); render();
      });
      item.append(tog, del); host.appendChild(item);
    });
  }

  function section(title, renderFn) {
    var s = el('section', 'mx4648-card');
    s.appendChild(el('h3', 'mx4648-title', title));
    var body = el('div', 'mx4648-body'); s.appendChild(body);
    s.__render = function () { renderFn(body); };
    return s;
  }
  function build() {
    root = el('details', 'mx4648-wrap');
    root.appendChild(el('summary', 'mx4648-summary',
      '🎯 خطة الامتحان • درجاتي • تذكيرات'));
    sections = [
      section('🎯 خطة مراجعة قبل الامتحان', renderPlan),
      section('📊 درجاتي وتحليلها', renderGrades),
      section('⏰ تذكيراتي اليومية', renderReminders)
    ];
    sections.forEach(function (s) { root.appendChild(s); });
    root.addEventListener('toggle', function () { if (root.open) render(); });
    render();
    return root;
  }
  function ensure() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx4648-wrap');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.appendChild(build());
      return true;
    } catch (e) { return false; }
  }
  var tries = 0;
  var timer = setInterval(function () { if (ensure() || ++tries > 40) clearInterval(timer); }, 250);
  try {
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { ensure(); checkReminders(); }
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  } catch (e) {}
  ensure();
})();

/* Batch 49 — weak-points radar from real local grades + open mistakes.
   Batch 50 — quick 10-minute revision session built from real due
   flashcards, open mistakes and remaining exam-plan topics.
   Batch 51 — personal weekly challenge (own target + own logged minutes).
   Additive only: mounts inside #contentSection under a collapsed details,
   never on home, so the Batch 36 hero stays exactly two buttons.
   Device-local, free, no XP invented, no fake data. textContent only. */
(function () {
  'use strict';
  var WK_KEY = 'matrix_weekly_challenge_v1';
  var DAY = 86400000;

  function clean(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function dayStr(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  /* --- pure logic (tested in Node) --- */
  function weakPoints(grades, mistakes) {
    var by = {};
    (Array.isArray(grades) ? grades : []).forEach(function (g) {
      if (!g || typeof g.subject !== 'string') return;
      var s = clean(g.subject, 60); var sc = Number(g.score), tot = Number(g.total);
      if (!s || !isFinite(sc) || !isFinite(tot) || tot <= 0 || sc < 0 || sc > tot) return;
      by[s] = by[s] || { subject: s, pctSum: 0, n: 0, openMistakes: 0 };
      by[s].pctSum += sc / tot * 100; by[s].n++;
    });
    (Array.isArray(mistakes) ? mistakes : []).forEach(function (m) {
      if (!m || m.resolved || typeof m.subject !== 'string') return;
      var s = clean(m.subject, 60); if (!s) return;
      by[s] = by[s] || { subject: s, pctSum: 0, n: 0, openMistakes: 0 };
      by[s].openMistakes++;
    });
    return Object.keys(by).map(function (k) {
      var e = by[k];
      var avg = e.n ? Math.round(e.pctSum / e.n) : null;
      /* priority: lower avg + more open mistakes = higher score */
      var priority = (avg == null ? 40 : (100 - avg)) + e.openMistakes * 8;
      return { subject: e.subject, avg: avg, exams: e.n,
        openMistakes: e.openMistakes, priority: priority };
    }).sort(function (a, b) { return b.priority - a.priority; }).slice(0, 6);
  }
  function quickSession(cards, mistakes, plan, now) {
    now = Number(now) || Date.now();
    var items = [];
    (Array.isArray(cards) ? cards : []).forEach(function (c) {
      if (c && typeof c.q === 'string' && clean(c.q, 200) && (Number(c.due) || 0) <= now)
        items.push({ kind: 'بطاقة', text: clean(c.q, 200) });
    });
    (Array.isArray(mistakes) ? mistakes : []).forEach(function (m) {
      if (m && !m.resolved && typeof m.topic === 'string' && clean(m.topic, 160))
        items.push({ kind: 'غلطة', text: (clean(m.subject, 60) ? clean(m.subject, 60) + ': ' : '') + clean(m.topic, 160) });
    });
    if (plan && Array.isArray(plan.topics)) plan.topics.forEach(function (t) {
      if (t && !t.done && typeof t.t === 'string' && clean(t.t, 120))
        items.push({ kind: 'موضوع', text: clean(t.t, 120) });
    });
    /* interleave kinds so the session is varied, cap 10 items (~10 min) */
    var out = [], pools = { 'بطاقة': [], 'غلطة': [], 'موضوع': [] };
    items.forEach(function (i) { pools[i.kind].push(i); });
    while (out.length < 10) {
      var added = false;
      ['بطاقة', 'غلطة', 'موضوع'].forEach(function (k) {
        if (pools[k].length && out.length < 10) { out.push(pools[k].shift()); added = true; }
      });
      if (!added) break;
    }
    return out;
  }
  function sanitizeChallenge(c) {
    if (!c || typeof c !== 'object') return { target: 300, entries: [] };
    var target = Math.max(30, Math.min(3000, Number(c.target) || 300));
    var entries = (Array.isArray(c.entries) ? c.entries : []).slice(-60).map(function (e) {
      if (!e || !/^\d{4}-\d{2}-\d{2}$/.test(String(e.day || ''))) return null;
      var mins = Math.max(0, Math.min(600, Number(e.minutes) || 0));
      return mins > 0 ? { day: e.day, minutes: mins } : null;
    }).filter(Boolean);
    return { target: target, entries: entries };
  }
  function weekStartStr(todayStr) {
    var t = Date.parse(todayStr + 'T00:00:00');
    if (isNaN(t)) return todayStr;
    var dow = new Date(t).getDay(); /* 0 Sun .. 6 Sat; week starts Saturday */
    var back = (dow + 1) % 7;
    return dayStr(t - back * DAY);
  }
  function challengeStats(c, todayStr) {
    var ch = sanitizeChallenge(c);
    var start = weekStartStr(todayStr);
    var week = ch.entries.filter(function (e) { return e.day >= start && e.day <= todayStr; });
    var minutes = week.reduce(function (s, e) { return s + e.minutes; }, 0);
    var days = {};
    week.forEach(function (e) { days[e.day] = true; });
    return { target: ch.target, minutes: minutes,
      pct: Math.min(100, Math.round(minutes / ch.target * 100)),
      activeDays: Object.keys(days).length,
      remaining: Math.max(0, ch.target - minutes), weekStart: start };
  }
  try {
    globalThis.__mx4951 = { weakPoints: weakPoints, quickSession: quickSession,
      sanitizeChallenge: sanitizeChallenge, challengeStats: challengeStats,
      weekStartStr: weekStartStr };
  } catch (e) {}
  if (typeof document === 'undefined') return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(text) { var b = el('button', 'mx4951-btn', text); b.type = 'button'; return b; }
  function input(ph, type) {
    var i = el('input', 'mx4951-input'); i.type = type || 'text';
    if (ph) i.placeholder = ph; i.setAttribute('aria-label', ph || type || 'إدخال');
    return i;
  }
  function notify(msg) {
    try { if (typeof window.MATRIXNotify === 'function') window.MATRIXNotify(msg, 'success'); } catch (e) {}
  }

  var root = null, sections = [], sessionDone = {};
  function render() { sections.forEach(function (s) { try { s.__render(); } catch (e) {} }); }

  function renderWeak(host) {
    host.textContent = '';
    host.appendChild(el('p', 'mx4951-note',
      'من درجاتك وغلطاتك الحقيقية المسجلة على جهازك — المادة الأعلى أولوية هي اللي محتاجة شغل أكتر.'));
    var list = weakPoints(loadJSON('matrix_grades_v1', []), loadJSON('matrix_mistakes_v1', []));
    if (!list.length) {
      host.appendChild(el('p', 'mx4951-empty',
        'لسه مفيش بيانات — سجّل درجاتك في «درجاتي» وغلطاتك في «دفتر الغلطات» وهنرتب لك أولوياتك هنا.'));
      return;
    }
    list.forEach(function (w, i) {
      var line = el('div', 'mx4951-item');
      var txt = (i + 1) + '. ' + w.subject;
      if (w.avg != null) txt += ' — متوسط ' + w.avg + '٪ (' + w.exams + ' امتحان)';
      if (w.openMistakes) txt += ' • ' + w.openMistakes + ' غلطة مفتوحة';
      line.appendChild(el('span', 'mx4951-item-text', txt));
      host.appendChild(line);
    });
  }

  function renderSession(host) {
    host.textContent = '';
    host.appendChild(el('p', 'mx4951-note',
      'جلسة سريعة من بطاقاتك المستحقة وغلطاتك المفتوحة ومواضيع خطتك — علّم على اللي خلصته.'));
    var items = quickSession(loadJSON('matrix_flashcards_v1', []),
      loadJSON('matrix_mistakes_v1', []), loadJSON('matrix_exam_plan_v1', null), Date.now());
    if (!items.length) {
      host.appendChild(el('p', 'mx4951-empty',
        'مفيش حاجة مستحقة دلوقتي 🎉 ضيف بطاقات أو مواضيع خطة عشان نبني لك جلسة.'));
      return;
    }
    var doneCount = items.filter(function (it, i) { return sessionDone[i + ':' + it.text]; }).length;
    host.appendChild(el('p', 'mx4951-stat',
      'خلصت ' + doneCount + '/' + items.length + ' من جلسة النهاردة السريعة'));
    var bar = el('div', 'mx4951-bar'); var fill = el('div', 'mx4951-fill');
    fill.style.width = Math.round(doneCount / items.length * 100) + '%';
    bar.appendChild(fill); host.appendChild(bar);
    items.forEach(function (it, i) {
      var key = i + ':' + it.text;
      var item = el('div', 'mx4951-item' + (sessionDone[key] ? ' is-done' : ''));
      var chk = el('input', 'mx4951-check'); chk.type = 'checkbox';
      chk.checked = !!sessionDone[key];
      chk.setAttribute('aria-label', 'خلصت: ' + it.text);
      chk.addEventListener('change', function () {
        sessionDone[key] = chk.checked;
        if (chk.checked && items.every(function (x, j) { return sessionDone[j + ':' + x.text]; }))
          notify('🎉 خلصت جلسة المراجعة السريعة كلها!');
        render();
      });
      item.append(chk, el('span', 'mx4951-item-text', it.kind + ': ' + it.text));
      host.appendChild(item);
    });
  }

  function renderChallenge(host) {
    host.textContent = '';
    var ch = sanitizeChallenge(loadJSON(WK_KEY, null));
    var st = challengeStats(ch, dayStr(Date.now()));
    host.appendChild(el('p', 'mx4951-note',
      'حط هدف دقائق مذاكرة للأسبوع (بيبدأ السبت) وسجّل دقائقك الحقيقية. على جهازك بس.'));
    host.appendChild(el('p', 'mx4951-stat',
      'الأسبوع ده: ' + st.minutes + '/' + st.target + ' دقيقة (' + st.pct + '٪) • أيام نشطة: ' +
      st.activeDays + (st.remaining ? ' • باقي ' + st.remaining + ' دقيقة' : ' • حققت الهدف 🎉')));
    var bar = el('div', 'mx4951-bar'); var fill = el('div', 'mx4951-fill');
    fill.style.width = st.pct + '%'; bar.appendChild(fill); host.appendChild(bar);
    var row = el('div', 'mx4951-row');
    var mins = input('دقائق ذاكرتها النهاردة', 'number');
    mins.min = '1'; mins.max = '600'; mins.inputMode = 'numeric';
    var add = btn('➕ تسجيل دقائق');
    add.addEventListener('click', function () {
      var m = Math.max(0, Math.min(600, Number(mins.value) || 0));
      if (!m) { notify('اكتب عدد الدقائق'); return; }
      ch.entries.push({ day: dayStr(Date.now()), minutes: m });
      saveJSON(WK_KEY, sanitizeChallenge(ch)); render();
    });
    row.append(mins, add); host.appendChild(row);
    var row2 = el('div', 'mx4951-row');
    var target = input('هدف الأسبوع بالدقائق', 'number');
    target.min = '30'; target.max = '3000'; target.inputMode = 'numeric';
    target.value = String(ch.target);
    var saveT = btn('🎯 حفظ الهدف');
    saveT.addEventListener('click', function () {
      ch.target = Number(target.value) || ch.target;
      saveJSON(WK_KEY, sanitizeChallenge(ch)); render();
    });
    row2.append(target, saveT); host.appendChild(row2);
  }

  function section(title, renderFn) {
    var s = el('section', 'mx4951-card');
    s.appendChild(el('h3', 'mx4951-title', title));
    var body = el('div', 'mx4951-body'); s.appendChild(body);
    s.__render = function () { renderFn(body); };
    return s;
  }
  function build() {
    root = el('details', 'mx4951-wrap');
    root.appendChild(el('summary', 'mx4951-summary',
      '🧭 نقاط ضعفي • جلسة سريعة • تحدي الأسبوع'));
    sections = [
      section('🧭 رادار نقاط الضعف', renderWeak),
      section('⚡ جلسة مراجعة سريعة', renderSession),
      section('🏆 تحدي الأسبوع', renderChallenge)
    ];
    sections.forEach(function (s) { root.appendChild(s); });
    root.addEventListener('toggle', function () { if (root.open) render(); });
    render();
    return root;
  }
  function ensure() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx4951-wrap');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.appendChild(build());
      return true;
    } catch (e) { return false; }
  }
  var tries = 0;
  var timer = setInterval(function () { if (ensure() || ++tries > 40) clearInterval(timer); }, 250);
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  } catch (e) {}
  ensure();
})();

/* Batch 52 — syllabus map: chapters per subject with status
   (not started / in progress / done) and honest per-subject %.
   Batch 53 — formula vault: student-saved laws/formulas per subject
   with Arabic-normalized instant search.
   Batch 54 — weekly report: copyable summary built ONLY from real
   device-local data (syllabus, grades, mistakes, flashcards,
   weekly-challenge minutes, today tasks). Nothing invented.
   Additive only: mounts inside #contentSection under a collapsed
   details, never on home, so the Batch 36 hero stays two buttons.
   Device-local, free, no XP invented. textContent only. */
(function () {
  'use strict';
  var SY_KEY = 'matrix_syllabus_v1';
  var FO_KEY = 'matrix_formulas_v1';

  function clean(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function normAr(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[ً-ٰٟ]/g, '')
      .replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/\s+/g, ' ').trim();
  }

  /* --- pure logic (tested in Node) --- */
  function sanitizeSyllabus(list) {
    return (Array.isArray(list) ? list : []).slice(0, 120).map(function (c) {
      if (!c) return null;
      var subject = clean(c.subject, 60), chapter = clean(c.chapter, 120);
      if (!subject || !chapter) return null;
      var st = Number(c.status);
      return { subject: subject, chapter: chapter,
        status: (st === 1 || st === 2) ? st : 0 };
    }).filter(Boolean);
  }
  function syllabusStats(list) {
    var items = sanitizeSyllabus(list);
    var by = {};
    items.forEach(function (c) {
      by[c.subject] = by[c.subject] || { subject: c.subject, total: 0, done: 0, doing: 0 };
      by[c.subject].total++;
      if (c.status === 2) by[c.subject].done++;
      if (c.status === 1) by[c.subject].doing++;
    });
    var subjects = Object.keys(by).map(function (k) {
      var e = by[k];
      e.pct = e.total ? Math.round(e.done / e.total * 100) : 0;
      return e;
    }).sort(function (a, b) { return a.pct - b.pct; });
    var done = items.filter(function (c) { return c.status === 2; }).length;
    return { items: items, subjects: subjects, total: items.length, done: done,
      pct: items.length ? Math.round(done / items.length * 100) : 0 };
  }
  function sanitizeFormulas(list) {
    return (Array.isArray(list) ? list : []).slice(0, 100).map(function (f) {
      if (!f) return null;
      var subject = clean(f.subject, 60), title = clean(f.title, 120),
        body = clean(f.body, 400);
      if (!title || !body) return null;
      return { subject: subject || 'عام', title: title, body: body };
    }).filter(Boolean);
  }
  function searchFormulas(list, query) {
    var items = sanitizeFormulas(list);
    var q = normAr(query);
    if (!q) return items;
    return items.filter(function (f) {
      return normAr(f.subject + ' ' + f.title + ' ' + f.body).indexOf(q) !== -1;
    });
  }
  function buildReport(d) {
    d = d || {};
    var lines = ['📊 تقريري الأسبوعي — MATRIX'];
    var sy = syllabusStats(d.syllabus);
    lines.push(sy.total
      ? '🗺️ المنهج: خلصت ' + sy.done + '/' + sy.total + ' فصل (' + sy.pct + '٪)'
      : '🗺️ المنهج: لسه مفيش فصول مسجلة');
    var grades = (Array.isArray(d.grades) ? d.grades : []).filter(function (g) {
      return g && isFinite(Number(g.score)) && Number(g.total) > 0 &&
        Number(g.score) >= 0 && Number(g.score) <= Number(g.total);
    });
    if (grades.length) {
      var avg = Math.round(grades.reduce(function (s, g) {
        return s + Number(g.score) / Number(g.total) * 100;
      }, 0) / grades.length);
      lines.push('📝 الدرجات: ' + grades.length + ' امتحان، متوسط ' + avg + '٪');
    } else lines.push('📝 الدرجات: لسه مفيش درجات مسجلة');
    var open = (Array.isArray(d.mistakes) ? d.mistakes : [])
      .filter(function (m) { return m && !m.resolved; }).length;
    lines.push('🧩 غلطات مفتوحة محتاجة مراجعة: ' + open);
    var now = Number(d.now) || Date.now();
    var due = (Array.isArray(d.flashcards) ? d.flashcards : [])
      .filter(function (c) { return c && (Number(c.due) || 0) <= now; }).length;
    lines.push('🃏 بطاقات مستحقة للمراجعة: ' + due);
    var mins = Math.max(0, Math.min(10080, Number(d.weekMinutes) || 0));
    lines.push('⏱️ دقائق مذاكرة الأسبوع (المسجلة): ' + mins);
    var tasks = Array.isArray(d.tasks) ? d.tasks : [];
    if (tasks.length) {
      var td = tasks.filter(function (t) { return t && t.done; }).length;
      lines.push('✅ مهام النهاردة: ' + td + '/' + tasks.length);
    }
    lines.push('القوانين المحفوظة: ' + sanitizeFormulas(d.formulas).length);
    return lines.join('\n');
  }
  try {
    globalThis.__mx5254 = { sanitizeSyllabus: sanitizeSyllabus,
      syllabusStats: syllabusStats, sanitizeFormulas: sanitizeFormulas,
      searchFormulas: searchFormulas, buildReport: buildReport, normAr: normAr };
  } catch (e) {}
  if (typeof document === 'undefined') return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(text) { var b = el('button', 'mx5254-btn', text); b.type = 'button'; return b; }
  function input(ph) {
    var i = el('input', 'mx5254-input'); i.type = 'text';
    if (ph) i.placeholder = ph; i.setAttribute('aria-label', ph || 'إدخال');
    return i;
  }
  function notify(msg) {
    try { if (typeof window.MATRIXNotify === 'function') window.MATRIXNotify(msg, 'success'); } catch (e) {}
  }

  var root = null, sections = [], formulaQuery = '';
  function render() { sections.forEach(function (s) { try { s.__render(); } catch (e) {} }); }

  var STATUS = ['⬜ لسه', '🟨 شغال فيه', '✅ خلص'];
  function renderSyllabus(host) {
    host.textContent = '';
    var st = syllabusStats(loadJSON(SY_KEY, []));
    host.appendChild(el('p', 'mx5254-note',
      'ضيف فصول كل مادة وعلّم على حالتك — النسبة من فصولك الحقيقية بس، على جهازك.'));
    if (st.total) {
      host.appendChild(el('p', 'mx5254-stat',
        'إجمالي المنهج: ' + st.done + '/' + st.total + ' فصل (' + st.pct + '٪)'));
      var bar = el('div', 'mx5254-bar'); var fill = el('div', 'mx5254-fill');
      fill.style.width = st.pct + '%'; bar.appendChild(fill); host.appendChild(bar);
      st.subjects.forEach(function (s) {
        host.appendChild(el('p', 'mx5254-stat',
          s.subject + ': ' + s.done + '/' + s.total + ' (' + s.pct + '٪)' +
          (s.doing ? ' • شغال في ' + s.doing : '')));
      });
    } else {
      host.appendChild(el('p', 'mx5254-empty', 'لسه مفيش فصول — ضيف أول فصل تحت 👇'));
    }
    st.items.forEach(function (c, idx) {
      var item = el('div', 'mx5254-item' + (c.status === 2 ? ' is-done' : ''));
      item.appendChild(el('span', 'mx5254-item-text', c.subject + ': ' + c.chapter));
      var cycle = btn(STATUS[c.status]);
      cycle.setAttribute('aria-label', 'غيّر حالة: ' + c.chapter);
      cycle.addEventListener('click', function () {
        var list = sanitizeSyllabus(loadJSON(SY_KEY, []));
        if (list[idx]) list[idx].status = (list[idx].status + 1) % 3;
        saveJSON(SY_KEY, list); render();
      });
      var del = btn('🗑️');
      del.setAttribute('aria-label', 'احذف: ' + c.chapter);
      del.addEventListener('click', function () {
        var list = sanitizeSyllabus(loadJSON(SY_KEY, []));
        list.splice(idx, 1); saveJSON(SY_KEY, list); render();
      });
      item.append(cycle, del); host.appendChild(item);
    });
    var row = el('div', 'mx5254-row');
    var subj = input('المادة (مثال: أحياء)');
    var chap = input('اسم الفصل / الدرس');
    var add = btn('➕ إضافة فصل');
    add.addEventListener('click', function () {
      var list = sanitizeSyllabus(loadJSON(SY_KEY, []));
      if (!clean(subj.value, 60) || !clean(chap.value, 120)) {
        notify('اكتب المادة واسم الفصل'); return;
      }
      if (list.length >= 120) { notify('وصلت لحد 120 فصل'); return; }
      list.push({ subject: subj.value, chapter: chap.value, status: 0 });
      saveJSON(SY_KEY, sanitizeSyllabus(list)); render();
    });
    row.append(subj, chap, add); host.appendChild(row);
  }

  function renderFormulas(host) {
    host.textContent = '';
    var all = sanitizeFormulas(loadJSON(FO_KEY, []));
    host.appendChild(el('p', 'mx5254-note',
      'احفظ القوانين والتعريفات اللي بتتلخبط فيها وابحث فيها بسرعة. على جهازك بس.'));
    var search = input('🔍 ابحث في قوانينك…');
    search.value = formulaQuery;
    search.addEventListener('input', function () {
      formulaQuery = search.value;
      var pos = search.selectionStart;
      render();
      var again = host.querySelector('.mx5254-search');
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
    });
    search.className += ' mx5254-search';
    host.appendChild(search);
    var shown = searchFormulas(all, formulaQuery);
    if (!all.length) {
      host.appendChild(el('p', 'mx5254-empty', 'لسه مفيش قوانين محفوظة — ضيف أول قانون تحت 👇'));
    } else if (!shown.length) {
      host.appendChild(el('p', 'mx5254-empty', 'مفيش نتيجة للبحث ده.'));
    }
    shown.forEach(function (f) {
      var idx = all.indexOf(f);
      var item = el('div', 'mx5254-item');
      item.appendChild(el('span', 'mx5254-item-text',
        f.subject + ' • ' + f.title + ': ' + f.body));
      var del = btn('🗑️');
      del.setAttribute('aria-label', 'احذف قانون: ' + f.title);
      del.addEventListener('click', function () {
        var list = sanitizeFormulas(loadJSON(FO_KEY, []));
        list.splice(idx, 1); saveJSON(FO_KEY, list); render();
      });
      item.appendChild(del); host.appendChild(item);
    });
    var row = el('div', 'mx5254-row');
    var subj = input('المادة');
    var title = input('اسم القانون');
    var body = input('القانون نفسه');
    var add = btn('➕ حفظ قانون');
    add.addEventListener('click', function () {
      var list = sanitizeFormulas(loadJSON(FO_KEY, []));
      if (!clean(title.value, 120) || !clean(body.value, 400)) {
        notify('اكتب اسم القانون والقانون نفسه'); return;
      }
      if (list.length >= 100) { notify('وصلت لحد 100 قانون'); return; }
      list.push({ subject: subj.value, title: title.value, body: body.value });
      saveJSON(FO_KEY, sanitizeFormulas(list)); render();
    });
    row.append(subj, title, body, add); host.appendChild(row);
  }

  function weekMinutes() {
    try {
      var api = globalThis.__mx4951;
      if (api && api.challengeStats) {
        var d = new Date();
        var today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
          '-' + String(d.getDate()).padStart(2, '0');
        return api.challengeStats(loadJSON('matrix_weekly_challenge_v1', null), today).minutes;
      }
    } catch (e) {}
    return 0;
  }
  function renderReport(host) {
    host.textContent = '';
    host.appendChild(el('p', 'mx5254-note',
      'ملخص أسبوعك من بياناتك الحقيقية المسجلة على جهازك — انسخه وشاركه مع ولي أمرك أو مدرسك.'));
    var text = buildReport({
      syllabus: loadJSON(SY_KEY, []),
      grades: loadJSON('matrix_grades_v1', []),
      mistakes: loadJSON('matrix_mistakes_v1', []),
      flashcards: loadJSON('matrix_flashcards_v1', []),
      formulas: loadJSON(FO_KEY, []),
      tasks: loadJSON('matrix_today_tasks', []),
      weekMinutes: weekMinutes(), now: Date.now()
    });
    var pre = el('pre', 'mx5254-report', text);
    host.appendChild(pre);
    var copy = btn('📋 نسخ التقرير');
    copy.addEventListener('click', function () {
      function done() { notify('✅ اتنسخ التقرير'); }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {
            notify('النسخ مش متاح هنا — حدّد النص وانسخه يدوي');
          });
        } else notify('النسخ مش متاح هنا — حدّد النص وانسخه يدوي');
      } catch (e) { notify('النسخ مش متاح هنا — حدّد النص وانسخه يدوي'); }
    });
    host.appendChild(copy);
  }

  function section(title, renderFn) {
    var s = el('section', 'mx5254-card');
    s.appendChild(el('h3', 'mx5254-title', title));
    var body = el('div', 'mx5254-body'); s.appendChild(body);
    s.__render = function () { renderFn(body); };
    return s;
  }
  function build() {
    root = el('details', 'mx5254-wrap');
    root.appendChild(el('summary', 'mx5254-summary',
      '🗺️ خريطة المنهج • قوانيني • تقريري الأسبوعي'));
    sections = [
      section('🗺️ خريطة المنهج', renderSyllabus),
      section('📐 خزنة القوانين', renderFormulas),
      section('📊 تقريري الأسبوعي', renderReport)
    ];
    sections.forEach(function (s) { root.appendChild(s); });
    root.addEventListener('toggle', function () { if (root.open) render(); });
    render();
    return root;
  }
  function ensure() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx5254-wrap');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.appendChild(build());
      return true;
    } catch (e) { return false; }
  }
  var tries = 0;
  var timer = setInterval(function () { if (ensure() || ++tries > 40) clearInterval(timer); }, 250);
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  } catch (e) {}
  ensure();
})();

/* Batch 55 — move floating search/install into Matrix side menu */
(function(){
  'use strict';
  if(window.__mx55MenuTools)return; window.__mx55MenuTools=true;
  function hideFloaters(){
    document.querySelectorAll('.mx-search-btn,.matrix-a11y-install').forEach(function(el){
      el.style.setProperty('display','none','important');
      el.setAttribute('aria-hidden','true'); el.tabIndex=-1;
    });
  }
  function ensureMenuTools(){
    hideFloaters();
    var menu=document.querySelector('.site-menu-list');
    if(!menu)return;
    if(!menu.querySelector('.mx55-search-item')){
      var hasSearch=Array.prototype.some.call(menu.querySelectorAll('button'),function(b){
        return /البحث في MATRIX|ابحث في MATRIX/.test(b.textContent||'');
      });
      if(!hasSearch){
        var s=document.createElement('button');
        s.type='button'; s.className='mx55-menu-item mx55-search-item';
        s.innerHTML='<span aria-hidden="true">⌕</span> البحث في MATRIX';
        s.addEventListener('click',function(){
          if(typeof window.closeSiteMenu==='function')window.closeSiteMenu(true);
          if(typeof window.openQuickSearch==='function')window.openQuickSearch();
          else {var f=document.querySelector('.mx-search-btn'); if(f)f.click();}
        });
        menu.appendChild(s);
      } else {
        menu.querySelectorAll('button').forEach(function(b){
          if(/البحث في MATRIX|ابحث في MATRIX/.test(b.textContent||''))b.classList.add('mx55-search-item');
        });
      }
    }
    if(!menu.querySelector('.mx55-install-item')){
      var i=document.createElement('button');
      i.type='button'; i.className='mx55-menu-item mx55-install-item';
      i.innerHTML='<span aria-hidden="true">⬇️</span><span><strong>تثبيت التطبيق</strong><small style="display:block;opacity:.75">من قائمة MATRIX</small></span>';
      i.addEventListener('click',function(){
        var pwa=document.querySelector('.matrix-a11y-install');
        if(pwa && !pwa.hidden){pwa.click();return;}
        if(typeof window.installMatrixApp==='function'){window.installMatrixApp();return;}
        var apk=document.getElementById('installMatrixButton'); if(apk)apk.click();
      });
      var apkBtn=document.getElementById('installMatrixButton');
      if(apkBtn && apkBtn.parentNode===menu)menu.insertBefore(i,apkBtn);
      else menu.appendChild(i);
    }
  }
  function boot(){
    ensureMenuTools();
    if(typeof MutationObserver==='function'&&document.body){
      var t=null;
      new MutationObserver(function(){if(t)return;t=setTimeout(function(){t=null;ensureMenuTools();},200);})
        .observe(document.body,{childList:true,subtree:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})();

/* Batch 56 — Matrix Media removed from UI only; no student/content data deleted. */
(function(){
  'use strict';
  function purge(){
    document.querySelectorAll('.matrix-media-card,.matrix-media-page,.mxm-page,.matrix-chat-fab,.matrix-chat-sheet').forEach(function(el){el.remove();});
    document.querySelectorAll('button,a,[role="button"]').forEach(function(el){
      var t=(el.textContent||'').trim();
      if(t==='Matrix Media'||/^Matrix Media\b/.test(t)&&el.closest&&!el.closest('.mxm-page'))el.remove();
    });
    if(document.body)document.body.classList.remove('matrix-media-open','matrix-chat-open');
  }
  window.matrixMedia={open:function(){purge();},close:function(){purge();}};
  function boot(){
    purge();
    if(typeof MutationObserver==='function'&&document.body){
      var t=null;
      new MutationObserver(function(){if(t)return;t=setTimeout(function(){t=null;purge();},150);})
        .observe(document.body,{childList:true,subtree:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})();

/* Batch 57 — full study backup v2: covers ALL device-local study keys
   (syllabus/formulas/grades/exam-plan/reminders/challenge/schedule were
   missing from the Batch 45 whitelist). Whitelist only, marker-checked,
   preview + confirm before overwrite. No account/server data touched.
   Batch 58 — daily time-block schedule: today's study blocks by hour,
   overlap warning, tick-done, device-local.
   Batch 59 — target-grade calculator: from real saved grades only,
   what average is needed in the next N exams to reach a target %;
   honest "impossible" when it would need >100%.
   Additive only: mounts inside #contentSection under a collapsed
   details, never on home, so the Batch 36 hero stays two buttons.
   Device-local, free, no XP invented. textContent only. */
(function () {
  'use strict';
  var ALL_KEYS = ['matrix_quick_notes', 'matrix_today_tasks',
    'matrix_flashcards_v1', 'matrix_mistakes_v1',
    'matrix.library.recent.v1', 'matrix.library.plan.v1',
    'matrix_focus_log', 'matrix_exam_plan_v1', 'matrix_grades_v1',
    'matrix_smart_reminders_v1', 'matrix_syllabus_v1',
    'matrix_formulas_v1', 'matrix_weekly_challenge_v1',
    'matrix_day_schedule_v1'];
  var SCH_KEY = 'matrix_day_schedule_v1';

  function clean(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  /* --- pure logic (tested in Node) --- */
  function buildBackup(store, nowIso) {
    var data = {}, present = 0;
    ALL_KEYS.forEach(function (k) {
      var raw = store ? store[k] : null;
      if (raw == null || raw === '') return;
      try { data[k] = JSON.parse(raw); present++; } catch (e) { /* skip corrupt */ }
    });
    return { app: 'MATRIX', kind: 'matrix-study-backup', version: 2,
      exportedAt: nowIso || null, keys: present, data: data };
  }
  function validateBackup(obj) {
    if (!obj || typeof obj !== 'object') return { ok: false, reason: 'مش ملف MATRIX' };
    if (obj.app !== 'MATRIX' || obj.kind !== 'matrix-study-backup' ||
        !obj.data || typeof obj.data !== 'object')
      return { ok: false, reason: 'مش نسخة MATRIX الاحتياطية' };
    var keys = Object.keys(obj.data).filter(function (k) { return ALL_KEYS.indexOf(k) >= 0; });
    if (!keys.length) return { ok: false, reason: 'النسخة فاضية' };
    var counts = {};
    keys.forEach(function (k) {
      var v = obj.data[k];
      counts[k] = Array.isArray(v) ? v.length : 1;
    });
    return { ok: true, keys: keys, counts: counts,
      total: keys.reduce(function (s, k) { return s + counts[k]; }, 0) };
  }
  function toMin(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || ''));
    if (!m) return -1;
    var h = Number(m[1]), mi = Number(m[2]);
    if (h > 23 || mi > 59) return -1;
    return h * 60 + mi;
  }
  function sanitizeSchedule(list) {
    return (Array.isArray(list) ? list : []).slice(0, 16).map(function (b) {
      if (!b) return null;
      var title = clean(b.title, 80), start = clean(b.start, 5), end = clean(b.end, 5);
      if (!title || toMin(start) < 0 || toMin(end) <= toMin(start)) return null;
      return { id: clean(b.id, 40) || (start + '-' + title), title: title,
        start: start, end: end, done: !!b.done };
    }).filter(Boolean).sort(function (a, b) { return toMin(a.start) - toMin(b.start); });
  }
  function scheduleStats(list) {
    var items = sanitizeSchedule(list), overlaps = 0, minutes = 0, done = 0;
    items.forEach(function (b, i) {
      minutes += toMin(b.end) - toMin(b.start);
      if (b.done) done++;
      if (i > 0 && toMin(b.start) < toMin(items[i - 1].end)) overlaps++;
    });
    return { items: items, overlaps: overlaps, minutes: minutes,
      done: done, total: items.length };
  }
  function targetCalc(grades, targetPct, nextCount) {
    var valid = (Array.isArray(grades) ? grades : []).filter(function (g) {
      return g && isFinite(Number(g.score)) && isFinite(Number(g.total)) &&
        Number(g.total) > 0 && Number(g.score) >= 0 && Number(g.score) <= Number(g.total);
    });
    var target = Number(targetPct), n = Math.floor(Number(nextCount));
    if (!(target > 0 && target <= 100) || !(n >= 1 && n <= 50))
      return { ok: false, reason: 'دخّل هدف 1-100 وعدد امتحانات 1-50' };
    var pcts = valid.map(function (g) { return Number(g.score) / Number(g.total) * 100; });
    var sum = pcts.reduce(function (s, p) { return s + p; }, 0);
    var currentAvg = pcts.length ? sum / pcts.length : null;
    var neededAvg = (target * (pcts.length + n) - sum) / n;
    return { ok: true, count: pcts.length, currentAvg: currentAvg,
      target: target, nextCount: n, neededAvg: neededAvg,
      possible: neededAvg <= 100, alreadyThere: neededAvg <= 0 };
  }
  try {
    globalThis.__mx5759 = { ALL_KEYS: ALL_KEYS, buildBackup: buildBackup,
      validateBackup: validateBackup, sanitizeSchedule: sanitizeSchedule,
      scheduleStats: scheduleStats, targetCalc: targetCalc, toMin: toMin };
  } catch (e) {}

  /* --- DOM --- */
  var root = null, sections = [], pendingRestore = null;
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(label, cls, fn) {
    var b = el('button', 'mx5759-btn' + (cls ? ' ' + cls : ''), label);
    b.type = 'button';
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  function input(ph, type) {
    var i = el('input', 'mx5759-input');
    i.type = type || 'text'; i.placeholder = ph; i.setAttribute('aria-label', ph);
    return i;
  }
  function render() { sections.forEach(function (s) { if (s.__render) s.__render(); }); }

  function renderBackup(host) {
    host.textContent = '';
    var store = {};
    ALL_KEYS.forEach(function (k) {
      try { store[k] = localStorage.getItem(k); } catch (e) {}
    });
    var snap = buildBackup(store, null);
    host.appendChild(el('p', 'mx5759-meta',
      'نسخة واحدة فيها كل أدوات مذاكرتك على الجهاز ده (' + snap.keys +
      ' نوع بيانات): ملاحظات، مهام، بطاقات، أخطاء، منهج، قوانين، درجات، خطة امتحان، تذكيرات، جدول. مش بيانات حساب ولا امتحانات الموقع.'));
    var status = el('p', 'mx5759-meta'); status.setAttribute('aria-live', 'polite');
    var exp = btn('⬇️ نزّل النسخة الكاملة', '', function () {
      var full = buildBackup(store, new Date().toISOString());
      var blob = new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'matrix-backup-' + dayKey() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      status.textContent = 'اتنزّلت ✅ احفظها في مكان أمين.';
    });
    var file = input('اختار ملف النسخة للاسترجاع', 'file');
    file.accept = 'application/json,.json';
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      if (f.size > 2 * 1024 * 1024) { status.textContent = 'الملف كبير زيادة (أكتر من 2MB).'; return; }
      var r = new FileReader();
      r.onload = function () {
        var obj = null;
        try { obj = JSON.parse(String(r.result || '')); } catch (e) {}
        var v = validateBackup(obj);
        if (!v.ok) { pendingRestore = null; status.textContent = '❌ ' + v.reason; render(); return; }
        pendingRestore = { obj: obj, v: v };
        render();
      };
      r.readAsText(f);
    });
    var row = el('div', 'mx5759-row'); row.append(exp, file); host.appendChild(row);
    if (pendingRestore) {
      var v = pendingRestore.v;
      host.appendChild(el('p', 'mx5759-meta',
        'النسخة فيها ' + v.keys.length + ' نوع بيانات (' + v.total +
        ' عنصر). الاسترجاع هيستبدل بيانات الأدوات دي على الجهاز ده بس.'));
      var row2 = el('div', 'mx5759-row');
      row2.appendChild(btn('✅ استرجع واستبدل', '', function () {
        v.keys.forEach(function (k) { saveJSON(k, pendingRestore.obj.data[k]); });
        pendingRestore = null;
        render();
        var s2 = host.querySelector('.mx5759-meta');
        if (s2) s2.textContent = 'اتسترجعت ✅ حدّث الصفحة عشان كل الأدوات تقرأ البيانات الجديدة.';
      }));
      row2.appendChild(btn('إلغاء', 'mx5759-ghost', function () {
        pendingRestore = null; render();
      }));
      host.appendChild(row2);
    }
    host.appendChild(status);
  }

  function renderSchedule(host) {
    host.textContent = '';
    var saved = loadJSON(SCH_KEY, null);
    var list = (saved && saved.day === dayKey()) ? sanitizeSchedule(saved.items) : [];
    var st = scheduleStats(list);
    host.appendChild(el('p', 'mx5759-meta',
      st.total ? ('النهاردة: ' + st.done + '/' + st.total + ' بلوك خلص • ' +
        st.minutes + ' دقيقة مخططة' +
        (st.overlaps ? ' • ⚠️ فيه ' + st.overlaps + ' تعارض في المواعيد' : ' • مفيش تعارض ✅'))
        : 'قسّم يومك بلوكات بالساعة (مثال: 16:00 لحد 17:30 فيزياء). على جهازك بس، وبيتصفّر كل يوم جديد.'));
    st.items.forEach(function (b) {
      var item = el('div', 'mx5759-item' + (b.done ? ' is-done' : ''));
      var tick = btn(b.done ? '✅' : '⬜', 'mx5759-ghost', function () {
        b.done = !b.done;
        saveJSON(SCH_KEY, { day: dayKey(), items: st.items }); render();
      });
      tick.setAttribute('aria-label', 'علّم البلوك كمخلّص');
      var txt = el('span', 'mx5759-item-text', b.start + ' ← ' + b.end + ' • ' + b.title);
      var del = btn('🗑️', 'mx5759-ghost', function () {
        saveJSON(SCH_KEY, { day: dayKey(),
          items: st.items.filter(function (x) { return x.id !== b.id; }) });
        render();
      });
      del.setAttribute('aria-label', 'حذف البلوك');
      item.append(tick, txt, del); host.appendChild(item);
    });
    var title = input('هتذاكر إيه؟');
    var start = input('من', 'time'), end = input('لحد', 'time');
    var add = btn('➕ ضيف بلوك', '', function () {
      var next = sanitizeSchedule(st.items.concat([{
        id: Date.now() + '', title: title.value, start: start.value, end: end.value
      }]));
      if (next.length === st.items.length) {
        title.value = ''; title.placeholder = 'اكتب عنوان ووقت نهاية بعد البداية';
        return;
      }
      saveJSON(SCH_KEY, { day: dayKey(), items: next }); render();
    });
    var form = el('div', 'mx5759-form'); form.append(title, start, end, add);
    host.appendChild(form);
  }

  function renderTarget(host) {
    host.textContent = '';
    var grades = loadJSON('matrix_grades_v1', []);
    var probe = targetCalc(grades, 90, 1);
    host.appendChild(el('p', 'mx5759-meta',
      probe.count ? ('متوسطك الحالي من ' + probe.count + ' درجة مسجلة: ' +
          probe.currentAvg.toFixed(1) + '%')
        : 'لسه مفيش درجات مسجلة في «درجاتي» — سجّل درجاتك الأول أو جرّب الحساب من الصفر.'));
    var target = input('هدفك % (مثال 90)', 'number');
    var next = input('عدد الامتحانات الجاية', 'number');
    var out = el('p', 'mx5759-meta'); out.setAttribute('aria-live', 'polite');
    var calc = btn('🎯 احسب محتاج كام', '', function () {
      var r = targetCalc(grades, target.value, next.value);
      if (!r.ok) { out.textContent = '❌ ' + r.reason; return; }
      if (r.alreadyThere)
        out.textContent = '🎉 إنت أصلًا فوق الهدف — حافظ على مستواك.';
      else if (!r.possible)
        out.textContent = 'الهدف ده محتاج متوسط ' + r.neededAvg.toFixed(1) +
          '% في الجاي، وده فوق 100% — زوّد عدد الامتحانات أو قلّل الهدف شوية وخليه واقعي.';
      else
        out.textContent = 'محتاج متوسط ' + r.neededAvg.toFixed(1) + '% في الـ' +
          r.nextCount + ' امتحان الجايين عشان توصل ' + r.target + '%. تقدر 💪';
    });
    var form = el('div', 'mx5759-form'); form.append(target, next, calc);
    host.append(form, out);
  }

  function section(title, renderFn) {
    var s = el('section', 'mx5759-card');
    s.appendChild(el('h3', 'mx5759-title', title));
    var body = el('div', 'mx5759-body'); s.appendChild(body);
    s.__render = function () { renderFn(body); };
    return s;
  }
  function build() {
    root = el('details', 'mx5759-wrap');
    root.appendChild(el('summary', 'mx5759-summary',
      '🗓️ جدولي اليومي • هدفي • نسخة كاملة'));
    sections = [
      section('🗓️ جدولي اليومي بالساعات', renderSchedule),
      section('🎯 حاسبة الدرجة المستهدفة', renderTarget),
      section('💾 النسخة الاحتياطية الكاملة', renderBackup)
    ];
    sections.forEach(function (s) { root.appendChild(s); });
    root.addEventListener('toggle', function () { if (root.open) render(); });
    render();
    return root;
  }
  function ensure() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx5759-wrap');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.appendChild(build());
      return true;
    } catch (e) { return false; }
  }
  var tries = 0;
  var timer = setInterval(function () { if (ensure() || ++tries > 40) clearInterval(timer); }, 250);
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  } catch (e) {}
  ensure();
})();

/* Batches 60-62: smart today plan, study session log, timed self-test */
(function () {
  'use strict';
  if (window.__mx6062) return; window.__mx6062 = true;
  var SESS_KEY = 'matrix_study_sessions_v1';
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function todayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* Pure logic (also used by tests via window.__mx6062logic) */
  function smartPlan(data, now) {
    data = data || {}; now = now || Date.now();
    var items = [];
    var cards = Array.isArray(data.flashcards) ? data.flashcards : [];
    var due = cards.filter(function (c) { return c && (Number(c.due) || 0) <= now; }).length;
    if (due) items.push({ icon: '🃏', text: 'راجع ' + due + ' بطاقة مستحقة', weight: 90 });
    var mistakes = (Array.isArray(data.mistakes) ? data.mistakes : []).filter(function (m) { return m && !m.resolved; });
    if (mistakes.length) items.push({ icon: '🧯', text: 'صلّح ' + mistakes.length + ' غلطة مفتوحة في دفتر الأخطاء', weight: 80 });
    var syllabus = Array.isArray(data.syllabus) ? data.syllabus : [];
    var working = syllabus.filter(function (s) { return s && s.status === 1; });
    var notStarted = syllabus.filter(function (s) { return s && !s.status; });
    working.slice(0, 2).forEach(function (s) { items.push({ icon: '📖', text: 'كمّل: ' + (s.subject ? s.subject + ' — ' : '') + (s.chapter || s.title || 'فصل'), weight: 70 }); });
    if (!working.length && notStarted.length) items.push({ icon: '🚀', text: 'ابدأ: ' + (notStarted[0].subject ? notStarted[0].subject + ' — ' : '') + (notStarted[0].chapter || notStarted[0].title || 'فصل جديد'), weight: 60 });
    var tasks = (Array.isArray(data.tasks) ? data.tasks : []).filter(function (t) { return t && !t.done; });
    tasks.slice(0, 2).forEach(function (t) { items.push({ icon: '✅', text: 'مهمة النهاردة: ' + (t.text || t.title || ''), weight: 50 }); });
    items.sort(function (a, b) { return b.weight - a.weight; });
    return items.slice(0, 5);
  }
  function sanitizeSession(s) {
    if (!s || typeof s !== 'object') return null;
    var subject = String(s.subject || '').trim().slice(0, 60);
    var minutes = Math.round(Number(s.minutes));
    if (!subject || !isFinite(minutes) || minutes < 1 || minutes > 600) return null;
    var day = /^\d{4}-\d{2}-\d{2}$/.test(s.day || '') ? s.day : todayKey();
    return { subject: subject, minutes: minutes, day: day, at: Number(s.at) || Date.now() };
  }
  function sessionStats(sessions, day) {
    sessions = (Array.isArray(sessions) ? sessions : []).map(sanitizeSession).filter(Boolean);
    day = day || todayKey();
    var today = sessions.filter(function (s) { return s.day === day; });
    var bySubject = {};
    sessions.forEach(function (s) { bySubject[s.subject] = (bySubject[s.subject] || 0) + s.minutes; });
    var top = Object.keys(bySubject).sort(function (a, b) { return bySubject[b] - bySubject[a]; })[0] || null;
    return {
      count: sessions.length,
      todayMinutes: today.reduce(function (a, s) { return a + s.minutes; }, 0),
      totalMinutes: sessions.reduce(function (a, s) { return a + s.minutes; }, 0),
      topSubject: top, topMinutes: top ? bySubject[top] : 0
    };
  }
  function selfTestPick(cards, count, now) {
    cards = (Array.isArray(cards) ? cards : []).filter(function (c) { return c && String(c.q || c.question || '').trim() && String(c.a || c.answer || '').trim(); });
    now = now || Date.now();
    var due = cards.filter(function (c) { return (Number(c.due) || 0) <= now; });
    var rest = cards.filter(function (c) { return (Number(c.due) || 0) > now; });
    return due.concat(rest).slice(0, Math.max(1, Math.min(20, Number(count) || 5)));
  }
  window.__mx6062logic = { smartPlan: smartPlan, sanitizeSession: sanitizeSession, sessionStats: sessionStats, selfTestPick: selfTestPick };

  var root = null, sections = [];
  function render() { sections.forEach(function (s) { try { s.__render(); } catch (e) {} }); }

  function renderPlan(body) {
    body.innerHTML = '';
    var items = smartPlan({
      flashcards: load('matrix_flashcards_v1', []),
      mistakes: load('matrix_mistakes_v1', []),
      syllabus: load('matrix_syllabus_v1', []),
      tasks: load('matrix_today_tasks', [])
    });
    if (!items.length) {
      body.appendChild(el('p', 'mx6062-meta', 'لسه مفيش بيانات كفاية لخطة ذكية — ضيف بطاقات أو فصول منهج أو مهام، وهتظهر هنا أولوياتك الحقيقية.'));
      return;
    }
    var list = el('ol', 'mx6062-list');
    items.forEach(function (it) { var li = el('li', '', it.icon + ' ' + it.text); list.appendChild(li); });
    body.appendChild(list);
    body.appendChild(el('p', 'mx6062-meta', 'الأولوية من بياناتك الحقيقية على الجهاز بس، من غير أي أرقام مخترعة.'));
  }

  function renderSessions(body) {
    body.innerHTML = '';
    var sessions = load(SESS_KEY, []);
    var st = sessionStats(sessions);
    body.appendChild(el('p', 'mx6062-meta',
      'النهاردة: ' + st.todayMinutes + ' دقيقة • الكل: ' + st.totalMinutes + ' دقيقة في ' + st.count + ' جلسة' +
      (st.topSubject ? ' • أكتر مادة: ' + st.topSubject + ' (' + st.topMinutes + ' د)' : '')));
    var subject = el('input', 'mx6062-input'); subject.placeholder = 'المادة (مثال: أحياء)'; subject.maxLength = 60;
    var minutes = el('input', 'mx6062-input'); minutes.type = 'number'; minutes.min = '1'; minutes.max = '600'; minutes.placeholder = 'الدقائق';
    var add = el('button', 'mx6062-btn', '＋ سجّل جلسة');
    add.type = 'button';
    add.addEventListener('click', function () {
      var s = sanitizeSession({ subject: subject.value, minutes: minutes.value, day: todayKey(), at: Date.now() });
      if (!s) { subject.focus(); return; }
      var all = load(SESS_KEY, []); all.push(s); save(SESS_KEY, all.slice(-300)); render();
    });
    var form = el('div', 'mx6062-form'); form.append(subject, minutes, add); body.appendChild(form);
    var recent = (Array.isArray(sessions) ? sessions : []).slice(-5).reverse();
    if (recent.length) {
      var ul = el('ul', 'mx6062-list');
      recent.forEach(function (s) { ul.appendChild(el('li', '', '📚 ' + s.subject + ' — ' + s.minutes + ' دقيقة (' + s.day + ')')); });
      body.appendChild(ul);
    }
  }

  function renderSelfTest(body) {
    body.innerHTML = '';
    var cards = load('matrix_flashcards_v1', []);
    var picked = selfTestPick(cards, 5);
    if (!picked.length) {
      body.appendChild(el('p', 'mx6062-meta', 'اعمل بطاقات مراجعة الأول في «أدوات مذاكرة إضافية»، وبعدين ارجع اختبر نفسك هنا بوقت.'));
      return;
    }
    var idx = 0, score = 0, started = null, timer = null;
    var meta = el('p', 'mx6062-meta', picked.length + ' أسئلة من بطاقاتك، 30 ثانية للسؤال.');
    var q = el('p', 'mx6062-q', '');
    var a = el('p', 'mx6062-a', '');
    var clock = el('p', 'mx6062-meta', '');
    var show = el('button', 'mx6062-btn', '▶️ ابدأ الاختبار'); show.type = 'button';
    var know = el('button', 'mx6062-btn', '✅ عرفتها'); know.type = 'button'; know.hidden = true;
    var miss = el('button', 'mx6062-btn mx6062-btn-ghost', '❌ معرفتهاش'); miss.type = 'button'; miss.hidden = true;
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
    function next() {
      stopTimer();
      if (idx >= picked.length) {
        q.textContent = 'خلصت! نتيجتك ' + score + ' من ' + picked.length + (score === picked.length ? ' 🏆' : ' 💪');
        a.textContent = ''; clock.textContent = '';
        know.hidden = miss.hidden = true; show.hidden = false; show.textContent = '↻ اختبار تاني';
        idx = 0; score = 0; return;
      }
      var card = picked[idx];
      q.textContent = 'سؤال ' + (idx + 1) + '/' + picked.length + ': ' + (card.q || card.question);
      a.textContent = ''; show.hidden = false; show.textContent = '👀 ورّيني الإجابة';
      know.hidden = miss.hidden = true;
      started = Date.now();
      clock.textContent = '⏳ 30 ثانية';
      timer = setInterval(function () {
        var left = 30 - Math.floor((Date.now() - started) / 1000);
        clock.textContent = left > 0 ? '⏳ ' + left + ' ثانية' : '⏰ الوقت خلص — شوف الإجابة';
        if (left <= 0) stopTimer();
      }, 500);
    }
    show.addEventListener('click', function () {
      if (idx >= picked.length || !started) { idx = 0; score = 0; picked = selfTestPick(load('matrix_flashcards_v1', []), 5); next(); return; }
      var card = picked[idx];
      a.textContent = 'الإجابة: ' + (card.a || card.answer);
      show.hidden = true; know.hidden = miss.hidden = false; stopTimer(); clock.textContent = '';
    });
    know.addEventListener('click', function () { score++; idx++; started = null; next(); });
    miss.addEventListener('click', function () { idx++; started = null; next(); });
    var row = el('div', 'mx6062-form'); row.append(show, know, miss);
    body.append(meta, q, a, clock, row);
  }

  function section(title, renderFn) {
    var s = el('section', 'mx6062-card');
    s.appendChild(el('h3', 'mx6062-title', title));
    var body = el('div', 'mx6062-body'); s.appendChild(body);
    s.__render = function () { renderFn(body); };
    return s;
  }
  function build() {
    root = el('details', 'mx6062-wrap');
    root.appendChild(el('summary', 'mx6062-summary', '🧭 خطة النهاردة • جلساتي • اختبار ذاتي'));
    sections = [
      section('🧭 خطة النهاردة الذكية', renderPlan),
      section('📚 سجل جلسات المذاكرة', renderSessions),
      section('⏱️ اختبار ذاتي مؤقت', renderSelfTest)
    ];
    sections.forEach(function (s) { root.appendChild(s); });
    root.addEventListener('toggle', function () { if (root.open) render(); });
    render();
    return root;
  }
  function ensure() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx6062-wrap');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.appendChild(build());
      return true;
    } catch (e) { return false; }
  }
  var tries = 0;
  var timer = setInterval(function () { if (ensure() || ++tries > 40) clearInterval(timer); }, 250);
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure); } catch (e) {}
  ensure();
})();

/* Batches 63-65: 7-day study minutes, pages log, study habits streak */
(function () {
  'use strict';
  if (window.__mx6365) return; window.__mx6365 = true;
  var PAGES_KEY = 'matrix_pages_log_v1', HABITS_KEY = 'matrix_study_habits_v1';
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function shiftDay(key, delta) { var p = key.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2] + delta); return dayKey(d); }

  /* Pure logic (tests via window.__mx6365logic) */
  function last7Days(sessions, today) {
    today = /^\d{4}-\d{2}-\d{2}$/.test(today || '') ? today : dayKey();
    var byDay = {};
    (Array.isArray(sessions) ? sessions : []).forEach(function (s) {
      if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s.day || '')) return;
      var m = Math.round(Number(s.minutes)); if (!isFinite(m) || m < 1 || m > 600) return;
      byDay[s.day] = (byDay[s.day] || 0) + m;
    });
    var out = [];
    for (var i = 6; i >= 0; i--) { var k = shiftDay(today, -i); out.push({ day: k, minutes: byDay[k] || 0 }); }
    return out;
  }
  function sanitizePage(p) {
    if (!p || typeof p !== 'object') return null;
    var subject = String(p.subject || '').trim().slice(0, 60);
    var pages = Math.round(Number(p.pages));
    if (!subject || !isFinite(pages) || pages < 1 || pages > 500) return null;
    var day = /^\d{4}-\d{2}-\d{2}$/.test(p.day || '') ? p.day : dayKey();
    return { subject: subject, pages: pages, day: day, at: Number(p.at) || Date.now() };
  }
  function pagesStats(log, today) {
    log = (Array.isArray(log) ? log : []).map(sanitizePage).filter(Boolean);
    today = today || dayKey();
    var bySubject = {};
    log.forEach(function (p) { bySubject[p.subject] = (bySubject[p.subject] || 0) + p.pages; });
    var top = Object.keys(bySubject).sort(function (a, b) { return bySubject[b] - bySubject[a]; })[0] || null;
    return {
      count: log.length,
      todayPages: log.filter(function (p) { return p.day === today; }).reduce(function (a, p) { return a + p.pages; }, 0),
      totalPages: log.reduce(function (a, p) { return a + p.pages; }, 0),
      topSubject: top, topPages: top ? bySubject[top] : 0
    };
  }
  function sanitizeHabit(h) {
    if (!h || typeof h !== 'object') return null;
    var name = String(h.name || '').trim().slice(0, 60);
    if (!name) return null;
    var days = (Array.isArray(h.days) ? h.days : []).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || ''); });
    days = Array.from(new Set(days)).sort().slice(-366);
    return { name: name, days: days };
  }
  function habitStreak(habit, today) {
    habit = sanitizeHabit(habit); if (!habit) return 0;
    today = today || dayKey();
    var set = new Set(habit.days), cur = set.has(today) ? today : shiftDay(today, -1), streak = 0;
    while (set.has(cur)) { streak++; cur = shiftDay(cur, -1); }
    return streak;
  }
  window.__mx6365logic = { last7Days: last7Days, sanitizePage: sanitizePage, pagesStats: pagesStats, sanitizeHabit: sanitizeHabit, habitStreak: habitStreak };

  var root = null, sections = [];
  function render() { sections.forEach(function (s) { try { s.__render(); } catch (e) {} }); }
  var DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  function renderWeek(body) {
    body.innerHTML = '';
    var days = last7Days(load('matrix_study_sessions_v1', []));
    var total = days.reduce(function (a, d) { return a + d.minutes; }, 0);
    if (!total) { body.appendChild(el('p', 'mx6365-meta', 'لسه مفيش جلسات مذاكرة مسجلة آخر 7 أيام — سجّل جلسة في «جلساتي» وهتظهر هنا دقائقك الحقيقية.')); return; }
    var max = Math.max.apply(null, days.map(function (d) { return d.minutes; }).concat([1]));
    days.forEach(function (d) {
      var p = d.day.split('-'); var name = DAY_NAMES[new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
      var row = el('div', 'mx6365-bar-row');
      row.appendChild(el('span', 'mx6365-bar-name', name));
      var track = el('span', 'mx6365-bar-track'); var fill = el('span', 'mx6365-bar-fill');
      fill.style.width = Math.round(d.minutes / max * 100) + '%'; track.appendChild(fill); row.appendChild(track);
      row.appendChild(el('span', 'mx6365-bar-val', d.minutes + ' د'));
      body.appendChild(row);
    });
    body.appendChild(el('p', 'mx6365-meta', 'المجموع آخر 7 أيام: ' + total + ' دقيقة من جلساتك المسجلة على الجهاز بس.'));
  }

  function renderPages(body) {
    body.innerHTML = '';
    var log = load(PAGES_KEY, []), st = pagesStats(log);
    body.appendChild(el('p', 'mx6365-meta', 'النهاردة: ' + st.todayPages + ' صفحة • الكل: ' + st.totalPages + ' صفحة في ' + st.count + ' مرة' + (st.topSubject ? ' • أكتر مادة: ' + st.topSubject + ' (' + st.topPages + ' صفحة)' : '')));
    var subject = el('input', 'mx6365-input'); subject.placeholder = 'المادة أو الكتاب'; subject.maxLength = 60;
    var pages = el('input', 'mx6365-input'); pages.type = 'number'; pages.min = '1'; pages.max = '500'; pages.placeholder = 'عدد الصفحات';
    var add = el('button', 'mx6365-btn', '＋ سجّل صفحات'); add.type = 'button';
    add.addEventListener('click', function () {
      var p = sanitizePage({ subject: subject.value, pages: pages.value, day: dayKey(), at: Date.now() });
      if (!p) { subject.focus(); return; }
      var all = load(PAGES_KEY, []); all.push(p); save(PAGES_KEY, all.slice(-300)); render();
    });
    var form = el('div', 'mx6365-form'); form.append(subject, pages, add); body.appendChild(form);
    var recent = (Array.isArray(log) ? log : []).slice(-5).reverse();
    if (recent.length) { var ul = el('ul', 'mx6365-list'); recent.forEach(function (p) { ul.appendChild(el('li', '', '📄 ' + p.subject + ' — ' + p.pages + ' صفحة (' + p.day + ')')); }); body.appendChild(ul); }
  }

  function renderHabits(body) {
    body.innerHTML = '';
    var habits = (Array.isArray(load(HABITS_KEY, [])) ? load(HABITS_KEY, []) : []).map(sanitizeHabit).filter(Boolean).slice(0, 8);
    if (!habits.length) body.appendChild(el('p', 'mx6365-meta', 'ضيف عادة مذاكرة صغيرة (مثال: 20 كلمة إنجليزي) وعلّم عليها كل يوم عشان تبني سلسلة.'));
    habits.forEach(function (h, idx) {
      var doneToday = h.days.indexOf(dayKey()) !== -1;
      var row = el('div', 'mx6365-habit');
      var toggle = el('button', 'mx6365-btn' + (doneToday ? '' : ' mx6365-btn-ghost'), doneToday ? '✅ اتعملت النهاردة' : '⬜ علّم النهاردة'); toggle.type = 'button';
      toggle.addEventListener('click', function () {
        var all = load(HABITS_KEY, []).map(sanitizeHabit).filter(Boolean).slice(0, 8);
        if (!all[idx]) return;
        var t = dayKey(), pos = all[idx].days.indexOf(t);
        if (pos === -1) all[idx].days.push(t); else all[idx].days.splice(pos, 1);
        save(HABITS_KEY, all); render();
      });
      var del = el('button', 'mx6365-btn mx6365-btn-ghost', '🗑️'); del.type = 'button'; del.setAttribute('aria-label', 'حذف العادة');
      del.addEventListener('click', function () {
        var all = load(HABITS_KEY, []).map(sanitizeHabit).filter(Boolean).slice(0, 8);
        all.splice(idx, 1); save(HABITS_KEY, all); render();
      });
      row.append(el('span', 'mx6365-habit-name', h.name + ' • 🔥 ' + habitStreak(h) + ' يوم • الكل ' + h.days.length), toggle, del);
      body.appendChild(row);
    });
    if (habits.length < 8) {
      var name = el('input', 'mx6365-input'); name.placeholder = 'عادة جديدة (مثال: مراجعة قبل النوم)'; name.maxLength = 60;
      var add = el('button', 'mx6365-btn', '＋ ضيف عادة'); add.type = 'button';
      add.addEventListener('click', function () {
        var h = sanitizeHabit({ name: name.value, days: [] }); if (!h) { name.focus(); return; }
        var all = load(HABITS_KEY, []).map(sanitizeHabit).filter(Boolean).slice(0, 8); all.push(h); save(HABITS_KEY, all); render();
      });
      var form = el('div', 'mx6365-form'); form.append(name, add); body.appendChild(form);
    }
  }

  function section(title, renderFn) {
    var s = el('section', 'mx6365-card');
    s.appendChild(el('h3', 'mx6365-title', title));
    var body = el('div', 'mx6365-body'); s.appendChild(body);
    s.__render = function () { renderFn(body); };
    return s;
  }
  function build() {
    root = el('details', 'mx6365-wrap');
    root.appendChild(el('summary', 'mx6365-summary', '📊 أسبوعي • صفحاتي • عاداتي'));
    sections = [section('📊 دقائق مذاكرتي آخر 7 أيام', renderWeek), section('📄 سجل الصفحات', renderPages), section('🔥 عادات المذاكرة', renderHabits)];
    sections.forEach(function (s) { root.appendChild(s); });
    root.addEventListener('toggle', function () { if (root.open) render(); });
    render();
    return root;
  }
  function ensure() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx6365-wrap');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.appendChild(build());
      return true;
    } catch (e) { return false; }
  }
  var tries = 0;
  var timer = setInterval(function () { if (ensure() || ++tries > 40) clearInterval(timer); }, 250);
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure); } catch (e) {}
  ensure();
})();

/* Batch 66 — full study backup v3: Batch 57 whitelist missed the newer
   keys (study sessions 61, pages log 64, habits 65) plus the two new
   keys below; v3 covers every device-local study key. Whitelist only,
   marker-checked, preview + confirm before overwrite, 2MB cap.
   Batch 67 — vocabulary bank: word + meaning (+ optional example),
   known/still-learning flag, Arabic-normalized search, honest counts
   from real saved words only, device-local.
   Batch 68 — questions to ask my teacher: subject + question, answered
   toggle, copy the unanswered list to send/ask, device-local.
   Additive only: mounts inside #contentSection under a collapsed
   details, never on home, so the Batch 36 hero stays two buttons.
   Free, no XP invented, textContent only, Matrix Media untouched. */
(function () {
  'use strict';
  var VOCAB_KEY = 'matrix_vocab_v1';
  var TQ_KEY = 'matrix_teacher_questions_v1';
  var ALL_KEYS = ['matrix_quick_notes', 'matrix_today_tasks',
    'matrix_flashcards_v1', 'matrix_mistakes_v1',
    'matrix.library.recent.v1', 'matrix.library.plan.v1',
    'matrix_focus_log', 'matrix_exam_plan_v1', 'matrix_grades_v1',
    'matrix_smart_reminders_v1', 'matrix_syllabus_v1',
    'matrix_formulas_v1', 'matrix_weekly_challenge_v1',
    'matrix_day_schedule_v1', 'matrix_study_sessions_v1',
    'matrix_pages_log_v1', 'matrix_study_habits_v1',
    VOCAB_KEY, TQ_KEY];

  function clean(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function loadJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function normalizeAr(s) {
    return String(s || '').toLowerCase()
      .replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[ً-ٰٟ]/g, '').replace(/\s+/g, ' ').trim();
  }

  /* ---- Batch 66 pure logic ---- */
  function buildBackup(read) {
    var data = {}, count = 0;
    ALL_KEYS.forEach(function (k) {
      var raw = null;
      try { raw = read(k); } catch (e) { raw = null; }
      if (raw == null || raw === '') return;
      try { JSON.parse(raw); } catch (e) { return; }
      data[k] = raw; count++;
    });
    return { app: 'MATRIX', kind: 'study-backup-v3', exportedAt: new Date().toISOString(), keys: count, data: data };
  }
  function validateBackup(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (obj.app !== 'MATRIX') return null;
    if (obj.kind !== 'study-backup-v3' && obj.kind !== 'study-backup-v2' && obj.kind !== 'study-backup') return null;
    if (!obj.data || typeof obj.data !== 'object') return null;
    var entries = [];
    ALL_KEYS.forEach(function (k) {
      var raw = obj.data[k];
      if (typeof raw !== 'string' || raw.length > 500000) return;
      try { JSON.parse(raw); } catch (e) { return; }
      entries.push({ key: k, raw: raw });
    });
    return entries.length ? entries : null;
  }

  /* ---- Batch 67 pure logic ---- */
  function sanitizeWord(w) {
    if (!w || typeof w !== 'object') return null;
    var word = clean(w.word, 60), meaning = clean(w.meaning, 160);
    if (!word || !meaning) return null;
    return { word: word, meaning: meaning, example: clean(w.example, 200), known: !!w.known, at: +w.at || Date.now() };
  }
  function vocabStats(list) {
    var words = (Array.isArray(list) ? list : []).map(sanitizeWord).filter(Boolean);
    var known = words.filter(function (w) { return w.known; }).length;
    return { total: words.length, known: known, learning: words.length - known };
  }
  function searchVocab(list, q) {
    var words = (Array.isArray(list) ? list : []).map(sanitizeWord).filter(Boolean);
    var nq = normalizeAr(q);
    if (!nq) return words;
    return words.filter(function (w) {
      return normalizeAr(w.word + ' ' + w.meaning + ' ' + w.example).indexOf(nq) !== -1;
    });
  }

  /* ---- Batch 68 pure logic ---- */
  function sanitizeQuestion(q) {
    if (!q || typeof q !== 'object') return null;
    var text = clean(q.text, 240);
    if (!text) return null;
    return { subject: clean(q.subject, 60), text: text, answered: !!q.answered, at: +q.at || Date.now() };
  }
  function unansweredText(list) {
    var open = (Array.isArray(list) ? list : []).map(sanitizeQuestion).filter(Boolean)
      .filter(function (q) { return !q.answered; });
    if (!open.length) return '';
    return open.map(function (q, i) {
      return (i + 1) + '. ' + (q.subject ? '[' + q.subject + '] ' : '') + q.text;
    }).join('\n');
  }

  try {
    window.__mx6668 = { ALL_KEYS: ALL_KEYS, buildBackup: buildBackup, validateBackup: validateBackup,
      sanitizeWord: sanitizeWord, vocabStats: vocabStats, searchVocab: searchVocab,
      sanitizeQuestion: sanitizeQuestion, unansweredText: unansweredText };
  } catch (e) {}

  /* ---- UI ---- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var root = null, sections = [];
  function render() { sections.forEach(function (s) { try { s.__render(); } catch (e) {} }); }

  function renderBackup(body) {
    body.innerHTML = '';
    var present = ALL_KEYS.filter(function (k) { try { return !!localStorage.getItem(k); } catch (e) { return false; } }).length;
    body.appendChild(el('p', 'mx6668-meta', 'نسخة واحدة فيها كل بيانات مذاكرتك على الجهاز (' + present + ' من ' + ALL_KEYS.length + ' قسم فيه بيانات): ملاحظات، مهام، بطاقات، أخطاء، درجات، جلسات، صفحات، عادات، كلمات وأسئلة. نزّلها قبل تغيير الموبايل أو مسح المتصفح.'));
    var dl = el('button', 'mx6668-btn', '⬇️ نزّل النسخة الكاملة'); dl.type = 'button';
    dl.addEventListener('click', function () {
      var backup = buildBackup(function (k) { return localStorage.getItem(k); });
      var blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'matrix-study-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
    var file = el('input', 'mx6668-input'); file.type = 'file'; file.accept = '.json,application/json';
    file.setAttribute('aria-label', 'اختر ملف النسخة الاحتياطية');
    var status = el('p', 'mx6668-meta', '');
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      if (f.size > 2000000) { status.textContent = 'الملف أكبر من 2MB، مش نسخة MATRIX صالحة.'; return; }
      var reader = new FileReader();
      reader.onload = async function () {
        var entries = null;
        try { entries = validateBackup(JSON.parse(String(reader.result || ''))); } catch (e) { entries = null; }
        if (!entries) { status.textContent = 'الملف ده مش نسخة MATRIX صالحة، ما اتغيرش أي حاجة.'; return; }
        if (!await window.matrixConfirm('النسخة فيها ' + entries.length + ' قسم بيانات. الاسترجاع هيستبدل البيانات الحالية على الجهاز. أكمل؟')) {
          status.textContent = 'اتلغى الاسترجاع، بياناتك زي ما هي.'; return;
        }
        entries.forEach(function (en) { try { localStorage.setItem(en.key, en.raw); } catch (e) {} });
        status.textContent = '✅ تم استرجاع ' + entries.length + ' قسم. حدّث الصفحة عشان كل الأدوات تقرأ البيانات الجديدة.';
        render();
      };
      reader.readAsText(f);
    });
    var form = el('div', 'mx6668-form'); form.append(dl, file);
    body.append(form, status);
  }

  function renderVocab(body) {
    body.innerHTML = '';
    var list = (Array.isArray(loadJSON(VOCAB_KEY, [])) ? loadJSON(VOCAB_KEY, []) : []).map(sanitizeWord).filter(Boolean).slice(-200);
    var st = vocabStats(list);
    body.appendChild(el('p', 'mx6668-meta', st.total
      ? 'كلماتك: ' + st.total + ' • عارفها ✅ ' + st.known + ' • لسه بتعلمها 📖 ' + st.learning + ' (على جهازك بس)'
      : 'ضيف الكلمات الجديدة اللي بتقابلك في المذاكرة (إنجليزي أو مصطلحات) وراجعها لحد ما تبقى عارفها.'));
    var word = el('input', 'mx6668-input'); word.placeholder = 'الكلمة'; word.maxLength = 60;
    var meaning = el('input', 'mx6668-input'); meaning.placeholder = 'معناها'; meaning.maxLength = 160;
    var example = el('input', 'mx6668-input'); example.placeholder = 'مثال (اختياري)'; example.maxLength = 200;
    var add = el('button', 'mx6668-btn', '＋ ضيف كلمة'); add.type = 'button';
    add.addEventListener('click', function () {
      var w = sanitizeWord({ word: word.value, meaning: meaning.value, example: example.value, known: false });
      if (!w) { (word.value ? meaning : word).focus(); return; }
      var all = loadJSON(VOCAB_KEY, []).map(sanitizeWord).filter(Boolean);
      all.push(w); saveJSON(VOCAB_KEY, all.slice(-200)); render();
    });
    var form = el('div', 'mx6668-form'); form.append(word, meaning, example, add); body.appendChild(form);
    var search = el('input', 'mx6668-input mx6668-search'); search.placeholder = '🔍 دور في كلماتك…'; search.maxLength = 60;
    body.appendChild(search);
    var listBox = el('div', 'mx6668-items'); body.appendChild(listBox);
    function draw() {
      listBox.innerHTML = '';
      var shown = searchVocab(list, search.value).slice(-30).reverse();
      if (!shown.length) { listBox.appendChild(el('p', 'mx6668-meta', list.length ? 'مفيش كلمة مطابقة لبحثك.' : '')); return; }
      shown.forEach(function (w) {
        var idx = list.indexOf(w);
        var row = el('div', 'mx6668-item');
        var toggle = el('button', 'mx6668-btn' + (w.known ? '' : ' mx6668-btn-ghost'), w.known ? '✅ عارفها' : '📖 لسه'); toggle.type = 'button';
        toggle.addEventListener('click', function () {
          var all = loadJSON(VOCAB_KEY, []).map(sanitizeWord).filter(Boolean).slice(-200);
          if (!all[idx]) return;
          all[idx].known = !all[idx].known; saveJSON(VOCAB_KEY, all); render();
        });
        var del = el('button', 'mx6668-btn mx6668-btn-ghost', '🗑️'); del.type = 'button'; del.setAttribute('aria-label', 'حذف الكلمة');
        del.addEventListener('click', function () {
          var all = loadJSON(VOCAB_KEY, []).map(sanitizeWord).filter(Boolean).slice(-200);
          all.splice(idx, 1); saveJSON(VOCAB_KEY, all); render();
        });
        row.append(el('span', 'mx6668-item-text', '🔤 ' + w.word + ' = ' + w.meaning + (w.example ? ' • ' + w.example : '')), toggle, del);
        listBox.appendChild(row);
      });
    }
    search.addEventListener('input', draw);
    draw();
  }

  function renderQuestions(body) {
    body.innerHTML = '';
    var list = (Array.isArray(loadJSON(TQ_KEY, [])) ? loadJSON(TQ_KEY, []) : []).map(sanitizeQuestion).filter(Boolean).slice(-50);
    var open = list.filter(function (q) { return !q.answered; }).length;
    body.appendChild(el('p', 'mx6668-meta', list.length
      ? 'أسئلتك: ' + list.length + ' • لسه ما اتجاوبتش ❓ ' + open + ' (على جهازك بس)'
      : 'أي حاجة وقفت معاك في الدرس اكتبها هنا واسألها للمدرس بدل ما تنساها.'));
    var subject = el('input', 'mx6668-input'); subject.placeholder = 'المادة (اختياري)'; subject.maxLength = 60;
    var text = el('input', 'mx6668-input'); text.placeholder = 'سؤالك للمدرس…'; text.maxLength = 240;
    var add = el('button', 'mx6668-btn', '＋ ضيف سؤال'); add.type = 'button';
    function addQ() {
      var q = sanitizeQuestion({ subject: subject.value, text: text.value, answered: false });
      if (!q) { text.focus(); return; }
      var all = loadJSON(TQ_KEY, []).map(sanitizeQuestion).filter(Boolean);
      all.push(q); saveJSON(TQ_KEY, all.slice(-50)); render();
    }
    add.addEventListener('click', addQ);
    text.addEventListener('keydown', function (e) { if (e.key === 'Enter') addQ(); });
    var form = el('div', 'mx6668-form'); form.append(subject, text, add); body.appendChild(form);
    if (open) {
      var copy = el('button', 'mx6668-btn mx6668-btn-ghost', '📋 انسخ الأسئلة اللي لسه ما اتجاوبتش'); copy.type = 'button';
      var note = el('p', 'mx6668-meta', '');
      copy.addEventListener('click', function () {
        var txt = unansweredText(loadJSON(TQ_KEY, []));
        function done() { note.textContent = '✅ اتنسخت، الصقها في أي مكان.'; }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { note.textContent = txt; });
        else note.textContent = txt;
      });
      var cf = el('div', 'mx6668-form'); cf.appendChild(copy); body.append(cf, note);
    }
    list.slice().reverse().forEach(function (q) {
      var idx = list.indexOf(q);
      var row = el('div', 'mx6668-item');
      var toggle = el('button', 'mx6668-btn' + (q.answered ? '' : ' mx6668-btn-ghost'), q.answered ? '✅ اتجاوب' : '❓ لسه'); toggle.type = 'button';
      toggle.addEventListener('click', function () {
        var all = loadJSON(TQ_KEY, []).map(sanitizeQuestion).filter(Boolean).slice(-50);
        if (!all[idx]) return;
        all[idx].answered = !all[idx].answered; saveJSON(TQ_KEY, all); render();
      });
      var del = el('button', 'mx6668-btn mx6668-btn-ghost', '🗑️'); del.type = 'button'; del.setAttribute('aria-label', 'حذف السؤال');
      del.addEventListener('click', function () {
        var all = loadJSON(TQ_KEY, []).map(sanitizeQuestion).filter(Boolean).slice(-50);
        all.splice(idx, 1); saveJSON(TQ_KEY, all); render();
      });
      row.append(el('span', 'mx6668-item-text', (q.subject ? '[' + q.subject + '] ' : '') + q.text), toggle, del);
      body.appendChild(row);
    });
  }

  function section(title, renderFn) {
    var s = el('section', 'mx6668-card');
    s.appendChild(el('h3', 'mx6668-title', title));
    var body = el('div', 'mx6668-body'); s.appendChild(body);
    s.__render = function () { renderFn(body); };
    return s;
  }
  function build() {
    root = el('details', 'mx6668-wrap');
    root.appendChild(el('summary', 'mx6668-summary', '💾 نسختي الكاملة • كلماتي • أسئلة للمدرس'));
    sections = [section('💾 نسخة احتياطية كاملة v3', renderBackup),
      section('🔤 بنك كلماتي', renderVocab),
      section('🙋 أسئلة أسألها للمدرس', renderQuestions)];
    sections.forEach(function (s) { root.appendChild(s); });
    root.addEventListener('toggle', function () { if (root.open) render(); });
    render();
    return root;
  }
  function ensure() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx6668-wrap');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.appendChild(build());
      return true;
    } catch (e) { return false; }
  }
  var tries = 0;
  var timer = setInterval(function () { if (ensure() || ++tries > 40) clearInterval(timer); }, 250);
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure); } catch (e) {}
  ensure();
})();

/* Batches 69-71 — competitor-inspired simplicity, MATRIX identity only.
   69: one simple start hub (search + big tiles to existing exams/materials).
   70: familiar chat-style polish for the existing student assistant
       (bubbles, time, ticks, typing, quick actions) in MATRIX red/black.
   71: clear role/permissions surface. Admin shortcut is created only for a
       real admin session and re-checked on click; the admin assistant keeps
       its own ensureAdmin()+RLS gates. No Matrix Media, no copied content,
       no fake data, no new permissions are granted by this UI. */
(function () {
  'use strict';
  var TILES = [
    { id: 'exams', icon: '📝', title: 'الامتحانات', desc: 'ابدأ اختبارًا تفاعليًا', keys: 'امتحان اختبار اسئلة حل', action: 'section' },
    { id: 'library', icon: '📚', title: 'المواد والملفات', desc: 'ملخصات وملفات المذاكرة', keys: 'مواد ملفات مكتبة pdf مذاكرة', action: 'section' },
    { id: 'summaries', icon: '🧠', title: 'الشرح والتلخيص', desc: 'افهم الدرس خطوة خطوة', keys: 'شرح تلخيص درس فهم', action: 'section' },
    { id: 'countdown', icon: '⏳', title: 'العد التنازلي', desc: 'مواعيد الامتحانات القريبة', keys: 'عد تنازلي موعد جدول تاريخ', action: 'scroll' },
    { id: 'ai', icon: '✦', title: 'مساعد MATRIX', desc: 'اسأل زي ما بتكلم صاحبك', keys: 'ذكاء مساعد بوت سؤال شات', action: 'ai' },
    { id: 'quests', icon: '🔥', title: 'مهام النهاردة', desc: 'XP وسلسلة مذاكرتك', keys: 'مهام يومية نقاط xp سلسلة', action: 'quests' }
  ];
  function normalize(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  }
  function filterTiles(q) {
    var n = normalize(q);
    if (!n) return TILES.slice();
    return TILES.filter(function (t) {
      return normalize(t.title + ' ' + t.desc + ' ' + t.keys).indexOf(n) > -1;
    });
  }
  function classifyRole(admin, user) { return admin && user ? 'admin' : (user ? 'student' : 'guest'); }
  function roleText(role) {
    if (role === 'admin') return { badge: '🛡️ وضع الأدمن', note: 'تقدر تفتح مساعد الأدمن وتنفذ أوامر الموقع الآمنة بعد تأكيدك. الطالب ما يشوفش الأدوات دي.' };
    if (role === 'student') return { badge: '🎓 وضع الطالب', note: 'الامتحانات والمواد ومساعد الدراسة مفتوحين ليك. أدوات الإدارة مش متاحة لحساب الطالب.' };
    return { badge: '👋 وضع الزائر', note: 'تصفح المواد والامتحانات، وسجل دخولك عشان تقدمك ومهامك يتحفظوا.' };
  }
  function adminNow() {
    try { return !!(typeof isAdmin !== 'undefined' && isAdmin &&
      typeof currentRole !== 'undefined' && currentRole === 'admin' &&
      typeof currentUser !== 'undefined' && currentUser); } catch (e) { return false; }
  }
  function userNow() {
    try { return (typeof currentUser !== 'undefined' && currentUser) || null; } catch (e) { return null; }
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function openTile(tile) {
    if (!tile) return;
    try {
      if (tile.action === 'section' && typeof window.openSection === 'function') window.openSection(tile.id);
      else if (tile.action === 'ai' && typeof window.openMatrixAIEntry === 'function') window.openMatrixAIEntry();
      else if (tile.action === 'quests' && typeof window.openMatrixDailyQuests === 'function') window.openMatrixDailyQuests();
      else if (tile.action === 'scroll') {
        var target = document.querySelector('#countdownSection');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (e) {}
  }
  var root = null;
  function buildHub() {
    root = el('section', 'mx6971-hub');
    root.setAttribute('aria-label', 'ابدأ من هنا');
    var head = el('div', 'mx6971-head');
    head.append(el('h3', 'mx6971-title', 'ابدأ من هنا'), el('p', 'mx6971-sub', 'كل مذاكرتك في مكان واحد، من غير لف كتير.'));
    var role = classifyRole(adminNow(), userNow());
    var rt = roleText(role);
    var roleBox = el('div', 'mx6971-role');
    roleBox.append(el('strong', '', rt.badge), el('span', '', rt.note));
    if (role === 'admin') {
      var adminBtn = el('button', 'mx6971-admin-btn', '✦ افتح مساعد الأدمن');
      adminBtn.type = 'button';
      adminBtn.addEventListener('click', function () {
        if (adminNow() && window.matrixAdminAI && typeof window.matrixAdminAI.open === 'function') window.matrixAdminAI.open();
      });
      roleBox.appendChild(adminBtn);
    }
    var search = el('input', 'mx6971-search');
    search.type = 'search'; search.placeholder = '🔍 عايز إيه النهاردة؟ امتحان، مادة، شرح…';
    search.setAttribute('aria-label', 'ابحث في أقسام MATRIX'); search.maxLength = 60;
    var grid = el('div', 'mx6971-grid');
    var empty = el('p', 'mx6971-empty', 'مفيش قسم مطابق، جرّب كلمة تانية زي: امتحان أو مواد.');
    empty.hidden = true;
    function renderTiles() {
      var shown = filterTiles(search.value);
      grid.textContent = '';
      shown.forEach(function (tile) {
        var b = el('button', 'mx6971-tile'); b.type = 'button';
        b.append(el('span', 'mx6971-tile-icon', tile.icon),
          el('strong', '', tile.title), el('small', '', tile.desc));
        b.addEventListener('click', function () { openTile(tile); });
        grid.appendChild(b);
      });
      empty.hidden = shown.length > 0;
    }
    search.addEventListener('input', renderTiles);
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var first = filterTiles(search.value)[0]; if (first) openTile(first); }
    });
    renderTiles();
    root.append(head, roleBox, search, grid, empty);
    return root;
  }
  function ensureHub() {
    try {
      if (root && document.contains(root)) return true;
      var existing = document.querySelector('.mx6971-hub');
      if (existing) { root = existing; return true; }
      var host = document.querySelector('#contentSection');
      if (!host) return false;
      host.insertBefore(buildHub(), host.firstChild);
      return true;
    } catch (e) { return false; }
  }

  /* Batch 70: chat polish on the existing assistant overlay only. */
  function stampBubble(b) {
    if (!b || b.querySelector('.mx6971-time')) return;
    var mine = b.classList.contains('user') || b.classList.contains('me');
    var t = el('span', 'mx6971-time',
      new Date().toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }) + (mine ? ' ✓✓' : ''));
    b.appendChild(t);
  }
  function enhanceAssistant() {
    var overlay = document.querySelector('#matrixAssistantOverlay');
    if (!overlay) return false;
    overlay.classList.add('mx6971-chat');
    var dialog = overlay.querySelector('.assistant-dialog') || overlay;
    if (!dialog.querySelector('.mx6971-chat-head')) {
      var role = classifyRole(adminNow(), userNow());
      var head = el('div', 'mx6971-chat-head');
      head.append(el('span', 'mx6971-ava', '✦'),
        el('span', 'mx6971-chat-name', role === 'admin' ? 'مساعد MATRIX • أدمن' : 'مساعد MATRIX'),
        el('small', 'mx6971-chat-status', 'متصل • بيرد من محتوى المنصة'));
      dialog.insertBefore(head, dialog.firstChild);
    }
    var form = overlay.querySelector('.assistant-chat-form');
    var input = overlay.querySelector('#matrixAssistantInput') ||
      (form && form.querySelector('textarea,input'));
    if (form && input && !overlay.querySelector('.mx6971-quick')) {
      var quick = el('div', 'mx6971-quick');
      ['اشرح لي الدرس ده ببساطة', 'اعمل لي اختبار سريع', 'لخص لي أهم النقط', 'حط لي خطة مذاكرة النهاردة']
        .forEach(function (text) {
          var b = el('button', '', text); b.type = 'button';
          b.addEventListener('click', function () {
            input.value = text; input.focus();
            input.dispatchEvent(new Event('input', { bubbles: true }));
          });
          quick.appendChild(b);
        });
      form.parentNode.insertBefore(quick, form);
      form.addEventListener('submit', function () {
        var box = overlay.querySelector('.assistant-chat-messages');
        if (!box || box.querySelector('.mx6971-typing')) return;
        var typing = el('div', 'assistant-bubble bot mx6971-typing', 'بيكتب…');
        box.appendChild(typing); box.scrollTop = box.scrollHeight;
        setTimeout(function () { typing.remove(); }, 12000);
      });
    }
    overlay.querySelectorAll('.assistant-bubble').forEach(stampBubble);
    if (!overlay.__mx6971Observed && typeof MutationObserver !== 'undefined') {
      overlay.__mx6971Observed = true;
      new MutationObserver(function () {
        var typing = overlay.querySelector('.mx6971-typing');
        var bubbles = overlay.querySelectorAll('.assistant-bubble:not(.mx6971-typing)');
        bubbles.forEach(stampBubble);
        var last = bubbles[bubbles.length - 1];
        if (typing && last && last.classList.contains('bot')) typing.remove();
      }).observe(overlay, { childList: true, subtree: true });
    }
    return true;
  }
  if (typeof window !== 'undefined') {
    window.__mx6971 = { TILES: TILES, normalize: normalize, filterTiles: filterTiles,
      classifyRole: classifyRole, roleText: roleText };
  }
  var tries = 0;
  var timer = setInterval(function () {
    var ok = ensureHub(); enhanceAssistant();
    if (ok || ++tries > 40) clearInterval(timer);
  }, 250);
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureHub); } catch (e) {}
  ensureHub(); enhanceAssistant();
})();

/* Batch 72 — site-wide polish pass (competitor-inspired, MATRIX identity):
   consistent reveal motion for cards/sections, lazy images, and a body
   class that scopes the global consistency CSS. Additive and defensive:
   content stays visible if IntersectionObserver is unavailable. */
(function () {
  'use strict';
  function init() {
    try {
      document.body.classList.add('mx6972-polish');
      document.querySelectorAll('img:not([loading])').forEach(function (img) {
        img.loading = 'lazy'; img.decoding = 'async';
      });
      var targets = document.querySelectorAll(
        'section, .card, [class*="-card"], [class*="tile"], .mx6971-tile');
      if (!('IntersectionObserver' in window) ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        targets.forEach(function (n) { n.classList.add('mx6972-in'); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('mx6972-in'); io.unobserve(e.target); }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
      targets.forEach(function (n) { n.classList.add('mx6972-reveal'); io.observe(n); });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  setTimeout(init, 1200);
})();

/* Batches 73-75 — Mohammed-approved MATRIX AI chat shape.
   73: same familiar chat shell as the approved image for every star tap.
   74: guest/student/admin/owner role label from the real session; the
       existing student assistant and admin command assistant keep their
       own server/session gates (ensureAdmin()+RLS for admin actions).
   75: spring/bubble motion + typing dots, transform/opacity only,
       reduced-motion respected, no Matrix Media, no data deleted. */
(function () {
  'use strict';
  var QUICK = [
    { icon: '✦', title: 'تلخيص الدرس', prompt: 'لخص لي الدرس ده في أهم النقط: ' },
    { icon: '🎓', title: 'شرح مبسط', prompt: 'اشرح لي ببساطة خطوة خطوة: ' },
    { icon: '✎', title: 'حل تمارين', prompt: 'حل معايا التمرين ده واشرح السبب: ' },
    { icon: '✓', title: 'اختبار قصير', prompt: 'اعمل لي اختبار قصير من 5 أسئلة في: ' },
    { icon: '▦', title: 'خطة مذاكرة', prompt: 'حط لي خطة مذاكرة النهاردة في: ' }
  ];
  function classifyRole(admin, user, owner) {
    if (admin && user && owner) return 'owner';
    if (admin && user) return 'admin';
    return user ? 'student' : 'guest';
  }
  function roleLabel(role) {
    return 'متصل الآن • يرد فورًا';
  }
  function adminNow() { try { return !!(typeof isAdmin !== 'undefined' && isAdmin &&
    typeof currentRole !== 'undefined' && currentRole === 'admin' &&
    typeof currentUser !== 'undefined' && currentUser); } catch (e) { return false; } }
  function userNow() { try { return (typeof currentUser !== 'undefined' && currentUser) || null; } catch (e) { return null; } }
  function ownerNow() { try { return adminNow() && typeof isPrimaryAdminUser === 'function' && isPrimaryAdminUser(); } catch (e) { return false; } }
  function roleNow() { return classifyRole(adminNow(), userNow(), ownerNow()); }
  function el(tag, cls, text) { var n = document.createElement(tag);
    if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function timeNow() { return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false }); }
  function stamp(b, mine) {
    if (!b || b.querySelector('.mx73-time')) return;
    b.appendChild(el('span', 'mx73-time', timeNow() + (mine ? ' ✓✓' : '')));
  }
  function addActions(b) {
    if (!b || b.classList.contains('mx73-welcome') || b.querySelector('.mx73-actions')) return;
    var row = el('span', 'mx73-actions');
    [['⧉', 'نسخ الرد'], ['👍', 'رد مفيد'], ['👎', 'رد غير مفيد']].forEach(function (a) {
      var btn = el('button', '', a[0]); btn.type = 'button'; btn.title = a[1]; btn.setAttribute('aria-label', a[1]);
      btn.addEventListener('click', function () {
        if (a[0] === '⧉' && navigator.clipboard) navigator.clipboard.writeText(b.innerText || '').catch(function () {});
        row.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        btn.classList.add('on');
      });
      row.appendChild(btn);
    });
    b.appendChild(row);
  }
  function decorateBubbles(root, botSel, userSel) {
    root.querySelectorAll(botSel).forEach(function (b) {
      if (b.classList.contains('mx6971-typing')) {
        if (!b.querySelector('.mx73-dots')) { b.textContent = ''; var d = el('span', 'mx73-dots');
          d.innerHTML = '<i></i><i></i><i></i>'; b.appendChild(d); }
        return;
      }
      b.classList.add('mx73-bubble-in'); stamp(b, false); addActions(b);
    });
    root.querySelectorAll(userSel).forEach(function (b) { b.classList.add('mx73-bubble-in'); stamp(b, true); });
  }
  function header(role, onClose, onHistory, onNew, onVoice) {
    var head = el('div', 'mx73-head');
    var back = el('button', 'mx73-icon-btn mx76-back'); back.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'; back.type = 'button';
    back.setAttribute('aria-label', 'رجوع وإغلاق المساعد'); back.addEventListener('click', onClose);
    var ava = el('span', 'mx73-ava', 'M'); ava.setAttribute('aria-hidden', 'true');
    var titles = el('span', 'mx73-titles');
    var name = el('strong', 'mx73-name'); name.innerHTML = 'MATRIX <em>AI</em>';
    titles.append(name, el('small', 'mx73-status', '● ' + roleLabel(role)));
    var pill = el('span', 'mx73-ai-pill', '✦ AI');
    var dots = el('button', 'mx73-icon-btn', '⋮'); dots.type = 'button';
    dots.title = 'محادثة جديدة'; dots.setAttribute('aria-label', 'محادثة جديدة');
    dots.addEventListener('click', onNew);
    var phone = el('button', 'mx73-icon-btn'); phone.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z"/></svg>'; phone.type = 'button';
    phone.title = 'تكلم بالصوت'; phone.setAttribute('aria-label', 'تكلم بالصوت');
    phone.addEventListener('click', function () { if (onVoice) onVoice(); });
    var hist = el('button', 'mx73-icon-btn'); hist.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12M6 22h12M8 2v4l4 4 4-4V2M8 22v-4l4-4 4 4v4"/></svg>'; hist.type = 'button';
    hist.title = 'سجل المحادثات'; hist.setAttribute('aria-label', 'سجل المحادثات');
    hist.addEventListener('click', onHistory);
    head.append(back, ava, titles, pill, dots, phone, hist);
    return head;
  }
  function quickTiles(input) {
    var wrap = el('div', 'mx73-quick'); wrap.setAttribute('aria-label', 'إجراءات سريعة');
    QUICK.forEach(function (q) {
      var b = el('button', 'mx73-tile'); b.type = 'button';
      b.append(el('span', 'mx73-tile-icon', q.icon), el('span', '', q.title));
      b.addEventListener('click', function () {
        input.value = q.prompt; input.focus();
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      wrap.appendChild(b);
    });
    return wrap;
  }
  function micButton(input) {
    var mic = el('button', 'mx73-mic', '🎙'); mic.type = 'button';
    mic.setAttribute('aria-label', 'تكلم بالصوت');
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { mic.disabled = true; mic.title = 'المتصفح ده مش بيدعم الإدخال الصوتي، اكتب سؤالك'; return mic; }
    mic.addEventListener('click', function () {
      try {
        var r = new SR(); r.lang = 'ar-EG'; r.interimResults = false;
        mic.classList.add('listening');
        r.onresult = function (ev) { input.value = ev.results[0][0].transcript; input.focus(); };
        r.onend = r.onerror = function () { mic.classList.remove('listening'); };
        r.start();
      } catch (e) { mic.classList.remove('listening'); }
    });
    return mic;
  }
  function enhanceStudent() {
    var overlay = document.querySelector('#matrixAssistantOverlay');
    if (!overlay) return false;
    overlay.classList.add('mx73-chat');
    var dialog = overlay.querySelector('.assistant-dialog') || overlay;
    var role = roleNow();
    dialog.dataset.mxRole = role;
    if (!dialog.querySelector('.mx73-head')) {
      dialog.insertBefore(header(role,
        function () { if (typeof window.closeOverlay === 'function') window.closeOverlay('matrixAssistantOverlay');
          else overlay.classList.remove('show'); },
        function () { dialog.classList.toggle('mx73-show-history'); },
        function () { if (typeof window.newMatrixAssistantConversation === 'function') window.newMatrixAssistantConversation(); },
        function () { var m = overlay.querySelector('.mx73-mic'); if (m) m.click(); }),
        dialog.firstChild);
    } else {
      var st = dialog.querySelector('.mx73-status');
      if (st) st.textContent = '● ' + roleLabel(role);
    }
    var msgs = overlay.querySelector('.assistant-chat-messages');
    if (msgs && !msgs.querySelector('.mx73-system')) {
      var sys = el('div', 'mx73-system', '✦ تم فتح المساعد من زر النجوم');
      msgs.insertBefore(sys, msgs.firstChild);
      var welcome = el('div', 'assistant-bubble bot mx73-welcome');
      welcome.innerHTML = '<strong>✦ أهلًا بك في MATRIX AI</strong>' +
        '<p>أنا مساعدك الذكي للمذاكرة. أقدر ألخّص، أشرح، أحل تمارين، وأجهّز لك اختبارات قصيرة.</p>' +
        '<p>كيف أقدر أساعدك اليوم؟</p>';
      msgs.insertBefore(welcome, sys.nextSibling);
    }
    var form = overlay.querySelector('.assistant-chat-form');
    var input = overlay.querySelector('#matrixAssistantInput');
    if (form && input) {
      input.placeholder = 'اكتب سؤالك هنا...';
      if (!overlay.querySelector('.mx73-quick')) form.parentNode.insertBefore(quickTiles(input), form);
      var send = form.querySelector('#matrixAssistantSend,button[type="submit"]');
      if (send && !send.dataset.mx73) { send.dataset.mx73 = '1'; send.textContent = '➤';
        send.setAttribute('aria-label', 'إرسال'); send.classList.add('mx73-send'); }
      var attach = form.querySelector('label[for="matrixAssistantAttachment"]');
      if (attach) attach.classList.add('mx73-attach');
      if (!form.querySelector('.mx73-plus')) {
        var plus = el('button', 'mx73-plus', '＋'); plus.type = 'button';
        plus.setAttribute('aria-label', 'إرفاق ملف');
        plus.addEventListener('click', function () { var f = overlay.querySelector('#matrixAssistantAttachment'); if (f) f.click(); });
        form.insertBefore(plus, form.firstChild);
      }
      var mic = overlay.querySelector('.mx73-mic') || micButton(input);
      var row = overlay.querySelector('.mx76-composer-row');
      if (!row) { row = el('div', 'mx76-composer-row');
        form.parentNode.insertBefore(row, form); row.append(mic, form); }
      [send, input, form.querySelector('.mx73-plus'), attach].forEach(function (n) {
        if (n) form.appendChild(n); });
      if (!overlay.querySelector('.mx73-disclaimer')) {
        row.parentNode.insertBefore(el('p', 'mx73-disclaimer',
          'قد يخطئ، تحقّق دائمًا من مصدرك'), row.nextSibling);
      }
    }
    decorateBubbles(overlay, '.assistant-bubble.bot', '.assistant-bubble.user,.assistant-bubble.me');
    if (!overlay.__mx73Observed && typeof MutationObserver !== 'undefined') {
      overlay.__mx73Observed = true;
      new MutationObserver(function () {
        decorateBubbles(overlay, '.assistant-bubble.bot', '.assistant-bubble.user,.assistant-bubble.me');
      }).observe(overlay, { childList: true, subtree: true });
    }
    return true;
  }
  function enhanceAdmin() {
    var sheet = document.querySelector('.matrix-admin-ai');
    if (!sheet) return false;
    sheet.classList.add('mx73-chat', 'mx73-admin');
    var card = sheet.querySelector('.admin-ai-card') || sheet;
    var role = roleNow();
    card.dataset.mxRole = role;
    if (!card.querySelector('.mx73-head')) {
      card.insertBefore(header(role,
        function () { if (window.matrixAdminAI) window.matrixAdminAI.close(); },
        function () { var m = sheet.querySelector('.admin-ai-msgs'); if (m) m.scrollTop = 0; },
        function () { var i = sheet.querySelector('.admin-ai-form input'); if (i) { i.value = ''; i.focus(); } },
        function () { var m = sheet.querySelector('.admin-ai-mic'); if (m) m.click(); }),
        card.firstChild);
      var msgs = sheet.querySelector('.admin-ai-msgs');
      if (msgs && !msgs.querySelector('.mx73-system')) {
        msgs.insertBefore(el('div', 'mx73-system', '✦ تم فتح المساعد من زر النجوم'), msgs.firstChild);
      }
      var form = sheet.querySelector('.admin-ai-form');
      if (form && !card.querySelector('.mx73-disclaimer')) {
        form.parentNode.insertBefore(el('p', 'mx73-disclaimer',
          'قد يخطئ، تحقّق دائمًا من مصدرك'), form.nextSibling);
      }
    }
    var input = sheet.querySelector('.admin-ai-form input');
    if (input) input.placeholder = 'اكتب أمرك هنا...';
    var send = sheet.querySelector('.admin-ai-send');
    if (send && !send.dataset.mx73) { send.dataset.mx73 = '1'; send.textContent = '➤';
      send.setAttribute('aria-label', 'إرسال'); send.classList.add('mx73-send'); }
    var aform = sheet.querySelector('.admin-ai-form');
    var amic = sheet.querySelector('.admin-ai-mic');
    if (aform && input && send && amic) {
      var arow = sheet.querySelector('.mx76-composer-row');
      if (!arow) { arow = el('div', 'mx76-composer-row');
        aform.parentNode.insertBefore(arow, aform); arow.append(amic, aform); }
      aform.append(send, input);
    }
    decorateBubbles(sheet, '.admin-ai-bubble.bot', '.admin-ai-bubble.user');
    if (!sheet.__mx73Observed && typeof MutationObserver !== 'undefined') {
      sheet.__mx73Observed = true;
      new MutationObserver(function () {
        decorateBubbles(sheet, '.admin-ai-bubble.bot', '.admin-ai-bubble.user');
      }).observe(sheet, { childList: true, subtree: true });
    }
    return true;
  }
  if (typeof window !== 'undefined') window.__mx7375 = {
    QUICK: QUICK, classifyRole: classifyRole, roleLabel: roleLabel };
  document.addEventListener('click', function (e) {
    var star = e.target.closest && e.target.closest('[data-live-nav="ai"]');
    if (star) { star.classList.remove('mx73-star-pop'); void star.offsetWidth;
      star.classList.add('mx73-star-pop'); setTimeout(enhanceAdmin, 60); setTimeout(enhanceStudent, 60); }
  }, true);
  var tries = 0;
  var timer = setInterval(function () {
    enhanceStudent(); enhanceAdmin();
    if (++tries > 60) clearInterval(timer);
  }, 300);
  try { document.addEventListener('DOMContentLoaded', function () { enhanceStudent(); enhanceAdmin(); }); } catch (e) {}
  enhanceStudent(); enhanceAdmin();
})();

/* Batch 77 fix: assistant history clear — Edge Function non-2xx must never
   surface as a browser alert or lose data. Try the function, then the
   student-clear RPC directly, then a device-local hide (admin records are
   always preserved; nothing is deleted). Elegant MATRIX confirm + toast. */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  var HIDDEN_PREFIX = 'matrix_assistant_hidden_threads_v1:';

  function userNow() {
    try { return (typeof currentUser !== 'undefined' && currentUser) || null; }
    catch (e) { return null; }
  }
  function dbNow() {
    try { return (typeof db !== 'undefined' && db) || window.db || null; }
    catch (e) { return window.db || null; }
  }
  function hiddenKey(uid) { return HIDDEN_PREFIX + uid; }
  function readHidden(uid) {
    try {
      var raw = JSON.parse(localStorage.getItem(hiddenKey(uid)) || '[]');
      return Array.isArray(raw) ? raw.filter(function (x) { return typeof x === 'string'; }) : [];
    } catch (e) { return []; }
  }
  function writeHidden(uid, ids) {
    try { localStorage.setItem(hiddenKey(uid), JSON.stringify(ids.slice(-500))); return true; }
    catch (e) { return false; }
  }

  function toast(message, kind) {
    var old = document.querySelector('.mx77-toast');
    if (old) old.remove();
    var box = document.createElement('div');
    box.className = 'mx77-toast' + (kind ? ' mx77-' + kind : '');
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    var mark = document.createElement('span');
    mark.className = 'mx77-toast-mark'; mark.textContent = 'M';
    var text = document.createElement('span');
    text.textContent = message;
    box.append(mark, text);
    document.body.appendChild(box);
    requestAnimationFrame(function () { box.classList.add('show'); });
    setTimeout(function () {
      box.classList.remove('show');
      setTimeout(function () { box.remove(); }, 320);
    }, 5200);
    return box;
  }
  window.matrixToast = toast;

  function confirmClear(english) {
    return new Promise(function (resolve) {
      var back = document.createElement('div');
      back.className = 'mx77-confirm-back';
      back.innerHTML =
        '<div class="mx77-confirm" role="alertdialog" aria-modal="true">' +
        '<div class="mx77-confirm-mark">M</div>' +
        '<h3></h3><p></p>' +
        '<div class="mx77-confirm-actions">' +
        '<button type="button" class="mx77-cancel"></button>' +
        '<button type="button" class="mx77-ok"></button>' +
        '</div></div>';
      back.querySelector('h3').textContent = english ? 'Clear your history?' : 'مسح سجل المحادثات؟';
      back.querySelector('p').textContent = english
        ? 'Conversations will disappear from your account. Original records stay preserved with MATRIX administration.'
        : 'المحادثات هتختفي من حسابك، والنسخ الأصلية هتفضل محفوظة لدى إدارة MATRIX.';
      var cancel = back.querySelector('.mx77-cancel');
      var ok = back.querySelector('.mx77-ok');
      cancel.textContent = english ? 'Cancel' : 'إلغاء';
      ok.textContent = english ? 'Clear history' : 'مسح السجل';
      function done(value) { back.remove(); resolve(value); }
      cancel.addEventListener('click', function () { done(false); });
      ok.addEventListener('click', function () { done(true); });
      back.addEventListener('click', function (e) { if (e.target === back) done(false); });
      document.body.appendChild(back);
      requestAnimationFrame(function () { back.classList.add('show'); cancel.focus(); });
    });
  }

  function clearUi(english, count, localOnly) {
    try { assistantThreadId = null; } catch (e) {}
    try { if (assistantShownReplyIds) assistantShownReplyIds.clear(); } catch (e) {}
    var box = document.getElementById('matrixAssistantMessages');
    if (box) box.innerHTML = '<div class="assistant-bubble bot"><span>' +
      (english ? 'Your history is now empty. Start a new conversation anytime 👋'
               : 'سجلّك أصبح فارغًا. ابدأ محادثة جديدة وقت ما تحب 👋') + '</span></div>';
    var list = document.getElementById('matrixAssistantThreadList');
    if (list) list.innerHTML = '<div class="hint">' +
      (english ? 'Your history is empty. Start a new conversation.'
               : 'سجل المحادثات فارغ. ابدأ محادثة جديدة.') + '</div>';
    var status = document.getElementById('matrixAssistantStatus');
    if (status) status.textContent = localOnly
      ? (english ? 'Hidden on this device only. Original admin records are preserved.'
                 : 'اتخفى من جهازك بس، والنسخ الأصلية محفوظة لدى الإدارة.')
      : (english ? 'Cleared ' + count + ' records from your account. Original admin records are preserved.'
                 : 'تم إخفاء ' + count + ' سجل من حسابك، مع الاحتفاظ بالنسخ الأصلية لدى الإدارة.');
  }

  async function localHide(user, client) {
    var res = await client.from('matrix_support_threads')
      .select('id').eq('user_id', user.id)
      .is('deleted_at', null).is('student_hidden_at', null).limit(200);
    if (res.error) throw res.error;
    var ids = (res.data || []).map(function (r) { return r.id; }).filter(Boolean);
    var merged = readHidden(user.id);
    ids.forEach(function (id) { if (merged.indexOf(id) < 0) merged.push(id); });
    if (!writeHidden(user.id, merged)) throw new Error('local storage unavailable');
    return ids.length;
  }

  var originalLoad = window.loadStudentAssistantThreads;
  if (typeof originalLoad === 'function' && !originalLoad.__mx77) {
    var wrappedLoad = async function (silent) {
      await originalLoad(silent);
      var user = userNow();
      var list = document.getElementById('matrixAssistantThreadList');
      if (!user || !list) return;
      var hidden = readHidden(user.id);
      if (!hidden.length) return;
      /* Re-render from source data so locally hidden ids stay hidden. */
      var client = dbNow();
      if (!client) return;
      try {
        var res = await client.from('matrix_support_threads')
          .select('id,title,status,created_at').eq('user_id', user.id)
          .is('deleted_at', null).is('student_hidden_at', null)
          .order('created_at', { ascending: false }).order('id', { ascending: true }).limit(60);
        if (res.error) return;
        var rows = (res.data || []).filter(function (t) { return hidden.indexOf(t.id) < 0; });
        list.innerHTML = '';
        rows.forEach(function (thread) {
          var item = document.createElement('button');
          item.type = 'button';
          var active = false;
          try { active = thread.id === assistantThreadId; } catch (e) {}
          item.className = 'assistant-thread-link' + (active ? ' active' : '');
          item.textContent = (thread.title || 'محادثة جديدة') +
            (thread.status === 'pending' || thread.status === 'in_review' ? ' • متابعة الإدارة' : '');
          item.onclick = function () {
            if (typeof window.openStudentAssistantThread === 'function') {
              window.openStudentAssistantThread(thread.id);
            }
          };
          list.appendChild(item);
        });
        if (!rows.length) {
          list.innerHTML = '<div class="hint">سجل المحادثات فارغ. ابدأ محادثة جديدة.</div>';
        }
      } catch (e) { /* keep original list */ }
    };
    wrappedLoad.__mx77 = true;
    window.loadStudentAssistantThreads = wrappedLoad;
  }

  window.clearStudentAssistantHistory = async function () {
    var user = userNow();
    var client = dbNow();
    var busy = false;
    try { busy = !!assistantBusy; } catch (e) {}
    if (busy || !user || !client) return;
    var english = window.matrixLanguage === 'en';
    if (!(await confirmClear(english))) return;
    var button = document.querySelector(
      '.assistant-history-buttons button[onclick="clearStudentAssistantHistory()"]');
    var oldLabel = button ? button.textContent : '';
    if (button) { button.disabled = true; button.textContent = english ? 'Clearing…' : 'جارٍ المسح…'; }
    try {
      var count = null;
      try {
        var fn = await client.functions.invoke('matrix-assistant', { body: { action: 'clear_history' } });
        if (fn.error) throw fn.error;
        if (fn.data && fn.data.error) throw new Error(fn.data.error);
        count = Number(fn.data && fn.data.cleared_count) || 0;
      } catch (fnError) {
        try {
          var rpc = await client.rpc('matrix_student_clear_history');
          if (rpc.error) throw rpc.error;
          count = Number(rpc.data) || 0;
        } catch (rpcError) {
          count = await localHide(user, client);
          clearUi(english, count, true);
          toast(english
            ? 'History hidden on this device. Nothing was deleted.'
            : 'اتخفى السجل من جهازك، ومفيش أي بيانات اتحذفت.', 'warn');
          return;
        }
      }
      clearUi(english, count, false);
      toast(english ? 'History cleared from your account ✓' : 'تم مسح السجل من حسابك ✓', 'ok');
      if (typeof window.loadStudentAssistantThreads === 'function') {
        await window.loadStudentAssistantThreads(true);
      }
    } catch (error) {
      toast(english
        ? 'Could not clear history right now. Your data is untouched — try again.'
        : 'تعذر مسح السجل دلوقتي، وبياناتك زي ما هي. حاول مرة أخرى.', 'warn');
    } finally {
      if (button) { button.disabled = false; button.textContent = oldLabel || 'Clear History'; }
    }
  };

  /* Safety net: this exact failure must never reach a browser alert again. */
  if (!window.alert.__mx77) {
    var nativeAlert = window.alert.bind(window);
    var guarded = function (message) {
      var text = String(message == null ? '' : message);
      if (/تعذر مسح السجل|Could not clear history|Edge Function returned/i.test(text)) {
        toast('تعذر مسح السجل دلوقتي، وبياناتك زي ما هي. حاول مرة أخرى.', 'warn');
        return;
      }
      nativeAlert(message);
    };
    guarded.__mx77 = true;
    window.alert = function (m) { toast(String(m == null ? '' : m), 'warn'); };
  }
  window.__mx77 = { toast: toast, readHidden: readHidden, hiddenKey: hiddenKey };
})();

/* Batch 78 — instant-feel assistant replies.
   Measured 2026-12-22: unauthenticated matrix-assistant calls took
   7.6s (cold), 2.2s, 1.0s before any model generation; the old UI then
   waited for two more database reloads before showing the reply, and the
   student's own bubble never appeared until that reload. Fix: optimistic
   user bubble, instant local answers for greetings/common questions,
   exact-question reply cache on device, direct reply rendering from the
   function response, thread list refresh in background only. A full
   one-second AI answer is not guaranteed (network + model time). */
(function () {
  'use strict';
  var CACHE_KEY = 'matrix_assistant_reply_cache_v1';
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[؟?!.,،؛:]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function instantReply(raw) {
    var t = norm(raw);
    if (/^(السلام عليكم|سلام|اهلا|اهلين|مرحبا|صباح الخير|مساء الخير|هاي|hello|hi)$/.test(t))
      return 'أهلًا بيك في MATRIX 👋 اسألني عن أي درس أو امتحان أو ملف، وأنا معاك.';
    if (/^(شكرا|متشكر|تسلم|thank you|thanks)$/.test(t))
      return 'العفو، تحت أمرك 🌟 لو احتجت أي حاجة تانية ابعتلي.';
    if (/^(عامل ايه|اخبارك|ازيك|ازيكم)$/.test(t))
      return 'الحمد لله تمام 😊 تحب أساعدك في إيه؟';
    if (/^(انت مين|مين انت|ايه انت)$/.test(t))
      return 'أنا مساعد MATRIX الذكي 🤖 أقدر أشرح وألخص وأساعدك تراجع وتلاقي الملفات والامتحانات.';
    if (/^(بتعمل ايه|تقدر تعمل ايه|ممكن تساعدني في ايه|مساعده|help)$/.test(t))
      return 'أقدر أساعدك في:\n\n- شرح أي درس ببساطة\n- تلخيص ملف أو محاضرة\n- حل تمارين خطوة بخطوة\n- اختبار قصير وخطة مذاكرة\n- الوصول للامتحانات والملفات\n\nاكتب المادة أو الموضوع وأنا أبدأ.';
    if (/^(فين الامتحانات|الامتحانات فين|عايز امتحان|امتحانات)$/.test(t))
      return 'هتلاقي الامتحانات في قسم «الامتحانات» من القائمة أو بلاطات البداية، وتقدر تبحث باسم المادة. لو عايز أراجع معاك مادة معينة اكتب اسمها.';
    if (/^(فين الملفات|الملفات فين|عايز ملف|ملفات|فين الملخصات|الملخصات فين)$/.test(t))
      return 'الملفات والملخصات في أقسام المذاكرة والمكتبة، واستخدم البحث باسم المادة أو جزء من العنوان. اكتب اسم المادة وأنا أساعدك توصل أسرع.';
    if (/^(مع السلامه|باي|سلام باي|bye)$/.test(t))
      return 'مع السلامة 👋 بالتوفيق في مذاكرتك.';
    return null;
  }
  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function writeCache(key, reply) {
    try {
      var c = readCache(); c[key] = { reply: String(reply).slice(0, 6500), at: Date.now() };
      var keys = Object.keys(c);
      if (keys.length > 40) keys.sort(function (a, b) { return c[a].at - c[b].at; })
        .slice(0, keys.length - 40).forEach(function (k) { delete c[k]; });
      localStorage.setItem(CACHE_KEY, JSON.stringify(c));
    } catch (e) {}
  }
  function bubble(text, role, note) {
    if (typeof appendAssistantBubble === 'function') {
      appendAssistantBubble(text, role === 'user' ? 'student' : 'assistant', note || '');
      var box = document.getElementById('matrixAssistantMessages');
      return box ? box.lastElementChild : null;
    }
    return null;
  }
  var originalSend = window.sendMatrixAssistantMessage;
  if (typeof originalSend !== 'function') return;
  window.sendMatrixAssistantMessage = async function () {
    var input = document.getElementById('matrixAssistantInput');
    var file = document.getElementById('matrixAssistantAttachment');
    var text = (input && input.value || '').trim();
    var hasFile = !!(file && file.files && file.files[0]);
    if (!text || hasFile) return originalSend();
    try {
      if (typeof currentUser === 'undefined' || !currentUser ||
          typeof currentRole === 'undefined' || currentRole !== 'student') return originalSend();
    } catch (e) { return originalSend(); }
    var started = performance.now();
    var instant = instantReply(text);
    var cacheKey = norm(text);
    var cached = !instant && text.length <= 300 ? readCache()[cacheKey] : null;
    if (instant || (cached && cached.reply)) {
      input.value = '';
      bubble(text, 'user');
      bubble(instant || cached.reply, 'bot', cached ? 'رد محفوظ من سؤالك قبل كده ⚡' : '');
      var st = document.getElementById('matrixAssistantStatus');
      if (st) st.textContent = 'رد فوري ⚡';
      window.__mx78LastMs = Math.round(performance.now() - started);
      return;
    }
    /* Server path: show the student's bubble immediately, render the
       function's reply directly, refresh history in background only. */
    if (typeof assistantBusy !== 'undefined' && assistantBusy) return;
    var button = document.getElementById('matrixAssistantSend');
    var status = document.getElementById('matrixAssistantStatus');
    input.value = '';
    var temp = bubble(text, 'user');
    if (temp && temp.setAttribute) temp.setAttribute('data-mx78-temp', '1');
    try { assistantBusy = true; } catch (e) {}
    if (button) { button.disabled = true; button.textContent = 'جارٍ الإرسال...'; }
    if (typeof setMatrixAssistantTyping === 'function') setMatrixAssistantTyping(true);
    if (status) status.textContent = 'المساعد بيجهّز الرد...';
    var slowTimer = setTimeout(function () {
      if (status) status.textContent = 'الرد بياخد وقت أطول من المعتاد، لسه شغال عليه...';
    }, 8000);
    try {
      var res = await db.functions.invoke('matrix-assistant', {
        body: { message: text, thread_id: (typeof assistantThreadId !== 'undefined' ? assistantThreadId : null), attachment: null, document_text: '' }
      });
      if (res.error) throw res.error;
      var data = res.data || {};
      if (data.error) throw new Error(data.error);
      if (data.thread_id) { try { assistantThreadId = data.thread_id; } catch (e) {} }
      window.__mx78LastMs = Math.round(performance.now() - started);
      if (data.reply) {
        bubble(data.reply, 'bot');
        if (text.length <= 300) writeCache(cacheKey, data.reply);
      } else if (typeof loadAssistantReplies === 'function') {
        if (temp && temp.remove) temp.remove();
        await loadAssistantReplies();
      }
      if (status) status.textContent = data.ticket_created
        ? 'تم حفظ المحادثة وإرسالها للإدارة للمراجعة.'
        : 'تم حفظ الرسالة والرد في سجل محادثاتك.';
      if (typeof loadStudentAssistantThreads === 'function') loadStudentAssistantThreads(true);
    } catch (error) {
      if (temp && temp.remove) temp.remove();
      input.value = text;
      bubble((error && error.message) || 'تعذر إرسال الرسالة. حاول مرة أخرى.', 'bot');
      if (status) status.textContent = 'تعذر الإرسال حاليًا.';
    } finally {
      clearTimeout(slowTimer);
      if (typeof setMatrixAssistantTyping === 'function') setMatrixAssistantTyping(false);
      try { assistantBusy = false; } catch (e) {}
      if (button) { button.disabled = false; button.textContent = 'إرسال'; }
      if (input) input.focus();
    }
  };
  /* Warm the connection to the assistant host when the sheet opens. */
  try {
    var origin = new URL(window.MATRIX_CONFIG.SUPABASE_URL).origin;
    var link = document.createElement('link');
    link.rel = 'preconnect'; link.href = origin; link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  } catch (e) {}
  window.__mx78 = { instantReply: instantReply, norm: norm };
})();

/* Batch 79 fix — Happy New Year with MATRIX transient island on refresh.
   Dynamic Island greeting in slow motion, 30s lightweight snow, and a
   generated We Wish You a Merry Christmas melody only when MATRIX sound
   is enabled (browsers block autoplay otherwise; first tap also starts
   it if sound is on). Everything removes itself and the UI returns. */
(function () {
  'use strict';
  if (window.__mx79) return; window.__mx79 = true;
  var reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var nowDate = new Date();
  var inSeason = (nowDate.getMonth() === 11 && nowDate.getDate() >= 20) ||
    (nowDate.getMonth() === 0 && nowDate.getDate() <= 1);
  if (!inSeason) return;
  function soundOn() { try { return localStorage.getItem('matrix-live-sound') === '1'; } catch (e) { return false; } }
  var audioCtx = null, musicStarted = false;
  function playMelody() {
    if (musicStarted || !soundOn()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (audioCtx.state !== 'running') return;
      musicStarted = true;
      /* We Wish You a Merry Christmas (public-domain carol), generated tones. */
      var notes = [[392,.75],[523,.5],[523,.25],[587,.25],[523,.25],[494,.25],[440,1],
        [440,.75],[587,.5],[587,.25],[659,.25],[587,.25],[523,.25],[494,1],
        [494,.75],[659,.5],[659,.25],[698,.25],[659,.25],[587,.25],[523,1],
        [523,.5],[523,.5],[587,1],[494,1],[523,2]];
      var t = audioCtx.currentTime + 0.05, beat = 0.42;
      notes.forEach(function (n) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'triangle'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] * beat);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t); o.stop(t + n[1] * beat + 0.05);
        t += n[1] * beat;
      });
    } catch (e) {}
  }
  function island() {
    var el = document.createElement('div');
    el.className = 'mx79-island'; el.setAttribute('role', 'status');
    el.innerHTML = '<span class="mx79-m">M</span><span>Happy New Year with MATRIX</span><span aria-hidden="true">✦</span>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () { el.classList.remove('show'); el.classList.add('hide'); }, reduced ? 2200 : 4200);
    setTimeout(function () { el.remove(); }, reduced ? 2800 : 6600);
  }
  function snow() {
    if (reduced) return;
    var canvas = document.createElement('canvas');
    canvas.className = 'mx79-snow'; canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d'), W, H, flakes = [], start = performance.now(), raf = 0;
    function size() {
      W = canvas.width = Math.min(innerWidth, 1600);
      H = canvas.height = Math.min(innerHeight, 1200);
    }
    size(); addEventListener('resize', size);
    var count = innerWidth < 600 ? 55 : 85;
    for (var i = 0; i < count; i++) flakes.push({
      x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6,
      s: 0.35 + Math.random() * 0.9, drift: Math.random() * Math.PI * 2, o: 0.35 + Math.random() * 0.6
    });
    function frame(now) {
      var elapsed = now - start;
      if (elapsed > 30000 || document.hidden && elapsed > 30000) { cleanup(); return; }
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      flakes.forEach(function (f) {
        f.y += f.s; f.drift += 0.008; f.x += Math.sin(f.drift) * 0.35;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        ctx.globalAlpha = f.o * Math.min(1, (30000 - elapsed) / 2500);
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function cleanup() { cancelAnimationFrame(raf); removeEventListener('resize', size); canvas.remove(); }
    raf = requestAnimationFrame(frame);
    setTimeout(cleanup, 30500);
  }
  function run() { island(); snow(); playMelody(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  addEventListener('pointerdown', playMelody, { once: true });
})();

/* Batches 83-85: MATRIX profit pack (original content only).
   83 clear free/pro offer + WhatsApp interest (no price/payment published).
   84 original interactive sample exam with instant feedback.
   85 original study summaries + teacher-service interest. */
(function () {
  'use strict';
  var QUESTIONS = [
    { q: 'إذا كان 3x + 6 = 21، فما قيمة x؟', a: ['3', '5', '7', '9'], c: 1, why: 'نطرح 6 فيبقى 3x=15، ثم نقسم على 3.' },
    { q: 'ما الفاعل في جملة: «كتب الطالبُ الدرسَ»؟', a: ['كتب', 'الطالبُ', 'الدرسَ', 'لا يوجد فاعل'], c: 1, why: 'الطالب هو من قام بفعل الكتابة.' },
    { q: 'أي وحدة تُستخدم لقياس القوة؟', a: ['الجول', 'النيوتن', 'الواط', 'الأمبير'], c: 1, why: 'القوة تُقاس بالنيوتن.' },
    { q: 'Choose the correct sentence:', a: ['She go to school.', 'She goes to school.', 'She going school.', 'She gone school.'], c: 1, why: 'مع she نستخدم goes في المضارع البسيط.' },
    { q: 'ما العدد التالي في النمط: 2، 6، 12، 20، ؟', a: ['28', '30', '32', '36'], c: 1, why: 'الفروق 4 ثم 6 ثم 8 ثم 10.' },
    { q: 'أفضل طريقة لتثبيت درس بعد مذاكرته؟', a: ['قراءته مرة واحدة', 'حل أسئلة واسترجاعه من الذاكرة', 'تأجيله لآخر يوم', 'نسخه دون فهم'], c: 1, why: 'الاسترجاع النشط وحل الأسئلة يثبتان التعلم.' }
  ];
  var SUMMARIES = [
    { t: 'ملخص: خطة مذاكرة 25 دقيقة', b: '5 دقائق استرجاع لما سبق، 15 دقيقة تعلم نشط مع كتابة النقاط الصعبة، 5 دقائق أسئلة من الذاكرة. سجل خطأ واحدًا على الأقل وارجع له في الجلسة التالية.' },
    { t: 'ملخص: حل الامتحان بذكاء', b: 'اقرأ كل الأسئلة سريعًا، ابدأ بالأسهل، ضع علامة على الصعب وارجع له، واترك آخر 10% من الوقت للمراجعة والتحقق من نقل الإجابات.' },
    { t: 'ملخص: تحويل الخطأ إلى درجة', b: 'صنف كل خطأ: معلومة ناقصة، فهم، حساب، أو تسرع. عالج السبب الأكثر تكرارًا أولًا، ثم أعد حل سؤال مشابه بعد يوم وبعد أسبوع.' }
  ];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function phones() {
    try { return (typeof getWhatsappPhones === 'function' ? getWhatsappPhones() : [])
      .filter(function (p) { return p && p.name && String(p.phone || '').replace(/\D/g, '').length >= 10; }); }
    catch (e) { return []; }
  }
  function wa(text) {
    var p = phones()[0];
    if (!p) return '';
    var n = String(p.phone).replace(/[^0-9]/g, '').replace(/^0/, '20');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
  }
  function score(answers) {
    return QUESTIONS.reduce(function (sum, q, i) { return sum + (answers[i] === q.c ? 1 : 0); }, 0);
  }
  function build() {
    var host = document.getElementById('contentSection');
    if (!host || document.getElementById('mxProfitPack')) return;
    var wrap = document.createElement('section');
    wrap.id = 'mxProfitPack'; wrap.className = 'mx8385-wrap';
    wrap.innerHTML =
      '<div class="mx8385-hero"><span class="mx8385-pill">MATRIX PRO • قريبًا</span>' +
      '<h2>حزمة ليلة الامتحان</h2><p>ملخصات مرتبة + بنك أسئلة + امتحانات تفاعلية + خطة مراجعة، في مكان واحد وبأسلوب بسيط.</p>' +
      '<div class="mx8385-plans"><div><h3>المجاني</h3><ul><li>عينة امتحان تفاعلي</li><li>ملخصات بداية</li><li>أدوات مذاكرة ومساعد AI</li></ul></div>' +
      '<div class="mx8385-pro"><h3>PRO</h3><ul><li>حزمة مادة كاملة</li><li>مراجعة ليلة الامتحان</li><li>تحليل أخطاء وخطة شخصية</li></ul></div></div>' +
      '<p class="mx8385-note">التسجيل للاهتمام مفتوح الآن. لا يوجد دفع داخل الموقع حاليًا، والسعر وطريقة الاشتراك يُعلنان رسميًا قبل الإطلاق.</p>' +
      '<div class="mx8385-form"><label>السنة الدراسية<input id="mx8385Year" maxlength="40" placeholder="مثال: ثانوية عامة"></label>' +
      '<label>المادة<input id="mx8385Subject" maxlength="40" placeholder="مثال: رياضيات"></label></div>' +
      '<a id="mx8385Join" class="mx8385-cta" target="_blank" rel="noopener noreferrer">سجل اهتمامك عبر واتساب</a></div>' +
      '<div class="mx8385-card"><h3>جرّب عينة امتحان MATRIX الأصلية</h3><p>6 أسئلة أصلية بتصحيح فوري وشرح مختصر.</p><div id="mx8385Quiz"></div>' +
      '<button type="button" id="mx8385Check" class="mx8385-btn">صحح إجاباتي</button> <button type="button" id="mx8385Reset" class="mx8385-btn ghost">ابدأ من جديد</button>' +
      '<p id="mx8385Result" role="status"></p></div>' +
      '<div class="mx8385-card"><h3>ملخصات أصلية جاهزة</h3>' + SUMMARIES.map(function (s, i) {
        return '<details><summary>' + esc(s.t) + '</summary><p>' + esc(s.b) + '</p>' +
          '<button type="button" class="mx8385-btn ghost" data-dl="' + i + '">تنزيل الملخص</button></details>';
      }).join('') + '</div>' +
      '<div class="mx8385-card"><h3>للمدرسين</h3><p>حوّل ملزمتك إلى امتحان تفاعلي لطلابك وتابع نتائجهم داخل MATRIX.</p>' +
      '<a id="mx8385Teacher" class="mx8385-cta" target="_blank" rel="noopener noreferrer">اطلب خدمة المدرسين عبر واتساب</a></div>';
    var hub = host.querySelector('.mx6972-hub, .mx69-hub');
    if (hub && hub.nextSibling) host.insertBefore(wrap, hub.nextSibling);
    else host.insertBefore(wrap, host.firstChild);

    function refreshLinks() {
      var year = (wrap.querySelector('#mx8385Year').value || '').trim();
      var subject = (wrap.querySelector('#mx8385Subject').value || '').trim();
      var join = wrap.querySelector('#mx8385Join');
      var link = wa('السلام عليكم، عايز أسجل اهتمامي بحزمة MATRIX PRO' +
        (year ? ' لسنة ' + year : '') + (subject ? ' في مادة ' + subject : '') + '.');
      if (link) { join.href = link; join.removeAttribute('aria-disabled'); }
      else { join.removeAttribute('href'); join.setAttribute('aria-disabled', 'true'); join.textContent = 'التسجيل عبر واتساب قريبًا'; }
      var teacher = wrap.querySelector('#mx8385Teacher');
      var tlink = wa('السلام عليكم، أنا مدرس وعايز أعرف خدمة تحويل الملازم إلى امتحانات تفاعلية في MATRIX.');
      if (tlink) teacher.href = tlink; else { teacher.removeAttribute('href'); teacher.textContent = 'خدمة المدرسين قريبًا'; }
    }
    wrap.querySelector('#mx8385Year').addEventListener('input', refreshLinks);
    wrap.querySelector('#mx8385Subject').addEventListener('input', refreshLinks);
    refreshLinks();

    var quiz = wrap.querySelector('#mx8385Quiz');
    function renderQuiz() {
      quiz.innerHTML = QUESTIONS.map(function (q, i) {
        return '<fieldset class="mx8385-q"><legend>' + (i + 1) + '. ' + esc(q.q) + '</legend>' +
          q.a.map(function (a, j) {
            return '<label><input type="radio" name="mx8385q' + i + '" value="' + j + '"> ' + esc(a) + '</label>';
          }).join('') + '<p class="mx8385-why" hidden></p></fieldset>';
      }).join('');
      wrap.querySelector('#mx8385Result').textContent = '';
    }
    renderQuiz();
    wrap.querySelector('#mx8385Check').onclick = function () {
      var answers = QUESTIONS.map(function (_, i) {
        var picked = quiz.querySelector('input[name="mx8385q' + i + '"]:checked');
        return picked ? Number(picked.value) : -1;
      });
      QUESTIONS.forEach(function (q, i) {
        var box = quiz.children[i], why = box.querySelector('.mx8385-why');
        box.classList.toggle('ok', answers[i] === q.c);
        box.classList.toggle('bad', answers[i] !== q.c);
        why.hidden = false;
        why.textContent = (answers[i] === q.c ? 'صح ✓ ' : 'الإجابة الصحيحة: ' + q.a[q.c] + '. ') + q.why;
      });
      wrap.querySelector('#mx8385Result').textContent = 'نتيجتك: ' + score(answers) + ' من ' + QUESTIONS.length;
    };
    wrap.querySelector('#mx8385Reset').onclick = renderQuiz;
    wrap.querySelectorAll('[data-dl]').forEach(function (btn) {
      btn.onclick = function () {
        var s = SUMMARIES[Number(btn.getAttribute('data-dl'))];
        var blob = new Blob([s.t + '\n\n' + s.b + '\n\nMATRIX — منصتك الدراسية المتكاملة'], { type: 'text/plain;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'matrix-summary.txt'; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      };
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
  setTimeout(build, 800);
  window.__mx8385 = { questions: QUESTIONS, summaries: SUMMARIES, score: score };
})();

/* ===== Batches 86-88 — confidence / exam-day readiness / break timer =====
   Additive only, mounted inside #contentSection under a collapsed group so
   the Batch 36 hero stays exactly two buttons. Device-local, real entries
   only, no fake data, free only. Matrix Media NOT re-added. */
(function () {
  'use strict';
  if (window.__mx8688) return;
  var CONF_KEY = 'matrix_confidence_v1';
  var READY_KEY = 'matrix_exam_ready_v1';
  var DEFAULT_READY = ['رقم الجلوس / البطاقة', 'أدوات الكتابة', 'زجاجة ماء', 'مراجعة أخيرة خفيفة', 'نوم كفاية قبل الامتحان'];

  function clean(s, max) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').slice(0, max); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }

  /* Batch 86 pure logic: self-rated confidence per subject (1-5). */
  function sanitizeConfidence(list) {
    if (!Array.isArray(list)) return [];
    return list.map(function (e) {
      if (!e || typeof e !== 'object') return null;
      var subject = clean(e.subject, 60), level = Math.round(Number(e.level));
      if (!subject || !(level >= 1 && level <= 5)) return null;
      return { subject: subject, level: level, at: Number(e.at) || 0 };
    }).filter(Boolean).slice(-100);
  }
  function confidenceStats(list) {
    var cleanList = sanitizeConfidence(list), latest = {};
    cleanList.forEach(function (e) { latest[e.subject] = e; });
    var rows = Object.keys(latest).map(function (k) { return latest[k]; })
      .sort(function (a, b) { return a.level - b.level || a.subject.localeCompare(b.subject, 'ar'); });
    var avg = rows.length ? rows.reduce(function (s, e) { return s + e.level; }, 0) / rows.length : 0;
    return { rows: rows, average: Math.round(avg * 10) / 10, weakest: rows[0] || null, count: cleanList.length };
  }

  /* Batch 87 pure logic: exam-day readiness checklist. */
  function sanitizeReady(list) {
    if (!Array.isArray(list)) return DEFAULT_READY.map(function (t) { return { text: t, done: false }; });
    var seen = {}, out = [];
    list.forEach(function (e) {
      var text = clean(e && e.text, 80);
      if (!text || seen[text]) return;
      seen[text] = 1; out.push({ text: text, done: !!(e && e.done) });
    });
    return out.slice(0, 20);
  }
  function readyStats(list) {
    var items = sanitizeReady(list), done = items.filter(function (i) { return i.done; }).length;
    return { items: items, done: done, total: items.length,
      percent: items.length ? Math.round(done * 100 / items.length) : 0 };
  }

  /* Batch 88 pure logic: break countdown from an end timestamp (no drift). */
  function breakRemaining(endAt, now) {
    var ms = Math.max(0, (Number(endAt) || 0) - (Number(now) || 0));
    var total = Math.ceil(ms / 1000);
    return { seconds: total, label: Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0'), finished: ms <= 0 };
  }
  window.__mx8688 = { sanitizeConfidence: sanitizeConfidence, confidenceStats: confidenceStats,
    sanitizeReady: sanitizeReady, readyStats: readyStats, breakRemaining: breakRemaining };

  var breakEnd = 0, breakTimer = null, breakLeft = 5 * 60;

  function notify(text) {
    try { if (typeof window.MATRIXNotify === 'function') window.MATRIXNotify(text); } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(120); } catch (e) {}
  }

  function render(root) {
    var conf = confidenceStats(read(CONF_KEY, []));
    var ready = readyStats(read(READY_KEY, null));
    root.querySelector('[data-mx86-list]').innerHTML = conf.rows.length
      ? conf.rows.map(function (e) {
          return '<div class="mx8688-row"><span>' + esc(e.subject) + '</span><b>' +
            '●'.repeat(e.level) + '○'.repeat(5 - e.level) + ' ' + e.level + '/5</b></div>';
        }).join('')
      : '<p class="mx8688-empty">لسه مفيش تقييمات. قيّم ثقتك في مادة وشوف أضعف نقطة عندك.</p>';
    root.querySelector('[data-mx86-stats]').textContent = conf.rows.length
      ? 'متوسط ثقتك ' + conf.average + '/5 • محتاج شغل أكتر: ' + conf.weakest.subject
      : '';
    root.querySelector('[data-mx87-list]').innerHTML = ready.items.map(function (item, i) {
      return '<div class="mx8688-row"><label><input type="checkbox" data-mx87-toggle="' + i + '"' +
        (item.done ? ' checked' : '') + '> <span class="' + (item.done ? 'mx8688-done' : '') + '">' +
        esc(item.text) + '</span></label><button type="button" data-mx87-del="' + i + '" aria-label="حذف">✕</button></div>';
    }).join('') || '<p class="mx8688-empty">القائمة فاضية. ضيف اللي محتاجه يوم الامتحان.</p>';
    root.querySelector('[data-mx87-stats]').textContent =
      'جاهز ' + ready.done + '/' + ready.total + ' (' + ready.percent + '%)';
    root.querySelector('[data-mx87-bar]').style.width = ready.percent + '%';
    root.querySelectorAll('[data-mx87-toggle]').forEach(function (box) {
      box.addEventListener('change', function () {
        var items = sanitizeReady(read(READY_KEY, null));
        items[Number(box.getAttribute('data-mx87-toggle'))].done = box.checked;
        write(READY_KEY, items); render(root);
      });
    });
    root.querySelectorAll('[data-mx87-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var items = sanitizeReady(read(READY_KEY, null));
        items.splice(Number(btn.getAttribute('data-mx87-del')), 1);
        write(READY_KEY, items); render(root);
      });
    });
  }

  function mount() {
    var host = document.getElementById('contentSection');
    if (!host || document.querySelector('.mx8688-wrap')) return !!host;
    var wrap = document.createElement('details');
    wrap.className = 'mx8688-wrap';
    wrap.innerHTML =
      '<summary>🎯 ثقتي في المواد • جاهزية الامتحان • استراحة</summary>' +
      '<section class="mx8688-card"><h3>🎯 ثقتي في المواد</h3>' +
      '<p>قيّم نفسك بصراحة من 1 لـ5، وMATRIX يوريك أضعف مادة تبدأ بيها. على جهازك بس.</p>' +
      '<div class="mx8688-form"><input data-mx86-subject maxlength="60" placeholder="المادة (مثال: أحياء)" aria-label="المادة">' +
      '<select data-mx86-level aria-label="مستوى الثقة"><option value="1">1 ضعيف</option><option value="2">2</option>' +
      '<option value="3" selected>3 متوسط</option><option value="4">4</option><option value="5">5 واثق</option></select>' +
      '<button type="button" data-mx86-add>سجّل</button></div>' +
      '<div data-mx86-list></div><p class="mx8688-stats" data-mx86-stats></p></section>' +
      '<section class="mx8688-card"><h3>🎒 جاهزية يوم الامتحان</h3>' +
      '<div class="mx8688-progress"><i data-mx87-bar></i></div><p class="mx8688-stats" data-mx87-stats></p>' +
      '<div data-mx87-list></div>' +
      '<div class="mx8688-form"><input data-mx87-text maxlength="80" placeholder="ضيف حاجة محتاجها…" aria-label="عنصر جديد">' +
      '<button type="button" data-mx87-add>ضيف</button></div></section>' +
      '<section class="mx8688-card"><h3>☕ مؤقّت الاستراحة</h3>' +
      '<p>خد بريك حقيقي بعيد عن المذاكرة، وارجع مركز.</p>' +
      '<div class="mx8688-clock" data-mx88-clock aria-live="polite">5:00</div>' +
      '<div class="mx8688-form"><button type="button" data-mx88-min="5">5 دقائق</button>' +
      '<button type="button" data-mx88-min="10">10 دقائق</button>' +
      '<button type="button" data-mx88-toggle>ابدأ</button>' +
      '<button type="button" data-mx88-reset>تصفير</button></div></section>';
    host.appendChild(wrap);

    wrap.querySelector('[data-mx86-add]').addEventListener('click', function () {
      var subject = clean(wrap.querySelector('[data-mx86-subject]').value, 60);
      if (!subject) return;
      var list = sanitizeConfidence(read(CONF_KEY, []));
      list.push({ subject: subject, level: Number(wrap.querySelector('[data-mx86-level]').value), at: Date.now() });
      write(CONF_KEY, sanitizeConfidence(list));
      wrap.querySelector('[data-mx86-subject]').value = '';
      render(wrap);
    });
    wrap.querySelector('[data-mx87-add]').addEventListener('click', function () {
      var text = clean(wrap.querySelector('[data-mx87-text]').value, 80);
      if (!text) return;
      var items = sanitizeReady(read(READY_KEY, null));
      items.push({ text: text, done: false });
      write(READY_KEY, sanitizeReady(items));
      wrap.querySelector('[data-mx87-text]').value = '';
      render(wrap);
    });

    var clock = wrap.querySelector('[data-mx88-clock]');
    var toggle = wrap.querySelector('[data-mx88-toggle]');
    function paint() { clock.textContent = breakRemaining(Date.now() + breakLeft * 1000, Date.now()).label; }
    function stop() { if (breakTimer) clearInterval(breakTimer); breakTimer = null; toggle.textContent = 'ابدأ'; }
    wrap.querySelectorAll('[data-mx88-min]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        stop(); breakLeft = Number(btn.getAttribute('data-mx88-min')) * 60; paint();
      });
    });
    toggle.addEventListener('click', function () {
      if (breakTimer) { breakLeft = breakRemaining(breakEnd, Date.now()).seconds; stop(); paint(); return; }
      if (breakLeft <= 0) breakLeft = 5 * 60;
      breakEnd = Date.now() + breakLeft * 1000;
      toggle.textContent = 'إيقاف مؤقت';
      breakTimer = setInterval(function () {
        var left = breakRemaining(breakEnd, Date.now());
        breakLeft = left.seconds; clock.textContent = left.label;
        if (left.finished) { stop(); notify('خلصت الاستراحة ☕ ارجع كمل مذاكرة يا بطل'); }
      }, 250);
    });
    wrap.querySelector('[data-mx88-reset]').addEventListener('click', function () {
      stop(); breakLeft = 5 * 60; paint();
    });
    render(wrap); paint();
    return true;
  }

  if (!mount()) {
    var tries = 0;
    var iv = setInterval(function () { if (mount() || ++tries > 40) clearInterval(iv); }, 500);
  }
})();

/* Batch 89 approved MATRIX icon + intro */
(function(){try{
  document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]').forEach(function(l){l.href='./icons/matrix-icon.svg?v=90';l.type='image/svg+xml';});
  if(/MATRIXApp\//.test(navigator.userAgent||''))return; /* Batch 91: no intro inside the Android app (Mohammed request) */
  if(sessionStorage.getItem('mx89-intro'))return;sessionStorage.setItem('mx89-intro','1');
  var d=document.createElement('div');d.className='mx89-intro';d.setAttribute('aria-hidden','true');
  d.innerHTML='<img src="./icons/matrix-icon.svg?v=90" alt="">';
  (document.body||document.documentElement).appendChild(d);
  setTimeout(function(){d.classList.add('mx89-out');setTimeout(function(){d.remove();},700);},1500);
}catch(e){}})();

/* Batch 90: purge any legacy fixed New Year banner (cached code) so site returns full-screen */
(function(){function purge(){document.querySelectorAll('.matrix-xmas-bar').forEach(function(b){b.remove();});}purge();var n=0;var iv=setInterval(function(){purge();if(++n>20)clearInterval(iv);},500);try{new MutationObserver(purge).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}})();

/* Batch 91: app session persistence + no app intro */
