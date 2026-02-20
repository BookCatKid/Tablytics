import { getDomain, isValidUrl } from '../src/utils/url.js';
import * as storage from '../src/modules/storage.js';

const state = {
  activeTabId: null,
  activeStartTime: null,
  activeDomain: null
};

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (!tab.url || !isValidUrl(tab.url)) return;

    await handleTabSwitch(tab);
  } catch (e) {
    console.warn('Tab activation error:', e);
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  if (!tab.url || !isValidUrl(tab.url)) return;

  try {
    await recordVisit(tab);
  } catch (e) {
    console.warn('Tab update error:', e);
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (tabId === state.activeTabId) {
    await endCurrentSession();
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    await endCurrentSession();
    return;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, windowId });
    if (tab && isValidUrl(tab.url)) {
      await handleTabSwitch(tab);
    }
  } catch (e) {
    console.warn('Window focus error:', e);
  }
});

async function handleTabSwitch(tab) {
  const domain = getDomain(tab.url);
  if (!domain) return;

  await endCurrentSession();

  state.activeTabId = tab.id;
  state.activeStartTime = Date.now();
  state.activeDomain = domain;
}

async function endCurrentSession() {
  if (!state.activeDomain || !state.activeStartTime) return;

  const duration = Date.now() - state.activeStartTime;

  try {
    await storage.updateTimeSpent(state.activeDomain, duration);
  } catch (e) {
    console.warn('Session end error:', e);
  }

  state.activeTabId = null;
  state.activeStartTime = null;
  state.activeDomain = null;
}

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
