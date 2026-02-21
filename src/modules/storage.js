const DEFAULT_DATA = {
  stats: {},
  timeData: {
    hourly: {},
    daily: {},
    weekly: {}
  },
  transitions: {},
  htmlTags: {},
  imageStats: {
    formats: {},
    aspectRatios: {},
    commonDimensions: []
  },
  domComplexity: {
    avgNodeCount: 0,
    avgMaxDepth: 0,
    domainComplexity: {}
  },
  techStack: {
    frameworks: {},
    cms: {},
    bundlers: {}
  },
  settings: {
    trackingEnabled: true,
    structuralTracking: true,
    ignoredDomains: [],
    maxNodeLimit: 10000
  }
};

export async function get(key) {
  const data = await chrome.storage.local.get(key);
  return data[key];
}

export async function set(key, value) {
  await chrome.storage.local.set({ [key]: value });
}

export async function getStats() {
  const stats = await get('stats');
  return stats || DEFAULT_DATA.stats;
}

export async function recordVisit(domain, title, favicon) {
  const stats = await getStats();
  const now = Date.now();

  if (!stats[domain]) {
    stats[domain] = {
      visits: 0,
      timeSpent: 0,
      firstVisit: now,
      lastVisit: now,
      titles: {},
      favicon: favicon || null
    };
  }

  stats[domain].visits++;
  stats[domain].lastVisit = now;

  if (title) {
    stats[domain].titles[title] = (stats[domain].titles[title] || 0) + 1;
  }

  if (favicon && !stats[domain].favicon) {
    stats[domain].favicon = favicon;
  }

  await set('stats', stats);
  await updateTimeData();
}

export async function updateTimeSpent(domain, duration) {
  if (duration < 1000) return;

  const stats = await getStats();

  if (!stats[domain]) {
    stats[domain] = {
      visits: 0,
      timeSpent: 0,
      firstVisit: Date.now(),
      lastVisit: Date.now(),
      titles: {},
      favicon: null
    };
  }

  stats[domain].timeSpent += duration;
  await set('stats', stats);
}

async function updateTimeData() {
  const now = new Date();
  const hour = now.getHours();
  const day = now.toISOString().split('T')[0];
  const week = getWeekString(now);

  const timeData = await get('timeData') || DEFAULT_DATA.timeData;

  timeData.hourly[hour] = (timeData.hourly[hour] || 0) + 1;
  timeData.daily[day] = (timeData.daily[day] || 0) + 1;
  timeData.weekly[week] = (timeData.weekly[week] || 0) + 1;

  await set('timeData', timeData);
}

function getWeekString(date) {
  const start = new Date(date.getFullYear(), 0, 1);
  const days = Math.floor((date - start) / 86400000);
  const week = Math.ceil((days + start.getDay() + 1) / 7);
  return `${date.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export async function recordStructuralData(domain, data) {
  if (!data) return;

  await recordHtmlTags(data.tags);
  await recordImageStats(data.images);
  await recordDomComplexity(domain, data);
  await recordTechStack(data.techStack);
}

async function recordHtmlTags(tags) {
  if (!tags) return;

  const htmlTags = await get('htmlTags') || DEFAULT_DATA.htmlTags;

  for (const [tag, count] of Object.entries(tags)) {
    htmlTags[tag] = (htmlTags[tag] || 0) + count;
  }

  await set('htmlTags', htmlTags);
}

async function recordImageStats(images) {
  if (!images) return;

  const imageStats = await get('imageStats') || DEFAULT_DATA.imageStats;

  if (images.formats) {
    for (const [format, count] of Object.entries(images.formats)) {
      imageStats.formats[format] = (imageStats.formats[format] || 0) + count;
    }
  }

  await set('imageStats', imageStats);
}

function recalculateAverages(complexity) {
  const domains = Object.values(complexity.domainComplexity);

  if (domains.length > 0) {
    complexity.avgNodeCount = Math.round(
      domains.reduce((sum, d) => sum + (d.nodeCount || 0), 0) / domains.length
    );
    complexity.avgMaxDepth = Math.round(
      domains.reduce((sum, d) => sum + (d.maxDepth || 0), 0) / domains.length
    );
  }

  return complexity;
}

async function recordDomComplexity(domain, data) {
  if (!data.nodeCount) return;

  const complexity = await get('domComplexity') || DEFAULT_DATA.domComplexity;

  complexity.domainComplexity[domain] = {
    nodeCount: data.nodeCount,
    maxDepth: data.maxDepth,
    scriptCount: data.scriptCount,
    complexityScore: calculateComplexityScore(data)
  };

  recalculateAverages(complexity);
  await set('domComplexity', complexity);
}

function calculateComplexityScore(data) {
  return Math.round(
    (data.nodeCount || 0) * 0.4 +
    (data.scriptCount || 0) * 10 +
    (data.maxDepth || 0) * 5
  );
}

async function recordTechStack(tech) {
  if (!tech) return;

  const techStack = await get('techStack') || DEFAULT_DATA.techStack;

  for (const [key, value] of Object.entries(tech)) {
    if (techStack.frameworks[key] !== undefined) {
      techStack.frameworks[key] += value ? 1 : 0;
    } else if (techStack.cms[key] !== undefined) {
      techStack.cms[key] += value ? 1 : 0;
    }
  }

  await set('techStack', techStack);
}

export async function recalculateDomComplexityAverages() {
  const complexity = await get('domComplexity') || DEFAULT_DATA.domComplexity;
  recalculateAverages(complexity);
  await set('domComplexity', complexity);
  return complexity;
}

export async function getSettings() {
  const settings = await get('settings');
  return settings || DEFAULT_DATA.settings;
}

export async function updateSettings(newSettings) {
  const settings = await getSettings();
  await set('settings', { ...settings, ...newSettings });
}

export async function cleanup() {
  const settings = await getSettings();
  const retentionDays = settings.retentionDays || 90;
  const cutoff = Date.now() - (retentionDays * 24 * 60 * 60 * 1000);

  const stats = await getStats();

  for (const [domain, data] of Object.entries(stats)) {
    if (data.lastVisit < cutoff) {
      delete stats[domain];
    }
  }

  await set('stats', stats);
}

export async function exportData() {
  const data = await chrome.storage.local.get(null);
  return JSON.stringify(data, null, 2);
}

export async function importData(jsonString) {
  try {
    const data = JSON.parse(jsonString);
    await chrome.storage.local.set(data);
    return true;
  } catch {
    return false;
  }
}

export async function clearData() {
  await chrome.storage.local.set(DEFAULT_DATA);
}
