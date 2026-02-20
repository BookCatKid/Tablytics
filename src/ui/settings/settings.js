import * as storage from '../../modules/storage.js';

document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadSettings();
  setupEventListeners();
}

async function loadSettings() {
  const settings = await storage.getSettings();

  document.getElementById('trackingEnabled').checked = settings.trackingEnabled;
  document.getElementById('structuralTracking').checked = settings.structuralTracking;
  document.getElementById('maxNodeLimit').value = settings.maxNodeLimit || 10000;
  document.getElementById('retentionDays').value = settings.retentionDays || 90;

  renderIgnoredDomains(settings.ignoredDomains || []);
}

function setupEventListeners() {
  document.getElementById('trackingEnabled').addEventListener('change', async (e) => {
    await storage.updateSettings({ trackingEnabled: e.target.checked });
  });

  document.getElementById('structuralTracking').addEventListener('change', async (e) => {
    await storage.updateSettings({ structuralTracking: e.target.checked });
  });

  document.getElementById('maxNodeLimit').addEventListener('change', async (e) => {
    const value = parseInt(e.target.value, 10);
    if (value >= 1000 && value <= 50000) {
      await storage.updateSettings({ maxNodeLimit: value });
    }
  });

  document.getElementById('retentionDays').addEventListener('change', async (e) => {
    const value = parseInt(e.target.value, 10);
    if (value >= 7 && value <= 365) {
      await storage.updateSettings({ retentionDays: value });
    }
  });

  document.getElementById('addDomainBtn').addEventListener('click', addIgnoredDomain);
  document.getElementById('newDomain').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addIgnoredDomain();
  });

  document.getElementById('exportBtn').addEventListener('click', exportData);
  document.getElementById('importBtn').addEventListener('click', () => {
    document.getElementById('importFile').click();
  });
  document.getElementById('importFile').addEventListener('change', importData);
  document.getElementById('clearBtn').addEventListener('click', clearData);
}

function renderIgnoredDomains(domains) {
  const list = document.getElementById('ignoredDomains');

  if (domains.length === 0) {
    list.innerHTML = '<li class="empty-state">No domains ignored</li>';
    return;
  }

  list.innerHTML = domains.map(domain => `
    <li class="domain-item">
      <span class="domain-name">${domain}</span>
      <button class="domain-remove" data-domain="${domain}">Remove</button>
    </li>
  `).join('');

  list.querySelectorAll('.domain-remove').forEach(btn => {
    btn.addEventListener('click', () => removeIgnoredDomain(btn.dataset.domain));
  });
}

async function addIgnoredDomain() {
  const input = document.getElementById('newDomain');
  const domain = input.value.trim().toLowerCase();

  if (!domain) return;

  const settings = await storage.getSettings();
  const ignoredDomains = settings.ignoredDomains || [];

  if (!ignoredDomains.includes(domain)) {
    ignoredDomains.push(domain);
    await storage.updateSettings({ ignoredDomains });
    renderIgnoredDomains(ignoredDomains);
  }

  input.value = '';
}

async function removeIgnoredDomain(domain) {
  const settings = await storage.getSettings();
  const ignoredDomains = (settings.ignoredDomains || []).filter(d => d !== domain);

  await storage.updateSettings({ ignoredDomains });
  renderIgnoredDomains(ignoredDomains);
}

async function exportData() {
  const data = await storage.exportData();
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `tablytics-export-${new Date().toISOString().split('T')[0]}.json`;
  a.click();

  URL.revokeObjectURL(url);
}

async function importData(e) {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const success = await storage.importData(text);

    if (success) {
      await loadSettings();
      alert('Data imported successfully!');
    } else {
      alert('Failed to import data. Invalid format.');
    }
  } catch (err) {
    alert('Failed to import data.');
  }

  e.target.value = '';
}

async function clearData() {
  if (!confirm('Are you sure you want to clear all data? This cannot be undone.')) {
    return;
  }

  await storage.clearData();
  await loadSettings();
  alert('All data cleared.');
}
