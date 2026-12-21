# Postsmith - X AI Assistant

A Chrome extension (Manifest V3) that adds AI writing tools directly to X (Twitter): generate tweets, draft replies, and publish scheduled posts. No backend, no build step, no dependencies.

## What it does

- **Generate tweets** from a topic or one of your saved quick topics, with tone, max length and hashtag controls. Returns two variations you can insert with one click.
- **AI replies** on any post. Pick a reply style, optionally add your own input or draft, and the AI writes or polishes the reply for you, ready to insert.
- **Reply types bar** in the full reply composer for one-click reply styles.
- **Scheduled posts** with a per-post **Post Now** button in the popup. After posting, the post is marked as sent.
- **Context menu reply**: select text on X, right-click, choose "Postsmith: Generate reply".
- **Six providers**: OpenAI, OpenAI-compatible endpoints, Claude, Gemini, OpenRouter and local Ollama.

## Requirements

- Chrome or another Chromium-based browser (Edge, Brave, Arc…)
- An API key for a cloud provider, or a local model through Ollama / LM Studio (no key needed)

## Install (developer mode)

1. Download or clone this repository.
2. Open `chrome://extensions/`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select this folder.
5. Pin the extension to the toolbar.

There is no build step: the files in this folder are the extension.

## Setup

1. Click the extension icon, then the gear (⚙️) to open Settings.
2. Under **API Settings**, choose your **AI Provider**.
3. Enter your **API key** (not needed for Ollama; optional for local OpenAI-compatible servers).
4. Optionally set a **Model** name (the field shows the provider default), **Temperature** and **Max Tokens**.
5. Click **Save Settings**, then **Test API Connection** to verify.

### Provider notes

| Provider | Default model | API key |
|----------|---------------|---------|
| OpenAI | `gpt-4o-mini` | Required |
| OpenAI-Compatible API | any model name | Optional for local servers |
| Claude (Anthropic) | `claude-3-5-haiku-20241022` | Required |
| Gemini (Google) | `gemini-2.0-flash` | Required |
| OpenRouter | `openai/gpt-4o-mini` | Required |
| Ollama (local) | `llama3.2` | Not required |

For **OpenAI-Compatible API**, set the Base URL too, e.g. `https://api.deepseek.com/v1`, `https://api.groq.com/openai/v1`, or `http://localhost:1234/v1` for LM Studio. Requests go to `<Base URL>/chat/completions`.

## Using the extension

### Generate a tweet
1. Open x.com and click **Generate Tweet** above the compose box.
2. Type a topic (or leave it empty), or click a quick topic chip.
3. Adjust tone, max length and hashtags if you want.
4. Click **Generate** and click one of the two results to insert it into the compose box.

### AI reply
1. Type a draft reply in a post's reply box if you have one (optional).
2. Click **AI Reply** under the post (or a chip in the reply types bar).
3. Choose a reply style, e.g. Ask Question, Give Suggestion, Humorous.
4. Edit **Your input (optional)** if you want to change or add to the draft.
5. Click **Generate Reply**, then **Insert Reply** to put it in the reply box.

### Scheduled posts
1. In Settings → **Post Management**, add posts with a date and text.
2. Open the popup: today's posts appear under **Today's Schedule**.
3. Click **📤 Post Now** under a post to publish it. The extension opens the X composer, fills the text, posts it and marks it **Sent**.

The background worker can also post on an hourly alarm when `autoPostEnabled` is set in storage; by default posting is manual from the popup.

### Keyboard shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+G` | Open the tweet generator |
| `Ctrl+Shift+R` | Open the reply helper |

Shortcuts can be changed at `chrome://extensions/shortcuts`.

## Settings reference

- **API Settings** – provider, key, model, base/Ollama URL, temperature, max tokens, system prompt, import/export, clear data.
- **Topics** – chips shown in the Generate Tweet dialog. Add, edit, disable or reset them.
- **Post Management** – scheduled posts used by Today's Schedule and Post Now.
- **Reply Types** – styles shown in the AI Reply dialog, each with an icon, description and style guide for the AI.

Everything is stored locally in `chrome.storage.local`; nothing is synced.

## Architecture

- `content.js` runs on x.com. It injects the AI buttons and modals, reads posts and compose boxes from the page, and inserts generated text. It supports both the legacy X DOM (`data-testid` attributes) and the current one (`[data-post-avatar]`, `div[lang]`, plain `textarea` composers, `aria-label` buttons).
- `background.js` is the service worker: it routes messages between the popup, settings page and content script, calls the AI providers, and runs the scheduled-post alarm and context menu.
- `lib/ai.js` holds the provider classes behind one `generate()` interface; `lib/prompt.js` builds every prompt; `lib/storage.js` wraps `chrome.storage.local`.
- `popup/` and `options/` are the toolbar popup and the settings page.

```
twitter-ai-extension/
├── manifest.json
├── background.js
├── content.js
├── lib/
│   ├── ai.js
│   ├── prompt.js
│   └── storage.js
├── popup/
├── options/
├── assets/            # sample settings/templates/style, quick start
├── icons/
└── README.md
```

## Privacy

- Your API key and settings stay in `chrome.storage.local`.
- No analytics, tracking or telemetry.
- No external CDN; all code is local.
- The only network calls are to the AI provider (or Base URL) you configure.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| API key not working | Re-enter it in Settings and click Test API Connection |
| Buttons don't appear on x.com | Refresh the page; reload the extension at chrome://extensions |
| AI returns an empty response | Raise Max Tokens (reasoning models can use the whole budget), or try a non-reasoning model |
| Post Now can't find the composer | Make sure x.com is open and logged in in the active tab |
| Reply helper can't find the reply box | Click Reply on the post first so the composer is open |

X changes its interface often. If a button stops appearing, the selectors in `content.js` may need updating.

## Development notes

- No test framework or build step. `node --check <file>` validates syntax.
- Load the folder unpacked and click the refresh icon on the extension card after changes. Reload x.com for content-script changes.
- Manifest V3 service workers are short-lived; use the alarms API for anything that must persist.

## License

Personal use only. Not for distribution. Forking is allowed for personal modifications.
