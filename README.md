# X AI Assistant - Chrome Extension

A personal AI assistant for X (Twitter) that helps you generate high-quality tweets, replies, threads, and analyze your timeline.

## Features

### Core Features
- **AI Tweet Generator** - Generate tweets with 3 variations and quick topic templates
- **AI Reply Generator** - Get 5 contextual reply options in different tones (Professional, Funny, Technical, Question, Agree)
- **Rewrite Bar** - Transform your drafts with one click: Shorter, Viral, Technical, Professional, Funny, Persuasive, Fix Grammar, Better Hook
- **Thread Generator** - Create 5-20 tweet threads from a single topic with proper numbering
- **Timeline Analyzer** - Analyze up to 100 tweets for trends, engagement opportunities, and people to connect with
- **Smart Reply Queue** - AI identifies high-value tweets, you approve or skip replies
- **Daily Post Suggestions** - Get morning, afternoon, and evening tweet ideas based on your niche
- **Style Learning** - Extract and learn your writing style from your timeline

### Technical Features
- **Multi-Provider Support** - OpenAI, Claude, Gemini, OpenRouter, Ollama
- **Keyboard Shortcuts** - Ctrl+Shift+G/R/T/A for quick actions
- **Context Menu** - Right-click selected text to generate replies
- **Real-time Rewrite** - Rewrite bar appears when you start typing
- **Streaming Support** - Stream AI responses in real-time
- **Persistent Settings** - Your API key, preferences, and style profile saved locally

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `twitter-ai-extension` folder
5. Pin the extension to your toolbar

## Setup

1. Click the extension icon in your toolbar
2. Click the settings (gear) button
3. Select your AI provider
4. Enter your API key
5. Click "Save Settings"
6. Click "Test API Connection" to verify

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+G` | Generate tweet |
| `Ctrl+Shift+R` | Generate reply |
| `Ctrl+Shift+T` | Generate thread |
| `Ctrl+Shift+A` | Analyze timeline |
| `Escape` | Close any modal |

## Supported AI Providers

| Provider | Default Models | API Key |
|----------|---------------|---------|
| OpenAI | gpt-4o, gpt-4o-mini | Required |
| Claude | claude-3-5-haiku, claude-3-opus | Required |
| Gemini | gemini-2.0-flash, gemini-pro | Required |
| OpenRouter | Various models | Required |
| Ollama | llama3.2, mistral | Not required (local) |

## Usage Guide

### Generate Tweet
1. Navigate to x.com
2. Click "✨ Generate Tweet" in the compose area
3. Enter a topic or select a quick template (Build in public, SaaS, AI, etc.)
4. Click Generate
5. Click any result to insert it into the compose box

### Reply to Tweet
1. Hover over any tweet
2. Click "✨ AI Reply" button
3. Wait for reply options to generate
4. Click a tone filter (Professional, Funny, Technical, etc.)
5. Click a reply to insert it

### Use Rewrite
1. Start typing in the compose box
2. The rewrite bar appears below
3. Click any rewrite option (Shorter, Viral, etc.)
4. Your text is rewritten in place

### Create Thread
1. Click "🧵 Thread" in the compose area
2. Enter your topic
3. Select number of tweets (5-20)
4. Click Generate Thread
5. Click individual tweets to insert, or "Copy All" to copy the full thread

### Analyze Timeline
1. Scroll your timeline to load tweets
2. Click "📊 Analyze TL" in the popup or press Ctrl+Shift+A
3. View trends, engagement opportunities, and people to connect with

### Learn Style
1. Navigate to your profile or scroll your timeline
2. Click "🎨 Learn Style" in the popup
3. Your writing style is extracted and saved
4. Future generations will mimic your voice

### Smart Queue
1. The AI periodically scans for high-engagement tweets
2. View queue in the popup
3. Approve, edit, or skip each suggested reply
4. Nothing is posted without your approval

## Privacy & Security

- **Local Storage Only** - API keys stored in Chrome's local storage
- **No Telemetry** - Zero analytics, tracking, or data collection
- **No External CDN** - All code runs locally
- **Direct API Calls** - Data only sent to your configured AI provider
- **CSP Compliant** - Follows Content Security Policy guidelines

## Project Structure

```
twitter-ai-extension/
├── manifest.json          # Chrome extension manifest
├── background.js          # Service worker for API calls
├── content.js             # Content script for X.com
├── inject.js              # Keyboard shortcut handler
├── popup/
│   ├── popup.html         # Popup UI
│   ├── popup.js           # Popup logic
│   └── popup.css          # Popup styles
├── options/
│   ├── options.html       # Settings page
│   ├── options.js         # Settings logic
│   └── options.css        # Settings styles
├── lib/
│   ├── ai.js              # AI provider abstraction
│   ├── prompt.js          # Prompt templates
│   ├── dom.js             # DOM utilities
│   ├── storage.js         # Chrome storage wrapper
│   ├── queue.js           # Reply queue manager
│   └── utils.js           # General utilities
├── icons/                 # Extension icons
└── README.md              # This file
```

## Architecture

### Provider Abstraction
Each AI provider (OpenAI, Claude, etc.) implements the same `generate()` interface, making them interchangeable. Adding a new provider requires only creating a new class in `lib/ai.js`.

### Content Script
Runs on x.com/twitter.com pages. Handles:
- Injecting AI buttons into the UI
- Extracting tweet context
- Managing modals and toasts
- Inserting generated text

### Background Service Worker
Handles all API calls to keep content script lightweight. Manages:
- AI provider communication
- Queue management
- Style learning
- Alarm-based queue scanning

### DOM Interaction
Uses robust selectors (`data-testid`, ARIA attributes) to survive X's frequent UI updates. Falls back gracefully when elements aren't found.

## Customization

### System Prompt
Edit the system prompt in Settings to change how the AI writes:
```
You are an experienced SaaS founder, software engineer, and technical writer.
Write engaging posts for X.
Avoid clichés.
Sound authentic.
Never sound like AI.
```

### Prompt Templates
Customize templates in Settings for different content types:
- Founder, Engineer, Funny, Technical, Motivational, Marketing, Question, Story, Personal, Announcement

## Troubleshooting

| Issue | Solution |
|-------|----------|
| API key not working | Re-enter key in Settings and test connection |
| Buttons not appearing | Refresh the X.com page |
| Rewrite bar not showing | Type at least 10 characters in compose box |
| Timeline analysis fails | Scroll to load more tweets first |
| Style learning fails | View your profile page first |

## License

Personal use only. Not for distribution.

## Contributing

This is a personal project. Forking is allowed for personal modifications.
