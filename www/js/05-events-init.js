    // =========================================================
    // 12. EVENT LISTENERS
    // =========================================================
    document.getElementById('tab-btn-library').addEventListener('click', () => switchTab('library'));
    document.getElementById('tab-btn-translate').addEventListener('click', () => switchTab('translate'));
    document.getElementById('tab-btn-settings').addEventListener('click', () => switchTab('settings'));
    document.getElementById('btn-goto-translate').addEventListener('click', () => switchTab('translate'));
    document.getElementById('btn-header-api').addEventListener('click', () => switchTab('settings'));

    document.getElementById('btn-quick-theme').addEventListener('click', () => {
      state.appTheme = isAppDarkActive() ? 'light' : 'dark';
      savePrefsOnly();
      applyAppTheme();
      showToast(state.appTheme === 'dark' ? '다크 모드로 전환했습니다.' : '라이트 모드로 전환했습니다.', 'info');
    });

    document.querySelectorAll('.filter-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        state.libraryFilter = btn.dataset.filter;
        savePrefsOnly();
        renderLibrary();
      });
    });

    document.getElementById('btn-toggle-layout').addEventListener('click', () => {
      state.libraryLayout = state.libraryLayout === 'grid' ? 'list' : 'grid';
      savePrefsOnly();
      renderLibrary();
    });

    document.getElementById('input-novel-url').addEventListener('input', (e) => {
      state.draftForm.url = e.target.value;
      updateSiteBadgeFromUrl(e.target.value);
    });

    document.getElementById('btn-fetch-url').addEventListener('click', async () => {
      const url = document.getElementById('input-novel-url').value.trim();
      if (!url) { showToast('먼저 소설 회차 URL을 입력해주세요.', 'warn'); return; }
      const btn = document.getElementById('btn-fetch-url');
      const lbl = document.getElementById('btn-fetch-label');
      btn.disabled = true;
      lbl.textContent = '불러오는 중...';
      try {
        addAppLog('info', '회차 URL 불러오기 시작', url);
        const html = await fetchHtmlSmart(url);
        let { paras, epTitle, novelTitle, nextUrl, episodeNum } = parseEpisodeHtml(html, url);
        if (!episodeNum && url.includes('kakuyomu.jp')) {
          try {
            const workUrl = deriveWorkMainUrl(url);
            if (workUrl && workUrl !== url) {
              const toc = await fetchWorkTocCached(workUrl, false);
              const idx = toc ? toc.episodes.findIndex(e => e.url === url) : -1;
              if (idx >= 0) episodeNum = idx + 1;
            }
          } catch (tocErr) { /* ignore */ }
        }
        if (novelTitle && !document.getElementById('input-novel-title').value.trim()) {
          document.getElementById('input-novel-title').value = novelTitle;
        }
        if (episodeNum) {
          document.getElementById('input-episode-num').value = episodeNum;
          state.draftForm.episodeNum = episodeNum;
        }
        if (epTitle) document.getElementById('input-episode-title').value = epTitle;
        state.draftForm.nextUrl = nextUrl || '';
        document.getElementById('input-source-text').value = paras.join('\n');
        updateSourceCount();
        const epLabel = episodeNum ? `${episodeNum}화 · ` : '';
        addAppLog('info', '회차 불러오기 완료', `${epLabel}${paras.length}문단, 제목=${epTitle}`);
        showToast(nextUrl ? `${epLabel}${paras.length}개 문단 불러옴 (다음 화 감지)` : `${epLabel}${paras.length}개 문단을 불러왔습니다.`, 'success');
      } catch (err) {
        addAppLog('error', 'URL 불러오기 실패', `${url}\n${err?.message || String(err)}`);
        showToast(`URL 불러오기 실패: ${err?.message || '네트워크 오류'}`, 'error');
      } finally {
        btn.disabled = false;
        lbl.textContent = 'URL에서 원문 가져오기';
      }
    });

    document.getElementById('input-source-text').addEventListener('input', updateSourceCount);
    document.getElementById('btn-clear-source').addEventListener('click', () => {
      document.getElementById('input-source-text').value = '';
      updateSourceCount();
    });

    document.getElementById('btn-sample-kakuyomu').addEventListener('click', () => loadSamplePack('kakuyomu', 1));
    document.getElementById('btn-sample-syosetu').addEventListener('click', () => loadSamplePack('syosetu', 0));
    document.getElementById('btn-sample-hameln').addEventListener('click', () => loadSamplePack('hameln', 0));

    document.getElementById('btn-add-glossary').addEventListener('click', () => {
      const src = document.getElementById('input-glossary-src').value.trim();
      const tgt = document.getElementById('input-glossary-tgt').value.trim();
      if (!src || !tgt) { showToast('원어와 번역어를 모두 입력해주세요.', 'warn'); return; }
      state.draftForm.glossary.push({ src, tgt });
      document.getElementById('input-glossary-src').value = '';
      document.getElementById('input-glossary-tgt').value = '';
      renderGlossaryList();
    });

    document.getElementById('btn-toggle-bulk-glossary').addEventListener('click', () => {
      document.getElementById('bulk-glossary-panel').classList.toggle('hidden');
    });

    document.getElementById('btn-apply-bulk-glossary').addEventListener('click', () => {
      const raw = document.getElementById('input-bulk-glossary').value;
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      let added = 0;
      lines.forEach(line => {
        const sep = line.includes('=') ? '=' : (line.includes('->') ? '->' : null);
        if (!sep) return;
        const parts = line.split(sep);
        const src = (parts[0] || '').trim();
        const tgt = parts.slice(1).join(sep).trim();
        if (src && tgt) { state.draftForm.glossary.push({ src, tgt }); added++; }
      });
      if (added > 0) {
        document.getElementById('input-bulk-glossary').value = '';
        document.getElementById('bulk-glossary-panel').classList.add('hidden');
        renderGlossaryList();
        showToast(`고유명사 ${added}건을 추가했습니다.`, 'success');
      } else {
        showToast('원문=번역어 형식으로 입력해주세요.', 'warn');
      }
    });

    document.getElementById('btn-toggle-prompt').addEventListener('click', () => {
      document.getElementById('system-prompt-panel').classList.toggle('hidden');
    });
    document.getElementById('input-system-prompt').addEventListener('input', (e) => {
      state.settings.systemPrompt = e.target.value;
      savePrefsOnly();
    });
    document.getElementById('btn-reset-prompt').addEventListener('click', () => {
      state.settings.systemPrompt = DEFAULT_SYSTEM_PROMPT;
      document.getElementById('input-system-prompt').value = DEFAULT_SYSTEM_PROMPT;
      savePrefsOnly();
      showToast('시스템 프롬프트를 기본값으로 복원했습니다.', 'info');
    });

    document.getElementById('btn-auto-extract-note').addEventListener('click', () => autoExtractTranslationNote(false));
    document.getElementById('btn-run-translate').addEventListener('click', runTranslation);

    // Settings Listeners
    document.querySelectorAll('.app-theme-btn').forEach(btn => {
      btn.addEventListener('click', () => { state.appTheme = btn.dataset.appTheme; savePrefsOnly(); applyAppTheme(); });
    });
    document.getElementById('setting-sync-reader-dark').addEventListener('change', (e) => { state.syncReaderDark = e.target.checked; savePrefsOnly(); applyAppTheme(); });
    document.getElementById('setting-auto-note').addEventListener('change', (e) => { state.autoNoteOnFirst = e.target.checked; savePrefsOnly(); });
    document.getElementById('setting-preserve-ruby').addEventListener('change', (e) => { state.preserveRuby = e.target.checked; savePrefsOnly(); });
    document.getElementById('setting-auto-prefetch').addEventListener('change', (e) => { state.autoPrefetch = e.target.checked; savePrefsOnly(); });
    document.getElementById('setting-safety-off').addEventListener('change', (e) => { state.safetyBlockNone = e.target.checked; savePrefsOnly(); });
    document.getElementById('setting-notify-progress').addEventListener('change', (e) => { state.notifyProgress = e.target.checked; savePrefsOnly(); });

    document.getElementById('setting-temp').addEventListener('input', (e) => {
      document.getElementById('setting-temp-val').textContent = e.target.value;
    });
    document.getElementById('btn-toggle-key-vis').addEventListener('click', () => {
      const inp = document.getElementById('setting-api-key');
      const isPwd = inp.type === 'password';
      inp.type = isPwd ? 'text' : 'password';
      document.getElementById('btn-toggle-key-vis').textContent = isPwd ? '숨김' : '표시';
    });
    document.getElementById('setting-model').addEventListener('change', (e) => {
      const customInp = document.getElementById('setting-custom-model');
      if (e.target.value === '__custom__') { customInp.classList.remove('hidden'); customInp.focus(); }
      else customInp.classList.add('hidden');
    });

    document.getElementById('btn-fetch-models').addEventListener('click', async () => {
      const key = document.getElementById('setting-api-key').value.trim() || state.settings.apiKey.trim();
      if (!key) { showToast('먼저 Google AI Studio API 키를 입력해주세요.', 'warn'); return; }
      const btn = document.getElementById('btn-fetch-models');
      const lbl = document.getElementById('btn-fetch-models-label');
      btn.disabled = true;
      lbl.textContent = '불러오는 중...';
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const models = (data.models || [])
          .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map(m => ({ id: String(m.name || '').replace(/^models\//, ''), label: m.displayName || String(m.name || '').replace(/^models\//, '') }))
          .filter(m => m.id.startsWith('gemini-') && !/embedding|tts|image|2\.0|1\.5|2\.5-pro|2\.5-flash$/i.test(m.id));
        if (models.length === 0) throw new Error('사용 가능한 최신 텍스트 모델이 없습니다.');

        const sel = document.getElementById('setting-model');
        const prevVal = sel.value === '__custom__' ? document.getElementById('setting-custom-model').value.trim() : sel.value;
        sel.innerHTML = '';
        const grp = document.createElement('optgroup');
        grp.label = `내 API 키 최신 모델 (${models.length}개)`;
        models.forEach(m => {
          const opt = document.createElement('option');
          opt.value = m.id;
          opt.textContent = `${m.label} (${m.id})`;
          grp.appendChild(opt);
        });
        sel.appendChild(grp);
        const customOpt = document.createElement('option');
        customOpt.value = '__custom__';
        customOpt.textContent = '직접 모델 ID 입력...';
        sel.appendChild(customOpt);
        syncModelSelectUI(models.some(m => m.id === prevVal) ? prevVal : models[0].id);
        showToast(`최신 모델 ${models.length}개를 불러왔습니다.`, 'success');
      } catch (err) {
        showToast(`모델 목록 조회 실패: ${err.message}`, 'error');
      } finally {
        btn.disabled = false;
        lbl.textContent = 'API 최신 목록 불러오기';
      }
    });

    document.getElementById('btn-save-settings').addEventListener('click', () => {
      const selVal = document.getElementById('setting-model').value;
      const resolvedModel = selVal === '__custom__'
        ? (document.getElementById('setting-custom-model').value.trim() || 'gemini-3.8-flash')
        : selVal;
      state.settings.apiKey = document.getElementById('setting-api-key').value.trim();
      state.settings.model = resolvedModel;
      state.settings.fallbackModel = document.getElementById('setting-fallback-model').value;
      if (typeof clearModelCooldown === 'function') clearModelCooldown();
      state.settings.temperature = parseFloat(document.getElementById('setting-temp').value);
      state.settings.corsProxy = document.getElementById('setting-proxy').value.trim();
      savePrefsOnly();
      updateApiStatusBadge();
      showToast(`설정이 저장되었습니다. (${resolvedModel})`, 'success');
    });

    // Export / Import / Reset
    document.getElementById('btn-export-data').addEventListener('click', () => {
      try {
        const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), novels: state.novels, readerPrefs: state.readerPrefs }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `novelbridge_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('서재 백업 파일을 다운로드했습니다.', 'success');
      } catch (e) { showToast('백업 파일 생성에 실패했습니다.', 'error'); }
    });

    document.getElementById('input-import-data').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (!Array.isArray(data.novels)) throw new Error('올바른 백업 파일이 아닙니다.');
          state.novels = data.novels;
          if (data.readerPrefs) state.readerPrefs = { ...state.readerPrefs, ...data.readerPrefs };
          idbClearAllNovels();
          saveState();
          showToast(`총 ${data.novels.length}개 작품을 복원했습니다.`, 'success');
          switchTab('library');
        } catch (err) { showToast(`복원 실패: ${err.message}`, 'error'); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('btn-reset-all-data').addEventListener('click', () => {
      openConfirm('서재 초기화', '저장된 모든 작품과 설정이 초기화됩니다. 계속할까요?', () => {
        state = structuredClone(defaultState);
        scrollMap = {};
        idbClearAllNovels();
        try { localStorage.removeItem(SCROLL_STORAGE_KEY); } catch (e) { /* ignore */ }
        saveState();
        updateApiStatusBadge();
        applyAppTheme();
        switchTab('library');
        showToast('모든 데이터가 초기화되었습니다.', 'info');
      });
    });

    // Confirm Modal
    document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
      document.getElementById('modal-confirm').classList.add('hidden');
      confirmCallback = null;
    });
    document.getElementById('btn-confirm-ok').addEventListener('click', () => {
      document.getElementById('modal-confirm').classList.add('hidden');
      if (typeof confirmCallback === 'function') confirmCallback();
      confirmCallback = null;
    });

    // Reader Tap: Touch Scroll (Top 25% up / Bottom 30% down) & Center Toggle Chrome
    document.getElementById('reader-content-area').addEventListener('click', (e) => {
      if (typeof suppressNextReaderClick !== 'undefined' && suppressNextReaderClick) return;
      if (window.getSelection && window.getSelection().toString().length > 0) return;
      if (e.target.closest('button, a')) return;

      const touchScrollOn = state.readerPrefs.touchScroll !== false;
      const ratioY = e.clientY / Math.max(1, window.innerHeight);

      if (touchScrollOn && ratioY >= 0.7) {
        if (readerChromeVisible) { readerChromeVisible = false; updateReaderChromeVisibility(); }
        window.scrollBy({ top: Math.round(window.innerHeight * 0.78), behavior: 'smooth' });
        return;
      }
      if (touchScrollOn && ratioY <= 0.25) {
        if (readerChromeVisible) { readerChromeVisible = false; updateReaderChromeVisibility(); }
        window.scrollBy({ top: -Math.round(window.innerHeight * 0.78), behavior: 'smooth' });
        return;
      }
      readerChromeVisible = !readerChromeVisible;
      updateReaderChromeVisibility();
    });

    document.getElementById('btn-reader-back').addEventListener('click', () => switchTab('library'));
    document.getElementById('btn-toggle-original').addEventListener('click', () => {
      state.readerPrefs.originalMode = (state.readerPrefs.originalMode + 1) % 3;
      savePrefsOnly();
      renderReader();
    });
    document.getElementById('btn-reader-notes').addEventListener('click', () => {
      loadNovelIntoForm(state.currentReader.novelId, state.currentReader.episodeNum);
      switchTab('translate');
    });

    // Appearance Sheet
    const modalApp = document.getElementById('modal-appearance');
    document.getElementById('btn-reader-appearance').addEventListener('click', () => { applyReaderTheme(); modalApp.classList.remove('hidden'); });
    document.getElementById('btn-close-appearance').addEventListener('click', () => modalApp.classList.add('hidden'));
    modalApp.addEventListener('click', (e) => { if (e.target === modalApp) modalApp.classList.add('hidden'); });

    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.readerPrefs.theme = btn.dataset.theme;
        if (['light', 'paper', 'sepia'].includes(btn.dataset.theme) && state.syncReaderDark && isAppDarkActive()) {
          state.syncReaderDark = false;
        }
        savePrefsOnly();
        applyReaderTheme();
      });
    });
    document.querySelectorAll('.font-btn').forEach(btn => {
      btn.addEventListener('click', () => { state.readerPrefs.font = btn.dataset.font; savePrefsOnly(); applyReaderTheme(); });
    });
    document.querySelectorAll('.margin-btn').forEach(btn => {
      btn.addEventListener('click', () => { state.readerPrefs.margin = btn.dataset.margin; savePrefsOnly(); applyReaderTheme(); });
    });
    document.querySelectorAll('.orig-btn').forEach(btn => {
      btn.addEventListener('click', () => { state.readerPrefs.originalMode = Number(btn.dataset.orig); savePrefsOnly(); renderReader(); });
    });
    document.getElementById('chk-touch-scroll').addEventListener('change', (e) => {
      state.readerPrefs.touchScroll = e.target.checked;
      savePrefsOnly();
    });
    document.getElementById('btn-font-dec').addEventListener('click', () => { state.readerPrefs.fontSize = Math.max(13, state.readerPrefs.fontSize - 1); savePrefsOnly(); applyReaderTheme(); });
    document.getElementById('btn-font-inc').addEventListener('click', () => { state.readerPrefs.fontSize = Math.min(26, state.readerPrefs.fontSize + 1); savePrefsOnly(); applyReaderTheme(); });
    document.getElementById('btn-lh-dec').addEventListener('click', () => { state.readerPrefs.lineHeight = Math.max(1.4, Number((state.readerPrefs.lineHeight - 0.1).toFixed(2))); savePrefsOnly(); applyReaderTheme(); });
    document.getElementById('btn-lh-inc').addEventListener('click', () => { state.readerPrefs.lineHeight = Math.min(2.3, Number((state.readerPrefs.lineHeight + 0.1).toFixed(2))); savePrefsOnly(); applyReaderTheme(); });
    document.getElementById('btn-pgap-dec').addEventListener('click', () => { state.readerPrefs.paraGap = Math.max(8, (state.readerPrefs.paraGap || 18) - 2); savePrefsOnly(); applyReaderTheme(); });
    document.getElementById('btn-pgap-inc').addEventListener('click', () => { state.readerPrefs.paraGap = Math.min(32, (state.readerPrefs.paraGap || 18) + 2); savePrefsOnly(); applyReaderTheme(); });

    // TOC Sheet
    const modalToc = document.getElementById('modal-toc');
    document.getElementById('btn-open-toc').addEventListener('click', () => openTocModal(state.currentReader.novelId));
    document.getElementById('btn-close-toc').addEventListener('click', () => modalToc.classList.add('hidden'));
    modalToc.addEventListener('click', (e) => { if (e.target === modalToc) modalToc.classList.add('hidden'); });
    document.getElementById('btn-toc-add-ep').addEventListener('click', () => {
      modalToc.classList.add('hidden');
      if (tocTargetNovelId) { loadNovelIntoForm(tocTargetNovelId); switchTab('translate'); }
    });

    // Batch TOC Mode & Runner
    function setTranslateMode(mode) {
      const isBatch = mode === 'batch';
      document.getElementById('panel-batch-toc').classList.toggle('hidden', !isBatch);
      document.getElementById('panel-single-url').classList.toggle('hidden', isBatch);
      document.getElementById('btn-mode-single').className = `py-2 rounded-xl text-xs transition whitespace-nowrap ${
        !isBatch ? 'font-bold bg-white dark:bg-darkelev text-emerald-600 dark:text-emerald-400 shadow-sm' : 'font-semibold text-slate-500 dark:text-slate-400'
      }`;
      document.getElementById('btn-mode-batch').className = `py-2 rounded-xl text-xs transition whitespace-nowrap ${
        isBatch ? 'font-bold bg-white dark:bg-darkelev text-emerald-600 dark:text-emerald-400 shadow-sm' : 'font-semibold text-slate-500 dark:text-slate-400'
      }`;
    }
    document.getElementById('btn-mode-single').addEventListener('click', () => setTranslateMode('single'));
    document.getElementById('btn-mode-batch').addEventListener('click', () => setTranslateMode('batch'));

    function renderBatchEpisodeList() {
      const novel = state.novels.find(n => n.id === batchState.novelId);
      const resultWrap = document.getElementById('batch-toc-result');
      if (!novel) { resultWrap.classList.add('hidden'); return; }
      resultWrap.classList.remove('hidden');
      document.getElementById('batch-novel-title').textContent = novel.title;
      const doneCount = novel.episodes.filter(e => e.translatedParagraphs && e.translatedParagraphs.length > 0).length;
      document.getElementById('batch-novel-meta').textContent = `총 ${novel.episodes.length}화 · 번역 완료 ${doneCount}화`;

      const list = document.getElementById('batch-ep-list');
      list.innerHTML = '';
      [...novel.episodes].sort((a, b) => a.num - b.num).forEach(ep => {
        const done = ep.translatedParagraphs && ep.translatedParagraphs.length > 0;
        const checked = batchState.selectedNums.has(ep.num);
        const row = document.createElement('label');
        row.className = 'flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-darkelev border border-slate-200/70 dark:border-slate-700/70 cursor-pointer';
        row.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0">
            <input type="checkbox" data-ep-num="${ep.num}" ${checked ? 'checked' : ''} class="w-4 h-4 rounded accent-emerald-600 shrink-0" />
            <span class="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">${escapeHtml(ep.title)}</span>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
            done ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }">${done ? '번역됨' : '미번역'}</span>
        `;
        row.querySelector('input').addEventListener('change', (ev) => {
          if (ev.target.checked) batchState.selectedNums.add(ep.num);
          else batchState.selectedNums.delete(ep.num);
          updateBatchRunButton();
        });
        list.appendChild(row);
      });
      updateBatchRunButton();
    }

    function updateBatchRunButton() {
      const n = batchState.selectedNums.size;
      document.getElementById('btn-run-batch').disabled = batchState.running || n === 0;
      document.getElementById('btn-run-batch-label').textContent = batchState.running ? '일괄 번역 진행 중...' : `선택한 ${n}화 일괄 번역 시작`;
    }

    document.getElementById('btn-fetch-toc').addEventListener('click', async () => {
      const url = document.getElementById('input-toc-url').value.trim();
      if (!url) { showToast('작품 메인 URL을 입력해주세요.', 'warn'); return; }
      const btn = document.getElementById('btn-fetch-toc');
      const lbl = document.getElementById('btn-fetch-toc-label');
      btn.disabled = true;
      lbl.textContent = '불러오는 중...';
      try {
        const html = await fetchHtmlSmart(url);
        const { novelTitle, episodes } = parseWorkTocHtml(html, url);
        if (episodes.length === 0) throw new Error('회차 목록을 찾지 못했습니다.');

        const siteInfo = detectSite(url);
        let novel = state.novels.find(n => n.title === novelTitle || (n.urlBase && n.urlBase === url));
        if (!novel) {
          novel = { id: 'novel-' + Date.now(), site: siteInfo.key, siteLabel: siteInfo.label, title: novelTitle, urlBase: url, styleNote: '', glossary: [], lastReadEpisodeNum: 1, updatedAt: new Date().toISOString(), episodes };
          state.novels.unshift(novel);
        } else {
          episodes.forEach(newEp => {
            const ex = novel.episodes.find(e => e.num === newEp.num || (e.url && e.url === newEp.url));
            if (!ex) novel.episodes.push(newEp);
            else if (newEp.nextUrl && !ex.nextUrl) ex.nextUrl = newEp.nextUrl;
          });
          novel.episodes.sort((a, b) => a.num - b.num);
        }
        saveState(novel);
        batchState.novelId = novel.id;
        batchState.selectedNums = new Set(novel.episodes.filter(e => !e.translatedParagraphs).slice(0, 5).map(e => e.num));
        renderBatchEpisodeList();
        showToast(`총 ${episodes.length}개 회차 목차를 불러왔습니다!`, 'success');
      } catch (err) {
        showToast(`목차 불러오기 실패: ${err.message}`, 'warn');
      } finally {
        btn.disabled = false;
        lbl.textContent = '목차 불러오기';
      }
    });

    document.getElementById('btn-sample-toc').addEventListener('click', () => {
      const pack = SAMPLE_PACKS.syosetu;
      let novel = state.novels.find(n => n.id === pack.novelId);
      if (!novel) {
        novel = { id: pack.novelId, site: pack.site, siteLabel: pack.siteLabel, title: pack.title, urlBase: pack.urlBase, styleNote: pack.styleNote, glossary: [...pack.glossary], lastReadEpisodeNum: 1, updatedAt: new Date().toISOString(), episodes: structuredClone(pack.episodes) };
        state.novels.unshift(novel);
        saveState(novel);
      }
      document.getElementById('input-toc-url').value = novel.urlBase;
      batchState.novelId = novel.id;
      batchState.selectedNums = new Set(novel.episodes.filter(e => !e.translatedParagraphs).map(e => e.num));
      renderBatchEpisodeList();
      showToast('샘플 작품 목차를 불러왔습니다.', 'success');
    });

    document.getElementById('btn-batch-select-5').addEventListener('click', () => {
      const novel = state.novels.find(n => n.id === batchState.novelId);
      if (!novel) return;
      batchState.selectedNums = new Set([...novel.episodes].sort((a, b) => a.num - b.num).filter(e => !e.translatedParagraphs || e.translatedParagraphs.length === 0).slice(0, 5).map(e => e.num));
      renderBatchEpisodeList();
    });
    document.getElementById('btn-batch-clear').addEventListener('click', () => { batchState.selectedNums.clear(); renderBatchEpisodeList(); });
    document.getElementById('btn-stop-batch').addEventListener('click', () => { batchState.stopRequested = true; showToast('현재 회차 완료 후 일괄 번역을 중단합니다.', 'info'); });

    document.getElementById('btn-run-batch').addEventListener('click', async () => {
      const novel = state.novels.find(n => n.id === batchState.novelId);
      if (!novel || batchState.selectedNums.size === 0 || batchState.running) return;

      if (activeForegroundTranslation) {
        showToast('이미 다른 번역이 진행 중입니다.', 'warn');
        return;
      }
      const queue = [...batchState.selectedNums].sort((a, b) => a - b);
      batchState.running = true;
      activeForegroundTranslation = true;
      batchState.stopRequested = false;
      updateBatchRunButton();

      const progWrap = document.getElementById('batch-progress-wrap');
      const progTxt = document.getElementById('batch-progress-text');
      const progPct = document.getElementById('batch-progress-pct');
      const progBar = document.getElementById('batch-progress-bar');
      const stopBtn = document.getElementById('btn-stop-batch');
      progWrap.classList.remove('hidden');
      stopBtn.classList.remove('hidden');

      // Auto-extract translation note before batch run if novel has no note yet
      if (state.autoNoteOnFirst !== false && !novel.styleNote && (!novel.glossary || novel.glossary.length === 0) && state.settings.apiKey.trim()) {
        progTxt.textContent = '사전 준비: 작품 번역 노트 자동 추출 중...';
        progPct.textContent = '0%';
        progBar.style.width = '5%';
        try {
          const firstEp = novel.episodes.find(e => e.num === queue[0]);
          const { extracted } = await extractSmartNoteForContext({
            url: firstEp?.url || novel.urlBase || '',
            paragraphs: firstEp?.sourceParagraphs || [],
            currentEpNum: queue[0],
            titleInput: novel.title,
            currentNote: '',
            existingGlossary: [],
            cachedNovel: novel,
            onStatus: (m) => { progTxt.textContent = `노트 추출: ${m}`; }
          });
          if (extracted?.styleNote) novel.styleNote = extracted.styleNote.trim();
          if (Array.isArray(extracted?.glossary)) {
            novel.glossary = extracted.glossary.filter(g => g?.src && g?.tgt).map(g => ({ src: String(g.src).trim(), tgt: String(g.tgt).trim() }));
          }
          saveState(novel);
          showToast(`일괄 번역 전 노트 자동 생성 완료 (고유명사 ${(novel.glossary || []).length}건)`, 'success');
        } catch (noteErr) {
          addAppLog('warn', '일괄 번역 사전 노트 추출 생략', noteErr?.message || '');
        }
      }

      let done = 0;
      for (let i = 0; i < queue.length; i++) {
        if (batchState.stopRequested) break;
        const epNum = queue[i];
        const ep = novel.episodes.find(e => e.num === epNum);
        if (!ep) continue;

        const basePct = Math.round((i / queue.length) * 100);
        progTxt.textContent = `[${i + 1}/${queue.length}] ${ep.title} 불러오는 중...`;
        progPct.textContent = `${basePct}%`;
        progBar.style.width = `${basePct}%`;
        notifyStatus(`${novel.title} 일괄 번역`, `[${i + 1}/${queue.length}화] ${ep.title} 진행 중 (${basePct}%)`, false);

        try {
          let paras = ep.sourceParagraphs || [];
          if (paras.length === 0 && ep.url) {
            const html = await fetchHtmlSmart(ep.url);
            const parsed = parseEpisodeHtml(html, ep.url);
            paras = parsed.paras;
            if (parsed.epTitle) ep.title = parsed.epTitle;
            if (parsed.nextUrl) ep.nextUrl = parsed.nextUrl;
            ep.sourceParagraphs = paras;
          }
          if (paras.length === 0) throw new Error('본문 없음');

          const { paragraphs: translated } = await translateParagraphsWithAI(paras, novel.styleNote, novel.glossary, (info) => {
            const combinedPct = Math.min(99, Math.round(((i + info.pct / 100) / queue.length) * 100));
            progTxt.textContent = `[${i + 1}/${queue.length}] ${ep.title} · ${info.done}/${info.total}문단`;
            progPct.textContent = `${combinedPct}%`;
            progBar.style.width = `${combinedPct}%`;
            notifyStatus(`${novel.title} 일괄 번역`, `[${i + 1}/${queue.length}화] ${info.done}/${info.total}문단 (${combinedPct}%)`, false);
          });

          ep.translatedParagraphs = translated;
          novel.updatedAt = new Date().toISOString();
          saveState(novel);
          batchState.selectedNums.delete(epNum);
          done++;
          renderBatchEpisodeList();
        } catch (err) {
          showToast(`${ep.title} 실패: ${err.message}`, 'error');
        }

        if (i < queue.length - 1 && !batchState.stopRequested) await new Promise(r => setTimeout(r, 900));
      }

      progTxt.textContent = batchState.stopRequested ? `중단됨 (${done}화 완료)` : `일괄 번역 완료 (${done}화)`;
      progPct.textContent = '100%';
      progBar.style.width = '100%';
      batchState.running = false;
      activeForegroundTranslation = false;
      stopBtn.classList.add('hidden');
      updateBatchRunButton();
      notifyStatus('일괄 번역 완료!', `${novel.title} 총 ${done}화 저장됨`, true);
      if (done > 0) showToast(`총 ${done}화 번역이 서재에 저장되었습니다!`, 'success');
    });

    // Paragraph Quick Action Sheet
    const modalPara = document.getElementById('modal-para-action');
    const closeParaSheet = () => { modalPara.classList.add('hidden'); activeParaContext = null; };
    document.getElementById('btn-close-para-action').addEventListener('click', closeParaSheet);
    modalPara.addEventListener('click', (e) => { if (e.target === modalPara) closeParaSheet(); });

    document.getElementById('btn-para-save').addEventListener('click', () => {
      if (!activeParaContext) return;
      const novel = state.novels.find(n => n.id === activeParaContext.novelId);
      const ep = novel?.episodes.find(e => e.num === activeParaContext.epNum);
      if (!ep || !ep.translatedParagraphs) return;
      ep.translatedParagraphs[activeParaContext.paraIdx] = document.getElementById('para-action-trans').value.trim();
      saveState(novel);
      closeParaSheet();
      renderReader();
      showToast('문단 수정이 저장되었습니다.', 'success');
    });

    document.getElementById('btn-para-retranslate').addEventListener('click', async () => {
      if (!activeParaContext) return;
      const novel = state.novels.find(n => n.id === activeParaContext.novelId);
      const ep = novel?.episodes.find(e => e.num === activeParaContext.epNum);
      if (!novel || !ep) return;
      const orig = (ep.sourceParagraphs && ep.sourceParagraphs[activeParaContext.paraIdx]) || '';
      if (!orig) { showToast('일본어 원문이 없어 재번역할 수 없습니다.', 'warn'); return; }

      const btn = document.getElementById('btn-para-retranslate');
      const lbl = document.getElementById('btn-para-retranslate-label');
      btn.disabled = true;
      lbl.textContent = '재번역 중...';
      try {
        const hint = document.getElementById('para-action-hint').value.trim();
        const combinedNote = [novel.styleNote, hint ? `이번 문단 추가 요청: ${hint}` : ''].filter(Boolean).join('\n');
        const { paragraphs: res } = await translateParagraphsWithAI([orig], combinedNote, novel.glossary);
        if (res && res[0]) {
          document.getElementById('para-action-trans').value = res[0];
          showToast('재번역 완료! 마음에 들면 [수정 저장]을 누르세요.', 'success');
        }
      } catch (err) {
        showToast(`재번역 실패: ${err.message}`, 'error');
      } finally {
        btn.disabled = false;
        lbl.textContent = '이 문단만 AI 재번역';
      }
    });

    document.getElementById('btn-para-add-glossary').addEventListener('click', () => {
      if (!activeParaContext) return;
      const novel = state.novels.find(n => n.id === activeParaContext.novelId);
      if (!novel) return;
      const s = document.getElementById('para-glossary-src').value.trim();
      const t = document.getElementById('para-glossary-tgt').value.trim();
      if (!s || !t) { showToast('원어와 번역어를 모두 입력해주세요.', 'warn'); return; }
      novel.glossary = novel.glossary || [];
      if (!novel.glossary.some(g => g.src === s)) {
        novel.glossary.push({ src: s, tgt: t });
        saveState(novel);
      }
      const ta = document.getElementById('para-action-trans');
      if (ta.value.includes(s)) ta.value = ta.value.split(s).join(t);
      document.getElementById('para-glossary-src').value = '';
      document.getElementById('para-glossary-tgt').value = '';
      showToast(`"${s} → ${t}" 고유명사 사전에 등록됨`, 'success');
    });

    // =========================================================
    // 13. INIT
    // =========================================================
    window.addEventListener('DOMContentLoaded', async () => {
      ensureDebugLogUI();
      await hydrateState();
      applyAppTheme();
      updateApiStatusBadge();
      switchTab(state.activeTab || 'library');
      if (window.lucide) window.lucide.createIcons();
      pushBackTrap('root');
    });

    // =========================================================
    // 14. ANDROID BACK GESTURE & MODAL NAVIGATION HANDLER
    // =========================================================
    function pushBackTrap(tag) {
      try { window.history.pushState({ nb: tag || 'nav', ts: Date.now() }, ''); } catch (e) {}
    }

    function handleAndroidBack() {
      const modalIds = ['modal-debug-log', 'modal-confirm', 'modal-para-action', 'modal-appearance', 'modal-toc'];
      for (const id of modalIds) {
        const el = document.getElementById(id);
        if (el && !el.classList.contains('hidden')) {
          el.classList.add('hidden');
          if (id === 'modal-para-action') activeParaContext = null;
          return true;
        }
      }
      if (state.activeTab === 'reader') {
        switchTab('library');
        return true;
      }
      if (state.activeTab !== 'library') {
        switchTab('library');
        return true;
      }
      return false;
    }

    window.addEventListener('popstate', () => {
      const handled = handleAndroidBack();
      if (handled) pushBackTrap('stay');
    });

    if (window.Capacitor?.Plugins?.App?.addListener) {
      window.Capacitor.Plugins.App.addListener('backButton', () => {
        if (!handleAndroidBack() && window.Capacitor?.Plugins?.App?.exitApp) {
          window.Capacitor.Plugins.App.exitApp();
        }
      });
    }
