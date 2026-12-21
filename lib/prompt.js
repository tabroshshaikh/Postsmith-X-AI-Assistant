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
    const safeTopic = topic && String(topic).trim() ? topic : 'a general, engaging topic suitable for a broad audience';
    let prompt = `Write a single tweet about: ${safeTopic}\n\n`;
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
    const safeTopic = topic && String(topic).trim() ? topic : 'a general, engaging topic suitable for a broad audience';
    let prompt = `Write exactly 2 different tweet variations about: ${safeTopic}\n\n`;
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





  buildAIReplyPrompt(tweetText, author, label, context, guide, draft) {
    let prompt = draft
      ? `Polish my draft reply to this tweet:\n\n`
      : `Generate a single reply to this tweet:\n\n`;
    prompt += `Tweet: "${tweetText}"\n`;
    if (author) prompt += `Author: @${author}\n`;
    if (context) prompt += `Context: ${context}\n`;
    if (draft) prompt += `\nMy draft reply: "${draft}"\n`;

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

    if (guide) {
      prompt += `\nStyle guide: ${guide}\n`;
    } else if (labelGuides[label]) {
      prompt += `\nStyle guide: ${labelGuides[label]}\n`;
    }

    prompt += `\nRules:\n`;
    prompt += `- Keep under 280 characters\n`;
    prompt += `- Be relevant to the original tweet\n`;
    prompt += `- Add value, don't just agree\n`;
    prompt += `- Sound natural and human\n`;
    prompt += `- Don't be generic\n`;
    if (draft) {
      prompt += `- Keep my draft's intent and voice, just make it polished and sharper\n`;
      prompt += `- Fix grammar, wording and flow; do not change what I'm saying\n`;
    }
    prompt += `- Only return the reply text, nothing else\n`;

    return prompt;
  },
};

if (typeof module !== 'undefined') module.exports = Prompt;

