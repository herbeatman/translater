    // =========================================================
    // 1. DEFAULT SYSTEM PROMPT & SAFETY SETTINGS
    // =========================================================
    const DEFAULT_SYSTEM_PROMPT = `[공리]
입력: 원문 섹션이 <main id="원문">...</main> 형식으로 주어짐. 각 줄은 <p id="ID">원문</p> 형식.
출력: 다른 어떠한 설명이나 인사말도 없이 한국어 번역 결과만을 즉시 제공.
HTML 구조를 훼손하거나 삭제하지 않고 그대로 유지하며, <main id="번역">으로 시작해 반드시 </main>으로 종료.
번역 시 <p id="ID"> 부분은 원문과 동일한 ID로 정확히 일대일 대응하도록 작성. 문장이 여러 줄에 걸쳐 있어도 임의로 합치지 않음.

[지침]
직역투를 피하며 웹소설 특유의 호흡과 감정이 살도록 자연스럽게 의역하되, 원문의 말투와 내용은 철저히 유지.
원문의 사실 관계를 왜곡하거나 고유명사의 과한 현지화 금지.
일본어 고유명사는 대중에게 친숙한 서브컬처 통용 표기를 우선하고, 불확실하다면 실제 일본어 발음에 가깝게 표기.
원문에 漢字《ルビ》 형태의 루비(후리가나)가 있다면 단순 발음 표기는 자연스럽게 녹이고, 중의적 의미나 특수 명칭(예: 異能《ギフト》)은 문맥에 맞게 루비의 의도를 살려 번역.

[작품별 번역 노트 및 고유명사]
{{note}}`;

    const SAFETY_BLOCK_NONE = [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
    ];

    // =========================================================
    // 2. SAMPLE NOVELS
    // =========================================================
    const SAMPLE_PACKS = {
      kakuyomu: {
        site: 'kakuyomu',
        siteLabel: '카쿠요무',
        novelId: 'sample-kakuyomu-01',
        title: '변경의 연금술사는 조용히 살고 싶다',
        urlBase: 'https://kakuyomu.jp/works/16817330651409602226',
        styleNote: '주인공 레온은 차분하고 무뚝뚝한 1인칭(나) 반말투. 판타지 분위기에 맞춰 깔끔한 문체 유지.',
        glossary: [
          { src: 'レオン', tgt: '레온' },
          { src: 'ミリア', tgt: '미리아' },
          { src: '王都', tgt: '왕도' }
        ],
        episodes: [
          {
            num: 1,
            title: '제1화 왕도를 떠나 변경으로',
            url: 'https://kakuyomu.jp/works/16817330651409602226/episodes/16817330651409684038',
            nextUrl: 'https://kakuyomu.jp/works/16817330651409602226/episodes/16817330651409684099',
            sourceParagraphs: [
              '「レオン、お前は今日をもってクビだ」',
              '王都の錬金術ギルドでそう告げられたとき、俺は不思議と怒りを感じなかった。',
              'むしろ、これでようやく静かな場所へ行けるという安堵の方が大きかったのだ。',
              '「わかりました。荷物をまとめて出ていきます」',
              'こうして俺は、馬車に揺られて北の辺境へと向かうことになった。'
            ],
            translatedParagraphs: [
              '「레온, 너는 오늘부로 해고다.」',
              '왕도의 연금술 길드에서 그런 통보를 받았을 때, 나는 신기하게도 화가 나지 않았다.',
              '오히려 이걸로 드디어 조용한 곳으로 갈 수 있다는 안도감이 더 컸던 것이다.',
              '「알겠습니다. 짐을 챙겨서 나가겠습니다.」',
              '그렇게 나는 마차에 몸을 실은 채 북쪽 변경으로 향하게 되었다.'
            ]
          },
          {
            num: 2,
            title: '제2화 숲속의 작은 공방과 미리아',
            url: 'https://kakuyomu.jp/works/16817330651409602226/episodes/16817330651409684099',
            sourceParagraphs: [
              '辺境の村に着いて三日目、森の奥に古びた小屋を見つけた。',
              '壊れかけた錬金釜を修理していると、扉を叩く音が響いた。',
              '「あの、ここが新しい薬屋さんの家ですか？」',
              'そこに立っていたのは、赤いマントを羽織った少女ミリアだった。'
            ],
            translatedParagraphs: null
          }
        ]
      },
      syosetu: {
        site: 'syosetu',
        siteLabel: '소설가가 되자',
        novelId: 'sample-syosetu-01',
        title: '회귀한 마도사는 두 번 후회하지 않는다',
        urlBase: 'https://ncode.syosetu.com/n8038ed',
        styleNote: '진지한 회귀물 톤. 마법 명칭은 직관적인 한자어 번역.',
        glossary: [
          { src: 'アレン', tgt: '알렌' },
          { src: '黒炎', tgt: '흑염' }
        ],
        episodes: [
          {
            num: 1,
            title: '제1화 10년 전의 아침',
            url: 'https://ncode.syosetu.com/n8038ed/1/',
            sourceParagraphs: [
              '目を開けると、そこは見慣れた学園の寮の天井だった。',
              '「……夢か？ いや、これは十年前の朝だ」',
              '手のひらを見つめる。黒炎の呪いはまだ刻まれていない。',
              '今度こそ、アレンは誰にも奪わせないと心に誓った。'
            ],
            translatedParagraphs: null
          },
          {
            num: 2,
            title: '제2화 입학식과 첫 번째 선택',
            url: 'https://ncode.syosetu.com/n8038ed/2/',
            sourceParagraphs: [
              '大講堂には千人近い新入生が集まっていた。',
              '前世ではこの日に裏切られたのだ。',
              'しかし、今の俺には未来の記憶がある。'
            ],
            translatedParagraphs: null
          }
        ]
      },
      hameln: {
        site: 'hameln',
        siteLabel: '하멜른',
        novelId: 'sample-hameln-01',
        title: '뒷골목의 정보상과 검은 고양이',
        urlBase: 'https://syosetu.org/novel/300001',
        styleNote: '가볍고 위트 있는 대화체 위주.',
        glossary: [
          { src: 'クロ', tgt: '쿠로' }
        ],
        episodes: [
          {
            num: 1,
            title: '제1화 비 오는 날의 의뢰인',
            url: 'https://syosetu.org/novel/300001/1.html',
            sourceParagraphs: [
              '雨の降る夜ほど、厄介な客がやって来るものだ。',
              'カウンターの上で丸くなっていた黒猫のクロが、片目だけを開けた。',
              '「おいおい、こんな時間に誰だよ」'
            ],
            translatedParagraphs: null
          }
        ]
      }
    };

    // =========================================================
    // 3. INDEXEDDB + LIGHTWEIGHT LOCALSTORAGE ENGINE
    // =========================================================
    const LEGACY_STORAGE_KEY = 'novelbridge_v1_state';
    const PREFS_STORAGE_KEY = 'novelbridge_v2_prefs';
    const SCROLL_STORAGE_KEY = 'novelbridge_v2_scrolls';
    const IDB_NAME = 'NovelBridgeDB';
    const IDB_STORE = 'novels';

    let idbHandle = null;
    let idbAvailable = false;

    function openNovelDB() {
      return new Promise((resolve) => {
        if (!window.indexedDB) { resolve(null); return; }
        try {
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE, { keyPath: 'id' });
            }
          };
          req.onsuccess = (e) => {
            idbHandle = e.target.result;
            idbAvailable = true;
            resolve(idbHandle);
          };
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    }

    function idbGetAllNovels() {
      return new Promise((resolve) => {
        if (!idbHandle) { resolve(null); return; }
        try {
          const tx = idbHandle.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    }

    function idbPutNovel(novel) {
      if (!idbHandle || !novel || !novel.id) return;
      try {
        const tx = idbHandle.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(novel);
      } catch (e) { /* ignore */ }
    }

    function idbDeleteNovel(novelId) {
      if (!idbHandle || !novelId) return;
      try {
        const tx = idbHandle.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(novelId);
      } catch (e) { /* ignore */ }
    }

    function idbClearAllNovels() {
      if (!idbHandle) return;
      try {
        const tx = idbHandle.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
      } catch (e) { /* ignore */ }
    }

    const defaultState = {
      activeTab: 'library',
      libraryFilter: 'all',
      libraryLayout: 'list',
      appTheme: 'system',
      syncReaderDark: true,
      autoNoteOnFirst: true,
      preserveRuby: true,
      autoPrefetch: true,
      safetyBlockNone: true,
      notifyProgress: true,
      settings: {
        apiKey: '',
        model: 'gemini-3.8-flash',
        fallbackModel: 'gemini-3.6-flash',
        temperature: 0.7,
        corsProxy: '',
        systemPrompt: DEFAULT_SYSTEM_PROMPT
      },
      readerPrefs: {
        theme: 'paper',
        font: 'sans',
        fontSize: 17,
        lineHeight: 1.8,
        paraGap: 18,
        margin: 'normal',
        originalMode: 0,
        touchScroll: true
      },
      novels: [
        {
          id: SAMPLE_PACKS.kakuyomu.novelId,
          site: SAMPLE_PACKS.kakuyomu.site,
          siteLabel: SAMPLE_PACKS.kakuyomu.siteLabel,
          title: SAMPLE_PACKS.kakuyomu.title,
          urlBase: SAMPLE_PACKS.kakuyomu.urlBase,
          styleNote: SAMPLE_PACKS.kakuyomu.styleNote,
          glossary: [...SAMPLE_PACKS.kakuyomu.glossary],
          lastReadEpisodeNum: 1,
          updatedAt: new Date().toISOString(),
          episodes: structuredClone(SAMPLE_PACKS.kakuyomu.episodes)
        }
      ],
      currentReader: {
        novelId: SAMPLE_PACKS.kakuyomu.novelId,
        episodeNum: 1
      },
      draftForm: {
        url: '',
        site: 'custom',
        title: '',
        episodeNum: 1,
        episodeTitle: '',
        sourceText: '',
        styleNote: '',
        glossary: [],
        nextUrl: ''
      }
    };

    let state = structuredClone(defaultState);
    let scrollMap = {};
    let readerChromeVisible = true;
    let tocTargetNovelId = null;
    let confirmCallback = null;
    let batchState = { novelId: null, selectedNums: new Set(), running: false, stopRequested: false };
    let prefetchInFlight = new Set();
    let activeParaContext = null;
    let scrollSaveTimer = null;
    let notifPermissionAsked = false;

    function loadScrollMap() {
      try {
        const raw = localStorage.getItem(SCROLL_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch (e) { return {}; }
    }

    function saveScrollPosition(novelId, epNum, scrollY, scrollPct) {
      const key = `${novelId}:${epNum}`;
      scrollMap[key] = { y: Math.round(scrollY), pct: scrollPct };
      try {
        localStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(scrollMap));
      } catch (e) { /* ignore */ }
    }

    function savePrefsOnly() {
      try {
        const prefsObj = {
          activeTab: state.activeTab,
          libraryFilter: state.libraryFilter,
          libraryLayout: state.libraryLayout,
          appTheme: state.appTheme,
          syncReaderDark: state.syncReaderDark,
          autoNoteOnFirst: state.autoNoteOnFirst,
          preserveRuby: state.preserveRuby,
          autoPrefetch: state.autoPrefetch,
          safetyBlockNone: state.safetyBlockNone,
          notifyProgress: state.notifyProgress,
          migratedTo38Flash: !!state.migratedTo38Flash,
          settings: state.settings,
          readerPrefs: state.readerPrefs,
          currentReader: state.currentReader
        };
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefsObj));
      } catch (e) { /* ignore */ }
    }

    // Saves lightweight prefs + optional specific novel to IndexedDB (or fallback)
    function saveState(changedNovel = null) {
      savePrefsOnly();
      if (idbAvailable) {
        if (changedNovel) {
          idbPutNovel(changedNovel);
        } else {
          state.novels.forEach(n => idbPutNovel(n));
        }
      } else {
        try {
          localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
        } catch (e) { /* ignore quota */ }
      }
    }

    async function hydrateState() {
      scrollMap = loadScrollMap();
      await openNovelDB();

      // Load prefs (v2 or migrate from v1)
      let loadedPrefs = null;
      let legacyState = null;
      try {
        const pRaw = localStorage.getItem(PREFS_STORAGE_KEY);
        if (pRaw) loadedPrefs = JSON.parse(pRaw);
      } catch (e) { /* ignore */ }

      try {
        const lRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (lRaw) legacyState = JSON.parse(lRaw);
      } catch (e) { /* ignore */ }

      const base = loadedPrefs || legacyState || {};
      const mergedSettings = { ...defaultState.settings, ...(base.settings || {}) };
      if (['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'].includes(mergedSettings.model)) {
        mergedSettings.model = 'gemini-3.8-flash';
      }
      let didMigrate38 = !!base.migratedTo38Flash;
      if (!didMigrate38) {
        if (mergedSettings.model === 'gemini-4-hydrogen') {
          mergedSettings.model = 'gemini-3.8-flash';
        }
        if (mergedSettings.fallbackModel === 'gemini-3.8-flash') {
          mergedSettings.fallbackModel = 'gemini-3.6-flash';
        }
        didMigrate38 = true;
      }
      const mergedReader = { ...defaultState.readerPrefs, ...(base.readerPrefs || {}) };
      if (!['light', 'paper', 'sepia', 'dark', 'oled'].includes(mergedReader.theme)) {
        mergedReader.theme = 'paper';
      }

      state = {
        ...structuredClone(defaultState),
        ...base,
        migratedTo38Flash: didMigrate38,
        settings: mergedSettings,
        readerPrefs: mergedReader,
        draftForm: structuredClone(defaultState.draftForm)
      };
      if (!base.migratedTo38Flash) savePrefsOnly();

      // Load novels from IndexedDB (migrate from legacy localStorage if IDB is empty)
      if (idbAvailable) {
        const idbNovels = await idbGetAllNovels();
        if (idbNovels && idbNovels.length > 0) {
          idbNovels.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
          state.novels = idbNovels;
        } else if (legacyState && Array.isArray(legacyState.novels) && legacyState.novels.length > 0) {
          state.novels = legacyState.novels;
          state.novels.forEach(n => idbPutNovel(n));
          savePrefsOnly();
          try { localStorage.removeItem(LEGACY_STORAGE_KEY); } catch (e) { /* ignore */ }
        } else {
          state.novels.forEach(n => idbPutNovel(n));
        }
      } else if (legacyState && Array.isArray(legacyState.novels)) {
        state.novels = legacyState.novels;
      }

      const stEl = document.getElementById('storage-engine-status');
      if (stEl) {
        stEl.textContent = idbAvailable
          ? `IndexedDB 대용량 저장소 활성 (${state.novels.length}작품)`
          : '브라우저 로컬 저장소 모드';
      }
    }

    // =========================================================
    // 4. CAPACITOR NATIVE STATUS-BAR NOTIFICATION BRIDGE
    // =========================================================
    let lastNotifAt = 0;
    async function notifyStatus(title, body, isDone = false) {
      if (!state.notifyProgress) return;
      const plugin = window.Capacitor?.Plugins?.LocalNotifications;
      if (!plugin) return;

      const now = Date.now();
      if (!isDone && now - lastNotifAt < 1800) return; // Throttle updates
      lastNotifAt = now;

      try {
        if (!notifPermissionAsked) {
          notifPermissionAsked = true;
          const perm = await plugin.checkPermissions();
          if (perm.display !== 'granted') {
            await plugin.requestPermissions();
          }
        }
        await plugin.schedule({
          notifications: [{
            id: 9001,
            title,
            body,
            ongoing: !isDone,
            autoCancel: isDone,
            silent: !isDone
          }]
        });
      } catch (e) {
        // Ignore if permission denied or plugin unavailable
      }
    }

    // =========================================================
    // 5. THEME & DARK MODE
    // =========================================================
    const systemDarkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function isAppDarkActive() {
      if (state.appTheme === 'dark') return true;
      if (state.appTheme === 'light') return false;
      return systemDarkQuery ? systemDarkQuery.matches : false;
    }

    function getEffectiveReaderTheme() {
      if (state.syncReaderDark && isAppDarkActive()) {
        return state.readerPrefs.theme === 'oled' ? 'oled' : 'dark';
      }
      return state.readerPrefs.theme || 'paper';
    }

    function applyAppTheme() {
      const dark = isAppDarkActive();
      document.documentElement.classList.toggle('dark', dark);

      const meta = document.getElementById('meta-theme-color');
      if (meta) {
        if (state.activeTab === 'reader') {
          const map = { light: '#FFFFFF', paper: '#F6F3EA', sepia: '#EDE2CE', dark: '#161920', oled: '#000000' };
          meta.setAttribute('content', map[getEffectiveReaderTheme()] || '#0B0E14');
        } else {
          meta.setAttribute('content', dark ? '#0B0E14' : '#FFFFFF');
        }
      }

      const moonIcon = document.getElementById('icon-theme-moon');
      const sunIcon = document.getElementById('icon-theme-sun');
      if (moonIcon && sunIcon) {
        moonIcon.classList.toggle('hidden', dark);
        sunIcon.classList.toggle('hidden', !dark);
      }

      document.querySelectorAll('.app-theme-btn').forEach(btn => {
        const active = btn.dataset.appTheme === state.appTheme;
        btn.className = `app-theme-btn py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
          active
            ? 'bg-white dark:bg-darkcard text-emerald-600 dark:text-emerald-400 shadow-sm'
            : 'text-slate-500 dark:text-slate-400'
        }`;
      });

      const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = !!val; };
      setChk('setting-sync-reader-dark', state.syncReaderDark);
      setChk('setting-auto-note', state.autoNoteOnFirst !== false);
      setChk('setting-preserve-ruby', state.preserveRuby !== false);
      setChk('setting-auto-prefetch', state.autoPrefetch !== false);
      setChk('setting-safety-off', state.safetyBlockNone !== false);
      setChk('setting-notify-progress', state.notifyProgress !== false);

      if (state.activeTab === 'reader') applyReaderTheme();
    }

    if (systemDarkQuery && systemDarkQuery.addEventListener) {
      systemDarkQuery.addEventListener('change', () => {
        if (state.appTheme === 'system') applyAppTheme();
      });
    }
