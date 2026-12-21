document.addEventListener('DOMContentLoaded', async () => {
  const els = {
    provider: document.getElementById('provider'),
    apiKey: document.getElementById('apiKey'),
    toggleKey: document.getElementById('toggle-key'),
    model: document.getElementById('model'),
    modelHint: document.getElementById('model-hint'),
    baseUrlField: document.getElementById('base-url-field'),
    baseUrl: document.getElementById('baseUrl'),
    ollamaUrlField: document.getElementById('ollama-url-field'),
    ollamaUrl: document.getElementById('ollamaUrl'),
    temperature: document.getElementById('temperature'),
    tempValue: document.getElementById('temp-value'),
    maxTokens: document.getElementById('maxTokens'),
    systemPrompt: document.getElementById('systemPrompt'),
    btnSave: document.getElementById('btn-save'),
    btnTest: document.getElementById('btn-test'),
    btnExport: document.getElementById('btn-export'),
    btnImport: document.getElementById('btn-import'),
    importFile: document.getElementById('import-file'),
    btnClearData: document.getElementById('btn-clear-data'),
    toast: document.getElementById('toast'),
    topicsList: document.getElementById('topics-list'),
    postsList: document.getElementById('posts-list'),
    repliesList: document.getElementById('replies-list')
  };

  const defaultModels = {
    openai: 'gpt-4o-mini',
    'openai-compatible': 'gpt-4o-mini',
    claude: 'claude-3-5-haiku-20241022',
    gemini: 'gemini-2.0-flash',
    openrouter: 'openai/gpt-4o-mini',
    ollama: 'llama3.2'
  };

  const DEFAULT_TOPICS = [
    { id: 'everyday-life', name: 'Everyday Life', prompt: 'A small everyday moment or observation from daily life', enabled: true },
    { id: 'motivation', name: 'Motivation', prompt: 'An encouraging thought about consistency and small progress', enabled: true },
    { id: 'personal-story', name: 'Personal Story', prompt: 'A short personal story or lesson learned', enabled: true },
    { id: 'audience-question', name: 'Question to Audience', prompt: 'An interesting question that invites people to share their opinions', enabled: true },
    { id: 'useful-tip', name: 'Useful Tip', prompt: 'A practical tip that helps people in daily life', enabled: true }
  ];

  const DEFAULT_REPLY_TYPES = [
    { id: 'ask-question', name: 'Ask Question', icon: '❓', desc: 'Curious follow-up', guide: 'Ask a curious, thoughtful follow-up question that shows genuine interest.', enabled: true },
    { id: 'give-suggestion', name: 'Give Suggestion', icon: '💡', desc: 'Helpful tip or idea', guide: 'Offer a helpful tip, idea, or suggestion related to the tweet.', enabled: true },
    { id: 'agree-support', name: 'Agree & Support', icon: '🤝', desc: 'Show agreement', guide: 'Show genuine agreement and add your own value or perspective.', enabled: true },
    { id: 'add-insight', name: 'Add Insight', icon: '🧠', desc: 'Share knowledge', guide: 'Share relevant knowledge or insight that deepen the conversation.', enabled: true },
    { id: 'humorous', name: 'Humorous', icon: '😄', desc: 'Witty & fun', guide: 'Be witty, fun, and humorous while staying relevant.', enabled: true },
    { id: 'professional', name: 'Professional', icon: '💼', desc: 'Expert tone', guide: 'Sound expert, knowledgeable, and professional.', enabled: true },
    { id: 'share-experience', name: 'Share Experience', icon: '📖', desc: 'Personal story', guide: 'Share a related personal story or experience.', enabled: true },
    { id: 'counter-point', name: 'Counter Point', icon: '⚖️', desc: 'Respectful debate', guide: 'Offer a respectful counter-argument or different perspective.', enabled: true },
    { id: 'thank-appreciate', name: 'Thank & Appreciate', icon: '🙏', desc: 'Show gratitude', guide: 'Show genuine gratitude or appreciation.', enabled: true },
    { id: 'custom', name: 'Custom', icon: '✍️', desc: 'Free-form reply', guide: 'Write a natural, engaging reply in your own style.', enabled: true }
  ];

  let topics = [];
  let replyTypes = [];
  let posts = [];

  function showToast(message, type = 'info') {
    els.toast.className = `toast ${type}`;
    els.toast.textContent = message;
    setTimeout(() => { els.toast.className = 'toast hidden'; }, 3000);
  }

  function genId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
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

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`section-${btn.dataset.section}`)?.classList.add('active');
    });
  });

  async function loadSettings() {
    const settings = await sendMsg({ type: 'GET_SETTINGS' });
    if (!settings) return;

    els.provider.value = settings.provider || 'openai';
    els.apiKey.value = settings.apiKey || '';
    els.model.value = settings.model || '';
    els.baseUrl.value = settings.baseUrl || '';
    els.ollamaUrl.value = settings.ollamaUrl || '';
    els.temperature.value = settings.temperature ?? 0.7;
    els.tempValue.textContent = settings.temperature ?? 0.7;
    els.maxTokens.value = settings.maxTokens ?? 500;
    els.systemPrompt.value = settings.systemPrompt || '';

    topics = Array.isArray(settings.topics) ? settings.topics : DEFAULT_TOPICS.map(t => ({ ...t }));
    replyTypes = Array.isArray(settings.replyTypes) ? settings.replyTypes : DEFAULT_REPLY_TYPES.map(r => ({ ...r }));

    updateModelHint();
    updateOllamaField();
    renderTopics();
    renderReplyTypes();
  }

  function todayDateString() {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${mm}-${dd}`;
  }

  function legacyDate(day) {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(Math.min(31, Math.max(1, parseInt(day) || 1))).padStart(2, '0');
    return `${now.getFullYear()}-${mm}-${dd}`;
  }

  function normalizePosts(scheduleData) {
    if (!scheduleData?.schedule) return [];
    const flat = [];
    scheduleData.schedule.forEach((entry) => {
      const date = entry.date || (entry.day ? legacyDate(entry.day) : todayDateString());
      if (Array.isArray(entry.posts) && entry.posts.length) {
        entry.posts.forEach((p, i) => {
          flat.push({ id: p.id || `p-${date}-${i}`, date: p.date || date, text: p.text || '', enabled: p.enabled !== false });
        });
      } else if (entry.text) {
        flat.push({ id: `p-${date}`, date, text: entry.text, enabled: true });
      }
    });
    return flat.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }

  function buildSchedule(flatPosts) {
    const byDate = {};
    flatPosts.forEach((p) => {
      const date = /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : (p.day ? legacyDate(p.day) : todayDateString());
      (byDate[date] = byDate[date] || []).push({
        id: p.id || genId(),
        date,
        text: p.text || '',
        enabled: p.enabled !== false
      });
    });
    const schedule = Object.keys(byDate).sort().map((date) => {
      const datePosts = byDate[date];
      const first = datePosts.find(p => p.enabled) || datePosts[0];
      return { date, day: Number(date.slice(8, 10)), posts: datePosts, text: first.text };
    });
    return { schedule };
  }

  async function loadPosts() {
    try {
      const scheduleData = await sendMsg({ type: 'GET_POST_SCHEDULE' });
      posts = normalizePosts(scheduleData);
    } catch {
      posts = [];
    }
    renderPosts();
  }

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function makeDeleteBtn(onDelete) {
    const btn = makeEl('button', 'btn btn-danger btn-sm', 'Delete');
    btn.type = 'button';
    btn.addEventListener('click', onDelete);
    return btn;
  }

  function renderTopics() {
    els.topicsList.innerHTML = '';
    topics.forEach((topic) => {
      const row = makeEl('div', 'manager-row');
      row.dataset.id = topic.id;

      const enabled = document.createElement('input');
      enabled.type = 'checkbox';
      enabled.className = 'row-enabled';
      enabled.checked = topic.enabled !== false;
      enabled.title = 'Enabled';

      const name = document.createElement('input');
      name.type = 'text';
      name.className = 'row-name';
      name.placeholder = 'Topic name';
      name.value = topic.name || '';

      const prompt = document.createElement('input');
      prompt.type = 'text';
      prompt.className = 'row-prompt';
      prompt.placeholder = 'Topic text inserted when clicked';
      prompt.value = topic.prompt || '';

      row.append(enabled, name, prompt, makeDeleteBtn(() => {
        row.remove();
        persistTopics(true);
      }));
      els.topicsList.appendChild(row);
    });
    if (!topics.length) els.topicsList.appendChild(makeEl('p', 'hint', 'No topics yet. Add one below.'));
  }

  function collectTopics() {
    return [...els.topicsList.querySelectorAll('.manager-row')].map((row) => ({
      id: row.dataset.id || genId(),
      name: row.querySelector('.row-name').value.trim(),
      prompt: row.querySelector('.row-prompt').value.trim(),
      enabled: row.querySelector('.row-enabled').checked
    })).filter(t => t.name || t.prompt);
  }

  async function persistTopics(announce = false) {
    topics = collectTopics();
    await sendMsg({ type: 'SAVE_SETTINGS', settings: { topics } });
    if (announce) showToast('Topics saved (this browser only)', 'success');
  }

  function renderReplyTypes() {
    els.repliesList.innerHTML = '';
    replyTypes.forEach((rt) => {
      const row = makeEl('div', 'manager-row reply-row');
      row.dataset.id = rt.id;

      const enabled = document.createElement('input');
      enabled.type = 'checkbox';
      enabled.className = 'row-enabled';
      enabled.checked = rt.enabled !== false;
      enabled.title = 'Enabled';

      const icon = document.createElement('input');
      icon.type = 'text';
      icon.className = 'row-icon';
      icon.placeholder = '💬';
      icon.value = rt.icon || '';

      const name = document.createElement('input');
      name.type = 'text';
      name.className = 'row-name';
      name.placeholder = 'Reply type name';
      name.value = rt.name || '';

      const desc = document.createElement('input');
      desc.type = 'text';
      desc.className = 'row-desc';
      desc.placeholder = 'Short description';
      desc.value = rt.desc || '';

      const guide = document.createElement('input');
      guide.type = 'text';
      guide.className = 'row-guide';
      guide.placeholder = 'Style guide sent to the AI for this reply type';
      guide.value = rt.guide || '';

      row.append(enabled, icon, name, desc, makeDeleteBtn(() => {
        row.remove();
        persistReplyTypes(true);
      }), guide);
      els.repliesList.appendChild(row);
    });
    if (!replyTypes.length) els.repliesList.appendChild(makeEl('p', 'hint', 'No reply types yet. Add one below.'));
  }

  function collectReplyTypes() {
    return [...els.repliesList.querySelectorAll('.manager-row')].map((row) => ({
      id: row.dataset.id || genId(),
      name: row.querySelector('.row-name').value.trim(),
      icon: row.querySelector('.row-icon').value.trim(),
      desc: row.querySelector('.row-desc').value.trim(),
      guide: row.querySelector('.row-guide').value.trim(),
      enabled: row.querySelector('.row-enabled').checked
    })).filter(r => r.name);
  }

  async function persistReplyTypes(announce = false) {
    replyTypes = collectReplyTypes();
    await sendMsg({ type: 'SAVE_SETTINGS', settings: { replyTypes } });
    if (announce) showToast('Reply types saved (this browser only)', 'success');
  }

  function renderPosts() {
    els.postsList.innerHTML = '';
    const sorted = [...posts].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    sorted.forEach((post, index) => {
      const row = makeEl('div', 'manager-row post-row');
      row.dataset.id = post.id;

      const enabled = document.createElement('input');
      enabled.type = 'checkbox';
      enabled.className = 'row-enabled';
      enabled.checked = post.enabled !== false;
      enabled.title = 'Enabled';

      const number = makeEl('span', 'row-number', `#${index + 1}`);
      number.title = 'Post number';

      const date = document.createElement('input');
      date.type = 'date';
      date.className = 'row-date';
      date.value = post.date || todayDateString();

      const text = document.createElement('textarea');
      text.className = 'row-text';
      text.rows = 3;
      text.placeholder = 'Post text';
      text.value = post.text || '';

      row.append(enabled, number, date, makeDeleteBtn(() => {
        row.remove();
        persistPosts(true);
        renderPosts();
      }), text);
      els.postsList.appendChild(row);
    });
    if (!posts.length) els.postsList.appendChild(makeEl('p', 'hint', 'No scheduled posts yet. Add one below.'));
  }

  function collectPosts() {
    return [...els.postsList.querySelectorAll('.manager-row')].map((row) => ({
      id: row.dataset.id || genId(),
      date: row.querySelector('.row-date').value || todayDateString(),
      text: row.querySelector('.row-text').value.trim(),
      enabled: row.querySelector('.row-enabled').checked
    })).filter(p => p.text);
  }

  async function persistPosts(announce = false) {
    posts = collectPosts();
    await sendMsg({ type: 'SAVE_SETTINGS', settings: { postSchedule: buildSchedule(posts) } });
    if (announce) showToast('Posts saved (this browser only)', 'success');
  }

  [['topicsList', persistTopics], ['repliesList', persistReplyTypes]].forEach(([key, persist]) => {
    els[key].addEventListener('change', () => persist(false));
  });

  els.postsList.addEventListener('change', async () => {
    await persistPosts(false);
    renderPosts();
  });

  document.getElementById('btn-add-topic').addEventListener('click', async () => {
    topics = collectTopics();
    topics.push({ id: genId(), name: '', prompt: '', enabled: true });
    renderTopics();
    await persistTopics(false);
    els.topicsList.lastElementChild?.querySelector('.row-name')?.focus();
  });

  document.getElementById('btn-reset-topics').addEventListener('click', async () => {
    topics = DEFAULT_TOPICS.map(t => ({ ...t }));
    renderTopics();
    await persistTopics(true);
  });

  document.getElementById('btn-add-reply').addEventListener('click', async () => {
    replyTypes = collectReplyTypes();
    replyTypes.push({ id: genId(), name: '', icon: '💬', desc: '', guide: '', enabled: true });
    renderReplyTypes();
    await persistReplyTypes(false);
    els.repliesList.lastElementChild?.querySelector('.row-name')?.focus();
  });

  document.getElementById('btn-reset-replies').addEventListener('click', async () => {
    replyTypes = DEFAULT_REPLY_TYPES.map(r => ({ ...r }));
    renderReplyTypes();
    await persistReplyTypes(true);
  });

  document.getElementById('btn-add-post').addEventListener('click', async () => {
    posts = collectPosts();
    posts.push({ id: genId(), date: todayDateString(), text: '', enabled: true });
    renderPosts();
    await persistPosts(false);
    els.postsList.lastElementChild?.querySelector('.row-text')?.focus();
  });

  document.getElementById('btn-reset-posts').addEventListener('click', async () => {
    posts = [];
    renderPosts();
    await sendMsg({ type: 'SAVE_SETTINGS', settings: { postSchedule: { schedule: [] } } });
    showToast('All scheduled posts cleared', 'success');
  });

  function updateModelHint() {
    const provider = els.provider.value;
    const defaultModel = defaultModels[provider] || 'gpt-4o-mini';
    els.model.placeholder = defaultModel;
    els.modelHint.textContent = `Default: ${defaultModel}`;
  }

  function updateOllamaField() {
    els.ollamaUrlField.style.display = els.provider.value === 'ollama' ? 'block' : 'none';
    els.baseUrlField.style.display = els.provider.value === 'openai-compatible' ? 'block' : 'none';
  }

  els.provider.addEventListener('change', () => {
    updateModelHint();
    updateOllamaField();
  });

  els.temperature.addEventListener('input', () => {
    els.tempValue.textContent = els.temperature.value;
  });

  els.toggleKey.addEventListener('click', () => {
    const isPassword = els.apiKey.type === 'password';
    els.apiKey.type = isPassword ? 'text' : 'password';
    els.toggleKey.textContent = isPassword ? '🔒' : '👁';
  });

  function collectSettings() {
    const model = els.model.value.trim() || defaultModels[els.provider.value];
    const settings = {
      provider: els.provider.value,
      apiKey: els.apiKey.value.trim(),
      model: model,
      temperature: parseFloat(els.temperature.value),
      maxTokens: parseInt(els.maxTokens.value),
      systemPrompt: els.systemPrompt.value.trim()
    };
    if (els.provider.value === 'openai-compatible') settings.baseUrl = els.baseUrl.value.trim();
    if (els.provider.value === 'ollama') settings.ollamaUrl = els.ollamaUrl.value.trim();
    return settings;
  }

  function validateSettings(settings) {
    if (settings.provider === 'openai-compatible' && !settings.baseUrl) return 'Please enter a Base URL for the OpenAI-compatible API';
    if (!settings.apiKey && settings.provider !== 'ollama' && settings.provider !== 'openai-compatible') return 'Please enter an API key first';
    return null;
  }

  async function saveCurrentSettings(showMessage = true) {
    const settings = collectSettings();
    const error = validateSettings(settings);
    if (error) {
      showToast(error, 'error');
      return null;
    }
    await sendMsg({ type: 'SAVE_SETTINGS', settings });
    if (showMessage) showToast('Settings saved!', 'success');
    return settings;
  }

  els.btnSave.addEventListener('click', () => saveCurrentSettings(true));

  els.btnTest.addEventListener('click', async () => {
    const settings = collectSettings();
    const error = validateSettings(settings);
    if (error) {
      showToast(error, 'error');
      return;
    }

    els.btnTest.textContent = 'Testing...';
    els.btnTest.disabled = true;

    try {
      await saveCurrentSettings(false);
      const result = await sendMsg({
        type: 'GENERATE',
        action: 'tweet',
        topic: 'Say hello in one short sentence',
        extra: 'Keep it under 20 words'
      });
      if (result && result.success === false) throw new Error(result.error || 'Connection failed');
      showToast('API connection successful!', 'success');
    } catch (err) {
      showToast(`API Error: ${err.message || 'Connection failed'}`, 'error');
    } finally {
      els.btnTest.textContent = 'Test API Connection';
      els.btnTest.disabled = false;
    }
  });

  els.btnExport.addEventListener('click', async () => {
    const settings = await sendMsg({ type: 'GET_SETTINGS' });
    let postSchedule = null;
    try {
      postSchedule = await sendMsg({ type: 'GET_POST_SCHEDULE' });
    } catch {}
    const blob = new Blob([JSON.stringify({ ...settings, postSchedule }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'x-ai-assistant-settings.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Settings exported', 'success');
  });

  els.btnImport.addEventListener('click', () => {
    els.importFile.click();
  });

  els.importFile.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const settings = JSON.parse(text);
      await sendMsg({ type: 'SAVE_SETTINGS', settings });
      await loadSettings();
      await loadPosts();
      showToast('Settings imported', 'success');
    } catch {
      showToast('Invalid settings file', 'error');
    }
    els.importFile.value = '';
  });

  els.btnClearData.addEventListener('click', async () => {
    if (confirm('Are you sure? This will delete all settings and style data stored in this browser.')) {
      await sendMsg({ type: 'CLEAR_DATA' });
      showToast('All data cleared', 'success');
      setTimeout(() => location.reload(), 600);
    }
  });

  await loadSettings();
  await loadPosts();
});
