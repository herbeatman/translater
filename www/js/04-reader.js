    // =========================================================
    // 11. IMMERSIVE READER (Touch Scroll, Missing Repair, Prefetch)
    // =========================================================
    function openReader(novelId, episodeNum) {
      state.currentReader = { novelId, episodeNum };
      const novel = state.novels.find(n => n.id === novelId);
      if (novel) {
        novel.lastReadEpisodeNum = episodeNum;
        saveState(novel);
      } else {
        savePrefsOnly();
      }
      switchTab('reader');
    }

    function updateReaderChromeVisibility() {
      const topBar = document.getElementById('reader-top-bar');
      const botBar = document.getElementById('reader-bottom-bar');
      topBar.style.transform = readerChromeVisible ? 'translateY(0)' : 'translateY(-110%)';
      botBar.style.transform = readerChromeVisible ? 'translateY(0)' : 'translateY(110%)';
    }

    function setReaderLiveBanner(visible, text = '', pct = 0) {
      const banner = document.getElementById('reader-live-banner');
      if (!visible) { banner.classList.add('hidden'); return; }
      banner.classList.remove('hidden');
      document.getElementById('reader-live-text').textContent = text;
      document.getElementById('reader-live-pct').textContent = `${pct}%`;
      document.getElementById('reader-live-bar').style.width = `${pct}%`;
    }

    function applyReaderTheme() {
      const sec = document.getElementById('view-reader');
      const effTheme = getEffectiveReaderTheme();
      sec.classList.remove('reader-theme-light', 'reader-theme-paper', 'reader-theme-sepia', 'reader-theme-dark', 'reader-theme-oled');
      sec.classList.add(`reader-theme-${effTheme}`);

      const area = document.getElementById('reader-paragraphs');
      area.classList.remove('font-sans-kr', 'font-serif-kr', 'font-batang-kr');
      const fontMap = { sans: 'font-sans-kr', serif: 'font-serif-kr', batang: 'font-batang-kr' };
      area.classList.add(fontMap[state.readerPrefs.font] || 'font-sans-kr');
      area.style.fontSize = `${state.readerPrefs.fontSize}px`;
      area.style.lineHeight = state.readerPrefs.lineHeight;
      area.style.gap = `${state.readerPrefs.paraGap || 18}px`;

      const article = document.getElementById('reader-content-area');
      const marginMap = { narrow: '14px', normal: '22px', wide: '32px' };
      const pad = marginMap[state.readerPrefs.margin] || '22px';
      article.style.paddingLeft = pad;
      article.style.paddingRight = pad;

      const modes = ['꺼짐', '흐리게', '함께'];
      document.getElementById('original-mode-label').textContent = modes[state.readerPrefs.originalMode] || '꺼짐';

      document.querySelectorAll('.theme-btn').forEach(btn => {
        const active = btn.dataset.theme === effTheme;
        btn.classList.toggle('border-emerald-500', active);
        btn.classList.toggle('ring-2', active);
        btn.classList.toggle('ring-emerald-500/30', active);
        btn.classList.toggle('border-slate-200', !active && ['light', 'paper', 'sepia'].includes(btn.dataset.theme));
        btn.classList.toggle('border-slate-700', !active && ['dark', 'oled'].includes(btn.dataset.theme));
      });

      document.querySelectorAll('.font-btn').forEach(btn => {
        const active = btn.dataset.font === state.readerPrefs.font;
        btn.className = `font-btn py-2.5 rounded-xl border text-xs font-semibold transition ${
          btn.dataset.font === 'serif' ? 'font-serif-kr' : btn.dataset.font === 'batang' ? 'font-batang-kr' : 'font-sans-kr'
        } ${
          active
            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
        }`;
      });

      document.querySelectorAll('.margin-btn').forEach(btn => {
        const active = btn.dataset.margin === (state.readerPrefs.margin || 'normal');
        btn.className = `margin-btn py-1.5 rounded-lg text-[11px] font-semibold transition ${
          active ? 'bg-white dark:bg-darkcard text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'
        }`;
      });

      document.querySelectorAll('.orig-btn').forEach(btn => {
        const active = Number(btn.dataset.orig) === state.readerPrefs.originalMode;
        btn.className = `orig-btn py-1.5 rounded-lg text-[11px] font-semibold transition ${
          active ? 'bg-white dark:bg-darkcard text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'
        }`;
      });

      document.getElementById('lbl-font-size').textContent = `${state.readerPrefs.fontSize}px`;
      document.getElementById('lbl-line-height').textContent = Number(state.readerPrefs.lineHeight).toFixed(2);
      document.getElementById('lbl-para-gap').textContent = `${state.readerPrefs.paraGap || 18}px`;
      const tsChk = document.getElementById('chk-touch-scroll');
      if (tsChk) tsChk.checked = state.readerPrefs.touchScroll !== false;

      const meta = document.getElementById('meta-theme-color');
      if (meta && state.activeTab === 'reader') {
        const map = { light: '#FFFFFF', paper: '#F6F3EA', sepia: '#EDE2CE', dark: '#161920', oled: '#000000' };
        meta.setAttribute('content', map[effTheme] || '#F6F3EA');
      }
    }

    function updateReadingProgress() {
      if (state.activeTab !== 'reader') return;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100)));
      document.getElementById('reader-progress-line').style.width = `${pct}%`;
      document.getElementById('reader-progress-pct').textContent = `${pct}%`;

      // Lightweight scroll position save (NEVER serializes full library!)
      clearTimeout(scrollSaveTimer);
      scrollSaveTimer = setTimeout(() => {
        saveScrollPosition(state.currentReader.novelId, state.currentReader.episodeNum, scrollTop, pct);
      }, 300);

      if (pct >= 65 && state.autoPrefetch !== false) {
        maybePrefetchNextEpisode();
      }
    }

    window.addEventListener('scroll', updateReadingProgress, { passive: true });

    let suppressNextReaderClick = false;
    let tocSortDesc = false;

    async function maybePrefetchNextEpisode() {
      if (activeForegroundTranslation || batchState.running) return;
      const novel = state.novels.find(n => n.id === state.currentReader.novelId);
      if (!novel) return;
      const sortedEps = [...novel.episodes].sort((a, b) => a.num - b.num);
      const curIdx = sortedEps.findIndex(e => e.num === state.currentReader.episodeNum);
      if (curIdx < 0) return;
      const curEp = sortedEps[curIdx];
      let nextEp = sortedEps[curIdx + 1] || null;
      const key = `${novel.id}:${curEp.num + 1}`;
      if (prefetchInFlight.has(key)) return;

      if (nextEp && nextEp.translatedParagraphs && nextEp.translatedParagraphs.length > 0) {
        const badge = document.getElementById('reader-prefetch-badge');
        if (badge) { badge.textContent = '다음 화 준비됨'; badge.classList.remove('hidden'); }
        return;
      }

      const targetUrl = nextEp?.url || curEp.nextUrl || '';
      const hasSource = nextEp && nextEp.sourceParagraphs && nextEp.sourceParagraphs.length > 0;
      if (!hasSource && !targetUrl) return;
      if (!hasSource && !state.settings.apiKey.trim()) return;

      prefetchInFlight.add(key);
      const badge = document.getElementById('reader-prefetch-badge');
      if (badge) { badge.textContent = '다음 화 미리 번역 중...'; badge.classList.remove('hidden'); }

      try {
        let paras = hasSource ? nextEp.sourceParagraphs : [];
        let epTitle = nextEp?.title || `제${curEp.num + 1}화`;
        let fetchedNextUrl = nextEp?.nextUrl || '';

        if (!hasSource && targetUrl) {
          const html = await fetchHtmlSmart(targetUrl);
          const parsed = parseEpisodeHtml(html, targetUrl);
          if (parsed.paras.length === 0) return;
          paras = parsed.paras;
          if (parsed.epTitle) epTitle = parsed.epTitle;
          if (parsed.nextUrl) fetchedNextUrl = parsed.nextUrl;
        }

        const { paragraphs: translated } = await translateParagraphsWithAI(paras, novel.styleNote, novel.glossary);
        if (!nextEp) {
          nextEp = { num: curEp.num + 1, title: epTitle, url: targetUrl, nextUrl: fetchedNextUrl, sourceParagraphs: paras, translatedParagraphs: translated };
          novel.episodes.push(nextEp);
          novel.episodes.sort((a, b) => a.num - b.num);
        } else {
          nextEp.title = epTitle;
          nextEp.sourceParagraphs = paras;
          nextEp.translatedParagraphs = translated;
          if (fetchedNextUrl) nextEp.nextUrl = fetchedNextUrl;
        }
        saveState(novel);
        if (state.activeTab === 'reader' && state.currentReader.novelId === novel.id && state.currentReader.episodeNum === curEp.num) {
          if (badge) { badge.textContent = '다음 화 준비됨'; badge.classList.remove('hidden'); }
          document.getElementById('btn-next-label').textContent = '다음 화';
          document.getElementById('btn-end-next-label').textContent = '다음 화 읽기';
        }
      } catch (e) {
        if (badge) badge.classList.add('hidden');
      } finally {
        prefetchInFlight.delete(key);
      }
    }

    async function oneClickTranslateAndOpenNext(novel, curEp, existingNextEp) {
      const targetUrl = existingNextEp?.url || curEp.nextUrl || '';
      const hasSource = existingNextEp && existingNextEp.sourceParagraphs && existingNextEp.sourceParagraphs.length > 0;
      const nextNum = existingNextEp ? existingNextEp.num : curEp.num + 1;

      if (!hasSource && !targetUrl) {
        state.draftForm = {
          url: novel.urlBase || '',
          site: novel.site,
          title: novel.title,
          episodeNum: nextNum,
          episodeTitle: `제${nextNum}화`,
          sourceText: '',
          styleNote: novel.styleNote || '',
          glossary: [...(novel.glossary || [])],
          nextUrl: ''
        };
        switchTab('translate');
        showToast(`${nextNum}화 URL을 입력해 이어서 번역하세요.`, 'info');
        return;
      }

      setReaderLiveBanner(true, `${nextNum}화 원문 불러오는 중...`, 5);
      notifyStatus(`${novel.title} 번역 중`, `${nextNum}화 불러오는 중...`, false);
      try {
        let paras = hasSource ? existingNextEp.sourceParagraphs : [];
        let epTitle = existingNextEp?.title || `제${nextNum}화`;
        let nextNextUrl = existingNextEp?.nextUrl || '';

        if (!hasSource && targetUrl) {
          const html = await fetchHtmlSmart(targetUrl);
          const parsed = parseEpisodeHtml(html, targetUrl);
          if (parsed.paras.length === 0) throw new Error('본문을 추출하지 못했습니다.');
          paras = parsed.paras;
          if (parsed.epTitle) epTitle = parsed.epTitle;
          if (parsed.nextUrl) nextNextUrl = parsed.nextUrl;
        }

        const { paragraphs: translated } = await translateParagraphsWithAI(paras, novel.styleNote, novel.glossary, (info) => {
          setReaderLiveBanner(true, `${epTitle} 번역 중 (${info.done}/${info.total}문단)`, info.pct);
          notifyStatus(`${novel.title} 번역 중`, `${epTitle} · ${info.pct}%`, false);
        });

        let epObj = existingNextEp;
        if (!epObj) {
          epObj = { num: nextNum, title: epTitle, url: targetUrl, nextUrl: nextNextUrl, sourceParagraphs: paras, translatedParagraphs: translated };
          novel.episodes.push(epObj);
          novel.episodes.sort((a, b) => a.num - b.num);
        } else {
          epObj.title = epTitle;
          epObj.sourceParagraphs = paras;
          epObj.translatedParagraphs = translated;
          if (nextNextUrl) epObj.nextUrl = nextNextUrl;
        }
        novel.updatedAt = new Date().toISOString();
        saveState(novel);
        setReaderLiveBanner(false);
        notifyStatus('번역 완료!', `${epTitle} 준비 완료`, true);
        showToast(`${epTitle} 번역 완료!`, 'success');
        openReader(novel.id, epObj.num);
      } catch (err) {
        setReaderLiveBanner(false);
        showToast(`자동 불러오기 실패: ${err.message}`, 'warn');
        state.draftForm = {
          url: targetUrl || novel.urlBase || '',
          site: novel.site,
          title: novel.title,
          episodeNum: nextNum,
          episodeTitle: existingNextEp?.title || `제${nextNum}화`,
          sourceText: hasSource ? existingNextEp.sourceParagraphs.join('\n') : '',
          styleNote: novel.styleNote || '',
          glossary: [...(novel.glossary || [])],
          nextUrl: ''
        };
        switchTab('translate');
      }
    }

    async function repairMissingParagraphs(novel, ep) {
      if (!ep.translatedParagraphs || !ep.sourceParagraphs) return;
      const missingIndices = [];
      ep.translatedParagraphs.forEach((t, i) => {
        if ((!t || t === '(번역 누락)') && ep.sourceParagraphs[i]) {
          missingIndices.push(i);
        }
      });
      if (missingIndices.length === 0) return;

      const btn = document.getElementById('btn-repair-missing');
      btn.disabled = true;
      btn.textContent = '보완 중...';
      setReaderLiveBanner(true, `누락된 ${missingIndices.length}문단 보완 중...`, 20);
      try {
        const missingSrcs = missingIndices.map(i => ep.sourceParagraphs[i]);
        const { paragraphs: fixed } = await translateParagraphsWithAI(missingSrcs, novel.styleNote, novel.glossary, (info) => {
          setReaderLiveBanner(true, `누락 문단 보완 (${info.done}/${info.total})`, info.pct);
        });
        missingIndices.forEach((origIdx, k) => {
          if (fixed[k] && fixed[k] !== '(번역 누락)') {
            ep.translatedParagraphs[origIdx] = fixed[k];
          }
        });
        saveState(novel);
        showToast(`누락 문단 ${missingIndices.length}건을 보완했습니다!`, 'success');
        renderReader();
      } catch (err) {
        showToast(`보완 실패: ${err.message}`, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '누락 보완';
        setReaderLiveBanner(false);
      }
    }

    function openParagraphActionSheet(novelId, epNum, paraIdx) {
      const novel = state.novels.find(n => n.id === novelId);
      const ep = novel?.episodes.find(e => e.num === epNum);
      if (!novel || !ep) return;
      activeParaContext = { novelId, epNum, paraIdx };
      document.getElementById('para-action-idx-label').textContent = `${ep.title} · ${paraIdx + 1}번째 문단`;
      document.getElementById('para-action-orig').textContent = (ep.sourceParagraphs && ep.sourceParagraphs[paraIdx]) || '(저장된 일본어 원문 없음)';
      document.getElementById('para-action-trans').value = (ep.translatedParagraphs && ep.translatedParagraphs[paraIdx]) || '';
      document.getElementById('para-action-hint').value = '';
      document.getElementById('para-glossary-src').value = '';
      document.getElementById('para-glossary-tgt').value = '';
      document.getElementById('modal-para-action').classList.remove('hidden');
    }

    function renderReader() {
      applyReaderTheme();

      const novel = state.novels.find(n => n.id === state.currentReader.novelId) || state.novels[0];
      if (!novel) {
        document.getElementById('reader-novel-title').textContent = '서재가 비어 있습니다';
        document.getElementById('reader-ep-title').textContent = '-';
        document.getElementById('reader-header-novel').textContent = '서재가 비어 있습니다';
        document.getElementById('reader-header-episode').textContent = '먼저 소설을 번역해 주세요';
        document.getElementById('reader-paragraphs').innerHTML = '';
        return;
      }

      const ep = novel.episodes.find(e => e.num === state.currentReader.episodeNum) || novel.episodes[0];
      if (!ep) return;

      document.getElementById('reader-novel-title').textContent = novel.title;
      document.getElementById('reader-ep-title').textContent = ep.title;
      document.getElementById('reader-header-novel').textContent = novel.title;
      document.getElementById('reader-header-episode').textContent = ep.title;
      document.getElementById('reader-progress-ep').textContent = ep.title;

      const container = document.getElementById('reader-paragraphs');
      container.innerHTML = '';

      // Detect missing paragraphs
      const missingBanner = document.getElementById('reader-missing-banner');
      if (ep.translatedParagraphs && ep.translatedParagraphs.length > 0) {
        const missingCount = ep.translatedParagraphs.filter((t, i) => (!t || t === '(번역 누락)') && ep.sourceParagraphs && ep.sourceParagraphs[i]).length;
        if (missingCount > 0) {
          document.getElementById('reader-missing-text').textContent = `누락된 ${missingCount}개 문단이 감지되었습니다`;
          missingBanner.classList.remove('hidden');
          document.getElementById('btn-repair-missing').onclick = () => repairMissingParagraphs(novel, ep);
        } else {
          missingBanner.classList.add('hidden');
        }
      } else {
        missingBanner.classList.add('hidden');
      }

      if (!ep.translatedParagraphs || ep.translatedParagraphs.length === 0) {
        container.innerHTML = `
          <div class="py-12 text-center space-y-4" onclick="event.stopPropagation()">
            <p class="text-sm reader-muted">이 회차(${escapeHtml(ep.title)})는 아직 번역되지 않았습니다.</p>
            <button id="btn-translate-this-ep" type="button" class="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-2xl shadow-sm transition">
              이 회차 지금 번역하기
            </button>
          </div>
        `;
        document.getElementById('btn-translate-this-ep').addEventListener('click', () => {
          loadNovelIntoForm(novel.id, ep.num);
          switchTab('translate');
        });
      } else {
        ep.translatedParagraphs.forEach((kr, idx) => {
          const jp = (ep.sourceParagraphs && ep.sourceParagraphs[idx]) || '';
          const block = document.createElement('div');
          block.className = 'space-y-1.5';

          if (jp && state.readerPrefs.originalMode > 0) {
            const origP = document.createElement('p');
            origP.className = 'text-[0.8em] leading-snug ' + (state.readerPrefs.originalMode === 1 ? 'opacity-40' : 'opacity-75');
            origP.textContent = jp;
            block.appendChild(origP);
          }

          const transP = document.createElement('p');
          transP.className = 'leading-[inherit] break-keep rounded-lg transition-colors active:bg-emerald-500/10' + (kr === '(번역 누락)' ? ' text-amber-500 font-semibold' : '');
          transP.textContent = kr;
          block.appendChild(transP);

          let pressTimer = null;
          let startY = 0;
          block.addEventListener('touchstart', (ev) => {
            startY = ev.touches[0].clientY;
            pressTimer = setTimeout(() => {
              pressTimer = null;
              suppressNextReaderClick = true;
              setTimeout(() => { suppressNextReaderClick = false; }, 500);
              openParagraphActionSheet(novel.id, ep.num, idx);
            }, 460);
          }, { passive: true });
          block.addEventListener('touchmove', (ev) => {
            if (pressTimer && Math.abs(ev.touches[0].clientY - startY) > 10) {
              clearTimeout(pressTimer);
              pressTimer = null;
            }
          }, { passive: true });
          block.addEventListener('touchend', () => {
            if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
          });
          block.addEventListener('contextmenu', (ev) => {
            ev.preventDefault();
            openParagraphActionSheet(novel.id, ep.num, idx);
          });

          container.appendChild(block);
        });
      }

      const prefBadge = document.getElementById('reader-prefetch-badge');
      if (prefBadge) prefBadge.classList.add('hidden');

      const sortedEps = [...novel.episodes].sort((a, b) => a.num - b.num);
      const curIdx = sortedEps.findIndex(e => e.num === ep.num);
      const prevEp = curIdx > 0 ? sortedEps[curIdx - 1] : null;
      const nextEp = curIdx >= 0 && curIdx < sortedEps.length - 1 ? sortedEps[curIdx + 1] : null;
      const nextHasTrans = !!(nextEp && nextEp.translatedParagraphs && nextEp.translatedParagraphs.length > 0);
      const canAutoTranslateNext = !nextHasTrans && !!(nextEp || ep.nextUrl);

      if (nextHasTrans && prefBadge) {
        prefBadge.textContent = '다음 화 준비됨';
        prefBadge.classList.remove('hidden');
      }

      document.getElementById('reader-ep-counter').textContent = `${curIdx + 1} / ${sortedEps.length}화`;

      const goPrev = () => prevEp && openReader(novel.id, prevEp.num);
      const goNext = () => nextHasTrans ? openReader(novel.id, nextEp.num) : oneClickTranslateAndOpenNext(novel, ep, nextEp);

      document.getElementById('btn-prev-episode').disabled = !prevEp;
      document.getElementById('btn-end-prev').disabled = !prevEp;
      document.getElementById('btn-prev-episode').onclick = goPrev;
      document.getElementById('btn-end-prev').onclick = goPrev;

      document.getElementById('btn-next-label').textContent = nextHasTrans ? '다음 화' : (canAutoTranslateNext ? '다음 화 번역' : '다음 화 추가');
      document.getElementById('btn-end-next-label').textContent = nextHasTrans ? '다음 화 읽기' : (canAutoTranslateNext ? '원클릭 다음 화 번역' : '다음 화 추가 번역');
      document.getElementById('btn-next-episode').onclick = goNext;
      document.getElementById('btn-end-next').onclick = goNext;

      // Ensure full-chapter re-translate button in end card
      const endCard = document.getElementById('reader-end-card');
      if (endCard) {
        let reBtn = document.getElementById('btn-retranslate-chapter');
        if (!reBtn) {
          reBtn = document.createElement('button');
          reBtn.id = 'btn-retranslate-chapter';
          reBtn.type = 'button';
          reBtn.className = 'w-full py-2.5 px-3 rounded-xl border border-current/15 text-xs font-semibold reader-muted hover:opacity-100 transition';
          reBtn.textContent = '이 회차 전체 다시 번역하기';
          endCard.appendChild(reBtn);
        }
        reBtn.onclick = () => retranslateCurrentEpisode(novel, ep);
      }

      // Restore saved scroll position from lightweight scrollMap
      setTimeout(() => {
        const saved = scrollMap[`${novel.id}:${ep.num}`];
        if (saved && saved.y > 80) {
          window.scrollTo({ top: saved.y, behavior: 'instant' });
          if (saved.pct >= 5 && saved.pct < 98) showToast(`읽던 위치(${saved.pct}%)로 이동했습니다.`, 'info');
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
        updateReadingProgress();
      }, 50);
    }

    async function retranslateCurrentEpisode(novel, ep) {
      if (activeForegroundTranslation) {
        showToast('이미 다른 번역이 진행 중입니다.', 'warn');
        return;
      }
      const paras = ep.sourceParagraphs || [];
      if (paras.length === 0) {
        showToast('저장된 일본어 원문이 없어 재번역할 수 없습니다.', 'warn');
        return;
      }
      activeForegroundTranslation = true;
      setReaderLiveBanner(true, `${ep.title} 전체 재번역 중...`, 5);
      notifyStatus(`${novel.title} 재번역 중`, `${ep.title} 시작`, false);
      try {
        const { paragraphs: translated, modelUsed } = await translateParagraphsWithAI(
          paras,
          novel.styleNote,
          novel.glossary,
          (info) => {
            const cLabel = info.totalChunks ? ` [${info.chunkIdx}/${info.totalChunks}]` : '';
            setReaderLiveBanner(true, `${ep.title} 재번역${cLabel} (${info.done}/${info.total})`, info.pct || 0);
            notifyStatus(`${novel.title} 재번역 중`, `${ep.title} · ${info.pct || 0}%`, false);
          },
          {
            onChunkDone: (partialArr) => {
              ep.translatedParagraphs = partialArr;
              saveState(novel);
            }
          }
        );
        ep.translatedParagraphs = translated;
        novel.updatedAt = new Date().toISOString();
        saveState(novel);
        setReaderLiveBanner(false);
        notifyStatus('재번역 완료!', `${ep.title} (${modelUsed})`, true);
        showToast(`${ep.title} 전체 재번역 완료! (${modelUsed})`, 'success');
        renderReader();
      } catch (err) {
        setReaderLiveBanner(false);
        showToast(`재번역 실패: ${err.message}`, 'error');
      } finally {
        activeForegroundTranslation = false;
      }
    }

    async function refreshNovelEpisodesFromToc(novelId) {
      const novel = state.novels.find(n => n.id === novelId);
      if (!novel || !novel.urlBase) {
        showToast('작품 메인 URL이 없어 새 화를 확인할 수 없습니다.', 'warn');
        return;
      }
      const btn = document.getElementById('btn-toc-refresh-eps');
      if (btn) { btn.disabled = true; btn.textContent = '확인 중...'; }
      try {
        const parsed = await fetchWorkTocCached(novel.urlBase, true);
        if (!parsed || parsed.episodes.length === 0) throw new Error('목차를 불러오지 못했습니다.');
        let added = 0;
        parsed.episodes.forEach(newEp => {
          const exists = novel.episodes.find(e => e.num === newEp.num || (e.url && e.url === newEp.url));
          if (!exists) {
            novel.episodes.push(newEp);
            added++;
          } else if (newEp.nextUrl && !exists.nextUrl) {
            exists.nextUrl = newEp.nextUrl;
          }
        });
        novel.episodes.sort((a, b) => a.num - b.num);
        if (added > 0) {
          novel.updatedAt = new Date().toISOString();
          saveState(novel);
          showToast(`새 회차 ${added}화가 추가되었습니다!`, 'success');
        } else {
          showToast('이미 최신 회차까지 모두 등록되어 있습니다.', 'info');
        }
        openTocModal(novel.id, true);
      } catch (err) {
        showToast(`새 화 확인 실패: ${err.message}`, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '새 화 확인'; }
      }
    }

    function openTocModal(novelId, keepOpen = false) {
      const novel = state.novels.find(n => n.id === novelId);
      if (!novel) return;
      tocTargetNovelId = novel.id;
      document.getElementById('toc-novel-title').textContent = novel.title;
      const translatedCount = novel.episodes.filter(e => e.translatedParagraphs && e.translatedParagraphs.length > 0).length;
      document.getElementById('toc-novel-meta').textContent = `총 ${novel.episodes.length}화 · 번역 완료 ${translatedCount}화`;

      // Inject sort toggle + refresh new episodes buttons once
      const closeBtn = document.getElementById('btn-close-toc');
      if (closeBtn && !document.getElementById('btn-toc-sort')) {
        const tools = document.createElement('div');
        tools.className = 'flex items-center gap-1.5 shrink-0';
        const sortBtn = document.createElement('button');
        sortBtn.id = 'btn-toc-sort';
        sortBtn.type = 'button';
        sortBtn.className = 'px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-darkelev text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap';
        sortBtn.addEventListener('click', () => {
          tocSortDesc = !tocSortDesc;
          openTocModal(tocTargetNovelId, true);
        });
        const refBtn = document.createElement('button');
        refBtn.id = 'btn-toc-refresh-eps';
        refBtn.type = 'button';
        refBtn.className = 'px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap';
        refBtn.textContent = '새 화 확인';
        refBtn.addEventListener('click', () => refreshNovelEpisodesFromToc(tocTargetNovelId));
        tools.appendChild(sortBtn);
        tools.appendChild(refBtn);
        closeBtn.parentElement.insertBefore(tools, closeBtn);
      }
      const sortBtnEl = document.getElementById('btn-toc-sort');
      if (sortBtnEl) sortBtnEl.textContent = tocSortDesc ? '최신순' : '1화순';

      const list = document.getElementById('toc-list');
      list.innerHTML = '';
      const sorted = [...novel.episodes].sort((a, b) => tocSortDesc ? (b.num - a.num) : (a.num - b.num));
      let activeItemEl = null;

      sorted.forEach(ep => {
        const isCurrent = state.currentReader.novelId === novel.id && ep.num === state.currentReader.episodeNum;
        const hasTrans = ep.translatedParagraphs && ep.translatedParagraphs.length > 0;
        const item = document.createElement('button');
        item.type = 'button';
        item.className = `w-full text-left px-3.5 py-3 rounded-xl text-sm flex items-center justify-between gap-2 transition ${
          isCurrent
            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
            : 'hover:bg-slate-100 dark:hover:bg-darkelev text-slate-700 dark:text-slate-200'
        }`;
        item.innerHTML = `
          <span class="truncate">${escapeHtml(ep.title)}</span>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
            hasTrans
              ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
          }">${hasTrans ? '번역됨' : '미번역'}</span>
        `;
        item.addEventListener('click', () => {
          document.getElementById('modal-toc').classList.add('hidden');
          openReader(novel.id, ep.num);
        });
        if (isCurrent) activeItemEl = item;
        list.appendChild(item);
      });

      const modal = document.getElementById('modal-toc');
      if (!keepOpen && modal.classList.contains('hidden')) {
        if (typeof pushBackTrap === 'function') pushBackTrap('toc');
      }
      modal.classList.remove('hidden');

      if (activeItemEl) {
        setTimeout(() => activeItemEl.scrollIntoView({ block: 'center', behavior: 'instant' }), 30);
      }
    }
