/* MATRIX Social UX layer — safe additive fixes and navigation polish. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const style = document.createElement('style');
  style.id = 'matrix-social-ux-layer';
  style.textContent = `
    :root{--matrix-glass:rgba(24,22,29,.82)}
    .brandline .brand{font-size:clamp(1.12rem,2.4vw,1.48rem);letter-spacing:1.25px;gap:12px}
    .brandline .brand-mark{width:43px;height:43px;border-radius:14px;font-size:1.28rem}
    .media-feed{width:min(1120px,calc(100% - 12px))!important;max-width:1120px!important;gap:15px!important}
    .media-feed-head{padding:12px 8px 16px!important}
    .media-feed-head h1{font-size:clamp(1.7rem,4vw,2.55rem)!important;letter-spacing:.2px}
    .media-live{padding:8px 13px;border:1px solid #e5091445;border-radius:999px;background:#e5091414;backdrop-filter:blur(12px)}
    .media-post,.media-composer,.media-channel-card,.members-card,.settings-card{
      border-radius:20px!important;backdrop-filter:blur(20px) saturate(140%);-webkit-backdrop-filter:blur(20px) saturate(140%)
    }
    .media-post{border:1px solid #ffffff16!important;box-shadow:0 12px 35px #0003}
    .members-card{width:min(760px,94vw)!important;height:min(82dvh,820px)!important;background:rgba(18,18,24,.86)!important;border:1px solid #ffffff24!important}
    .members-list{padding:8px 14px 18px!important;display:grid;align-content:start;gap:8px}
    .member-row{min-height:68px;border:1px solid #ffffff13!important;border-radius:15px!important;padding:10px 12px!important;background:linear-gradient(120deg,#ffffff09,#ffffff03)!important;backdrop-filter:blur(10px)}
    .member-row[data-member-role="owner"],.member-row[data-member-role="admin"]{border-color:#e5091450!important;background:linear-gradient(110deg,#e509141a,#ffffff04)!important}
    .member-row .member-avatar{width:43px;height:43px;border-radius:15px}
    .member-copy strong{font-size:.9rem}
    .member-copy small{font-size:.68rem;line-height:1.55}
    .members-sort{font-size:.75rem}
    .admin-contact-entry{display:block!important;flex:none;position:sticky;bottom:8px;z-index:3;width:calc(100% - 20px);margin:8px 10px!important;text-align:center!important;border-radius:14px!important;background:linear-gradient(120deg,#8e111b,#3b1118)!important;box-shadow:0 10px 28px #0006}
    .admin-contact-entry.hidden{display:none!important}
    .side-foot{flex:none}
    .composer-wrap{padding:9px clamp(12px,2.5vw,28px) max(10px,env(safe-area-inset-bottom))!important}
    .composer textarea{min-height:42px!important;max-height:116px!important;border-radius:18px!important;padding:10px 15px!important;font-size:16px!important}
    .composer-status,.status#composerStatus{display:none!important}
    .matrix-composer-menu{display:flex;align-items:center;justify-content:center;gap:7px;width:39px;height:39px;flex:0 0 39px;border:1px solid #ffffff20;border-radius:14px;background:linear-gradient(145deg,#30232a,#17171d);color:#ff9aa0;font-size:1.35rem}
    .composer-tools{display:none!important;flex-wrap:wrap;gap:7px;padding:10px;margin:0 0 8px;border:1px solid #ffffff16;border-radius:16px;background:rgba(28,24,31,.9);backdrop-filter:blur(14px)}
    .composer-tools.matrix-open{display:flex!important}
    .composer-tools .tool-btn{border-radius:999px;padding:7px 12px;background:#ffffff0a}
    .composer{gap:8px!important}
    .emoji-panel{display:none;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px;max-height:220px;overflow:auto;border-radius:17px;background:rgba(24,22,29,.94);backdrop-filter:blur(18px)}
    .emoji-panel.show{display:grid!important}
    .emoji-panel button{display:grid;place-items:center;min-width:0;min-height:38px;border:1px solid #ffffff0b;border-radius:12px;background:#ffffff08;font-size:1.35rem;padding:4px}
    .emoji-panel button:active{transform:scale(.92);background:#e5091428}
    .emoji-panel .sticker-choice{width:auto!important;height:auto!important;min-height:55px!important;border-radius:15px!important;font-size:1.9rem!important}
    .messages{overscroll-behavior:contain!important;touch-action:pan-y!important;-webkit-overflow-scrolling:touch}
    .group-list,.dm-list,.members-list,.chat-options-menu{overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch}
    .main,.chat,.composer-wrap{min-width:0}
    @media(max-width:760px){
      .media-feed{width:100%!important;gap:10px!important}
      .media-feed-head{padding:6px 3px 12px!important}
      .media-feed-head h1{font-size:1.65rem!important}
      .members-card{width:calc(100vw - 20px)!important;height:min(84dvh,760px)!important}
      .members-list{padding:8px!important}
      .member-row{gap:8px!important;flex-wrap:wrap}
      .member-state{margin-inline-start:auto}
      .composer-wrap{padding-inline:9px!important}
      .emoji-panel{grid-template-columns:repeat(7,minmax(0,1fr))}
    }
    @media(prefers-reduced-motion:reduce){.member-row,.media-post{transition:none!important}}
  `;
  document.head.appendChild(style);

  // Expand the built-in emoji and sticker sets without changing message storage.
  try {
    emojiList.push('🥰','😇','🤩','🤣','😅','😌','🫠','😴','🤗','🫡','🙈','🙉','🙊','💗','💓','💞','🩷','🩵','🤍','🖤','💜','💙','💚','💛','🧡','🌈','🌹','🌻','🌸','🍀','⭐','🌙','☀️','🎈','🎁','🎊','🏅','⚡','🧩','📝','📌','🫂','🤝','🙏','👏','🫶','💪','🧠','🎧','🎮');
    stickerList.push('🐶','🐰','🐹','🐨','🦁','🐯','🐮','🐷','🐵','🐣','🦄','🐙','🦋','🐝','🌈','🍓','🍉','🍒','🍩','🧁','🍕','🍟','⚽','🏀','🎮','🎧','💌','💝','💐','🌷','🌼','✨','💫','☁️','🌊','🪄','👑','🧸','🎀','🪻','🫧','🧋');
  } catch (_) {}

  // A compact plus-menu keeps the composer focused on writing.
  const composerTools = document.querySelector('#chatPanel .composer-tools');
  const composer = document.querySelector('#chatPanel .composer');
  if (composerTools && composer && !$('matrixComposerMenu')) {
    const menu = document.createElement('button');
    menu.type = 'button';
    menu.id = 'matrixComposerMenu';
    menu.className = 'matrix-composer-menu';
    menu.setAttribute('aria-label','فتح أدوات الرسالة');
    menu.setAttribute('aria-expanded','false');
    menu.textContent = '＋';
    composer.insertBefore(menu, composer.firstChild);
    menu.addEventListener('click', () => {
      const open = composerTools.classList.toggle('matrix-open');
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = open ? '⌄' : '＋';
    });
    composerTools.addEventListener('click', (event) => {
      if (event.target.closest('button') && event.target.closest('button').id !== 'emojiButton' && event.target.closest('button').id !== 'stickerButton') {
        composerTools.classList.remove('matrix-open');
        menu.setAttribute('aria-expanded','false');
        menu.textContent = '＋';
      }
    });
    $('messageInput')?.setAttribute('placeholder','اكتب رسالة...');
  }

  // Make the members directory resilient to a stale/missing presence RPC.
  const originalLoadMembers = loadMembers;
  loadMembers = async function() {
    if (!isModerator) { toast('قائمة الأعضاء متاحة للإدارة فقط.'); return; }
    const root = $('membersList');
    const refresh = $('refreshMembersButton');
    if (!root) return;
    if (refresh) { refresh.disabled = true; refresh.textContent = 'جارٍ التحديث…'; }
    root.innerHTML = '<div class="media-empty">جارٍ تحميل الأعضاء…</div>';
    let rows = null, primaryError = null;
    try {
      const result = await sbClient.rpc('matrix_social_admin_directory_presence');
      if (result.error) throw result.error;
      rows = result.data || [];
    } catch (error) {
      primaryError = error;
      try {
        const fallback = await sbClient.rpc('matrix_social_list_directory');
        if (fallback.error) throw fallback.error;
        rows = (fallback.data || []).map(member => ({...member,last_seen_at:null}));
      } catch (fallbackError) {
        console.error('MATRIX members directory RPCs failed:', primaryError, fallbackError);
        root.innerHTML = '<div class="media-empty">تعذر تحميل الأعضاء. جرّب تحديث القائمة مرة أخرى.<br><small>' + escapeHtml(fallbackError?.message || primaryError?.message || '') + '</small></div>';
        toast('تعذر تحميل قائمة الأعضاء. تحقق من الاتصال والصلاحيات.');
        if (refresh) { refresh.disabled = false; refresh.textContent = '↻ تحديث'; }
        return;
      }
    }
    directoryCache = Array.isArray(rows) ? rows : [];
    const rank = {owner:0,admin:1,student:2};
    directoryCache.sort((a,b) => (rank[a.member_role] ?? 3) - (rank[b.member_role] ?? 3) || String(a.username||'').localeCompare(String(b.username||''),'ar',{sensitivity:'base'}));
    const ids = directoryCache.map(member => member.user_id);
    if (ids.length) {
      const [restrictions,events] = await Promise.all([
        sbClient.from('matrix_social_restrictions').select('user_id,banned_until,muted_until,reason').in('user_id',ids),
        sbClient.from('matrix_social_moderation_events').select('user_id,action,created_at,duration_minutes').in('user_id',ids).gte('created_at',new Date(Date.now()-86400000).toISOString()).order('created_at',{ascending:false})
      ]);
      const rmap = new Map((restrictions.data||[]).map(row => [row.user_id,row]));
      const emap = new Map(); (events.data||[]).forEach(row => { if (!emap.has(row.user_id)) emap.set(row.user_id,row); });
      directoryCache = directoryCache.map(member => ({...member,restriction:rmap.get(member.user_id)||null,lastModeration:emap.get(member.user_id)||null}));
    }
    renderMembers();
    if (refresh) { refresh.disabled = false; refresh.textContent = '↻ تحديث'; }
    if (!directoryCache.length) $('membersSummary').textContent = 'لا يوجد أعضاء لعرضهم';
  };
  void originalLoadMembers;

  // Mark and style roles explicitly for the Owner-first, Admin-second roster.
  const originalRenderMembers = renderMembers;
  renderMembers = function() {
    originalRenderMembers();
    document.querySelectorAll('#membersList [data-member-id]').forEach(row => {
      const member = directoryCache.find(item => item.user_id === row.dataset.memberId);
      if (!member) return;
      row.dataset.memberRole = member.member_role || 'student';
      const copy = row.querySelector('.member-copy small');
      if (copy && !copy.textContent.includes('OWNER') && !copy.textContent.includes('ADMIN')) {
        const role = member.member_role === 'owner' ? 'OWNER' : member.member_role === 'admin' ? 'ADMIN' : 'STUDENT';
        copy.textContent = role + ' · ' + copy.textContent;
      }
    });
  };

  // Wire controls that were present in the markup but lacked reliable bindings.
  $('closeMembersButton')?.addEventListener('click', () => $('membersOverlay')?.classList.add('hidden'));
  $('membersOverlay')?.addEventListener('click', event => { if (event.target === $('membersOverlay')) $('membersOverlay').classList.add('hidden'); });
  $('membersSearch')?.addEventListener('input', () => renderMembers());
  $('refreshMembersButton')?.addEventListener('click', () => loadMembers());
  ['showMembersButton','adminDirectoryTopButton','settingsShowMembersButton','membersButton'].forEach(id => {
    const button = $(id);
    if (button) button.onclick = event => {
      event.preventDefault();
      if (!isModerator) return;
      openMembers();
    };
  });

  // Place Admin Direct at the bottom of the navigation for students only.
  const adminDirect = $('studentAdminChatButton');
  const sideFoot = document.querySelector('.side-foot');
  if (adminDirect && sideFoot) {
    adminDirect.textContent = 'Admin Direct  ↗';
    adminDirect.setAttribute('aria-label','مراسلة الإدارة مباشرة');
    sideFoot.appendChild(adminDirect);
  }

  // Two-level back behavior: room → channel posts → MATRIX home.
  let socialNav = 'posts';
  try { history.replaceState({...history.state,matrixSocialView:'posts'},'',location.href); } catch (_) {}
  const baseOpenMediaHome = openMediaHome;
  openMediaHome = function(...args) {
    const result = baseOpenMediaHome.apply(this,args);
    socialNav = 'posts';
    try { history.replaceState({...history.state,matrixSocialView:'posts'},'',location.href); } catch (_) {}
    return result;
  };
  const baseOpenGroup = openGroup;
  openGroup = async function(...args) {
    const result = await baseOpenGroup.apply(this,args);
    socialNav = 'chat';
    try { history.pushState({...history.state,matrixSocialView:'chat'},'','#chat'); } catch (_) {}
    return result;
  };
  const baseOpenDirectThread = openDirectThread;
  openDirectThread = async function(...args) {
    const result = await baseOpenDirectThread.apply(this,args);
    socialNav = 'chat';
    try { history.pushState({...history.state,matrixSocialView:'chat'},'','#chat'); } catch (_) {}
    return result;
  };
  window.addEventListener('popstate', () => {
    if ($('chatPanel')?.classList.contains('show')) {
      socialNav = 'posts';
      baseOpenMediaHome();
      try { history.replaceState({...history.state,matrixSocialView:'posts'},'',''+location.pathname+location.search); } catch (_) {}
    }
  });
  $('roomBackButton').onclick = event => {
    event.preventDefault();
    if ($('chatPanel')?.classList.contains('show')) {
      if (socialNav === 'chat' && location.hash === '#chat') history.back();
      else openMediaHome();
    } else {
      location.href = './index.html';
    }
  };
  $('homeButton')?.addEventListener('click', () => { location.href = './index.html'; });
  $('mobileMenuButton')?.addEventListener('click', () => {
    $('app')?.classList.toggle('drawer-open');
    $('drawerBackdrop')?.classList.toggle('hidden');
  });
  $('drawerBackdrop')?.addEventListener('click', () => {
    $('app')?.classList.remove('drawer-open');
    $('drawerBackdrop')?.classList.add('hidden');
  });
})();
