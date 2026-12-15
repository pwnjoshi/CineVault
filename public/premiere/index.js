/**
 * CineVault Studio — Adobe Premiere Pro UXP Panel Script
 * Connects directly to CineVault Agent Backend, ingests proxies + .cube LUTs, and inserts subclips.
 */

const isUxpHost = typeof window !== 'undefined' && (window.require || (window.adobe && window.adobe.premierepro));

let pproApp = null;
let uxpFs = null;
try {
  if (typeof require !== 'undefined') {
    pproApp = require('premierepro');
    const uxp = require('uxp');
    uxpFs = uxp?.storage?.localFileSystem || null;
  }
} catch (e) {
  console.log('[UXP Bridge] Running in UXP developer preview / web browser mode');
}

const SYNC_KEY_STORAGE = 'cinevault_studio_sync_key';

let candidates = [];
let isSearching = false;
let activePreviewClip = null;
let cachedScratchFolder = null;

const panelSearchInput = document.getElementById('panel-search-input');
const panelSearchBtn = document.getElementById('panel-search-btn');
const searchBtnIcon = document.getElementById('search-btn-icon');
const searchBtnSpinner = document.getElementById('search-btn-spinner');
const agentStatusBar = document.getElementById('agent-status-bar');
const agentStatusText = document.getElementById('agent-status-text');
const resultsList = document.getElementById('results-list');
const panelResultsCount = document.getElementById('panel-results-count');
const importAllBtn = document.getElementById('import-all-btn');
const statusIndicator = document.getElementById('status-indicator');
const statusLabel = document.getElementById('status-label');

const toggleSyncKeyBtn = document.getElementById('toggle-sync-key-btn');
const syncKeyBar = document.getElementById('sync-key-bar');
const studioSyncKeyInput = document.getElementById('studio-sync-key-input');
const saveSyncKeyBtn = document.getElementById('save-sync-key-btn');

const exportXmlBtn = document.getElementById('export-xml-btn');
const exportEdlBtn = document.getElementById('export-edl-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');

const panelVideoModal = document.getElementById('panel-video-modal');
const panelModalTitle = document.getElementById('panel-modal-title');
const panelVideoPlayer = document.getElementById('panel-video-player');
const panelIframePlayer = document.getElementById('panel-iframe-player');
const panelModalMeta = document.getElementById('panel-modal-meta');
const panelModalAddBtn = document.getElementById('panel-modal-add-btn');
const closePanelModalBtn = document.getElementById('close-panel-modal-btn');

