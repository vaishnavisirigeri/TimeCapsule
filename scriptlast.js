 
// --- AUTH PROTECTION (minimal additions) ---
(function(){
  const LOGGED_KEY = 'tc_logged_user';
  const user = localStorage.getItem(LOGGED_KEY);
  // If not logged in, redirect to login page
  if(!user){
    // if this file is opened directly as a file:// in some browsers, replace with proper relative path if needed
    window.location.href = 'login.html';
  } else {
    // show user in top-right
    const ud = document.getElementById('userDisplay');
    if(ud) ud.textContent = `Hi, ${user}`;
  }

  // Logout button handler
  const logoutBtn = document.getElementById('logoutBtn');
  if(logoutBtn){
    logoutBtn.addEventListener('click', ()=> {
      localStorage.removeItem(LOGGED_KEY);
      window.location.href = 'login.html';
    });
  }
})();
// ====== LocalStorage keys ======
  const KEY_FAVS = 'tc_favorites';
  const KEY_MEMS = 'tc_memories';
  const KEY_LOCK = 'tc_locked';
  const KEY_PWD = 'tc_pwd'; // base64 demo only

  // ====== Helpers ======
  const load = (k) => JSON.parse(localStorage.getItem(k) || '[]');
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  // Simple base64 pwd storage (demo only)
  const setPwd = (pwd) => localStorage.setItem(KEY_PWD, btoa(pwd || ''));
  const getPwd = () => localStorage.getItem(KEY_PWD) || null;
  const checkPwd = (attempt) => getPwd() === btoa(atob(getPwd() || '') && attempt ? attempt : '');

  // Utility to read file as Data URL
  function readFileAsDataURL(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = () => rej();
      fr.readAsDataURL(file);
    });
  }

  // Theme toggle
  const themeToggle = document.getElementById('themeToggle');
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light');
    themeToggle.textContent = document.body.classList.contains('light') ? '🌞' : '🌙';
    localStorage.setItem('tc_theme', document.body.classList.contains('light') ? 'light' : 'dark');
  });
  // Load theme on start
  if(localStorage.getItem('tc_theme') === 'light') {
    document.body.classList.add('light');
    themeToggle.textContent = '🌞';
  }

  // Section and tab logic
  const landingPage = document.getElementById('landingPage');

  // Sections
  const favoritesSection = document.getElementById('favoritesSection');
  const memoriesSection = document.getElementById('memoriesSection');
  const lockedSection = document.getElementById('lockedSection');

  // Back buttons for each section
  document.getElementById('favBackBtn').onclick = () => goBackToLanding();
  document.getElementById('memBackBtn').onclick = () => goBackToLanding();
  document.getElementById('lockedBackBtn').onclick = () => goBackToLanding();

  function goBackToLanding() {
    landingPage.style.display = 'flex';
    favoritesSection.classList.remove('active');
    memoriesSection.classList.remove('active');
    lockedSection.classList.remove('active');
  }

  // Landing buttons
  document.querySelectorAll('.landing-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      landingPage.style.display = 'none';
      const section = btn.dataset.section;
      if(section === 'favorites') {
        favoritesSection.classList.add('active');
        activateTab('favoritesTabs', 'favAdd');
        renderFavoritesGrid();
      } else if(section === 'memories') {
        memoriesSection.classList.add('active');
        activateTab('memoriesTabs', 'memAdd');
        renderMemories();
      } else if(section === 'locked') {
        lockedSection.classList.add('active');
        activateTab('lockedTabs', 'lockAdd');
        renderLockedGrid(false);
      }
    });
  });

  // Tab switching function
  function activateTab(tabContainerId, tabName) {
    const tabContainer = document.getElementById(tabContainerId);
    if(!tabContainer) return;
    const buttons = tabContainer.querySelectorAll('.tab-btn:not([id$="BackBtn"])');
    buttons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    // Show related panel
    const sectionContainer = tabContainer.closest('.section-container');
    if(!sectionContainer) return;
    sectionContainer.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === tabName);
    });
  }

  // Attach tab click handlers
  document.querySelectorAll('.tab-btn').forEach(btn => {
    if(btn.id.endsWith('BackBtn')) return; // skip back buttons
    btn.addEventListener('click', e => {
      const parentTabs = btn.parentElement.id;
      const tabName = btn.dataset.tab;
      activateTab(parentTabs, tabName);
      // render on tab switch
      if(parentTabs === 'favoritesTabs' && tabName === 'favView') {
        renderFavoritesGrid();
      }
      if(parentTabs === 'memoriesTabs') {
        if(tabName === 'memUpcoming') renderMemories(true);
        else if(tabName === 'memUnlocked') renderMemories(false);
      }
      if(parentTabs === 'lockedTabs' && tabName === 'lockView') {
        renderLockedGrid(false);
      }
    });
  });

  // ===== Favorites Logic =====
  const favFile = document.getElementById('favFile');
  const favUrl = document.getElementById('favUrl');
  const favCaption = document.getElementById('favCaption');
  const addFavBtn = document.getElementById('addFav');
  const favGrid = document.getElementById('favGrid');

  addFavBtn.addEventListener('click', async () => {
    let imgSrc = '';
    if(favFile.files.length) {
      try {
        imgSrc = await readFileAsDataURL(favFile.files[0]);
      } catch {
        alert('Failed to read file');
        return;
      }
    } else if(favUrl.value.trim()) {
      imgSrc = favUrl.value.trim();
    } else {
      alert('Please provide a file or URL');
      return;
    }
    const caption = favCaption.value.trim();
    const favorites = load(KEY_FAVS);
    favorites.push({ imgSrc, caption });
    save(KEY_FAVS, favorites);

    // Clear inputs
    favFile.value = '';
    favUrl.value = '';
    favCaption.value = '';
    alert('Added to Favorites!');
  });

  function renderFavoritesGrid() {
    const favorites = load(KEY_FAVS);
    if(favorites.length === 0) {
      favGrid.innerHTML = '<p>No favorites yet.</p>';
      return;
    }
    favGrid.innerHTML = favorites.map(fav => `
      <div class="card">
        <img src="${fav.imgSrc}" alt="Favorite" />
        <div class="caption">${fav.caption || ''}</div>
      </div>
    `).join('');
  }

  // ===== Memories Logic =====
  const memFile = document.getElementById('memFile');
  const memUrl = document.getElementById('memUrl');
  const memNote = document.getElementById('memNote');
  const memDate = document.getElementById('memDate');
  const addMemBtn = document.getElementById('addMem');
  const memGridUpcoming = document.getElementById('memGridUpcoming');
  const memGridUnlocked = document.getElementById('memGridUnlocked');

  addMemBtn.addEventListener('click', async () => {
    let imgSrc = '';
    if(memFile.files.length) {
      try {
        imgSrc = await readFileAsDataURL(memFile.files[0]);
      } catch {
        alert('Failed to read file');
        return;
      }
    } else if(memUrl.value.trim()) {
      imgSrc = memUrl.value.trim();
    } else {
      alert('Please provide a file or URL');
      return;
    }
    if(!memDate.value) {
      alert('Please choose unlock date');
      return;
    }
    const note = memNote.value.trim();
    const unlockDate = memDate.value;

    const memories = load(KEY_MEMS);
    memories.push({ imgSrc, note, unlockDate });
    save(KEY_MEMS, memories);

    memFile.value = '';
    memUrl.value = '';
    memNote.value = '';
    memDate.value = '';

    alert('Memory created!');
  });

  function renderMemories(showUpcoming = true) {
    const memories = load(KEY_MEMS);
    const now = new Date();

    if(showUpcoming) {
      // upcoming = unlockDate > today
      const upcoming = memories.filter(m => new Date(m.unlockDate) > now);
      if(upcoming.length === 0) {
        memGridUpcoming.innerHTML = '<p>No upcoming memories.</p>';
        return;
      }
      memGridUpcoming.innerHTML = upcoming.map(mem => `
        <div>
        <div class="card blurred" style="position: relative;">
          <img src="${mem.imgSrc}" alt="Memory" />
          <div class="caption">${mem.note || ''}</div></div>
          <div class="mem-overlay,card" >
            🔒 Locked until<br>${new Date(mem.unlockDate).toLocaleDateString()}
         </div>
        </div>
      `).join('');
    } else {
      // unlocked = unlockDate <= today
      const unlocked = memories.filter(m => new Date(m.unlockDate) <= now);
      if(unlocked.length === 0) {
        memGridUnlocked.innerHTML = '<p>No unlocked memories.</p>';
        return;
      }
      memGridUnlocked.innerHTML = unlocked.map(mem => `
        <div class="card">
          <img src="${mem.imgSrc}" alt="Memory" />
          <div class="caption">${mem.note || ''}</div>
        </div>
      `).join('');
    }
  }

  // ===== Locked Vault Logic =====
  const vaultPwdInput = document.getElementById('vaultPwd');
  const setPwdBtn = document.getElementById('setPwd');
  const pwdStatus = document.getElementById('pwdStatus');

  const lockFile = document.getElementById('lockFile');
  const lockUrl = document.getElementById('lockUrl');
  const lockCaption = document.getElementById('lockCaption');
  const addLockBtn = document.getElementById('addLock');

  const vaultOpenPwd = document.getElementById('vaultOpenPwd');
  const openVaultBtn = document.getElementById('openVault');
  const closeVaultBtn = document.getElementById('closeVault');
  const lockedGrid = document.getElementById('lockedGrid');

  let vaultUnlocked = false;

  setPwdBtn.addEventListener('click', () => {
    const pwd = vaultPwdInput.value.trim();
    if(!pwd) {
      alert('Please enter a password');
      return;
    }
    setPwd(pwd);
    pwdStatus.textContent = 'Password Set! Keep it safe.';
    vaultPwdInput.value = '';
  });

  addLockBtn.addEventListener('click', async () => {
    if(!vaultUnlocked) {
      alert('Unlock vault first by entering password in View tab!');
      return;
    }
    let imgSrc = '';
    if(lockFile.files.length) {
      try {
        imgSrc = await readFileAsDataURL(lockFile.files[0]);
      } catch {
        alert('Failed to read file');
        return;
      }
    } else if(lockUrl.value.trim()) {
      imgSrc = lockUrl.value.trim();
    } else {
      alert('Please provide a file or URL');
      return;
    }
    const caption = lockCaption.value.trim();
    const locked = load(KEY_LOCK);
    locked.push({ imgSrc, caption });
    save(KEY_LOCK, locked);

    lockFile.value = '';
    lockUrl.value = '';
    lockCaption.value = '';
    alert('Added to Locked Vault!');
    renderLockedGrid(true);
  });

  openVaultBtn.addEventListener('click', () => {
    const attempt = vaultOpenPwd.value.trim();
    if(!attempt) {
      alert('Enter password to unlock');
      return;
    }
    const savedPwdBase64 = localStorage.getItem(KEY_PWD);
    if(!savedPwdBase64) {
      alert('No password set. Set one first in Add tab');
      return;
    }
    if(btoa(atob(savedPwdBase64)) === btoa(attempt)) {
      vaultUnlocked = true;
      alert('Vault unlocked!');
      renderLockedGrid(true);
    } else {
      alert('Wrong password!');
    }
    vaultOpenPwd.value = '';
  });

  closeVaultBtn.addEventListener('click', () => {
    vaultUnlocked = false;
    lockedGrid.innerHTML = '<p>Vault is locked. Enter password to view photos.</p>';
  });

  function renderLockedGrid(showUnlockedOnly) {
    if(!vaultUnlocked) {
      lockedGrid.innerHTML = '<p>Vault is locked. Enter password to view photos.</p>';
      return;
    }
    const locked = load(KEY_LOCK);
    if(locked.length === 0) {
      lockedGrid.innerHTML = '<p>No locked photos.</p>';
      return;
    }
    lockedGrid.innerHTML = locked.map(item => `
      <div class="card">
        <img src="${item.imgSrc}" alt="Locked Photo" />
        <div class="caption">${item.caption || ''}</div>
        <button onclick="removeLockedPhoto('${item.imgSrc}')">Delete</button>
      </div>
    `).join('');
  }

  // Delete locked photo (by image src)
  window.removeLockedPhoto = function(src) {
    if(!vaultUnlocked) {
      alert('Unlock vault first!');
      return;
    }
    let locked = load(KEY_LOCK);
    locked = locked.filter(item => item.imgSrc !== src);
    save(KEY_LOCK, locked);
    renderLockedGrid(true);
  };

  // Initialize: show landing
  goBackToLanding();