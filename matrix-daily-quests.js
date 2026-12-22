'use strict';
(function () {
  const state = { data: null, tab: 'quests', quest: null, attempt: null, questions: [], secondsPerQuestion: 30, timer: null, saveTimer: null, answers: [], answerPending: false, mode: 'one_by_one', selectedNotifications: new Set() };
  let overlay, content, badge, toastTimer;

  function user() { return typeof currentUser !== 'undefined' && currentUser ? currentUser : null; }
  function admin() { return typeof currentRole !== 'undefined' && currentRole === 'admin'; }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, function (char) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
    });
  }
  function notify(message, type) {
    if (window.MATRIXNotify) window.MATRIXNotify(message, type || 'info');
    else console.info(message);
  }
  async function api(action, payload) {
    if (typeof db === 'undefined' || !db?.functions?.invoke) throw new Error('خدمة MATRIX غير جاهزة. حدّث الصفحة وحاول مجددًا.');
    const result = await db.functions.invoke('matrix-daily-quests', { body: Object.assign({ action: action }, payload || {}) });
    if (result.error) {
      const body = result.data;
      throw new Error(body?.error || result.error.message || 'تعذر الاتصال بخدمة المهام اليومية.');
    }
    if (result.data?.error) throw new Error(result.data.error);
    return result.data || {};
  }
  function stopTimer() {
    if (state.timer) clearInterval(state.timer);
    state.timer = null;
    if (state.saveTimer) clearTimeout(state.saveTimer);
    state.saveTimer = null;
  }
  function ensureUi() {
    if (overlay) return;
    const topbar = document.querySelector('.matrix-topbar');
    if (topbar && !document.getElementById('matrixDailyQuestBell')) {
      const bell = document.createElement('button');
      bell.type = 'button';
      bell.id = 'matrixDailyQuestBell';
      bell.className = 'matrix-dq-bell';
      bell.setAttribute('aria-label', 'مركز الإشعارات والمهام اليومية');
      bell.title = 'الإشعارات والمهام اليومية';
      bell.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span id="matrixDailyQuestBellCount" hidden>0</span>';
      bell.addEventListener('click', function () { openMatrixNotifications(); });
      topbar.appendChild(bell);
      badge = bell.querySelector('span');
    }
    const menu = document.querySelector('.site-menu-list');
    if (menu && !document.getElementById('matrixDailyQuestMenuButton')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'matrixDailyQuestMenuButton';
      button.className = 'matrix-dq-menu-button';
      button.innerHTML = '<span aria-hidden="true">⚔</span><span><strong>المهام اليومية</strong><small>تحديات ونقاط ورتب MATRIX</small></span><b aria-hidden="true">‹</b>';
      button.addEventListener('click', function () {
        if (typeof closeSiteMenu === 'function') closeSiteMenu(true);
        openMatrixDailyQuests();
      });
      const leaderboard = document.getElementById('matrixLeaderboardMenuButton');
      if (leaderboard?.parentNode === menu) leaderboard.insertAdjacentElement('afterend', button);
      else menu.prepend(button);
    }
    const hero = document.querySelector('.matrix-home-hero-actions');
    if (hero && !document.getElementById('matrixDailyQuestHomeButton')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'matrixDailyQuestHomeButton';
      button.className = 'matrix-dq-home-button';
      button.innerHTML = '<span aria-hidden="true">⚔</span> المهام اليومية';
      button.addEventListener('click', openMatrixDailyQuests);
      hero.appendChild(button);
    }
    overlay = document.createElement('section');
    overlay.id = 'matrixDailyQuestOverlay';
    overlay.className = 'overlay matrix-dq-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = '<div class="matrix-dq-backdrop" data-dq-close></div><div class="matrix-dq-panel" role="region" aria-labelledby="matrixDQTitle"><header class="matrix-dq-header"><button type="button" class="matrix-dq-brand" data-dq-action="home" aria-label="العودة إلى الصفحة الرئيسية">MATRIX</button><div class="matrix-dq-page-title"><small>MATRIX SYSTEM</small><h2 id="matrixDQTitle">المهام اليومية</h2><p>مساحتك الشخصية للمهام والتنبيهات والإنجازات</p></div><button type="button" class="matrix-dq-close" data-dq-close aria-label="إغلاق">×</button></header><nav class="matrix-dq-tabs"><button type="button" data-dq-tab="quests" class="active">المهام</button><button type="button" data-dq-tab="notifications">الإشعارات <span id="matrixDQUnreadTab" hidden>0</span></button><button type="button" data-dq-tab="leaderboard">لوحة الشرف</button><button type="button" data-dq-tab="admin" id="matrixDQAdminTab" hidden>الإدارة</button></nav><div class="matrix-dq-content" id="matrixDailyQuestContent"></div></div>';
    document.body.appendChild(overlay);
    content = overlay.querySelector('#matrixDailyQuestContent');
    overlay.addEventListener('click', function (event) {
      const close = event.target.closest('[data-dq-close]');
      if (close) closeMatrixDailyQuests();
      const tab = event.target.closest('[data-dq-tab]');
      if (tab) { state.tab = tab.dataset.dqTab; history.pushState({ ...(history.state || {}), matrixDQ: true, matrixDQTab: state.tab }, '', location.pathname + location.search + '#matrix-' + state.tab); render(); }
      const action = event.target.closest('[data-dq-action]');
      if (action) handleAction(action);
    });
    overlay.addEventListener('change', function (event) {
      const choice = event.target.closest('[data-dq-choice]');
      if (choice) { updateAllAtOnceAnswer(choice); return; }
      const selectAll = event.target.closest('[data-dq-notification-select-all]');
      if (selectAll) {
        const ids = (state.data?.notifications || []).map(function (item) { return item.id; });
        state.selectedNotifications = new Set(selectAll.checked ? ids : []);
        syncNotificationSelectionUi();
        return;
      }
      const selected = event.target.closest('[data-dq-notification-select]');
      if (selected) {
        if (selected.checked) state.selectedNotifications.add(selected.dataset.id);
        else state.selectedNotifications.delete(selected.dataset.id);
        syncNotificationSelectionUi();
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && overlay.classList.contains('show')) closeMatrixDailyQuests();
    });
    window.addEventListener('popstate', function (event) {
      if (!overlay) return;
      if (event.state?.matrixDQ) { state.tab = ['quests','notifications','leaderboard'].includes(event.state.matrixDQTab) ? event.state.matrixDQTab : 'quests'; overlay.classList.add('show'); overlay.setAttribute('aria-hidden', 'false'); render(); }
      else if (overlay.classList.contains('show')) { overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); stopTimer(); }
    });
  }
  function unreadNotificationCount(data) {
    const count = Number(data && data.unread_notifications);
    if (Number.isFinite(count) && count >= 0) return count;
    return (data && data.notifications || []).filter(function (x) { return !x.read_at; }).length;
  }
  function setBadge(count) {
    const n = Number(count || 0);
    if (badge) { badge.textContent = n > 9 ? '9+' : String(n); badge.hidden = n < 1; }
    const tab = document.getElementById('matrixDQUnreadTab');
    if (tab) { tab.textContent = String(n); tab.hidden = n < 1; }
  }
  function showToast(notification) {
    const toast = document.createElement('div');
    toast.className = 'matrix-dq-toast';
    toast.innerHTML = '<span class="matrix-dq-toast-mark">!</span><div><strong>' + escapeHtml(notification.title) + '</strong><p>' + escapeHtml(notification.body) + '</p><button type="button">فتح مركز المهام</button></div><button type="button" class="matrix-dq-toast-close" aria-label="إغلاق">×</button>';
    document.body.appendChild(toast);
    const close = function () { toast.classList.add('hide'); setTimeout(function () { toast.remove(); }, 250); };
    toast.querySelector('.matrix-dq-toast-close').addEventListener('click', close);
    toast.querySelector('div button').addEventListener('click', function () { close(); openMatrixNotifications(); });
    toastTimer = setTimeout(close, 30000);
  }
  async function loadData() {
    const data = await api('list');
    state.data = data;
    const unread = (data.notifications || []).filter(function (x) { return !x.read_at; });
    setBadge(unreadNotificationCount(data));
    try {
      const seenKey = 'matrix_daily_quest_seen_notifications_v1';
      const seen = new Set(JSON.parse(localStorage.getItem(seenKey) || '[]'));
      const fresh = unread.find(function (x) { return !seen.has(x.id); });
      if (fresh) {
        showToast(fresh);
        seen.add(fresh.id);
        localStorage.setItem(seenKey, JSON.stringify(Array.from(seen).slice(-100)));
      }
    } catch (_) {}
    return data;
  }
  function openMatrixDailyQuests() {
    ensureUi();
    history.pushState({ ...(history.state || {}), matrixDQ: true, matrixDQTab: 'quests' }, '', location.pathname + location.search + '#matrix-quests');
    if (!overlay) return;
    stopTimer();
    state.tab = 'quests';
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    if (!user()) { state.data = null; render(); return; }
    renderLoading();
    loadData().then(render).catch(function (error) { renderError(error.message); });
  }
  function openMatrixNotifications() {
    ensureUi();
    history.pushState({ ...(history.state || {}), matrixDQ: true, matrixDQTab: 'notifications' }, '', location.pathname + location.search + '#matrix-notifications');
    if (!overlay) return;
    stopTimer();
    state.tab = 'notifications';
    state.selectedNotifications.clear();
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    if (!user()) { state.data = null; render(); return; }
    renderLoading();
    loadData().then(render).catch(function (error) { renderError(error.message); });
  }
  function closeMatrixDailyQuests() {
    if (!overlay) return;
    if (location.hash.startsWith('#matrix-')) history.replaceState({ matrixView: 'home' }, '', location.pathname + location.search);
    stopTimer();
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
  }
  function renderLoading() { if (content) content.innerHTML = '<div class="matrix-dq-loading"><span></span><span></span><span></span><p>جارٍ تحميل MATRIX SYSTEM</p></div>'; }
  function renderError(message) { if (content) content.innerHTML = '<div class="matrix-dq-empty"><strong>تعذر تحميل البيانات</strong><p>' + escapeHtml(message) + '</p><button type="button" data-dq-action="reload">إعادة المحاولة</button></div>'; }
  function render() {
    if (!content) return;
    const isAdmin = admin();
    const adminTab = document.getElementById('matrixDQAdminTab');
    if (adminTab) adminTab.hidden = !isAdmin;
    overlay.querySelectorAll('[data-dq-tab]').forEach(function (button) {
      button.classList.toggle('active', button.dataset.dqTab === state.tab);
    });
    if (state.tab === 'quests') renderQuests();
    else if (state.tab === 'notifications') renderNotifications();
    else if (state.tab === 'leaderboard') renderLeaderboard();
    else if (state.tab === 'admin' && isAdmin) renderAdmin();
    else { state.tab = 'quests'; renderQuests(); }
  }
  function renderAchievements(progress) {
    const xp = Math.max(0, Number(progress.total_xp || 0));
    const streak = Math.max(0, Number(progress.best_streak || 0), Number(progress.current_streak || 0));
    const milestones = [
      { title: 'شرارة البداية', detail: 'اجمع 100 نقطة خبرة', icon: '⚡', value: xp, target: 100 },
      { title: 'صاحب العزيمة', detail: 'اجمع 500 نقطة خبرة', icon: '🔥', value: xp, target: 500 },
      { title: 'المتقدم', detail: 'اجمع 1000 نقطة خبرة', icon: '◆', value: xp, target: 1000 },
      { title: 'رتبة النخبة', detail: 'اجمع 1500 نقطة خبرة', icon: '♛', value: xp, target: 1500 },
      { title: 'ثبات 3 أيام', detail: 'حافظ على سلسلة 3 أيام', icon: '◷', value: streak, target: 3 },
      { title: 'أسبوع من الالتزام', detail: 'حافظ على سلسلة 7 أيام', icon: '✦', value: streak, target: 7 },
      { title: 'نصف شهر', detail: 'حافظ على سلسلة 14 يومًا', icon: '✧', value: streak, target: 14 },
      { title: 'أسطورة MATRIX', detail: 'حافظ على سلسلة 30 يومًا', icon: '♜', value: streak, target: 30 }
    ];
    const unlocked = milestones.filter(item => item.value >= item.target).length;
    const cards = milestones.map(item => {
      const percentage = Math.min(100, Math.round(item.value / item.target * 100));
      const earned = item.value >= item.target;
      return '<article class="matrix-dq-achievement ' + (earned ? 'earned' : 'locked') + '"><span class="matrix-dq-achievement-icon" aria-hidden="true">' + item.icon + '</span><div class="matrix-dq-achievement-copy"><strong>' + item.title + '</strong><small>' + item.detail + '</small><div class="matrix-dq-achievement-progress"><i style="width:' + percentage + '%"></i></div><small class="matrix-dq-achievement-count">' + Math.min(item.value, item.target).toLocaleString('en-US') + ' / ' + item.target.toLocaleString('en-US') + (earned ? ' · مكتمل' : '') + '</small></div></article>';
    }).join('');
    return '<section class="matrix-dq-achievements" aria-label="أوسمة الإنجاز"><div class="matrix-dq-achievements-heading"><div><small>MATRIX ACHIEVEMENTS</small><h3>أوسمة الإنجاز</h3><p>تُفتح تلقائيًا حسب خبرتك وأفضل سلسلة أيام، دون التأثير على نقاطك أو محاولاتك.</p></div><strong>' + unlocked + ' / ' + milestones.length + '</strong></div><div class="matrix-dq-achievement-grid">' + cards + '</div></section>';
  }
  function renderQuests() {
    if (!user()) { content.innerHTML = '<div class="matrix-dq-empty"><strong>سجّل الدخول أولًا</strong><p>المهام اليومية متاحة للطلاب المسجلين في MATRIX.</p><button type="button" data-dq-action="close">إغلاق</button></div>'; return; }
    const data = state.data || {};
    if (data.handle_required) {
      content.innerHTML = '<div class="matrix-dq-handle"><div class="matrix-dq-rank-mark">M</div><h3>اختر اسم المنافسة</h3><p>اسم ثابت سيظهر في لوحة الشرف بدل بيانات حسابك. لا يمكن تغييره بعد التأكيد.</p><form id="matrixDQHandleForm"><input id="matrixDQHandle" minlength="3" maxlength="24" autocomplete="off" placeholder="مثال: MatrixStudent" required><button type="submit">تأكيد الاسم</button></form><small>من 3 إلى 24 حرفًا أو رقمًا أو شرطة سفلية.</small></div>';
      content.querySelector('#matrixDQHandleForm').addEventListener('submit', async function (event) {
        event.preventDefault();
        const handle = content.querySelector('#matrixDQHandle').value.trim();
        try { await api('claim_handle', { handle }); state.data = await api('list'); render(); }
        catch (error) { notify(error.message, 'error'); }
      });
      return;
    }
    const attempts = new Map((data.attempts || []).map(function (x) { return [x.quest_id, x]; }));
    const quests = data.quests || [];
    const progress = data.progress || {};
    try { window.dispatchEvent(new CustomEvent('matrix:progress', { detail: progress })); } catch (e) {}
    let html = '<div class="matrix-dq-profile"><div><small>YOUR MATRIX RANK</small><strong>' + escapeHtml(progress.rank || 'E') + '</strong></div><div><small>XP</small><strong>' + Number(progress.total_xp || 0).toLocaleString('en-US') + '</strong></div><div><small>STREAK</small><strong>' + Number(progress.current_streak || 0) + ' يوم</strong></div><div><small>POINTS</small><strong>' + Number(progress.total_points || 0).toLocaleString('en-US') + '</strong></div></div>';
    html += renderAchievements(progress);
    html += '<div class="matrix-dq-intro"><div><small>DAILY QUESTS · ' + escapeHtml(quests[0]?.quest_date || 'TODAY') + '</small><h3>اختر مستوى التحدي</h3><p>محاولة واحدة لكل مهمة. الوقت محسوب من خادم MATRIX.</p></div><span class="matrix-dq-intro-mark">⚔</span></div>';
    if (!quests.length) html += '<div class="matrix-dq-empty"><strong>لا توجد مهمة منشورة حاليًا</strong><p>سيتم تجهيز التحديات تلقائيًا عند موعد النشر اليومي.</p></div>';
    html += '<div class="matrix-dq-quest-grid">';
    quests.forEach(function (quest) {
      const attempt = attempts.get(quest.id);
      const completed = attempt && attempt.status !== 'in_progress';
      const started = attempt && attempt.status === 'in_progress';
      const levelName = quest.level === 'S' ? 'النخبة' : quest.level === 'A' ? 'المتقدم' : 'المبتدئ';
      const status = completed ? 'اكتملت المحاولة' : started ? 'لديك محاولة جارية' : 'متاح الآن';
      html += '<article class="matrix-dq-quest-card level-' + escapeHtml(quest.level) + '"><div class="matrix-dq-quest-top"><span class="matrix-dq-level">' + escapeHtml(quest.level) + '</span><span class="matrix-dq-status">' + status + '</span></div><h3>' + levelName + '</h3><p>' + escapeHtml(quest.description) + '</p><div class="matrix-dq-stats"><span><b>' + Number(quest.question_count) + '</b> سؤال</span><span><b>' + Math.ceil(Number(quest.duration_seconds) / 60) + '</b> دقيقة</span><span><b>' + Number(quest.points_perfect) + '</b> نقطة كاملة</span></div>';
      if (completed) html += '<div class="matrix-dq-completed">نتيجتك: ' + Number(attempt.percentage || 0) + '%</div>' + (admin() ? '<small>محاولة طالب محفوظة</small>' : '<button type="button" data-dq-action="result" data-attempt="' + escapeHtml(attempt.id) + '">عرض النتيجة</button>');
      else if (admin()) html += '<div class="matrix-dq-completed">منشورة للطلاب</div>';
      else html += '<button type="button" data-dq-action="' + (started ? 'resume' : 'choose-mode') + '" data-quest="' + escapeHtml(quest.id) + '" data-attempt="' + escapeHtml(attempt?.id || '') + '">' + (started ? 'استكمال المهمة' : 'ابدأ التحدي') + '</button>';
      html += '</article>';
    });
    html += '</div>';
    html += '<div class="matrix-dq-footnote">الأسئلة مأخوذة من بنوك الامتحانات المنشورة. لا تظهر الإجابات أو التفسيرات إلا بعد التسليم وفق إعدادات المصدر.</div>';
    if (!admin()) html += '<div class="matrix-dq-reset-area"><button type="button" class="matrix-dq-reset-trigger" data-dq-action="reset-progress">إعادة المستوى إلى الصفر ومسح إنجازاتي</button><p>يمكنك بدء رحلتك من جديد. سيُطلب منك تأكيد صريح قبل مسح نقاطك ومحاولاتك وسجل إنجازاتك.</p></div>';
    content.innerHTML = html;
  }
  function renderNotifications() {
    const rows = state.data?.notifications || [];
    const visibleIds = new Set(rows.map(function (item) { return item.id; }));
    state.selectedNotifications = new Set(Array.from(state.selectedNotifications).filter(function (id) { return visibleIds.has(id); }));
    let html = '<div class="matrix-dq-intro"><div><small>MATRIX NOTIFICATION CENTER</small><h3>مركز الإشعارات</h3><p>فتح المركز لا يغيّر حالة الإشعار؛ أنت تختار متى تقرأه أو تحذفه.</p></div><span class="matrix-dq-intro-mark">♢</span></div>';
    if (state.data?.notifications_limited) html += '<p class="matrix-dq-footnote" role="status">يتم عرض أحدث 50 إشعارًا فقط؛ قد توجد إشعارات أقدم محفوظة. زر حذف الكل يشمل السجل بالكامل.</p>';
    if (rows.length) {
      html += '<div class="matrix-dq-notification-tools"><label><input type="checkbox" data-dq-notification-select-all> تحديد الكل المعروض</label><span id="matrixDQSelectedCount">0 محدد</span><div><button type="button" data-dq-action="mark-all-read">تعليم الكل كمقروء</button><button type="button" data-dq-action="delete-selected" disabled>حذف المحدد</button><button type="button" class="danger" data-dq-action="delete-all-notifications">حذف الكل</button></div></div>';
    }
    if (!rows.length) html += '<div class="matrix-dq-empty"><strong>لا توجد إشعارات</strong><p>ستظهر هنا تنبيهات المهام اليومية والتحديثات.</p></div>';
    rows.forEach(function (item) {
      const id = escapeHtml(item.id);
      const selected = state.selectedNotifications.has(item.id);
      html += '<article class="matrix-dq-notification ' + (item.read_at ? '' : 'unread') + (selected ? ' selected' : '') + '" data-notification-row="' + id + '"><label class="matrix-dq-notification-pick"><input type="checkbox" data-dq-notification-select data-id="' + id + '"' + (selected ? ' checked' : '') + ' aria-label="تحديد الإشعار"><span class="matrix-dq-notification-dot"></span></label><div class="matrix-dq-notification-body"><strong>' + escapeHtml(item.title) + '</strong><p>' + escapeHtml(item.body) + '</p><small>' + new Date(item.created_at).toLocaleString('ar-EG') + '</small></div><div class="matrix-dq-notification-actions">' + (item.read_at ? '' : '<button type="button" data-dq-action="read" data-id="' + id + '">تمت القراءة</button>') + '<button type="button" class="danger" data-dq-action="delete-notification" data-id="' + id + '">حذف</button></div></article>';
    });
    content.innerHTML = html;
    syncNotificationSelectionUi();
  }
  function syncNotificationSelectionUi() {
    if (!content) return;
    const visibleIds = (state.data?.notifications || []).map(function (item) { return item.id; });
    const selectedCount = visibleIds.filter(function (id) { return state.selectedNotifications.has(id); }).length;
    const selectAll = content.querySelector('[data-dq-notification-select-all]');
    const selectedLabel = content.querySelector('#matrixDQSelectedCount');
    const deleteSelected = content.querySelector('[data-dq-action="delete-selected"]');
    if (selectedLabel) selectedLabel.textContent = selectedCount + ' محدد';
    if (deleteSelected) deleteSelected.disabled = selectedCount === 0;
    if (selectAll) {
      selectAll.checked = visibleIds.length > 0 && selectedCount === visibleIds.length;
      selectAll.indeterminate = selectedCount > 0 && selectedCount < visibleIds.length;
    }
    content.querySelectorAll('[data-notification-row]').forEach(function (row) {
      const checkbox = row.querySelector('[data-dq-notification-select]');
      row.classList.toggle('selected', !!checkbox?.checked);
    });
  }
  async function renderLeaderboard(period) {
    period = period || 'month';
    content.innerHTML = '<div class="matrix-dq-loading"><span></span><span></span><span></span><p>جارٍ تحميل لوحة الشرف</p></div>';
    try {
      const data = await api('leaderboard', { period });
      let html = '<div class="matrix-dq-intro"><div><small>MATRIX HALL OF FAME</small><h3>لوحة الشرف</h3><p>الترتيب حسب النقاط المكتسبة، دون عرض البريد أو بيانات الحساب.</p></div><span class="matrix-dq-intro-mark">🏆</span></div><div class="matrix-dq-periods"><button data-dq-action="period" data-period="week" class="' + (period === 'week' ? 'active' : '') + '">آخر 7 أيام</button><button data-dq-action="period" data-period="month" class="' + (period === 'month' ? 'active' : '') + '">آخر 30 يومًا</button><button data-dq-action="period" data-period="all_time" class="' + (period === 'all_time' ? 'active' : '') + '">دائم</button></div>';
      if (!data.leaders?.length) html += '<div class="matrix-dq-empty"><strong>لم تبدأ المنافسة بعد</strong><p>ستظهر النتائج بعد إكمال أول مهمة.</p></div>';
      html += '<div class="matrix-dq-leaders">';
      (data.leaders || []).forEach(function (leader, index) {
        html += '<div class="matrix-dq-leader ' + (leader.is_current_user ? 'current' : '') + '"><span class="matrix-dq-leader-place">' + (index + 1) + '</span><strong>' + escapeHtml(leader.handle) + (leader.is_current_user ? ' <small>أنت</small>' : '') + '</strong><span>رتبة ' + escapeHtml(leader.rank) + '</span><b>' + Number(leader.points).toLocaleString('en-US') + ' نقطة</b><small>' + Number(leader.quests) + ' مهام · ' + Number(leader.streak) + ' يوم متتالي</small></div>';
      });
      html += '</div>';
      content.innerHTML = html;
    } catch (error) { renderError(error.message); }
  }
  function renderAdmin() {
    content.innerHTML = '<div class="matrix-dq-intro"><div><small>ADMIN COMMAND</small><h3>إدارة المهام اليومية</h3><p>توليد المهام من بنوك الامتحانات المنشورة ومراجعة نتائج الطلاب.</p></div><span class="matrix-dq-intro-mark">⌘</span></div><div class="matrix-dq-admin-actions"><button type="button" data-dq-action="generate">توليد مهام اليوم الآن</button><button type="button" data-dq-action="reports">تقارير اليوم</button></div><div id="matrixDQAdminResults" class="matrix-dq-admin-results"><p>النشر التلقائي يعمل وفق جدولة منتصف الليل بتوقيت القاهرة.</p></div>';
  }
  function showModePicker(questId) {
    content.innerHTML = '<div class="matrix-dq-mode-picker"><small>CHOOSE YOUR MODE</small><h3>كيف تريد حل المهمة؟</h3><p>لكل سؤال 30 ثانية. في وضع جميع الأسئلة يكون الوقت الإجمالي 30 ثانية مضروبًا في عدد الأسئلة.</p><button type="button" data-dq-action="start-mode" data-quest="' + escapeHtml(questId) + '" data-mode="one_by_one"><strong>سؤال بسؤال</strong><small>انتقل للسؤال التالي بعد الإجابة أو انتهاء الوقت</small></button><button type="button" data-dq-action="start-mode" data-quest="' + escapeHtml(questId) + '" data-mode="all_at_once"><strong>عرض جميع الأسئلة</strong><small>حل كل الأسئلة في صفحة واحدة مع مؤقت إجمالي</small></button><button type="button" class="matrix-dq-back" data-dq-action="back">رجوع</button></div>';
  }
  async function startQuest(questId, mode) {
    renderLoading();
    const data = await api('start', { quest_id: questId, display_mode: mode });
    state.quest = data.quest;
    state.attempt = data.attempt;
    state.questions = data.questions || [];
    state.secondsPerQuestion = Number(data.seconds_per_question || 30);
    state.mode = data.attempt.display_mode;
    state.answers = state.questions.map(function (_, index) { return data.attempt.answers?.[String(index)] ?? null; });
    renderQuiz();
  }
  function renderQuiz() {
    stopTimer();
    if (!state.attempt || !state.questions.length) { renderError('لا توجد أسئلة في هذه المهمة.'); return; }
    if (state.mode === 'one_by_one') renderOneByOne();
    else renderAllAtOnce();
  }
  function renderOneByOne() {
    const index = Number(state.attempt.current_question_index || 0);
    if (index >= state.questions.length) { submitAttempt(); return; }
    const question = state.questions[index];
    const started = new Date(state.attempt.current_question_started_at || Date.now()).getTime();
    const deadline = started + state.secondsPerQuestion * 1000;
    const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    let html = '<div class="matrix-dq-quiz-head"><span>' + escapeHtml(state.quest.level) + ' QUEST</span><b id="matrixDQTimer">' + remaining + ' ثانية</b></div><div class="matrix-dq-progress"><i style="width:' + Math.round(index / state.questions.length * 100) + '%"></i></div><div class="matrix-dq-question-count">السؤال ' + (index + 1) + ' من ' + state.questions.length + '</div><article class="matrix-dq-question"><small>' + escapeHtml(question.subject) + (question.chapter ? ' · ' + escapeHtml(question.chapter) : '') + '</small><h3>' + escapeHtml(question.question) + '</h3><div class="matrix-dq-options">';
    (question.options || []).forEach(function (option, choice) {
      html += '<button type="button" data-dq-action="answer" data-choice="' + choice + '">' + String.fromCharCode(65 + choice) + '. ' + escapeHtml(option) + '</button>';
    });
    html += '</div></article><p class="matrix-dq-quiet">لا توجد تلميحات أو إجابات أثناء الحل.</p>';
    content.innerHTML = html;
    let submitted = false;
    async function timeout() {
      if (submitted) return;
      submitted = true;
      await sendOneAnswer(null);
    }
    state.timer = setInterval(function () {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      const timer = document.getElementById('matrixDQTimer');
      if (timer) timer.textContent = left + ' ثانية';
      if (left <= 0) { clearInterval(state.timer); state.timer = null; timeout(); }
    }, 250);
    content.querySelectorAll('[data-dq-action="answer"]').forEach(function (button) {
      button.addEventListener('click', async function () {
        if (submitted) return;
        submitted = true;
        stopTimer();
        await sendOneAnswer(Number(button.dataset.choice));
      });
    });
  }
  async function sendOneAnswer(selected) {
    if (state.answerPending) return;
    state.answerPending = true;
    try {
      const index = Number(state.attempt.current_question_index || 0);
      const data = await api('answer', { attempt_id: state.attempt.id, question_index: index, selected_index: selected });
      state.attempt.current_question_index = data.next_question_index;
      state.attempt.current_question_started_at = data.current_question_started_at || new Date().toISOString();
      if (data.is_last) await submitAttempt();
      else renderOneByOne();
    } catch (error) {
      if (String(error.message).includes('انتهى الوقت')) await submitAttempt();
      else renderError(error.message);
    } finally { state.answerPending = false; }
  }
  function renderAllAtOnce() {
    const expires = new Date(state.attempt.expires_at).getTime();
    state.answers = state.questions.map(function (_, index) { return state.attempt.answers?.[String(index)] ?? state.answers[index] ?? null; });
    let html = '<div class="matrix-dq-quiz-head"><span>' + escapeHtml(state.quest.level) + ' QUEST</span><b id="matrixDQTimer">--:--</b></div><div class="matrix-dq-progress"><i id="matrixDQAllProgress" style="width:0%"></i></div><div class="matrix-dq-all-list">';
    state.questions.forEach(function (question, index) {
      html += '<article class="matrix-dq-question"><small>السؤال ' + (index + 1) + ' · ' + escapeHtml(question.subject) + '</small><h3>' + escapeHtml(question.question) + '</h3><div class="matrix-dq-options">';
      (question.options || []).forEach(function (option, choice) {
        const checked = Number(state.answers[index]) === choice;
        html += '<label class="' + (checked ? 'selected' : '') + '"><input type="radio" name="dq-' + index + '" data-dq-choice="' + index + '" value="' + choice + '" ' + (checked ? 'checked' : '') + '><span>' + String.fromCharCode(65 + choice) + '. ' + escapeHtml(option) + '</span></label>';
      });
      html += '</div></article>';
    });
    html += '</div><div class="matrix-dq-submit-row"><span id="matrixDQAnsweredCount"></span><button type="button" data-dq-action="submit">تسليم المهمة</button></div>';
    content.innerHTML = html;
    updateAllAtOnceCount();
    state.timer = setInterval(function () {
      const left = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
      const timer = document.getElementById('matrixDQTimer');
      if (timer) timer.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      if (left <= 0) { stopTimer(); submitAttempt(); }
    }, 500);
  }
  function updateAllAtOnceCount() {
    const answered = state.answers.filter(function (x) { return x !== null && x !== undefined; }).length;
    const label = document.getElementById('matrixDQAnsweredCount');
    if (label) label.textContent = answered + ' / ' + state.questions.length + ' تمت الإجابة';
    const progress = document.getElementById('matrixDQAllProgress');
    if (progress) progress.style.width = Math.round(answered / state.questions.length * 100) + '%';
  }
  function updateAllAtOnceAnswer(input) {
    const index = Number(input.dataset.dqChoice);
    state.answers[index] = Number(input.value);
    const label = input.closest('label');
    if (label) {
      label.parentElement.querySelectorAll('label').forEach(function (x) { x.classList.toggle('selected', x === label); });
    }
    updateAllAtOnceCount();
    if (state.saveTimer) clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(function () { saveAllAnswers().catch(function (error) { notify(error.message, 'error'); }); }, 350);
  }
  async function saveAllAnswers() {
    if (!state.attempt) return;
    return api('save_answers', { attempt_id: state.attempt.id, answers: state.answers });
  }
  async function submitAttempt() {
    stopTimer();
    if (!state.attempt) return;
    try {
      if (state.mode === 'all_at_once') {
        try { await saveAllAnswers(); }
        catch (saveError) { if (!String(saveError.message).includes('انتهى الوقت')) throw saveError; }
      }
      renderLoading();
      const data = await api('submit', { attempt_id: state.attempt.id });
      renderResult(data.result);
      state.data = await api('list');
      setBadge(unreadNotificationCount(state.data));
    } catch (error) { renderError(error.message); }
  }
  function renderResult(result) {
    if (!result) { renderError('لم تصل نتيجة المحاولة.'); return; }
    let html = '<div class="matrix-dq-result"><small>QUEST COMPLETED</small><div class="matrix-dq-score">' + Number(result.percentage || 0) + '<span>%</span></div><h3>' + Number(result.correct_count || 0) + ' إجابة صحيحة من ' + Number(result.total_questions || 0) + '</h3><div class="matrix-dq-rewards"><span>+' + Number(result.points_awarded || 0) + ' نقطة</span><span>+' + Number(result.xp_awarded || 0) + ' XP</span></div><div class="matrix-dq-analysis"><div><strong>نقاط القوة</strong><p>' + escapeHtml((result.strengths || []).join('، ') || 'استمر في التدريب') + '</p></div><div><strong>تحتاج مراجعة</strong><p>' + escapeHtml((result.weaknesses || []).join('، ') || 'أداء جيد، حافظ على مستواك') + '</p></div></div></div><h3 class="matrix-dq-review-title">مراجعة الإجابات</h3>';
    (result.details || []).forEach(function (item) {
      html += '<article class="matrix-dq-review ' + (item.is_correct ? 'correct' : 'wrong') + '"><small>' + escapeHtml(item.subject) + ' · السؤال ' + item.order + '</small><h4>' + escapeHtml(item.question) + '</h4><p>إجابتك: ' + escapeHtml(item.selected_index === null ? 'لم تجب' : item.options[item.selected_index]) + '</p><p>الإجابة الصحيحة: ' + escapeHtml(item.options[item.correct_index]) + '</p>';
      if (item.explanation) html += '<div class="matrix-dq-explanation">' + escapeHtml(item.explanation) + '</div>';
      html += '</article>';
    });
    html += '<button type="button" class="matrix-dq-back-home" data-dq-action="back">العودة للمهام اليومية</button>';
    content.innerHTML = html;
  }
  async function renderAdminReports() {
    const box = document.getElementById('matrixDQAdminResults');
    if (!box) return;
    box.innerHTML = '<p>جارٍ إعداد التقرير...</p>';
    try {
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
      const data = await api('admin_reports', { date_from: today, date_to: today });
      let html = '<div class="matrix-dq-report-stats"><span><b>' + data.total_attempts + '</b> محاولة</span><span><b>' + data.completed + '</b> مكتملة</span><span><b>' + data.in_progress + '</b> جارية</span><span><b>' + data.average_percentage + '%</b> متوسط</span></div>';
      if (data.limited) html += '<p class="matrix-dq-footnote" role="status">يتم عرض أحدث 1000 محاولة فقط؛ قد توجد محاولات إضافية في هذا النطاق.</p>';
      (data.reports || []).forEach(function (row) {
        html += '<button class="matrix-dq-report-row" data-dq-action="admin-detail" data-attempt="' + escapeHtml(row.attempt_id) + '"><strong>' + escapeHtml(row.handle) + '</strong><span>' + escapeHtml(row.quest?.level || '') + ' · ' + escapeHtml(row.quest?.title || 'مهمة') + '</span><b>' + (row.percentage === null ? 'قيد الحل' : Number(row.percentage) + '%') + '</b></button>';
      });
      box.innerHTML = html;
    } catch (error) { box.innerHTML = '<p>' + escapeHtml(error.message) + '</p>'; }
  }
  async function handleAction(button) {
    const action = button.dataset.dqAction;
    try {
      if (action === 'close') return closeMatrixDailyQuests();
      if (action === 'home') { closeMatrixDailyQuests(); const homeButton = document.querySelector('.matrix-topbar .brand'); if (homeButton) homeButton.click(); else { history.replaceState({ matrixView: 'home' }, '', location.pathname + location.search); window.scrollTo({ top: 0, behavior: 'smooth' }); } return; }
      if (action === 'reset-progress') {
        const old = content.querySelector('.matrix-dq-reset-confirm'); if (old) old.remove();
        content.insertAdjacentHTML('beforeend', '<div class="matrix-dq-reset-confirm" role="dialog" aria-modal="true" aria-labelledby="matrixDQResetTitle"><div class="matrix-dq-reset-card"><span class="matrix-dq-reset-warning">!</span><h3 id="matrixDQResetTitle">تأكيد إعادة المستوى للصفر</h3><p>سيتم مسح نقاطك وخبرتك ورتبتك وسلسلة أيامك ومحاولاتك ونتائجك وإشعارات المهام. اسم المنافسة سيظل محفوظًا. هذا الإجراء لا يمكن التراجع عنه.</p><label for="matrixDQResetWord">اكتب كلمة <strong>تأكيد</strong> للمتابعة</label><input id="matrixDQResetWord" autocomplete="off" maxlength="5" placeholder="اكتب تأكيد"><div><button type="button" data-dq-action="cancel-reset">إلغاء</button><button type="button" data-dq-action="confirm-reset" disabled>تأكيد المسح وإعادة المستوى</button></div></div></div>');
        const word = content.querySelector('#matrixDQResetWord'), confirm = content.querySelector('[data-dq-action="confirm-reset"]');
        word?.addEventListener('input', () => { confirm.disabled = word.value.trim() !== 'تأكيد'; }); word?.focus(); return;
      }
      if (action === 'cancel-reset') { content.querySelector('.matrix-dq-reset-confirm')?.remove(); return; }
      if (action === 'confirm-reset') {
        if (content.querySelector('#matrixDQResetWord')?.value.trim() !== 'تأكيد') return notify('اكتب كلمة تأكيد كما هي للمتابعة.', 'error');
        button.disabled = true; button.textContent = 'جارٍ إعادة ضبط المستوى...';
        await api('reset_progress', { confirmation: 'تأكيد' }); state.data = await loadData(); render(); notify('تمت إعادة المستوى إلى الصفر بنجاح.', 'success'); return;
      }
      if (action === 'reload') { renderLoading(); state.data = await loadData(); return render(); }
      if (action === 'back') { state.tab = 'quests'; state.data = await loadData(); return render(); }
      if (action === 'choose-mode') return showModePicker(button.dataset.quest);
      if (action === 'start-mode') return await startQuest(button.dataset.quest, button.dataset.mode);
      if (action === 'resume') return await startQuest(button.dataset.quest, 'one_by_one');
      if (action === 'result') {
        renderLoading();
        const data = await api('submit', { attempt_id: button.dataset.attempt });
        return renderResult(data.result);
      }
      if (action === 'submit') return await submitAttempt();
      if (action === 'period') return await renderLeaderboard(button.dataset.period);
      if (action === 'read') {
        await api('mark_read', { notification_id: button.dataset.id });
        state.data = await loadData(); return renderNotifications();
      }
      if (action === 'mark-all-read') {
        await api('mark_all_read', {});
        state.data = await loadData(); state.selectedNotifications.clear(); renderNotifications();
        notify('تم تعليم الإشعارات كمقروءة.', 'success'); return;
      }
      if (action === 'delete-notification') {
        await api('delete_notification', { notification_id: button.dataset.id });
        state.selectedNotifications.delete(button.dataset.id);
        state.data = await loadData(); renderNotifications();
        notify('تم حذف الإشعار.', 'success'); return;
      }
      if (action === 'delete-selected') {
        const ids = Array.from(state.selectedNotifications);
        if (!ids.length) return;
        await api('delete_notifications', { notification_ids: ids });
        state.selectedNotifications.clear(); state.data = await loadData(); renderNotifications();
        notify('تم حذف الإشعارات المحددة.', 'success'); return;
      }
      if (action === 'delete-all-notifications') {
        if (!await window.matrixConfirm('سيتم حذف جميع إشعاراتك نهائيًا. هل تريد المتابعة؟')) return;
        await api('delete_notifications', { delete_all: true });
        state.selectedNotifications.clear(); state.data = await loadData(); renderNotifications();
        notify('تم حذف جميع الإشعارات.', 'success'); return;
      }
      if (action === 'generate') {
        const box = document.getElementById('matrixDQAdminResults');
        if (box) box.innerHTML = '<p>جارٍ توليد المهام...</p>';
        const data = await api('admin_generate', {});
        if (box) box.innerHTML = '<p>تم فحص بنك الأسئلة. عدد المهام الجديدة: ' + Number(data.generated || 0) + '</p><p>المهام المنشورة: ' + (data.quests || []).length + '</p>';
        state.data = await loadData();
        return;
      }
      if (action === 'reports') return await renderAdminReports();
      if (action === 'admin-detail') {
        const data = await api('admin_attempt_detail', { attempt_id: button.dataset.attempt });
        state.quest = data.quest;
        state.attempt = data.attempt;
        return renderResult(data.result);
      }
    } catch (error) { notify(error.message, 'error'); }
  }
  window.openMatrixDailyQuests = openMatrixDailyQuests;
  window.openMatrixNotifications = openMatrixNotifications;
  window.closeMatrixDailyQuests = closeMatrixDailyQuests;
  window.addEventListener('DOMContentLoaded', function () {
    ensureUi();
    setTimeout(function () {
      if (user()) loadData().then(function () { if (state.data) setBadge(unreadNotificationCount(state.data)); }).catch(function () {});
    }, 1400);
  });
})();