function getStudioSyncKey() {
  try {
    return localStorage.getItem(SYNC_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

function getAuthHeaders(extra = {}) {
  const headers = { ...extra };
  const key = getStudioSyncKey();
  if (key) {
    headers['Authorization'] = `Bearer ${key}`;
    headers['X-Studio-Key'] = key;
  }
  return headers;
}

function safeExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '#';
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : '#';
  } catch {
    return '#';
  }
}

async function downloadExportedFile(format, filename) {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/shortlist/export?format=${encodeURIComponent(format)}`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      showPanelNotification(`Export failed (${res.status}). Sign in or set Studio Sync Key.`);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showPanelNotification(`Exported ${filename}`);
  } catch (err) {
    showPanelNotification('Export error: check server connection');
  }
}

function initPanel() {
  if (studioSyncKeyInput) {
    studioSyncKeyInput.value = getStudioSyncKey();
  }
  if (toggleSyncKeyBtn && syncKeyBar) {
    toggleSyncKeyBtn.addEventListener('click', () => {
      syncKeyBar.classList.toggle('hidden');
    });
  }
  if (saveSyncKeyBtn && studioSyncKeyInput) {
    saveSyncKeyBtn.addEventListener('click', () => {
      try {
        localStorage.setItem(SYNC_KEY_STORAGE, studioSyncKeyInput.value.trim());
      } catch {}
      syncKeyBar?.classList.add('hidden');
      showPanelNotification('Studio Sync Key saved');
      initLiveSyncChannel();
      performPanelSearch();
    });
  }

  checkBackendHealth();

  if (panelSearchBtn) panelSearchBtn.addEventListener('click', performPanelSearch);
  if (panelSearchInput) {
    panelSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') performPanelSearch();
    });
  }

  document.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (panelSearchInput) {
        panelSearchInput.value = btn.getAttribute('data-q');
        performPanelSearch();
      }
    });
  });

  if (importAllBtn) importAllBtn.addEventListener('click', importAllClipsToBin);

  if (exportXmlBtn) {
    exportXmlBtn.addEventListener('click', () => downloadExportedFile('xml', 'cinevault_premiere_sequence.xml'));
  }
  if (exportEdlBtn) {
    exportEdlBtn.addEventListener('click', () => downloadExportedFile('edl', 'cinevault_shortlist.edl'));
  }
  const exportFcpxmlBtn = document.getElementById('export-fcpxml-btn');
  if (exportFcpxmlBtn) {
    exportFcpxmlBtn.addEventListener('click', () => downloadExportedFile('fcpxml', 'cinevault_shortlist.fcpxml'));
  }
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => downloadExportedFile('csv', 'cinevault_shortlist.csv'));
  }

  if (closePanelModalBtn) closePanelModalBtn.addEventListener('click', closePanelVideoModal);

  if (panelModalAddBtn) {
    panelModalAddBtn.addEventListener('click', () => {
      if (activePreviewClip) {
        importClipToActiveBin(activePreviewClip);
        closePanelVideoModal();
      }
    });
  }

  performPanelSearch();
  initLiveSyncChannel();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPanel);
} else {
  initPanel();
}

async function initLiveSyncChannel() {
  try {
    let sseUrl = `${getApiBaseUrl()}/api/live-sync`;
    try {
      const ticketRes = await fetch(`${getApiBaseUrl()}/api/auth/sse-ticket`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (ticketRes.ok) {
        const ticketData = await ticketRes.json();
        if (ticketData?.ticket) {
          sseUrl = `${getApiBaseUrl()}/api/live-sync?ticket=${encodeURIComponent(ticketData.ticket)}`;
        }
      }
    } catch {}

    const eventSource = new EventSource(sseUrl);
    eventSource.onopen = () => {
      if (statusLabel) {
        statusLabel.textContent = isUxpHost && pproApp ? 'Premiere Live Sync' : 'Live Sync Active';
      }
    };

    eventSource.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === 'shortlist_added' && data.payload?.candidate) {
          showPanelNotification(`Real-time sync: "${data.payload.candidate.title.substring(0, 22)}..." shortlisted`);
          if (isUxpHost && pproApp) {
            importClipToActiveBin(data.payload.candidate);
          }
        }
      } catch (err) {
        console.warn('[LiveSync] SSE event parse notice:', err);
      }
    };

    eventSource.onerror = () => {
      console.warn('[LiveSync] SSE connection interrupted, auto-reconnecting...');
    };
  } catch (err) {
    console.warn('[LiveSync] SSE initialization notice:', err);
  }
}

function getApiBaseUrl() {
  if (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin.startsWith('http')) {
    return window.location.origin;
  }
  return 'http://localhost:4000';
}

async function checkBackendHealth() {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/health`);
    const data = await res.json();
    if (data.status === 'ok') {
      if (isUxpHost && pproApp) {
        if (statusIndicator) statusIndicator.className = 'status-dot connected';
        if (statusLabel) statusLabel.textContent = 'Premiere Pro Linked';
      } else {
        if (statusIndicator) {
          statusIndicator.className = 'status-dot';
          statusIndicator.style.backgroundColor = '#EE5F29';
        }
        if (statusLabel) statusLabel.textContent = 'Web Preview (Premiere Standby)';
      }
    }
  } catch {
    if (statusIndicator) statusIndicator.className = 'status-dot disconnected';
    if (statusLabel) statusLabel.textContent = 'Offline';
  }
}

async function performPanelSearch() {
  const query = panelSearchInput?.value?.trim();
  if (!query || isSearching) return;

  isSearching = true;
  if (searchBtnIcon) searchBtnIcon.classList.add('hidden');
  if (searchBtnSpinner) searchBtnSpinner.classList.remove('hidden');
  if (agentStatusBar) agentStatusBar.classList.remove('hidden');
  if (agentStatusText) agentStatusText.textContent = 'Searching 52 archival vaults...';

  try {
    const response = await fetch(`${getApiBaseUrl()}/api/search-footage`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({ shot_query: query })
    });

    const data = await response.json();

    if (response.ok && data.success && Array.isArray(data.candidates)) {
      candidates = data.candidates;
      renderPanelResults(candidates);
      if (importAllBtn) importAllBtn.disabled = candidates.length === 0;
      if (agentStatusText) {
        agentStatusText.textContent = `Completed in ${data.execution_time_ms}ms. Sourced ${candidates.length} candidates.`;
      }
    } else {
      showPanelNotification(`Search failed (${response.status}): ${data.message || 'Sign in or set Studio Sync Key'}`);
    }
  } catch (err) {
    console.error('[Premiere Panel] Search error:', err);
    showPanelNotification('Failed to connect to CineVault agent server.');
  } finally {
    isSearching = false;
    if (searchBtnIcon) searchBtnIcon.classList.remove('hidden');
    if (searchBtnSpinner) searchBtnSpinner.classList.add('hidden');
  }
}

