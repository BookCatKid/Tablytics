import * as storage from '../../modules/storage.js';

let charts = {};

document.addEventListener('DOMContentLoaded', init);

async function init() {
  setupTabs();
  await loadAllData();
}

function switchTab(tabId) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-tab="${tabId}"]`)?.classList.add('active');

  document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
  document.getElementById(tabId)?.classList.add('active');

  history.replaceState(null, '', `#${tabId}`);
}

function setupTabs() {
  const hash = window.location.hash.slice(1);
  const validTabs = ['overview', 'domains', 'developer'];
  const initialTab = validTabs.includes(hash) ? hash : 'overview';

  switchTab(initialTab);

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('domainSearch').addEventListener('input', (e) => {
    filterDomains(e.target.value);
  });
}

async function loadAllData() {
  const stats = await storage.getStats();
  const htmlTags = await storage.get('htmlTags');
  const imageStats = await storage.get('imageStats');
  const domComplexity = await storage.get('domComplexity');
  const techStack = await storage.get('techStack');

  displayOverviewStats(stats);
  displayTopDomains(stats);
  displayDomainTable(stats);

  displayDevStats(htmlTags, domComplexity, techStack, imageStats);
  displayTagsChart(htmlTags);
  displayTechChart(techStack);
  displayImageChart(imageStats);
  displayComplexityList(domComplexity);
}

function displayOverviewStats(stats) {
  const totalSites = Object.keys(stats).length;
  document.getElementById('totalSites').textContent = totalSites;
}

function displayTopDomains(stats) {
  const list = document.getElementById('topDomains');

  const sorted = Object.entries(stats)
    .sort((a, b) => (b[1].visits || 0) - (a[1].visits || 0))
    .slice(0, 5);

  if (sorted.length === 0) {
    list.innerHTML = '<li class="empty-state"><p>No data yet</p></li>';
    return;
  }

  list.innerHTML = sorted.map(([domain, data], i) => `
    <li class="top-item">
      <span class="top-rank">${i + 1}</span>
      <span class="top-domain">${domain}</span>
      <span class="top-value">${data.visits || 0} visits</span>
    </li>
  `).join('');
}

function displayDomainTable(stats) {
  const tbody = document.getElementById('domainTable');

  const sorted = Object.entries(stats)
    .sort((a, b) => (b[1].lastVisit || 0) - (a[1].lastVisit || 0));

  if (sorted.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No domains tracked yet</td></tr>';
    return;
  }

  tbody.innerHTML = sorted.map(([domain, data]) => `
    <tr>
      <td>${domain}</td>
      <td>${data.visits || 0}</td>
      <td>${formatDate(data.lastVisit)}</td>
    </tr>
  `).join('');
}

function filterDomains(query) {
  const rows = document.querySelectorAll('#domainTable tr');
  const q = query.toLowerCase();

  rows.forEach(row => {
    const domain = row.querySelector('td')?.textContent.toLowerCase() || '';
    row.style.display = domain.includes(q) ? '' : 'none';
  });
}

function displayDevStats(htmlTags, domComplexity, techStack, imageStats) {
  const totalTags = Object.values(htmlTags || {}).reduce((a, b) => a + b, 0);
  document.getElementById('totalTags').textContent = totalTags.toLocaleString();

  const avgDepth = domComplexity?.avgMaxDepth || 0;
  document.getElementById('avgDomDepth').textContent = avgDepth || '-';

  const reactCount = techStack?.frameworks?.react || 0;
  const totalFrameworks = Object.values(techStack?.frameworks || {}).reduce((a, b) => a + b, 0);
  const reactPercent = totalFrameworks > 0 ? Math.round((reactCount / totalFrameworks) * 100) : 0;
  document.getElementById('reactSites').textContent = `${reactPercent}%`;

  const topFormat = getTopImageFormat(imageStats);
  document.getElementById('topImageFormat').textContent = topFormat || '-';
}

function displayTagsChart(htmlTags) {
  const ctx = document.getElementById('tagsChart');
  if (!ctx) return;

  const sorted = Object.entries(htmlTags || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  if (sorted.length === 0) {
    ctx.parentElement.innerHTML = '<p class="empty-state">No data yet</p>';
    return;
  }

  const labels = sorted.map(([tag]) => tag);
  const data = sorted.map(([, count]) => count);

  if (charts.tags) charts.tags.destroy();

  charts.tags = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Count',
        data,
        backgroundColor: '#4f46e5',
        borderRadius: 4
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      }
    }
  });
}

function displayTechChart(techStack) {
  const ctx = document.getElementById('techChart');
  if (!ctx) return;

  const frameworks = techStack?.frameworks || {};
  const sorted = Object.entries(frameworks)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  if (sorted.length === 0) {
    ctx.parentElement.innerHTML = '<p class="empty-state">No data yet</p>';
    return;
  }

  const labels = sorted.map(([name]) => name.charAt(0).toUpperCase() + name.slice(1));
  const data = sorted.map(([, count]) => count);

  if (charts.tech) charts.tech.destroy();

  charts.tech = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: [
          '#4f46e5',
          '#7c3aed',
          '#2563eb',
          '#0891b2',
          '#059669',
          '#65a30d'
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right'
        }
      }
    }
  });
}

function displayImageChart(imageStats) {
  const ctx = document.getElementById('imageChart');
  if (!ctx) return;

  const formats = imageStats?.formats || {};
  const sorted = Object.entries(formats)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  if (sorted.length === 0) {
    ctx.parentElement.innerHTML = '<p class="empty-state">No data yet</p>';
    return;
  }

  const labels = sorted.map(([format]) => format.toUpperCase());
  const data = sorted.map(([, count]) => count);

  if (charts.image) charts.image.destroy();

  charts.image = new Chart(ctx, {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: [
          '#4f46e5',
          '#7c3aed',
          '#2563eb',
          '#0891b2',
          '#059669',
          '#65a30d',
          '#d97706',
          '#dc2626'
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right'
        }
      }
    }
  });
}

function displayComplexityList(domComplexity) {
  const list = document.getElementById('complexityList');

  const complexity = domComplexity?.domainComplexity || {};
  const sorted = Object.entries(complexity)
    .sort((a, b) => (b[1].complexityScore || 0) - (a[1].complexityScore || 0))
    .slice(0, 5);

  if (sorted.length === 0) {
    list.innerHTML = '<li class="empty-state"><p>No data yet</p></li>';
    return;
  }

  list.innerHTML = sorted.map(([domain, data]) => `
    <li class="complexity-item">
      <span class="complexity-domain">${domain}</span>
      <span class="complexity-score">${data.complexityScore || 0}</span>
    </li>
  `).join('');
}

function getTopImageFormat(imageStats) {
  const formats = imageStats?.formats || {};
  const sorted = Object.entries(formats).sort((a, b) => b[1] - a[1]);
  return sorted[0]?.[0]?.toUpperCase() || null;
}

function formatDate(timestamp) {
  if (!timestamp) return '-';
  const date = new Date(timestamp);
  return date.toLocaleDateString();
}
