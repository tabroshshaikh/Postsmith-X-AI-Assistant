importScripts('lib/storage.js', 'lib/utils.js', 'lib/prompt.js', 'lib/ai.js', 'lib/queue.js');

const CONTEXT_MENU_ID = 'x-ai-assistant';
const AUTO_POST_ALARM = 'xai-auto-post';
const AUTO_REPLY_ALARM = 'xai-auto-reply';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus?.create({
    id: CONTEXT_MENU_ID,
    title: 'AI Assistant: Generate reply',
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
  chrome.alarms?.create(AUTO_REPLY_ALARM, { periodInMinutes: 30 });
});

chrome.alarms?.onAlarm.addListener((alarm) => {
  if (alarm.name === AUTO_POST_ALARM) {
    handleAutoPostAlarm();
  }
  if (alarm.name === AUTO_REPLY_ALARM) {
    handleAutoReplyAlarm();
  }
});

async function handleAutoPostAlarm() {
  const settings = await Storage.getSettings();
  if (!settings.apiKey || !settings.autoPostEnabled) return;

  const tabs = await chrome.tabs.query({ url: ['https://x.com/*', 'https://twitter.com/*'] });
  if (tabs.length === 0) return;

  const tab = tabs[0];
  chrome.tabs.sendMessage(tab.id, { type: 'AUTO_POST_SCHEDULED' });
}

async function handleAutoReplyAlarm() {
  const settings = await Storage.getSettings();
  if (!settings.apiKey || !settings.autoReplyEnabled) return;

  const tabs = await chrome.tabs.query({ url: ['https://x.com/*', 'https://twitter.com/*'] });
  if (tabs.length === 0) return;

  const tab = tabs[0];
  chrome.tabs.sendMessage(tab.id, { type: 'AUTO_REPLY_FROM_QUEUE' });
}

chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === CONTEXT_MENU_ID && info.selectionText) {
    const settings = await Storage.getSettings();
    if (!settings.apiKey) {
      chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TOAST', message: 'Please set your API key in settings', level: 'error' });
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

  if (message.type === 'GET_STYLE_PROFILE') {
    Storage.getStyleProfile().then((profile) => sendResponse(profile));
    return true;
  }

  if (message.type === 'GET_QUEUE') {
    Queue.getAll().then((items) => sendResponse(items));
    return true;
  }

  if (message.type === 'GET_QUEUE_STATS') {
    Queue.getStats().then((stats) => sendResponse(stats));
    return true;
  }

  if (message.type === 'APPROVE_QUEUE') {
    Queue.approve(message.id, message.reply)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'SKIP_QUEUE') {
    Queue.skip(message.id)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'DELETE_QUEUE') {
    Queue.remove(message.id)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'CLEAR_QUEUE') {
    Queue.clear()
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'ADD_TO_QUEUE') {
    Queue.add(message.item)
      .then((item) => sendResponse({ success: true, data: item }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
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

  if (message.type === 'GET_REPLY_TARGETS') {
    getReplyTargets()
      .then((targets) => sendResponse(targets))
      .catch(() => sendResponse(null));
    return true;
  }

  if (message.type === 'UPDATE_REPLY_TARGET') {
    updateReplyTarget(message.targetId, message.status, message.reply)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'ANALYZE_TIMELINE') {
    handleTimelineAnalysis(message.tweets)
      .then((result) => sendResponse({ success: true, data: result }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'FETCH_AUTO_REPLY') {
    fetchAutoReply(message.tweetText, message.author, message.label)
      .then((result) => sendResponse({ success: true, data: result }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function handleGenerate(message) {
  const settings = await Storage.getSettings();
  if (!settings.apiKey) throw new Error('API key not set');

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
    case 'thread':
      userPrompt = Prompt.buildThreadPrompt(message.topic, styleText, message.tweetCount);
      break;
    case 'reply':
      userPrompt = Prompt.buildReplyPrompt(message.tweetText, message.author, message.tone, message.context);
      break;
    case 'multi_reply':
      userPrompt = Prompt.buildMultiReplyPrompt(message.tweetText, message.author, message.context);
      break;
    case 'ai_reply':
      userPrompt = Prompt.buildAIReplyPrompt(message.tweetText, message.author, message.label, message.context);
      break;
    case 'rewrite':
      userPrompt = Prompt.buildRewritePrompt(message.text, message.instruction);
      break;
    case 'daily_posts':
      userPrompt = Prompt.buildDailyPostPrompt(message.niche, message.recentNews, styleProfile);
      break;
    case 'style_analysis':
      userPrompt = Prompt.buildStyleAnalysisPrompt(message.tweets);
      break;
    default:
      userPrompt = message.prompt || message.topic;
  }

  return AI.generate(settings, systemPrompt, userPrompt);
}

async function handleTimelineAnalysis(tweets) {
  const settings = await Storage.getSettings();
  if (!settings.apiKey) throw new Error('API key not set');

  const systemPrompt = Prompt.getSystemPrompt(settings.systemPrompt);
  const userPrompt = Prompt.buildTimelineAnalysisPrompt(tweets);

  return AI.generate(settings, systemPrompt, userPrompt);
}

async function fetchAutoReply(tweetText, author, label) {
  const response = await fetch('http://localhost/auto_reply.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tweetText, author, label })
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.error || 'Failed to fetch reply');
  }

  return data;
}

async function getPostSchedule() {
  try {
    const { postSchedule } = await Storage.get('postSchedule');
    if (postSchedule) return postSchedule;

    const response = await fetch(chrome.runtime.getURL('assets/post-schedule.json'));
    const schedule = await response.json();
    await Storage.set({ postSchedule: schedule });
    return schedule;
  } catch {
    return null;
  }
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

async function getReplyTargets() {
  try {
    const { replyTargets } = await Storage.get('replyTargets');
    if (replyTargets) return replyTargets;

    const response = await fetch(chrome.runtime.getURL('assets/reply-targets.json'));
    const targets = await response.json();
    await Storage.set({ replyTargets: targets });
    return targets;
  } catch {
    return null;
  }
}

async function updateReplyTarget(targetId, status, reply) {
  const { replyTargets } = await Storage.get('replyTargets');
  const data = replyTargets || { replyTargets: [] };

  const target = data.replyTargets.find(t => t.id === targetId);
  if (target) {
    target.status = status;
    target.reply = reply;
    target.repliedAt = Date.now();
    await Storage.set({ replyTargets: data });
  }
}

chrome.commands?.onCommand.addListener(async (command, tab) => {
  if (!tab?.id) return;

  const actionMap = {
    'generate-post': 'OPEN_GENERATE',
    'generate-reply': 'OPEN_REPLY',
    'generate-thread': 'OPEN_THREAD',
    'analyze-timeline': 'ANALYZE_TIMELINE'
  };

  const action = actionMap[command];
  if (action) {
    chrome.tabs.sendMessage(tab.id, { type: action });
  }
});