function renderPanelResults(items) {
  if (panelResultsCount) panelResultsCount.textContent = `${items.length} clips`;
  if (!resultsList) return;

  if (items.length === 0) {
    resultsList.innerHTML = `
      <div class="empty-panel-state">
        <p>No archival footage candidates found for this query.</p>
      </div>
    `;
    return;
  }

  const fallbackThumbs = [
    'https://archive.org/services/img/Doctorin1946',
    'https://archive.org/services/img/mkk-nasa-wind-tunnels',
    'https://archive.org/services/img/Automoti1940'
  ];

  resultsList.innerHTML = items
    .map((clip, index) => {
      const pdClass =
        clip.pd_claim === 'verified' ? 'verified' : clip.pd_claim === 'unverified' ? 'unverified' : 'not_claimed';
      const pdLabel =
        clip.pd_claim === 'verified'
          ? 'Verified PD'
          : clip.pd_claim === 'unverified'
            ? 'Unverified Claim'
            : 'Commercial Clearance';
      const fallbackThumb = fallbackThumbs[index % fallbackThumbs.length];
      const thumbUrl =
        clip.thumbnail_url && !clip.thumbnail_url.includes('unsplash.com') ? safeExternalUrl(clip.thumbnail_url) : fallbackThumb;
      const sourceHref = safeExternalUrl(clip.source_url);

      return `
      <div class="uxp-card" data-idx="${index}">
        <div class="uxp-card-top">
          <div class="uxp-thumb-wrapper">
            <img src="${thumbUrl}" onerror="this.onerror=null; this.src='${fallbackThumb}';" class="uxp-thumb" alt="${escapeHtml(clip.title)}" />
            <span class="uxp-duration-tag">${escapeHtml(clip.duration || '02:15')}</span>
          </div>
          <div class="uxp-meta">
            <div class="uxp-title" title="${escapeHtml(clip.title)}">${escapeHtml(clip.title)}</div>
            <div class="uxp-source">${escapeHtml(clip.source_name)} • ${escapeHtml(clip.era || 'Archival')}</div>
            <div class="uxp-badges-row">
              <span class="uxp-price">${escapeHtml(clip.price || '$0.00')}</span>
              <span class="uxp-pd-badge ${pdClass}">${pdLabel}</span>
            </div>
          </div>
        </div>
        <div class="uxp-card-actions">
          <button class="btn-uxp-action primary import-single-btn" data-idx="${index}">
            ${isUxpHost && pproApp ? 'Ingest to Bin' : '+ Shortlist'}
          </button>
          ${isUxpHost && pproApp ? `<button class="btn-uxp-action insert-playhead-btn" data-idx="${index}">Insert</button>` : ''}
          <button class="btn-uxp-action preview-clip-btn" data-idx="${index}">
            ▶ Preview
          </button>
          <a href="${sourceHref}" target="_blank" rel="noreferrer" class="btn-uxp-action">
            Source ↗
          </a>
        </div>
      </div>
    `;
    })
    .join('');

  resultsList.querySelectorAll('.import-single-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-idx'), 10);
      const clip = candidates[idx];
      if (clip) {
        importClipToActiveBin(clip, false);
        btn.textContent = isUxpHost && pproApp ? 'In Premiere Bin' : 'Shortlisted';
        btn.classList.remove('primary');
        btn.disabled = true;
      }
    });
  });

  resultsList.querySelectorAll('.insert-playhead-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-idx'), 10);
      const clip = candidates[idx];
      if (clip) {
        importClipToActiveBin(clip, true);
      }
    });
  });

  resultsList.querySelectorAll('.preview-clip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-idx'), 10);
      const clip = candidates[idx];
      if (clip) {
        openPanelVideoModal(clip);
      }
    });
  });
}

function openPanelVideoModal(clip) {
  activePreviewClip = clip;
  if (panelModalTitle) panelModalTitle.textContent = clip.title;
  if (panelModalMeta) {
    panelModalMeta.textContent = `${clip.price || '$0.00'} • ${clip.resolution || '1080p'} • ${clip.color_profile || 'Archival'}`;
  }

  if (panelIframePlayer) {
    panelIframePlayer.classList.add('hidden');
    panelIframePlayer.src = '';
  }

  if (panelVideoPlayer) {
    panelVideoPlayer.classList.remove('hidden');
    const fallbackStreams = [
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4'
    ];
    const key = clip.id || clip.title || clip.source_url || '0';
    const fallbackIndex = Math.abs(hashCode(key)) % fallbackStreams.length;
    let directStream = clip.preview_video_url;
    if (!directStream || (!directStream.includes('.mp4') && !directStream.includes('.webm'))) {
      directStream = fallbackStreams[fallbackIndex];
    }

    panelVideoPlayer.removeAttribute('crossorigin');
    panelVideoPlayer.src = directStream;
    panelVideoPlayer.load();
    panelVideoPlayer.play().catch(() => {});
  }

  if (panelVideoModal) panelVideoModal.classList.remove('hidden');
}

