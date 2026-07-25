const DOM = {
  SELECTORS: {
    composeBox: '[data-testid="tweetTextarea_0"]',
    composeButton: '[data-testid="tweetButtonInline"]',
    tweetArticle: 'article[data-testid="tweet"]',
    tweetText: '[data-testid="tweetText"]',
    replyButton: '[data-testid="reply"]',
    replyBox: '[data-testid="tweetTextarea_0"]',
    timeline: '[data-testid="primaryColumn"]',
    profileTweets: '[data-testid="tweet"]',
    userName: '[data-testid="User-Name"]',
    followButton: '[data-testid$="-follow"]',
    likeButton: '[data-testid="like"]',
    retweetButton: '[data-testid="retweet"]',
    navHome: '[data-testid="AppTabBar_Home_Link"]',
    navExplore: '[data-testid="AppTabBar_Explore_Link"]',
    composerModal: '[data-testid="toolBar"]',
    dialog: '[role="dialog"]',
    modal: '[aria-labelledby][role="dialog"]'
  },

  observe(callback, options = {}) {
    const target = options.target || document.body;
    const config = {
      childList: true,
      subtree: options.subtree !== false,
      attributes: options.attributes || false,
      characterData: options.characterData || false
    };

    const observer = new MutationObserver((mutations) => {
      callback(mutations, observer);
    });

    observer.observe(target, config);
    return observer;
  },

  waitForElement(selector, timeout = 5000) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(selector);
      if (existing) return resolve(existing);

      const timer = setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Timeout waiting for ${selector}`));
      }, timeout);

      const observer = new MutationObserver(() => {
        const el = document.querySelector(selector);
        if (el) {
          clearTimeout(timer);
          observer.disconnect();
          resolve(el);
        }
      });

      observer.observe(document.body, { childList: true, subtree: true });
    });
  },

  async waitForComposeBox() {
    return this.waitForElement(this.SELECTORS.composeBox, 10000);
  },

  getComposeBox() {
    return document.querySelector(this.SELECTORS.composeBox);
  },

  setComposeText(text) {
    const box = this.getComposeBox();
    if (!box) return false;

    box.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(box);
    selection.removeAllRanges();
    selection.addRange(range);
    document.execCommand('insertText', false, text);

    box.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  },

  insertTextAtCursor(text) {
    const box = this.getComposeBox();
    if (!box) return false;

    box.focus();
    document.execCommand('insertText', false, text);
    box.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  },

  getTweetText(tweetElement) {
    const textEl = tweetElement?.querySelector(this.SELECTORS.tweetText);
    return textEl?.textContent?.trim() || '';
  },

  getTweetAuthor(tweetElement) {
    const nameEl = tweetElement?.querySelector(this.SELECTORS.userName);
    const links = nameEl?.querySelectorAll('a');
    if (links) {
      for (const link of links) {
        const href = link.getAttribute('href');
        if (href && href.startsWith('/') && !href.includes('/status/')) {
          return href.slice(1);
        }
      }
    }
    return null;
  },

  getTweetEngagement(tweetElement) {
    const text = tweetElement?.textContent || '';
    const likeMatch = text.match(/(\d+[\d,.]*[KkMm]?)\s*Like/i);
    const rtMatch = text.match(/(\d+[\d,.]*[KkMm]?)\s*Repost/i);
    return {
      likes: likeMatch ? likeMatch[1] : '0',
      retweets: rtMatch ? rtMatch[1] : '0'
    };
  },

  getAllTweets() {
    return Array.from(document.querySelectorAll(this.SELECTORS.tweetArticle));
  },

  addReplyButtons(tweetElement) {
    if (tweetElement.querySelector('.x-ai-reply-btn')) return;

    const actionBar = tweetElement.querySelector('[role="group"]');
    if (!actionBar) return;

    const btn = document.createElement('button');
    btn.className = 'x-ai-reply-btn';
    btn.innerHTML = '✨ Reply';
    btn.setAttribute('aria-label', 'Generate AI Reply');
    btn.style.cssText = `
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 20px;
      padding: 4px 12px;
      font-size: 13px;
      cursor: pointer;
      margin-left: 8px;
      font-weight: 500;
      transition: opacity 0.2s, transform 0.1s;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    `;

    btn.addEventListener('mouseenter', () => { btn.style.opacity = '0.9'; btn.style.transform = 'scale(1.05)'; });
    btn.addEventListener('mouseleave', () => { btn.style.opacity = '1'; btn.style.transform = 'scale(1)'; });

    const lastBtn = actionBar.querySelector('[role="group"] > *:last-child') || actionBar.lastElementChild;
    if (lastBtn) {
      lastBtn.parentNode.insertBefore(btn, lastBtn.nextSibling);
    }

    return btn;
  },

  addRewriteButtons(composeArea) {
    if (document.querySelector('.x-ai-rewrite-bar')) return;

    const bar = document.createElement('div');
    bar.className = 'x-ai-rewrite-bar';
    bar.style.cssText = `
      display: flex;
      gap: 6px;
      padding: 8px 0;
      flex-wrap: wrap;
    `;

    const buttons = [
      { label: 'Shorter', instruction: 'Make shorter while keeping the impact' },
      { label: 'Viral', instruction: 'Make more viral and shareable' },
      { label: 'Technical', instruction: 'Make more technical and detailed' },
      { label: 'Professional', instruction: 'Make more professional in tone' },
      { label: 'Funny', instruction: 'Make funnier and more witty' },
      { label: 'Persuasive', instruction: 'Make more persuasive and compelling' },
      { label: 'Fix Grammar', instruction: 'Fix grammar and typos only' },
      { label: 'Better Hook', instruction: 'Improve the opening hook' }
    ];

    buttons.forEach(({ label, instruction }) => {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.dataset.instruction = instruction;
      btn.style.cssText = `
        background: #1d9bf0;
        color: white;
        border: none;
        border-radius: 16px;
        padding: 4px 12px;
        font-size: 12px;
        cursor: pointer;
        transition: background 0.2s;
      `;
      btn.addEventListener('mouseenter', () => { btn.style.background = '#1a8cd8'; });
      btn.addEventListener('mouseleave', () => { btn.style.background = '#1d9bf0'; });
      bar.appendChild(btn);
    });

    const toolbar = composeArea?.querySelector('[role="group"]') || composeArea;
    toolbar.parentNode.insertBefore(bar, toolbar.nextSibling);

    return bar;
  },

  showToast(message, type = 'info') {
    const existing = document.querySelector('.x-ai-toast');
    if (existing) existing.remove();

    const colors = {
      info: '#1d9bf0',
      success: '#00ba7c',
      error: '#f4212e',
      warning: '#ffd400'
    };

    const toast = document.createElement('div');
    toast.className = 'x-ai-toast';
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 80px;
      left: 50%;
      transform: translateX(-50%);
      background: ${colors[type] || colors.info};
      color: white;
      padding: 12px 24px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 500;
      z-index: 99999;
      animation: x-ai-toast-in 0.3s ease;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;

    const style = document.createElement('style');
    style.textContent = `
      @keyframes x-ai-toast-in {
        from { opacity: 0; transform: translateX(-50%) translateY(20px); }
        to { opacity: 1; transform: translateX(-50%) translateY(0); }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  },

  createModal(title, content) {
    const overlay = document.createElement('div');
    overlay.className = 'x-ai-modal-overlay';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.5);
      z-index: 99998;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: x-ai-fade-in 0.2s ease;
    `;

    const modal = document.createElement('div');
    modal.className = 'x-ai-modal';
    modal.style.cssText = `
      background: #15202b;
      border-radius: 16px;
      padding: 24px;
      max-width: 600px;
      width: 90%;
      max-height: 80vh;
      overflow-y: auto;
      color: #e7e9ea;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
      animation: x-ai-scale-in 0.2s ease;
    `;

    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h3 style="margin:0;font-size:18px;font-weight:700;">${title}</h3>
        <button class="x-ai-modal-close" style="background:none;border:none;color:#71767b;font-size:24px;cursor:pointer;padding:4px 8px;">✕</button>
      </div>
      <div class="x-ai-modal-content">${content}</div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const closeModal = () => overlay.remove();
    overlay.querySelector('.x-ai-modal-close').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    const style = document.createElement('style');
    style.textContent = `
      @keyframes x-ai-fade-in { from { opacity: 0; } to { opacity: 1; } }
      @keyframes x-ai-scale-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
    `;
    document.head.appendChild(style);

    return { overlay, modal, close: closeModal };
  },

  createSpinner() {
    return `<div style="display:flex;justify-content:center;padding:24px;">
      <div style="width:32px;height:32px;border:3px solid #38444d;border-top-color:#1d9bf0;border-radius:50%;animation:x-ai-spin 0.8s linear infinite;"></div>
    </div>
    <style>@keyframes x-ai-spin { to { transform: rotate(360deg); } }</style>`;
  }
};

if (typeof module !== 'undefined') module.exports = DOM;
