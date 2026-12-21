document.addEventListener('DOMContentLoaded', async () => {
  const elements = {
    status: document.getElementById('status-bar'),
    statusText: document.getElementById('status-text'),
    statusClose: document.getElementById('status-close'),
    btnSettings: document.getElementById('btn-settings'),
    todaySchedule: document.getElementById('today-schedule')
  };

  function showStatus(message, type = 'info') {
    elements.status.classList.remove('hidden', 'error', 'success');
    elements.status.classList.add(type);
    elements.statusText.textContent = message;
  }

  function hideStatus() {
    elements.status.classList.add('hidden');
  }

  async function loadTodaySchedule() {
    try {
      const schedule = await sendMsg({ type: 'GET_POST_SCHEDULE' });
      if (!schedule || !schedule.schedule) {
        elements.todaySchedule.innerHTML = '<p class="empty-state">No schedule loaded</p>';
        return;
      }

      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const dayEntry = schedule.schedule.find(d => d.date === todayStr) || schedule.schedule.find(d => !d.date && d.day === today.getDate());

      if (!dayEntry) {
        elements.todaySchedule.innerHTML = '<p class="empty-state">No posts for today</p>';
        return;
      }

      const sentPosts = await sendMsg({ type: 'GET_SENT_POSTS' }) || [];

      elements.todaySchedule.innerHTML = '';
      const schedulePosts = dayEntry.posts || (dayEntry.text ? [{ id: `p-${dayEntry.date || dayEntry.day}`, date: dayEntry.date || todayStr, text: dayEntry.text, enabled: true }] : []);
      schedulePosts.forEach((post, postIndex) => {
        const isSent = !!sentPosts.find(s => s.postId === post.id);
        const status = post.enabled === false ? 'Disabled' : isSent ? 'Sent' : 'Pending';
        const item = document.createElement('div');
        item.className = 'schedule-item';
        item.innerHTML = `
          <div class="schedule-time">${post.date || dayEntry.date || todayStr}</div>
          <div class="schedule-content">
            <div class="schedule-text">${escapeHtml(post.text.substring(0, 80))}...</div>
            <div class="schedule-meta">
              <span class="schedule-category">Post #${postIndex + 1}</span>
              <span class="schedule-status ${isSent ? 'sent' : ''}">${status}</span>
            </div>
          </div>
        `;
        if (!isSent && post.enabled !== false) {
          const postBtn = document.createElement('button');
          postBtn.className = 'post-now-btn';
          postBtn.textContent = '📤 Post Now';
          postBtn.addEventListener('click', () => executeAutoPost(post, postBtn));
          item.querySelector('.schedule-content').appendChild(postBtn);
        }
        elements.todaySchedule.appendChild(item);
      });
    } catch {
      elements.todaySchedule.innerHTML = '<p class="empty-state">Error loading schedule</p>';
    }
  }

  async function executeAutoPost(post, btn) {
    if (btn) {
      btn.disabled = true;
      btn.textContent = '📤 Posting...';
    }

    try {
      const tab = await getActiveTab();
      if (!tab) throw new Error('No active tab');

      await chrome.tabs.update(tab.id, { url: 'https://x.com/compose/post' });
      await new Promise(r => setTimeout(r, 4000));

      await ensureContentScript(tab.id);
      await new Promise(r => setTimeout(r, 500));

      const fillResult = await sendToContentScript(tab.id, { type: 'FILL_TEXTAREA', text: post.text });
      if (!fillResult || !fillResult.found) throw new Error('Textarea not found');

      await new Promise(r => setTimeout(r, 1000));

      const clickResult = await sendToContentScript(tab.id, { type: 'CLICK_POST' });
      if (!clickResult || !clickResult.clicked) throw new Error('Post button not found');

      await new Promise(r => setTimeout(r, 2000));

      await sendMsg({ type: 'MARK_POST_SENT', postId: post.id, sentAt: Date.now() });
      showStatus('Post published!', 'success');
      loadTodaySchedule();
    } catch (err) {
      showStatus('Error: ' + err.message, 'error');
      if (btn) {
        btn.disabled = false;
        btn.textContent = '📤 Post Now';
      }
    }
  }

  document.querySelectorAll('.action-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const action = btn.dataset.action;
      const tab = await getActiveTab();

      if (action === 'generate' || action === 'reply') {
        if (tab) {
          await ensureContentScript(tab.id);

          const actionMap = {
            generate: 'OPEN_GENERATE',
            reply: 'OPEN_REPLY'
          };
          sendToContentScript(tab.id, { type: actionMap[action] });
          window.close();
        }
      }
    });
  });

  elements.btnSettings.addEventListener('click', async () => {
    try {
      await chrome.runtime.openOptionsPage();
    } catch {
      chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html') });
    }
  });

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
      await sendToContentScript(tabId, { type: 'PING' });
      return true;
    } catch {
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
});
