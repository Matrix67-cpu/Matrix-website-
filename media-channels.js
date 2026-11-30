/* MATRIX MEDIA Channels — channel-aware feed, safe publishing and responsive controls. */
(() => {
  'use strict';
  const PRIMARY_CHANNEL_ID = '00000000-0000-4000-8000-000000000001';
  const PRIMARY_CHANNEL_FALLBACK = {
    id: PRIMARY_CHANNEL_ID,
    slug: 'matrix-channel',
    name: 'MATRIX Channel',
    description: 'القناة الرئيسية الرسمية لمحتوى MATRIX وإعلاناته وموارده.',
    image_path: null,
    is_primary: true,
    created_at: '2026-11-30T11:27:24.686Z',
    signed_image: null
  };
  const MAX_FILE_BYTES = 50 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 200 * 1024 * 1024;
  const FILE_ACCEPT = 'image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.apk,.zip,.txt,.csv,.json';
  let channelRows = [{ ...PRIMARY_CHANNEL_FALLBACK }];
  let channelLoadPromise = null;
  let channelRealtime = null;
  let selectedFiles = [];
  let activeTusUpload = null;
  let activeTusCancel = null;
  let uploadCancelled = false;
  let suppressChannelClick = false;
  let channelHoldTimer = null;
  let selectedChannelId = PRIMARY_CHANNEL_ID;
  let feedReloadTimer = null;
  let feedBusy = false;
  let feedRefreshPending = false;
  const byId = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const sizeLabel = (bytes) => {
    const n = Number(bytes || 0);
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  };
  const safeStorageName = (name, maxLength = 90) => {
    const ascii = String(name || 'file').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/_+/g, '_').replace(/^[_\-.]+|[_\-.]+$/g, '').slice(-maxLength);
    return ascii || 'file';
  };
  let mediaVoiceRecorder = null;
  let mediaVoiceStream = null;
  let mediaVoiceChunks = [];
  let mediaVoiceCancelled = false;
  const fileKind = (file) => {
    const mime = String(file?.mime_type || file?.type || '').toLowerCase();
    const name = String(file?.file_name || file?.name || '').toLowerCase();
    if (mime.startsWith('image/')) return 'IMAGE';
    if (mime.startsWith('video/')) return 'VIDEO';
    if (mime.startsWith('audio/')) return 'AUDIO';
    if (mime.includes('pdf') || name.endsWith('.pdf')) return 'PDF';
    if (/\.(docx?|xlsx?|pptx?)$/.test(name)) return 'OFFICE';
    if (name.endsWith('.apk')) return 'APK';
    if (name.endsWith('.zip')) return 'ZIP';
    return 'FILE';
  };
  const selectedChannel = () => channelRows.find((item) => item.id === selectedChannelId) || channelRows.find((item) => item.is_primary) || null;
  const canManageChannels = () => !!(
    (typeof isModerator !== 'undefined' && isModerator) ||
    (typeof user !== 'undefined' && user && user.id === '6174e3fa-1772-4942-8118-bdf87df28e65')
  );
  const notify = (message) => { if (typeof toast === 'function') toast(message); else console.info('[MATRIX MEDIA]', message); };
  function syncAdminMediaUI() {
    const admin = canManageChannels();
    byId('mediaComposer')?.classList.toggle('hidden', !admin);
    byId('mediaCreateFab')?.classList.toggle('hidden', !admin);
    byId('showMembersButton')?.classList.toggle('hidden', !admin);
    byId('membersButton')?.classList.toggle('hidden', !admin);
    byId('moderationButton')?.classList.toggle('hidden', !admin);
    byId('newDmButton')?.classList.toggle('hidden', !admin);
    byId('studentAdminChatButton')?.classList.toggle('hidden', admin);
    const membersButton = byId('showMembersButton');
    if (membersButton && typeof openMembers === 'function') membersButton.onclick = () => openMembers();
  }

  function mountChannelUI() {
    const feed = document.querySelector('.media-feed');
    const head = feed?.querySelector('.media-feed-head');
    if (!feed || !head) return;
    if (!byId('matrixMediaChannelZone')) {
      const zone = document.createElement('section');
      zone.id = 'matrixMediaChannelZone';
      zone.className = 'media-channel-zone';
      zone.setAttribute('aria-label', 'قنوات MATRIX MEDIA');
      zone.innerHTML = '<div class="media-channel-topline"><div><strong>قنوات MATRIX</strong><br><small>اختر القناة لعرض محتواها</small></div><button id="matrixAddChannel" class="media-channel-add hidden" type="button">＋ قناة جديدة</button></div><div id="matrixMediaChannelStrip" class="media-channel-strip" role="list" aria-label="القنوات"><div class="media-channel-empty">جارٍ تحميل القنوات…</div></div>';
      head.insertAdjacentElement('afterend', zone);
      const sidebarMount = byId('sidebarChannelMount');
      if (sidebarMount) sidebarMount.appendChild(zone);
    }
    const tools = document.querySelector('.media-attach-tools');
    if (tools && !byId('matrixMediaSelectedFiles')) {
      const fileInput = byId('mediaPostFiles');
      if (fileInput) fileInput.accept = FILE_ACCEPT;
      const list = document.createElement('div');
      list.id = 'matrixMediaSelectedFiles';
      list.className = 'matrix-media-files';
      tools.insertAdjacentElement('afterend', list);
      const progress = document.createElement('div');
      progress.id = 'matrixMediaUploadProgress';
      progress.className = 'hidden';
      progress.innerHTML = '<div class="matrix-media-progress" id="matrixMediaProgressTrack"><span id="matrixMediaProgressBar"></span></div><div class="matrix-media-upload-status" id="matrixMediaUploadStatus"></div><button type="button" id="matrixMediaCancelUpload" class="tool-btn hidden">إلغاء الرفع</button>';
      list.insertAdjacentElement('afterend', progress);
    }
    const composer = byId('mediaComposer');
    if (composer && feed && composer.parentElement !== feed) feed.appendChild(composer);
    if (composer) {
      composer.classList.toggle('hidden', !canManageChannels());
      composer.setAttribute('aria-label', 'أدوات نشر منشورات MATRIX');
    }
    if (composer && !byId('matrixPostChannelLabel')) {
      const label = document.createElement('div');
      label.id = 'matrixPostChannelLabel';
      label.className = 'matrix-media-upload-status';
      label.textContent = 'النشر في: MATRIX Channel';
      const title = composer.querySelector('.media-composer-title');
      title?.insertAdjacentElement('afterend', label);
    }
    if (!byId('matrixMediaChannelModal')) {
      const overlay = document.createElement('div');
      overlay.id = 'matrixMediaChannelModal';
      overlay.className = 'media-channel-modal hidden';
      overlay.innerHTML = '<form class="media-channel-dialog" id="matrixMediaChannelForm"><div class="media-channel-dialog-head"><strong id="matrixMediaChannelModalTitle">قناة جديدة</strong><button type="button" data-close-channel aria-label="إغلاق">×</button></div><div class="channel-photo-preview" id="matrixMediaChannelPhotoPreview">M</div><label>اسم القناة<input id="matrixMediaChannelName" maxlength="80" required placeholder="اسم القناة"></label><label>وصف القناة<textarea id="matrixMediaChannelDescription" maxlength="500" placeholder="اكتب وصفًا مختصرًا للقناة"></textarea></label><label>صورة القناة<input id="matrixMediaChannelPhoto" type="file" accept="image/*"></label><p class="channel-dialog-note">يمكنك اختيار صورة من الجهاز أو الكاميرا من منتقي الصور. الحد الأقصى للصورة 5MB. لن يتم حذف منشورات القناة عند أرشفتها.</p><div class="channel-dialog-actions"><button type="button" data-close-channel>إلغاء</button><button class="primary" id="matrixSaveChannel" type="submit">حفظ القناة</button></div></form>';
      document.body.appendChild(overlay);
    }
    if (!byId('matrixMediaChannelActionOverlay')) {
      const overlay = document.createElement('div');
      overlay.id = 'matrixMediaChannelActionOverlay';
      overlay.className = 'media-channel-actions hidden';
      overlay.innerHTML = '<div class="media-channel-actions-card"><strong id="matrixChannelActionTitle">إدارة القناة</strong><button type="button" id="matrixEditChannelAction">✎ تعديل القناة</button><button type="button" id="matrixArchiveChannelAction" class="danger">أرشفة القناة</button><button type="button" data-close-channel-actions>إلغاء</button></div>';
      document.body.appendChild(overlay);
    }
    if (!byId('mediaAttachButton')?.dataset.matrixBound) {
      const attach = byId('mediaAttachButton');
      if (attach) { attach.dataset.matrixBound = '1'; attach.textContent = '＋ اختيار ملفات'; attach.onclick = () => byId('mediaPostFiles')?.click(); }
      if (byId('mediaHomeButton')) byId('mediaHomeButton').onclick = () => openMediaHome();
      if (byId('refreshMediaFeed')) byId('refreshMediaFeed').onclick = () => refreshMediaDirectory();
      const fileInput = byId('mediaPostFiles');
      if (fileInput) fileInput.onchange = (event) => { addSelectedFiles(Array.from(event.target.files || [])); fileInput.value = ''; };
      const addChannel = byId('matrixAddChannel');
      if (addChannel) addChannel.onclick = () => openChannelEditor(null);
      const cancel = byId('matrixMediaCancelUpload');
      if (cancel) cancel.onclick = cancelPostUpload;
      const attachToolbar = byId('mediaAttachToolbarButton');
      if (attachToolbar) attachToolbar.onclick = () => byId('mediaPostFiles')?.click();
      const emojiButton = byId('mediaEmojiButton');
      if (emojiButton && !emojiButton.dataset.matrixBound) { emojiButton.dataset.matrixBound = '1'; emojiButton.onclick = () => toggleMediaEmojiPanel('emoji'); }
      const stickerButton = byId('mediaStickerButton');
      if (stickerButton && !stickerButton.dataset.matrixBound) { stickerButton.dataset.matrixBound = '1'; stickerButton.onclick = () => toggleMediaEmojiPanel('sticker'); }
      const voiceButton = byId('mediaVoiceRecordButton');
      if (voiceButton && !voiceButton.dataset.matrixBound) { voiceButton.dataset.matrixBound = '1'; voiceButton.onclick = toggleMediaVoiceRecording; }
      const voiceCancel = byId('mediaVoiceCancelButton');
      if (voiceCancel && !voiceCancel.dataset.matrixBound) { voiceCancel.dataset.matrixBound = '1'; voiceCancel.onclick = cancelMediaVoiceRecording; }
      const postInput = byId('mediaPostBody');
      if (postInput && !postInput.dataset.matrixBound) {
        postInput.dataset.matrixBound = '1';
        postInput.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); publishChannelPost(); }
        });
      }
      const form = byId('matrixMediaChannelForm');
      if (form) form.addEventListener('submit', saveChannelFromForm);
      byId('matrixMediaChannelModal')?.addEventListener('click', (event) => { if (event.target === byId('matrixMediaChannelModal') || event.target.closest('[data-close-channel]')) closeChannelEditor(); });
      byId('matrixMediaChannelActionOverlay')?.addEventListener('click', (event) => { if (event.target === byId('matrixMediaChannelActionOverlay') || event.target.closest('[data-close-channel-actions]')) closeChannelActions(); });
      byId('matrixEditChannelAction')?.addEventListener('click', () => { const channel = selectedActionChannel; closeChannelActions(); if (channel) openChannelEditor(channel); });
      byId('matrixArchiveChannelAction')?.addEventListener('click', archiveSelectedChannel);
      byId('matrixMediaChannelPhoto')?.addEventListener('change', previewChannelImage);
      byId('matrixMediaChannelStrip')?.addEventListener('click', onChannelStripClick);
      byId('matrixMediaChannelStrip')?.addEventListener('pointerdown', onChannelPointerDown);
      ['pointerup','pointerleave','pointercancel'].forEach((name) => byId('matrixMediaChannelStrip')?.addEventListener(name, () => clearTimeout(channelHoldTimer)));
      byId('matrixMediaChannelStrip')?.addEventListener('contextmenu', onChannelContextMenu);
      byId('mediaFeed')?.addEventListener('click', onMediaPostActions);
      document.addEventListener('click', closePostMenusOnOutside, true);
      if (byId('publishMediaPost')) byId('publishMediaPost').onclick = () => publishMediaPost();
    }
    byId('matrixAddChannel')?.classList.toggle('hidden', !canManageChannels());
  }

  function insertMediaComposerText(value) {
    const input = byId('mediaPostBody');
    if (!input) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    input.setRangeText(value, start, end, 'end');
    input.focus();
  }
  function toggleMediaEmojiPanel(mode) {
    const panel = byId('mediaEmojiPanel');
    if (!panel) return;
    if (panel.classList.contains('show') && panel.dataset.mode === mode) {
      panel.classList.remove('show'); panel.dataset.mode = ''; return;
    }
    const emojiItems = ['😀','😂','🥹','😍','🤔','😭','🔥','❤️','👍','👏','🎉','🙏','💯','✨','📚','💪','😎','🤝','💡','🫶'];
    const stickerItems = ['🐱','🐼','🐸','🐧','🦊','🐻','🌟','💖','🎓','📖','🚀','🏆','☕','🧠','🫶','🎯'];
    const items = mode === 'sticker' ? stickerItems : emojiItems;
    panel.dataset.mode = mode;
    panel.innerHTML = items.map((item) => '<button type="button"' + (mode === 'sticker' ? ' class="sticker-choice"' : '') + '>' + item + '</button>').join('');
    panel.classList.add('show');
    panel.querySelectorAll('button').forEach((button) => button.addEventListener('click', () => {
      insertMediaComposerText(button.textContent || ''); panel.classList.remove('show');
    }));
  }
  async function toggleMediaVoiceRecording() {
    const button = byId('mediaVoiceRecordButton'), cancel = byId('mediaVoiceCancelButton');
    if (mediaVoiceRecorder && mediaVoiceRecorder.state === 'recording') { mediaVoiceRecorder.stop(); if (button) button.textContent = 'جارٍ تجهيز التسجيل…'; return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { notify('تسجيل الصوت غير مدعوم في هذا المتصفح.'); return; }
    try {
      mediaVoiceCancelled = false; mediaVoiceChunks = [];
      mediaVoiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = ['audio/webm;codecs=opus','audio/mp4','audio/webm'].find((type) => MediaRecorder.isTypeSupported?.(type)) || '';
      mediaVoiceRecorder = new MediaRecorder(mediaVoiceStream, mimeType ? { mimeType } : undefined);
      mediaVoiceRecorder.ondataavailable = (event) => { if (event.data?.size) mediaVoiceChunks.push(event.data); };
      mediaVoiceRecorder.onerror = () => notify('تعذر تسجيل الصوت. حاول مرة أخرى.');
      mediaVoiceRecorder.onstop = () => {
        const recorder = mediaVoiceRecorder, chunks = mediaVoiceChunks.slice();
        mediaVoiceStream?.getTracks().forEach((track) => track.stop());
        mediaVoiceStream = null; mediaVoiceRecorder = null; mediaVoiceChunks = [];
        if (!mediaVoiceCancelled && chunks.length) {
          const type = recorder?.mimeType || 'audio/webm', extension = type.includes('mp4') ? 'm4a' : 'webm';
          addSelectedFiles([new File([new Blob(chunks, { type })], 'MATRIX-voice-' + Date.now() + '.' + extension, { type, lastModified: Date.now() })]);
          notify('تم تجهيز التسجيل الصوتي. اضغط إرسال لنشره.');
        }
        if (button) button.textContent = '🎙 تسجيل صوتي';
        cancel?.classList.add('hidden');
      };
      mediaVoiceRecorder.start(300);
      if (button) button.textContent = '■ إيقاف التسجيل';
      cancel?.classList.remove('hidden');
    } catch (error) {
      mediaVoiceStream?.getTracks().forEach((track) => track.stop());
      mediaVoiceStream = null; mediaVoiceRecorder = null;
      if (button) button.textContent = '🎙 تسجيل صوتي';
      cancel?.classList.add('hidden');
      notify(error?.name === 'NotAllowedError' ? 'اسمح للمتصفح باستخدام الميكروفون لتسجيل المنشور.' : 'تعذر بدء التسجيل الصوتي.');
    }
  }
  function cancelMediaVoiceRecording() {
    if (!mediaVoiceRecorder || mediaVoiceRecorder.state !== 'recording') return;
    mediaVoiceCancelled = true; mediaVoiceRecorder.stop();
  }

  function addSelectedFiles(files) {
    for (const file of files) {
      if (!selectedFiles.some((old) => old.name === file.name && old.size === file.size && old.lastModified === file.lastModified)) selectedFiles.push(file);
    }
    const total = selectedFiles.reduce((sum, file) => sum + file.size, 0);
    if (selectedFiles.some((file) => file.size > MAX_FILE_BYTES) || total > MAX_TOTAL_BYTES) {
      selectedFiles = selectedFiles.filter((file) => file.size <= MAX_FILE_BYTES);
      notify('الحد الأقصى 50MB للملف الواحد و200MB لمجموع مرفقات المنشور.');
    }
    renderSelectedFiles();
  }
  function renderSelectedFiles() {
    const root = byId('matrixMediaSelectedFiles');
    if (!root) return;
    root.innerHTML = selectedFiles.map((file, index) => '<div class="matrix-media-file-row"><strong>' + fileKind(file) + '</strong><span title="' + esc(file.name) + '">' + esc(file.name) + ' · ' + sizeLabel(file.size) + '</span><button type="button" data-remove-media-file="' + index + '" aria-label="إزالة ' + esc(file.name) + '">×</button></div>').join('');
    root.querySelectorAll('[data-remove-media-file]').forEach((button) => button.addEventListener('click', () => { selectedFiles.splice(Number(button.dataset.removeMediaFile), 1); renderSelectedFiles(); }));
    const names = byId('mediaAttachmentNames');
    if (names) names.textContent = selectedFiles.length ? selectedFiles.length + ' ملف · ' + sizeLabel(selectedFiles.reduce((sum, file) => sum + file.size, 0)) : 'اختر صورًا أو فيديو أو صوتًا أو PDF أو ملفات Office أو APK · 50MB لكل ملف';
  }
  function renderChannelCards() {
    const strip = byId('matrixMediaChannelStrip');
    if (!strip) return;
    if (!channelRows.length) {
      strip.innerHTML = '<div class="media-channel-empty">لا توجد قنوات متاحة الآن. استخدم إعادة المحاولة لتحديث القائمة.</div><button type="button" id="matrixRetryChannels" class="tool-btn">إعادة المحاولة</button>';
      byId('matrixRetryChannels')?.addEventListener('click', loadMediaChannels);
      return;
    }
    strip.innerHTML = channelRows.map((channel) => {
      const imageStyle = channel.signed_image ? ' style="background-image:url(&quot;' + esc(channel.signed_image) + '&quot;)"' : '';
      const initial = esc((channel.name || 'M').trim().slice(0,1).toUpperCase());
      return '<button type="button" role="listitem" class="media-channel-card ' + (channel.id === selectedChannelId ? 'active' : '') + '" data-media-channel="' + esc(channel.id) + '" aria-pressed="' + (channel.id === selectedChannelId) + '">' +
        '<span class="media-channel-avatar"' + imageStyle + '>' + (channel.signed_image ? '' : initial) + '</span><span class="media-channel-copy"><strong>' + esc(channel.name) + '</strong><small>' + esc(channel.description || (channel.is_primary ? 'القناة الرئيسية' : 'قناة MATRIX')) + '</small></span>' +
        (channel.is_primary ? '<span class="media-channel-primary">MAIN</span>' : '') + '</button>';
    }).join('');
    byId('matrixAddChannel')?.classList.toggle('hidden', !canManageChannels());
    const label = byId('matrixPostChannelLabel');
    if (label) label.textContent = 'النشر في: ' + (selectedChannel()?.name || 'MATRIX Channel');
  }
  async function loadMediaChannels(force = false) {
    if (!user || !sbClient) return [];
    if (channelLoadPromise && !force) return channelLoadPromise;
    channelLoadPromise = (async () => {
      mountChannelUI();
      // Keep the real primary channel visible immediately while the directory refreshes.
      if (!channelRows.length) channelRows = [{ ...PRIMARY_CHANNEL_FALLBACK }];
      if (!selectedChannelId) selectedChannelId = PRIMARY_CHANNEL_ID;
      renderChannelCards();
      try {
        const query = sbClient.from('matrix_media_channels')
          .select('id,slug,name,description,image_path,is_primary,created_at')
          .is('archived_at', null)
          .order('is_primary', { ascending: false })
          .order('created_at', { ascending: true });
        const result = await Promise.race([
          query,
          new Promise((resolve) => setTimeout(() => resolve({ data: null, error: new Error('timeout') }), 6500))
        ]);
        if (result.error || !Array.isArray(result.data)) throw (result.error || new Error('تعذر تحميل القنوات.'));
        channelRows = await Promise.all((result.data || []).map(async (channel) => {
          if (!channel.image_path) return { ...channel, signed_image: null };
          try {
            const signedResult = await Promise.race([
              sbClient.storage.from('matrix-social-files').createSignedUrl(channel.image_path, 3600),
              new Promise((resolve) => setTimeout(() => resolve({ data: null, error: new Error('timeout') }), 3500))
            ]);
            return { ...channel, signed_image: signedResult.error ? null : signedResult.data?.signedUrl || null };
          } catch (_) {
            return { ...channel, signed_image: null };
          }
        }));
        if (!channelRows.length) channelRows = [{ ...PRIMARY_CHANNEL_FALLBACK }];
      } catch (error) {
        console.warn('MATRIX primary channel is using its safe local fallback:', error);
        // The verified primary channel stays visible even during a slow database response.
        channelRows = [{ ...PRIMARY_CHANNEL_FALLBACK }];
      }
      const saved = (() => { try { return localStorage.getItem('matrix-selected-media-channel'); } catch (_) { return null; } })();
      const requested = selectedChannelId || saved || PRIMARY_CHANNEL_ID;
      selectedChannelId = channelRows.some((channel) => channel.id === requested)
        ? requested
        : (channelRows.find((channel) => channel.is_primary)?.id || PRIMARY_CHANNEL_ID);
      window.matrixSelectedMediaChannelId = selectedChannelId;
      renderChannelCards();
      channelLoadPromise = null;
      return channelRows;
    })().catch((error) => {
      console.error('MATRIX channel directory failed:', error);
      channelRows = [{ ...PRIMARY_CHANNEL_FALLBACK }];
      selectedChannelId = PRIMARY_CHANNEL_ID;
      window.matrixSelectedMediaChannelId = selectedChannelId;
      renderChannelCards();
      channelLoadPromise = null;
      return channelRows;
    });
    return channelLoadPromise;
  }
  function onChannelStripClick(event) {
    const card = event.target.closest('[data-media-channel]');
    if (!card) return;
    if (suppressChannelClick) { suppressChannelClick = false; return; }
    selectedChannelId = card.dataset.mediaChannel;
    window.matrixSelectedMediaChannelId = selectedChannelId;
    if (typeof activeGroup !== 'undefined' && activeGroup && typeof openMediaHome === 'function') openMediaHome();
    try { localStorage.setItem('matrix-selected-media-channel', selectedChannelId); } catch (_) {}
    renderChannelCards();
    fetchMediaFeed();
  }
  function onChannelPointerDown(event) {
    const card = event.target.closest('[data-media-channel]');
    if (!card || !canManageChannels() || event.button === 2) return;
    clearTimeout(channelHoldTimer);
    channelHoldTimer = window.setTimeout(() => {
      suppressChannelClick = true;
      const channel = channelRows.find((item) => item.id === card.dataset.mediaChannel);
      if (channel) openChannelActions(channel);
    }, 560);
  }
  function onChannelContextMenu(event) {
    const card = event.target.closest('[data-media-channel]');
    if (!card || !canManageChannels()) return;
    event.preventDefault();
    const channel = channelRows.find((item) => item.id === card.dataset.mediaChannel);
    if (channel) openChannelActions(channel);
  }
  let selectedActionChannel = null;
  function openChannelActions(channel) {
    selectedActionChannel = channel;
    byId('matrixChannelActionTitle').textContent = channel.name;
    byId('matrixEditChannelAction').classList.toggle('hidden', !canManageChannels());
    byId('matrixArchiveChannelAction').classList.toggle('hidden', !!channel.is_primary || !canManageChannels());
    byId('matrixMediaChannelActionOverlay').classList.remove('hidden');
  }
  function closeChannelActions() {
    byId('matrixMediaChannelActionOverlay')?.classList.add('hidden');
    selectedActionChannel = null;
  }
  function openChannelEditor(channel) {
    if (!canManageChannels()) return;
    const form = byId('matrixMediaChannelForm');
    form.dataset.channelId = channel?.id || '';
    byId('matrixMediaChannelModalTitle').textContent = channel ? 'تعديل القناة' : 'إنشاء قناة جديدة';
    byId('matrixMediaChannelName').value = channel?.name || '';
    byId('matrixMediaChannelDescription').value = channel?.description || '';
    byId('matrixMediaChannelPhoto').value = '';
    const preview = byId('matrixMediaChannelPhotoPreview');
    preview.style.backgroundImage = channel?.signed_image ? 'url("' + channel.signed_image.replace(/"/g, '%22') + '")' : '';
    preview.textContent = channel?.signed_image ? '' : (channel?.name || 'M').slice(0,1).toUpperCase();
    byId('matrixSaveChannel').disabled = false;
    byId('matrixMediaChannelModal').classList.remove('hidden');
    setTimeout(() => byId('matrixMediaChannelName')?.focus(), 30);
  }
  function closeChannelEditor() {
    byId('matrixMediaChannelModal')?.classList.add('hidden');
  }
  function previewChannelImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      notify('اختر صورة صالحة لا يزيد حجمها عن 5MB.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const preview = byId('matrixMediaChannelPhotoPreview');
      preview.style.backgroundImage = 'url("' + String(reader.result).replace(/"/g, '%22') + '")';
      preview.textContent = '';
    };
    reader.readAsDataURL(file);
  }
  async function saveChannelFromForm(event) {
    event.preventDefault();
    if (!canManageChannels()) return;
    const form = byId('matrixMediaChannelForm');
    const id = form.dataset.channelId || '';
    const current = channelRows.find((channel) => channel.id === id);
    const name = byId('matrixMediaChannelName').value.trim();
    const description = byId('matrixMediaChannelDescription').value.trim();
    const image = byId('matrixMediaChannelPhoto').files?.[0] || null;
    if (!name) return notify('اكتب اسم القناة أولًا.');
    if (image && (!image.type.startsWith('image/') || image.size > 5 * 1024 * 1024)) return notify('حجم صورة القناة يجب ألا يتجاوز 5MB.');
    const button = byId('matrixSaveChannel');
    button.disabled = true;
    button.textContent = 'جارٍ الحفظ…';
    let newPath = null;
    try {
      if (image) {
        newPath = 'channels/' + user.id + '/' + crypto.randomUUID() + '-' + safeStorageName(image.name, 70);
        const { error } = await sbClient.storage.from('matrix-social-files').upload(newPath, image, { cacheControl: '3600', upsert: false, contentType: image.type });
        if (error) throw error;
      }
      const now = new Date().toISOString();
      let result;
      if (current) {
        const patch = { name, description, updated_at: now };
        if (newPath) patch.image_path = newPath;
        result = await sbClient.from('matrix_media_channels').update(patch).eq('id', id).select('id').maybeSingle();
      } else {
        const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0,40) || 'channel';
        result = await sbClient.from('matrix_media_channels').insert({ slug: slug + '-' + crypto.randomUUID().slice(0,6), name, description, image_path: newPath, is_primary: false, created_by: user.id }).select('id').single();
      }
      if (result.error) throw result.error;
      if (newPath && current?.image_path) await sbClient.storage.from('matrix-social-files').remove([current.image_path]);
      closeChannelEditor();
      await loadMediaChannels(true);
      if (!current && result.data?.id) {
        selectedChannelId = result.data.id;
        window.matrixSelectedMediaChannelId = selectedChannelId;
        try { localStorage.setItem('matrix-selected-media-channel', selectedChannelId); } catch (_) {}
      }
      renderChannelCards();
      await fetchMediaFeed();
      notify(current ? 'تم تحديث القناة.' : 'تم إنشاء القناة بنجاح.');
    } catch (error) {
      if (newPath) await sbClient.storage.from('matrix-social-files').remove([newPath]);
      notify('تعذر حفظ القناة: ' + (error?.message || 'خطأ غير معروف'));
    } finally {
      button.disabled = false;
      button.textContent = 'حفظ القناة';
    }
  }
  async function archiveSelectedChannel() {
    const channel = selectedActionChannel;
    closeChannelActions();
    if (!channel || channel.is_primary || !canManageChannels()) return;
    if (!confirm('أرشفة قناة "' + channel.name + '"؟ ستختفي من القائمة، لكن منشوراتها ومرفقاتها ستظل محفوظة ولن تُحذف.')) return;
    const { error } = await sbClient.from('matrix_media_channels').update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', channel.id);
    if (error) return notify('تعذر أرشفة القناة: ' + error.message);
    if (selectedChannelId === channel.id) {
      selectedChannelId = PRIMARY_CHANNEL_ID;
      window.matrixSelectedMediaChannelId = selectedChannelId;
      try { localStorage.setItem('matrix-selected-media-channel', selectedChannelId); } catch (_) {}
    }
    await loadMediaChannels(true);
    await fetchMediaFeed();
    notify('تمت أرشفة القناة مع الاحتفاظ بمنشوراتها وملفاتها.');
  }

  function formatPostBody(body) {
    const source = String(body || '');
    const escaped = esc(source);
    return escaped.replace(/(https?:\/\/[^\s<]+)/g, (url) => '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>');
  }
  function youtubeEmbed(body) {
    const match = String(body || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})/i);
    return match ? '<div class="matrix-youtube-preview"><iframe title="YouTube video" src="https://www.youtube-nocookie.com/embed/' + esc(match[1]) + '" loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>' : '';
  }
  function renderChannelPost(post, comments, reactions, attachments) {
    const author = profiles.get(post.author_id) || {};
    const name = author.display_mode === 'anonymous' ? 'Anonymous' : (author.username || 'MATRIX Team');
    const counts = {};
    (reactions || []).forEach((reaction) => counts[reaction.emoji] = (counts[reaction.emoji] || 0) + 1);
    const mine = new Set((reactions || []).filter((reaction) => reaction.user_id === user.id).map((reaction) => reaction.emoji));
    const reactionButtons = ['❤️','👍','😂','🔥','👏'].map((emoji) => '<button type="button" data-post-react="' + esc(post.id) + '" data-emoji="' + esc(emoji) + '" class="' + (mine.has(emoji) ? 'active' : '') + '">' + emoji + ' <span>' + (counts[emoji] || 0) + '</span></button>').join('');
    const commentMarkup = (comments || []).map((comment) => {
      const profile = profiles.get(comment.author_id) || {};
      return '<div class="media-comment"><strong>' + esc(profile.display_mode === 'anonymous' ? 'Anonymous' : (profile.username || 'MATRIX student')) + '</strong><span>' + esc(comment.body) + '</span>' + (comment.author_id === user.id || isModerator ? '<button type="button" data-comment-delete="' + esc(comment.id) + '" title="Delete comment">×</button>' : '') + '</div>';
    }).join('');
    const attachmentMarkup = (attachments || []).map((attachment) => {
      const url = attachment.signed_url || '';
      const mime = String(attachment.mime_type || '').toLowerCase();
      const nameSafe = esc(attachment.file_name || 'ملف مرفق');
      const kind = fileKind(attachment);
      const meta = sizeLabel(attachment.file_size);
      if (!url) return '<div class="media-post-file">📎 ' + nameSafe + '<span class="media-attachment-meta">تعذر إنشاء رابط الملف</span></div>';
      if (mime.startsWith('image/')) return '<figure><img src="' + esc(url) + '" alt="' + nameSafe + '" loading="lazy"><figcaption class="media-attachment-meta">' + nameSafe + ' · ' + meta + '</figcaption></figure>';
      if (mime.startsWith('video/')) return '<div><video controls playsinline preload="metadata" src="' + esc(url) + '"></video><small class="media-attachment-meta">' + nameSafe + ' · ' + meta + '</small></div>';
      if (mime.startsWith('audio/')) return '<div><audio controls preload="none" src="' + esc(url) + '"></audio><small class="media-attachment-meta">' + nameSafe + ' · ' + meta + '</small></div>';
      if (kind === 'PDF') return '<div><iframe class="media-pdf-preview" title="' + nameSafe + '" loading="lazy" src="' + esc(url) + '#toolbar=1"></iframe><a class="media-post-file" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">📄 ' + nameSafe + '<span class="file-open">فتح PDF ↗</span></a><small class="media-attachment-meta">' + meta + '</small></div>';
      return '<a class="media-post-file" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" download="' + nameSafe + '"><span class="file-kind">' + kind + '</span><span class="file-copy"><strong>' + nameSafe + '</strong><small>' + meta + '</small></span><span class="file-open">فتح / تنزيل ↗</span></a>';
    }).join('');
    const kindLabel = typeof mediaPostKindLabel === 'function' ? mediaPostKindLabel(post.post_kind) : 'منشور';
    return '<article class="media-post ' + (post.is_pinned ? 'pinned' : '') + '" data-post="' + esc(post.id) + '"><div class="media-post-top"><div class="media-author"><div class="media-author-avatar">' + esc(name.slice(0,1).toUpperCase()) + '</div><div class="media-author-meta"><strong>' + esc(name) + '</strong><small>' + new Date(post.created_at).toLocaleString() + '</small></div></div><span class="media-tag">' + esc(kindLabel) + '</span><div class="media-post-more-wrap"><button type="button" class="media-post-more" data-open-post-more aria-label="خيارات المنشور" aria-expanded="false">⋮</button><div class="media-post-more-menu" hidden><button type="button" data-media-more-action="share">مشاركة المنشور</button><button type="button" data-media-more-action="copy">نسخ رابط المنشور</button><button type="button" data-media-more-action="save">' + (isPostSaved(post.id) ? 'إزالة من المحفوظات' : 'حفظ المنشور') + '</button></div></div></div>' + (post.title ? '<h2>' + esc(post.title) + '</h2>' : '') + '<div class="media-post-body">' + formatPostBody(post.body) + '</div>' + youtubeEmbed(post.body) + (attachmentMarkup ? '<div class="media-post-attachments">' + attachmentMarkup + '</div>' : '') + '<div class="media-post-actions">' + reactionButtons + '<button type="button" data-comment-focus="' + esc(post.id) + '">💬 ' + (comments || []).length + ' تعليق</button>' + (isModerator ? '<span class="media-admin-actions"><button type="button" data-post-edit="' + esc(post.id) + '">تعديل</button><button type="button" data-post-pin="' + esc(post.id) + '">' + (post.is_pinned ? 'إلغاء التثبيت' : 'تثبيت') + '</button><button type="button" data-post-delete="' + esc(post.id) + '">حذف</button></span>' : '') + '</div><div class="media-comments">' + commentMarkup + '<form class="media-comment-form" data-comment-form="' + esc(post.id) + '"><input maxlength="3000" placeholder="اكتب تعليقك..." aria-label="اكتب تعليقك"><button type="submit">إرسال</button></form></div></article>';
  }
  function isPostSaved(id) {
    try { return (JSON.parse(localStorage.getItem('matrix-media-saved-posts') || '[]') || []).includes(id); } catch (_) { return false; }
  }
  async function copyText(value) {
    try { await navigator.clipboard.writeText(value); return true; }
    catch (_) {
      const field = document.createElement('textarea');
      field.value = value; field.style.position = 'fixed'; field.style.opacity = '0';
      document.body.appendChild(field); field.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      field.remove(); return ok;
    }
  }
  function postUrl(id) {
    const url = new URL(window.location.href);
    url.searchParams.set('post', id);
    return url.toString();
  }
  function closePostMenusOnOutside(event) {
    if (event.target.closest('.media-post-more-wrap')) return;
    document.querySelectorAll('.media-post-more-menu:not([hidden])').forEach((menu) => menu.hidden = true);
    document.querySelectorAll('[data-open-post-more][aria-expanded="true"]').forEach((button) => button.setAttribute('aria-expanded','false'));
  }
  async function onMediaPostActions(event) {
    const open = event.target.closest('[data-open-post-more]');
    if (open) {
      const menu = open.parentElement.querySelector('.media-post-more-menu');
      const showing = !menu.hidden;
      document.querySelectorAll('.media-post-more-menu').forEach((item) => item.hidden = true);
      document.querySelectorAll('[data-open-post-more]').forEach((item) => item.setAttribute('aria-expanded','false'));
      menu.hidden = showing;
      open.setAttribute('aria-expanded', String(!showing));
      return;
    }
    const action = event.target.closest('[data-media-more-action]');
    if (!action) return;
    const article = action.closest('[data-post]');
    const postId = article?.dataset.post;
    if (!postId) return;
    const actionName = action.dataset.mediaMoreAction;
    const url = postUrl(postId);
    if (actionName === 'copy') notify(await copyText(url) ? 'تم نسخ رابط المنشور.' : 'تعذر نسخ الرابط.');
    if (actionName === 'share') {
      try {
        if (navigator.share) await navigator.share({ title: 'MATRIX MEDIA', text: 'منشور من MATRIX', url });
        else notify(await copyText(url) ? 'تم نسخ رابط المشاركة.' : 'تعذر مشاركة الرابط.');
      } catch (error) { if (error?.name !== 'AbortError') notify('تعذرت مشاركة المنشور.'); }
    }
    if (actionName === 'save') {
      let ids = []; try { ids = JSON.parse(localStorage.getItem('matrix-media-saved-posts') || '[]') || []; } catch (_) {}
      ids = ids.includes(postId) ? ids.filter((id) => id !== postId) : [...ids, postId];
      try { localStorage.setItem('matrix-media-saved-posts', JSON.stringify(ids)); } catch (_) {}
      action.textContent = ids.includes(postId) ? 'إزالة من المحفوظات' : 'حفظ المنشور';
      notify(ids.includes(postId) ? 'تم حفظ المنشور على هذا الجهاز.' : 'تمت إزالة المنشور من المحفوظات.');
    }
    const menu = action.closest('.media-post-more-menu');
    if (menu) menu.hidden = true;
    menu?.parentElement.querySelector('[data-open-post-more]')?.setAttribute('aria-expanded','false');
  }

  async function fetchChannelFeed() {
    const root = byId('mediaFeed');
    if (!root || !user) return;
    if (feedBusy) { feedRefreshPending = true; return; }
    feedBusy = true;
    // Show the admin editor immediately; never make it wait for posts to finish loading.
    byId('mediaComposer')?.classList.toggle('hidden', !canManageChannels());
    try {
      if (!channelRows.length) await loadMediaChannels();
      if (!selectedChannelId) selectedChannelId = channelRows.find((channel) => channel.is_primary)?.id || PRIMARY_CHANNEL_ID;
      window.matrixSelectedMediaChannelId = selectedChannelId;
      // Keep the current feed/empty state on screen during refresh instead of
      // replacing it with a blocking loading card.
      const postsQuery = sbClient.from('matrix_social_posts')
        .select('id,channel_id,author_id,title,body,post_kind,is_pinned,created_at')
        .eq('channel_id', selectedChannelId).is('deleted_at', null)
        .order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).limit(50);
      const postsResult = await Promise.race([
        postsQuery,
        new Promise((resolve) => setTimeout(() => resolve({ data: null, error: new Error('timeout') }), 8000))
      ]);
      const { data: posts, error } = postsResult;
      if (error || !Array.isArray(posts)) throw (error || new Error('تعذر تحميل منشورات القناة.'));

      mediaPostsCache = posts || [];
      byId('mediaComposer')?.classList.toggle('hidden', !canManageChannels());
      byId('publishMediaPost')?.toggleAttribute('aria-disabled', !canManageChannels());
      if (!mediaPostsCache.length) {
        root.innerHTML = '<div class="media-empty">القناة دي لسه مفيهاش منشورات. أول إعلان أو محتوى من فريق MATRIX هيظهر هنا.</div>';
        return;
      }
      const ids = mediaPostsCache.map((post) => post.id);
      const [commentsResult, reactionsResult, attachmentsResult] = await Promise.all([
        sbClient.from('matrix_social_post_comments').select('id,post_id,author_id,body,created_at').in('post_id', ids).is('deleted_at', null).order('created_at', { ascending: true }),
        sbClient.from('matrix_social_post_reactions').select('post_id,user_id,emoji').in('post_id', ids),
        sbClient.from('matrix_social_post_attachments').select('id,post_id,file_name,mime_type,file_size,storage_path').in('post_id', ids)
      ]);
      if (commentsResult.error) throw commentsResult.error;
      if (reactionsResult.error) throw reactionsResult.error;
      if (attachmentsResult.error) throw attachmentsResult.error;
      const signedAttachments = await Promise.all((attachmentsResult.data || []).map(async (attachment) => {
        const { data, error: signedError } = await sbClient.storage.from('matrix-social-files').createSignedUrl(attachment.storage_path, 3600);
        return { ...attachment, signed_url: signedError ? null : data?.signedUrl || null };
      }));
      const authorIds = [...new Set([...mediaPostsCache.map((post) => post.author_id), ...(commentsResult.data || []).map((comment) => comment.author_id)])].filter((id) => !profiles.has(id));
      if (authorIds.length) {
        const { data: profilesData, error: profileError } = await sbClient.from('matrix_social_profiles').select('user_id,username,display_mode,avatar_url,cover_url').in('user_id', authorIds);
        if (profileError) throw profileError;
        (profilesData || []).forEach((profile) => profiles.set(profile.user_id, profile));
      }
      byId('matrixPostChannelLabel').textContent = 'النشر في: ' + (selectedChannel()?.name || 'MATRIX Channel');
      root.innerHTML = mediaPostsCache.map((post) => renderChannelPost(
        post,
        (commentsResult.data || []).filter((comment) => comment.post_id === post.id),
        (reactionsResult.data || []).filter((reaction) => reaction.post_id === post.id),
        signedAttachments.filter((attachment) => attachment.post_id === post.id)
      )).join('');
      const deepLinkedPost = new URLSearchParams(window.location.search).get('post');
      if (deepLinkedPost && mediaPostsCache.some((post) => post.id === deepLinkedPost)) {
        setTimeout(() => root.querySelector('[data-post="' + deepLinkedPost + '"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
      }
    } catch (error) {
      console.error('MATRIX channel feed failed:', error);
      root.innerHTML = '<div class="media-empty">تعذر تحميل محتوى القناة. ' + esc(error?.message || 'تحقق من الاتصال وحاول مرة أخرى.') + '<br><button type="button" id="matrixRetryFeed" class="tool-btn">إعادة المحاولة</button></div>';
      byId('matrixRetryFeed')?.addEventListener('click', () => fetchChannelFeed());
    } finally {
      feedBusy = false;
      if (feedRefreshPending) {
        feedRefreshPending = false;
        setTimeout(() => fetchChannelFeed(), 0);
      }
    }
  }

  async function refreshMediaDirectory() {
    await loadMediaChannels(true);
    await fetchChannelFeed();
  }

  async function uploadOneMediaFile(file, path, progressCallback) {
    if (file.size > 6 * 1024 * 1024 && window.tus?.Upload) {
      const { data: sessionData, error: sessionError } = await sbClient.auth.getSession();
      if (sessionError || !sessionData?.session) throw new Error('انتهت جلسة الدخول. سجّل الدخول مرة أخرى.');
      const url = String(cfg.SUPABASE_URL).replace('.supabase.co', '.storage.supabase.co') + '/storage/v1/upload/resumable';
      await new Promise((resolve, reject) => {
        let settled = false;
        const finish = (fn, value) => { if (settled) return; settled = true; activeTusUpload = null; activeTusCancel = null; fn(value); };
        const upload = new window.tus.Upload(file, {
          endpoint: url,
          chunkSize: 6 * 1024 * 1024,
          retryDelays: [0, 3000, 5000, 10000, 20000],
          headers: { authorization: 'Bearer ' + sessionData.session.access_token, apikey: cfg.SUPABASE_ANON_KEY },
          metadata: { bucketName: 'matrix-social-files', objectName: path, contentType: file.type || 'application/octet-stream', cacheControl: '3600' },
          onProgress: (sent, total) => progressCallback(sent, total),
          onError: (error) => finish(reject, error),
          onSuccess: () => finish(resolve)
        });
        activeTusUpload = upload;
        activeTusCancel = () => finish(reject, new DOMException('Upload cancelled', 'AbortError'));
        if (uploadCancelled) { upload.abort(true).then(() => finish(reject, new DOMException('Upload cancelled', 'AbortError'))).catch((error) => finish(reject, error)); return; }
        upload.start();
      });
      return;
    }
    if (uploadCancelled) throw new DOMException('Upload cancelled', 'AbortError');
    const { error } = await sbClient.storage.from('matrix-social-files').upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type || 'application/octet-stream' });
    if (error) throw error;
  }
  function setUploadProgress(percent, status, indeterminate = false) {
    const panel = byId('matrixMediaUploadProgress');
    const track = byId('matrixMediaProgressTrack');
    const bar = byId('matrixMediaProgressBar');
    if (!panel || !track || !bar) return;
    panel.classList.remove('hidden');
    track.classList.toggle('indeterminate', indeterminate);
    bar.style.width = Math.max(0, Math.min(100, percent)) + '%';
    byId('matrixMediaUploadStatus').textContent = status;
  }
  async function publishChannelPost() {
    if (!canManageChannels() || !user) return;
    const title = byId('mediaPostTitle').value.trim();
    const body = byId('mediaPostBody').value.trim();
    const kind = byId('mediaPostKind').value;
    const files = [...selectedFiles];
    if (!body && !files.length) return notify('اكتب محتوى المنشور أو أرفق ملفًا.');
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (files.some((file) => file.size > MAX_FILE_BYTES) || totalBytes > MAX_TOTAL_BYTES) return notify('الحد الأقصى 50MB للملف الواحد و200MB للمرفقات مجتمعة.');
    if (!selectedChannel()) return notify('لا توجد قناة محددة للنشر.');
    const button = byId('publishMediaPost');
    uploadCancelled = false;
    button.disabled = true;
    button.textContent = 'جارٍ تجهيز المنشور…';
    const { data: post, error: postError } = await sbClient.from('matrix_social_posts').insert({
      channel_id: selectedChannelId,
      author_id: user.id,
      title,
      body: body || 'مرفق من MATRIX',
      post_kind: kind
    }).select('id').single();
    if (postError) {
      button.disabled = false;
      button.textContent = 'نشر المنشور ↗';
      notify('تعذر إنشاء المنشور: ' + postError.message);
      return;
    }
    const uploadedPaths = [];
    const attachmentRows = [];
    let completedBytes = 0;
    try {
      if (files.length) {
        setUploadProgress(0, 'جارٍ رفع ' + files.length + ' ملف…');
        for (let index = 0; index < files.length; index++) {
          const file = files[index];
          if (uploadCancelled) throw new DOMException('Upload cancelled', 'AbortError');
          const safeName = safeStorageName(file.name, 90);
          const path = 'posts/' + user.id + '/' + crypto.randomUUID() + '-' + safeName;
          setUploadProgress(totalBytes ? completedBytes / totalBytes * 100 : 0, 'رفع الملف ' + (index + 1) + ' من ' + files.length + ': ' + file.name, file.size <= 6 * 1024 * 1024);
          await uploadOneMediaFile(file, path, (sent) => {
            const overall = totalBytes ? ((completedBytes + sent) / totalBytes) * 100 : 0;
            setUploadProgress(overall, 'جارٍ رفع ' + file.name + ' · ' + Math.round(overall) + '%');
          });
          uploadedPaths.push(path);
          if (uploadCancelled) throw new DOMException('Upload cancelled', 'AbortError');
          attachmentRows.push({ post_id: post.id, uploader_id: user.id, storage_path: path, file_name: file.name, mime_type: file.type || 'application/octet-stream', file_size: file.size });
          completedBytes += file.size;
          setUploadProgress(totalBytes ? completedBytes / totalBytes * 100 : 100, 'تم رفع ' + (index + 1) + ' من ' + files.length + ' ملفات.');
        }
        if (uploadCancelled) throw new DOMException('Upload cancelled', 'AbortError');
        const { error: attachmentsError } = await sbClient.from('matrix_social_post_attachments').insert(attachmentRows);
        if (attachmentsError) throw attachmentsError;
      }
      if (uploadCancelled) throw new DOMException('Upload cancelled', 'AbortError');
      byId('mediaPostTitle').value = '';
      byId('mediaPostBody').value = '';
      byId('mediaPostFiles').value = '';
      byId('matrixMediaCameraInput').value = '';
      selectedFiles = [];
      renderSelectedFiles();
      byId('matrixMediaUploadProgress')?.classList.add('hidden');
      notify('تم نشر المنشور في ' + selectedChannel()?.name + '.');
      await fetchChannelFeed();
    } catch (error) {
      if (activeTusUpload) {
        try { await activeTusUpload.abort(true); } catch (_) {}
        activeTusUpload = null;
      }
      if (uploadedPaths.length) await sbClient.storage.from('matrix-social-files').remove(uploadedPaths);
      await sbClient.from('matrix_social_posts').delete().eq('id', post.id);
      byId('matrixMediaUploadProgress')?.classList.add('hidden');
      notify(error?.name === 'AbortError' || uploadCancelled ? 'تم إلغاء رفع المنشور وإزالة الملفات غير المكتملة.' : 'فشل رفع المرفقات، ولم يتم نشر المنشور. ' + (error?.message || ''));
    } finally {
      uploadCancelled = false;
      button.disabled = false;
      button.textContent = 'نشر المنشور ↗';
      byId('matrixMediaCancelUpload')?.classList.add('hidden');
    }
  }
  async function cancelPostUpload() {
    if (!activeTusUpload && !byId('matrixMediaUploadProgress')?.classList.contains('hidden')) {
      uploadCancelled = true;
      byId('matrixMediaUploadStatus').textContent = 'جارٍ إلغاء الرفع…';
      byId('matrixMediaCancelUpload')?.classList.add('hidden');
      return;
    }
    uploadCancelled = true;
    if (activeTusUpload) {
      const upload = activeTusUpload;
      try { await upload.abort(true); } catch (_) {}
      activeTusCancel?.();
      activeTusUpload = null;
    }
  }

  async function loadSocialGroupsSafely() {
    const root = byId('groupList');
    if (!user || !sbClient || !root) return;
    // Use the verified directory as an immediate offline-safe first paint.
    if (Array.isArray(window.MATRIX_GROUP_FALLBACK)) {
      groups = window.MATRIX_GROUP_FALLBACK.slice();
      renderGroups();
    }
    if (window.matchMedia('(max-width:760px)').matches && typeof openDrawer === 'function') openDrawer();
    byId('mediaComposer')?.classList.toggle('hidden', !canManageChannels());
    const withTimeout = (promise, ms) => Promise.race([
      promise,
      new Promise((resolve) => setTimeout(() => resolve({ data: null, error: new Error('timeout') }), ms))
    ]);
    try {
      // The table has an authenticated SELECT policy; try it before the RPC.
      let result = await withTimeout(
        sbClient.from('matrix_social_groups')
          .select('id,slug,name,description,group_kind,is_joinable,allow_member_posts,created_at')
          .order('created_at', { ascending: true }),
        4000
      );
      if (result.error || !Array.isArray(result.data)) {
        result = await withTimeout(sbClient.rpc('matrix_social_list_groups'), 4000);
      }
      if (result.error || !Array.isArray(result.data)) throw (result.error || new Error('تعذر تحديث دليل المجموعات.'));
      // Keep the sidebar limited to the four agreed core rooms.
      // Legacy rooms remain in the database with their messages untouched.
      const coreOrder = ['general', 'study-rooms', 'questions', 'announcements'];
      groups = result.data
        .filter((group) => coreOrder.includes(group.slug))
        .sort((a, b) => coreOrder.indexOf(a.slug) - coreOrder.indexOf(b.slug));
      // If the live directory is briefly incomplete, preserve the four local entries.
      if (groups.length !== coreOrder.length && Array.isArray(window.MATRIX_GROUP_FALLBACK)) {
        const bySlug = new Map(groups.map((group) => [group.slug, group]));
        groups = window.MATRIX_GROUP_FALLBACK.map((fallback) => bySlug.get(fallback.slug) || fallback);
      }
      renderGroups();
      root.dataset.directoryMode = 'live';
    } catch (error) {
      console.warn('MATRIX group directory kept its verified offline-safe list:', error);
      root.dataset.directoryMode = 'fallback';
      const note = document.createElement('div');
      note.className = 'group-sync-note';
      note.textContent = 'قائمة المجموعات محفوظة — تعذّر تحديثها الآن';
      root.prepend(note);
    }
    // Secondary panels must never block the group directory.
    Promise.allSettled([loadDMs(), fetchChannelFeed()]);
  }
  function subscribeMediaTables() {
    if (mediaFeedChannel) { try { sbClient.removeChannel(mediaFeedChannel); } catch (_) {} }
    mediaFeedChannel = sbClient.channel('matrix-media-feed-v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matrix_social_posts' }, () => scheduleFeedRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matrix_social_post_comments' }, () => scheduleFeedRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matrix_social_post_reactions' }, () => scheduleFeedRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matrix_social_post_attachments' }, () => scheduleFeedRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matrix_media_channels' }, async () => { await loadMediaChannels(true); scheduleFeedRefresh(); })
      .subscribe();
  }
  function scheduleFeedRefresh() {
    clearTimeout(feedReloadTimer);
    feedReloadTimer = setTimeout(() => fetchChannelFeed(), 180);
  }

  const originalStartSocial = startSocial;
  // Restore admin controls even if a secondary enhancement (for example DM loading)
  // fails after the primary account/role check has completed.
  startSocial = async function(...args) {
    let result;
    try {
      result = await originalStartSocial.apply(this, args);
    } finally {
      mountChannelUI();
      syncAdminMediaUI();
      renderChannelCards();
      if (typeof user !== 'undefined' && user) {
        Promise.allSettled([loadMediaChannels(), fetchChannelFeed()]);
      }
    }
    return result;
  };
  loadGroups = async function() {
    // Paint groups first. Channel loading runs independently and cannot leave the
    // user stuck on "جارٍ تحميل المجموعات…" if its request is slow or unavailable.
    const groupsReady = loadSocialGroupsSafely();
    loadMediaChannels().catch((error) => console.warn('MATRIX channel list unavailable:', error));
    return groupsReady;
  };
  fetchMediaFeed = fetchChannelFeed;
  publishMediaPost = publishChannelPost;
  subscribeMediaFeed = subscribeMediaTables;
  openMediaHome = function() {
    closeDrawer?.();
    activeGroup = null;
    if (typeof renderGroups === 'function') renderGroups();
    byId('chatPanel')?.classList.remove('show');
    byId('welcomePanel')?.classList.remove('hidden');
    byId('app')?.classList.remove('chat-open');
    byId('roomTitle').textContent = 'MATRIX MEDIA';
    byId('roomSubtitle').textContent = 'القنوات والمنشورات والملفات المهمة';
    if (typeof setSocialTab === 'function') setSocialTab('posts');
    fetchChannelFeed();
  };

  mountChannelUI();
  renderChannelCards();
  syncAdminMediaUI();
  if (byId('mediaAttachButton')) byId('mediaAttachButton').onclick = () => byId('mediaPostFiles')?.click();
  if (byId('publishMediaPost')) byId('publishMediaPost').onclick = () => publishChannelPost();
  const channelPhotoPreview = byId('matrixMediaChannelPhotoPreview');
  if (channelPhotoPreview) channelPhotoPreview.textContent = 'M';
  if (typeof user !== 'undefined' && user) {
    loadMediaChannels(true).then(() => fetchChannelFeed());
    subscribeMediaTables();
  }
})();
