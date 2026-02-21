import * as storage from '../../modules/storage.js';

document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadStats();
  setupEventListeners();
}

function setupEventListeners() {
  document.getElementById('settingsBtn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  document.getElementById('dashboardBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/ui/dashboard/dashboard.html') });
  });
}

async function loadStats() {
  try {
    const stats = await storage.getStats();
    const htmlTags = await storage.get('htmlTags');
    const domComplexity = await storage.get('domComplexity');
    const techStack = await storage.get('techStack');

    displayTodayStats(stats);
    displayTopSites(stats);
    displayDevInsights(htmlTags, domComplexity, techStack);
  } catch (e) {
    console.error('Failed to load stats:', e);
  }
}

function displayTodayStats(stats) {
  let todayDomains = new Set();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  for (const [domain, data] of Object.entries(stats)) {
    if (data.lastVisit >= startOfDay.getTime()) {
      todayDomains.add(domain);
    }
  }

  document.getElementById('sitesToday').textContent = todayDomains.size;
}

function displayTopSites(stats) {
  const list = document.getElementById('topSites');

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const todayStats = Object.entries(stats)
    .filter(([_, data]) => data.lastVisit >= startOfDay.getTime())
    .sort((a, b) => (b[1].visits || 0) - (a[1].visits || 0))
    .slice(0, 3);

  if (todayStats.length === 0) {
    list.innerHTML = `
      <li class="empty-state">
        <p>No sites visited today yet</p>
      </li>
    `;
    return;
  }

  const maxVisits = todayStats[0][1].visits || 1;

  list.innerHTML = todayStats.map(([domain, data]) => {
    const barWidth = Math.round(((data.visits || 0) / maxVisits) * 100);
    return `
      <li class="site-item">
        <span class="site-name">${domain}</span>
        <span class="site-visits">${data.visits || 0} visits</span>
        <div class="site-bar">
          <div class="site-bar-fill" style="width: ${barWidth}%"></div>
        </div>
      </li>
    `;
  }).join('');
}

function displayDevInsights(htmlTags, domComplexity, techStack) {
  const reactCount = techStack?.frameworks?.react || 0;
  const totalFrameworks = Object.values(techStack?.frameworks || {}).reduce((a, b) => a + b, 0);
  const reactPercent = totalFrameworks > 0 ? Math.round((reactCount / totalFrameworks) * 100) : 0;

  document.getElementById('reactPercent').textContent = `${reactPercent}%`;

  const avgDepth = domComplexity?.avgMaxDepth || 0;
  document.getElementById('avgDepth').textContent = avgDepth || '-';

  const topTag = getTopTag(htmlTags);
  document.getElementById('topTag').textContent = topTag || '-';
}

function getTopTag(htmlTags) {
  if (!htmlTags || Object.keys(htmlTags).length === 0) return null;

  const sorted = Object.entries(htmlTags)
    .sort((a, b) => b[1] - a[1]);

  return sorted[0][0];
}
