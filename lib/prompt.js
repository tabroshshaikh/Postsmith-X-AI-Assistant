const DEFAULT_SYSTEM_PROMPT = `You are an experienced SaaS founder, software engineer, and technical writer.
Write engaging posts for X (Twitter).
Avoid clichés and generic advice.
Avoid hashtags unless specifically requested.
Sound authentic and human - never sound like AI.
Keep posts concise and impactful.
Use concrete examples over abstract statements.
Don't start tweets with "I" unless it's a personal story.
Make every word count.`;

const Prompt = {
  getSystemPrompt(custom) {
    return custom || DEFAULT_SYSTEM_PROMPT;
  },

  buildTweetPrompt(topic, style, extra) {
    let prompt = `Write a single tweet about: ${topic}\n\n`;
    prompt += `Rules:\n`;
    prompt += `- Maximum 280 characters\n`;
    prompt += `- No hashtags unless requested\n`;
    prompt += `- No emojis unless it fits naturally\n`;
    prompt += `- Sound authentic, not robotic\n`;
    prompt += `- Make it engaging and shareable\n`;

    if (style) {
      prompt += `\nWriting style: ${style}\n`;
    }
    if (extra) {
      prompt += `\nAdditional context: ${extra}\n`;
    }

    return prompt;
  },

  buildTweetVariations(topic, style, extra) {
    let prompt = `Write 3 different tweet variations about: ${topic}\n\n`;
    prompt += `Rules:\n`;
    prompt += `- Each tweet must be under 280 characters\n`;
    prompt += `- No hashtags unless requested\n`;
    prompt += `- Make each variation distinctly different in angle or tone\n`;
    prompt += `- Sound authentic and human\n`;
    prompt += `- Format: Return each tweet on a new line, separated by "---"\n`;

    if (style) {
      prompt += `\nWriting style: ${style}\n`;
    }
    if (extra) {
      prompt += `\nAdditional context: ${extra}\n`;
    }

    return prompt;
  },

  buildThreadPrompt(topic, style, tweetCount) {
    let prompt = `Create a thread of ${tweetCount || '5-10'} tweets about: ${topic}\n\n`;
    prompt += `Rules:\n`;
    prompt += `- First tweet must be a strong hook\n`;
    prompt += `- Each tweet under 280 characters\n`;
    prompt += `- Number each tweet (1/, 2/, etc.)\n`;
    prompt += `- Build logically - each tweet should flow to the next\n`;
    prompt += `- End with a strong conclusion or CTA\n`;
    prompt += `- No hashtags unless requested\n`;
    prompt += `- Sound authentic\n`;
    prompt += `- Format: Return each tweet separated by "---"\n`;

    if (style) {
      prompt += `\nWriting style: ${style}\n`;
    }

    return prompt;
  },

  buildReplyPrompt(tweetText, author, tone, context) {
    let prompt = `Generate a reply to this tweet:\n\n`;
    prompt += `Tweet: "${tweetText}"\n`;
    if (author) prompt += `Author: @${author}\n`;
    if (context) prompt += `Context: ${context}\n`;

    prompt += `\nTone: ${tone || 'professional'}\n`;
    prompt += `\nRules:\n`;
    prompt += `- Keep under 280 characters\n`;
    prompt += `- Be relevant to the original tweet\n`;
    prompt += `- Add value, don't just agree\n`;
    prompt += `- Sound natural and human\n`;
    prompt += `- Don't be generic\n`;

    return prompt;
  },

  buildMultiReplyPrompt(tweetText, author, context) {
    let prompt = `Generate 5 different reply options for this tweet:\n\n`;
    prompt += `Tweet: "${tweetText}"\n`;
    if (author) prompt += `Author: @${author}\n`;
    if (context) prompt += `Context: ${context}\n`;

    prompt += `\nProvide replies in these tones:\n`;
    prompt += `1. Professional - insightful and knowledgeable\n`;
    prompt += `2. Funny - witty and humorous\n`;
    prompt += `3. Technical - deep technical insight\n`;
    prompt += `4. Agree - genuine agreement with added value\n`;
    prompt += `5. Question - thoughtful follow-up question\n`;

    prompt += `\nRules:\n`;
    prompt += `- Each reply under 280 characters\n`;
    prompt += `- Separate each reply with "---"\n`;
    prompt += `- Prefix each with the tone label\n`;
    prompt += `- Be relevant and add value\n`;

    return prompt;
  },

  buildRewritePrompt(text, instruction) {
    let prompt = `Rewrite this tweet:\n\n"${text}"\n\n`;
    prompt += `Instruction: ${instruction}\n\n`;
    prompt += `Rules:\n`;
    prompt += `- Keep under 280 characters\n`;
    prompt += `- Maintain the core message\n`;
    prompt += `- Sound natural and human\n`;
    prompt += `- Only return the rewritten tweet\n`;

    return prompt;
  },

  buildTimelineAnalysisPrompt(tweets) {
    let prompt = `Analyze these tweets from my timeline and provide insights:\n\n`;
    prompt += `Tweets:\n`;
    tweets.forEach((t, i) => {
      prompt += `${i + 1}. @${t.author}: "${t.text}" (Likes: ${t.likes}, Retweets: ${t.retweets})\n`;
    });

    prompt += `\nProvide:\n`;
    prompt += `1. Top trends (group by topic)\n`;
    prompt += `2. Interesting discussions worth joining\n`;
    prompt += `3. People to engage with (with reasons)\n`;
    prompt += `4. Tweets worth replying to (with suggested angle)\n`;
    prompt += `5. Content gap opportunities\n`;

    return prompt;
  },

  buildStyleAnalysisPrompt(tweets) {
    let prompt = `Analyze these tweets to extract my writing style:\n\n`;
    prompt += `Tweets:\n`;
    tweets.forEach((t, i) => {
      prompt += `${i + 1}. "${t}"\n`;
    });

    prompt += `\nExtract and return as JSON:\n`;
    prompt += `{\n`;
    prompt += `  "tone": "description of overall tone",\n`;
    prompt += `  "vocabulary": "description of vocabulary level",\n`;
    prompt += `  "emojiUsage": "how often emojis are used",\n`;
    prompt += `  "avgSentenceLength": "average sentence length",\n`;
    prompt += `  "humorLevel": "low/medium/high",\n`;
    prompt += `  "technicalDepth": "low/medium/high",\n`;
    prompt += `  "commonPatterns": ["list of patterns"],\n`;
    prompt += `  "avoidPatterns": ["things to avoid"],\n`;
    prompt += `  "sampleVoice": "a example tweet in this style"\n`;
    prompt += `}\n`;

    return prompt;
  },

  buildAIReplyPrompt(tweetText, author, label, context) {
    let prompt = `Generate a single reply to this tweet:\n\n`;
    prompt += `Tweet: "${tweetText}"\n`;
    if (author) prompt += `Author: @${author}\n`;
    if (context) prompt += `Context: ${context}\n`;

    prompt += `\nReply type: ${label}\n`;

    const labelGuides = {
      'Ask Question': 'Ask a curious, thoughtful follow-up question that shows genuine interest.',
      'Give Suggestion': 'Offer a helpful tip, idea, or suggestion related to the tweet.',
      'Agree & Support': 'Show genuine agreement and add your own value or perspective.',
      'Add Insight': 'Share relevant knowledge or insight that deepen the conversation.',
      'Humorous': 'Be witty, fun, and humorous while staying relevant.',
      'Professional': 'Sound expert, knowledgeable, and professional.',
      'Share Experience': 'Share a related personal story or experience.',
      'Counter Point': 'Offer a respectful counter-argument or different perspective.',
      'Thank & Appreciate': 'Show genuine gratitude or appreciation.',
      'Custom': 'Write a natural, engaging reply in your own style.'
    };

    if (labelGuides[label]) {
      prompt += `\nStyle guide: ${labelGuides[label]}\n`;
    }

    prompt += `\nRules:\n`;
    prompt += `- Keep under 280 characters\n`;
    prompt += `- Be relevant to the original tweet\n`;
    prompt += `- Add value, don't just agree\n`;
    prompt += `- Sound natural and human\n`;
    prompt += `- Don't be generic\n`;
    prompt += `- Only return the reply text, nothing else\n`;

    return prompt;
  },

  buildDailyPostPrompt(niche, recentNews, styleProfile) {
    let prompt = `Generate 3 tweet ideas for today:\n\n`;
    prompt += `Niche: ${niche || 'SaaS, AI, Startups'}\n`;

    if (recentNews) {
      prompt += `Recent news/trends: ${recentNews}\n`;
    }
    if (styleProfile) {
      prompt += `My style: ${JSON.stringify(styleProfile)}\n`;
    }

    prompt += `\nGenerate:\n`;
    prompt += `1. Morning post (inspiring or thought-provoking)\n`;
    prompt += `2. Afternoon post (educational or insightful)\n`;
    prompt += `3. Evening post (personal or reflective)\n`;

    prompt += `\nRules:\n`;
    prompt += `- Each under 280 characters\n`;
    prompt += `- Vary the topics\n`;
    prompt += `- Sound authentic\n`;
    prompt += `- Separate with "---"\n`;

    return prompt;
  }
};

if (typeof module !== 'undefined') module.exports = Prompt;
