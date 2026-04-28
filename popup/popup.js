'use strict';

(async () => {
  const [{ windowId }] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.runtime.sendMessage({ action: 'capture', windowId });
  window.close();
})();
