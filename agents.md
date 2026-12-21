# AI-Driven Development Guide

## Project Overview

**Postsmith** — A Chrome Extension (Manifest V3) that serves as an AI-powered assistant for X (Twitter). Generates tweets and replies using multiple AI providers.

- **Version**: 1.1.0
- **Language**: Vanilla JavaScript (ES2020+)
- **Framework**: None — pure Chrome Extensions API
- **Build Step**: None — zero dependencies, no bundler, no transpiler

## Architecture

```
twitter-ai-extension/
├── manifest.json              # Chrome Extension Manifest V3 config
├── background.js              # Service worker: AI calls, alarms, message routing
├── content.js                 # Content script: injects UI into x.com DOM
├── lib/
│   ├── ai.js                  # AI provider abstraction (5 providers)
│   ├── dom.js                 # DOM utilities: selectors, modals, toasts
│   ├── prompt.js              # Prompt templates for all generation actions
│   ├── storage.js             # Chrome storage wrapper (settings, API key, style)
│   └── utils.js               # General utilities (debounce, throttle, ID gen)
├── popup/
│   ├── popup.html             # Extension popup UI
│   ├── popup.js               # Popup logic
│   └── popup.css              # Popup dark-theme styles
├── options/
│   ├── options.html           # Settings page UI
│   ├── options.js             # Settings logic
│   └── options.css            # Settings dark-theme styles
├── icons/                     # Extension icons (16, 48, 128px)
└── assets/                    # Sample data, quick start guide
```

## Key Patterns

### Message-Based Communication
All components communicate via `chrome.runtime.sendMessage` / `chrome.runtime.onMessage`. The background script (`background.js`) acts as the central message router handling 18+ message types.

```
Content Script ←→ Background Script ←→ Popup
```

### AI Provider Abstraction (`lib/ai.js`)
All AI providers implement the same interface:
```javascript
class AIProvider {
  async generate(systemPrompt, userPrompt) { /* ... */ }
}
```
Five providers: `OpenAIProvider`, `ClaudeProvider`, `GeminiProvider`, `OpenRouterProvider`, `OllamaProvider`.

To add a new provider: extend `AIProvider`, implement `generate()`, add case to `AI.createProvider()`.

### Chrome Storage (`lib/storage.js`)
All persistent data stored via `chrome.storage.local`. Use `Storage.get*()` methods, never access `chrome.storage` directly.

## Coding Conventions

1. **No comments** — Code must be self-documenting. Do not add comments.
2. **ES2020+ JavaScript** — Use modern syntax: async/await, optional chaining, template literals, destructuring.
3. **No external dependencies** — Never add npm packages. All functionality is vanilla JS.
4. **Dark theme** — UI uses dark color scheme (`#0d1117` background, `#c9d1d9` text, `#238636` accent).
5. **Chrome API patterns** — Always use callback-free promise APIs where available.
6. **Error handling** — Use try/catch for async operations. Show user-facing errors via toast notifications.
7. **Function naming** — camelCase for functions/variables, PascalCase for classes.

## File Responsibilities

| File | Lines | Purpose |
|------|-------|---------|
| `background.js` | ~347 | Message router, AI API calls, alarms, context menu, settings |
| `content.js` | ~838 | DOM injection, button handlers, modals, auto-post automation |
| `lib/ai.js` | ~200 | Provider abstraction, 6 AI provider implementations |
| `lib/prompt.js` | ~200 | Prompt builder functions, default system prompt |
| `lib/storage.js` | ~100 | Chrome storage wrapper with typed getters |
| `popup/popup.js` | ~353 | Quick actions, schedule display |
| `options/options.js` | ~300 | Settings management, import/export, templates |

## Development Workflow

### Load Extension
1. Navigate to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" → select project folder
4. Extension loads instantly (no build step)

### Test Changes
1. Edit the relevant file
2. Go to `chrome://extensions/` → click refresh icon on the extension
3. Reload `x.com` tab to test content script changes
4. Click extension icon to test popup changes

### Key Integration Points
- **AI calls**: All go through `background.js` → `AI.generate(config, systemPrompt, userPrompt)`
- **DOM elements**: X.com selectors live in `content.js` (legacy `data-testid` plus the current DOM) — update them there when X changes its UI
- **Storage**: Use `Storage` class from `lib/storage.js` — never access `chrome.storage` directly
- **Prompts**: Use builders from `lib/prompt.js`

## Common Tasks

### Add a new AI provider
1. Open `lib/ai.js`
2. Create new class extending `AIProvider`
3. Implement `async generate(systemPrompt, userPrompt)`
4. Add case to `AI.createProvider(config)` factory method
5. Update `options.js` to include the new provider in UI dropdown

### Add a new generation action
1. Open `lib/prompt.js` — add prompt builder function
2. Open `background.js` — add message handler in the router
3. Open `content.js` — add UI trigger (button/handler)
4. Update `popup.js` if it should be accessible from popup

### Modify UI styling
- Popup: `popup/popup.css`
- Options: `options/options.css`
- Content script modals: `content.js`

### Change AI system prompt
Edit the default system prompt in `lib/prompt.js`. User can also override via Options page.

## Testing

**No test framework exists.** The `lib/*.js` files have conditional `module.exports` for potential Node.js testing, but no tests are implemented.

To add tests:
1. Create `test/` directory
2. Add test framework (e.g., Jest with jsdom)
3. Test lib modules via `module.exports` exports
4. Mock `chrome.storage`, `chrome.runtime` for integration tests

## Client-Side Only (No Backend)

All generation is client-side: `background.js` calls the configured AI provider directly (`AI.generate` in `lib/ai.js`), including the `openai-compatible` provider which posts to `<Base URL>/chat/completions` using the API key stored in `chrome.storage.local`. There is no backend server; the only network calls are to the user-configured provider/Base URL and bundled `assets/*.json` seed data loaded via `chrome.runtime.getURL`.

## Important Notes

- **No secrets in code** — API keys stored via Chrome storage, never committed
- **X.com selectors may break** — If X.com updates its DOM, the selectors in `content.js` need updating
- **Manifest V3** — Service worker lifecycle differs from background pages; use alarms for persistent tasks
- **Character limit** — All tweet generators enforce 280-char limit via `lib/prompt.js`
