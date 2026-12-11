'use strict';
/*
 * Moonlit Tank Battle - main menu, profile, shop and save data.
 * Loaded before game.js. The two scripts talk only through window.Moonlit:
 *   Moonlit.menu.*  is provided here and called by the game
 *   Moonlit.game.*  is provided by game.js and called from here
 */
window.Moonlit = window.Moonlit || {};

(() => {
  const $ = (id) => document.getElementById(id);
  const intro = $('intro');
  const home = $('home');
  const stage = $('stage');
  const drift = $('drift');
  const layer = $('feature-modal');
  const rotateHint = $('rotate');

  /* ---------- static data ---------- */
  const SAVE_KEY = 'moonlitTankSave';
  const SAVE_VERSION = 4;
  const MAX_HE_LEVEL = 3;
  const COINS_PER_KILL = 40;
  const WIN_BONUS = 150;
  // Exchange keeps a small fee each way so it can't be cycled for free value.
  const COINS_TO_GEMS = { coins: 1000, gems: 20 };
  const GEMS_TO_COINS = { gems: 25, coins: 1000 };

  const MODES = {
    deathmatch: { label: 'DEATHMATCH', sec: 165 },
    endurance: { label: 'ENDURANCE', sec: 240 },
    blitz: { label: 'BLITZ', sec: 90 },
  };
  const SKINS = {
    green: { name: 'FIELD GREEN', cost: 0, unit: 'coins' },
    desert: { name: 'DESERT CAMO', cost: 1200, unit: 'coins' },
    blue: { name: 'FROST BLUE', cost: 40, unit: 'gems' },
  };
  const MISSIONS = [
    { id: 'deploy', flag: 'paid', label: 'Deploy for battle', goal: 1, prog: (d) => d.runs, reward: { coins: 250 }, text: '250 coins' },
    { id: 'kills', flag: 'paidKills', label: 'Destroy 5 hostiles (lifetime)', goal: 5, prog: (d) => d.kills, reward: { gems: 10 }, text: '10 gems' },
  ];
  const ACHIEVEMENTS = [
    { id: 'first_battle', label: 'First deployment', goal: 1, progress: (s) => s.runs, reward: { coins: 300 }, text: '300 coins' },
    { id: 'ace', label: 'Ace tanker', goal: 25, progress: (s) => s.kills, reward: { gems: 15 }, text: '15 gems' },
    { id: 'veteran', label: 'Veteran commander', goal: 10, progress: (s) => s.wins, reward: { coins: 1200 }, text: '1,200 coins' },
  ];
  const EVENTS = [
    { title: 'WINTER WARFARE', text: 'A frozen ridgeline at night. Frost Blue paint blends in nicely - visit the paint bay before you deploy.' },
    { title: 'MOONLIT FRONT', text: 'Full-moon front line. Two hostiles hold the slope and a third rolls in as reinforcements a few seconds into the fight.' },
    { title: 'NIGHT WATCH', text: 'Hold position under the watchtower. Pick Blitz (90 s) for a quick patrol or Endurance (240 s) for the long watch.' },
  ];
  const CONTROLS = [
    ['Move', 'A / D or arrow keys'],
    ['Aim', 'Click or tap the field (T toggles auto-aim)'],
    ['Fire', 'Space, or hold FIRE'],
    ['Abilities', '1 repair, 2 shield, 3 airstrike'],
    ['Ammo', 'Q armor piercing, E high explosive'],
    ['Pause', 'Esc or P'],
  ];

  /* ---------- save data ---------- */
  function createStorageId() {
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  const DEFAULTS = {
    v: SAVE_VERSION,
    storage_id: createStorageId(),
    name: 'Commander',
    coins: 1000,
    gems: 20,
    daily: '',
    free: '',
    runs: 0,
    kills: 0,
    best: 0,
    wins: 0,
    xp: 0,
    level: 1,
    achievements: [],
    paid: false,
    paidKills: false,
    skin: 'green',
    skins: ['green'],
    he: 0,
    mode: 'deathmatch',
    sound: true,
    aim: true,
    history: [],
  };

  let storageOk = true;
  let backendOk = !!window.MoonlitBackend;
  let activeStorageId = '';
  let databaseRevision = 0;
  let backendQueue = Promise.resolve();
  function normalizeSave(saved) {
    const data = Object.assign({}, DEFAULTS, saved && typeof saved === 'object' ? saved : {});
    // Preserve the old win-based rank for existing v3 saves when adding XP.
    if (saved && Number(saved.v) < 4 && !Number.isFinite(Number(saved.level))) {
      data.level = 1 + Math.floor(Math.max(0, Number(saved.wins) || 0) / 2);
    }
    data.v = SAVE_VERSION;
    data.storage_id = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(data.storage_id || ''))
      ? data.storage_id
      : createStorageId();
    data.name = String(data.name || DEFAULTS.name).slice(0, 18);
    data.coins = Math.max(0, Math.floor(Number(data.coins) || 0));
    data.gems = Math.max(0, Math.floor(Number(data.gems) || 0));
    for (const key of ['runs', 'kills', 'best', 'wins']) data[key] = Math.max(0, Math.floor(Number(data[key]) || 0));
    data.xp = Math.max(0, Math.floor(Number(data.xp) || 0));
    data.level = Math.max(1, Math.floor(Number(data.level) || 1));
    if (!Array.isArray(data.achievements)) data.achievements = [];
    data.achievements = [...new Set(data.achievements.filter((id) => ACHIEVEMENTS.some((a) => a.id === id)))];
    if (!Array.isArray(data.skins) || !data.skins.includes('green')) data.skins = ['green'].concat(Array.isArray(data.skins) ? data.skins : []);
    data.skins = [...new Set(data.skins.filter((skin) => SKINS[skin]))];
    if (!data.skins.includes('green')) data.skins.unshift('green');
    if (!SKINS[data.skin] || !data.skins.includes(data.skin)) data.skin = 'green';
    if (!MODES[data.mode]) data.mode = 'deathmatch';
    if (!Array.isArray(data.history)) data.history = [];
    data.history = data.history.slice(0, 10).filter((run) => run && Number.isFinite(Number(run.k)));
    data.he = Math.max(0, Math.min(MAX_HE_LEVEL, Number(data.he) || 0));
    data.paid = !!data.paid;
    data.paidKills = !!data.paidKills;
    data.sound = data.sound !== false;
    data.aim = data.aim !== false;
    return data;
  }

  function load() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    } catch (e) {
      storageOk = false;
    }
    return normalizeSave(saved);
  }
  let d = load();
  activeStorageId = d.storage_id;
  const backendReady = (async () => {
    if (!window.MoonlitBackend) { backendOk = false; return; }
    try {
      const stored = await window.MoonlitBackend.load(d.storage_id, d);
      d = normalizeSave(stored.save);
      activeStorageId = d.storage_id;
      databaseRevision = stored.revision;
      backendOk = true;
      save(stored.exists ? 'save_migration' : 'local_save_import');
    } catch (_) {
      backendOk = false;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch (_) { storageOk = false; }
      updateLive();
    }
  })();

  function save(reason = 'save') {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    } catch (e) {
      storageOk = false; // private mode / quota: keep playing, just don't persist
    }
    updateLive();
    if (backendOk && window.MoonlitBackend) {
      const snapshot = JSON.parse(JSON.stringify(d));
      backendQueue = backendQueue.then(async () => {
        if (snapshot.storage_id !== activeStorageId) {
          const existing = await window.MoonlitBackend.load(snapshot.storage_id, snapshot);
          activeStorageId = snapshot.storage_id;
          databaseRevision = existing.revision;
        }
        const result = await window.MoonlitBackend.commit(snapshot, reason, databaseRevision, createStorageId());
        databaseRevision = result.revision;
      }).catch(() => { backendOk = false; });
    }
  }

  // The menu art is a flat image, so the numbers on it are drawn here.
  function updateLive() {
    const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
    set('live-name', esc(d.name));
    set('live-level', `<span>Lv. ${level()}</span><i class="xp"><b style="width:${Math.min(100, d.xp / (level() * 250) * 100)}%"></b></i>`);
    set('live-coins', fmt(d.coins));
    set('live-gems', fmt(d.gems));
    set('live-mode', MODES[d.mode].label);
  }

  /* ---------- small helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => new Date().toLocaleDateString();
  const level = () => d.level;
  const addXp = (amount) => {
    d.xp += amount;
    let levels = 0;
    while (d.xp >= d.level * 250) {
      d.xp -= d.level * 250;
      d.level++;
      levels++;
      d.coins += 200;
      d.gems += 2;
    }
    return levels;
  };
  const fmt = (n) => Number(n).toLocaleString();
  const tile = (a, b) => `<div class="feature-tile"><b>${a}</b>${b}</div>`;
  const row = (a, b) => `<div class="feature-row"><span>${a}</span><b>${b}</b></div>`;
  const note = (msg) => (msg ? `<p class="note" role="alert">${esc(msg)}</p>` : '');
  const button = (label, attrs, cls = '', disabled = false) =>
    `<button class="feature-btn ${cls}" ${attrs}${disabled ? ' disabled' : ''}>${label}</button>`;
  const heCost = () => 500 * (d.he + 1);
  const heButton = () =>
    d.he >= MAX_HE_LEVEL
      ? button('MAX LEVEL', 'data-do="upgrade"', 'gold', true)
      : button(`UPGRADE · ${fmt(heCost())} COINS`, 'data-do="upgrade"', 'gold');

  /* ---------- dialogs ---------- */
  let lastFocus = null;
  let currentPanel = null;

  function open(title, body) {
    if (layer.hidden) lastFocus = document.activeElement;
    layer.innerHTML =
      '<section class="feature-card">' +
      `<header class="feature-head"><h2 id="feature-title">${title}</h2>` +
      '<button class="feature-close" data-do="close" aria-label="Close">CLOSE ✕</button></header>' +
      `<div class="feature-copy">${body}</div></section>`;
    layer.hidden = false;
    const first = layer.querySelector('.feature-input, .feature-btn:not([disabled]), .feature-close');
    if (first) first.focus();
  }

  function close() {
    layer.hidden = true;
    currentPanel = null;
    if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) lastFocus.focus();
  }

  function show(panel, msg) {
    currentPanel = panel;
    const n = note(msg);

    if (panel === 'profile') {
      open(
        'COMMANDER PROFILE',
        `<div class="feature-grid">${tile('RANK', 'Level ' + level())}${tile('XP', `${d.xp} / ${level() * 250}`)}${tile('BATTLES', `${d.runs} deployed · ${d.wins} victories`)}${tile('BEST RUN', d.best + ' kills')}</div>` +
          '<label for="name">Callsign</label>' +
          `<input id="name" class="feature-input" maxlength="18" value="${esc(d.name)}" autocomplete="off">` +
          button('SAVE', 'data-do="name"', 'gold') +
          `<p class="storage-id-line">Local save ID <code>${esc(d.storage_id)}</code></p>` + n
      );
    } else if (panel === 'coins' || panel === 'gems') {
      open(
        'FIELD WALLET',
        `<div class="feature-grid">${tile('GOLD COINS', fmt(d.coins))}${tile('GEMS', fmt(d.gems))}</div>` +
          `<p>Earn coins in battle: ${COINS_PER_KILL} per kill, +${WIN_BONUS} for a victory.</p>` +
          `<div class="feature-actions col">${button(`EXCHANGE ${fmt(COINS_TO_GEMS.coins)} COINS FOR ${COINS_TO_GEMS.gems} GEMS`, 'data-do="buygems"', 'gold')}` +
          `${button(`EXCHANGE ${GEMS_TO_COINS.gems} GEMS FOR ${fmt(GEMS_TO_COINS.coins)} COINS`, 'data-do="buycoins"')}</div>` + n
      );
    } else if (panel === 'settings') {
      open(
        'SETTINGS',
        row('Sound effects', button(d.sound ? 'ON' : 'OFF', 'data-do="sound"')) +
          row('Auto aim', button(d.aim ? 'ON' : 'OFF', 'data-do="aim"')) +
          row('Local database', backendOk ? 'IndexedDB ready' : 'Browser save fallback') +
          `<div class="storage-tools"><p>Local save ID</p><code>${esc(d.storage_id)}</code><div class="feature-actions">` +
          button('COPY ID', 'data-do="copy-id"') +
          button('EXPORT BACKUP', 'data-do="export-save"') +
          button('IMPORT BACKUP', 'data-do="import-save"') +
          button('WALLET HISTORY', 'data-do="ledger"') +
          '</div><input id="save-file" type="file" accept="application/json,.json" hidden></div>' +
          '<p class="offline-note">Local-only save; no account or server. Export a backup to move progress to another device. Visit the game online once, then install it from your browser menu for offline play.</p>' +
          '<p><b>Controls</b></p><ul class="controls-list">' +
          CONTROLS.map(([k, v]) => `<li><b>${k}:</b> ${v}</li>`).join('') +
          '</ul>' +
          (storageOk ? '' : '<p class="note">Saving is unavailable in this browser mode, so progress will reset when you close the page.</p>')
      );
    } else if (panel === 'daily') {
      const done = d.daily === today();
      open(
        'DAILY REWARDS',
        `<div class="feature-grid">${tile('TODAY', '250 coins')}${tile('BONUS', '10 gems')}</div>` +
          button(done ? 'CLAIMED TODAY' : 'CLAIM DAILY REWARD', 'data-do="daily"', 'gold', done)
      );
    } else if (panel === 'missions') {
      open(
        'MISSIONS',
        MISSIONS.map((m) => {
          const p = Math.min(m.prog(d), m.goal);
          const claimed = d[m.flag];
          const ready = p >= m.goal && !claimed;
          return row(
            `${m.label}<small>${p}/${m.goal} · reward ${m.text}</small>`,
            button(claimed ? 'CLAIMED' : 'CLAIM', `data-do="mission" data-id="${m.id}"`, 'gold', !ready)
          );
        }).join('') + button('VIEW ACHIEVEMENTS', 'data-open="achievements"')
      );
    } else if (panel === 'achievements') {
      open('ACHIEVEMENTS', ACHIEVEMENTS.map((a) => {
        const progress = Math.min(a.progress(d), a.goal);
        const claimed = d.achievements.includes(a.id);
        const ready = progress >= a.goal && !claimed;
        return row(`${a.label}<small>${progress}/${a.goal} · reward ${a.text}</small>`,
          button(claimed ? 'CLAIMED' : ready ? 'CLAIM REWARD' : 'IN PROGRESS', `data-do="achievement" data-id="${a.id}"`, ready ? 'gold' : '', !ready));
      }).join(''));
    } else if (panel === 'leaderboard') {
      const runs = d.history
        .slice()
        .sort((a, b) => b.k - a.k || Number(b.w) - Number(a.w))
        .slice(0, 5);
      open(
        'YOUR BEST RUNS',
        `<div class="feature-grid">${tile('CALLSIGN', esc(d.name))}${tile('BEST RUN', d.best + ' kills')}${tile('VICTORIES', d.wins)}</div>` +
          (runs.length
            ? runs
                .map((r, i) => row(`${i + 1} · ${(MODES[r.m] || MODES.deathmatch).label}`, `${r.k} kills${r.w ? ' · victory' : ''}`))
                .join('')
            : '<p>No battles recorded yet. Deploy to set your first score.</p>') +
          '<small>Scores are stored in this device’s local save.</small>'
      );
    } else if (panel === 'event') {
      const e = EVENTS[eventIndex];
      open(e.title, `<p>${e.text}</p>` + button('PREVIOUS', 'data-do="prev"') + ' ' + button('NEXT EVENT', 'data-do="next"', 'gold'));
    } else if (panel === 'mode') {
      open(
        'BATTLE MODE',
        '<div class="feature-actions col">' +
          Object.entries(MODES)
            .map(([k, m]) => button(`${m.label} · ${m.sec} SEC${d.mode === k ? ' ✓' : ''}`, `data-mode="${k}"`, d.mode === k ? 'active' : ''))
            .join('') +
          '</div>'
      );
    } else if (panel === 'garage') {
      open(
        'GARAGE',
        row('Vehicle', 'M1A2_E VIPER') +
          row('Paint', SKINS[d.skin].name) +
          row('HE payload', `${6 + 2 * d.he} shells (upgrade level ${d.he}/${MAX_HE_LEVEL})`) +
          '<p>This is your only vehicle for now.</p>' +
          '<div class="feature-actions">' + button('CHANGE PAINT', 'data-open="skins"') + button('UPGRADES', 'data-open="upgrades"') + '</div>'
      );
    } else if (panel === 'skins') {
      open(
        'TANK PAINT & SKINS',
        Object.entries(SKINS)
          .map(([k, s]) => {
            const owned = d.skins.includes(k);
            const price = s.cost ? `${fmt(s.cost)} ${s.unit.toUpperCase()}` : 'FREE';
            const action = !owned
              ? button(`BUY · ${price}`, `data-skin="${k}"`, 'gold')
              : d.skin === k
                ? button('EQUIPPED ✓', `data-skin="${k}"`, 'active', true)
                : button('EQUIP', `data-skin="${k}"`);
            return row(`${s.name}<small>${owned ? 'Owned' : 'Locked'} · ${price}</small>`, action);
          })
          .join('') + n
      );
    } else if (panel === 'upgrades') {
      open('UPGRADES', row('HE payload capacity<small>level ' + d.he + '/' + MAX_HE_LEVEL + ' · +2 shells per level</small>', heButton()) + n);
    } else if (panel === 'shop') {
      open(
        'SUPPLY SHOP',
        row(`${fmt(GEMS_TO_COINS.coins)} coins`, button(`${GEMS_TO_COINS.gems} GEMS`, 'data-do="buycoins"')) +
          row(`${COINS_TO_GEMS.gems} gems`, button(`${fmt(COINS_TO_GEMS.coins)} COINS`, 'data-do="buygems"')) +
          row('HE payload upgrade<small>level ' + d.he + '/' + MAX_HE_LEVEL + '</small>', heButton()) + n
      );
    } else if (panel === 'freegems') {
      const done = d.free === today();
      open('FREE GEMS', tile('DAILY DROP', '10 gems') + button(done ? 'CLAIMED TODAY' : 'CLAIM 10 FREE GEMS', 'data-do="free"', 'gold', done));
    } else if (panel === 'ledger') {
      if (!backendOk || !window.MoonlitBackend) {
        open('LOCAL WALLET LEDGER', '<p>The IndexedDB ledger is unavailable. The game is using its browser save fallback.</p>');
        return;
      }
      open('LOCAL WALLET LEDGER', '<p>Loading transactions…</p>');
      window.MoonlitBackend.getLedger(d.storage_id).then((transactions) => {
        if (currentPanel !== 'ledger') return;
        const body = transactions.length
          ? transactions.map((tx) => row(
              `${esc(tx.reason.replaceAll('_', ' '))}<small>${new Date(tx.created_at).toLocaleString()}</small>`,
              `${tx.coins_delta >= 0 ? '+' : ''}${fmt(tx.coins_delta)} coins · ${tx.gems_delta >= 0 ? '+' : ''}${fmt(tx.gems_delta)} gems`
            )).join('')
          : '<p>No wallet transactions recorded yet.</p>';
        open('LOCAL WALLET LEDGER', body);
      }).catch(() => open('LOCAL WALLET LEDGER', '<p>Ledger storage is unavailable in this browser.</p>'));
    }
  }

  let eventIndex = 0;

  layer.addEventListener('click', (e) => {
    if (e.target === layer) return close();
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const a = b.dataset.do;

    if (b.dataset.open) return show(b.dataset.open);
    if (b.dataset.mode) {
      d.mode = b.dataset.mode;
      save('mode_selected');
      return show('mode');
    }
    if (b.dataset.skin) {
      const k = b.dataset.skin, s = SKINS[k];
      const alreadyOwned = d.skins.includes(k);
      if (!d.skins.includes(k)) {
        if (d[s.unit] < s.cost) return show('skins', `Not enough ${s.unit}: you need ${fmt(s.cost)}.`);
        d[s.unit] -= s.cost;
        d.skins.push(k);
      }
      d.skin = k;
      save(alreadyOwned ? `skin_equipped:${k}` : `skin_purchase:${k}`);
      return show('skins');
    }

    switch (a) {
      case 'close': return close();
      case 'prev': case 'next':
        eventIndex = (eventIndex + (a === 'next' ? 1 : EVENTS.length - 1)) % EVENTS.length;
        return show('event');
      case 'name':
        d.name = ((document.getElementById('name').value || '').trim() || 'Commander').slice(0, 18);
        save('profile_update');
        return show('profile');
      case 'sound': setSound(!d.sound); return show('settings');
      case 'aim': setAutoAim(!d.aim); return show('settings');
      case 'daily':
        if (d.daily === today()) return;
        d.daily = today(); d.coins += 250; d.gems += 10; save('daily_reward');
        return show('daily');
      case 'free':
        if (d.free === today()) return;
        d.free = today(); d.gems += 10; save('free_daily_reward_offline');
        return show('freegems');
      case 'mission': {
        const m = MISSIONS.find((x) => x.id === b.dataset.id);
        if (!m || d[m.flag] || m.prog(d) < m.goal) return;
        d[m.flag] = true;
        Object.keys(m.reward).forEach((k) => { d[k] += m.reward[k]; });
        save(`mission_reward:${m.id}`);
        return show('missions');
      }
      case 'achievement': {
        const achievement = ACHIEVEMENTS.find((item) => item.id === b.dataset.id);
        if (!achievement || d.achievements.includes(achievement.id) || achievement.progress(d) < achievement.goal) return;
        d.achievements.push(achievement.id);
        Object.entries(achievement.reward).forEach(([currency, amount]) => { d[currency] += amount; });
        save(`achievement_reward:${achievement.id}`);
        return show('achievements');
      }
      case 'buygems':
        if (d.coins < COINS_TO_GEMS.coins) return show(currentPanel, `Not enough coins: you need ${fmt(COINS_TO_GEMS.coins)}.`);
        d.coins -= COINS_TO_GEMS.coins; d.gems += COINS_TO_GEMS.gems; save('exchange_coins_for_gems');
        return show(currentPanel);
      case 'buycoins':
        if (d.gems < GEMS_TO_COINS.gems) return show(currentPanel, `Not enough gems: you need ${GEMS_TO_COINS.gems}.`);
        d.gems -= GEMS_TO_COINS.gems; d.coins += GEMS_TO_COINS.coins; save('exchange_gems_for_coins');
        return show(currentPanel);
      case 'upgrade': {
        if (d.he >= MAX_HE_LEVEL) return;
        if (d.coins < heCost()) return show(currentPanel, `Not enough coins: you need ${fmt(heCost())}.`);
        d.coins -= heCost(); d.he++; save('upgrade_he_payload');
        return show(currentPanel);
      }
      case 'copy-id':
        copyStorageId();
        return;
      case 'ledger':
        return show('ledger');
      case 'export-save':
        exportSave();
        return;
      case 'import-save':
        document.getElementById('save-file').click();
        return;
    }
  });

  layer.addEventListener('change', async (e) => {
    if (e.target.id !== 'save-file' || !e.target.files || !e.target.files[0]) return;
    try {
      const parsed = JSON.parse(await e.target.files[0].text());
      const incoming = parsed && parsed.format === 'moonlit-tank-battle-save' ? parsed.save : parsed;
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) throw new Error('This file is not a Moonlit Tank Battle save.');
      d = normalizeSave(incoming);
      save('backup_restore');
      show('settings', 'Backup restored. The imported local save ID is now active.');
    } catch (error) {
      show('settings', error.message || 'Could not read that backup file.');
    }
    e.target.value = '';
  });

  function copyStorageId() {
    const fallbackCopy = () => {
      const input = document.createElement('textarea');
      input.value = d.storage_id;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      const ok = document.execCommand('copy');
      input.remove();
      return ok;
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(d.storage_id).then(
        () => show('settings', 'Local save ID copied.'),
        () => show('settings', fallbackCopy() ? 'Local save ID copied.' : 'Select and copy the ID shown above.')
      );
    } else {
      show('settings', fallbackCopy() ? 'Local save ID copied.' : 'Select and copy the ID shown above.');
    }
  }

  function exportSave() {
    const backup = {
      format: 'moonlit-tank-battle-save',
      version: SAVE_VERSION,
      exported_at: new Date().toISOString(),
      save: d,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `moonlit-save-${d.storage_id.slice(0, 8)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    show('settings', 'Backup downloaded. Keep the JSON file somewhere safe.');
  }

  // Esc closes dialogs; Tab stays inside them.
  document.addEventListener('keydown', (e) => {
    if (layer.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return close();
    }
    if (e.key === 'Enter' && e.target.id === 'name') {
      e.preventDefault();
      return layer.querySelector('[data-do="name"]').click();
    }
    if (e.key === 'Tab') {
      const items = [...layer.querySelectorAll('button:not([disabled]), input')];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, true);

  /* ---------- settings shared with the game ---------- */
  function setSound(v) { d.sound = !!v; save('setting_sound'); }
  function setAutoAim(v) { d.aim = !!v; save('setting_auto_aim'); }

  /* ---------- menu <-> game ---------- */
  let started = false;
  let introTimer = 0;

  home.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (b) show(b.dataset.action);
  });

  $('play').addEventListener('click', () => {
    if (started) return;
    started = true;
    d.runs++;
    save('battle_started');
    Moonlit.game.start({ mode: d.mode, skin: d.skin, he: d.he, aim: d.aim, sound: d.sound, level: level(), name: d.name });
    rotateHint.classList.add('in-battle');
    intro.classList.add('off');
    clearTimeout(introTimer);
    introTimer = setTimeout(() => { intro.hidden = true; stopAmbience(); }, 420);
  });

  function showMenu() {
    started = false;
    clearTimeout(introTimer);
    rotateHint.classList.remove('in-battle');
    intro.hidden = false;
    $('loading').hidden = true;
    home.hidden = false;
    sizeAmbience();
    startAmbience();
    requestAnimationFrame(() => intro.classList.remove('off'));
  }

  Moonlit.menu = {
    show: showMenu,
    setSound,
    setAutoAim,
    // Called once per finished battle. Returns the coins earned.
    recordBattle(kills, won, mode) {
      const reward = kills * COINS_PER_KILL + (won ? WIN_BONUS : 0);
      kills = Math.max(0, Math.floor(Number(kills) || 0));
      d.kills += kills;
      d.best = Math.max(d.best, kills);
      if (won) d.wins++;
      d.coins += reward;
      const xpEarned = Math.max(0, kills) * 25 + (won ? 100 : 0);
      const levelsGained = addXp(xpEarned);
      d.history.unshift({ k: kills, w: !!won, m: mode, t: Date.now() });
      d.history.length = Math.min(d.history.length, 10);
      save('battle_reward');
      return { coins: reward, xp: xpEarned, levels: levelsGained };
    },
  };

  /* ---------- ambience (snow, smoke, lamp glow) ---------- */
  const amb = $('ambience');
  const actx = amb.getContext('2d');
  const art = $('menu-art');
  let vw = 0, vh = 0, box = { x: 0, y: 0, w: 1, h: 1 }, t = 0, flakes = [], smoke = [], running = false;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function sizeAmbience() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = window.innerWidth; vh = window.innerHeight;
    amb.width = Math.round(vw * dpr); amb.height = Math.round(vh * dpr);
    amb.style.width = vw + 'px'; amb.style.height = vh + 'px';
    actx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = stage.getBoundingClientRect();
    box = { x: r.left, y: r.top, w: r.width || vw, h: r.height || vh };
    flakes = Array.from({ length: Math.max(55, Math.floor((vw * vh) / 15000)) }, () => ({
      x: rnd(0, vw), y: rnd(0, vh), r: rnd(0.7, 2.2), v: rnd(0.22, 0.8), dr: rnd(-0.2, 0.2), a: rnd(0.2, 0.72), phase: rnd(0, 7),
    }));
    smoke = Array.from({ length: 13 }, () => ({ x: rnd(0.235, 0.32), phase: rnd(0, 6.28), speed: rnd(0.1, 0.28), size: rnd(8, 22) }));
  }

  function drawAmbience() {
    if (!running) return;
    requestAnimationFrame(drawAmbience);
    t += 0.012;
    actx.clearRect(0, 0, vw, vh);
    for (const q of smoke) {
      const rise = (t * q.speed * 9 + q.phase * 20) % 180;
      const alpha = Math.sin((Math.PI * rise) / 180) * 0.095;
      actx.fillStyle = `rgba(210,218,225,${alpha})`;
      actx.beginPath();
      actx.arc(box.x + q.x * box.w + Math.sin(t + q.phase) * 12, box.y + 0.56 * box.h - rise, q.size + rise * 0.13, 0, Math.PI * 2);
      actx.fill();
    }
    for (const f of flakes) {
      f.y += f.v;
      f.x += f.dr + Math.sin(t + f.phase) * 0.22;
      if (f.y > vh + 3) { f.y = -4; f.x = rnd(0, vw); }
      if (f.x < 0) f.x = vw;
      if (f.x > vw) f.x = 0;
      actx.fillStyle = `rgba(231,242,255,${f.a * (0.7 + 0.3 * Math.sin(t * 2 + f.phase))})`;
      actx.beginPath();
      actx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      actx.fill();
    }
    const x = box.x + box.w * 0.487, y = box.y + box.h * 0.39;
    const g = actx.createRadialGradient(x, y, 1, x, y, 58);
    g.addColorStop(0, `rgba(255,247,180,${0.18 + 0.12 * Math.sin(t * 2) + 0.04 * Math.sin(t * 7)})`);
    g.addColorStop(0.25, 'rgba(255,186,62,.16)');
    g.addColorStop(1, 'rgba(255,151,35,0)');
    actx.fillStyle = g;
    actx.beginPath();
    actx.arc(x, y, 58, 0, Math.PI * 2);
    actx.fill();
  }

  function startAmbience() {
    if (running) return;
    running = true;
    requestAnimationFrame(drawAmbience);
  }
  function stopAmbience() { running = false; }

  window.addEventListener('resize', () => { if (!home.hidden) sizeAmbience(); });
  window.addEventListener('pointermove', (e) => {
    if (home.hidden) return;
    drift.style.setProperty('--mx', ((e.clientX / window.innerWidth - 0.5) * 7).toFixed(1) + 'px');
    drift.style.setProperty('--my', ((e.clientY / window.innerHeight - 0.5) * 5).toFixed(1) + 'px');
  });

  /* ---------- boot: wait for the art and font instead of a fake timer ---------- */
  function boot() {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const artReady = art.decode ? art.decode().catch(() => {}) : new Promise((r) => { art.onload = art.onerror = r; });
    const fontReady = document.fonts && document.fonts.load ? document.fonts.load('700 20px Rubik').catch(() => {}) : Promise.resolve();
    Promise.race([Promise.all([artReady, fontReady, backendReady, wait(400)]), wait(5000)]).then(() => {
      $('loading').hidden = true;
      home.hidden = false;
      sizeAmbience();
      startAmbience();
    });
  }
  updateLive();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }
  boot();
})();
