'use strict';

const repo = 'OchiDO352/DatabaseCraft-Releases';
const releases = 'https://github.com/' + repo + '/releases/';
const api = 'https://api.github.com/repos/' + repo + '/releases/latest';
const button = document.getElementById('download');
const details = document.getElementById('details');
const notice = document.getElementById('notice');
const thai = /^th(?:-|$)/i.test(navigator.language);

if (thai) {
  document.documentElement.lang = 'th';
  document.title = 'ดาวน์โหลด DatabaseCraft สำหรับ Windows x64';
  document.getElementById('intro').textContent = 'เครื่องมือเขียน SQL และจัดการฐานข้อมูล';
  document.getElementById('databases').setAttribute('aria-label', 'ฐานข้อมูลที่รองรับ');
  document.getElementById('label').textContent = 'ดาวน์โหลดสำหรับ Windows';
}

// Always build the URL from a stable version. Never take a link from storage or API data.
function installerLink(tag) {
  if (typeof tag !== 'string' || !/^v(0|[1-9]\d{0,4})(\.(0|[1-9]\d{0,4})){2}$/.test(tag) ||
      tag.slice(1).split('.').some(n => Number(n) > 65535)) {
    throw new Error('Invalid version');
  }
  const name = 'DatabaseCraft-' + tag.slice(1) + '-Setup.exe';
  return { tag, name, url: releases + 'download/' + tag + '/' + name };
}

function installer(link, size) {
  if (!Number.isSafeInteger(size) || size <= 0 || size > 512 * 1024 * 1024) {
    throw new Error('Invalid installer size');
  }
  return { ...link, size };
}

function readRelease(data) {
  if (data.draft !== false || data.prerelease !== false ||
      data.html_url !== releases + 'tag/' + data.tag_name ||
      !Number.isFinite(Date.parse(data.published_at))) throw new Error('Invalid release');

  const expected = installerLink(data.tag_name);
  function asset(suffix) {
    const matches = data.assets.filter(a => a.name === expected.name + suffix);
    if (matches.length !== 1 || matches[0].state !== 'uploaded' ||
        matches[0].browser_download_url !== expected.url + suffix) {
      throw new Error('Missing or invalid asset');
    }
    return matches[0];
  }
  // The desktop updater uses this same asset pair and verifies the signature on download.
  if (asset('.sig').size !== 64) throw new Error('Invalid signature size');
  return installer(expected, asset('').size);
}

const cacheKey = 'DatabaseCraft-Releases.lastInstaller';
let current = { name: button.download, url: button.href, text: details.textContent };
try {
  const cached = JSON.parse(localStorage.getItem(cacheKey));
  if (cached) current = installer(installerLink(cached.tag), cached.size);
} catch { /* Browser storage is optional. */ }

let lastCheck = 0;
async function refresh() {
  if (document.body.dataset.state === 'loading') return;
  lastCheck = Date.now();
  document.body.dataset.state = 'loading';
  button.setAttribute('aria-disabled', 'true');
  button.removeAttribute('href');
  notice.textContent = '';
  details.textContent = thai ? 'กำลังตรวจสอบเวอร์ชันล่าสุด…' : 'Checking for the latest version…';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(api, {
      credentials: 'omit', redirect: 'error', cache: 'no-cache', signal: controller.signal
    });
    if (!response.ok) throw new Error('Release unavailable');
    current = readRelease(await response.json());
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ tag: current.tag, size: current.size }));
    } catch { /* Continue without an offline cache. */ }
    document.body.dataset.state = 'ready';
  } catch {
    document.body.dataset.state = 'fallback';
    notice.textContent = thai
      ? 'ตรวจสอบรุ่นล่าสุดไม่ได้ ปุ่มนี้จะดาวน์โหลดรุ่นที่แสดงอยู่'
      : 'Could not check for updates. The button downloads the version shown.';
  } finally {
    clearTimeout(timer);
    button.href = current.url;
    button.download = current.name;
    button.removeAttribute('aria-disabled');
    details.textContent = current.text ||
      current.tag + ' · x64 · ' + (current.size / 1e6).toFixed(1) + ' MB · .exe';
  }
}

refresh();
function refreshIfStale() {
  if (!document.hidden && Date.now() - lastCheck >= 10 * 60 * 1000) refresh();
}
document.addEventListener('visibilitychange', refreshIfStale);
window.addEventListener('pageshow', refreshIfStale);
window.addEventListener('online', refresh);
setInterval(refreshIfStale, 10 * 60 * 1000);

// Static contour lines on the outer edges, drawn once without an animation loop.
const waves = document.getElementById('waves');
for (let i = 0; i <= 32; i++) {
  const t = i / 32;
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', [
    'M -10', 235 + t * 365, 'C 190', 205 + t * 340, '305', 690 - t * 355, '645', 595 + t * 105,
    'M 965', 470 + t * 170, 'C 1290', 735 - t * 290, '1350', 185 + t * 490, '1610', 280 + t * 300
  ].join(' '));
  line.setAttribute('opacity', .15 + .19 * Math.sin(Math.PI * t));
  line.setAttribute('vector-effect', 'non-scaling-stroke');
  waves.appendChild(line);
}
