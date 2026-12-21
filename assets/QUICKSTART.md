# Quick Start Guide

## 1. Install Extension

1. Open Chrome → `chrome://extensions/`
2. Enable "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Select the `twitter-ai-extension` folder
5. Pin the extension to your toolbar

## 2. Configure API Key

1. Click the extension icon
2. Click the ⚙️ settings button
3. Select your AI provider (OpenAI, Claude, Gemini, etc.)
4. Enter your API key
5. Click "Save Settings"
6. Click "Test API Connection" to verify

## 3. Use on X.com

Navigate to [x.com](https://x.com) and you'll see AI buttons appear:

### Generate Tweet
- Click "Generate Tweet" in the compose area
- Enter a topic or pick a quick topic
- Click a result to insert it

### Reply to Post
- Click "AI Reply" under any post
- Pick a reply style (Ask Question, Humorous, Professional, etc.)
- Optionally edit your draft in "Your input"
- Click Generate Reply, then Insert Reply

## 4. Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+G` | Generate tweet |
| `Ctrl+Shift+R` | Generate reply |

## 5. Sample Data

The `assets/` folder contains sample data for reference:

- `sample-settings.json` - Example settings configuration
- `sample-style-profile.json` - Example learned writing style
- `sample-templates.json` - All prompt templates

## Troubleshooting

| Issue | Solution |
|-------|----------|
| API key not working | Re-enter key in Settings and test connection |
| Buttons not appearing | Refresh the X.com page |

## Privacy

- Your API key is stored locally in Chrome storage
- No data is sent anywhere except your configured AI provider
- No analytics, tracking, or telemetry
- No external CDN dependencies
