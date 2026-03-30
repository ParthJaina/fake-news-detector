// ============================================================
// FakeShield – Popup Script
// ============================================================

const $ = id => document.getElementById(id);

// ── State ──────────────────────────────────────────────────
let currentTabId = null;
let isScanning   = false;
let hasResults   = false;

// ── Elements ────────────────────────────────────────────────
const scanBtn         = $('scanBtn');
const clearBtn        = $('clearBtn');
const idleState       = $('idleState');
const scanningState   = $('scanningState');
const resultsState    = $('resultsState');
const statusDot       = $('statusDot');
const domainBanner    = $('domainBanner');
const domainNameEl    = $('domainName');
const ringFill        = $('ringFill');
const scoreNumber     = $('scoreNumber');
const scoreLabel      = $('scoreLabel');
const verdictTitle    = $('verdictTitle');
const verdictSub      = $('verdictSub');
const statTotal       = $('statTotal');
const statHigh        = $('statHigh');
const statMedium      = $('statMedium');
const statLow         = $('statLow');
const toggleHighlights= $('toggleHighlights');
const snippetSection  = $('snippetSection');
const snippetList     = $('snippetList');

// ── Init ────────────────────────────────────────────────────
async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  currentTabId = tab.id;

  // Check if page was already scanned
  chrome.runtime.sendMessage({ type: 'GET_RESULTS', tabId: currentTabId }, (res) => {
    if (res && res.scanned && res.results) {
      showResults(res.results);
    } else {
      // Ask content script directly
      chrome.tabs.sendMessage(currentTabId, { type: 'GET_STATUS' }, (res) => {
        if (chrome.runtime.lastError) return; // content script not yet loaded
        if (res && res.isScanned && res.results) {
          showResults(res.results);
        }
      });
    }
  });
}

// ── Scan ────────────────────────────────────────────────────
async function startScan() {
  if (isScanning || !currentTabId) return;
  isScanning = true;

  scanBtn.disabled = true;
  showState('scanning');
  statusDot.className = 'status-dot scanning';

  // Small delay so animation shows
  await delay(400);

  chrome.tabs.sendMessage(currentTabId, { type: 'SCAN_PAGE' }, (response) => {
    isScanning = false;
    scanBtn.disabled = false;

    if (chrome.runtime.lastError || !response) {
      showError();
      return;
    }

    showResults(response.results);
  });
}

// ── Clear ────────────────────────────────────────────────────
function clearScan() {
  chrome.tabs.sendMessage(currentTabId, { type: 'CLEAR_HIGHLIGHTS' }, () => {
    hasResults = false;
    showState('idle');
    statusDot.className = 'status-dot';
    clearBtn.style.display = 'none';
    scanBtn.textContent = '';
    scanBtn.innerHTML = '<span class="btn-icon">🔍</span><span>Scan This Page</span>';
    domainBanner.style.display = 'none';
    snippetSection.style.display = 'none';
  });
}

// ── Show Results ─────────────────────────────────────────────
function showResults(results) {
  if (!results) { showError(); return; }

  hasResults = true;
  showState('results');
  statusDot.className = 'status-dot done';

  // Domain warning
  if (results.domain?.suspicious) {
    domainBanner.style.display = 'flex';
    domainNameEl.textContent = results.domain.host + ' is a flagged source.';
  }

  // Compute overall risk score
  const total    = results.flaggedElements || 0;
  const high     = results.highRisk || 0;
  const medium   = results.mediumRisk || 0;
  const low      = results.lowRisk || 0;
  const checked  = results.totalElements || 0;

  // Score: weighted (high=100, medium=60, low=30) per flagged / total
  let rawScore = 0;
  if (checked > 0) {
    rawScore = Math.min(100, Math.round(((high * 100 + medium * 60 + low * 30) / Math.max(checked, 1)) * 1.5));
  }
  if (results.domain?.suspicious) rawScore = Math.min(100, rawScore + 25);

  const { ringColor, label, vTitle, vSub } = classify(rawScore, high, medium, low);

  // Animate ring
  animateRing(rawScore, ringColor);
  scoreLabel.textContent = label;
  verdictTitle.textContent = vTitle;
  verdictSub.textContent   = vSub;

  // Animate counters
  animateCount(statTotal,  checked);
  animateCount(statHigh,   high);
  animateCount(statMedium, medium);
  animateCount(statLow,    low);

  // Snippets
  if (results.highlights && results.highlights.length > 0) {
    snippetSection.style.display = 'block';
    snippetList.innerHTML = '';
    results.highlights.slice(0, 8).forEach(h => {
      const item = document.createElement('div');
      item.className = `snippet-item ${h.risk}`;
      item.innerHTML = `
        <span class="snippet-dot"></span>
        <span class="snippet-text" title="${escapeHtml(h.text)}">${escapeHtml(h.text)}</span>
      `;
      snippetList.appendChild(item);
    });
  }

  // Show clear button
  clearBtn.style.display = 'flex';
  scanBtn.innerHTML = '<span class="btn-icon">🔄</span><span>Re-scan</span>';
}

