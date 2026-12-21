(() => {
  'use strict';

  if (window.__xaiContentLoaded) return;
  window.__xaiContentLoaded = true;

  const SELECTORS = {
    tweetArticle: 'article[data-testid="tweet"]',
    tweetText: '[data-testid="tweetText"]',
    replyButton: '[data-testid="reply"]',
    userName: '[data-testid="User-Name"]',
    engagementAction: '[data-engagement-action]',
    postAvatar: '[data-post-avatar]'
  };

  let currentUrl = location.href;
  let observer = null;

  let injectTimer = null;
  let lastFocusedCompose = null;

  document.addEventListener('focusin', (e) => {
    const box = e.target.closest?.('[data-testid^="tweetTextarea_"], textarea, [contenteditable="true"], [role="textbox"]');
    if (box && isComposeCandidate(box)) lastFocusedCompose = box;
  }, true);

  function isVisible(el) {
    return !!el && el.getClientRects().length > 0;
  }

  function isComposeCandidate(el) {
    if (!el || !isVisible(el) || !el.matches) return false;
    if (el.matches('[data-testid^="tweetTextarea_"]')) return true;
    if (!el.matches('textarea, [contenteditable="true"], [role="textbox"]')) return false;
    const hint = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('placeholder') || ''} ${el.getAttribute('aria-placeholder') || ''}`.toLowerCase();
    return /reply|post|tweet|happening/.test(hint);
  }

  function findComposeBoxes() {
    return Array.from(document.querySelectorAll('[data-testid^="tweetTextarea_"], textarea, [contenteditable="true"], [role="textbox"]'))
      .filter(isComposeCandidate);
  }

  function getTweetArticles() {
    const legacy = Array.from(document.querySelectorAll(SELECTORS.tweetArticle));
    if (legacy.length) return legacy;
    return Array.from(document.querySelectorAll('article'))
      .filter((article) => article.querySelector(SELECTORS.postAvatar));
  }

  function getTweetTextEl(tweet) {
    return tweet?.querySelector(SELECTORS.tweetText) || tweet?.querySelector('div[lang]');
  }

  function getReplyActionButton(tweet) {
    const legacy = tweet?.querySelector(SELECTORS.replyButton);
    if (legacy) return legacy;
    return Array.from(tweet?.querySelectorAll('button[aria-label]') || [])
      .find((btn) => (btn.getAttribute('aria-label') || '').trim().endsWith('Reply')) || null;
  }

  function findComposerRoot(box) {
    const legacyToolbar = box.closest('[data-testid="toolBar"]');
    if (legacyToolbar) return legacyToolbar;
    let el = box.parentElement;
    while (el && el !== document.body) {
      if (el.querySelector('button[aria-label="Add media"]')) return el;
      el = el.parentElement;
    }
    return box.parentElement;
  }

  function findPostButton() {
    const legacy = document.querySelector('[data-testid="tweetButton"], [data-testid="tweetButtonInline"]');
    if (legacy && isVisible(legacy)) return legacy;
    const box = findComposeBox();
    const root = box ? findComposerRoot(box) : null;
    const scopes = [root, root?.parentElement, document].filter(Boolean);
    for (const scope of scopes) {
      const buttons = Array.from(scope.querySelectorAll('button'))
        .filter((btn) => isVisible(btn) && !btn.disabled);
      const found = buttons.find((btn) => (btn.innerText || '').trim() === 'Post')
        || buttons.find((btn) => (btn.innerText || '').trim() === 'Reply');
      if (found) return found;
    }
    return null;
  }

  function waitForComposeBox(timeout = 10000) {
    return new Promise((resolve) => {
      const existing = findComposeBox();
      if (existing) return resolve(existing);
      const timer = setTimeout(() => {
        obs.disconnect();
        resolve(null);
      }, timeout);
      const obs = new MutationObserver(() => {
        const box = findComposeBox();
        if (box) {
          clearTimeout(timer);
          obs.disconnect();
          resolve(box);
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    });
  }

  function findComposeBox(scope, preferLastFocused = false) {
    const boxes = findComposeBoxes();
    if (!boxes.length) return null;

    if (preferLastFocused && lastFocusedCompose && lastFocusedCompose.isConnected && isVisible(lastFocusedCompose)) {
      const scopeTop = scope && scope.getBoundingClientRect ? scope.getBoundingClientRect().top : null;
      if (scopeTop === null || lastFocusedCompose.getBoundingClientRect().top >= scopeTop - 4) {
        return lastFocusedCompose;
      }
    }

    const active = document.activeElement;
    const activeBox = boxes.find((box) => box === active || box.contains(active));
    if (activeBox) return activeBox;

    const visible = boxes.filter(isVisible);
    const candidates = visible.length ? visible : boxes;

    if (scope && scope.getBoundingClientRect) {
      const scopeTop = scope.getBoundingClientRect().top;
      const below = candidates.filter((box) => box.getBoundingClientRect().top >= scopeTop - 4);
      if (below.length) return below[below.length - 1];
    }

    if (location.pathname.includes('/status/')) return candidates[candidates.length - 1];
    return candidates[0];
  }

  function needsButtons() {
    for (const article of getTweetArticles()) {
      if (!article.querySelector('.x-ai-reply-btn')) return true;
    }
    const onStatusPage = location.pathname.includes('/status/');
    if (!onStatusPage && findComposeBox() && !document.querySelector('.x-ai-generate-btn')) return true;
    if (location.pathname.includes('/compose/post') && findComposeBox() && !document.querySelector('.x-ai-reply-types-bar')) return true;
    return false;
  }

  function scheduleInject() {
    if (injectTimer) return;
    injectTimer = setTimeout(() => {
      injectTimer = null;
      if (needsButtons()) injectButtons();
    }, 400);
  }

  function observeNavigation() {
    observer = new MutationObserver(() => {
      if (location.href !== currentUrl) {
        currentUrl = location.href;
        setTimeout(onPageChange, 500);
      }
      scheduleInject();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function onPageChange() {
    injectButtons();
    injectStyles();
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function injectStyles() {
    if (document.querySelector('#x-ai-styles')) return;
    const style = document.createElement('style');
    style.id = 'x-ai-styles';
    style.textContent = `
      .x-ai-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border: 1px solid #2f3336;
        border-radius: 999px;
        background: transparent;
        color: #e7e9ea;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        transition: background-color .15s, border-color .15s, color .15s;
      }
      .x-ai-btn:hover { background: rgba(231,233,234,.08); }
      .x-ai-btn:active { background: rgba(231,233,234,.14); }
      .x-ai-generate-btn {
        background: #eff3f4;
        border-color: #eff3f4;
        color: #0f1419;
      }
      .x-ai-generate-btn:hover { background: #d7dbdc; }
      .x-ai-btn-secondary { background: #eff3f4; border-color: #eff3f4; color: #0f1419; }
      .x-ai-btn-secondary:hover { background: #d7dbdc; }
      .x-ai-btn-outline { border-color: #333639; color: #e7e9ea; }
      .x-ai-btn-outline:hover { border-color: #536471; background: rgba(231,233,234,.06); }
      .x-ai-btn-sm { padding: 4px 10px; font-size: 12px; }
      .x-ai-label {
        font-size: 12px;
        font-weight: 600;
        color: #71767b;
        margin-bottom: 8px;
      }
      .x-ai-modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,.72);
        z-index: 99998;
        display: flex;
        align-items: center;
        justify-content: center;
        color-scheme: dark;
        animation: xaiFadeIn .15s ease;
      }
      .x-ai-modal {
        background: #16181c;
        border: 1px solid #2f3336;
        border-radius: 20px;
        padding: 20px;
        width: min(560px, 92vw);
        max-height: 82vh;
        overflow-y: auto;
        color: #e7e9ea;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        font-size: 14px;
        box-shadow: 0 12px 40px rgba(0,0,0,.55);
        animation: xaiScaleIn .15s ease;
      }
      .x-ai-modal h3 { letter-spacing: -0.01em; }
      .x-ai-toast {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        padding: 10px 16px;
        border-radius: 10px;
        background: #16181c;
        font-size: 13px;
        font-weight: 500;
        z-index: 99999;
        animation: xaiToastIn .2s ease;
        box-shadow: 0 8px 24px rgba(0,0,0,.5);
      }
      .x-ai-result-item {
        padding: 12px 14px;
        margin: 8px 0;
        background: transparent;
        border: 1px solid #2f3336;
        border-radius: 12px;
        cursor: pointer;
        transition: border-color .15s, background-color .15s;
        white-space: pre-wrap;
        font-size: 14px;
        line-height: 1.5;
      }
      .x-ai-result-item:hover {
        border-color: #536471;
        background: rgba(231,233,234,.04);
      }
      .x-ai-input {
        background: #000;
        border: 1px solid #333639;
        border-radius: 12px;
        padding: 10px 12px;
        color: #e7e9ea;
        font-size: 14px;
        font-family: inherit;
        width: 100%;
        outline: none;
        resize: vertical;
        transition: border-color .15s;
      }
      .x-ai-input:focus { border-color: #1d9bf0; }
      .x-ai-input::placeholder { color: #71767b; }
      .x-ai-spinner {
        width: 20px;
        height: 20px;
        border: 2px solid #2f3336;
        border-top-color: #1d9bf0;
        border-radius: 50%;
        animation: xaiSpin .7s linear infinite;
        margin: 20px auto;
      }
      @keyframes xaiFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes xaiScaleIn { from { opacity: 0; transform: scale(.98); } to { opacity: 1; transform: scale(1); } }
      @keyframes xaiToastIn { from { opacity: 0; transform: translateX(-50%) translateY(8px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
      @keyframes xaiSpin { to { transform: rotate(360deg); } }
      .x-ai-label-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 16px;
        max-height: 140px;
        overflow-y: auto;
      }
      .x-ai-label-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 11px;
        border: 1px solid #333639;
        border-radius: 999px;
        background: transparent;
        color: #e7e9ea;
        font-family: inherit;
        font-size: 13px;
        font-weight: 500;
        line-height: 1.2;
        cursor: pointer;
        transition: background-color .15s, border-color .15s, color .15s;
      }
      .x-ai-label-badge:hover { background: rgba(231,233,234,.08); }
      .x-ai-label-badge.selected {
        background: rgba(29,155,240,.12);
        border-color: #1d9bf0;
        color: #1d9bf0;
      }
      .x-ai-label-badge .x-ai-label-icon {
        font-size: 13px;
        line-height: 1;
        opacity: .9;
      }
      .x-ai-post-context {
        border: 1px solid #2f3336;
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 12px;
      }
      .x-ai-post-author {
        color: #71767b;
        font-size: 13px;
        font-weight: 500;
        margin-bottom: 4px;
      }
      .x-ai-post-text {
        color: #e7e9ea;
        font-size: 14px;
        line-height: 1.45;
      }
      .x-ai-reply-result {
        background: transparent;
        border: 1px solid #2f3336;
        border-radius: 12px;
        padding: 14px;
        margin-top: 12px;
        white-space: pre-wrap;
        font-size: 15px;
        line-height: 1.5;
        color: #e7e9ea;
        animation: xaiFadeIn .2s ease;
      }
      .x-ai-btn-fetch {
        width: 100%;
        padding: 10px 20px;
        border: none;
        border-radius: 999px;
        background: #eff3f4;
        color: #0f1419;
        font-family: inherit;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        transition: background-color .15s, opacity .15s;
      }
      .x-ai-btn-fetch:hover { background: #d7dbdc; }
      .x-ai-btn-fetch:disabled { opacity: .5; cursor: not-allowed; }
    `;
    document.head.appendChild(style);
  }

  function injectButtons() {
    if (location.pathname.includes('/status/')) removeComposeTools();
    addReplyButtons();
    addGenerateButton();
    addReplyTypesBar();
  }

  function removeComposeTools() {
    document.querySelectorAll('.x-ai-reply-types-bar').forEach((el) => el.remove());
    document.querySelectorAll('.x-ai-generate-btn').forEach((el) => el.parentElement?.remove());
  }

  function addReplyButtons() {
    getTweetArticles().forEach((tweet) => {
      if (tweet.querySelector('.x-ai-reply-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'x-ai-btn x-ai-reply-btn';
      btn.innerHTML = 'AI Reply';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openReplyGenerator(tweet);
      });
      const replyBtn = getReplyActionButton(tweet);
      const anchor = replyBtn
        ? (replyBtn.closest(SELECTORS.engagementAction) || replyBtn)
        : tweet.querySelector('[role="group"]');
      if (!anchor) return;
      anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    });
  }

  function addGenerateButton() {
    if (location.pathname.includes('/status/')) return;
    const box = findComposeBox();
    if (!box) return;
    const root = findComposerRoot(box);
    const composeWrapper = root?.parentElement;
    if (!composeWrapper || composeWrapper.querySelector('.x-ai-generate-btn')) return;
    const btnContainer = document.createElement('div');
    btnContainer.style.cssText = 'display:flex;gap:6px;margin:6px 0 8px;align-items:flex-start;align-self:flex-start;height:auto;width:fit-content;max-width:100%;flex:0 0 auto;';
    const genBtn = document.createElement('button');
    genBtn.className = 'x-ai-btn x-ai-generate-btn';
    genBtn.style.cssText = 'flex:0 0 auto;height:auto;align-self:flex-start;';
    genBtn.innerHTML = 'Generate Tweet';
    genBtn.addEventListener('click', () => openTweetGenerator());
    btnContainer.appendChild(genBtn);
    composeWrapper.insertBefore(btnContainer, root.nextSibling);
  }

  function addReplyTypesBar() {
    if (!location.pathname.includes('/compose/post')) return;
    const box = findComposeBox();
    if (!box || document.querySelector('.x-ai-reply-types-bar')) return;
    const container = document.createElement('div');
    container.className = 'x-ai-reply-types-bar';
    container.style.cssText = 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;align-items:center;align-self:flex-start;height:auto;max-width:100%;flex:0 0 auto;';
    const label = document.createElement('span');
    label.textContent = 'Reply with';
    label.style.cssText = 'font-size:12px;color:#71767b;';
    container.appendChild(label);
    const root = findComposerRoot(box);
    const parent = root?.parentElement;
    if (parent && parent !== document.body && parent.contains(box)) {
      parent.insertBefore(container, root.nextSibling);
    } else {
      box.insertAdjacentElement('afterend', container);
    }
    getEnabledReplyTypes().then((types) => {
      if (!document.body.contains(container)) return;
      types.forEach((type) => {
        const chip = document.createElement('button');
        chip.className = 'x-ai-btn x-ai-btn-outline x-ai-btn-sm x-ai-reply-type-chip';
        chip.textContent = `${type.icon || '💬'} ${type.name}`;
        chip.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const articles = getTweetArticles();
          const boxTop = box.getBoundingClientRect().top;
          const tweetEl = [...articles].reverse().find(a => a.getBoundingClientRect().top <= boxTop) || articles[0];
          if (!tweetEl) {
            showToast('No post found to reply to.', 'warning');
            return;
          }
          openReplyGenerator(tweetEl, type.name);
        });
        container.appendChild(chip);
      });
    }).catch(() => {});
  }

  function extractTweetContext(tweet) {
    const text = getTweetTextEl(tweet)?.textContent?.trim() || '';
    let author = '';
    const authorEl = tweet?.querySelector(SELECTORS.userName);
    if (authorEl) {
      const links = authorEl.querySelectorAll('a');
      for (const link of links) {
        const href = link.getAttribute('href');
        if (href && href.startsWith('/') && !href.includes('/status/')) {
          author = href.slice(1);
          break;
        }
      }
    }
    if (!author) {
      const href = Array.from(tweet?.querySelectorAll('a[href]') || [])
        .map((link) => link.getAttribute('href'))
        .find((h) => /^\/[A-Za-z0-9_]+\/?$/.test(h));
      if (href) author = href.replace(/\//g, '');
    }
    return { text, author };
  }

  function readComposeText(box) {
    if (!box) return '';
    const text = typeof box.value === 'string' ? box.value : box.textContent;
    return (text || '').trim();
  }

  function readDraft(tweet) {
    const box = findComposeBox(tweet, true);
    return { text: readComposeText(box).slice(0, 2000), box };
  }

  function insertIntoCompose(text, replace = false, target = null) {
    const box = target && target.isConnected ? target : findComposeBox();
    if (!box) return false;
    box.focus();
    if (replace) {
      if (typeof box.value === 'string' && typeof box.select === 'function') {
        box.select();
      } else {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(box);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
    document.execCommand('insertText', false, text);
    box.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  function createModal(title, content) {
    const overlay = document.createElement('div');
    overlay.className = 'x-ai-modal-overlay';
    const modal = document.createElement('div');
    modal.className = 'x-ai-modal';
    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h3 style="margin:0;font-size:18px;font-weight:700;">${title}</h3>
        <button class="x-ai-close" style="background:none;border:none;color:#71767b;font-size:24px;cursor:pointer;padding:4px 8px;">✕</button>
      </div>
      <div class="x-ai-modal-body">${content}</div>
    `;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    modal.querySelector('.x-ai-close').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    return { overlay, modal, close };
  }

  function showToast(message, type = 'info') {
    const colors = { info: '#1d9bf0', success: '#00ba7c', error: '#f4212e', warning: '#ffd400' };
    const existing = document.querySelector('.x-ai-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'x-ai-toast';
    toast.textContent = message;
    toast.style.background = '#16181c';
    toast.style.border = `1px solid ${colors[type] || colors.info}`;
    toast.style.color = '#e7e9ea';
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  function send_message(msg) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(msg, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response && response.success !== undefined) {
          if (response.success) resolve(response.data);
          else reject(new Error(response.error || 'Unknown error'));
        } else {
          resolve(response);
        }
      });
    });
  }

  // ==================== AUTO-POST ====================

  async function autoPostFromSchedule() {

    try {
      const scheduleData = await send_message({ type: 'GET_POST_SCHEDULE' });
      if (!scheduleData || !scheduleData.schedule) {
        return { success: false, error: 'No schedule data' };
      }

      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const dayEntry = scheduleData.schedule.find(d => d.date === todayStr) || scheduleData.schedule.find(d => !d.date && d.day === today.getDate());

      if (!dayEntry) {
        return { success: false, error: 'No posts for today (' + todayStr + ')' };
      }

      const sentPosts = await send_message({ type: 'GET_SENT_POSTS' }) || [];
      const unsentPost = dayEntry.posts ? dayEntry.posts.find(p => p.enabled !== false && !sentPosts.find(s => s.postId === p.id)) : null;
      const postText = dayEntry.posts ? (unsentPost ? unsentPost.text : null) : dayEntry.text;

      if (!postText) {
        return { success: true, message: 'All sent' };
      }


      const textarea = await waitForComposeBox(8000);

      if (!textarea) {
        return { success: false, error: 'Textarea not found' };
      }

      textarea.focus();
      await sleep(300);
      document.execCommand('insertText', false, postText);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(1000);

      const postBtn = findPostButton();

      if (!postBtn) {
        return { success: false, error: 'Post button not found' };
      }

      await sleep(500);
      postBtn.click();
      await sleep(3000);

      if (unsentPost) {
        await send_message({
          type: 'MARK_POST_SENT',
          postId: unsentPost.id,
          sentAt: Date.now()
        });
      }

      return { success: true };

    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ==================== MESSAGE HANDLERS ====================

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SHOW_TOAST') {
      showToast(message.message, message.level);
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'SHOW_REPLIES') {
      const modal = createModal('AI Replies', '<div id="xai-replies"></div>');
      const container = modal.modal.querySelector('#xai-replies');
      const replies = message.replies.split(/---/).map(r => r.trim()).filter(Boolean);
      replies.forEach((reply) => {
        const item = document.createElement('div');
        item.className = 'x-ai-result-item';
        item.textContent = reply;
        item.addEventListener('click', () => {
          insertIntoCompose(reply);
          modal.close();
          showToast('Reply inserted!', 'success');
        });
        container.appendChild(item);
      });
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'OPEN_GENERATE') {
      openTweetGenerator();
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'OPEN_REPLY') {
      const tweets = getTweetArticles();
      if (tweets.length > 0) openReplyGenerator(tweets[0]);
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'AUTO_POST_SCHEDULED') {
      autoPostFromSchedule().then(r => sendResponse(r)).catch(e => sendResponse({ success: false, error: e.message }));
      return true;
    }

    if (message.type === 'FILL_TEXTAREA') {
      const inserted = insertIntoCompose(message.text);
      sendResponse({ ok: true, found: inserted });
      return false;
    }

    if (message.type === 'CLICK_POST') {
      const btn = findPostButton();
      if (btn) {
        btn.click();
        sendResponse({ ok: true, clicked: true });
      } else {
        sendResponse({ ok: true, clicked: false });
      }
      return false;
    }

    sendResponse({ ok: true });
    return false;
  });

  const DEFAULT_REPLY_TYPES = [
    { id: 'Ask Question', icon: '❓', desc: 'Curious follow-up' },
    { id: 'Give Suggestion', icon: '💡', desc: 'Helpful tip or idea' },
    { id: 'Agree & Support', icon: '🤝', desc: 'Show agreement' },
    { id: 'Add Insight', icon: '🧠', desc: 'Share knowledge' },
    { id: 'Humorous', icon: '😄', desc: 'Witty & fun' },
    { id: 'Professional', icon: '💼', desc: 'Expert tone' },
    { id: 'Share Experience', icon: '📖', desc: 'Personal story' },
    { id: 'Counter Point', icon: '⚖️', desc: 'Respectful debate' },
    { id: 'Thank & Appreciate', icon: '🙏', desc: 'Show gratitude' },
    { id: 'Custom', icon: '✍️', desc: 'Free-form reply' }
  ];

  async function getEnabledReplyTypes() {
    try {
      const settings = await send_message({ type: 'GET_SETTINGS' });
      if (settings && Array.isArray(settings.replyTypes)) {
        const enabled = settings.replyTypes
          .filter(r => r.enabled !== false)
          .map(r => ({ ...r, name: r.name || r.id }))
          .filter(r => r.name);
        if (enabled.length) return enabled;
      }
    } catch {}
    return DEFAULT_REPLY_TYPES;
  }

  function populateReplyLabels(modal, onSelect, preselectedLabel = '') {
    const grid = modal.modal.querySelector('#xai-labels');
    if (!grid) return;
    getEnabledReplyTypes().then((labels) => {
      if (!document.body.contains(grid)) return;
      if (!labels.length) {
        grid.innerHTML = '<p style="color:#71767b;font-size:13px;">No reply types enabled. Enable some in Settings → Reply Types.</p>';
        return;
      }
      labels.forEach((l) => {
        const name = l.name || l.id;
        const badge = document.createElement('button');
        badge.type = 'button';
        badge.className = 'x-ai-label-badge';
        badge.dataset.label = name;
        badge.innerHTML = '<span class="x-ai-label-icon"></span><span class="x-ai-label-name"></span>';
        badge.querySelector('.x-ai-label-icon').textContent = l.icon || '💬';
        badge.querySelector('.x-ai-label-name').textContent = name;
        if (l.desc) badge.title = l.desc;
        badge.addEventListener('click', () => {
          grid.querySelectorAll('.x-ai-label-badge').forEach(b => b.classList.remove('selected'));
          badge.classList.add('selected');
          onSelect(name);
        });
        grid.appendChild(badge);
        if (name === preselectedLabel) badge.click();
      });
    }).catch(() => {});
  }

  function openTweetGenerator() {
    const existing = document.querySelector('.x-ai-modal-overlay');
    if (existing) existing.remove();
    const tones = ['Professional', 'Casual', 'Humorous', 'Inspirational', 'Educational', 'Controversial', 'Storytelling', 'Custom'];
    const toneOptions = tones.map(t => `<option value="${t}">${t}</option>`).join('');
    const modal = createModal('Generate Tweet', `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <textarea class="x-ai-input" id="xai-topic" rows="3" placeholder="Topic or idea... (optional — leave empty for a general topic)"></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;" id="xai-topics"></div>
        <div style="display:flex;gap:12px;align-items:center;">
          <div style="flex:1;">
            <label style="display:block;font-size:12px;color:#71767b;margin-bottom:4px;">Tone</label>
            <select class="x-ai-input" id="xai-tone" style="padding:8px 10px;">${toneOptions}</select>
          </div>
          <div style="width:100px;">
            <label style="display:block;font-size:12px;color:#71767b;margin-bottom:4px;">Max Length</label>
            <input type="number" class="x-ai-input" id="xai-maxLength" value="280" min="1" max="280" style="padding:8px 10px;" />
          </div>
          <div style="display:flex;align-items:center;gap:6px;padding-top:16px;">
            <input type="checkbox" id="xai-hashtags" />
            <label for="xai-hashtags" style="font-size:12px;color:#71767b;cursor:pointer;">Hashtags</label>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button class="x-ai-btn x-ai-btn-outline" id="xai-cancel">Cancel</button>
          <button class="x-ai-btn" id="xai-generate">Generate</button>
        </div>
        <div id="xai-results"></div>
      </div>
    `);
    modal.modal.querySelector('#xai-cancel').addEventListener('click', modal.close);
    (async () => {
      let topics = null;
      try {
        const settings = await send_message({ type: 'GET_SETTINGS' });
        if (settings && Array.isArray(settings.topics)) {
          topics = settings.topics.filter(t => t.enabled !== false && (t.name || t.prompt));
        }
      } catch {}
      if (topics === null) {
        topics = [
          { name: 'Everyday Life', prompt: 'A small everyday moment or observation from daily life' },
          { name: 'Motivation', prompt: 'An encouraging thought about consistency and small progress' },
          { name: 'Personal Story', prompt: 'A short personal story or lesson learned' },
          { name: 'Question to Audience', prompt: 'An interesting question that invites people to share their opinions' },
          { name: 'Useful Tip', prompt: 'A practical tip that helps people in daily life' }
        ];
      }
      const wrap = modal.modal.querySelector('#xai-topics');
      if (!wrap || !document.body.contains(wrap)) return;
      topics.forEach((t) => {
        const btn = document.createElement('button');
        btn.className = 'x-ai-btn x-ai-btn-outline x-ai-btn-sm';
        btn.textContent = t.name || t.prompt;
        btn.addEventListener('click', () => {
          modal.modal.querySelector('#xai-topic').value = t.prompt || t.name || '';
        });
        wrap.appendChild(btn);
      });
    })();
    modal.modal.querySelector('#xai-generate').addEventListener('click', async () => {
      const topic = modal.modal.querySelector('#xai-topic').value.trim() || 'a general, engaging topic suitable for a broad audience';
      const tone = modal.modal.querySelector('#xai-tone').value;
      const maxLength = parseInt(modal.modal.querySelector('#xai-maxLength').value) || 280;
      const includeHashtags = modal.modal.querySelector('#xai-hashtags').checked;
      const resultsDiv = modal.modal.querySelector('#xai-results');
      resultsDiv.innerHTML = '<div class="x-ai-spinner"></div>';
      try {
        const extra = `Tone: ${tone}. Maximum ${maxLength} characters per tweet. ${includeHashtags ? 'Hashtags allowed if natural.' : 'No hashtags.'}`;
        const text = await send_message({ type: 'GENERATE', action: 'tweet_variations', topic, extra });
        const variations = String(text || '').split(/---/).map(v => v.replace(/^\d+[\.\)]\s*/, '').trim()).filter(Boolean).slice(0, 2);
        if (variations.length) {
          resultsDiv.innerHTML = '';
          variations.forEach((t) => {
            const item = document.createElement('div');
            item.className = 'x-ai-result-item';
            item.textContent = t;
            item.addEventListener('click', () => { insertIntoCompose(t); modal.close(); showToast('Inserted!', 'success'); });
            resultsDiv.appendChild(item);
          });
        } else {
          resultsDiv.innerHTML = '<p style="color:#f4212e;">No tweet generated: the AI returned an empty response. Check Settings (run Test API Connection), and if you use a reasoning/thinking model increase Max Tokens there.</p>';
        }
      } catch (err) {
        resultsDiv.innerHTML = '<p style="color:#f4212e;">Error: ' + escapeHtml(err.message) + '</p>';
      }
    });
    modal.modal.querySelector('#xai-topic').focus();
  }

  function openReplyGenerator(tweet, preselectedLabel = '') {
    const existing = document.querySelector('.x-ai-modal-overlay');
    if (existing) existing.remove();
    const ctx = extractTweetContext(tweet);
    const composeDraft = readDraft(tweet);

    let selectedLabel = preselectedLabel;

    const modal = createModal('AI Reply', `
      <div class="x-ai-post-context">
        <div class="x-ai-post-author">@${escapeHtml(ctx.author)}:</div>
        <div class="x-ai-post-text">"${escapeHtml(ctx.text)}"</div>
      </div>
      <div style="margin-bottom:16px;">
        <div class="x-ai-label">Your input (optional)</div>
        <textarea class="x-ai-input" id="xai-human-input" rows="3" placeholder="Type your own reply or extra input to guide the AI..."></textarea>
      </div>
      <div class="x-ai-label">Reply style</div>
      <div class="x-ai-label-grid" id="xai-labels"></div>
      <button class="x-ai-btn-fetch" id="xai-fetch-reply" disabled>Generate Reply</button>
      <div id="xai-reply-output"></div>
    `);

    const fetchBtn = modal.modal.querySelector('#xai-fetch-reply');
    const outputDiv = modal.modal.querySelector('#xai-reply-output');
    const humanInput = modal.modal.querySelector('#xai-human-input');
    humanInput.value = composeDraft.text;

    populateReplyLabels(modal, (name) => {
      selectedLabel = name;
      fetchBtn.disabled = false;
    }, preselectedLabel);

    fetchBtn.addEventListener('click', async () => {
      if (!selectedLabel) return;

      const humanText = humanInput.value.trim().slice(0, 2000);

      fetchBtn.disabled = true;
      fetchBtn.textContent = 'Generating...';
      outputDiv.innerHTML = '<div class="x-ai-spinner"></div>';

      try {
        const result = await send_message({
          type: 'GENERATE',
          action: 'ai_reply',
          tweetText: ctx.text,
          author: ctx.author,
          label: selectedLabel,
          draft: humanText
        });
        const replyText = String(typeof result === 'string' ? result : result?.reply || '').trim().replace(/^["']|["']$/g, '');

        outputDiv.innerHTML = '';

        if (replyText) {
          const replyItem = document.createElement('div');
          replyItem.className = 'x-ai-reply-result';
          replyItem.textContent = replyText;
          outputDiv.appendChild(replyItem);

          const insertBtn = document.createElement('button');
          insertBtn.className = 'x-ai-btn x-ai-btn-secondary';
          insertBtn.style.cssText = 'margin-top:12px;width:100%;';
          insertBtn.textContent = 'Insert Reply';
          insertBtn.addEventListener('click', () => {
            insertIntoCompose(replyText, Boolean(readComposeText(composeDraft.box)), composeDraft.box);
            modal.close();
            showToast('Reply inserted!', 'success');
          });
          outputDiv.appendChild(insertBtn);
        } else {
          outputDiv.innerHTML = '<p style="color:#f4212e;margin-top:12px;">No reply generated.</p>';
        }
      } catch (err) {
        outputDiv.innerHTML = '<p style="color:#f4212e;margin-top:12px;">Error: ' + escapeHtml(err.message) + '</p>';
      }

      fetchBtn.disabled = false;
      fetchBtn.textContent = 'Generate Reply';
    });
  }

  function init() {
    injectStyles();
    injectButtons();
    observeNavigation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
