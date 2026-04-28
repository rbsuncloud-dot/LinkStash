'use strict';

importScripts('storage/tags.js', 'storage/storage.js');

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'open-triage', title: 'Open In-tray',    contexts: ['action'] });
  chrome.contextMenus.create({ id: 'open-browse', title: 'Browse Stash',    contexts: ['action'] });
  chrome.contextMenus.create({ id: 'open-watch',   title: 'Watch Later',     contexts: ['action'] });
  chrome.contextMenus.create({ id: 'open-actions', title: 'Actions',         contexts: ['action'] });
});

chrome.contextMenus.onClicked.addListener((info) => {
  const pages = {
    'open-triage': 'pages/triage.html',
    'open-browse': 'pages/browse.html',
    'open-watch':    'pages/watch.html',
    'open-actions':  'pages/actions.html',
  };
  if (pages[info.menuItemId]) {
    chrome.tabs.create({ url: chrome.runtime.getURL(pages[info.menuItemId]) });
  }
});

chrome.action.onClicked.addListener((tab) => {
  handleCapture(tab.windowId).catch(console.error);
});

async function handleCapture(windowId) {
  const tabs = await chrome.tabs.query({ windowId });

  const capturable = tabs.filter(
    t => t.url && (t.url.startsWith('http://') || t.url.startsWith('https://'))
  );

  const { saved, skipped } = capturable.length > 0
    ? await Storage.addToInTray(capturable)
    : { saved: 0, skipped: 0 };

  const params = new URLSearchParams({ saved, skipped, total: capturable.length });
  await chrome.tabs.create({
    windowId,
    url: chrome.runtime.getURL(`pages/triage.html?${params}`),
  });

  if (capturable.length > 0) {
    await chrome.tabs.remove(capturable.map(t => t.id));
  }
}
