// ═══════════════════════════════════════════════════════════════
//  CertiChain — Frontend Application Logic
// ═══════════════════════════════════════════════════════════════

const API = 'http://localhost:5000';
const STORAGE_KEYS = {
  page: 'certichain.currentPage',
  certificate: 'certichain.currentCertificate',
};

// ── GLOBAL STATE ─────────────────────────────────────────────────
let currentCertificate = null;
let currentCertId = null;

// ── UTILITIES ─────────────────────────────────────────────────────
function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function timeAgo(date) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '—';
  const diff = Math.floor((Date.now() - parsed.getTime()) / 1000);
  if (diff < 10) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function nowFormatted() {
  return new Date().toLocaleString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function shortId(certId = '') {
  return 'RPT-' + String(certId).slice(0, 8).toUpperCase();
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function setVisible(id, visible) {
  const el = document.getElementById(id);
  if (el) el.style.display = visible ? '' : 'none';
}

function badgeClass(status) {
  if (status === 'Valid') return 'valid';
  if (status === 'Suspicious' || status === 'Pending') return 'warn';
  return 'flag';
}

function certIcon(type = '') {
  const t = type.toLowerCase();
  if (t.includes('btech') || t.includes('b.tech') || t.includes('computer')) return '🎓';
  if (t.includes('aws') || t.includes('cloud')) return '☁️';
  if (t.includes('data')) return '📊';
  if (t.includes('mba')) return '🏛️';
  if (t.includes('react') || t.includes('full')) return '⚛️';
  if (t.includes('pmp')) return '📋';
  return '📜';
}

function certTitle(cert) {
  return cert.name || cert.certType || cert.fileName || 'Certificate';
}

function scoreText(score) {
  return score === null || score === undefined ? 'Pending' : `${score}`;
}

function scoreWithTotal(score) {
  return score === null || score === undefined ? 'Pending' : `${score} / 100`;
}

function normalizeCertificate(data) {
  if (!data) return null;
  return {
    certId: data.certId || '',
    fileName: data.fileName || '',
    filePath: data.filePath || '',
    fileUrl: data.fileUrl || '',
    uploadDate: data.uploadDate || '',
    tamperScore: data.tamperScore ?? null,
    status: data.status || 'Pending',
    name: data.name || '',
    issuer: data.issuer || '',
    issueDate: data.issueDate || '',
    certType: data.certType || '',
    qrCode: data.qrCode || '',
    verificationUrl: data.verificationUrl || '',
    checks: Array.isArray(data.checks) ? data.checks : [],
  };
}

function setCurrentCertificate(data) {
  currentCertificate = normalizeCertificate(data);
  if (currentCertificate) currentCertId = currentCertificate.certId;
  if (currentCertificate) {
    sessionStorage.setItem(STORAGE_KEYS.certificate, JSON.stringify(currentCertificate));
  }
  return currentCertificate;
}

// ── AI REASONING ENGINE ───────────────────────────────────────────
const REASONING = {
  valid: [
    { text: 'No major anomalies detected. Font consistency and metadata integrity verified. Certificate appears {authentic}.', key: 'authentic', cls: 'ok' },
    { text: 'Digital signature is {intact} and matches issuer fingerprint. Pixel-level analysis found no evidence of manipulation. Document is {safe}.', key: 'intact|safe', cls: 'ok' },
    { text: 'Metadata timestamps are {consistent} with issue date. Layout structure matches known institution templates. No tampering signals found.', key: 'consistent', cls: 'ok' },
    { text: 'All five integrity checks passed. Font encoding, seal position, and compression artifacts are {normal}. High confidence in authenticity.', key: 'normal', cls: 'ok' },
  ],
  suspicious: [
    { text: 'Detected {font inconsistency} in the certificate name region. Metadata timestamp mismatch found. Possible tampering in signature area.', key: 'font inconsistency', cls: 'warn' },
    { text: '{Pixel deviation} detected in bottom-right quadrant. Compression pattern does not match issuer standard. Manual review recommended.', key: 'Pixel deviation', cls: 'warn' },
    { text: 'Metadata modification timestamp does not align with stated issue date. {Seal region} shows irregular boundary artifacts. Treat with caution.', key: 'Seal region', cls: 'warn' },
    { text: '{Layout structure mismatch} identified — margin offsets deviate from template baseline. Font weight inconsistency in header region detected.', key: 'Layout structure mismatch', cls: 'warn' },
  ],
};

function generateReasoning(score) {
  const pool = score >= 70 ? REASONING.valid : REASONING.suspicious;
  return pool[Math.floor(Math.random() * pool.length)];
}

function renderReasoning(panelId, textId, score) {
  const panel = document.getElementById(panelId);
  const textEl = document.getElementById(textId);
  if (!panel || !textEl) return;
  if (score === null || score === undefined) {
    panel.className = 'ai-reasoning suspicious';
    panel.style.display = 'block';
    textEl.textContent = 'Analysis is pending. Run certificate analysis to generate simulated AI reasoning.';
    return;
  }

  const { text, key, cls } = generateReasoning(score);
  const isValid = score >= 70;
  panel.className = `ai-reasoning ${isValid ? 'valid' : 'suspicious'}`;
  panel.style.display = 'block';

  const keys = key.split('|');
  let html = text;
  keys.forEach(k => {
    html = html.replace(
      new RegExp(`\\{${k}\\}`, 'gi'),
      `<span class="ai-highlight ${cls}">${escapeHtml(k)}</span>`
    );
  });
  html = html.replace(/\{|\}/g, '');
  textEl.innerHTML = '';

  const chars = html.replace(/<[^>]+>/g, m => `\x00${m}\x00`).split('\x00');
  let output = '';
  let i = 0;
  function tick() {
    if (i >= chars.length) return;
    const chunk = chars[i++];
    if (chunk.startsWith('<')) {
      output += chunk;
    } else {
      output += chunk.charAt(0);
      chars[i - 1] = chunk.slice(1);
      if (chunk.length > 1) i--;
    }
    textEl.innerHTML = output;
    setTimeout(tick, chunk.startsWith('<') ? 0 : 22);
  }
  tick();
}

// ── PAGE NAVIGATION ────────────────────────────────────────────────
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  sessionStorage.setItem(STORAGE_KEYS.page, name);
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.classList.toggle('active', a.dataset.page === name);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (name === 'report') loadReport();
  if (name === 'dashboard') fetchHistory();
}

// ═══════════════════════════════════════════════════════════════
//  UPLOAD PAGE
// ═══════════════════════════════════════════════════════════════
function dragOver(e) {
  e.preventDefault();
  document.getElementById('dropZone').classList.add('dragover');
}
function dragLeave() {
  document.getElementById('dropZone').classList.remove('dragover');
}
function dropFile(e) {
  e.preventDefault();
  dragLeave();
  const file = e.dataTransfer.files[0];
  if (file) uploadFile(file);
}
function handleFile(e) {
  const file = e.target.files[0];
  if (file) uploadFile(file);
}

async function uploadFile(file) {
  currentCertId = null;
  currentCertificate = null;

  document.getElementById('dropZone').style.display = 'none';
  document.getElementById('uploadPreview').style.display = 'block';
  document.getElementById('previewName').textContent = file.name;
  document.getElementById('previewFileName').textContent = file.name;

  const btn = document.getElementById('analyzeBtn');
  const status = document.getElementById('uploadStatus');
  btn.disabled = true;
  btn.textContent = 'Uploading…';
  setStatus(status, '⏳ Sending file to server…', 'pending');

  if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = ev => {
      document.getElementById('previewThumb').innerHTML =
        `<img src="${ev.target.result}" alt="Certificate preview" style="max-height:160px;max-width:100%;border-radius:8px;object-fit:contain;" />`;
    };
    reader.readAsDataURL(file);
  }

  try {
    const formData = new FormData();
    formData.append('certificate', file);
    setStatus(status, '⏳ Uploading and extracting certificate text…', 'pending');
    const res = await fetch(`${API}/upload`, { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');

    const cert = setCurrentCertificate(data);
    btn.disabled = false;
    btn.textContent = 'Analyze Certificate';
    setStatus(status, `✅ Extracted ${cert.name || 'certificate'} — ID: ${cert.certId}`, 'success');
  } catch (err) {
    setStatus(status, '❌ ' + err.message, 'error');
    setTimeout(resetUpload, 2200);
  }
}

function setStatus(el, msg, type) {
  if (!el) return;
  el.textContent = msg;
  el.className = `upload-status ${type}`;
}

function resetUpload() {
  currentCertId = null;
  currentCertificate = null;
  sessionStorage.removeItem(STORAGE_KEYS.certificate);
  document.getElementById('dropZone').style.display = 'block';
  document.getElementById('uploadPreview').style.display = 'none';
  document.getElementById('fileInput').value = '';
  const status = document.getElementById('uploadStatus');
  setStatus(status, '', '');
  resetAnalysis();
}

function resetAnalysis() {
  document.getElementById('panelEmpty').style.display = 'flex';
  document.getElementById('panelLoading').style.display = 'none';
  document.getElementById('panelResults').style.display = 'none';
}

const STEPS = [
  'Running pixel integrity scan…',
  'Extracting certificate fields…',
  'Generating verification QR…',
  'Detecting font anomalies…',
  'Generating authenticity report…',
];

async function runAnalysis() {
  if (!currentCertId) {
    document.getElementById('analyzeBtn').classList.add('shake');
    setTimeout(() => document.getElementById('analyzeBtn').classList.remove('shake'), 500);
    return;
  }

  document.getElementById('panelEmpty').style.display = 'none';
  document.getElementById('panelLoading').style.display = 'flex';
  document.getElementById('panelResults').style.display = 'none';

  const fill = document.getElementById('progressFill');
  const label = document.getElementById('progressLabel');
  fill.style.width = '0%';

  let pct = 0;
  let step = 0;
  const iv = setInterval(() => {
    pct = Math.min(pct + Math.random() * 14 + 8, 88);
    fill.style.width = pct + '%';
    if (step < STEPS.length) label.textContent = STEPS[step++];
  }, Math.random() * 200 + 500);

  try {
    const res = await fetch(`${API}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ certId: currentCertId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Analysis failed');

    clearInterval(iv);
    label.textContent = 'Complete ✓';
    fill.style.width = '100%';

    const cert = setCurrentCertificate(data);
    setTimeout(() => showResults(cert), 400);
  } catch (err) {
    clearInterval(iv);
    label.textContent = '❌ ' + err.message;
    setTimeout(resetAnalysis, 2500);
  }
}

function showResults(data) {
  document.getElementById('panelLoading').style.display = 'none';
  document.getElementById('panelResults').style.display = '';

  const score = data.tamperScore ?? 0;
  const isValid = data.status === 'Valid';
  const offset = Math.round(314 - (314 * score / 100));

  setTimeout(() => {
    const ring = document.getElementById('ringFill');
    ring.style.strokeDashoffset = offset;
    ring.style.stroke = score >= 71 ? 'var(--accent)' : score >= 50 ? 'var(--yellow)' : 'var(--red)';
  }, 100);

  setEl('scoreNum', score);

  const vEl = document.getElementById('scoreVerdict');
  vEl.textContent = isValid ? '✅ Certificate Appears Authentic' : '⚠️ Certificate Appears Suspicious';
  vEl.style.color = isValid ? 'var(--green)' : 'var(--yellow)';

  const tsEl = document.getElementById('analysisTimestamp');
  if (tsEl) tsEl.textContent = `Verification ID: ${data.certId}`;

  const checksEl = document.querySelector('.result-checks');
  if (checksEl && data.checks.length) checksEl.innerHTML = renderCheckItems(data.checks);

  renderHeatmap(score, isValid);
  renderReasoning('aiReasoning', 'aiReasoningText', score);
}

function renderCheckItems(checks) {
  return checks.map(c =>
    `<div class="check-item ${c.pass ? 'pass' : 'warn'}">
      <span>${c.pass ? '✓' : '⚠'}</span> ${escapeHtml(c.label)}
    </div>`
  ).join('');
}

function renderHeatmap(score, isValid) {
  const doc = document.querySelector('.heatmap-doc');
  if (!doc) return;
  doc.querySelectorAll('.heatmap-region').forEach(r => r.remove());

  const regions = [];
  if (!isValid) {
    const count = score < 60 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      regions.push({
        top: 10 + Math.random() * 60, left: 5 + Math.random() * 50,
        w: 20 + Math.random() * 30, h: 8 + Math.random() * 10, risk: 'high',
      });
    }
  } else {
    [[10, 5, 88, 14, 'low'], [28, 5, 55, 9, 'low'], [72, 5, 75, 9, 'low']].forEach(([t, l, w, h, r]) =>
      regions.push({ top: t, left: l, w, h, risk: r })
    );
    regions.push({
      top: 50 + Math.random() * 15, left: 45 + Math.random() * 30,
      w: 20 + Math.random() * 15, h: 8 + Math.random() * 8, risk: 'high',
    });
  }

  regions.forEach(r => {
    const div = document.createElement('div');
    div.className = `heatmap-region ${r.risk}`;
    div.style.cssText = `top:${r.top}%;left:${r.left}%;width:${r.w}%;height:${r.h}%`;
    doc.appendChild(div);
  });

  const lbl = doc.querySelector('.heatmap-label');
  if (lbl) lbl.textContent = isValid ? '⚠ Minor anomaly' : '🔴 Tampering detected';
}

// ═══════════════════════════════════════════════════════════════
//  REPORT PAGE
// ═══════════════════════════════════════════════════════════════
function loadReport() {
  const d = currentCertificate;
  if (!d) {
    renderEmptyReport();
    return;
  }

  const score = d.tamperScore ?? null;
  const isValid = d.status === 'Valid';
  const isPending = d.status === 'Pending';

  setEl('rCertId', d.certId || '—');
  setEl('rName', d.name || 'Pending analysis');
  setEl('rType', d.certType || 'Pending analysis');
  setEl('rIssuer', d.issuer || 'Pending analysis');
  setEl('rIssueDate', d.issueDate || 'Pending analysis');
  setEl('rGrade', d.fileName || '—');

  const subP = document.querySelector('#page-report .page-header p');
  if (subP) subP.textContent = `Complete analysis report for certificate ${d.certId || '—'}`;

  const ring = document.getElementById('reportRingFill');
  if (ring) {
    const offset = score === null ? 314 : Math.round(314 - (314 * score / 100));
    setTimeout(() => {
      ring.style.strokeDashoffset = offset;
      ring.style.stroke = score === null ? 'var(--border)' : score >= 71 ? 'var(--accent)' : score >= 50 ? 'var(--yellow)' : 'var(--red)';
    }, 150);
  }
  setEl('rScore', scoreText(score));

  updateScoreBreakdown(score);
  updateReportQr(d);

  const tBadge = document.getElementById('rTamperBadge');
  const tText = document.getElementById('rTamperText');
  if (tBadge) {
    tBadge.className = `tamper-badge ${isValid ? 'safe' : 'danger'}`;
    tBadge.textContent = isPending ? 'PENDING' : isValid ? 'LOW RISK' : 'HIGH RISK';
  }
  if (tText) {
    tText.innerHTML = isPending
      ? `This certificate is stored and has a real verification ID. Run analysis to generate the simulated AI score.`
      : isValid
        ? `AI analysis detected <strong>1 minor anomaly</strong>. No strong indicators of intentional tampering. Score: ${score}/100.`
        : `AI detected <strong>multiple anomalies</strong> suggesting possible tampering. Score: ${score}/100. Manual review recommended.`;
  }

  const findingsEl = document.getElementById('rTamperFindings');
  if (findingsEl) {
    findingsEl.innerHTML = d.checks.length
      ? d.checks.map(c => `<div class="finding ${c.pass ? 'pass' : 'warn'}">${c.pass ? '✓' : '⚠'} ${escapeHtml(c.label)}</div>`).join('')
      : `<div class="finding warn">⚠ Analysis pending</div>`;
  }

  const fsEl = document.getElementById('rFinalStatus');
  if (fsEl) fsEl.className = `final-status ${isValid ? 'valid' : 'suspicious'}`;
  setEl('rFsIcon', isValid ? '✅' : '⚠️');
  setEl('rFsTitle', isPending ? 'Certificate Stored' : isValid ? 'Certificate Verified' : 'Certificate Suspicious');
  setEl('rFsSub', isPending
    ? 'This certificate exists in the CertiChain database and can be verified by ID or QR code.'
    : isValid
      ? `This certificate has been verified as authentic by CertiChain AI. Confidence: ${score}%.`
      : 'This certificate raised tamper signals. Manual verification with the issuing institution is recommended.'
  );

  setEl('rReportId', shortId(d.certId));
  setEl('rGenerated', nowFormatted());
  setEl('rCertIdMeta', d.certId || '—');
  renderReasoning('rAiReasoning', 'rAiReasoningText', score);
}

function renderEmptyReport() {
  setEl('rCertId', '—');
  setEl('rName', 'No certificate selected');
  setEl('rType', '—');
  setEl('rIssuer', '—');
  setEl('rIssueDate', '—');
  setEl('rGrade', '—');
  setEl('rScore', '—');
  setEl('rReportId', '—');
  setEl('rGenerated', '—');
  setEl('rCertIdMeta', '—');
  updateScoreBreakdown(null);
  updateReportQr(null);
}

function updateScoreBreakdown(score) {
  const items = [
    { bar: 'sbSigBar', val: 'sbSigVal', score: score === null ? 0 : Math.min(100, score + 6) },
    { bar: 'sbMetaBar', val: 'sbMetaVal', score: score === null ? 0 : Math.min(100, score + 4) },
    { bar: 'sbFontBar', val: 'sbFontVal', score: score === null ? 0 : Math.max(40, score - 8) },
    { bar: 'sbPixelBar', val: 'sbPixelVal', score: score === null ? 0 : Math.max(30, score - 14) },
    { bar: 'sbLayoutBar', val: 'sbLayoutVal', score: score === null ? 0 : Math.min(100, score + 2) },
  ];
  items.forEach(item => {
    const barEl = document.getElementById(item.bar);
    const valEl = document.getElementById(item.val);
    if (barEl) {
      barEl.style.width = item.score + '%';
      barEl.classList.toggle('warn', item.score < 70);
    }
    if (valEl) valEl.textContent = score === null ? '—' : item.score;
  });
}

function updateReportQr(cert) {
  const img = document.getElementById('rQrCode');
  const text = document.getElementById('rQrText');
  if (!img || !text) return;
  if (cert?.qrCode) {
    img.src = cert.qrCode;
    img.alt = `QR code for ${cert.certId}`;
    img.style.display = 'block';
    text.textContent = cert.verificationUrl || `/verify/${cert.certId}`;
  } else {
    img.removeAttribute('src');
    img.style.display = 'none';
    text.textContent = 'No certificate selected';
  }
}

// ═══════════════════════════════════════════════════════════════
//  DASHBOARD — FETCH + RENDER
// ═══════════════════════════════════════════════════════════════
async function fetchHistory() {
  const list = document.getElementById('historyList');
  list.innerHTML = `<div class="hist-loading">⏳ Loading verifications…</div>`;

  try {
    const res = await fetch(`${API}/certificates`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch certificates');
    const certs = data.map(normalizeCertificate);
    updateDashStats(certs);
    renderHistory(certs);
  } catch (err) {
    updateDashStats([]);
    list.innerHTML = `<div class="hist-empty">Could not load certificates. Check that the backend is running.</div>`;
  }
}

function updateDashStats(data) {
  const auth = data.filter(c => c.status === 'Valid').length;
  const susp = data.filter(c => c.status === 'Suspicious').length;
  const flag = data.filter(c => c.status !== 'Valid' && c.status !== 'Suspicious' && c.status !== 'Pending').length;
  setEl('dsTotal', data.length);
  setEl('dsAuth', auth);
  setEl('dsSusp', susp);
  setEl('dsFlag', flag);
}

function renderHistory(certs) {
  const list = document.getElementById('historyList');
  if (!certs.length) {
    list.innerHTML = `<div class="hist-empty">No certificates stored yet. <a href="javascript:void(0)" onclick="showPage('upload')">Upload one</a>.</div>`;
    return;
  }

  list.innerHTML = certs.map((c, i) => `
    <div class="hist-item" data-ts="${escapeHtml(c.uploadDate)}" onclick="viewReport('${escapeHtml(c.certId)}')" style="cursor:pointer;animation-delay:${i * 50}ms">
      <div class="hist-icon">${certIcon(c.certType || c.fileName)}</div>
      <div class="hist-info">
        <div class="hist-name">${escapeHtml(certTitle(c))}</div>
        <div class="hist-meta">${escapeHtml(c.issuer || 'Pending analysis')} · <span class="hist-ts">${timeAgo(c.uploadDate)}</span></div>
      </div>
      <span class="hist-score">${escapeHtml(scoreText(c.tamperScore))}</span>
      <span class="hist-badge ${badgeClass(c.status)}">${escapeHtml(c.status)}</span>
    </div>
  `).join('');
}

async function viewReport(certId) {
  try {
    const cert = await fetchCertificate(certId);
    if (!cert) {
      alert('Could not load certificate details.');
      return;
    }
    setCurrentCertificate(cert);
    showPage('report');
  } catch (err) {
    alert('Error fetching certificate: ' + err.message);
  }
}

async function fetchCertificate(certId) {
  const res = await fetch(`${API}/verify/${encodeURIComponent(certId)}`);
  const data = await res.json();
  if (!res.ok || !data.verified) return null;
  return normalizeCertificate(data);
}

// ═══════════════════════════════════════════════════════════════
//  VERIFY PAGE
// ═══════════════════════════════════════════════════════════════
function switchTab(tab) {
  document.getElementById('tab-id').classList.toggle('active', tab === 'id');
  document.getElementById('tab-qr').classList.toggle('active', tab === 'qr');
  document.getElementById('verify-id-panel').style.display = tab === 'id' ? 'block' : 'none';
  document.getElementById('verify-qr-panel').style.display = tab === 'qr' ? 'block' : 'none';
}

function quickVerify() {
  const quick = document.getElementById('quickVerifyInput');
  const target = document.getElementById('certIdInput');
  if (quick && target && quick.value.trim()) target.value = quick.value.trim();
  showPage('verify');
}

async function runVerify() {
  const inputEl = document.getElementById('certIdInput');
  const input = inputEl.value.trim();

  if (!input) {
    inputEl.classList.add('input-error');
    setTimeout(() => inputEl.classList.remove('input-error'), 1500);
    return;
  }

  const btn = document.querySelector('#verify-id-panel .btn-primary');
  const card = document.getElementById('verifyResultCard');
  btn.textContent = 'Verifying…';
  btn.disabled = true;
  card.style.display = 'none';

  try {
    const res = await fetch(`${API}/verify/${encodeURIComponent(input)}`);
    const data = await res.json();
    const isOk = res.ok && data.verified;
    const cert = isOk ? setCurrentCertificate(data) : null;

    const badge = document.getElementById('verifyStatusBadge');
    const icon = document.getElementById('verifyStatusIcon');
    const text = document.getElementById('verifyStatusText');
    badge.className = `verify-status ${isOk ? 'valid' : 'invalid'}`;
    if (icon) icon.textContent = isOk ? '✅' : '❌';
    text.textContent = isOk ? 'VERIFIED' : 'NOT VERIFIED';

    setEl('vCertId', isOk ? cert.certId : input);
    setEl('vHolderName', isOk ? (cert.name || 'Pending analysis') : '—');
    setEl('vIssuer', isOk ? (cert.issuer || 'Pending analysis') : '—');
    setEl('vIssueDate', isOk ? (cert.issueDate || 'Pending analysis') : '—');
    setEl('vScore', isOk ? scoreWithTotal(cert.tamperScore) : '—');
    setEl('vVerifiedAt', isOk ? `Uploaded ${timeAgo(cert.uploadDate)}` : '—');
    updateVerifyQr(cert);

    card.style.display = 'block';
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (err) {
    inputEl.placeholder = 'Server error — is the backend running?';
    inputEl.classList.add('input-error');
    setTimeout(() => {
      inputEl.classList.remove('input-error');
      inputEl.placeholder = 'Paste Certificate ID';
    }, 2500);
  } finally {
    btn.textContent = 'Verify Now';
    btn.disabled = false;
  }
}

function updateVerifyQr(cert) {
  const wrap = document.getElementById('vQrWrap');
  const img = document.getElementById('vQrCode');
  const text = document.getElementById('vQrText');
  if (!wrap || !img || !text) return;
  if (cert?.qrCode) {
    wrap.style.display = 'block';
    img.src = cert.qrCode;
    img.alt = `QR code for ${cert.certId}`;
    text.textContent = cert.verificationUrl || `/verify/${cert.certId}`;
  } else {
    wrap.style.display = 'none';
    img.removeAttribute('src');
    text.textContent = '';
  }
}

// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  const savedCertificate = sessionStorage.getItem(STORAGE_KEYS.certificate);
  if (savedCertificate) {
    try {
      currentCertificate = normalizeCertificate(JSON.parse(savedCertificate));
      currentCertId = currentCertificate?.certId || null;
    } catch (_) {
      sessionStorage.removeItem(STORAGE_KEYS.certificate);
    }
  }

  document.getElementById('certIdInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') runVerify();
  });
  document.getElementById('quickVerifyInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') quickVerify();
  });

  setInterval(() => {
    document.querySelectorAll('.hist-ts').forEach(el => {
      const item = el.closest('.hist-item');
      if (item?.dataset?.ts) el.textContent = timeAgo(item.dataset.ts);
    });
  }, 30000);

  const savedPage = sessionStorage.getItem(STORAGE_KEYS.page);
  if (savedPage && document.getElementById('page-' + savedPage)) {
    showPage(savedPage);
  }
});