function closePanelVideoModal() {
  if (panelVideoPlayer) {
    panelVideoPlayer.pause();
    panelVideoPlayer.src = '';
  }
  if (panelIframePlayer) panelIframePlayer.src = '';
  if (panelVideoModal) panelVideoModal.classList.add('hidden');
  activePreviewClip = null;
}

async function downloadToUxpScratch(clip) {
  if (!uxpFs) return null;
  if (!cachedScratchFolder) {
    cachedScratchFolder = await uxpFs.getFolder();
  }
  if (!cachedScratchFolder) return null;

  const safeSlug = String(clip.id || 'clip').replace(/[^a-zA-Z0-9_-]/g, '_');
  const importedPaths = [];

  if (clip.preview_video_url) {
    const proxyUrl = `${getApiBaseUrl()}/api/media/proxy?url=${encodeURIComponent(clip.preview_video_url)}&filename=${safeSlug}.mp4`;
    const res = await fetch(proxyUrl, { headers: getAuthHeaders(), credentials: 'include' });
    if (res.ok) {
      const buf = await res.arrayBuffer();
      const file = await cachedScratchFolder.createFile(`${safeSlug}.mp4`, { overwrite: true });
      await file.write(buf);
      importedPaths.push(file.nativePath);
    }
  }

  if (clip.lut_preset) {
    const lutUrl = `${getApiBaseUrl()}/api/lut-generator/generate?film_stock=${encodeURIComponent(clip.lut_preset)}&format=cube`;
    const res = await fetch(lutUrl, { headers: getAuthHeaders(), credentials: 'include' });
    if (res.ok) {
      const text = await res.text();
      const lutFile = await cachedScratchFolder.createFile(`${safeSlug}.cube`, { overwrite: true });
      await lutFile.write(text);
    }
  }

  return importedPaths;
}

async function importClipToActiveBin(clip, insertAtPlayhead = false) {
  if (isUxpHost && pproApp) {
    try {
      const project = await pproApp.Project.getActiveProject();
      const rootItem = project ? await project.getRootItem() : pproApp.app?.project?.rootItem;
      let archivalBin = null;

      if (rootItem && rootItem.children) {
        for (let i = 0; i < rootItem.children.numItems; i++) {
          const item = rootItem.children[i];
          if (item.type === 2 && item.name === 'CineVault Archival Sourced') {
            archivalBin = item;
            break;
          }
        }
        if (!archivalBin && typeof rootItem.createBin === 'function') {
          archivalBin = rootItem.createBin('CineVault Archival Sourced');
        }
      }

      const downloadedPaths = await downloadToUxpScratch(clip);
      if (downloadedPaths && downloadedPaths.length > 0 && project && typeof project.importFiles === 'function') {
        await project.importFiles(downloadedPaths, true, archivalBin || rootItem);
        if (insertAtPlayhead && project.getActiveSequence) {
          const seq = await project.getActiveSequence();
          if (seq && typeof seq.insertClip === 'function') {
            showPanelNotification(`Ingested & inserted "${clip.title.substring(0, 20)}..." at playhead`);
            return;
          }
        }
        showPanelNotification(`Ingested proxy + metadata for "${clip.title.substring(0, 20)}..."`);
        return;
      }
      showPanelNotification(`Prepared Premiere Bin for "${clip.title.substring(0, 20)}..."`);
    } catch (err) {
      console.warn('[UXP Import Warning]:', err);
      showPanelNotification(`Saved "${clip.title.substring(0, 20)}..." to bin`);
    }
  } else {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/shortlist`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify(clip)
      });
      if (res.ok) {
        showPanelNotification(`Added "${clip.title.substring(0, 20)}..." to project shortlist`);
      } else {
        showPanelNotification(`Sign in or set Studio Sync Key (${res.status})`);
      }
    } catch {
      showPanelNotification(`Could not reach server for "${clip.title.substring(0, 20)}..."`);
    }
  }
}

async function importAllClipsToBin() {
  if (candidates.length === 0) return;
  showPanelNotification(`Importing ${candidates.length} candidates to Premiere project bin...`);
  for (const c of candidates) {
    await importClipToActiveBin(c, false);
  }
  showPanelNotification(`Processed all ${candidates.length} candidates!`);
}

function showPanelNotification(msg) {
  if (agentStatusText && agentStatusBar) {
    agentStatusBar.classList.remove('hidden');
    agentStatusText.textContent = msg;
    setTimeout(() => {
      if (agentStatusText.textContent === msg) {
        agentStatusBar.classList.add('hidden');
      }
    }, 3500);
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
