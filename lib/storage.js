const Storage = {
  async get(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, resolve);
    });
  },

  async set(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, resolve);
    });
  },

  async remove(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(keys, resolve);
    });
  },

  async getApiKey() {
    const { apiKey } = await this.get('apiKey');
    return apiKey || '';
  },

  async getProvider() {
    const { provider } = await this.get('provider');
    return provider || 'openai';
  },

  async getModel() {
    const { model } = await this.get('model');
    return model || 'gpt-4o-mini';
  },

  async getSettings() {
    const data = await this.get(['apiKey', 'provider', 'model', 'temperature', 'maxTokens', 'autoInsert', 'autoCopy', 'darkMode', 'systemPrompt']);
    return {
      apiKey: data.apiKey || '',
      provider: data.provider || 'openai',
      model: data.model || 'gpt-4o-mini',
      temperature: data.temperature ?? 0.7,
      maxTokens: data.maxTokens ?? 500,
      autoInsert: data.autoInsert ?? false,
      autoCopy: data.autoCopy ?? false,
      darkMode: data.darkMode ?? false,
      systemPrompt: data.systemPrompt || ''
    };
  },

  async getStyleProfile() {
    const { styleProfile } = await this.get('styleProfile');
    return styleProfile || null;
  },

  async getPromptTemplates() {
    const { promptTemplates } = await this.get('promptTemplates');
    return promptTemplates || Storage.getDefaultTemplates();
  },

  getDefaultTemplates() {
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
};

if (typeof module !== 'undefined') module.exports = Storage;
