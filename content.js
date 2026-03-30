// ============================================================
// FakeShield Content Script – Fake News Detection Engine
// ============================================================

const FAKE_NEWS_ENGINE = {

  // ── Known fake/unreliable domains ──────────────────────────
  suspiciousDomains: [
    'beforeitsnews.com', 'naturalnews.com', 'infowars.com', 'worldnewsdailyreport.com',
    'thelastlineofdefense.org', 'abcnews.com.co', 'empirenews.net', 'huzlers.com',
    'nationalreport.net', 'newslo.com', 'theonion.com', 'the-onion.com',
    'clickhole.com', 'babylonbee.com', 'realnewsrightnow.com', 'wnd.com',
    'yournewswire.com', 'neonnettle.com', 'newspunch.com', 'zerohedge.com',
    'bigleaguepolitics.com', 'truthfeed.com', 'subjectpolitics.com',
    'conservativedailypost.com', 'liberalsociety.com', 'usapoliticstoday.com',
    'politicot.com', 'usatwentyfour.com', 'ending-the-fed.com',
    'worldpoliticus.com', 'redflagnews.com', 'activistpost.com',
    'mediamass.net', 'satirewire.com', 'thespoof.com', 'waterfordwhispersnews.com'
  ],

  // ── Clickbait / sensationalism patterns ──────────────────────
  clickbaitPatterns: [
    /you won't believe/i,
    /shocking[ly]?/i,
    /they don't want you to know/i,
    /what (the media|they|doctors|scientists) (aren't|don't want you to|won't)/i,
    /secret[s]? (revealed|exposed|uncovered)/i,
    /the truth (about|behind|they)/i,
    /\d+ (things|reasons|ways|facts|secrets).*(will|you|that)/i,
    /miracle (cure|treatment|remedy|solution)/i,
    /doctors (hate|don't want|are hiding)/i,
    /this (one|simple) (trick|hack|secret|method)/i,
    /mainstream media (won't|doesn't|refuses)/i,
    /100% (proven|confirmed|guaranteed|natural)/i,
    /wake up (sheeple|america|people)!/i,
    /the government (is hiding|doesn't want|won't tell)/i,
    /BREAKING[:\s]/i,
    /URGENT[:\s]/i,
    /EXPOSED[:\s!]/i,
    /ALERT[:\s!]/i,
    /MUST (READ|WATCH|SHARE)/i,
    /share before (this is |they |it gets )?deleted/i,
    /censored/i,
    /big pharma/i,
    /globalists?/i,
    /deep state/i,
    /new world order/i,
    /plandemic/i,
    /hoax/i,
    /false flag/i,
    /crisis actor/i,
    /chemtrails/i,
    /depopulation agenda/i,
    /they are poisoning/i,
    /fluoride (is|in)/i,
    /5g (causes|spreading|kills)/i,
    /microchip (vaccine|in)/i,
    /bill gates (plan|wants|microchip)/i,
    /illuminati/i,
  ],

  // ── Emotional manipulation patterns ──────────────────────────
  emotionalManipulation: [
    /\b(outrage|outraged|disgusting|disgraceful|unbelievable)\b/i,
    /\b(terrifying|terrified|horrifying|horrified)\b/i,
    /\bslaughter(ed|ing)?\b/i,
    /\bexterminate|extermination\b/i,
    /end (of|times?)/i,
    /\bapocalypse\b/i,
    /everyone (is|will be|should be) (furious|angry|outraged|scared)/i,
  ],

  // ── Excessive capitalization check ──────────────────────────
  hasExcessiveCaps(text) {
    const words = text.split(/\s+/).filter(w => w.length > 3);
    if (words.length === 0) return false;
    const capsCount = words.filter(w => w === w.toUpperCase() && /[A-Z]/.test(w)).length;
    return capsCount / words.length > 0.35;
  },

  // ── Excessive punctuation check ─────────────────────────────
  hasExcessivePunctuation(text) {
    return /[!?]{2,}/.test(text) || (text.match(/!/g) || []).length > 3;
  },

  // ── Scan a text node ────────────────────────────────────────
  analyzeText(text) {
    const issues = [];
    let score = 0;

    for (const pattern of this.clickbaitPatterns) {
      if (pattern.test(text)) {
        const match = text.match(pattern)?.[0];
        issues.push({ type: 'clickbait', match });
        score += 30;
      }
    }

    for (const pattern of this.emotionalManipulation) {
      if (pattern.test(text)) {
        const match = text.match(pattern)?.[0];
        issues.push({ type: 'emotional', match });
        score += 15;
      }
    }

    if (this.hasExcessiveCaps(text)) {
      issues.push({ type: 'caps', match: 'EXCESSIVE CAPITALIZATION' });
      score += 20;
    }

    if (this.hasExcessivePunctuation(text)) {
      issues.push({ type: 'punctuation', match: 'Excessive exclamation/question marks' });
      score += 10;
    }

    return { score: Math.min(score, 100), issues };
  },

  // ── Classify score ───────────────────────────────────────────
  classify(score) {
    if (score >= 60) return 'high';
    if (score >= 30) return 'medium';
    if (score > 0)  return 'low';
    return 'safe';
  },

  // ── Check domain ─────────────────────────────────────────────
  checkDomain() {
    const host = window.location.hostname.replace(/^www\./, '');
    return this.suspiciousDomains.some(d => host === d || host.endsWith('.' + d));
  },

  // ── Show Domain Alert Banner ──────────────────────────────
  showDomainAlert() {
    if (document.getElementById('fakeshield-domain-alert')) return;
    
    const banner = document.createElement('div');
    banner.id = 'fakeshield-domain-alert';
    banner.innerHTML = `
      <div class="fakeshield-alert-icon">🚨</div>
      <div class="fakeshield-alert-content">
        <strong>FakeShield Warning: Unreliable Source</strong>
        <p>This website (${window.location.hostname}) is flagged as a source of potential misinformation. Proceed with extreme caution.</p>
      </div>
      <button class="fakeshield-alert-close" onclick="this.parentElement.remove()">✕</button>
    `;
    document.body.prepend(banner);
  }
};

// ============================================================
// Scanning + Highlighting
// ============================================================

let scanResults = {
  domain: { suspicious: false, host: '' },
  totalElements: 0,
  flaggedElements: 0,
  highRisk: 0,
  mediumRisk: 0,
  lowRisk: 0,
  highlights: []
};

let isScanned = false;
let highlightsVisible = true;

function getTextElements() {
  const selectors = [
    'h1', 'h2', 'h3', 'h4',
    'p', 'article', 'section',
    '.headline', '.title', '.article-title',
    '[class*="headline"]', '[class*="title"]',
    '[class*="article"]', '[class*="content"]',
    'span[class*="title"]', 'a[class*="title"]'
  ];

  const elements = new Set();
  selectors.forEach(sel => {
    document.querySelectorAll(sel).forEach(el => {
      // Skip tiny elements and our own injected elements
      if (el.textContent.trim().length > 15 && !el.closest('.fakeshield-tooltip') && !el.dataset.fakeshieldProcessed) {
        elements.add(el);
      }
    });
  });
  return [...elements];
}

function wrapHighlight(el, risk, issues) {
  if (el.dataset.fakeshieldProcessed) return null;
  el.dataset.fakeshieldProcessed = 'true';

  const wrapper = document.createElement('div');
  wrapper.className = `fakeshield-highlight fakeshield-${risk}`;
  wrapper.dataset.fakeshieldRisk = risk;

  const badge = document.createElement('span');
  badge.className = `fakeshield-badge fakeshield-badge-${risk}`;
  badge.innerHTML = risk === 'high'
    ? '⚠️ Likely Fake News'
    : risk === 'medium'
    ? '🔍 Suspicious Content'
    : '💡 Possible Clickbait';

  const tooltip = document.createElement('div');
  tooltip.className = 'fakeshield-tooltip';

  const uniqueIssues = [...new Map(issues.map(i => [i.match, i])).values()];
  tooltip.innerHTML = `
    <div class="fakeshield-tooltip-header">
      <strong>FakeShield Analysis</strong>
      <span class="fakeshield-tooltip-risk fakeshield-tooltip-risk-${risk}">
        ${risk === 'high' ? '🔴 High Risk' : risk === 'medium' ? '🟡 Medium Risk' : '🟢 Low Risk'}
      </span>
    </div>
    <ul class="fakeshield-issues">
      ${uniqueIssues.slice(0, 4).map(i => `
        <li class="fakeshield-issue fakeshield-issue-${i.type}">
          ${i.type === 'clickbait' ? '⚡' : i.type === 'emotional' ? '😡' : i.type === 'caps' ? '🔤' : '❗'}
          <span>${i.match || i.type}</span>
        </li>
      `).join('')}
    </ul>
  `;

  el.parentNode.insertBefore(wrapper, el);
  wrapper.appendChild(el);
  wrapper.appendChild(badge);
  wrapper.appendChild(tooltip);

  return wrapper;
}

function scanPage() {
  if (isScanned) return scanResults;

  // Reset
  const newResults = {
    domain: { suspicious: false, host: window.location.hostname },
    totalElements: 0,
    flaggedElements: 0,
    highRisk: 0,
    mediumRisk: 0,
    lowRisk: 0,
    highlights: []
  };

  // Domain check
  newResults.domain.suspicious = FAKE_NEWS_ENGINE.checkDomain();
  if (newResults.domain.suspicious) {
    FAKE_NEWS_ENGINE.showDomainAlert();
  }

  const elements = getTextElements();
  newResults.totalElements = elements.length;

  elements.forEach(el => {
    const text = el.textContent.trim();
    if (text.length < 15) return;

    const { score, issues } = FAKE_NEWS_ENGINE.analyzeText(text);
    const risk = FAKE_NEWS_ENGINE.classify(score);

    if (risk !== 'safe') {
      newResults.flaggedElements++;
      if (risk === 'high') newResults.highRisk++;
      else if (risk === 'medium') newResults.mediumRisk++;
      else newResults.lowRisk++;

      const wrapper = wrapHighlight(el, risk, issues);
      if (wrapper) newResults.highlights.push({ risk, text: text.slice(0, 80) });
    }
  });

  isScanned = true;
  Object.assign(scanResults, newResults);

  // Save to background
  chrome.runtime.sendMessage({ type: 'SAVE_RESULTS', results: scanResults });

  return scanResults;
}

function removeHighlights() {
  document.querySelectorAll('[data-fakeshield-processed]').forEach(el => {
    const wrapper = el.closest('.fakeshield-highlight');
    if (wrapper) {
      wrapper.parentNode.insertBefore(el, wrapper);
      delete el.dataset.fakeshieldProcessed;
      wrapper.remove();
    }
  });
  isScanned = false;
  scanResults = {
    domain: { suspicious: false, host: '' },
    totalElements: 0, flaggedElements: 0,
    highRisk: 0, mediumRisk: 0, lowRisk: 0, highlights: []
  };
}

function toggleHighlights(visible) {
  highlightsVisible = visible;
  document.querySelectorAll('.fakeshield-highlight').forEach(el => {
    el.style.display = visible ? '' : 'contents';
    el.querySelectorAll('.fakeshield-badge, .fakeshield-tooltip').forEach(b => {
      b.style.display = visible ? '' : 'none';
    });
  });
}

// ── Message listener from popup ──────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message.type === 'SCAN_PAGE') {
    const results = scanPage();
    sendResponse({ success: true, results });
  }

  if (message.type === 'CLEAR_HIGHLIGHTS') {
    removeHighlights();
    sendResponse({ success: true });
  }

  if (message.type === 'TOGGLE_HIGHLIGHTS') {
    toggleHighlights(message.visible);
    sendResponse({ success: true });
  }

  if (message.type === 'GET_STATUS') {
    sendResponse({ isScanned, results: scanResults });
  }

  return true;
});
