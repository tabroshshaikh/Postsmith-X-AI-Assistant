importScripts('lib/storage.js', 'lib/prompt.js', 'lib/ai.js');

const CONTEXT_MENU_ID = 'x-ai-assistant';
const AUTO_POST_ALARM = 'xai-auto-post';

function hasAIConfig(settings) {
  if (settings.provider === 'openai-compatible') return !!settings.baseUrl;
  if (settings.provider === 'ollama') return true;
  return !!settings.apiKey;
}

function assertAIConfigured(settings) {
  if (settings.provider === 'openai-compatible' && !settings.baseUrl) {
    throw new Error('Base URL not set. Open Settings and enter your OpenAI-compatible API Base URL.');
  }
  if (!hasAIConfig(settings)) throw new Error('API key not set. Open Settings and add your API key.');
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus?.create({
    id: CONTEXT_MENU_ID,
    title: 'Postsmith: Generate reply',
    contexts: ['selection'],
    documentUrlPatterns: ['https://x.com/*', 'https://twitter.com/*']
  });

  Storage.get(['apiKey', 'provider']).then(({ apiKey }) => {
    if (!apiKey) {
      chrome.action.setBadgeText({ text: '!' });
      chrome.action.setBadgeBackgroundColor({ color: '#f4212e' });
    }
  });

  chrome.alarms?.create(AUTO_POST_ALARM, { periodInMinutes: 60 });
  chrome.alarms?.clear('xai-auto-reply');
});

chrome.alarms?.onAlarm.addListener((alarm) => {
  if (alarm.name === AUTO_POST_ALARM) {
    handleAutoPostAlarm();
  }
});

async function handleAutoPostAlarm() {
  const settings = await Storage.getSettings();
  if (!settings.autoPostEnabled) return;

  const tabs = await chrome.tabs.query({ url: ['https://x.com/*', 'https://twitter.com/*'] });
  if (tabs.length === 0) return;

  const tab = tabs[0];
  chrome.tabs.sendMessage(tab.id, { type: 'AUTO_POST_SCHEDULED' });
}

chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === CONTEXT_MENU_ID && info.selectionText) {
    const settings = await Storage.getSettings();
    if (!hasAIConfig(settings)) {
      chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TOAST', message: 'Please configure your API provider in settings', level: 'error' });
      return;
    }

    const systemPrompt = Prompt.getSystemPrompt(settings.systemPrompt);
    const userPrompt = `Generate a reply to: "${info.selectionText}"\n\nProvide 3 reply options in different tones, separated by "---".`;

    try {
      const result = await AI.generate(settings, systemPrompt, userPrompt);
      chrome.tabs.sendMessage(tab.id, { type: 'SHOW_REPLIES', replies: result });
    } catch (err) {
      chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TOAST', message: `AI Error: ${err.message}`, level: 'error' });
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GENERATE') {
    handleGenerate(message)
      .then((result) => sendResponse({ success: true, data: result }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'CHECK_API_KEY') {
    Storage.getSettings().then(({ apiKey }) => {
      sendResponse({ hasKey: !!apiKey });
    });
    return true;
  }

  if (message.type === 'GET_SETTINGS') {
    Storage.getSettings().then((settings) => sendResponse(settings));
    return true;
  }

  if (message.type === 'SAVE_SETTINGS') {
    Storage.set(message.settings).then(() => {
      if (message.settings.apiKey) {
        chrome.action.setBadgeText({ text: '' });
      }
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.type === 'CLEAR_DATA') {
    Storage.clearAll().then(() => {
      chrome.action.setBadgeText({ text: '!' });
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.type === 'GET_POST_SCHEDULE') {
    getPostSchedule()
      .then((schedule) => sendResponse(schedule))
      .catch((err) => sendResponse(null));
    return true;
  }

  if (message.type === 'MARK_POST_SENT') {
    markPostSent(message.postId, message.sentAt)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'GET_SENT_POSTS') {
    getSentPosts()
      .then((posts) => sendResponse(posts))
      .catch(() => sendResponse([]));
    return true;
  }
});

async function handleGenerate(message) {
  const settings = await Storage.getSettings();
  assertAIConfigured(settings);

  const styleProfile = await Storage.getStyleProfile();
  const styleText = styleProfile
    ? `\nMy writing style: ${styleProfile.sampleVoice || styleProfile.tone || ''}`
    : '';

  const systemPrompt = Prompt.getSystemPrompt(settings.systemPrompt);

  let userPrompt;
  switch (message.action) {
    case 'tweet':
      userPrompt = Prompt.buildTweetPrompt(message.topic, (message.template || '') + styleText, message.extra);
      break;
    case 'tweet_variations':
      userPrompt = Prompt.buildTweetVariations(message.topic, (message.template || '') + styleText, message.extra);
      break;
    case 'ai_reply': {
      const replyType = (settings.replyTypes || []).find(r => r.name === message.label || r.id === message.label);
      userPrompt = Prompt.buildAIReplyPrompt(message.tweetText, message.author, message.label, message.context, message.guide || replyType?.guide, message.draft);
      break;
    }
    default:
      userPrompt = message.prompt || message.topic;
  }

  return AI.generate(settings, systemPrompt, userPrompt);
}

async function getPostSchedule() {
  const { postSchedule } = await Storage.get('postSchedule');
  if (!postSchedule || !Array.isArray(postSchedule.schedule)) return { schedule: [] };
  const isLegacyBundledSchedule = postSchedule.schedule.length > 0 &&
    postSchedule.schedule.every((d, i) => d.day === i + 1 && !d.posts && typeof d.text === 'string');
  if (isLegacyBundledSchedule) return { schedule: [] };
  return postSchedule;
}

async function markPostSent(postId, sentAt) {
  const { sentPosts } = await Storage.get('sentPosts');
  const posts = sentPosts || [];

  if (!posts.find(p => p.postId === postId)) {
    posts.push({ postId, sentAt });
    await Storage.set({ sentPosts: posts });
  }
}

async function getSentPosts() {
  const { sentPosts } = await Storage.get('sentPosts');
  return sentPosts || [];
}

chrome.commands?.onCommand.addListener(async (command, tab) => {
  if (!tab?.id) return;

  const actionMap = {
    'generate-post': 'OPEN_GENERATE',
    'generate-reply': 'OPEN_REPLY'
  };

  const action = actionMap[command];
  if (action) {
    chrome.tabs.sendMessage(tab.id, { type: action });
  }
});
