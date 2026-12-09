/**
 * Magic Library — Main Game Controller
 * Works seamlessly both offline (file://) and deployed on GitHub Pages (https://).
 * All event listeners bind immediately on DOMContentLoaded without waiting for Firebase.
 */

(function (global) {
  const ML = (global.MagicLibrary = global.MagicLibrary || {});

  // ==========================================================================
  // APPLICATION STATE
  // ==========================================================================
  const state = {
    gameData: null,
    playerName: '',
    playerId: null,
    roomCode: null, // 'SOLO' or 6-char room code
    roomUnsub: null,
    roomPlayers: [],

    // Progression
    unlockedLevel: 1, // 1..5
    completedLevels: new Set(),
    levelBestScores: {}, // levelId -> best score earned for that level
    endingBonusAwarded: false,
    endingNote: '',

    // Active Gameplay Session
    activeLevelIndex: 0,
    activeQuestionIndex: 0,
    currentLevelScore: 0,
    questionResults: [],
    questionStartTime: 0,
    questionAnswered: false,
    mobileStoryOpen: true
  };

  const ENCOURAGING_MESSAGES = [
    'Splendid work, young scholar! Your reading magic grows stronger!',
    'Hoo-hoo! Brilliant answer! The ancient books are glowing for you!',
    'Spot on! You read that parchment like a true Grand Librarian!',
    'Magnificent! Barnaby pours you a fresh cup of starlight tea!',
    'Right on target! Keep that sharp focus going!'
  ];

  let views = {};
  let teacherEditorInstance = null;

  // ==========================================================================
  // INITIALIZATION (Non-blocking on DOMContentLoaded)
  // ==========================================================================
  function bootstrap() {
    state.gameData = ML.cloneDefaultGameData();

    views = {
      lobby: document.getElementById('view-lobby'),
      waiting: document.getElementById('view-waiting'),
      map: document.getElementById('view-map'),
      gameplay: document.getElementById('view-gameplay'),
      writing: document.getElementById('view-writing-scroll'),
      victory: document.getElementById('view-victory')
    };

    // 1. Immediately bind all UI controls, BGM & SFX buttons (never blocked by Firebase!)
    updateBgmButtonUI();
    updateSoundButtonUI();
    ML.sound.initBgmAutoplayUnlock();
    bindGlobalEvents();

    // 2. Initialize PIN-protected Teacher Editor immediately
    teacherEditorInstance = new ML.TeacherEditor({
      getCurrentData: () => state.gameData,
      onDataSaved: (newData) => {
        state.gameData = newData;
        refreshActiveViewsAfterContentUpdate();
      },
      showToast
    });

    // 3. Restore saved player name convenience
    try {
      const savedName = localStorage.getItem('magic_library_last_name');
      if (savedName) {
        const nameInput = document.getElementById('input-player-name');
        if (nameInput) nameInput.value = savedName;
      }
    } catch (_) {}

    // 4. Show Lobby immediately
    switchView('lobby');

    // 5. Initialize Firebase/LocalStorage asynchronously in the background (3s timeout)
    initSyncInBackground();
  }

  async function initSyncInBackground() {
    try {
      const initInfo = await ML.dbLayer.initDataLayer();
      updateConnectionBadge(initInfo.mode, initInfo.message);
    } catch (_) {
      updateConnectionBadge('local', 'Local Mode (Offline Ready)');
    }

    // Subscribe to live cloud/local questions & stories
    ML.dbLayer.subscribeGameContent((content) => {
      state.gameData = content;
      refreshActiveViewsAfterContentUpdate();
    });
  }

  function updateConnectionBadge(mode, message) {
    const dot = document.getElementById('connection-dot');
    const text = document.getElementById('connection-text');
    if (text) text.textContent = message;
    if (dot) {
      dot.className =
        mode === 'firebase'
          ? 'w-2 h-2 rounded-full bg-emerald-400 inline-block shadow-[0_0_6px_#34D399]'
          : 'w-2 h-2 rounded-full bg-amber-400 inline-block';
    }
  }

  function refreshActiveViewsAfterContentUpdate() {
    if (views.map && !views.map.classList.contains('view-hidden')) {
      renderLevelMap();
    }
    if (views.gameplay && !views.gameplay.classList.contains('view-hidden') && !state.questionAnswered) {
      renderCurrentQuestion(false);
    }
  }

  // ==========================================================================
  // VIEW NAVIGATION & BACKGROUND SWITCHING
  // ==========================================================================
  function switchView(viewName) {
    Object.entries(views).forEach(([name, el]) => {
      if (el) el.classList.toggle('view-hidden', name !== viewName);
    });

    const isLobbyBg = viewName === 'lobby' || viewName === 'waiting';
    document.body.classList.toggle('bg-lobby-screen', isLobbyBg);
    document.body.classList.toggle('bg-gameplay-screen', !isLobbyBg);

    const inSession = viewName !== 'lobby';
    const roomPill = document.getElementById('hud-room-pill');
    if (roomPill) {
      roomPill.classList.toggle('hidden', !inSession);
      roomPill.classList.toggle('flex', inSession);
    }

    const showScoreHud = ['map', 'gameplay', 'writing', 'victory'].includes(viewName);
    const scorePill = document.getElementById('hud-score-pill');
    if (scorePill) {
      scorePill.classList.toggle('hidden', !showScoreHud);
      scorePill.classList.toggle('flex', showScoreHud);
    }

    const showRanksBtn = ['waiting', 'map', 'gameplay', 'writing', 'victory'].includes(viewName);
    const ranksBtn = document.getElementById('btn-open-leaderboard');
    if (ranksBtn) {
      ranksBtn.classList.toggle('hidden', !showRanksBtn);
    }

    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getTotalScore() {
    const levelSum = Object.values(state.levelBestScores).reduce((acc, v) => acc + v, 0);
    return levelSum + (state.endingBonusAwarded ? 50 : 0);
  }

  function updateScoreHUD() {
    const el = document.getElementById('hud-score-value');
    if (el) el.textContent = String(getTotalScore());
  }

  // ==========================================================================
  // GLOBAL EVENT BINDINGS
  // ==========================================================================
  function bindGlobalEvents() {
    // BGM ON/OFF toggle
    const bgmBtn = document.getElementById('btn-bgm-toggle');
    if (bgmBtn) {
      bgmBtn.addEventListener('click', handleToggleBgm);
    }

    // SFX ON/OFF toggle
    const soundBtn = document.getElementById('btn-sound-toggle');
    if (soundBtn) {
      soundBtn.addEventListener('click', handleToggleSfx);
    }

    // Home logo
    document.getElementById('btn-home-logo').addEventListener('click', () => {
      global.playSound('click');
      if (!views.lobby.classList.contains('view-hidden')) return;
      if (global.confirm('Return to Home Lobby? Your current session will close.')) {
        leaveCurrentSession();
      }
    });

    // Clickable HUD Room Code pill (copies room code)
    document.getElementById('hud-room-pill').addEventListener('click', () => {
      if (!state.roomCode || state.roomCode === 'SOLO') return;
      global.playSound('click');
      if (navigator.clipboard) {
        navigator.clipboard.writeText(state.roomCode).catch(() => {});
      }
      showToast(`Room code copied: ${state.roomCode}`);
    });

    // Lobby buttons
    document.getElementById('btn-create-room').addEventListener('click', handleCreateRoom);
    document.getElementById('btn-join-room').addEventListener('click', handleJoinRoom);
    document.getElementById('btn-solo-mode').addEventListener('click', handleSoloMode);

    // Uppercase room code input automatically & allow Enter to join
    const codeInput = document.getElementById('input-room-code');
    codeInput.addEventListener('input', () => {
      codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    });
    codeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleJoinRoom();
    });

    // Waiting lobby actions (if navigated to)
    document.getElementById('btn-copy-code').addEventListener('click', () => {
      if (!state.roomCode) return;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(state.roomCode).catch(() => {});
      }
      global.playSound('click');
      showToast(`Copied room code: ${state.roomCode}`);
    });

    document.getElementById('btn-enter-library').addEventListener('click', () => {
      global.playSound('levelup');
      renderLevelMap();
      switchView('map');
    });

    document.getElementById('btn-leave-room').addEventListener('click', () => {
      global.playSound('click');
      leaveCurrentSession();
    });

    // Map actions
    document.getElementById('btn-map-back-lobby').addEventListener('click', () => {
      global.playSound('click');
      if (global.confirm('Exit to Home Lobby?')) {
        leaveCurrentSession();
      }
    });

    document.getElementById('btn-map-victory').addEventListener('click', () => {
      global.playSound('levelup');
      renderVictoryScreen();
      switchView('victory');
    });

    // Gameplay actions
    document.getElementById('btn-back-to-map').addEventListener('click', () => {
      global.playSound('click');
      renderLevelMap();
      switchView('map');
    });

    document.getElementById('btn-next-question').addEventListener('click', () => {
      global.playSound('click');
      advanceQuestionOrFinishLevel();
    });

    // Mobile story toggle
    document.getElementById('btn-toggle-mobile-story').addEventListener('click', () => {
      global.playSound('click');
      state.mobileStoryOpen = !state.mobileStoryOpen;
      applyMobileStoryVisibility();
    });

    // Level 5 Writing Scroll
    const endingInput = document.getElementById('input-ending-scroll');
    endingInput.addEventListener('input', () => {
      const words = endingInput.value.trim().split(/\s+/).filter(Boolean).length;
      document.getElementById('ending-word-count').textContent = `${words} word${words === 1 ? '' : 's'}`;
    });

    document.getElementById('btn-save-ending').addEventListener('click', () => {
      const text = endingInput.value.trim();
      if (text.length > 0 && !state.endingBonusAwarded) {
        state.endingBonusAwarded = true;
      }
      state.endingNote = text;
      global.playSound('levelup');
      finishGameAndShowVictory();
    });

    document.getElementById('btn-skip-ending').addEventListener('click', () => {
      global.playSound('levelup');
      finishGameAndShowVictory();
    });

    // Victory buttons
    document.getElementById('btn-victory-to-map').addEventListener('click', () => {
      global.playSound('click');
      renderLevelMap();
      switchView('map');
    });

    document.getElementById('btn-victory-new-game').addEventListener('click', () => {
      global.playSound('click');
      leaveCurrentSession();
    });

    // Leaderboard Drawer
    document.getElementById('btn-open-leaderboard').addEventListener('click', () => {
      global.playSound('click');
      renderLeaderboardLists();
      document.getElementById('modal-leaderboard').classList.remove('view-hidden');
    });

    document.getElementById('btn-close-leaderboard').addEventListener('click', () => {
      global.playSound('click');
      document.getElementById('modal-leaderboard').classList.add('view-hidden');
    });

    document.getElementById('modal-leaderboard').addEventListener('click', (e) => {
      if (e.target.id === 'modal-leaderboard') {
        document.getElementById('modal-leaderboard').classList.add('view-hidden');
      }
    });
  }

  function handleToggleBgm() {
    ML.sound.toggleBgm();
    updateBgmButtonUI();
  }

  function updateBgmButtonUI() {
    const enabled = ML.sound.isBgmEnabled();
    const btn = document.getElementById('btn-bgm-toggle');
    const icon = document.getElementById('bgm-icon');
    if (icon) {
      icon.textContent = enabled ? 'BGM ON' : 'BGM OFF';
    }
    if (btn) {
      btn.classList.toggle('pixel-btn-gold', enabled);
      btn.classList.toggle('pixel-btn-navy', !enabled);
      btn.classList.toggle('opacity-70', !enabled);
    }
  }

  function handleToggleSfx() {
    ML.sound.toggleSfx();
    updateSoundButtonUI();
  }

  function updateSoundButtonUI() {
    const enabled = ML.sound.isSfxEnabled();
    const btn = document.getElementById('btn-sound-toggle');
    const icon = document.getElementById('sound-icon');
    if (icon) {
      icon.textContent = enabled ? 'SFX ON' : 'SFX OFF';
    }
    if (btn) {
      btn.classList.toggle('pixel-btn-navy', enabled);
      btn.classList.toggle('opacity-70', !enabled);
      btn.classList.toggle('bg-slate-800', !enabled);
      btn.classList.toggle('text-slate-400', !enabled);
    }
  }

  // ==========================================================================
  // LOBBY & ROOM MANAGEMENT
  // ==========================================================================
  function getEnteredPlayerName(allowDefault = false) {
    const input = document.getElementById('input-player-name');
    let name = input ? input.value.trim() : '';

    if (!name) {
      if (allowDefault) {
        name = 'Scholar';
        if (input) input.value = name;
      } else {
        showLobbyError('Please enter your Scholar Name before continuing!');
        if (input) input.focus();
        return null;
      }
    }

    try {
      localStorage.setItem('magic_library_last_name', name);
    } catch (_) {}
    hideLobbyError();
    return name;
  }

  function showLobbyError(msg) {
    const el = document.getElementById('lobby-error');
    if (el) {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
    global.playSound('wrong');
  }

  function hideLobbyError() {
    const el = document.getElementById('lobby-error');
    if (el) el.classList.add('hidden');
  }

  function resetPlayerProgressState() {
    state.unlockedLevel = 1;
    state.completedLevels = new Set();
    state.levelBestScores = {};
    state.endingBonusAwarded = false;
    state.endingNote = '';
    updateScoreHUD();
  }

  async function handleCreateRoom() {
    const name = getEnteredPlayerName(false);
    if (!name) return;

    const btn = document.getElementById('btn-create-room');
    btn.disabled = true;
    try {
      resetPlayerProgressState();
      const { roomCode, playerId } = await ML.dbLayer.createRoom(name);
      state.playerName = name;
      state.playerId = playerId;
      state.roomCode = roomCode;
      startRoomSubscription(roomCode);

      document.getElementById('hud-room-code').textContent = roomCode;
      document.getElementById('waiting-room-code').textContent = roomCode;

      global.playSound('levelup');
      renderLevelMap();
      switchView('map');
      showToast(`Room ${roomCode} created! Share this code with up to 10 classmates.`);
    } catch (err) {
      showLobbyError(err.message || 'Failed to create room.');
    } finally {
      btn.disabled = false;
    }
  }

  async function handleJoinRoom() {
    const name = getEnteredPlayerName(false);
    if (!name) return;

    const roomCode = document.getElementById('input-room-code').value.trim().toUpperCase();
    if (roomCode.length !== 6) {
      showLobbyError('Please enter a valid 6-character room code (e.g., MAGIC7).');
      document.getElementById('input-room-code').focus();
      return;
    }

    const btn = document.getElementById('btn-join-room');
    btn.disabled = true;
    try {
      resetPlayerProgressState();
      const { roomCode: joinedCode, playerId } = await ML.dbLayer.joinRoom(roomCode, name);
      state.playerName = name;
      state.playerId = playerId;
      state.roomCode = joinedCode;
      startRoomSubscription(joinedCode);

      document.getElementById('hud-room-code').textContent = joinedCode;
      document.getElementById('waiting-room-code').textContent = joinedCode;

      global.playSound('correct');
      renderLevelMap();
      switchView('map');
      showToast(`Joined Room ${joinedCode}! Choose Level 1 to begin.`);
    } catch (err) {
      showLobbyError(err.message || 'Could not join room.');
    } finally {
      btn.disabled = false;
    }
  }

  function handleSoloMode() {
    const name = getEnteredPlayerName(true);
    if (!name) return;

    resetPlayerProgressState();
    state.playerName = name;
    state.playerId = 'solo_player';
    state.roomCode = 'SOLO';
    state.roomPlayers = [buildSoloPlayerSnapshot()];
    document.getElementById('hud-room-code').textContent = 'SOLO';

    global.playSound('levelup');
    renderLevelMap();
    switchView('map');
  }

  function buildSoloPlayerSnapshot() {
    return {
      id: 'solo_player',
      name: state.playerName || 'Scholar',
      isHost: true,
      score: getTotalScore(),
      currentLevel: Math.min(5, state.unlockedLevel),
      completedLevels: state.completedLevels.size,
      endingNote: state.endingNote,
      finished: state.completedLevels.size >= 5
    };
  }

  function startRoomSubscription(roomCode) {
    if (state.roomUnsub) {
      state.roomUnsub();
      state.roomUnsub = null;
    }

    state.roomUnsub = ML.dbLayer.subscribeRoom(roomCode, (roomData) => {
      if (!roomData || !roomData.players) {
        state.roomPlayers = [];
      } else {
        state.roomPlayers = Object.values(roomData.players);
      }
      renderWaitingLobbyPlayers();
      renderLeaderboardLists();
    });
  }

  function renderWaitingLobbyPlayers() {
    const countEl = document.getElementById('waiting-player-count');
    const listEl = document.getElementById('waiting-player-list');
    if (!countEl || !listEl) return;

    countEl.textContent = String(state.roomPlayers.length);

    listEl.innerHTML = state.roomPlayers
      .map((p) => {
        const isMe = p.id === state.playerId;
        return `
          <li class="flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-950/80 border-2 ${
            isMe ? 'border-amber-400' : 'border-sky-400/40'
          }">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0"></span>
              <span class="font-bold text-sm text-white truncate">${escapeHtml(p.name)}</span>
              ${isMe ? '<span class="text-[10px] font-bold text-amber-300">(YOU)</span>' : ''}
            </div>
            ${
              p.isHost
                ? '<span class="font-pixel text-[8px] px-1.5 py-0.5 bg-amber-400 text-slate-950">HOST</span>'
                : '<span class="text-[11px] text-sky-300">Ready</span>'
            }
          </li>
        `;
      })
      .join('');
  }

  function leaveCurrentSession() {
    if (state.roomUnsub) {
      state.roomUnsub();
      state.roomUnsub = null;
    }
    state.roomCode = null;
    state.playerId = null;
    state.roomPlayers = [];
    document.getElementById('modal-leaderboard').classList.add('view-hidden');
    switchView('lobby');
  }

  async function syncProgressToRoom() {
    updateScoreHUD();
    if (state.roomCode === 'SOLO') {
      state.roomPlayers = [buildSoloPlayerSnapshot()];
      renderLeaderboardLists();
      return;
    }

    await ML.dbLayer.updatePlayerProgress(state.roomCode, state.playerId, {
      score: getTotalScore(),
      currentLevel: Math.min(5, state.unlockedLevel),
      completedLevels: state.completedLevels.size,
      endingNote: state.endingNote,
      finished: state.completedLevels.size >= 5
    });
  }

  // ==========================================================================
  // 5-LEVEL MAGIC BOOK MAP
  // ==========================================================================
  function renderLevelMap() {
    const grid = document.getElementById('books-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const allCompleted = state.completedLevels.size >= 5;
    document.getElementById('btn-map-victory').classList.toggle('hidden', !allCompleted);

    state.gameData.levels.forEach((level, idx) => {
      const levelNum = idx + 1;
      const isUnlocked = levelNum <= state.unlockedLevel;
      const isDone = state.completedLevels.has(levelNum);
      const bestScore = state.levelBestScores[levelNum] || 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.disabled = !isUnlocked;
      card.className = `book-card pixel-card p-4 flex flex-col items-center text-center relative ${
        isUnlocked ? 'book-unlocked cursor-pointer' : 'book-locked'
      }`;

      card.innerHTML = `
        <div class="w-full flex items-center justify-between mb-2">
          <span class="font-pixel text-[9px] px-2 py-0.5 ${
            isDone
              ? 'bg-emerald-400 text-slate-950'
              : isUnlocked
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-700 text-slate-300'
          }">
            LVL ${levelNum}
          </span>
          ${
            isDone
              ? `<span class="text-xs font-bold text-emerald-300">${bestScore} Mana</span>`
              : isUnlocked
                ? '<span class="text-[11px] font-bold text-amber-300">PLAY</span>'
                : '<span class="text-[11px] font-semibold text-slate-400">LOCKED</span>'
          }
        </div>

        <div class="relative my-3 h-28 flex items-center justify-center">
          <img
            src="${level.bookImage || `./assets/images/book-${levelNum}.png`}"
            alt="${escapeAttr(level.title)}"
            class="book-sprite w-24 h-24 pixel-art object-contain ${
              isUnlocked ? `book-float book-float-delay-${levelNum}` : ''
            }"
            onerror="this.src=''; this.alt='Book ${levelNum}'"
          />
          ${
            !isUnlocked
              ? `<img
                  src="./assets/images/icon-lock.png"
                  alt="Locked"
                  class="w-11 h-11 pixel-art object-contain absolute inset-0 m-auto drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                  onerror="this.style.display='none'"
                />`
              : ''
          }
        </div>

        <h3 class="font-pixel text-[10px] sm:text-[11px] text-amber-200 leading-relaxed mb-1">
          ${escapeHtml(level.title)}
        </h3>
        <span class="text-xs text-sky-200/85 font-medium">
          ${escapeHtml(level.skillTag || 'Reading')}
        </span>
      `;

      if (isUnlocked) {
        card.addEventListener('click', () => {
          global.playSound('click');
          startLevel(idx);
        });
      }

      grid.appendChild(card);
    });

    const owlMsg = document.getElementById('map-owl-message');
    if (allCompleted) {
      owlMsg.textContent =
        '"Hoo-hoo! You conquered all 5 enchanted books! Visit the Victory Hall or replay any book to beat your high score!"';
    } else {
      const nextLvl = state.gameData.levels[state.unlockedLevel - 1];
      const roomHint =
        state.roomCode && state.roomCode !== 'SOLO'
          ? ` (Room Code: ${state.roomCode} — click the top bar pill to copy!)`
          : '';
      owlMsg.textContent = `"Your next quest is Level ${state.unlockedLevel}: ${nextLvl.title} (${nextLvl.skillTag}). Tap the glowing book to begin!${roomHint}"`;
    }
  }

  // ==========================================================================
  // GAMEPLAY ENGINE (Split-View Reading + Quiz)
  // ==========================================================================
  function startLevel(levelIndex) {
    const level = state.gameData.levels[levelIndex];
    if (!level) return;

    state.activeLevelIndex = levelIndex;
    state.activeQuestionIndex = 0;
    state.currentLevelScore = 0;
    state.questionResults = new Array(level.questions.length).fill(null);
    state.mobileStoryOpen = true;

    document.getElementById('gp-level-badge').textContent = `LEVEL ${levelIndex + 1} OF 5`;
    document.getElementById('gp-level-title').textContent = level.title;
    document.getElementById('gp-skill-tag').textContent = (level.skillTag || 'READING').toUpperCase();
    document.getElementById('gp-story-heading').textContent = level.title;
    document.getElementById('gp-story-text').innerHTML = level.story
      .split('\n')
      .filter((p) => p.trim())
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join('');

    applyMobileStoryVisibility();
    renderCurrentQuestion(true);
    switchView('gameplay');
  }

  function applyMobileStoryVisibility() {
    const panel = document.getElementById('story-panel-wrapper');
    const label = document.getElementById('mobile-story-toggle-label');
    const chevron = document.getElementById('mobile-story-chevron');

    if (state.mobileStoryOpen) {
      panel.classList.remove('hidden');
      panel.classList.add('block');
      label.textContent = 'HIDE STORY PASSAGE';
      chevron.innerHTML = '&#9650;';
    } else {
      panel.classList.add('hidden');
      panel.classList.remove('block');
      panel.classList.add('lg:block');
      label.textContent = 'SHOW STORY PASSAGE';
      chevron.innerHTML = '&#9660;';
    }
  }

  function renderProgressDots() {
    const dotsEl = document.getElementById('gp-progress-dots');
    dotsEl.innerHTML = state.questionResults
      .map((res, idx) => {
        let color = 'bg-slate-600';
        if (res === 'correct') color = 'bg-emerald-400';
        else if (res === 'wrong') color = 'bg-red-400';
        else if (idx === state.activeQuestionIndex) color = 'bg-amber-400 ring-2 ring-amber-200';
        return `<span class="w-2.5 h-2.5 inline-block ${color}"></span>`;
      })
      .join('');
  }

  function renderCurrentQuestion(resetTimer = true) {
    const level = state.gameData.levels[state.activeLevelIndex];
    const q = level.questions[state.activeQuestionIndex];
    if (!q) return;

    state.questionAnswered = false;
    if (resetTimer) {
      state.questionStartTime = Date.now();
    }

    document.getElementById('gp-question-counter').textContent = `Q ${state.activeQuestionIndex + 1} / ${level.questions.length}`;
    renderProgressDots();

    const typeLabels = {
      multiple_choice: 'Multiple Choice',
      true_false: 'True or False',
      fill_blank: 'Fill in the Blank'
    };
    document.getElementById('gp-q-type-badge').textContent = typeLabels[q.type] || 'Question';
    document.getElementById('gp-question-text').textContent = q.prompt;
    document.getElementById('gp-next-row').classList.add('hidden');

    const card = document.getElementById('question-card');
    card.classList.remove('animate-shake');

    if (state.activeLevelIndex === 4) {
      setOwlFeedback(
        'thinking',
        'MYSTERY HINT:',
        "Inspect every suspect's alibi and timeline in the Mystery Grimoire before deciding!"
      );
    } else {
      setOwlFeedback(
        'happy',
        'BARNABY SAYS:',
        'Read the parchment carefully! Answer quickly for up to +20 bonus speed Mana.'
      );
    }

    const area = document.getElementById('gp-answer-area');
    area.innerHTML = '';

    if (q.type === 'multiple_choice') {
      const letters = ['A', 'B', 'C', 'D'];
      (q.options || []).forEach((optText, optIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.optIndex = String(optIdx);
        btn.className = 'option-btn w-full px-4 py-3.5 flex items-start gap-3 text-sm sm:text-base font-semibold cursor-pointer';
        btn.innerHTML = `
          <span class="font-pixel text-[10px] text-amber-300 bg-slate-950/80 px-2 py-1 border border-sky-400/50 shrink-0 mt-0.5">
            ${letters[optIdx] || optIdx + 1}
          </span>
          <span class="leading-snug">${escapeHtml(optText)}</span>
        `;
        btn.addEventListener('click', (e) => handleMultipleChoiceAnswer(optIdx, e));
        area.appendChild(btn);
      });
    } else if (q.type === 'true_false') {
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-2 gap-3.5';

      [
        { label: 'TRUE', val: true },
        { label: 'FALSE', val: false }
      ].forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.tfVal = String(item.val);
        btn.className = 'option-btn py-5 px-4 flex flex-col items-center justify-center gap-1 font-pixel text-xs sm:text-sm cursor-pointer';
        btn.textContent = item.label;
        btn.addEventListener('click', (e) => handleTrueFalseAnswer(item.val, e));
        grid.appendChild(btn);
      });
      area.appendChild(grid);
    } else {
      const form = document.createElement('form');
      form.className = 'space-y-3';
      form.innerHTML = `
        <div class="flex flex-col sm:flex-row gap-2.5">
          <input
            id="input-fill-answer"
            type="text"
            autocomplete="off"
            placeholder="Type the exact word(s) from the story..."
            class="pixel-input flex-1 px-4 py-3 text-base font-semibold"
          />
          <button id="btn-submit-fill" type="submit" class="pixel-btn pixel-btn-gold px-5 py-3 text-[10px] sm:text-xs">
            CAST ANSWER
          </button>
        </div>
        <div id="fill-result-banner" class="hidden p-3 text-sm font-bold border-2"></div>
      `;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleFillBlankAnswer(e);
      });
      area.appendChild(form);
      setTimeout(() => {
        const inp = document.getElementById('input-fill-answer');
        if (inp) inp.focus();
      }, 40);
    }
  }

  function calculateSpeedBonus() {
    const elapsedSec = (Date.now() - state.questionStartTime) / 1000;
    return Math.round(Math.max(0, Math.min(20, 20 - Math.max(0, elapsedSec - 6))));
  }

  function handleMultipleChoiceAnswer(selectedIdx, event) {
    if (state.questionAnswered) return;
    state.questionAnswered = true;

    const level = state.gameData.levels[state.activeLevelIndex];
    const q = level.questions[state.activeQuestionIndex];
    const isCorrect = selectedIdx === Number(q.answer);

    const allBtns = document.querySelectorAll('#gp-answer-area .option-btn');
    allBtns.forEach((b) => {
      b.disabled = true;
      const idx = Number(b.dataset.optIndex);
      if (idx === Number(q.answer)) {
        b.classList.add('option-correct');
      } else if (idx === selectedIdx && !isCorrect) {
        b.classList.add('option-wrong');
      }
    });

    processAnswerOutcome(isCorrect, q, event);
  }

  function handleTrueFalseAnswer(selectedVal, event) {
    if (state.questionAnswered) return;
    state.questionAnswered = true;

    const level = state.gameData.levels[state.activeLevelIndex];
    const q = level.questions[state.activeQuestionIndex];
    const isCorrect = selectedVal === Boolean(q.answer);

    const allBtns = document.querySelectorAll('#gp-answer-area .option-btn');
    allBtns.forEach((b) => {
      b.disabled = true;
      const val = b.dataset.tfVal === 'true';
      if (val === Boolean(q.answer)) {
        b.classList.add('option-correct');
      } else if (val === selectedVal && !isCorrect) {
        b.classList.add('option-wrong');
      }
    });

    processAnswerOutcome(isCorrect, q, event);
  }

  function handleFillBlankAnswer(event) {
    if (state.questionAnswered) return;

    const input = document.getElementById('input-fill-answer');
    const submitBtn = document.getElementById('btn-submit-fill');
    const banner = document.getElementById('fill-result-banner');
    const userText = input.value.trim();

    if (!userText) {
      input.focus();
      return;
    }

    state.questionAnswered = true;
    input.disabled = true;
    submitBtn.disabled = true;

    const level = state.gameData.levels[state.activeLevelIndex];
    const q = level.questions[state.activeQuestionIndex];

    const normalize = (s) =>
      String(s || '')
        .trim()
        .toLowerCase()
        .replace(/[.,!?;:'"]/g, '')
        .replace(/\s+/g, ' ');

    const accepted = new Set([normalize(q.answer)]);
    if (Array.isArray(q.acceptedAnswers)) {
      q.acceptedAnswers.forEach((a) => accepted.add(normalize(a)));
    }

    const isCorrect = accepted.has(normalize(userText));

    banner.classList.remove('hidden');
    if (isCorrect) {
      banner.className = 'p-3 text-sm font-bold border-2 bg-emerald-950/90 border-emerald-400 text-emerald-200';
      banner.textContent = `Correct! Answer: "${q.answer}"`;
    } else {
      banner.className = 'p-3 text-sm font-bold border-2 bg-red-950/90 border-red-400 text-red-200';
      banner.textContent = `Not quite! The correct answer is: "${q.answer}"`;
    }

    processAnswerOutcome(isCorrect, q, event);
  }

  function processAnswerOutcome(isCorrect, q, event) {
    const level = state.gameData.levels[state.activeLevelIndex];
    const levelNum = state.activeLevelIndex + 1;

    if (isCorrect) {
      const speedBonus = calculateSpeedBonus();
      const earned = 100 + speedBonus;
      state.currentLevelScore += earned;
      state.questionResults[state.activeQuestionIndex] = 'correct';

      if (state.currentLevelScore > (state.levelBestScores[levelNum] || 0)) {
        state.levelBestScores[levelNum] = state.currentLevelScore;
      }

      global.playSound('correct');
      spawnSparkles(event);
      spawnManaPopup(earned, event);

      const msg = ENCOURAGING_MESSAGES[Math.floor(Math.random() * ENCOURAGING_MESSAGES.length)];
      setOwlFeedback('happy', `CORRECT! +${earned} MANA (+${speedBonus} SPEED BONUS)`, msg);
    } else {
      state.questionResults[state.activeQuestionIndex] = 'wrong';
      global.playSound('wrong');

      const card = document.getElementById('question-card');
      card.classList.remove('animate-shake');
      void card.offsetWidth;
      card.classList.add('animate-shake');

      setOwlFeedback(
        'thinking',
        "NOT QUITE — BARNABY'S HINT:",
        q.hint || 'Check the story passage carefully! The correct answer is now highlighted.'
      );
    }

    renderProgressDots();
    syncProgressToRoom();

    const nextRow = document.getElementById('gp-next-row');
    const nextBtn = document.getElementById('btn-next-question');
    const isLastQuestion = state.activeQuestionIndex === level.questions.length - 1;
    nextBtn.innerHTML = isLastQuestion
      ? levelNum === 5
        ? 'OPEN WRITING SCROLL &rarr;'
        : 'COMPLETE LEVEL &rarr;'
      : 'NEXT QUESTION &rarr;';
    nextRow.classList.remove('hidden');
  }

  function setOwlFeedback(mood, title, message) {
    const img = document.getElementById('gp-owl-img');
    img.src = mood === 'happy' ? './assets/images/owl-happy.png' : './assets/images/owl-thinking.png';
    const titleEl = document.getElementById('gp-owl-name');
    titleEl.textContent = title;
    titleEl.className =
      mood === 'happy'
        ? 'font-pixel text-[9px] sm:text-[10px] text-emerald-300 mb-1'
        : 'font-pixel text-[9px] sm:text-[10px] text-amber-300 mb-1';
    document.getElementById('gp-owl-text').textContent = message;
  }

  async function advanceQuestionOrFinishLevel() {
    const level = state.gameData.levels[state.activeLevelIndex];
    const levelNum = state.activeLevelIndex + 1;

    if (state.activeQuestionIndex < level.questions.length - 1) {
      state.activeQuestionIndex += 1;
      renderCurrentQuestion(true);
      return;
    }

    state.completedLevels.add(levelNum);
    if (levelNum < 5 && state.unlockedLevel <= levelNum) {
      state.unlockedLevel = levelNum + 1;
    }

    await syncProgressToRoom();

    if (levelNum === 5) {
      document.getElementById('input-ending-scroll').value = state.endingNote || '';
      const words = (state.endingNote || '').trim().split(/\s+/).filter(Boolean).length;
      document.getElementById('ending-word-count').textContent = `${words} word${words === 1 ? '' : 's'}`;
      global.playSound('levelup');
      switchView('writing');
    } else {
      global.playSound('levelup');
      showToast(`Level ${levelNum} Complete! Level ${levelNum + 1} Unlocked!`);
      renderLevelMap();
      switchView('map');
    }
  }

  async function finishGameAndShowVictory() {
    await syncProgressToRoom();
    renderVictoryScreen();
    switchView('victory');
  }

  function renderVictoryScreen() {
    document.getElementById('victory-total-score').textContent = String(getTotalScore());
    document.getElementById('victory-room-badge').textContent = `ROOM: ${state.roomCode || 'SOLO'}`;

    const previewBox = document.getElementById('victory-ending-preview');
    const previewText = document.getElementById('victory-ending-text');
    if (state.endingNote) {
      previewText.textContent = `"${state.endingNote}"`;
      previewBox.classList.remove('hidden');
    } else {
      previewBox.classList.add('hidden');
    }

    renderLeaderboardLists();
  }

  // ==========================================================================
  // REAL-TIME LIVE LEADERBOARD
  // ==========================================================================
  function renderLeaderboardLists() {
    const players = state.roomCode === 'SOLO' ? [buildSoloPlayerSnapshot()] : [...state.roomPlayers];

    players.sort((a, b) => {
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      if ((b.completedLevels || 0) !== (a.completedLevels || 0)) {
        return (b.completedLevels || 0) - (a.completedLevels || 0);
      }
      return (a.joinedAt || 0) - (b.joinedAt || 0);
    });

    const drawerInfo = document.getElementById('drawer-room-info');
    if (drawerInfo) {
      drawerInfo.textContent =
        state.roomCode === 'SOLO'
          ? 'Solo Practice Mode'
          : `Room: ${state.roomCode} (${players.length}/${ML.MAX_PLAYERS_PER_ROOM} players)`;
    }

    const html = players.length
      ? players
          .map((p, index) => {
            const rank = index + 1;
            const isTop3 = rank <= 3;
            const isMe = p.id === state.playerId;
            const levelLabel = p.finished
              ? 'Completed (5/5)'
              : `Level ${Math.min(5, p.currentLevel || 1)}/5`;

            return `
              <div class="p-3 bg-slate-950/85 border-2 ${
                isMe ? 'border-amber-400' : isTop3 ? 'border-sky-300/80' : 'border-blue-900'
              }">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-8 h-8 flex items-center justify-center shrink-0 relative">
                      ${
                        isTop3
                          ? `<img src="./assets/images/icon-trophy.png" alt="Rank ${rank}" class="w-7 h-7 pixel-art object-contain" onerror="this.style.display='none'" />
                             <span class="font-pixel text-[8px] text-slate-950 bg-amber-300 px-1 absolute -bottom-1 -right-1">#${rank}</span>`
                          : `<span class="font-pixel text-[10px] text-sky-300">#${rank}</span>`
                      }
                    </div>
                    <div class="min-w-0">
                      <div class="font-bold text-sm text-white truncate">
                        ${escapeHtml(p.name)}
                        ${isMe ? '<span class="text-[10px] text-amber-300 ml-1">(You)</span>' : ''}
                      </div>
                      <div class="text-[11px] text-sky-300/90 font-medium">${levelLabel}</div>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <img src="./assets/images/icon-crystal.png" alt="Mana" class="w-4 h-4 pixel-art" onerror="this.style.display='none'" />
                    <span class="font-pixel text-xs text-amber-300">${p.score || 0}</span>
                  </div>
                </div>
                ${
                  p.endingNote
                    ? `<div class="mt-2.5 pt-2 border-t border-sky-400/20 text-xs text-amber-100/90 italic leading-relaxed">
                        <span class="not-italic font-bold text-amber-300">Ending Scroll:</span> "${escapeHtml(p.endingNote)}"
                      </div>`
                    : ''
                }
              </div>
            `;
          })
          .join('')
      : '<p class="text-sm text-sky-200/70 text-center py-6">Waiting for scholars to join...</p>';

    const drawerList = document.getElementById('drawer-leaderboard-list');
    const victoryList = document.getElementById('victory-leaderboard-list');
    if (drawerList) drawerList.innerHTML = html;
    if (victoryList) victoryList.innerHTML = html;
  }

  // ==========================================================================
  // SPARKLE & FLOATING MANA EFFECTS
  // ==========================================================================
  function spawnSparkles(event) {
    const cx = (event && event.clientX) || global.innerWidth / 2;
    const cy = (event && event.clientY) || global.innerHeight / 2;
    const colors = ['#FBBF24', '#7DD3FC', '#BAE6FD', '#FEF3C7', '#34D399'];

    for (let i = 0; i < 16; i++) {
      const p = document.createElement('div');
      p.className = 'sparkle-particle';
      const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
      const dist = 45 + Math.random() * 65;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.backgroundColor = colors[i % colors.length];
      p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 900);
    }
  }

  function spawnManaPopup(amount, event) {
    const cx = (event && event.clientX) || global.innerWidth / 2;
    const cy = (event && event.clientY) || global.innerHeight / 2;
    const pop = document.createElement('div');
    pop.className = 'mana-popup font-pixel text-xs sm:text-sm text-amber-300';
    pop.textContent = `+${amount} MANA!`;
    pop.style.left = `${Math.max(20, Math.min(global.innerWidth - 140, cx - 40))}px`;
    pop.style.top = `${Math.max(60, cy - 20)}px`;
    document.body.appendChild(pop);
    setTimeout(() => pop.remove(), 1100);
  }

  // ==========================================================================
  // TOAST & ESCAPING UTILITIES
  // ==========================================================================
  function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className =
      'pixel-dialogue px-4 py-2.5 text-xs font-bold text-amber-200 animate-pop pointer-events-auto shadow-lg';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3000);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
  }

  // Expose handlers on window for debugging or inline usage
  global.handleCreateRoom = handleCreateRoom;
  global.handleJoinRoom = handleJoinRoom;
  global.handleSoloMode = handleSoloMode;
  global.handleToggleBgm = handleToggleBgm;
  global.handleToggleSfx = handleToggleSfx;
  global.openTeacherModal = function () {
    if (teacherEditorInstance) teacherEditorInstance.openPinModal();
  };

  // Boot cleanly on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
