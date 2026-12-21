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

  async getSettings() {
    const data = await this.get(['apiKey', 'provider', 'model', 'baseUrl', 'ollamaUrl', 'temperature', 'maxTokens', 'systemPrompt', 'autoPostEnabled', 'topics', 'replyTypes']);
    const isLegacyDefaultTopics = Array.isArray(data.topics) && data.topics.map(t => t.id).join(',') === 'build-in-public,saas,ai';
    return {
      apiKey: data.apiKey || '',
      provider: data.provider || 'openai',
      model: data.model || 'gpt-4o-mini',
      baseUrl: data.baseUrl || '',
      ollamaUrl: data.ollamaUrl || '',
      temperature: data.temperature ?? 0.7,
      maxTokens: data.maxTokens ?? 500,
      systemPrompt: data.systemPrompt || '',
      autoPostEnabled: data.autoPostEnabled ?? false,
      topics: Array.isArray(data.topics) && !isLegacyDefaultTopics ? data.topics : Storage.getDefaultTopics(),
      replyTypes: Array.isArray(data.replyTypes) ? data.replyTypes : Storage.getDefaultReplyTypes()
    };
  },

  getDefaultTopics() {
    return [
      { id: 'everyday-life', name: 'Everyday Life', prompt: 'A small everyday moment or observation from daily life', enabled: true },
      { id: 'motivation', name: 'Motivation', prompt: 'An encouraging thought about consistency and small progress', enabled: true },
      { id: 'personal-story', name: 'Personal Story', prompt: 'A short personal story or lesson learned', enabled: true },
      { id: 'audience-question', name: 'Question to Audience', prompt: 'An interesting question that invites people to share their opinions', enabled: true },
      { id: 'useful-tip', name: 'Useful Tip', prompt: 'A practical tip that helps people in daily life', enabled: true }
    ];
  },

  getDefaultReplyTypes() {
    return [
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
  },

  async clearAll() {
    return new Promise((resolve) => {
      chrome.storage.local.clear(resolve);
    });
  },

  async getStyleProfile() {
    const { styleProfile } = await this.get('styleProfile');
    return styleProfile || null;
  }
};

if (typeof module !== 'undefined') module.exports = Storage;
