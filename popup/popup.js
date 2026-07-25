document.addEventListener('DOMContentLoaded', async () => {
  const elements = {
    status: document.getElementById('status-bar'),
    statusText: document.getElementById('status-text'),
    statusClose: document.getElementById('status-close'),
    viewMain: document.getElementById('view-main'),
    btnSettings: document.getElementById('btn-settings'),
    btnAutoPost: document.getElementById('btn-auto-post'),
    btnAutoReply: document.getElementById('btn-auto-reply'),
    automationStatus: document.getElementById('automation-status'),
    todaySchedule: document.getElementById('today-schedule'),
    statPending: document.getElementById('stat-pending'),
    statSent: document.getElementById('stat-sent'),
    statReplies: document.getElementById('stat-replies')
  };

  let currentStatus = { step: 'idle', detail: 'Ready', status: 'idle' };

  function showStatus(message, type = 'info') {
    elements.status.classList.remove('hidden', 'error', 'success');
    elements.status.classList.add(type);
    elements.statusText.textContent = message;
  }

  function hideStatus() {
    elements.status.classList.add('hidden');
  }

  function updateAutomationStatus(step, detail, status) {
    currentStatus = { step, detail, status, timestamp: Date.now() };

    const steps = [
      { id: 'fetching', label: 'Fetching Data', icon: '📥' },
      { id: 'navigate', label: 'Navigating', icon: '🌐' },
      { id: 'compose', label: 'Compose Box', icon: '📝' },
      { id: 'typing', label: 'Adding Text', icon: '⌨️' },
      { id: 'submit', label: 'Submitting', icon: '📤' },
      { id: 'waiting', label: 'Waiting', icon: '⏳' },
      { id: 'done', label: 'Complete', icon: '✅' },
      { id: 'error', label: 'Error', icon: '❌' }
    ];

    let html = '';
    steps.forEach((s) => {
      let stateClass = '';
      let icon = s.icon;

      if (s.id === step) {
        stateClass = status === 'active' ? 'active' : status === 'error' ? 'error' : 'done';
      } else if (steps.findIndex(x => x.id === s.id) < steps.findIndex(x => x.id === step)) {
        stateClass = 'done';
      }

      if (stateClass === 'active') {
        icon = '🔄';
      } else if (stateClass === 'error') {
        icon = '❌';
      } else if (stateClass === 'done') {
        icon = '✅';
      }

      html += `
        <div class="status-step ${stateClass}">
          <span class="status-icon">${icon}</span>
          <span class="status-text">${s.label}</span>
        </div>
      `;
    });

    elements.automationStatus.innerHTML = html;

    if (step === 'done') {
      showStatus('Action completed successfully!', 'success');
    } else if (step === 'error') {
      showStatus(`Error: ${detail}`, 'error');
    }
  }

  async function loadTodaySchedule() {
    try {
      const schedule = await sendMsg({ type: 'GET_POST_SCHEDULE' });
      if (!schedule || !schedule.schedule) {
        elements.todaySchedule.innerHTML = '<p class="empty-state">No schedule loaded</p>';
        return;
      }

      const today = new Date();
      const dayOfMonth = today.getDate();
      const dayEntry = schedule.schedule.find(d => d.day === dayOfMonth);

      if (!dayEntry) {
        elements.todaySchedule.innerHTML = '<p class="empty-state">No posts for today</p>';
        return;
      }

      elements.todaySchedule.innerHTML = '';
      dayEntry.posts.forEach((post) => {
        const item = document.createElement('div');
        item.className = 'schedule-item';
        item.innerHTML = `
          <div class="schedule-time">${post.time}</div>
          <div class="schedule-content">
            <div class="schedule-text">${escapeHtml(post.text.substring(0, 80))}...</div>
            <div class="schedule-meta">
              <span class="schedule-category">${post.category}</span>
              <span class="schedule-status" id="status-${post.id}">Pending</span>
            </div>
          </div>
        `;
        elements.todaySchedule.appendChild(item);
      });

      const sentPosts = await sendMsg({ type: 'GET_SENT_POSTS' });
      if (sentPosts) {
        sentPosts.forEach((sent) => {
          const statusEl = document.getElementById(`status-${sent.postId}`);
          if (statusEl) {
            statusEl.textContent = 'Sent';
            statusEl.classList.add('sent');
          }
        });
      }
    } catch {
      elements.todaySchedule.innerHTML = '<p class="empty-state">Error loading schedule</p>';
    }
  }

  async function loadQueueStats() {
    try {
      const stats = await sendMsg({ type: 'GET_QUEUE_STATS' });
      elements.statPending.textContent = stats?.pending || 0;
      elements.statSent.textContent = stats?.approved || 0;
      elements.statReplies.textContent = stats?.total || 0;
    } catch {
      elements.statPending.textContent = '0';
      elements.statSent.textContent = '0';
      elements.statReplies.textContent = '0';
    }
  }

  async function executeAutoPost() {
    elements.btnAutoPost.disabled = true;
    elements.btnAutoPost.textContent = '📤 Posting...';

    updateAutomationStatus('fetching', 'Fetching today\'s post...', 'active');

    try {
      const tab = await getActiveTab();
      if (!tab) {
        updateAutomationStatus('error', 'No active tab', 'error');
        elements.btnAutoPost.disabled = false;
        elements.btnAutoPost.textContent = '📤 Auto Post';
        return;
      }

      const schedule = await sendMsg({ type: 'GET_POST_SCHEDULE' });
      if (!schedule || !schedule.schedule) {
        updateAutomationStatus('error', 'No schedule found', 'error');
        elements.btnAutoPost.disabled = false;
        elements.btnAutoPost.textContent = '📤 Auto Post';
        return;
      }

      const today = new Date();
      const dayEntry = schedule.schedule.find(d => d.day === today.getDate());
      if (!dayEntry) {
        updateAutomationStatus('error', 'No post for day ' + today.getDate(), 'error');
        elements.btnAutoPost.disabled = false;
        elements.btnAutoPost.textContent = '📤 Auto Post';
        return;
      }

      const sentPosts = await sendMsg({ type: 'GET_SENT_POSTS' }) || [];
      const unsent = dayEntry.posts ? dayEntry.posts.find(p => !sentPosts.find(s => s.postId === p.id)) : null;
      const postText = unsent ? unsent.text : dayEntry.text;

      if (!postText) {
        updateAutomationStatus('done', 'All posts sent today', 'done');
        elements.btnAutoPost.disabled = false;
        elements.btnAutoPost.textContent = '📤 Auto Post';
        return;
      }

      updateAutomationStatus('navigate', 'Opening x.com/compose/post...', 'active');
      await chrome.tabs.update(tab.id, { url: 'https://x.com/compose/post' });
      await new Promise(r => setTimeout(r, 4000));

      updateAutomationStatus('compose', 'Injecting content script...', 'active');
      await ensureContentScript(tab.id);
      await new Promise(r => setTimeout(r, 500));

      updateAutomationStatus('typing', 'Filling textarea...', 'active');
      const fillResult = await sendToContentScript(tab.id, { type: 'FILL_TEXTAREA', text: postText });

      if (!fillResult || !fillResult.found) {
        updateAutomationStatus('error', 'Textarea not found', 'error');
        elements.btnAutoPost.disabled = false;
        elements.btnAutoPost.textContent = '📤 Auto Post';
        return;
      }

      updateAutomationStatus('typing', 'Text added', 'done');
      await new Promise(r => setTimeout(r, 1000));

      updateAutomationStatus('submit', 'Clicking Post...', 'active');
      const clickResult = await sendToContentScript(tab.id, { type: 'CLICK_POST' });

      if (!clickResult || !clickResult.clicked) {
        updateAutomationStatus('error', 'Post button not found', 'error');
        elements.btnAutoPost.disabled = false;
        elements.btnAutoPost.textContent = '📤 Auto Post';
        return;
      }

      await new Promise(r => setTimeout(r, 2000));

      if (unsent) {
        await sendMsg({ type: 'MARK_POST_SENT', postId: unsent.id, sentAt: Date.now() });
      }

      updateAutomationStatus('done', 'Post published!', 'done');
      loadTodaySchedule();

    } catch (err) {
      updateAutomationStatus('error', err.message, 'error');
    }

    elements.btnAutoPost.disabled = false;
    elements.btnAutoPost.textContent = '📤 Auto Post';
  }

  async function executeAutoReply() {
    elements.btnAutoReply.disabled = true;
    elements.btnAutoReply.textContent = '📨 Opening...';

    try {
      const tab = await getActiveTab();
      if (!tab) {
        elements.btnAutoReply.disabled = false;
        elements.btnAutoReply.textContent = '📨 Auto Reply';
        return;
      }

      await ensureContentScript(tab.id);

      await sendToContentScript(tab.id, { type: 'OPEN_AUTO_REPLY' });
      window.close();
    } catch (err) {
      updateAutomationStatus('error', err.message, 'error');
    }

    elements.btnAutoReply.disabled = false;
    elements.btnAutoReply.textContent = '📨 Auto Reply';
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'AUTOMATION_STATUS') {
      updateAutomationStatus(message.step, message.detail, message.status);
    }
  });

  document.querySelectorAll('.action-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const action = btn.dataset.action;
      const tab = await getActiveTab();

      if (action === 'generate' || action === 'thread' || action === 'reply' || action === 'timeline') {
        if (tab) {
          await ensureContentScript(tab.id);

          const actionMap = {
            generate: 'OPEN_GENERATE',
            thread: 'OPEN_THREAD',
            reply: 'OPEN_REPLY'
          };
          if (action === 'timeline') {
            sendToContentScript(tab.id, { type: 'ANALYZE_TIMELINE' });
          } else {
            sendToContentScript(tab.id, { type: actionMap[action] });
          }
          window.close();
        }
      }

      if (action === 'post-now') {
        executeAutoPost();
      }

      if (action === 'reply-queue') {
        executeAutoReply();
      }
    });
  });

  elements.btnSettings.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  elements.btnAutoPost.addEventListener('click', executeAutoPost);
  elements.btnAutoReply.addEventListener('click', executeAutoReply);
  elements.statusClose.addEventListener('click', hideStatus);

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function sendMsg(msg) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(msg, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  async function ensureContentScript(tabId) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content.js']
      });
      await new Promise(r => setTimeout(r, 500));
      return true;
    } catch {
      return false;
    }
  }

  async function sendToContentScript(tabId, message) {
    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, message, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  async function getActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  loadTodaySchedule();
  loadQueueStats();
});
