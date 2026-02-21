import { getDomain, isValidUrl } from '../src/utils/url.js';
import * as storage from '../src/modules/storage.js';

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  if (!tab.url || !isValidUrl(tab.url)) return;

  try {
    await recordVisit(tab);
  } catch (e) {
    console.warn('Tab update error:', e);
  }
});

async function recordVisit(tab) {
  const domain = getDomain(tab.url);
  if (!domain) return;

  const title = tab.title || 'Untitled';

  try {
    await storage.recordVisit(domain, title, tab.favIconUrl);
  } catch (e) {
    console.warn('Visit record error:', e);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'STRUCTURAL_DATA') {
    handleStructuralData(message.payload, sender);
  }
  return false;
});

async function handleStructuralData(data, sender) {
  const domain = getDomain(sender.tab?.url);
  if (!domain) return;

  try {
    await storage.recordStructuralData(domain, data);
  } catch (e) {
    console.warn('Structural data error:', e);
  }
}

chrome.alarms.create('cleanup', { periodInMinutes: 60 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'cleanup') {
    await storage.cleanup();
  }
});

console.log('Tablytics service worker initialized');
