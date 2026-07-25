(() => {
  'use strict';

  if (window.__xaiInjected) return;
  window.__xaiInjected = true;

  const COMMANDS = {
    'Ctrl+Shift+G': 'OPEN_GENERATE',
    'Ctrl+Shift+R': 'OPEN_REPLY',
    'Ctrl+Shift+T': 'OPEN_THREAD',
    'Ctrl+Shift+A': 'ANALYZE_TIMELINE'
  };

  document.addEventListener('keydown', (e) => {
    const key = [
      e.ctrlKey || e.metaKey ? 'Ctrl' : '',
      e.shiftKey ? 'Shift' : '',
      e.key.toUpperCase()
    ].filter(Boolean).join('+');

    if (COMMANDS[key]) {
      e.preventDefault();
      e.stopPropagation();
      window.postMessage({ type: 'XAI_COMMAND', command: COMMANDS[key] }, '*');
    }
  }, true);
})();
