const Queue = {
  QUEUE_KEY: 'replyQueue',

  async getAll() {
    const data = await Storage.get(this.QUEUE_KEY);
    return data[this.QUEUE_KEY] || [];
  },

  async add(item) {
    const queue = await this.getAll();
    const newItem = {
      id: Utils.generateId(),
      tweetText: item.tweetText,
      tweetAuthor: item.tweetAuthor,
      tweetUrl: item.tweetUrl,
      suggestedReply: item.suggestedReply,
      tone: item.tone,
      status: 'pending',
      createdAt: Date.now()
    };
    queue.push(newItem);
    await Storage.set({ [this.QUEUE_KEY]: queue });
    return newItem;
  },

  async update(id, updates) {
    const queue = await this.getAll();
    const idx = queue.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    queue[idx] = { ...queue[idx], ...updates };
    await Storage.set({ [this.QUEUE_KEY]: queue });
    return queue[idx];
  },

  async approve(id, editedReply) {
    return this.update(id, {
      status: 'approved',
      finalReply: editedReply,
      approvedAt: Date.now()
    });
  },

  async skip(id) {
    return this.update(id, { status: 'skipped' });
  },

  async remove(id) {
    const queue = await this.getAll();
    const filtered = queue.filter((item) => item.id !== id);
    await Storage.set({ [this.QUEUE_KEY]: filtered });
  },

  async clear() {
    await Storage.set({ [this.QUEUE_KEY]: [] });
  },

  async getPending() {
    const queue = await this.getAll();
    return queue.filter((item) => item.status === 'pending');
  },

  async getStats() {
    const queue = await this.getAll();
    return {
      total: queue.length,
      pending: queue.filter((i) => i.status === 'pending').length,
      approved: queue.filter((i) => i.status === 'approved').length,
      skipped: queue.filter((i) => i.status === 'skipped').length
    };
  }
};

if (typeof module !== 'undefined') module.exports = Queue;
