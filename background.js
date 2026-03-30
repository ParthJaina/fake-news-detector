// Background service worker for FakeShield

// Track scan state per tab
const tabStates = {};

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    // Reset state on new page load
    tabStates[tabId] = { scanned: false, results: null };
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  delete tabStates[tabId];
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SAVE_RESULTS') {
    const tabId = sender.tab?.id || message.tabId;
    tabStates[tabId] = { scanned: true, results: message.results };
    sendResponse({ success: true });
  }

  if (message.type === 'GET_RESULTS') {
    const state = tabStates[message.tabId] || { scanned: false, results: null };
    sendResponse(state);
  }

  return true;
});
