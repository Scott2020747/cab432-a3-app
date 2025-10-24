// public/app.js

// --- simple client state ---
const state = { token: null };

// --- utilities ---
function $(id) { return document.getElementById(id); }

function baseUrl() {
  const b = ($('base')?.value || '').trim();
  const url = b || (window.location.origin.replace(/\/+$/, '') + '/v1');
  return url.replace(/\/+$/, '');
}

function showJson(id, obj) {
  const el = $(id);
  if (el) el.textContent = JSON.stringify(obj, null, 2);
}

function authHeader() {
  return state.token
    ? { 'Authorization': 'Bearer ' + state.token, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

// For multipart uploads (never set Content-Type yourself)
function authOnlyHeader() {
  return state.token ? { 'Authorization': 'Bearer ' + state.token } : {};
}

// --- LOGIN ---
async function login() {
  try {
    const res = await fetch(baseUrl() + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: $('u').value || 'admin',
        password: $('p').value || 'password'
      })
    });
    const data = await res.json();
    state.token = data.token || null;
    showJson('outLogin', data);
  } catch (e) {
    showJson('outLogin', { error: String(e) });
  }
}
window.login = login;

// --- UPLOAD (shows JSON in #uploadOut) ---
async function uploadFile() {
  const input = $('fileInput');
  const file = input?.files?.[0];

  if (!file) {
    showJson('uploadOut', { error: 'No file selected' });
    return;
  }

  const fd = new FormData();
  fd.append('file', file);

  try {
    const res = await fetch(baseUrl() + '/files/upload', {
      method: 'POST',
      headers: authOnlyHeader(),   // only Authorization
      body: fd                     // browser sets multipart boundary
    });

    let data;
    try { data = await res.json(); }
    catch { data = { status: res.status, nonJson: true }; }

    showJson('uploadOut', data);

    // Convenience: pre-fill fileId for job creation
    const id = data?.file?.id;
    if (id) $('fileId').value = id;

  } catch (e) {
    showJson('uploadOut', { error: String(e) });
  }
}
window.uploadFile = uploadFile; // expose for onclick

// --- REGISTER EXISTING ---
async function registerFile() {
  const storedName = $('storedName').value.trim();
  if (!storedName) {
    showJson('outFiles', { error: 'storedName required (e.g., test.mp4)' });
    return;
  }
  try {
    const res = await fetch(baseUrl() + '/files/register', {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ storedName, originalName: storedName })
    });
    const data = await res.json();
    showJson('outFiles', data);
    const id = data?.file?.id;
    if (id) $('fileId').value = id;
  } catch (e) {
    showJson('outFiles', { error: String(e) });
  }
}
window.registerFile = registerFile;

// --- LIST FILES ---
async function listFiles() {
  try {
    const res = await fetch(baseUrl() + '/files?limit=10&sort=createdAt&order=desc', {
      headers: state.token ? { 'Authorization': 'Bearer ' + state.token } : {}
    });
    const data = await res.json();
    showJson('outFiles', data);
    const first = data?.items?.[0];
    if (first?.id) $('fileId').value = first.id;
  } catch (e) {
    showJson('outFiles', { error: String(e) });
  }
}
window.listFiles = listFiles;

// --- CREATE TRANSCODE JOB ---
async function transcode() {
  const fileId = $('fileId').value.trim();
  const preset = $('preset').value || '720p';
  if (!fileId) {
    showJson('outJobs', { error: 'fileId required (choose from Files list or upload first)' });
    return;
  }
  try {
    const res = await fetch(baseUrl() + '/jobs/transcode', {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ fileId, preset })
    });
    const data = await res.json();
    showJson('outJobs', data);
  } catch (e) {
    showJson('outJobs', { error: String(e) });
  }
}
window.transcode = transcode;

// --- LIST JOBS ---
async function listJobs() {
  try {
    const res = await fetch(baseUrl() + '/jobs?sort=createdAt&order=desc', {
      headers: state.token ? { 'Authorization': 'Bearer ' + state.token } : {}
    });
    const data = await res.json();
    showJson('outJobs', data);
  } catch (e) {
    showJson('outJobs', { error: String(e) });
  }
}
window.listJobs = listJobs;

// --- YOUTUBE RELATED ---
async function ytRelated() {
  $('ytThumbs').innerHTML = '';
  try {
    const q = ($('ytq').value || 'video transcoding').trim();
    const res = await fetch(baseUrl() + '/external/related?query=' + encodeURIComponent(q), {
      headers: state.token ? { 'Authorization': 'Bearer ' + state.token } : {}
    });
    const data = await res.json();
    showJson('outYT', data);

    const items = data?.items || data?.results || [];
    const html = items.map(it => {
      const title = it.title || it.snippet?.title || '';
      const thumb = it.thumbnail || it.snippet?.thumbnails?.medium?.url || it.snippet?.thumbnails?.default?.url || '';
      const url = it.url || (it.id?.videoId ? `https://www.youtube.com/watch?v=${it.id.videoId}` : '');
      return `
        <div style="margin-bottom:12px">
          ${thumb ? `<img src="${thumb}" alt="thumb">` : ''}
          <div><a href="${url}" target="_blank" rel="noopener">${title}</a></div>
        </div>`;
    }).join('');
    $('ytThumbs').innerHTML = html || '<div>No results</div>';
  } catch (e) {
    showJson('outYT', { error: String(e) });
  }
}
window.ytRelated = ytRelated;

// Also wire event on DOM load (redundant but harmless)
window.addEventListener('DOMContentLoaded', () => {
  $('uploadBtn')?.addEventListener('click', uploadFile);
});
