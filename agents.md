# AI-Driven Development Guide

## Project Overview

**X AI Assistant** — A Chrome Extension (Manifest V3) that serves as an AI-powered assistant for X (Twitter). Generates tweets, replies, threads, and analyzes timelines using multiple AI providers.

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
├── inject.js                  # Keyboard shortcut handler (injected into page context)
├── lib/
│   ├── ai.js                  # AI provider abstraction (5 providers)
│   ├── dom.js                 # DOM utilities: selectors, modals, toasts
│   ├── prompt.js              # Prompt templates for all generation actions
│   ├── queue.js               # Reply queue manager (CRUD + stats)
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

### DOM Injection (`lib/dom.js`)
Content script injects UI elements into X.com. Uses CSS selectors defined in `dom.js` for tweet elements. Uses `waitForElement()` with MutationObserver for dynamic content.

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
| `inject.js` | ~50 | Keyboard shortcut listener (Ctrl+Shift+G/R/T/A) |
| `lib/ai.js` | ~200 | Provider abstraction, 5 AI provider implementations |
| `lib/dom.js` | ~300 | X.com selectors, element creation, modal/toast system |
| `lib/prompt.js` | ~200 | 9 prompt builder functions, default system prompt |
| `lib/storage.js` | ~100 | Chrome storage wrapper with typed getters |
| `lib/queue.js` | ~100 | Reply queue CRUD, status tracking, stats |
| `lib/utils.js` | ~80 | ID generation, debounce, throttle, HTML escape |
| `popup/popup.js` | ~353 | Quick actions, schedule display, queue stats |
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
- **DOM elements**: Use selectors from `lib/dom.js` — do not hardcode X.com selectors
- **Storage**: Use `Storage` class from `lib/storage.js` — never access `chrome.storage` directly
- **Prompts**: Use builders from `lib/prompt.js` — each returns `{system, user}` object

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
- Content script modals: `lib/dom.js` (inline styles) and `content.js`

### Change AI system prompt
Edit the default system prompt in `lib/prompt.js`. User can also override via Options page.

## Testing

**No test framework exists.** The `lib/*.js` files have conditional `module.exports` for potential Node.js testing, but no tests are implemented.

To add tests:
1. Create `test/` directory
2. Add test framework (e.g., Jest with jsdom)
3. Test lib modules via `module.exports` exports
4. Mock `chrome.storage`, `chrome.runtime` for integration tests

## Auto-Reply Backend

The `fetchAutoReply()` function in `background.js` calls `http://localhost/auto_reply.php` — an external local PHP service not included in this codebase. This is the only external dependency.

## Important Notes

- **No secrets in code** — API keys stored via Chrome storage, never committed
- **X.com selectors may break** — If X.com updates DOM, selectors in `lib/dom.js` need updating
- **Manifest V3** — Service worker lifecycle differs from background pages; use alarms for persistent tasks
- **Character limit** — All tweet generators enforce 280-char limit via `lib/prompt.js`
