(() => {
  'use strict';

  const SELECTORS = {
    composeBox: '[data-testid="tweetTextarea_0"]',
    tweetArticle: 'article[data-testid="tweet"]',
    tweetText: '[data-testid="tweetText"]',
    replyButton: '[data-testid="reply"]',
    timeline: '[data-testid="primaryColumn"]',
    userName: '[data-testid="User-Name"]',
    composeButton: '[data-testid="tweetButtonInline"]',
    quoteTweet: '[data-testid="quoteTweet"]',
    tweetSubmitButton: '[data-testid="tweetButton"]',
    tweetTextarea: '[data-testid="tweetTextarea_0"]',
    homeButton: '[data-testid="AppTabBar_Home_Link"]'
  };

  let currentUrl = location.href;
  let observer = null;

  function observeNavigation() {
    observer = new MutationObserver(() => {
      if (location.href !== currentUrl) {
        currentUrl = location.href;
        setTimeout(onPageChange, 500);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function onPageChange() {
    injectButtons();
    injectStyles();
  }

  function reportStatus(step, detail, status) {
    chrome.runtime.sendMessage({
      type: 'AUTOMATION_STATUS',
      step,
      detail,
      status
    }).catch(() => {});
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
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
        border-radius: 20px;
        padding: 6px 16px;
        font-size: 13px;
        cursor: pointer;
        font-weight: 500;
        transition: all 0.2s;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        white-space: nowrap;
      }
      .x-ai-btn:hover { opacity: 0.9; transform: scale(1.02); }
      .x-ai-btn:active { transform: scale(0.98); }
      .x-ai-btn-secondary { background: #1d9bf0; }
      .x-ai-btn-outline {
        background: transparent;
        border: 1px solid #536471;
        color: #e7e9ea;
      }
      .x-ai-btn-outline:hover {
        border-color: #1d9bf0;
        background: rgba(29,155,240,0.1);
      }
      .x-ai-btn-sm {
        padding: 4px 10px;
        font-size: 12px;
      }
      .x-ai-modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.6);
        z-index: 99998;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: xaiFadeIn 0.2s ease;
      }
      .x-ai-modal {
        background: #15202b;
        border-radius: 16px;
        padding: 24px;
        max-width: 600px;
        width: 90%;
        max-height: 80vh;
        overflow-y: auto;
        color: #e7e9ea;
        box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        animation: xaiScaleIn 0.2s ease;
      }
      .x-ai-toast {
        position: fixed;
        bottom: 80px;
        left: 50%;
        transform: translateX(-50%);
        padding: 12px 24px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 500;
        z-index: 99999;
        animation: xaiToastIn 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.4);
      }
      .x-ai-result-item {
        padding: 12px;
        margin: 8px 0;
        background: #192734;
        border-radius: 12px;
        cursor: pointer;
        border: 1px solid transparent;
        transition: all 0.2s;
        white-space: pre-wrap;
        font-size: 14px;
        line-height: 1.5;
      }
      .x-ai-result-item:hover {
        border-color: #1d9bf0;
        background: #1e3347;
      }
      .x-ai-toolbar {
        display: flex;
        gap: 6px;
        padding: 8px 0;
        flex-wrap: wrap;
        align-items: center;
      }
      .x-ai-input {
        background: #192734;
        border: 1px solid #38444d;
        border-radius: 8px;
        padding: 10px 14px;
        color: #e7e9ea;
        font-size: 14px;
        width: 100%;
        outline: none;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .x-ai-input:focus { border-color: #1d9bf0; }
      .x-ai-spinner {
        width: 24px;
        height: 24px;
        border: 3px solid #38444d;
        border-top-color: #1d9bf0;
        border-radius: 50%;
        animation: xaiSpin 0.8s linear infinite;
        margin: 16px auto;
      }
      @keyframes xaiFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes xaiScaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
      @keyframes xaiToastIn { from { opacity: 0; transform: translateX(-50%) translateY(20px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
      @keyframes xaiSpin { to { transform: rotate(360deg); } }
      .x-ai-label-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-bottom: 20px;
      }
      .x-ai-label-badge {
        background: #192734;
        border: 2px solid #38444d;
        border-radius: 12px;
        padding: 12px 14px;
        font-size: 13px;
        color: #e7e9ea;
        cursor: pointer;
        transition: all 0.2s ease;
        font-weight: 500;
        user-select: none;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .x-ai-label-badge:hover {
        border-color: #1d9bf0;
        background: #1e3347;
        transform: translateY(-1px);
      }
      .x-ai-label-badge.selected {
        border-color: #1d9bf0;
        background: rgba(29,155,240,0.15);
        color: #1d9bf0;
        box-shadow: 0 0 12px rgba(29,155,240,0.25);
        transform: translateY(-1px);
      }
      .x-ai-label-badge .x-ai-label-icon {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        flex-shrink: 0;
      }
      .x-ai-label-badge .x-ai-label-text {
        display: flex;
        flex-direction: column;
      }
      .x-ai-label-badge .x-ai-label-name {
        font-size: 13px;
        font-weight: 600;
        line-height: 1.2;
      }
      .x-ai-label-badge .x-ai-label-desc {
        font-size: 11px;
        color: #71767b;
        line-height: 1.3;
        margin-top: 2px;
      }
      .x-ai-label-badge.selected .x-ai-label-desc {
        color: rgba(29,155,240,0.7);
      }
      .x-ai-post-context {
        background: #192734;
        border-radius: 12px;
        padding: 14px;
        margin-bottom: 16px;
        border-left: 3px solid #1d9bf0;
      }
      .x-ai-post-author {
        color: #1d9bf0;
        font-weight: 600;
        margin-bottom: 6px;
        font-size: 14px;
      }
      .x-ai-post-text {
        color: #e7e9ea;
        font-size: 14px;
        line-height: 1.5;
      }
      .x-ai-reply-result {
        background: #192734;
        border-radius: 12px;
        padding: 14px;
        margin-top: 12px;
        border: 1px solid #38444d;
        white-space: pre-wrap;
        font-size: 14px;
        line-height: 1.5;
        color: #e7e9ea;
        animation: xaiFadeIn 0.3s ease;
      }
      .x-ai-btn-fetch {
        background: linear-gradient(135deg, #00ba7c 0%, #00a86b 100%);
        color: white;
        border: none;
        border-radius: 20px;
        padding: 10px 24px;
        font-size: 14px;
        cursor: pointer;
        font-weight: 600;
        transition: all 0.2s;
        width: 100%;
      }
      .x-ai-btn-fetch:hover { opacity: 0.9; transform: scale(1.01); }
      .x-ai-btn-fetch:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
    `;
    document.head.appendChild(style);
  }

  function injectButtons() {
    addReplyButtons();
    addGenerateButton();
  }

  function addReplyButtons() {
    document.querySelectorAll(SELECTORS.tweetArticle).forEach((tweet) => {
      if (tweet.querySelector('.x-ai-reply-btn')) return;
      const group = tweet.querySelector('[role="group"]');
      if (!group) return;
      const btn = document.createElement('button');
      btn.className = 'x-ai-btn x-ai-reply-btn';
      btn.innerHTML = '✨ AI Reply';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openReplyGenerator(tweet);
      });
      const replyBtn = group.querySelector('[data-testid="reply"]');
      if (replyBtn) {
        replyBtn.parentNode.insertBefore(btn, replyBtn.nextSibling);
      }
    });
  }

  function addGenerateButton() {
    const toolbar = document.querySelector(SELECTORS.composeBox)
      ?.closest('[data-testid="toolBar"]')
      ?.querySelector('[role="group"]');
    if (!toolbar) return;
    const composeWrapper = toolbar.closest('[data-testid="toolBar"]')?.parentElement;
    if (!composeWrapper || composeWrapper.querySelector('.x-ai-generate-btn')) return;
    const btnContainer = document.createElement('div');
    btnContainer.style.cssText = 'display:flex;gap:6px;margin-top:8px;';
    const genBtn = document.createElement('button');
    genBtn.className = 'x-ai-btn x-ai-generate-btn';
    genBtn.innerHTML = '✨ Generate Tweet';
    genBtn.addEventListener('click', () => openTweetGenerator());
    const threadBtn = document.createElement('button');
    threadBtn.className = 'x-ai-btn x-ai-btn-secondary x-ai-thread-btn';
    threadBtn.innerHTML = '🧵 Thread';
    threadBtn.addEventListener('click', () => openThreadGenerator());
    btnContainer.appendChild(genBtn);
    btnContainer.appendChild(threadBtn);
    toolbar.parentNode.insertBefore(btnContainer, toolbar.nextSibling);
  }

  function extractTweetContext(tweet) {
    const text = tweet.querySelector(SELECTORS.tweetText)?.textContent?.trim() || '';
    let author = '';
    const authorEl = tweet.querySelector(SELECTORS.userName);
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
    return { text, author };
  }

  function insertIntoCompose(text) {
    const box = document.querySelector(SELECTORS.composeBox);
    if (!box) return false;
    box.focus();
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
    toast.style.background = colors[type] || colors.info;
    toast.style.color = 'white';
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

  function waitForElement(selector, timeout) {
    return new Promise((resolve) => {
      const el = document.querySelector(selector);
      if (el) return resolve(el);

      const timer = setTimeout(() => {
        obs.disconnect();
        resolve(null);
      }, timeout || 10000);

      const obs = new MutationObserver(() => {
        const el = document.querySelector(selector);
        if (el) {
          clearTimeout(timer);
          obs.disconnect();
          resolve(el);
        }
      });

      obs.observe(document.body, { childList: true, subtree: true });
    });
  }

  // ==================== AUTO-POST ====================

  async function autoPostFromSchedule() {
    reportStatus('fetching', 'Getting today\'s post...', 'active');

    try {
      const scheduleData = await send_message({ type: 'GET_POST_SCHEDULE' });
      if (!scheduleData || !scheduleData.schedule) {
        reportStatus('fetching', 'No schedule found', 'error');
        return { success: false, error: 'No schedule data' };
      }

      const today = new Date();
      const dayOfMonth = today.getDate();
      const dayEntry = scheduleData.schedule.find(d => d.day === dayOfMonth);

      if (!dayEntry) {
        reportStatus('fetching', 'No posts for day ' + dayOfMonth, 'error');
        return { success: false, error: 'No posts for day ' + dayOfMonth };
      }

      const sentPosts = await send_message({ type: 'GET_SENT_POSTS' }) || [];
      const unsentPost = dayEntry.posts ? dayEntry.posts.find(p => !sentPosts.find(s => s.postId === p.id)) : null;
      const postText = unsentPost ? unsentPost.text : dayEntry.text;

      if (!postText) {
        reportStatus('fetching', 'All posts sent today', 'success');
        return { success: true, message: 'All sent' };
      }

      reportStatus('found', 'Post: ' + postText.substring(0, 40) + '...', 'active');

      reportStatus('typing', 'Filling textarea...', 'active');
      const textarea = await waitForElement(SELECTORS.composeBox, 8000);

      if (!textarea) {
        reportStatus('typing', 'Textarea not found', 'error');
        return { success: false, error: 'Textarea not found' };
      }

      textarea.focus();
      await sleep(300);
      document.execCommand('insertText', false, postText);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      reportStatus('typing', 'Text added', 'done');
      await sleep(1000);

      reportStatus('submit', 'Clicking Post...', 'active');
      const postBtn = document.querySelector('[data-testid="tweetButton"]');

      if (!postBtn) {
        reportStatus('submit', 'Post button not found', 'error');
        return { success: false, error: 'Post button not found' };
      }

      await sleep(500);
      postBtn.click();
      reportStatus('submit', 'Clicked', 'done');
      await sleep(3000);

      if (unsentPost) {
        await send_message({
          type: 'MARK_POST_SENT',
          postId: unsentPost.id,
          sentAt: Date.now()
        });
      }

      reportStatus('done', 'Post published!', 'success');
      return { success: true };

    } catch (error) {
      reportStatus('error', 'Error: ' + error.message, 'error');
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
      const modal = createModal('✨ AI Replies', '<div id="xai-replies"></div>');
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
      const tweets = document.querySelectorAll(SELECTORS.tweetArticle);
      if (tweets.length > 0) openReplyGenerator(tweets[0]);
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'OPEN_THREAD') {
      openThreadGenerator();
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'OPEN_AUTO_REPLY') {
      let tweetText = message.tweetText || '';
      let author = message.author || '';

      if (!tweetText) {
        const tweets = document.querySelectorAll(SELECTORS.tweetArticle);
        if (tweets.length > 0) {
          const ctx = extractTweetContext(tweets[0]);
          tweetText = ctx.text;
          author = ctx.author;
        }
      }

      if (!tweetText) {
        showToast('No tweet found on page. Navigate to a tweet first.', 'warning');
        sendResponse({ ok: false, error: 'No tweet found' });
        return false;
      }

      openAutoReplyModal(tweetText, author);
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'AUTO_POST_SCHEDULED') {
      autoPostFromSchedule().then(r => sendResponse(r)).catch(e => sendResponse({ success: false, error: e.message }));
      return true;
    }

    if (message.type === 'FILL_TEXTAREA') {
      const textarea = document.querySelector(SELECTORS.composeBox);
      if (textarea) {
        textarea.focus();
        document.execCommand('insertText', false, message.text);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        sendResponse({ ok: true, found: true });
      } else {
        sendResponse({ ok: true, found: false });
      }
      return false;
    }

    if (message.type === 'CLICK_POST') {
      const btn = document.querySelector('[data-testid="tweetButton"]');
      if (btn) {
        btn.click();
        sendResponse({ ok: true, clicked: true });
      } else {
        sendResponse({ ok: true, clicked: false });
      }
      return false;
    }

    if (message.type === 'EXTRACT_TWEETS') {
      const tweets = [];
      document.querySelectorAll(SELECTORS.tweetArticle).forEach((tweet) => {
        const ctx = extractTweetContext(tweet);
        if (ctx.text) tweets.push(ctx);
      });
      sendResponse(tweets);
      return false;
    }

    sendResponse({ ok: true });
    return false;
  });

  function openTweetGenerator() {
    const existing = document.querySelector('.x-ai-modal-overlay');
    if (existing) existing.remove();
    const modal = createModal('✨ Generate Tweet', `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <input type="text" class="x-ai-input" id="xai-topic" placeholder="Topic or idea..." />
        <div style="display:flex;gap:8px;">
          <button class="x-ai-btn x-ai-btn-outline x-ai-btn-sm" data-tpl="Build in public">Build in public</button>
          <button class="x-ai-btn x-ai-btn-outline x-ai-btn-sm" data-tpl="SaaS">SaaS</button>
          <button class="x-ai-btn x-ai-btn-outline x-ai-btn-sm" data-tpl="AI">AI</button>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button class="x-ai-btn x-ai-btn-outline" id="xai-cancel">Cancel</button>
          <button class="x-ai-btn" id="xai-generate">Generate</button>
        </div>
        <div id="xai-results"></div>
      </div>
    `);
    modal.modal.querySelector('#xai-cancel').addEventListener('click', modal.close);
    modal.modal.querySelectorAll('[data-tpl]').forEach(btn => {
      btn.addEventListener('click', () => { modal.modal.querySelector('#xai-topic').value = btn.dataset.tpl; });
    });
    modal.modal.querySelector('#xai-generate').addEventListener('click', async () => {
      const topic = modal.modal.querySelector('#xai-topic').value.trim();
      if (!topic) return;
      const resultsDiv = modal.modal.querySelector('#xai-results');
      resultsDiv.innerHTML = '<div class="x-ai-spinner"></div>';
      try {
        const result = await send_message({ type: 'GENERATE', action: 'tweet_variations', topic });
        const variations = result.split(/---/).map(v => v.replace(/^\d+[\.\)]\s*/, '').trim()).filter(Boolean);
        resultsDiv.innerHTML = '';
        variations.forEach((text) => {
          const item = document.createElement('div');
          item.className = 'x-ai-result-item';
          item.textContent = text;
          item.addEventListener('click', () => { insertIntoCompose(text); modal.close(); showToast('Inserted!', 'success'); });
          resultsDiv.appendChild(item);
        });
      } catch (err) {
        resultsDiv.innerHTML = '<p style="color:#f4212e;">Error: ' + err.message + '</p>';
      }
    });
    modal.modal.querySelector('#xai-topic').focus();
  }

  function openReplyGenerator(tweet) {
    const existing = document.querySelector('.x-ai-modal-overlay');
    if (existing) existing.remove();
    const ctx = extractTweetContext(tweet);

    const labels = [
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

    let selectedLabel = '';

    const labelsHtml = labels.map(l =>
      `<div class="x-ai-label-badge" data-label="${l.id}">
        <div class="x-ai-label-icon">${l.icon}</div>
        <div class="x-ai-label-text">
          <div class="x-ai-label-name">${l.id}</div>
          <div class="x-ai-label-desc">${l.desc}</div>
        </div>
      </div>`
    ).join('');

    const modal = createModal('✨ AI Reply', `
      <div class="x-ai-post-context">
        <div class="x-ai-post-author">@${escapeHtml(ctx.author)}:</div>
        <div class="x-ai-post-text">"${escapeHtml(ctx.text)}"</div>
      </div>
      <div style="margin-bottom:8px;font-size:13px;color:#71767b;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Select reply type</div>
      <div class="x-ai-label-grid" id="xai-labels">${labelsHtml}</div>
      <button class="x-ai-btn-fetch" id="xai-fetch-reply" disabled>Generate Reply</button>
      <div id="xai-reply-output"></div>
    `);

    const labelBadges = modal.modal.querySelectorAll('.x-ai-label-badge');
    const fetchBtn = modal.modal.querySelector('#xai-fetch-reply');
    const outputDiv = modal.modal.querySelector('#xai-reply-output');

    labelBadges.forEach(badge => {
      badge.addEventListener('click', () => {
        labelBadges.forEach(b => b.classList.remove('selected'));
        badge.classList.add('selected');
        selectedLabel = badge.dataset.label;
        fetchBtn.disabled = false;
      });
    });

    fetchBtn.addEventListener('click', async () => {
      if (!selectedLabel) return;

      fetchBtn.disabled = true;
      fetchBtn.textContent = 'Generating...';
      outputDiv.innerHTML = '<div class="x-ai-spinner"></div>';

      try {
        const result = await send_message({
          type: 'FETCH_AUTO_REPLY',
          tweetText: ctx.text,
          author: ctx.author,
          label: selectedLabel
        });

        outputDiv.innerHTML = '';

        if (result && result.reply) {
          const replyItem = document.createElement('div');
          replyItem.className = 'x-ai-reply-result';
          replyItem.textContent = result.reply;
          outputDiv.appendChild(replyItem);

          const insertBtn = document.createElement('button');
          insertBtn.className = 'x-ai-btn x-ai-btn-secondary';
          insertBtn.style.cssText = 'margin-top:12px;width:100%;';
          insertBtn.textContent = 'Insert Reply';
          insertBtn.addEventListener('click', () => {
            insertIntoCompose(result.reply);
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

  function openThreadGenerator() {
    const existing = document.querySelector('.x-ai-modal-overlay');
    if (existing) existing.remove();
    const modal = createModal('🧵 Thread', `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <textarea class="x-ai-input" id="xai-topic" rows="3" placeholder="Thread topic..."></textarea>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button class="x-ai-btn x-ai-btn-outline" id="xai-cancel">Cancel</button>
          <button class="x-ai-btn" id="xai-gen">Generate</button>
        </div>
        <div id="xai-results"></div>
      </div>
    `);
    modal.modal.querySelector('#xai-cancel').addEventListener('click', modal.close);
    modal.modal.querySelector('#xai-gen').addEventListener('click', async () => {
      const topic = modal.modal.querySelector('#xai-topic').value.trim();
      if (!topic) return;
      const div = modal.modal.querySelector('#xai-results');
      div.innerHTML = '<div class="x-ai-spinner"></div>';
      try {
        const result = await send_message({ type: 'GENERATE', action: 'thread', topic, tweetCount: 10 });
        const tweets = result.split(/---/).map(t => t.trim()).filter(Boolean);
        div.innerHTML = '';
        tweets.forEach((text, i) => {
          const item = document.createElement('div');
          item.className = 'x-ai-result-item';
          item.innerHTML = '<span style="color:#1d9bf0;">' + (i+1) + '/' + tweets.length + '</span> ' + escapeHtml(text);
          item.addEventListener('click', () => { insertIntoCompose(text); showToast('Inserted!', 'success'); });
          div.appendChild(item);
        });
      } catch (err) {
        div.innerHTML = '<p style="color:#f4212e;">Error: ' + err.message + '</p>';
      }
    });
  }

  function openAutoReplyModal(tweetText, author) {
    const existing = document.querySelector('.x-ai-modal-overlay');
    if (existing) existing.remove();

    const labels = [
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

    let selectedLabel = '';

    const labelsHtml = labels.map(l =>
      `<div class="x-ai-label-badge" data-label="${l.id}">
        <div class="x-ai-label-icon">${l.icon}</div>
        <div class="x-ai-label-text">
          <div class="x-ai-label-name">${l.id}</div>
          <div class="x-ai-label-desc">${l.desc}</div>
        </div>
      </div>`
    ).join('');

    const modal = createModal('Auto Reply', `
      <div class="x-ai-post-context">
        <div class="x-ai-post-author">@${escapeHtml(author)}:</div>
        <div class="x-ai-post-text">"${escapeHtml(tweetText)}"</div>
      </div>
      <div style="margin-bottom:8px;font-size:13px;color:#71767b;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Select reply type</div>
      <div class="x-ai-label-grid" id="xai-labels">${labelsHtml}</div>
      <button class="x-ai-btn-fetch" id="xai-fetch-reply" disabled>Fetch Reply</button>
      <div id="xai-reply-output"></div>
    `);

    const labelBadges = modal.modal.querySelectorAll('.x-ai-label-badge');
    const fetchBtn = modal.modal.querySelector('#xai-fetch-reply');
    const outputDiv = modal.modal.querySelector('#xai-reply-output');

    labelBadges.forEach(badge => {
      badge.addEventListener('click', () => {
        labelBadges.forEach(b => b.classList.remove('selected'));
        badge.classList.add('selected');
        selectedLabel = badge.dataset.label;
        fetchBtn.disabled = false;
      });
    });

    fetchBtn.addEventListener('click', async () => {
      if (!selectedLabel) return;

      fetchBtn.disabled = true;
      fetchBtn.textContent = 'Generating...';
      outputDiv.innerHTML = '<div class="x-ai-spinner"></div>';

      try {
        const result = await send_message({
          type: 'FETCH_AUTO_REPLY',
          tweetText,
          author,
          label: selectedLabel
        });

        outputDiv.innerHTML = '';

        if (result && result.reply) {
          const replyItem = document.createElement('div');
          replyItem.className = 'x-ai-reply-result';
          replyItem.textContent = result.reply;
          outputDiv.appendChild(replyItem);

          const insertBtn = document.createElement('button');
          insertBtn.className = 'x-ai-btn x-ai-btn-secondary';
          insertBtn.style.cssText = 'margin-top:12px;width:100%;';
          insertBtn.textContent = 'Insert Reply';
          insertBtn.addEventListener('click', () => {
            insertIntoCompose(result.reply);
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
      fetchBtn.textContent = 'Fetch Reply';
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
