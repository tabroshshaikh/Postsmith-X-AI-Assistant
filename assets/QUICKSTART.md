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
- Click "✨ Generate Tweet" in the compose area
- Enter a topic or select a template
- Click a result to insert it

### Reply to Tweet
- Hover over any tweet
- Click "✨ AI Reply"
- Select a tone (Professional, Funny, Technical, etc.)
- Click a reply to insert it

### Rewrite
- Start typing in the compose box
- The rewrite bar appears automatically
- Click any option (Shorter, Viral, Technical, etc.)

### Thread
- Click "🧵 Thread" in the compose area
- Enter your topic
- Select number of tweets
- Click Generate Thread

### Analyze Timeline
- Scroll your timeline to load tweets
- Press `Ctrl+Shift+A` or click "📊 Analyze TL" in the popup

### Learn Style
- View your profile or scroll your timeline
- Click "🎨 Learn Style" in the popup

## 4. Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+G` | Generate tweet |
| `Ctrl+Shift+R` | Generate reply |
| `Ctrl+Shift+T` | Generate thread |
| `Ctrl+Shift+A` | Analyze timeline |
| `Escape` | Close any modal |

## 5. Sample Data

The `assets/` folder contains sample data for reference:

- `sample-settings.json` - Example settings configuration
- `sample-style-profile.json` - Example learned writing style
- `sample-timeline.json` - Example timeline data for analysis
- `sample-templates.json` - All prompt templates
- `sample-queue.json` - Example reply queue items

## Troubleshooting

| Issue | Solution |
|-------|----------|
| API key not working | Re-enter key in Settings and test connection |
| Buttons not appearing | Refresh the X.com page |
| Rewrite bar not showing | Type at least 10 characters in compose box |
| Timeline analysis fails | Scroll to load more tweets first |
| Style learning fails | View your profile page first |

## Privacy

- Your API key is stored locally in Chrome storage
- No data is sent anywhere except your configured AI provider
- No analytics, tracking, or telemetry
- No external CDN dependencies
