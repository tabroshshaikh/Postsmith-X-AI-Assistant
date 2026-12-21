function extractTextContent(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => {
      if (typeof part === 'string') return part;
      return part?.text || part?.content || '';
    }).join('');
  }
  return '';
}

function requireNonEmptyText(text, providerLabel, detail) {
  const trimmed = (text || '').trim();
  if (trimmed) return trimmed;
  const hint = detail ? ` (${detail})` : '';
  const error = new Error(`${providerLabel} returned an empty response${hint}. If you use a reasoning/thinking model, increase Max Tokens in Settings: reasoning can use the whole token budget before any tweet text is produced. You can also try a non-reasoning model or run Test API Connection in Settings.`);
  error.isEmptyResponse = true;
  error.detail = detail || '';
  throw error;
}

function isTokenBudgetExhausted(error) {
  return /length|max_tokens/i.test(error?.detail || '');
}

class AIProvider {
  constructor(config) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    const temperature = Number(config.temperature);
    this.temperature = Number.isFinite(temperature) ? temperature : 0.7;
    const maxTokens = parseInt(config.maxTokens, 10);
    this.maxTokens = Number.isFinite(maxTokens) && maxTokens > 0 ? maxTokens : 500;
  }

  async generate(systemPrompt, userPrompt) {
    throw new Error('generate() must be implemented by provider');
  }

}

class OpenAIProvider extends AIProvider {
  constructor(config) {
    super(config);
    this.baseUrl = (config.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  }

  getHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.apiKey) headers['Authorization'] = `Bearer ${this.apiKey}`;
    return headers;
  }

  async generate(systemPrompt, userPrompt) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: this.temperature,
        max_tokens: this.maxTokens
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const choice = data.choices?.[0];
    if (!choice) {
      throw new Error(data.error?.message || `OpenAI API error: ${response.status} (no choices in response)`);
    }
    const text = extractTextContent(choice.message?.content) || choice.text || '';
    return requireNonEmptyText(text, 'OpenAI API', choice.finish_reason ? `finish_reason=${choice.finish_reason}` : null);
  }

}

class OpenAICompatibleProvider extends OpenAIProvider {
  constructor(config) {
    if (!config.baseUrl) throw new Error('Base URL not set for OpenAI-compatible provider');
    super(config);
  }
}

class ClaudeProvider extends AIProvider {
  constructor(config) {
    super(config);
    this.baseUrl = 'https://api.anthropic.com/v1';
  }

  async generate(systemPrompt, userPrompt) {
    const response = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: this.maxTokens,
        system: systemPrompt,
        messages: [
          { role: 'user', content: userPrompt }
        ],
        temperature: this.temperature
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `Claude API error: ${response.status}`);
    }

    const data = await response.json();
    const blocks = Array.isArray(data.content) ? data.content : [];
    const text = blocks.map((block) => block?.text || '').join('');
    const detail = data.stop_reason ? `stop_reason=${data.stop_reason}` : (blocks.some((b) => b?.type === 'thinking') ? 'only thinking blocks returned' : null);
    return requireNonEmptyText(text, 'Claude API', detail);
  }
}

class GeminiProvider extends AIProvider {
  constructor(config) {
    super(config);
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
  }

  async generate(systemPrompt, userPrompt) {
    const url = `${this.baseUrl}/models/${this.model}:generateContent?key=${this.apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: {
          temperature: this.temperature,
          maxOutputTokens: this.maxTokens
        }
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    if (data.promptFeedback?.blockReason) {
      throw new Error(`Gemini blocked the request: ${data.promptFeedback.blockReason}`);
    }
    const candidate = data.candidates?.[0];
    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    const text = parts.map((part) => part?.text || '').join('');
    return requireNonEmptyText(text, 'Gemini API', candidate?.finishReason ? `finishReason=${candidate.finishReason}` : null);
  }
}

class OpenRouterProvider extends AIProvider {
  constructor(config) {
    super(config);
    this.baseUrl = 'https://openrouter.ai/api/v1';
  }

  async generate(systemPrompt, userPrompt) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'HTTP-Referer': 'https://x-ai-extension.local',
        'X-Title': 'Postsmith'
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: this.temperature,
        max_tokens: this.maxTokens
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();
    const choice = data.choices?.[0];
    if (!choice) {
      throw new Error(data.error?.message || `OpenRouter API error: ${response.status} (no choices in response)`);
    }
    const text = extractTextContent(choice.message?.content) || choice.text || '';
    return requireNonEmptyText(text, 'OpenRouter API', choice.finish_reason ? `finish_reason=${choice.finish_reason}` : null);
  }
}

class OllamaProvider extends AIProvider {
  constructor(config) {
    super(config);
    this.baseUrl = (config.baseUrl || 'http://localhost:11434').replace(/\/+$/, '');
  }

  async generate(systemPrompt, userPrompt) {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        stream: false,
        options: {
          temperature: this.temperature,
          num_predict: this.maxTokens
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();
    const text = extractTextContent(data.message?.content) || data.response || '';
    return requireNonEmptyText(text, 'Ollama API', data.done_reason ? `done_reason=${data.done_reason}` : null);
  }
}

const AI = {
  providers: {
    openai: OpenAIProvider,
    'openai-compatible': OpenAICompatibleProvider,
    claude: ClaudeProvider,
    gemini: GeminiProvider,
    openrouter: OpenRouterProvider,
    ollama: OllamaProvider
  },

  getDefaultModel(provider) {
    const defaults = {
      openai: 'gpt-4o-mini',
      'openai-compatible': 'gpt-4o-mini',
      claude: 'claude-3-5-haiku-20241022',
      gemini: 'gemini-2.0-flash',
      openrouter: 'openai/gpt-4o-mini',
      ollama: 'llama3.2'
    };
    return defaults[provider] || 'gpt-4o-mini';
  },

  createProvider(config) {
    const ProviderClass = this.providers[config.provider];
    if (!ProviderClass) {
      throw new Error(`Unknown provider: ${config.provider}`);
    }
    return new ProviderClass({
      apiKey: config.apiKey,
      model: config.model || this.getDefaultModel(config.provider),
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      baseUrl: config.baseUrl || config.ollamaUrl
    });
  },

  async generate(config, systemPrompt, userPrompt) {
    const baseMaxTokens = parseInt(config.maxTokens, 10);
    const initialBudget = Number.isFinite(baseMaxTokens) && baseMaxTokens > 0 ? baseMaxTokens : 500;
    const budgets = [...new Set([initialBudget, Math.max(initialBudget * 4, 2048), 4096].map((b) => Math.min(b, 4096)))].filter((b) => b >= initialBudget);
    let lastError = null;
    for (let i = 0; i < budgets.length; i++) {
      const provider = this.createProvider({ ...config, maxTokens: budgets[i] });
      try {
        return await provider.generate(systemPrompt, userPrompt);
      } catch (err) {
        if (!err.isEmptyResponse || !isTokenBudgetExhausted(err)) {
          if (lastError) break;
          throw err;
        }
        lastError = err;
      }
    }
    throw new Error(`${lastError.message} Retried automatically with up to ${budgets[budgets.length - 1]} tokens and still got an empty response — try a non-reasoning model, or raise Max Tokens in Settings.`);
  }
};

if (typeof module !== 'undefined') module.exports = AI;