// ── Classify score ───────────────────────────────────────────
function classify(score, high, medium, low) {
  if (score >= 60 || high >= 2) return {
    ringColor: '#ef4444',
    label: 'Risky',
    vTitle: '⚠️ Likely Fake News',
    vSub: `${high} high-risk item${high !== 1 ? 's' : ''} found. Verify before sharing.`
  };
  if (score >= 30 || medium >= 2) return {
    ringColor: '#f59e0b',
    label: 'Caution',
    vTitle: '🔍 Suspicious Content',
    vSub: 'Some content may be misleading. Cross-check with trusted sources.'
  };
  if (score > 0 || low >= 1) return {
    ringColor: '#6366f1',
    label: 'Watch',
    vTitle: '💡 Possible Clickbait',
    vSub: 'Minor sensationalism detected. Read critically.'
  };
  return {
    ringColor: '#22c55e',
    label: 'Safe',
    vTitle: '✅ Page Looks Clean',
    vSub: 'No significant fake news patterns found on this page.'
  };
}

// ── Animate SVG ring ─────────────────────────────────────────
function animateRing(score, color) {
  const circumference = 251.2;
  const offset = circumference - (score / 100) * circumference;

  ringFill.style.stroke = color;
  ringFill.style.strokeDashoffset = circumference; // reset

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ringFill.style.strokeDashoffset = offset;
    });
  });

  // Animate number
  let start = 0;
  const step = score / 30;
  const interval = setInterval(() => {
    start = Math.min(start + step, score);
    scoreNumber.textContent = Math.round(start);
    if (start >= score) clearInterval(interval);
  }, 20);
}

// ── Animate counter ──────────────────────────────────────────
function animateCount(el, target) {
  let val = 0;
  const step = Math.max(1, Math.ceil(target / 20));
  const iv = setInterval(() => {
    val = Math.min(val + step, target);
    el.textContent = val;
    if (val >= target) clearInterval(iv);
  }, 30);
}

// ── Show error ───────────────────────────────────────────────
function showError() {
  showState('idle');
  statusDot.className = 'status-dot';
  verdictSub.textContent = 'Could not scan. Try refreshing the page.';
}

// ── Show state ───────────────────────────────────────────────
function showState(s) {
  idleState.style.display     = s === 'idle'     ? 'block' : 'none';
  scanningState.style.display = s === 'scanning' ? 'block' : 'none';
  resultsState.style.display  = s === 'results'  ? 'block' : 'none';
}

// ── Toggle highlights ─────────────────────────────────────────
toggleHighlights.addEventListener('change', () => {
  chrome.tabs.sendMessage(currentTabId, {
    type: 'TOGGLE_HIGHLIGHTS',
    visible: toggleHighlights.checked
  });
});

// ── Helpers ──────────────────────────────────────────────────
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Events ──────────────────────────────────────────────────
scanBtn.addEventListener('click',  startScan);
clearBtn.addEventListener('click', clearScan);

// ── Boot ──────────────────────────────────────────────────────
init();
