class AIProvider {
  constructor(config) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    this.temperature = config.temperature ?? 0.7;
    this.maxTokens = config.maxTokens ?? 500;
  }

  async generate(systemPrompt, userPrompt) {
    throw new Error('generate() must be implemented by provider');
  }

  async *generateStream(systemPrompt, userPrompt) {
    throw new Error('generateStream() must be implemented by provider');
  }
}

class OpenAIProvider extends AIProvider {
  constructor(config) {
    super(config);
    this.baseUrl = 'https://api.openai.com/v1';
  }

  async generate(systemPrompt, userPrompt) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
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
      throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  }

  async *generateStream(systemPrompt, userPrompt) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: this.temperature,
        max_tokens: this.maxTokens,
        stream: true
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);
        if (data === '[DONE]') return;

        const parsed = Utils.parseJsonSafe(data);
        if (parsed?.choices?.[0]?.delta?.content) {
          yield parsed.choices[0].delta.content;
        }
      }
    }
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
    return data.content[0].text.trim();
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
    return data.candidates[0].content.parts[0].text.trim();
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
        'X-Title': 'X AI Assistant'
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
    return data.choices[0].message.content.trim();
  }
}

class OllamaProvider extends AIProvider {
  constructor(config) {
    super(config);
    this.baseUrl = config.baseUrl || 'http://localhost:11434';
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
    return data.message.content.trim();
  }
}

const AI = {
  providers: {
    openai: OpenAIProvider,
    claude: ClaudeProvider,
    gemini: GeminiProvider,
    openrouter: OpenRouterProvider,
    ollama: OllamaProvider
  },

  getDefaultModel(provider) {
    const defaults = {
      openai: 'gpt-4o-mini',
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
      baseUrl: config.baseUrl
    });
  },

  async generate(config, systemPrompt, userPrompt) {
    const provider = this.createProvider(config);
    return provider.generate(systemPrompt, userPrompt);
  }
};

if (typeof module !== 'undefined') module.exports = AI;
