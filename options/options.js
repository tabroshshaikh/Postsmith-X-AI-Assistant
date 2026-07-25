document.addEventListener('DOMContentLoaded', async () => {
  const els = {
    provider: document.getElementById('provider'),
    apiKey: document.getElementById('apiKey'),
    toggleKey: document.getElementById('toggle-key'),
    model: document.getElementById('model'),
    modelHint: document.getElementById('model-hint'),
    ollamaUrlField: document.getElementById('ollama-url-field'),
    ollamaUrl: document.getElementById('ollamaUrl'),
    temperature: document.getElementById('temperature'),
    tempValue: document.getElementById('temp-value'),
    maxTokens: document.getElementById('maxTokens'),
    autoInsert: document.getElementById('autoInsert'),
    autoCopy: document.getElementById('autoCopy'),
    systemPrompt: document.getElementById('systemPrompt'),
    templatesContainer: document.getElementById('templates-container'),
    btnSave: document.getElementById('btn-save'),
    btnTest: document.getElementById('btn-test'),
    btnExport: document.getElementById('btn-export'),
    btnImport: document.getElementById('btn-import'),
    importFile: document.getElementById('import-file'),
    btnClearData: document.getElementById('btn-clear-data'),
    toast: document.getElementById('toast')
  };

  const defaultModels = {
    openai: 'gpt-4o-mini',
    claude: 'claude-3-5-haiku-20241022',
    gemini: 'gemini-2.0-flash',
    openrouter: 'openai/gpt-4o-mini',
    ollama: 'llama3.2'
  };

  function showToast(message, type = 'info') {
    els.toast.className = `toast ${type}`;
    els.toast.textContent = message;
    setTimeout(() => { els.toast.className = 'toast hidden'; }, 3000);
  }

  async function loadSettings() {
    const settings = await sendMsg({ type: 'GET_SETTINGS' });
    if (!settings) return;

    els.provider.value = settings.provider || 'openai';
    els.apiKey.value = settings.apiKey || '';
    els.model.value = settings.model || '';
    els.temperature.value = settings.temperature ?? 0.7;
    els.tempValue.textContent = settings.temperature ?? 0.7;
    els.maxTokens.value = settings.maxTokens ?? 500;
    els.autoInsert.checked = settings.autoInsert ?? false;
    els.autoCopy.checked = settings.autoCopy ?? false;
    els.systemPrompt.value = settings.systemPrompt || '';

    updateModelHint();
    updateOllamaField();
  }

  async function loadTemplates() {
    const templates = await sendMsg({ type: 'GET_SETTINGS' });
    const templatesData = templates?.promptTemplates || getDefaultTemplates();

    els.templatesContainer.innerHTML = '';
    Object.entries(templatesData).forEach(([key, tpl]) => {
      const card = document.createElement('div');
      card.className = 'template-card';
      card.innerHTML = `
        <div class="template-name">${escapeHtml(tpl.name)}</div>
        <div class="template-prompt">${escapeHtml(tpl.prompt)}</div>
      `;
      els.templatesContainer.appendChild(card);
    });
  }

  function getDefaultTemplates() {
    return {
      founder: { name: 'Founder', prompt: 'Write as a SaaS founder sharing insights about building a business.' },
      engineer: { name: 'Engineer', prompt: 'Write as a software engineer sharing technical insights.' },
      funny: { name: 'Funny', prompt: 'Write a humorous, witty tweet that makes people laugh.' },
      technical: { name: 'Technical', prompt: 'Write a detailed technical post explaining a concept.' },
      motivational: { name: 'Motivational', prompt: 'Write an inspiring, motivational tweet.' },
      marketing: { name: 'Marketing', prompt: 'Write a marketing-focused tweet about growth or strategy.' },
      question: { name: 'Question', prompt: 'Write an engaging question that sparks discussion.' },
      story: { name: 'Story', prompt: 'Write a short, compelling story or anecdote.' },
      personal: { name: 'Personal', prompt: 'Write a personal, authentic tweet about experiences.' },
      announcement: { name: 'Announcement', prompt: 'Write an exciting announcement tweet.' }
    };
  }

  function updateModelHint() {
    const provider = els.provider.value;
    const defaultModel = defaultModels[provider] || 'gpt-4o-mini';
    els.model.placeholder = defaultModel;
    els.modelHint.textContent = `Default: ${defaultModel}`;
  }

  function updateOllamaField() {
    els.ollamaUrlField.style.display = els.provider.value === 'ollama' ? 'block' : 'none';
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

  els.btnSave.addEventListener('click', async () => {
    const model = els.model.value.trim() || defaultModels[els.provider.value];

    const settings = {
      provider: els.provider.value,
      apiKey: els.apiKey.value.trim(),
      model: model,
      temperature: parseFloat(els.temperature.value),
      maxTokens: parseInt(els.maxTokens.value),
      autoInsert: els.autoInsert.checked,
      autoCopy: els.autoCopy.checked,
      systemPrompt: els.systemPrompt.value.trim()
    };

    if (els.provider.value === 'ollama' && els.ollamaUrl.value.trim()) {
      settings.ollamaUrl = els.ollamaUrl.value.trim();
    }

    await sendMsg({ type: 'SAVE_SETTINGS', settings });
    showToast('Settings saved!', 'success');
  });

  els.btnTest.addEventListener('click', async () => {
    if (!els.apiKey.value.trim() && els.provider.value !== 'ollama') {
      showToast('Please enter an API key first', 'error');
      return;
    }

    els.btnTest.textContent = 'Testing...';
    els.btnTest.disabled = true;

    try {
      const result = await sendMsg({
        type: 'GENERATE',
        action: 'tweet',
        topic: 'Say hello in one short sentence',
        extra: 'Keep it under 20 words'
      });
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
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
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
      showToast('Settings imported', 'success');
    } catch {
      showToast('Invalid settings file', 'error');
    }
    els.importFile.value = '';
  });

  els.btnClearData.addEventListener('click', async () => {
    if (confirm('Are you sure? This will delete all settings, queue, and style data.')) {
      await sendMsg({ type: 'SAVE_SETTINGS', settings: {} });
      await loadSettings();
      showToast('All data cleared', 'success');
    }
  });

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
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

  await loadSettings();
  await loadTemplates();
});
