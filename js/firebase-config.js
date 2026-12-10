/**
 * ============================================================================
 * FIREBASE REALTIME DATABASE CONFIGURATION (Modular SDK v10+ via CDN)
 * ============================================================================
 *
 * HOW TO ENABLE CLOUD MULTIPLAYER & TEACHER SYNC (3 minutes):
 * 1. Go to https://console.firebase.google.com/ and create a free project.
 * 2. Open "Build -> Realtime Database" and click "Create Database" (Test mode).
 * 3. Go to Project Settings -> "Your apps" -> Web (</>) -> Register app.
 * 4. Copy the `firebaseConfig` object and paste your values below.
 *
 * OFFLINE / LOCAL FALLBACK:
 * If `firebaseConfig` still contains placeholder values (e.g. "YOUR_API_KEY"),
 * Magic Library immediately runs in "Local Mode (Offline Ready)" using
 * localStorage so every button works 100% out of the box without credentials.
 * All Firebase calls are wrapped in try/catch with a 3-second timeout fallback.
 */

(function (global) {
  const ML = (global.MagicLibrary = global.MagicLibrary || {});

  const firebaseConfig = {
    apiKey: 'AIzaSyCSUTvWzBQEG4EiyLhU0oFUIJdPWNUvUkk',
    authDomain: 'magic-library-game-194ef.firebaseapp.com',
    databaseURL: 'https://magic-library-game-194ef-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'magic-library-game-194ef',
    storageBucket: 'magic-library-game-194ef.firebasestorage.app',
    messagingSenderId: '706896542392',
    appId: '1:706896542392:web:2bf0a6f8ba523861a2924d',
    measurementId: 'G-0JCJGJLL7G'
  };

  const MAX_PLAYERS_PER_ROOM = 10;
  const FIREBASE_TIMEOUT_MS = 5000;

  // LocalStorage keys
  const LS_CONTENT_KEY = 'magic_library_content_v1';
  const LS_PRACTICE_KEY = 'magic_library_practice_questions_v1';
  const LS_STUDY_KEY = 'magic_library_study_materials_v1';
  const LS_PIN_KEY = 'magic_library_teacher_pin_v1';
  const LS_ROOMS_KEY = 'magic_library_rooms_v1';

  // Runtime state
  let storageMode = 'local'; // 'firebase' | 'local'
  let db = null;
  let fb = null;
  const localContentListeners = new Set();
  const localPracticeListeners = new Set();
  const localStudyListeners = new Set();
  const localRoomListeners = new Map();
  let storageListenerBound = false;

  /**
   * Race any promise against a 3-second timeout so Firebase can never hang the UI.
   */
  function withTimeout(promise, ms = FIREBASE_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Firebase request timed out after ${ms}ms`));
      }, ms);

      Promise.resolve(promise).then(
        (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        }
      );
    });
  }

  /**
   * Checks whether placeholder values have been replaced with real credentials.
   */
  function hasValidFirebaseConfig() {
    return Boolean(
      firebaseConfig &&
        firebaseConfig.apiKey &&
        !firebaseConfig.apiKey.includes('YOUR_') &&
        firebaseConfig.databaseURL &&
        !firebaseConfig.databaseURL.includes('YOUR_') &&
        firebaseConfig.projectId &&
        !firebaseConfig.projectId.includes('YOUR_')
    );
  }

  function setupLocalStorageSync() {
    if (storageListenerBound) return;
    storageListenerBound = true;

    global.addEventListener('storage', (event) => {
      if (event.key === LS_CONTENT_KEY) {
        const content = readLocalContent();
        localContentListeners.forEach((cb) => cb(content));
      }
      if (event.key === LS_PRACTICE_KEY) {
        const practiceList = readLocalPracticeQuestions();
        localPracticeListeners.forEach((cb) => cb(practiceList));
      }
      if (event.key === LS_STUDY_KEY) {
        const studyList = readLocalStudyMaterials();
        localStudyListeners.forEach((cb) => cb(studyList));
      }
      if (event.key === LS_ROOMS_KEY) {
        const rooms = readLocalRooms();
        localRoomListeners.forEach((listeners, code) => {
          const room = rooms[code] || null;
          listeners.forEach((cb) => cb(room));
        });
      }
    });
  }

  function switchToLocalFallback(reason) {
    if (reason) {
      console.warn('[Magic Library] Switching to Local Mode:', reason);
    }
    storageMode = 'local';
    db = null;
    fb = null;
    setupLocalStorageSync();
  }

  /**
   * Non-blocking initialization with instant local fallback and 3s timeout.
   */
  async function initDataLayer() {
    setupLocalStorageSync();

    if (!hasValidFirebaseConfig()) {
      storageMode = 'local';
      return {
        mode: 'local',
        message: 'Local Mode (Offline Ready)'
      };
    }

    try {
      const [appMod, databaseMod] = await withTimeout(
        Promise.all([
          import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js')
        ]),
        FIREBASE_TIMEOUT_MS
      );

      const app = appMod.initializeApp(firebaseConfig);
      db = databaseMod.getDatabase(app);
      fb = databaseMod;
      storageMode = 'firebase';

      return {
        mode: 'firebase',
        message: 'Cloud Synced'
      };
    } catch (err) {
      switchToLocalFallback(err && err.message ? err.message : err);
      return {
        mode: 'local',
        message: 'Local Mode (Offline Ready)'
      };
    }
  }

  function getStorageMode() {
    return storageMode;
  }

  // ==========================================================================
  // LOCAL STORAGE HELPERS
  // ==========================================================================
  function readLocalContent() {
    try {
      const raw = localStorage.getItem(LS_CONTENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.levels) && parsed.levels.length === 5) {
          return parsed;
        }
      }
    } catch (_) {}
    return ML.cloneDefaultGameData();
  }

  function writeLocalContent(data) {
    try {
      localStorage.setItem(LS_CONTENT_KEY, JSON.stringify(data));
    } catch (_) {}
    localContentListeners.forEach((cb) => cb(data));
  }

  function readLocalPracticeQuestions() {
    try {
      const raw = localStorage.getItem(LS_PRACTICE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalizePracticeQuestions(parsed);
        }
      }
    } catch (_) {}
    return ML.cloneDefaultPracticeQuestions();
  }

  function writeLocalPracticeQuestions(list) {
    try {
      localStorage.setItem(LS_PRACTICE_KEY, JSON.stringify(list));
    } catch (_) {}
    localPracticeListeners.forEach((cb) => cb(list));
  }

  function readLocalStudyMaterials() {
    try {
      const raw = localStorage.getItem(LS_STUDY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalizeStudyMaterials(parsed);
        }
      }
    } catch (_) {}
    return ML.cloneDefaultStudyMaterials();
  }

  function writeLocalStudyMaterials(list) {
    try {
      localStorage.setItem(LS_STUDY_KEY, JSON.stringify(list));
    } catch (_) {}
    localStudyListeners.forEach((cb) => cb(list));
  }

  function readLocalRooms() {
    try {
      const raw = localStorage.getItem(LS_ROOMS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function writeLocalRooms(rooms, changedRoomCode) {
    try {
      localStorage.setItem(LS_ROOMS_KEY, JSON.stringify(rooms));
    } catch (_) {}
    if (changedRoomCode && localRoomListeners.has(changedRoomCode)) {
      const room = rooms[changedRoomCode] || null;
      localRoomListeners.get(changedRoomCode).forEach((cb) => cb(room));
    }
  }

  // ==========================================================================
  // CONTENT SYNC (5 Stories & 25 Questions)
  // ==========================================================================
  function normalizeGameContent(raw) {
    if (!raw || !raw.levels) return ML.cloneDefaultGameData();
    const levelsArr = Array.isArray(raw.levels) ? raw.levels : Object.values(raw.levels);
    if (levelsArr.length !== 5) return ML.cloneDefaultGameData();

    return {
      version: raw.version || 1,
      levels: levelsArr.map((lvl, idx) => {
        const qArr = Array.isArray(lvl.questions)
          ? lvl.questions
          : lvl.questions
            ? Object.values(lvl.questions)
            : [];
        return {
          id: lvl.id || idx + 1,
          title: lvl.title || `Level ${idx + 1}`,
          skillTag: lvl.skillTag || 'Reading',
          bookImage: lvl.bookImage || `./assets/images/book-${idx + 1}.png`,
          story: lvl.story || '',
          questions: qArr.map((q, qIdx) => {
            const base = {
              id: q.id || `l${idx + 1}q${qIdx + 1}`,
              type: q.type || 'multiple_choice',
              prompt: q.prompt || '',
              hint: q.hint || 'Re-read the story passage carefully to find the clue!'
            };
            if (base.type === 'multiple_choice') {
              const opts = Array.isArray(q.options)
                ? q.options
                : q.options
                  ? Object.values(q.options)
                  : ['Option A', 'Option B', 'Option C', 'Option D'];
              base.options = opts;
              base.answer = Number.isInteger(q.answer) ? q.answer : 0;
            } else if (base.type === 'true_false') {
              base.answer = Boolean(q.answer);
            } else if (base.type === 'scramble') {
              base.answer = String(q.answer ?? '').trim();
              base.translationHint = String(q.translationHint ?? '').trim();
              if (!base.prompt) {
                base.prompt = 'Susun kata menjadi kalimat yang benar.';
              }
            } else {
              base.answer = String(q.answer ?? '');
              const alts = Array.isArray(q.acceptedAnswers)
                ? q.acceptedAnswers
                : q.acceptedAnswers
                  ? Object.values(q.acceptedAnswers)
                  : [base.answer];
              base.acceptedAnswers = alts.filter(Boolean);
            }
            return base;
          })
        };
      })
    };
  }

  function subscribeGameContent(callback) {
    // Always deliver local content immediately so UI is instant
    callback(readLocalContent());

    if (storageMode === 'firebase' && db && fb) {
      try {
        const contentRef = fb.ref(db, 'questions');
        const unsub = fb.onValue(
          contentRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const normalized = normalizeGameContent(snapshot.val());
              try {
                localStorage.setItem(LS_CONTENT_KEY, JSON.stringify(normalized));
              } catch (_) {}
              callback(normalized);
            } else {
              const defaults = ML.cloneDefaultGameData();
              fb.set(contentRef, defaults).catch(() => {});
              callback(defaults);
            }
          },
          (err) => {
            console.warn('[Magic Library] Content listener fallback:', err);
          }
        );
        return unsub;
      } catch (err) {
        switchToLocalFallback(err.message);
      }
    }

    localContentListeners.add(callback);
    return () => localContentListeners.delete(callback);
  }

  async function saveGameContent(gameData) {
    const normalized = normalizeGameContent(gameData);
    writeLocalContent(normalized);

    if (storageMode === 'firebase' && db && fb) {
      try {
        const contentRef = fb.ref(db, 'questions');
        await withTimeout(fb.set(contentRef, normalized), FIREBASE_TIMEOUT_MS);
        return { mode: 'firebase' };
      } catch (err) {
        switchToLocalFallback(err.message);
        return { mode: 'local', fallback: true };
      }
    }

    return { mode: 'local' };
  }

  // ==========================================================================
  // QUICK PRACTICE (SUSUN KALIMAT) SYNC — Firebase path: practiceQuestions/
  // ==========================================================================
  function normalizePracticeQuestions(raw) {
    if (!raw) return ML.cloneDefaultPracticeQuestions();
    const arr = Array.isArray(raw) ? raw : Object.values(raw);
    const cleaned = arr
      .filter((item) => item && String(item.answer || '').trim().length > 0)
      .map((item, idx) => ({
        id: item.id || `sp_${idx + 1}`,
        type: 'scramble',
        prompt: String(item.prompt || 'Susun kata menjadi kalimat yang benar.').trim(),
        answer: String(item.answer || '').trim(),
        translationHint: String(item.translationHint || '').trim(),
        hint: String(item.hint || 'Perhatikan pola kalimat di Study Scroll lalu susun kata dengan teliti!').trim()
      }));

    return cleaned.length > 0 ? cleaned : ML.cloneDefaultPracticeQuestions();
  }

  function subscribePracticeQuestions(callback) {
    callback(readLocalPracticeQuestions());

    if (storageMode === 'firebase' && db && fb) {
      try {
        const practiceRef = fb.ref(db, 'practiceQuestions');
        const unsub = fb.onValue(
          practiceRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const normalized = normalizePracticeQuestions(snapshot.val());
              try {
                localStorage.setItem(LS_PRACTICE_KEY, JSON.stringify(normalized));
              } catch (_) {}
              callback(normalized);
            } else {
              const defaults = ML.cloneDefaultPracticeQuestions();
              fb.set(practiceRef, defaults).catch(() => {});
              callback(defaults);
            }
          },
          (err) => {
            console.warn('[Magic Library] Practice questions listener fallback:', err);
          }
        );
        return unsub;
      } catch (err) {
        switchToLocalFallback(err.message);
      }
    }

    localPracticeListeners.add(callback);
    return () => localPracticeListeners.delete(callback);
  }

  async function savePracticeQuestions(questionsArray) {
    const normalized = normalizePracticeQuestions(questionsArray);
    writeLocalPracticeQuestions(normalized);

    if (storageMode === 'firebase' && db && fb) {
      try {
        const practiceRef = fb.ref(db, 'practiceQuestions');
        await withTimeout(fb.set(practiceRef, normalized), FIREBASE_TIMEOUT_MS);
        return { mode: 'firebase' };
      } catch (err) {
        switchToLocalFallback(err.message);
        return { mode: 'local', fallback: true };
      }
    }

    return { mode: 'local' };
  }

  // ==========================================================================
  // STUDY SCROLL (MATERI) SYNC — Firebase path: studyMaterials/
  // ==========================================================================
  function normalizeStudyMaterials(raw) {
    if (!raw) return ML.cloneDefaultStudyMaterials();
    const arr = Array.isArray(raw) ? raw : Object.values(raw);
    const cleaned = arr
      .filter((item) => item && String(item.title || '').trim().length > 0)
      .map((item, idx) => {
        const patternsArr = Array.isArray(item.patterns)
          ? item.patterns
          : item.patterns
            ? Object.values(item.patterns)
            : [];
        const examplesArr = Array.isArray(item.examples)
          ? item.examples
          : item.examples
            ? Object.values(item.examples)
            : [];
        const cleanTitle = String(item.title || `Topic ${idx + 1}`).trim();
        return {
          id: item.id || idx + 1,
          shortTitle: String(item.shortTitle || cleanTitle).trim(),
          title: cleanTitle,
          explanation: String(item.explanation || '').trim(),
          patterns: patternsArr.map((p) => String(p || '').trim()).filter(Boolean),
          examples: examplesArr.map((ex) => String(ex || '').trim()).filter(Boolean)
        };
      });

    return cleaned.length > 0 ? cleaned : ML.cloneDefaultStudyMaterials();
  }

  function subscribeStudyMaterials(callback) {
    callback(readLocalStudyMaterials());

    if (storageMode === 'firebase' && db && fb) {
      try {
        const studyRef = fb.ref(db, 'studyMaterials');
        const unsub = fb.onValue(
          studyRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const normalized = normalizeStudyMaterials(snapshot.val());
              try {
                localStorage.setItem(LS_STUDY_KEY, JSON.stringify(normalized));
              } catch (_) {}
              callback(normalized);
            } else {
              const defaults = ML.cloneDefaultStudyMaterials();
              fb.set(studyRef, defaults).catch(() => {});
              callback(defaults);
            }
          },
          (err) => {
            console.warn('[Magic Library] Study materials listener fallback:', err);
          }
        );
        return unsub;
      } catch (err) {
        switchToLocalFallback(err.message);
      }
    }

    localStudyListeners.add(callback);
    return () => localStudyListeners.delete(callback);
  }

  async function saveStudyMaterials(topicsArray) {
    const normalized = normalizeStudyMaterials(topicsArray);
    writeLocalStudyMaterials(normalized);

    if (storageMode === 'firebase' && db && fb) {
      try {
        const studyRef = fb.ref(db, 'studyMaterials');
        await withTimeout(fb.set(studyRef, normalized), FIREBASE_TIMEOUT_MS);
        return { mode: 'firebase' };
      } catch (err) {
        switchToLocalFallback(err.message);
        return { mode: 'local', fallback: true };
      }
    }

    return { mode: 'local' };
  }

  // ==========================================================================
  // TEACHER PIN
  // ==========================================================================
  async function getTeacherPin() {
    const localPin = localStorage.getItem(LS_PIN_KEY) || ML.DEFAULT_TEACHER_PIN;
    if (storageMode === 'firebase' && db && fb) {
      try {
        const pinRef = fb.ref(db, 'settings/teacherPin');
        const snap = await withTimeout(fb.get(pinRef), FIREBASE_TIMEOUT_MS);
        if (snap.exists() && snap.val()) {
          return String(snap.val());
        }
      } catch (err) {
        console.warn('[Magic Library] Using local PIN fallback:', err.message);
      }
    }
    return localPin;
  }

  async function saveTeacherPin(newPin) {
    const cleanPin = String(newPin || '').trim();
    if (!cleanPin) throw new Error('PIN cannot be empty.');
    localStorage.setItem(LS_PIN_KEY, cleanPin);

    if (storageMode === 'firebase' && db && fb) {
      try {
        const pinRef = fb.ref(db, 'settings/teacherPin');
        await withTimeout(fb.set(pinRef, cleanPin), FIREBASE_TIMEOUT_MS);
      } catch (err) {
        switchToLocalFallback(err.message);
      }
    }
  }

  // ==========================================================================
  // MULTIPLAYER ROOMS (Max 10 Players per Room)
  // ==========================================================================
  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  function generatePlayerId() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function buildInitialPlayer(playerId, playerName, isHost) {
    return {
      id: playerId,
      name: playerName.trim(),
      isHost: Boolean(isHost),
      score: 0,
      currentLevel: 1,
      completedLevels: 0,
      endingNote: '',
      finished: false,
      joinedAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  function createLocalRoomRecord(playerId, playerObj) {
    const rooms = readLocalRooms();
    let roomCode = generateRoomCode();
    while (rooms[roomCode]) {
      roomCode = generateRoomCode();
    }
    rooms[roomCode] = {
      code: roomCode,
      createdAt: Date.now(),
      maxPlayers: MAX_PLAYERS_PER_ROOM,
      players: {
        [playerId]: playerObj
      }
    };
    writeLocalRooms(rooms, roomCode);
    return { roomCode, playerId };
  }

  async function createRoom(playerName) {
    const cleanName = String(playerName || '').trim();
    if (!cleanName) throw new Error('Please enter your Scholar Name first.');

    const playerId = generatePlayerId();
    const playerObj = buildInitialPlayer(playerId, cleanName, true);

    if (storageMode === 'firebase' && db && fb) {
      try {
        for (let attempt = 0; attempt < 5; attempt++) {
          const roomCode = generateRoomCode();
          const roomRef = fb.ref(db, `rooms/${roomCode}`);
          const snap = await withTimeout(fb.get(roomRef), FIREBASE_TIMEOUT_MS);
          if (!snap.exists()) {
            await withTimeout(
              fb.set(roomRef, {
                code: roomCode,
                createdAt: Date.now(),
                maxPlayers: MAX_PLAYERS_PER_ROOM,
                players: { [playerId]: playerObj }
              }),
              FIREBASE_TIMEOUT_MS
            );
            return { roomCode, playerId };
          }
        }
      } catch (err) {
        switchToLocalFallback(err.message);
        return createLocalRoomRecord(playerId, playerObj);
      }
    }

    return createLocalRoomRecord(playerId, playerObj);
  }

  function joinLocalRoomRecord(roomCode, playerId, playerObj) {
    const rooms = readLocalRooms();
    const roomData = rooms[roomCode];
    if (!roomData) {
      throw new Error(`Room "${roomCode}" was not found. Create a room first or check the code.`);
    }
    const existingPlayers = roomData.players ? Object.keys(roomData.players) : [];
    if (existingPlayers.length >= MAX_PLAYERS_PER_ROOM) {
      throw new Error(`Room "${roomCode}" is full (${MAX_PLAYERS_PER_ROOM}/${MAX_PLAYERS_PER_ROOM} players).`);
    }

    roomData.players = roomData.players || {};
    roomData.players[playerId] = playerObj;
    writeLocalRooms(rooms, roomCode);
    return { roomCode, playerId };
  }

  async function joinRoom(rawRoomCode, playerName) {
    const cleanName = String(playerName || '').trim();
    const roomCode = String(rawRoomCode || '').trim().toUpperCase();

    if (!cleanName) throw new Error('Please enter your Scholar Name first.');
    if (roomCode.length !== 6) {
      throw new Error('Room code must be 6 characters (e.g., MAGIC7).');
    }

    const playerId = generatePlayerId();
    const playerObj = buildInitialPlayer(playerId, cleanName, false);

    if (storageMode === 'firebase' && db && fb) {
      try {
        const roomRef = fb.ref(db, `rooms/${roomCode}`);
        const snap = await withTimeout(fb.get(roomRef), FIREBASE_TIMEOUT_MS);
        if (!snap.exists()) {
          throw new Error(`Room "${roomCode}" was not found. Please check the code.`);
        }
        const roomData = snap.val();
        const existingPlayers = roomData.players ? Object.keys(roomData.players) : [];
        if (existingPlayers.length >= MAX_PLAYERS_PER_ROOM) {
          throw new Error(`Room "${roomCode}" is full (${MAX_PLAYERS_PER_ROOM}/${MAX_PLAYERS_PER_ROOM} players).`);
        }

        const playerRef = fb.ref(db, `rooms/${roomCode}/players/${playerId}`);
        await withTimeout(fb.set(playerRef, playerObj), FIREBASE_TIMEOUT_MS);
        return { roomCode, playerId };
      } catch (err) {
        // Re-throw genuine validation errors (not found / full)
        if (err.message && (err.message.includes('not found') || err.message.includes('is full'))) {
          throw err;
        }
        switchToLocalFallback(err.message);
        return joinLocalRoomRecord(roomCode, playerId, playerObj);
      }
    }

    return joinLocalRoomRecord(roomCode, playerId, playerObj);
  }

  async function updatePlayerProgress(roomCode, playerId, patch) {
    if (!roomCode || roomCode === 'SOLO' || !playerId) return;

    const updates = Object.assign({}, patch, { updatedAt: Date.now() });

    if (storageMode === 'firebase' && db && fb) {
      try {
        const playerRef = fb.ref(db, `rooms/${roomCode}/players/${playerId}`);
        await withTimeout(fb.update(playerRef, updates), FIREBASE_TIMEOUT_MS);
        return;
      } catch (err) {
        switchToLocalFallback(err.message);
      }
    }

    const rooms = readLocalRooms();
    if (rooms[roomCode] && rooms[roomCode].players && rooms[roomCode].players[playerId]) {
      rooms[roomCode].players[playerId] = Object.assign(
        {},
        rooms[roomCode].players[playerId],
        updates
      );
      writeLocalRooms(rooms, roomCode);
    }
  }

  function subscribeRoom(roomCode, callback) {
    if (!roomCode || roomCode === 'SOLO') {
      return function () {};
    }

    if (storageMode === 'firebase' && db && fb) {
      try {
        const roomRef = fb.ref(db, `rooms/${roomCode}`);
        return fb.onValue(roomRef, (snapshot) => {
          callback(snapshot.exists() ? snapshot.val() : null);
        });
      } catch (err) {
        switchToLocalFallback(err.message);
      }
    }

    if (!localRoomListeners.has(roomCode)) {
      localRoomListeners.set(roomCode, new Set());
    }
    localRoomListeners.get(roomCode).add(callback);

    const rooms = readLocalRooms();
    callback(rooms[roomCode] || null);

    return function () {
      const set = localRoomListeners.get(roomCode);
      if (set) {
        set.delete(callback);
        if (set.size === 0) localRoomListeners.delete(roomCode);
      }
    };
  }

  ML.firebaseConfig = firebaseConfig;
  ML.MAX_PLAYERS_PER_ROOM = MAX_PLAYERS_PER_ROOM;
  ML.dbLayer = {
    initDataLayer,
    getStorageMode,
    subscribeGameContent,
    saveGameContent,
    subscribePracticeQuestions,
    savePracticeQuestions,
    subscribeStudyMaterials,
    saveStudyMaterials,
    getTeacherPin,
    saveTeacherPin,
    createRoom,
    joinRoom,
    updatePlayerProgress,
    subscribeRoom
  };
})(window);
