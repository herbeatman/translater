    // =========================================================
    // 7. NAVIGATION & HEADER
    // =========================================================
    function switchTab(tab) {
      state.activeTab = tab;
      savePrefsOnly();

      const isReader = tab === 'reader';
      document.getElementById('app-header').classList.toggle('hidden', isReader);
      document.getElementById('bottom-nav').classList.toggle('hidden', isReader);

      document.getElementById('view-library').classList.toggle('hidden', tab !== 'library');
      document.getElementById('view-translate').classList.toggle('hidden', tab !== 'translate');
      document.getElementById('view-settings').classList.toggle('hidden', tab !== 'settings');
      document.getElementById('view-reader').classList.toggle('hidden', !isReader);

      const titles = { library: '내 서재', translate: 'URL 번역', settings: '설정' };
      const titleEl = document.getElementById('header-title');
      if (titleEl && titles[tab]) titleEl.textContent = titles[tab];

      ['library', 'translate', 'settings'].forEach(t => {
        const btn = document.getElementById(`tab-btn-${t}`);
        if (!btn) return;
        const active = t === tab;
        btn.classList.toggle('text-emerald-600', active);
        btn.classList.toggle('dark:text-emerald-400', active);
        btn.classList.toggle('text-slate-400', !active);
        btn.classList.toggle('dark:text-slate-500', !active);
        const span = btn.querySelector('span');
        if (span) {
          span.classList.toggle('font-bold', active);
          span.classList.toggle('font-medium', !active);
        }
      });

      applyAppTheme();

      if (tab === 'library') renderLibrary();
      if (tab === 'translate') renderTranslateForm();
      if (tab === 'settings') renderSettingsForm();
      if (tab === 'reader') {
        readerChromeVisible = true;
        updateReaderChromeVisibility();
        renderReader();
      }
    }

    function updateApiStatusBadge() {
      const hasKey = state.settings.apiKey.trim().length > 0;
      const dot = document.getElementById('api-status-dot');
      const navDot = document.getElementById('nav-settings-dot');
      const txt = document.getElementById('api-status-text');
      const hint = document.getElementById('translate-mode-hint');

      if (hasKey) {
        dot.className = 'w-2 h-2 rounded-full bg-emerald-500 shrink-0';
        if (navDot) navDot.className = 'absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-darkbg';
        txt.textContent = 'API 연결됨';
        const fbTxt = (state.settings.fallbackModel && state.settings.fallbackModel !== 'none')
          ? ` (예비: ${escapeHtml(state.settings.fallbackModel)})`
          : '';
        hint.innerHTML = `<strong class="text-emerald-600 dark:text-emerald-400">${escapeHtml(state.settings.model)}</strong>${fbTxt}`;
      } else {
        dot.className = 'w-2 h-2 rounded-full bg-amber-400 shrink-0';
        if (navDot) navDot.className = 'absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-darkbg';
        txt.textContent = '데모 모드';
        hint.innerHTML = 'API 키 미입력 시 <strong class="text-amber-500">데모 번역 모드</strong>로 동작합니다.';
      }
    }

    // =========================================================
    // 8. LIBRARY RENDERING
    // =========================================================
    function updateFilterChips() {
      document.querySelectorAll('.filter-chip').forEach(btn => {
        const active = btn.dataset.filter === state.libraryFilter;
        btn.className = `filter-chip shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold transition ${
          active
            ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-sm'
            : 'bg-white dark:bg-darkcard border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
        }`;
      });
    }

    function updateLayoutToggleIcon() {
      const isGrid = state.libraryLayout === 'grid';
      document.getElementById('icon-layout-grid').classList.toggle('hidden', isGrid);
      document.getElementById('icon-layout-list').classList.toggle('hidden', !isGrid);
    }

    function renderLibrary() {
      updateFilterChips();
      updateLayoutToggleIcon();

      const heroWrap = document.getElementById('continue-reading-wrap');
      const lastNovel = state.novels.find(n => n.id === state.currentReader.novelId) || state.novels[0];
      if (lastNovel) {
        const lastEp = lastNovel.episodes.find(e => e.num === lastNovel.lastReadEpisodeNum) || lastNovel.episodes[0];
        const translatedCount = lastNovel.episodes.filter(e => e.translatedParagraphs && e.translatedParagraphs.length > 0).length;
        const totalCount = Math.max(1, lastNovel.episodes.length);
        const pct = Math.round((translatedCount / totalCount) * 100);
        const grad = getCoverGradient(lastNovel);

        heroWrap.innerHTML = `
          <div class="bg-white dark:bg-darkcard rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-sm flex items-center gap-3.5">
            <div class="book-cover w-16 rounded-xl bg-gradient-to-br ${grad} text-white p-2 flex flex-col justify-between shrink-0" style="height: 88px;">
              <span class="text-[9px] font-bold uppercase tracking-wider opacity-85 truncate">${escapeHtml(lastNovel.siteLabel)}</span>
              <span class="text-[11px] font-bold leading-tight line-clamp-3">${escapeHtml(lastNovel.title)}</span>
            </div>
            <div class="min-w-0 flex-1 space-y-1.5">
              <span class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">최근 읽은 작품</span>
              <h2 class="text-sm font-bold text-slate-900 dark:text-white truncate">${escapeHtml(lastNovel.title)}</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHtml(lastEp ? lastEp.title : '1화')}</p>
              <div class="flex items-center gap-2 pt-0.5">
                <div class="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div class="h-full bg-emerald-500 rounded-full" style="width: ${pct}%"></div>
                </div>
                <span class="text-[10px] font-semibold text-slate-400 tabular-nums shrink-0">${translatedCount}/${totalCount}화</span>
              </div>
            </div>
            <button id="btn-hero-continue" type="button" class="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm shrink-0 whitespace-nowrap active:scale-95 transition">이어읽기</button>
          </div>
        `;
        document.getElementById('btn-hero-continue').addEventListener('click', () => {
          const epNum = lastNovel.lastReadEpisodeNum || (lastNovel.episodes[0] && lastNovel.episodes[0].num) || 1;
          openReader(lastNovel.id, epNum);
        });
      } else {
        heroWrap.innerHTML = '';
      }

      const filtered = state.novels.filter(n => state.libraryFilter === 'all' || n.site === state.libraryFilter);
      document.getElementById('library-count-label').textContent = `총 ${filtered.length}작품`;

      const grid = document.getElementById('library-grid');
      grid.innerHTML = '';

      if (filtered.length === 0) {
        grid.className = 'space-y-3';
        grid.innerHTML = `
          <div class="bg-white dark:bg-darkcard rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
            <p class="text-sm text-slate-500 dark:text-slate-400">해당 분류에 저장된 작품이 없습니다.</p>
            <button id="empty-go-translate" type="button" class="px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl">새 소설 URL 번역하기</button>
          </div>
        `;
        document.getElementById('empty-go-translate').addEventListener('click', () => switchTab('translate'));
        return;
      }

      const isGrid = state.libraryLayout === 'grid';
      grid.className = isGrid ? 'grid grid-cols-2 gap-3' : 'space-y-3';

      filtered.forEach(novel => {
        const translatedCount = novel.episodes.filter(e => e.translatedParagraphs && e.translatedParagraphs.length > 0).length;
        const totalCount = novel.episodes.length;
        const grad = getCoverGradient(novel);
        const card = document.createElement('div');

        if (isGrid) {
          card.className = 'bg-white dark:bg-darkcard rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 shadow-sm flex flex-col justify-between gap-2.5';
          card.innerHTML = `
            <div data-action="read-novel" class="cursor-pointer space-y-2">
              <div class="book-cover w-full aspect-[3/4] rounded-xl bg-gradient-to-br ${grad} text-white p-3 flex flex-col justify-between">
                <div class="flex items-center justify-between gap-1">
                  <span class="px-2 py-0.5 rounded-md bg-black/25 backdrop-blur-sm text-[10px] font-semibold">${escapeHtml(novel.siteLabel)}</span>
                  <span class="text-[10px] font-semibold opacity-90">${translatedCount}/${totalCount}화</span>
                </div>
                <div class="text-sm font-bold leading-snug line-clamp-3">${escapeHtml(novel.title)}</div>
              </div>
              <h3 class="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">${escapeHtml(novel.title)}</h3>
            </div>
            <div class="flex items-center justify-between gap-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button type="button" data-action="open-toc" class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">목차</button>
              <button type="button" data-action="edit-note" class="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 px-1.5 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40">노트</button>
              <button type="button" data-action="delete-novel" class="text-[11px] font-semibold text-rose-500 px-1.5 py-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40">삭제</button>
            </div>
          `;
        } else {
          card.className = 'bg-white dark:bg-darkcard rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-sm space-y-3';
          card.innerHTML = `
            <div data-action="read-novel" class="flex items-start gap-3 cursor-pointer">
              <div class="book-cover w-14 rounded-xl bg-gradient-to-br ${grad} text-white p-2 flex flex-col justify-end shrink-0" style="height: 76px;">
                <span class="text-[10px] font-bold leading-tight line-clamp-3">${escapeHtml(novel.title)}</span>
              </div>
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${getSiteBadgeColor(novel.site)} whitespace-nowrap">${escapeHtml(novel.siteLabel)}</span>
                  <span class="text-[11px] font-medium text-slate-400 tabular-nums shrink-0">번역 ${translatedCount}/${totalCount}화</span>
                </div>
                <h3 class="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">${escapeHtml(novel.title)}</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">${escapeHtml(novel.styleNote || '작성된 번역 지침 없음')}</p>
              </div>
            </div>
            <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
              <div class="flex items-center gap-1">
                <button type="button" data-action="open-toc" class="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-darkelev rounded-lg whitespace-nowrap active:scale-95 transition">목차</button>
                <button type="button" data-action="edit-note" class="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-darkelev rounded-lg whitespace-nowrap active:scale-95 transition">노트/번역</button>
                <button type="button" data-action="delete-novel" class="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition" aria-label="삭제">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
              <button type="button" data-action="read-novel" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl whitespace-nowrap active:scale-95 transition">
                ${novel.lastReadEpisodeNum ? `${novel.lastReadEpisodeNum}화 읽기` : '읽기'}
              </button>
            </div>
          `;
        }

        card.querySelectorAll('[data-action="read-novel"]').forEach(el => {
          el.addEventListener('click', () => {
            const epNum = novel.lastReadEpisodeNum || (novel.episodes[0] && novel.episodes[0].num) || 1;
            openReader(novel.id, epNum);
          });
        });
        card.querySelector('[data-action="open-toc"]').addEventListener('click', () => openTocModal(novel.id));
        card.querySelector('[data-action="edit-note"]').addEventListener('click', () => {
          loadNovelIntoForm(novel.id);
          switchTab('translate');
        });
        card.querySelector('[data-action="delete-novel"]').addEventListener('click', () => {
          openConfirm('작품 삭제', `"${novel.title}" 작품과 저장된 회차를 서재에서 삭제할까요?`, () => {
            state.novels = state.novels.filter(n => n.id !== novel.id);
            idbDeleteNovel(novel.id);
            savePrefsOnly();
            renderLibrary();
            showToast('서재에서 삭제되었습니다.', 'info');
          });
        });

        grid.appendChild(card);
      });

      if (window.lucide) window.lucide.createIcons({ nodes: [grid] });
    }

    // =========================================================
    // 9. TRANSLATE FORM, 2-STAGE SMART NOTE & STREAMING RUNNER
    // =========================================================
    function renderTranslateForm() {
      const f = state.draftForm;
      document.getElementById('input-novel-url').value = f.url || '';
      document.getElementById('input-novel-title').value = f.title || '';
      document.getElementById('input-episode-num').value = f.episodeNum || 1;
      document.getElementById('input-episode-title').value = f.episodeTitle || '';
      document.getElementById('input-source-text').value = f.sourceText || '';
      document.getElementById('input-style-note').value = f.styleNote || '';
      document.getElementById('input-system-prompt').value = state.settings.systemPrompt;

      updateSiteBadgeFromUrl(f.url);
      updateSourceCount();
      renderGlossaryList();
    }

    function updateSiteBadgeFromUrl(url) {
      const info = detectSite(url);
      const badge = document.getElementById('detected-site-badge');
      if (url && url.trim()) {
        badge.textContent = info.label;
        badge.className = `px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${getSiteBadgeColor(info.key)}`;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
      state.draftForm.site = info.key;
    }

    function updateSourceCount() {
      const txt = document.getElementById('input-source-text').value;
      const paras = splitParagraphs(txt);
      document.getElementById('source-char-count').textContent = `${txt.length}자 · ${paras.length}문단`;
    }

    function renderGlossaryList() {
      const container = document.getElementById('glossary-list');
      container.innerHTML = '';
      (state.draftForm.glossary || []).forEach((item, idx) => {
        const chip = document.createElement('span');
        chip.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-xs font-medium';
        chip.innerHTML = `<span>${escapeHtml(item.src)} → ${escapeHtml(item.tgt)}</span><button type="button" class="hover:text-rose-500 font-bold leading-none" aria-label="삭제">×</button>`;
        chip.querySelector('button').addEventListener('click', () => {
          state.draftForm.glossary.splice(idx, 1);
          renderGlossaryList();
        });
        container.appendChild(chip);
      });
    }

    function loadSamplePack(packKey, epIndex = 0) {
      const pack = SAMPLE_PACKS[packKey];
      if (!pack) return;
      const ep = pack.episodes[epIndex] || pack.episodes[0];

      let existing = state.novels.find(n => n.id === pack.novelId);
      if (!existing) {
        existing = {
          id: pack.novelId,
          site: pack.site,
          siteLabel: pack.siteLabel,
          title: pack.title,
          urlBase: pack.urlBase,
          styleNote: pack.styleNote,
          glossary: [...pack.glossary],
          lastReadEpisodeNum: 1,
          updatedAt: new Date().toISOString(),
          episodes: structuredClone(pack.episodes)
        };
        state.novels.unshift(existing);
        saveState(existing);
      }

      state.draftForm = {
        url: ep.url,
        site: pack.site,
        title: pack.title,
        episodeNum: ep.num,
        episodeTitle: ep.title,
        sourceText: ep.sourceParagraphs.join('\n'),
        styleNote: pack.styleNote,
        glossary: [...pack.glossary],
        nextUrl: ep.nextUrl || ''
      };
      renderTranslateForm();
      showToast(`${pack.siteLabel} 샘플 (${ep.title}) 불러옴`, 'success');
    }

    function loadNovelIntoForm(novelId, targetEpNum = null) {
      const novel = state.novels.find(n => n.id === novelId);
      if (!novel) return;
      const ep = targetEpNum
        ? novel.episodes.find(e => e.num === targetEpNum)
        : novel.episodes[novel.episodes.length - 1];
      const nextNum = ep ? (ep.translatedParagraphs ? ep.num + 1 : ep.num) : 1;
      const targetEp = novel.episodes.find(e => e.num === nextNum) || ep;

      state.draftForm = {
        url: targetEp ? targetEp.url : novel.urlBase,
        site: novel.site,
        title: novel.title,
        episodeNum: targetEp ? targetEp.num : nextNum,
        episodeTitle: targetEp ? targetEp.title : `제${nextNum}화`,
        sourceText: targetEp ? (targetEp.sourceParagraphs || []).join('\n') : '',
        styleNote: novel.styleNote || '',
        glossary: [...(novel.glossary || [])],
        nextUrl: targetEp?.nextUrl || ''
      };
    }

    function demoExtractNote(paragraphs, existingGlossary) {
      const joined = paragraphs.join('\n');
      const candidates = [
        { src: 'レオン', tgt: '레온' }, { src: 'ミリア', tgt: '미리아' },
        { src: '王都', tgt: '왕도' }, { src: '錬金術ギルド', tgt: '연금술 길드' },
        { src: 'アレン', tgt: '알렌' }, { src: '黒炎', tgt: '흑염' }, { src: 'クロ', tgt: '쿠로' }
      ];
      const existingSrcs = new Set((existingGlossary || []).map(g => g.src));
      return {
        styleNote: '웹소설 특유의 자연스러운 호흡 유지. 주인공 내면 독백은 차분한 반말(평어체), 인물의 성격과 관계에 맞춰 대사 말투(반말/존댓말)를 일관되게 구분.',
        glossary: candidates.filter(c => joined.includes(c.src) && !existingSrcs.has(c.src))
      };
    }

    async function autoExtractTranslationNote(silent = false) {
      const url = document.getElementById('input-novel-url').value.trim();
      const sourceText = document.getElementById('input-source-text').value;
      const paragraphs = splitParagraphs(sourceText);
      const currentEpNum = parseInt(document.getElementById('input-episode-num').value, 10) || 1;
      const titleInput = document.getElementById('input-novel-title').value.trim();

      if (paragraphs.length === 0 && !url) {
        if (!silent) showToast('먼저 URL을 입력하거나 일본어 원문을 붙여넣어 주세요.', 'warn');
        return false;
      }

      const btn = document.getElementById('btn-auto-extract-note');
      const lbl = document.getElementById('btn-auto-note-label');
      btn.disabled = true;
      lbl.textContent = '작품 분석 중...';

      try {
        const currentNote = document.getElementById('input-style-note').value.trim();
        const existingGlossary = state.draftForm.glossary || [];
        const apiKey = state.settings.apiKey.trim();
        let extracted = null;
        let analyzedEpNums = [];

        // Reuse locally cached episodes of this novel to avoid redundant crawling
        const cachedNovel = state.novels.find(n => (titleInput && n.title === titleInput) || (url && n.urlBase && url.startsWith(n.urlBase)));

        if (apiKey) {
          let synopsis = '';
          let tocSummary = '';
          let sampledSections = [];

          const workMainUrl = deriveWorkMainUrl(url);
          if (workMainUrl) {
            try {
              lbl.textContent = '목차 탐색 중...';
              const mainHtml = await fetchHtmlSmart(workMainUrl);
              const parsedToc = parseWorkTocHtml(mainHtml, workMainUrl);
              synopsis = parsedToc.synopsis || '';

              if (parsedToc.episodes.length > 0) {
                let upToIdx = parsedToc.episodes.findIndex(e => e.url === url);
                if (upToIdx < 0) upToIdx = Math.min(parsedToc.episodes.length - 1, Math.max(0, currentEpNum - 1));
                const scopedEps = parsedToc.episodes.slice(0, upToIdx + 1);
                tocSummary = scopedEps.map(e => `${e.num}화: ${e.title}`).join('\n');

                let targetEps = [];
                if (scopedEps.length <= 8) {
                  targetEps = scopedEps;
                } else {
                  lbl.textContent = '핵심 화 선별 중...';
                  const selectPrompt = `당신은 일본 웹소설 편집자입니다.
독자가 현재 ${scopedEps.length}화 시점을 번역하려 합니다. 아래 [작품 소개]와 [1~${scopedEps.length}화 목차]를 보고,
초반 세계관·주인공 설정, 주요 조연 첫 등장, 핵심 아크/전환점이 될 만한 대표 회차 번호를 총 6~8개 골라주세요.
(1화와 마지막 ${scopedEps.length}화는 반드시 포함하세요.)
반드시 순수 JSON만 출력: {"selectedNums": [1, 2, 14, 27, ${scopedEps.length}]}

[작품 소개]
${synopsis || '없음'}

[목차]
${tocSummary.slice(0, 8000)}`;

                  try {
                    const picked = await callGeminiJson(selectPrompt, 0.2);
                    const pickedSet = new Set(
                      (Array.isArray(picked?.selectedNums) ? picked.selectedNums : [])
                        .map(n => parseInt(n, 10))
                        .filter(n => n >= 1 && n <= scopedEps.length)
                    );
                    pickedSet.add(1);
                    pickedSet.add(scopedEps.length);
                    targetEps = [...pickedSet].sort((a, b) => a - b).slice(0, 8).map(n => scopedEps[n - 1]).filter(Boolean);
                  } catch (pickErr) {
                    const indices = new Set([0, 1, Math.floor(scopedEps.length * 0.33), Math.floor(scopedEps.length * 0.66), scopedEps.length - 1]);
                    targetEps = [...indices].sort((a, b) => a - b).map(i => scopedEps[i]).filter(Boolean);
                  }
                }

                for (let i = 0; i < targetEps.length; i++) {
                  const epObj = targetEps[i];
                  lbl.textContent = `본문 수집 (${i + 1}/${targetEps.length})`;
                  analyzedEpNums.push(epObj.num);

                  // 1) Current textarea
                  if (epObj.url === url && paragraphs.length > 0) {
                    sampledSections.push(`=== [${epObj.num}화: ${epObj.title}] ===\n${paragraphs.join('\n').slice(0, 3000)}`);
                    continue;
                  }
                  // 2) Local IndexedDB cache hit (no redundant network fetch!)
                  const cachedEp = cachedNovel?.episodes.find(e => (e.url === epObj.url || e.num === epObj.num) && e.sourceParagraphs && e.sourceParagraphs.length > 0);
                  if (cachedEp) {
                    sampledSections.push(`=== [${epObj.num}화: ${epObj.title}] ===\n${cachedEp.sourceParagraphs.join('\n').slice(0, 2600)}`);
                    continue;
                  }
                  // 3) Network fetch
                  try {
                    const epHtml = await fetchHtmlSmart(epObj.url);
                    const parsedEp = parseEpisodeHtml(epHtml, epObj.url);
                    if (parsedEp.paras.length > 0) {
                      sampledSections.push(`=== [${epObj.num}화: ${epObj.title}] ===\n${parsedEp.paras.join('\n').slice(0, 2600)}`);
                    }
                    if (i < targetEps.length - 1) await new Promise(r => setTimeout(r, 200));
                  } catch (epErr) { /* skip */ }
                }
              }
            } catch (tocErr) { /* fallback to current ep */ }
          }

          if (sampledSections.length === 0 && paragraphs.length > 0) {
            sampledSections.push(`=== [현재 회차] ===\n${paragraphs.join('\n').slice(0, 12000)}`);
            analyzedEpNums = [currentEpNum];
          }
          if (sampledSections.length === 0) throw new Error('분석할 원문을 불러오지 못했습니다.');

          lbl.textContent = '노트 생성 중...';
          const existingGlossaryText = existingGlossary.length > 0
            ? existingGlossary.map(g => `${g.src}=${g.tgt}`).join('\n')
            : '없음';

          const finalPrompt = `당신은 일본 웹소설 한국어 번역 전문가입니다.
아래 작품의 [작품 소개], [목차], [선별된 핵심 회차 본문]을 종합 분석해 번역 일관성을 높이는 [작품 문체·말투 지침]과 [고유명사 용어집]을 작성하세요.

[기존 문체 지침]
${currentNote || '없음'}

[기존 용어집]
${existingGlossaryText}

[작품 소개]
${synopsis || '없음'}

[목차 요약]
${tocSummary ? tocSummary.slice(0, 4000) : '없음'}

[요구사항]
1. 반드시 순수 JSON만 출력: {"styleNote": "...", "glossary": [{"src": "...", "tgt": "..."}]}
2. styleNote: 작품 장르/분위기, 주인공과 주요 등장인물별 1인칭·말투(반말/존댓말/특유 어조), 게시판·특수 문체 처리 원칙을 3~6줄로 명확하게 정리.
3. glossary: 인명, 호칭, 지명, 스킬·마법명, 단체명, 특이 용어를 추출 (기존 용어집 중복 제외).

[선별된 핵심 회차 본문]
${sampledSections.join('\n\n').slice(0, 26000)}`;

          extracted = await callGeminiJson(finalPrompt, 0.3);
        } else {
          await new Promise(r => setTimeout(r, 300));
          extracted = demoExtractNote(paragraphs, existingGlossary);
          analyzedEpNums = [currentEpNum];
        }

        if (extracted && typeof extracted.styleNote === 'string' && extracted.styleNote.trim()) {
          document.getElementById('input-style-note').value = extracted.styleNote.trim();
          state.draftForm.styleNote = extracted.styleNote.trim();
        }

        let addedCount = 0;
        if (extracted && Array.isArray(extracted.glossary)) {
          const existingSet = new Set((state.draftForm.glossary || []).map(g => g.src));
          extracted.glossary.forEach(item => {
            const s = String(item?.src || '').trim();
            const t = String(item?.tgt || '').trim();
            if (s && t && !existingSet.has(s)) {
              state.draftForm.glossary.push({ src: s, tgt: t });
              existingSet.add(s);
              addedCount++;
            }
          });
        }

        renderGlossaryList();
        const epSummary = analyzedEpNums.length > 1
          ? `핵심 ${analyzedEpNums.length}화(${analyzedEpNums.join(',')}화) 분석 완료`
          : 'AI 번역 노트 정리 완료';
        showToast(`${epSummary} · 고유명사 ${addedCount}건 추가`, 'success');
        return true;
      } catch (err) {
        if (!silent) showToast(`자동 추출 실패: ${err.message}`, 'error');
        return false;
      } finally {
        btn.disabled = false;
        lbl.textContent = 'AI 자동 추출';
      }
    }

    async function runTranslation() {
      const url = document.getElementById('input-novel-url').value.trim();
      const title = document.getElementById('input-novel-title').value.trim() || '제목 없는 작품';
      const episodeNum = parseInt(document.getElementById('input-episode-num').value, 10) || 1;
      const episodeTitle = document.getElementById('input-episode-title').value.trim() || `제${episodeNum}화`;
      const sourceText = document.getElementById('input-source-text').value;

      const paragraphs = splitParagraphs(sourceText);
      if (paragraphs.length === 0) {
        showToast('번역할 일본어 원문을 입력해주세요.', 'warn');
        return;
      }

      const btn = document.getElementById('btn-run-translate');
      const lbl = document.getElementById('btn-translate-label');
      const progWrap = document.getElementById('single-progress-wrap');
      const progTxt = document.getElementById('single-progress-text');
      const progPct = document.getElementById('single-progress-pct');
      const progBar = document.getElementById('single-progress-bar');
      const progSub = document.getElementById('single-progress-sub');

      btn.disabled = true;
      lbl.textContent = '번역 진행 중...';
      progWrap.classList.remove('hidden');
      progBar.style.width = '4%';
      progPct.textContent = '0%';

      try {
        // Auto-extract note on first translate if note & glossary are empty and setting enabled
        let styleNote = document.getElementById('input-style-note').value.trim();
        let glossary = [...(state.draftForm.glossary || [])];

        if (state.autoNoteOnFirst !== false && !styleNote && glossary.length === 0 && state.settings.apiKey.trim()) {
          progTxt.textContent = '1단계: 번역 노트 자동 추출 중...';
          progSub.textContent = '작품 소개 · 목차 · 핵심 회차를 분석하고 있습니다.';
          notifyStatus('노벨브릿지 번역 준비', `${title} 번역 노트를 자동 추출 중...`, false);
          await autoExtractTranslationNote(true);
          styleNote = document.getElementById('input-style-note').value.trim();
          glossary = [...(state.draftForm.glossary || [])];
        }

        progTxt.textContent = `본문 번역 중 (0 / ${paragraphs.length}문단)`;
        progSub.textContent = `모델: ${state.settings.apiKey.trim() ? state.settings.model : '데모 모드'}`;
        notifyStatus(`${title} 번역 중`, `${episodeTitle} 번역 시작 (0%)`, false);

        let reqStartedAt = Date.now();
        let activeModelLabel = state.settings.apiKey.trim() ? state.settings.model : '데모 모드';
        let activeChunkLabel = '';
        const elapsedTimer = setInterval(() => {
          const sec = Math.floor((Date.now() - reqStartedAt) / 1000);
          progSub.textContent = `${activeModelLabel} 응답 생성 중...${activeChunkLabel} (${sec}초 경과)`;
        }, 1000);

        let translatedParagraphs, modelUsed;
        try {
          const result = await translateParagraphsWithAI(
            paragraphs,
            styleNote,
            glossary,
            (info) => {
              activeChunkLabel = info.totalChunks ? ` [${info.chunkIdx}/${info.totalChunks}구간]` : '';
              if (info.stage === 'retry') {
                progSub.textContent = `${info.model} 일시 과부하/끊김 — 잠시 후 재시도 중...`;
                return;
              }
              if (info.stage === 'fallback') {
                activeModelLabel = info.model;
                reqStartedAt = Date.now();
                progSub.textContent = `예비 모델(${info.model})로 자동 전환됨`;
                return;
              }
              if (info.stage === 'requesting') {
                activeModelLabel = info.model;
                reqStartedAt = Date.now();
                progSub.textContent = `${info.model} 응답 생성 중...${activeChunkLabel}`;
                return;
              }
              progTxt.textContent = `본문 번역 중 (${info.done} / ${info.total}문단)`;
              progPct.textContent = `${info.pct}%`;
              progBar.style.width = `${info.pct}%`;
              progSub.textContent = `사용 모델: ${info.model}${activeChunkLabel}`;
              notifyStatus(`${title} 번역 중`, `${episodeTitle} · ${info.done}/${info.total}문단 (${info.pct}%)`, false);
            }
          );
          translatedParagraphs = result.paragraphs;
          modelUsed = result.modelUsed;
        } finally {
          clearInterval(elapsedTimer);
        }

        const siteInfo = detectSite(url);
        let novel = state.novels.find(n => n.title === title);
        if (!novel) {
          novel = {
            id: 'novel-' + Date.now(),
            site: siteInfo.key,
            siteLabel: siteInfo.label,
            title,
            urlBase: deriveWorkMainUrl(url) || url,
            styleNote,
            glossary,
            lastReadEpisodeNum: episodeNum,
            updatedAt: new Date().toISOString(),
            episodes: []
          };
          state.novels.unshift(novel);
        } else {
          novel.styleNote = styleNote;
          novel.glossary = glossary;
          novel.lastReadEpisodeNum = episodeNum;
          novel.updatedAt = new Date().toISOString();
        }

        const nextUrlVal = state.draftForm.nextUrl || '';
        let ep = novel.episodes.find(e => e.num === episodeNum);
        if (!ep) {
          ep = { num: episodeNum, title: episodeTitle, url, nextUrl: nextUrlVal, sourceParagraphs: paragraphs, translatedParagraphs };
          novel.episodes.push(ep);
          novel.episodes.sort((a, b) => a.num - b.num);
        } else {
          ep.title = episodeTitle;
          ep.url = url || ep.url;
          if (nextUrlVal) ep.nextUrl = nextUrlVal;
          ep.sourceParagraphs = paragraphs;
          ep.translatedParagraphs = translatedParagraphs;
        }

        saveState(novel);
        notifyStatus('번역 완료!', `${title} · ${episodeTitle} 서재에 저장됨`, true);
        showToast(`번역 완료! (${modelUsed})`, 'success');
        openReader(novel.id, episodeNum);
      } catch (err) {
        notifyStatus('번역 실패', `${episodeTitle}: ${err.message}`, true);
        showToast(`번역 실패: ${err.message}`, 'error');
      } finally {
        btn.disabled = false;
        lbl.textContent = 'AI 번역 실행 & 서재에 저장';
        setTimeout(() => progWrap.classList.add('hidden'), 1200);
      }
    }

    // =========================================================
    // 10. SETTINGS FORM
    // =========================================================
    function syncModelSelectUI(modelId) {
      const sel = document.getElementById('setting-model');
      const customInp = document.getElementById('setting-custom-model');
      const target = modelId || 'gemini-4-hydrogen';
      const hasOption = Array.from(sel.options).some(opt => opt.value === target && opt.value !== '__custom__');
      if (hasOption) {
        sel.value = target;
        customInp.classList.add('hidden');
      } else {
        sel.value = '__custom__';
        customInp.value = target;
        customInp.classList.remove('hidden');
      }
    }

    function renderSettingsForm() {
      document.getElementById('setting-api-key').value = state.settings.apiKey || '';
      syncModelSelectUI(state.settings.model || 'gemini-4-hydrogen');
      document.getElementById('setting-fallback-model').value = state.settings.fallbackModel || 'gemini-3.8-flash';
      document.getElementById('setting-temp').value = state.settings.temperature ?? 0.7;
      document.getElementById('setting-temp-val').textContent = state.settings.temperature ?? 0.7;
      document.getElementById('setting-proxy').value = state.settings.corsProxy || '';
      applyAppTheme();
    }
