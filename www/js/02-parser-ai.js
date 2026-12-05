    // =========================================================
    // 6. UTILITIES, HTML/RUBY/TOC PARSERS & STREAMING AI ENGINE
    // =========================================================
    // --- In-App Error & Debug Log Store ---
    const appLogs = [];
    function addAppLog(level, title, detail = '') {
      const now = new Date();
      const ts = now.toTimeString().slice(0, 8);
      const entry = { ts, level: level || 'info', title: String(title || ''), detail: String(detail || '') };
      appLogs.unshift(entry);
      if (appLogs.length > 120) appLogs.length = 120;
      const badge = document.getElementById('log-error-dot');
      if (badge && level === 'error') badge.classList.remove('hidden');
      const modal = document.getElementById('modal-debug-log');
      if (modal && !modal.classList.contains('hidden')) renderDebugLogModal();
    }

    function ensureDebugLogUI() {
      if (!document.getElementById('btn-open-debug-log')) {
        const headerRight = document.getElementById('btn-quick-theme')?.parentElement;
        if (headerRight) {
          const btn = document.createElement('button');
          btn.id = 'btn-open-debug-log';
          btn.type = 'button';
          btn.className = 'relative h-8 px-2.5 rounded-full bg-slate-100 dark:bg-darkelev border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0 active:scale-95 transition';
          btn.innerHTML = '로그<span id="log-error-dot" class="hidden absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-darkbg"></span>';
          btn.addEventListener('click', openDebugLogModal);
          headerRight.insertBefore(btn, headerRight.firstChild);
        }
      }
      if (!document.getElementById('modal-debug-log')) {
        const div = document.createElement('div');
        div.id = 'modal-debug-log';
        div.className = 'hidden fixed inset-0 z-[80] bg-black/60 backdrop-blur-[2px] flex items-end justify-center';
        div.innerHTML = `
          <div class="sheet-panel bg-white dark:bg-darkcard text-slate-900 dark:text-slate-100 rounded-t-3xl w-full max-w-2xl max-h-[82dvh] flex flex-col shadow-2xl safe-bottom">
            <div class="pt-3 pb-1"><div class="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto"></div></div>
            <div class="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-bold">실행 · 에러 로그</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">오류 발생 시 아래 로그를 복사해 제미나이에 붙여넣어 주세요.</p>
              </div>
              <button id="btn-close-debug-log" type="button" class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-darkelev text-xs font-semibold">닫기</button>
            </div>
            <div id="debug-log-list" class="p-3 overflow-y-auto space-y-2 flex-1 font-mono text-[11px]"></div>
            <div class="p-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
              <button id="btn-copy-debug-log" type="button" class="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">전체 로그 복사</button>
              <button id="btn-clear-debug-log" type="button" class="py-2.5 rounded-xl bg-slate-100 dark:bg-darkelev text-slate-700 dark:text-slate-300 text-xs font-semibold">로그 비우기</button>
            </div>
          </div>
        `;
        document.body.appendChild(div);
        div.addEventListener('click', (e) => { if (e.target === div) div.classList.add('hidden'); });
        document.getElementById('btn-close-debug-log').addEventListener('click', () => div.classList.add('hidden'));
        document.getElementById('btn-clear-debug-log').addEventListener('click', () => {
          appLogs.length = 0;
          const dot = document.getElementById('log-error-dot');
          if (dot) dot.classList.add('hidden');
          renderDebugLogModal();
        });
        document.getElementById('btn-copy-debug-log').addEventListener('click', async () => {
          const text = appLogs.map(l => `[${l.ts}][${l.level.toUpperCase()}] ${l.title}${l.detail ? '\n  ' + l.detail : ''}`).join('\n');
          try {
            await navigator.clipboard.writeText(text || '(로그 없음)');
            showToast('로그가 클립보드에 복사되었습니다.', 'success');
          } catch (e) {
            const ta = document.createElement('textarea');
            ta.value = text || '(로그 없음)';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            showToast('로그가 복사되었습니다.', 'success');
          }
        });
      }
    }

    function renderDebugLogModal() {
      const list = document.getElementById('debug-log-list');
      if (!list) return;
      if (appLogs.length === 0) {
        list.innerHTML = '<div class="py-10 text-center text-slate-400">기록된 로그가 없습니다.</div>';
        return;
      }
      list.innerHTML = appLogs.map(l => {
        const cls = l.level === 'error'
          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300'
          : l.level === 'warn'
            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300'
            : 'bg-slate-50 dark:bg-darkelev border-slate-200/70 dark:border-slate-700/70 text-slate-700 dark:text-slate-300';
        return `<div class="p-2.5 rounded-xl border ${cls} break-all space-y-1">
          <div class="font-bold">[${escapeHtml(l.ts)}] [${escapeHtml(l.level.toUpperCase())}] ${escapeHtml(l.title)}</div>
          ${l.detail ? `<div class="opacity-85 whitespace-pre-wrap">${escapeHtml(l.detail)}</div>` : ''}
        </div>`;
      }).join('');
    }

    function openDebugLogModal() {
      ensureDebugLogUI();
      const dot = document.getElementById('log-error-dot');
      if (dot) dot.classList.add('hidden');
      renderDebugLogModal();
      document.getElementById('modal-debug-log').classList.remove('hidden');
    }

    window.addEventListener('error', (ev) => {
      addAppLog('error', 'JS Runtime Error', `${ev.message} (${ev.filename || ''}:${ev.lineno || ''})`);
    });
    window.addEventListener('unhandledrejection', (ev) => {
      const r = ev.reason;
      addAppLog('error', 'Unhandled Promise Rejection', r?.stack || r?.message || String(r));
    });

    function showToast(message, type = 'info') {
      if (type === 'error' || type === 'warn') addAppLog(type, message);
      const container = document.getElementById('toast-container');
      const el = document.createElement('div');
      const colors = {
        info: 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900',
        success: 'bg-emerald-600 text-white',
        warn: 'bg-amber-500 text-white',
        error: 'bg-rose-600 text-white'
      };
      el.className = `pointer-events-auto px-4 py-2.5 rounded-2xl shadow-lg text-xs font-semibold text-center transition-all duration-300 flex items-center justify-center gap-2 ${colors[type] || colors.info}`;
      const span = document.createElement('span');
      span.textContent = message;
      el.appendChild(span);
      if (type === 'error') {
        const logBtn = document.createElement('button');
        logBtn.type = 'button';
        logBtn.className = 'px-2 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-[11px] font-bold shrink-0 underline';
        logBtn.textContent = '로그 보기';
        logBtn.addEventListener('click', () => { el.remove(); openDebugLogModal(); });
        el.appendChild(logBtn);
      }
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(-6px)';
        setTimeout(() => el.remove(), 300);
      }, type === 'error' ? 6500 : 3000);
    }

    function openConfirm(title, message, onConfirm) {
      document.getElementById('confirm-title').textContent = title;
      document.getElementById('confirm-message').textContent = message;
      confirmCallback = onConfirm;
      document.getElementById('modal-confirm').classList.remove('hidden');
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function detectSite(url) {
      if (!url) return { key: 'custom', label: '직접 입력' };
      const u = url.toLowerCase();
      if (u.includes('kakuyomu.jp')) return { key: 'kakuyomu', label: '카쿠요무' };
      if (u.includes('novel18.syosetu.com')) return { key: 'nocturne', label: '녹턴 노벨즈' };
      if (u.includes('ncode.syosetu.com')) return { key: 'syosetu', label: '소설가가 되자' };
      if (u.includes('syosetu.org')) return { key: 'hameln', label: '하멜른' };
      return { key: 'custom', label: '일반 웹' };
    }

    function getSiteBadgeColor(siteKey) {
      switch (siteKey) {
        case 'kakuyomu': return 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300';
        case 'syosetu': return 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300';
        case 'hameln': return 'bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300';
        case 'nocturne': return 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300';
        default: return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300';
      }
    }

    function getCoverGradient(novel) {
      const palettes = [
        'from-emerald-600 to-teal-900',
        'from-sky-600 to-indigo-900',
        'from-amber-600 to-orange-900',
        'from-violet-600 to-purple-950',
        'from-rose-600 to-pink-950',
        'from-slate-600 to-slate-900'
      ];
      let hash = 0;
      const key = novel.title || novel.id || '';
      for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
      return palettes[Math.abs(hash) % palettes.length];
    }

    function splitParagraphs(text) {
      return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    }

    function resolveAbsUrl(href, baseUrl) {
      if (!href) return '';
      try { return new URL(href, baseUrl).href; } catch (e) { return ''; }
    }

    function deriveWorkMainUrl(url) {
      if (!url) return '';
      try {
        const u = new URL(url);
        const host = u.hostname.toLowerCase();
        if (host.includes('kakuyomu.jp')) {
          const m = u.pathname.match(/^(\/works\/\d+)/);
          return m ? `${u.origin}${m[1]}` : url;
        }
        if (host.includes('syosetu.com')) {
          const m = u.pathname.match(/^(\/n[a-z0-9]+)/i);
          return m ? `${u.origin}${m[1]}/` : url;
        }
        if (host.includes('syosetu.org')) {
          const m = u.pathname.match(/^(\/novel\/\d+)/);
          return m ? `${u.origin}${m[1]}/` : url;
        }
        return url;
      } catch (e) { return ''; }
    }

    function extractTextWithRuby(el) {
      if (!el) return '';
      if (!state.preserveRuby) return el.textContent.trim();
      const clone = el.cloneNode(true);
      clone.querySelectorAll('ruby').forEach(ruby => {
        const rts = Array.from(ruby.querySelectorAll('rt')).map(n => n.textContent.trim()).filter(Boolean).join('');
        ruby.querySelectorAll('rt, rp').forEach(n => n.remove());
        const base = ruby.textContent.trim();
        const replacement = (base && rts && base !== rts) ? `${base}《${rts}》` : (base || rts);
        ruby.replaceWith(document.createTextNode(replacement));
      });
      return clone.textContent.trim();
    }

    function extractEpisodeNumber(url, epTitle, doc) {
      // 1. Syosetu / Nocturne URL: /n1234ab/108/
      if (url && url.includes('syosetu.com')) {
        const m = url.match(/\/n[a-z0-9]+\/(\d+)(?:\/|$)/i);
        if (m) return parseInt(m[1], 10);
        const noEl = doc?.querySelector('.novel_no, .p-novel__number');
        if (noEl) {
          const nm = noEl.textContent.match(/(\d+)\s*\//);
          if (nm) return parseInt(nm[1], 10);
        }
      }
      // 2. Hameln URL: /novel/12345/108.html
      if (url && url.includes('syosetu.org')) {
        const m = url.match(/\/novel\/\d+\/(\d+)\.html/i);
        if (m) return parseInt(m[1], 10);
      }
      // 3. Episode title patterns: 第108話, 108話, 제108화, 108화, #108, EP108, leading number
      if (epTitle) {
        const patterns = [
          /第\s*(\d+)\s*[話章回]/,
          /제\s*(\d+)\s*[화장회]/,
          /(?:^|\s)(\d+)\s*[話화]/,
          /(?:#|EP\.?|Episode\s*)(\d+)/i,
          /^\s*(\d+)(?:\s*[\.\-:\)\]]|\s+)/
        ];
        for (const rx of patterns) {
          const m = epTitle.match(rx);
          if (m) return parseInt(m[1], 10);
        }
      }
      // 4. Lookup existing TOC in library if already imported
      if (url && typeof state !== 'undefined' && Array.isArray(state.novels)) {
        for (const n of state.novels) {
          const found = (n.episodes || []).find(e => e.url === url);
          if (found && found.num) return found.num;
        }
      }
      return null;
    }

    function parseEpisodeHtml(html, url) {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      let paras = [], epTitle = '', novelTitle = '', nextUrl = '', prevUrl = '';

      if (url.includes('kakuyomu.jp')) {
        epTitle = doc.querySelector('.widget-episodeTitle')?.textContent.trim() || '';
        novelTitle = doc.querySelector('#contentMain-header-workTitle, .widget-workTitle')?.textContent.trim() || '';
        paras = Array.from(doc.querySelectorAll('.widget-episodeBody p')).map(extractTextWithRuby).filter(Boolean);
        const nextA = doc.querySelector('#contentMain-readNextEpisode, a[data-test="next-episode-link"], a[rel="next"]')
          || Array.from(doc.querySelectorAll('a[href*="/episodes/"]')).find(a => /次のエピソード|次へ/.test(a.textContent));
        const prevA = doc.querySelector('#contentMain-readPreviousEpisode, a[rel="prev"]');
        nextUrl = resolveAbsUrl(nextA?.getAttribute('href'), url);
        prevUrl = resolveAbsUrl(prevA?.getAttribute('href'), url);
      } else if (url.includes('syosetu.com')) {
        epTitle = doc.querySelector('.novel_subtitle, .p-novel__title')?.textContent.trim() || '';
        novelTitle = doc.querySelector('.novel_title, .p-novel__series a')?.textContent.trim() || '';
        paras = Array.from(doc.querySelectorAll('#novel_honbun p, .p-novel__body p')).map(extractTextWithRuby).filter(Boolean);
        const nextA = doc.querySelector('.c-pager__item--next, a[rel="next"]')
          || Array.from(doc.querySelectorAll('.novel_bn a, .c-pager a')).find(a => /次へ/.test(a.textContent));
        const prevA = doc.querySelector('.c-pager__item--before, a[rel="prev"]')
          || Array.from(doc.querySelectorAll('.novel_bn a, .c-pager a')).find(a => /前へ/.test(a.textContent));
        nextUrl = resolveAbsUrl(nextA?.getAttribute('href'), url);
        prevUrl = resolveAbsUrl(prevA?.getAttribute('href'), url);
      } else if (url.includes('syosetu.org')) {
        epTitle = doc.querySelector('span[style*="font-size:120%"], .ss')?.textContent.trim() || '';
        novelTitle = doc.querySelector('title')?.textContent.split('-')[0].trim() || '';
        paras = Array.from(doc.querySelectorAll('#honbun p')).map(extractTextWithRuby).filter(Boolean);
        const nextA = doc.querySelector('a.next_page_link, a[rel="next"]')
          || Array.from(doc.querySelectorAll('a')).find(a => /次の話|次へ/.test(a.textContent));
        nextUrl = resolveAbsUrl(nextA?.getAttribute('href'), url);
      }

      if (paras.length === 0) {
        paras = Array.from(doc.querySelectorAll('p')).map(extractTextWithRuby).filter(Boolean);
      }
      const episodeNum = extractEpisodeNumber(url, epTitle, doc);
      return { paras, epTitle, novelTitle, nextUrl, prevUrl, episodeNum };
    }

    function parseWorkTocHtml(html, url) {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      let novelTitle = '', synopsis = '', episodes = [];
      const seen = new Set();

      const pushEp = (title, href) => {
        const abs = resolveAbsUrl(href, url);
        if (!abs || seen.has(abs)) return;
        seen.add(abs);
        episodes.push({
          num: episodes.length + 1,
          title: (title || `제${episodes.length + 1}화`).replace(/\s+/g, ' ').trim(),
          url: abs,
          sourceParagraphs: [],
          translatedParagraphs: null
        });
      };

      if (url.includes('kakuyomu.jp')) {
        novelTitle = doc.querySelector('#workTitle a, #workTitle, h1')?.textContent.trim() || '';
        synopsis = doc.querySelector('#introduction, .widget-work-introduction')?.textContent.trim()
          || doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
        doc.querySelectorAll('.widget-toc-episode a, a[href*="/episodes/"]').forEach(a => {
          const href = a.getAttribute('href') || '';
          if (!href.includes('/episodes/')) return;
          const t = a.querySelector('.widget-toc-episode-titleLabel')?.textContent || a.textContent;
          pushEp(t, href);
        });
      } else if (url.includes('syosetu.com')) {
        novelTitle = doc.querySelector('.novel_title, .p-novel__title, h1')?.textContent.trim() || '';
        synopsis = doc.querySelector('#novel_ex, .p-novel__summary')?.textContent.trim()
          || doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
        doc.querySelectorAll('.novel_sublist2 a, .p-eplist__subtitle').forEach(a => pushEp(a.textContent, a.getAttribute('href')));
      } else if (url.includes('syosetu.org')) {
        novelTitle = doc.querySelector('span[itemprop="name"], h1, title')?.textContent.trim() || '';
        synopsis = doc.querySelector('#maind .ss, div.ss')?.textContent.trim()
          || doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
        doc.querySelectorAll('#maind a[href$=".html"], a[href*="/novel/"]').forEach(a => {
          const href = a.getAttribute('href') || '';
          if (/\d+\.html$/.test(href)) pushEp(a.textContent, href);
        });
      } else {
        synopsis = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
      }

      for (let i = 0; i < episodes.length - 1; i++) {
        episodes[i].nextUrl = episodes[i + 1].url;
      }
      return { novelTitle: novelTitle || '제목 없는 작품', synopsis: synopsis.slice(0, 1500), episodes };
    }

    const tocFetchCache = new Map(); // workMainUrl -> { ts, data }
    let activeForegroundTranslation = false;
    let activeTranslateAbort = null;

    async function fetchHtmlSmart(url, timeoutMs = 15000) {
      const proxy = state.settings.corsProxy.trim();
      // Use CapacitorHttp plugin explicitly for CORS-free novel site crawling on Android APK
      const capHttp = !proxy ? window.Capacitor?.Plugins?.CapacitorHttp : null;
      if (capHttp && typeof capHttp.get === 'function') {
        const res = await Promise.race([
          capHttp.get({
            url,
            connectTimeout: timeoutMs,
            readTimeout: timeoutMs,
            responseType: 'text',
            headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36' }
          }),
          new Promise((_, reject) => setTimeout(() => reject(new Error(`사이트 응답 시간 초과 (${Math.round(timeoutMs / 1000)}초)`)), timeoutMs + 1000))
        ]);
        if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
        return typeof res.data === 'string' ? res.data : JSON.stringify(res.data || '');
      }

      const targetUrl = proxy ? (proxy + encodeURIComponent(url)) : url;
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = setTimeout(() => { if (controller) controller.abort(); }, timeoutMs);
      try {
        const res = await Promise.race([
          fetch(targetUrl, controller ? { signal: controller.signal } : undefined),
          new Promise((_, reject) => setTimeout(() => reject(new Error(`사이트 응답 시간 초과 (${Math.round(timeoutMs / 1000)}초)`)), timeoutMs))
        ]);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.text();
      } finally {
        clearTimeout(timer);
      }
    }

    async function fetchWorkTocCached(workUrl, forceRefresh = false) {
      if (!workUrl) return null;
      const cached = tocFetchCache.get(workUrl);
      if (!forceRefresh && cached && (Date.now() - cached.ts < 600000)) {
        return cached.data;
      }
      const html = await fetchHtmlSmart(workUrl, 15000);
      const data = parseWorkTocHtml(html, workUrl);
      tocFetchCache.set(workUrl, { ts: Date.now(), data });
      return data;
    }

    // --- Circuit Breaker: 5-minute cooldown for overloaded/timed-out models ---
    const modelCooldowns = new Map(); // modelId -> expireTs
    const COOLDOWN_MS = 5 * 60 * 1000;

    function markModelCooldown(modelId, reason = '') {
      if (!modelId) return;
      modelCooldowns.set(modelId, Date.now() + COOLDOWN_MS);
      addAppLog('warn', `모델 5분 쿨다운 적용 (${modelId})`, `사유: ${reason || '지연/과부하'} — 다음 요청부터 예비 모델로 직행합니다.`);
    }

    function isModelOnCooldown(modelId) {
      const exp = modelCooldowns.get(modelId);
      if (!exp) return false;
      if (Date.now() > exp) {
        modelCooldowns.delete(modelId);
        return false;
      }
      return true;
    }

    function clearModelCooldown(modelId) {
      if (modelId) modelCooldowns.delete(modelId);
      else modelCooldowns.clear();
    }

    function isTransientNetworkError(status, message) {
      if (status) return false;
      return /unable to resolve host|software caused connection abort|failed to fetch|network|socket|connection reset|connection closed|econnreset|enetunreach/i.test(String(message || ''));
    }

    function classifyGeminiError(status, message) {
      const msg = String(message || '');
      if (status === 404 || /not found|not supported/i.test(msg)) return 'not_found';
      if (status === 429 || /resource_exhausted|quota|rate limit/i.test(msg)) return 'rate_limit';
      if (status === 503 || status === 500 || /high demand|overloaded|temporarily|unavailable/i.test(msg)) return 'overload';
      if (!status && /timeout|timed out|시간 초과|aborted/i.test(msg)) return 'timeout';
      if (isTransientNetworkError(status, msg)) return 'network';
      return 'hard';
    }

    function buildModelFallbackChain(preferredModel = null) {
      const raw = [preferredModel || state.settings.model || 'gemini-3.8-flash'];
      const fb = state.settings.fallbackModel;
      if (fb && fb !== 'none' && !raw.includes(fb)) raw.push(fb);
      if (fb !== 'none') {
        ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'].forEach(m => {
          if (!raw.includes(m)) raw.push(m);
        });
      }
      const healthy = raw.filter(m => !isModelOnCooldown(m));
      const cooled = raw.filter(m => isModelOnCooldown(m));
      return [...healthy, ...cooled];
    }

    function sleepWithAbort(ms, abortSignal) {
      return new Promise((resolve, reject) => {
        if (abortSignal?.aborted) {
          const e = new Error('사용자가 번역을 취소했습니다.');
          e.isUserAbort = true;
          reject(e);
          return;
        }
        const t = setTimeout(resolve, ms);
        if (abortSignal) {
          const onAbort = () => {
            clearTimeout(t);
            const e = new Error('사용자가 번역을 취소했습니다.');
            e.isUserAbort = true;
            reject(e);
          };
          abortSignal.addEventListener('abort', onAbort, { once: true });
        }
      });
    }

    // Core Gemini caller: Circuit Breaker + WebView SSE Streaming + 35s Timeout + Instant Timeout/404 Fallback
    async function callGeminiWithFallback({ body, stream = false, totalParagraphs = 0, onProgress = null, abortSignal = null, preferredModel = null, timeoutMs = 35000 }) {
      const apiKey = state.settings.apiKey.trim();
      const payload = { ...body };
      if (state.safetyBlockNone !== false) {
        payload.safetySettings = SAFETY_BLOCK_NONE;
      }

      const chain = buildModelFallbackChain(preferredModel);
      let lastError = null;

      for (let mIdx = 0; mIdx < chain.length; mIdx++) {
        const modelId = chain[mIdx];
        let attempt = 0;
        const maxNetworkRetries = 2;
        const maxOverloadRetries = mIdx === 0 ? 1 : 0;
        let overloadCount = 0;
        let networkCount = 0;

        while (true) {
          attempt++;
          if (abortSignal?.aborted) {
            const e = new Error('사용자가 번역을 취소했습니다.');
            e.isUserAbort = true;
            throw e;
          }

          if (mIdx > 0 && attempt === 1) {
            if (onProgress) onProgress({ stage: 'fallback', model: modelId, done: 0, total: totalParagraphs, pct: 0 });
            showToast(`빠른 예비 모델(${modelId})로 자동 전환합니다.`, 'warn');
          }

          try {
            addAppLog('info', `Gemini 요청 시작 (${modelId})`, `attempt=${attempt}, stream=${stream}`);
            if (onProgress) onProgress({ stage: 'requesting', model: modelId, attempt, done: 0, total: totalParagraphs, pct: 0 });

            // Now that CapacitorHttp.enabled=false, WebView native fetch supports real SSE streaming + AbortController on Android!
            if (stream && typeof ReadableStream !== 'undefined') {
              const localCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
              const onExtAbort = () => { if (localCtrl) localCtrl.abort(); };
              if (abortSignal) abortSignal.addEventListener('abort', onExtAbort, { once: true });
              let idleTimer = null;
              const resetIdleTimer = () => {
                clearTimeout(idleTimer);
                idleTimer = setTimeout(() => { if (localCtrl) localCtrl.abort(); }, timeoutMs);
              };
              resetIdleTimer();

              try {
                const streamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
                const resp = await fetch(streamUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload),
                  ...(localCtrl ? { signal: localCtrl.signal } : {})
                });

                if (!resp.ok) {
                  const errData = await resp.json().catch(() => ({}));
                  const errMsg = errData?.error?.message || `HTTP ${resp.status}`;
                  const err = new Error(`[${modelId}] HTTP ${resp.status}: ${errMsg}`);
                  err.status = resp.status;
                  err.isHttp = true;
                  throw err;
                }

                if (resp.body && typeof resp.body.getReader === 'function') {
                  const reader = resp.body.getReader();
                  const decoder = new TextDecoder('utf-8');
                  let buffer = '';
                  let fullText = '';
                  let lastFinishReason = '';

                  while (true) {
                    if (abortSignal?.aborted) {
                      try { await reader.cancel(); } catch (e) {}
                      const ae = new Error('사용자가 번역을 취소했습니다.');
                      ae.isUserAbort = true;
                      throw ae;
                    }
                    const { done, value } = await reader.read();
                    if (done) break;
                    resetIdleTimer();
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split(/\r?\n/);
                    buffer = lines.pop() || '';
                    for (const line of lines) {
                      if (!line.startsWith('data:')) continue;
                      const jsonStr = line.slice(5).trim();
                      if (!jsonStr || jsonStr === '[DONE]') continue;
                      try {
                        const chunk = JSON.parse(jsonStr);
                        const cand = chunk?.candidates?.[0];
                        if (cand?.finishReason) lastFinishReason = cand.finishReason;
                        const piece = cand?.content?.parts?.[0]?.text || '';
                        if (piece) {
                          fullText += piece;
                          if (onProgress && totalParagraphs > 0) {
                            const matches = fullText.match(/<\/p>/gi);
                            const count = Math.min(totalParagraphs, matches ? matches.length : 0);
                            const pct = Math.min(99, Math.round((count / totalParagraphs) * 100));
                            onProgress({ stage: 'streaming', model: modelId, done: count, total: totalParagraphs, pct });
                          }
                        }
                      } catch (parseErr) { /* partial chunk */ }
                    }
                  }

                  if (fullText.trim()) {
                    if (lastFinishReason && lastFinishReason !== 'STOP') {
                      addAppLog('warn', `응답 종료 사유: ${lastFinishReason} (${modelId})`, '일부 문단이 잘렸을 수 있습니다.');
                    }
                    if (onProgress) onProgress({ stage: 'done', model: modelId, done: totalParagraphs, total: totalParagraphs, pct: 100 });
                    return { text: fullText, modelUsed: modelId, finishReason: lastFinishReason || 'STOP' };
                  }
                }
              } catch (streamErr) {
                if (streamErr?.isUserAbort || abortSignal?.aborted) {
                  const ae = new Error('사용자가 번역을 취소했습니다.');
                  ae.isUserAbort = true;
                  throw ae;
                }
                if (streamErr?.isHttp) throw streamErr;
                if (localCtrl?.signal?.aborted) {
                  throw new Error(`요청 시간 초과 (${Math.round(timeoutMs / 1000)}초)`);
                }
                addAppLog('warn', `스트리밍 예외 → 일반 모드로 전환 (${modelId})`, streamErr?.message || String(streamErr));
              } finally {
                clearTimeout(idleTimer);
                if (abortSignal) abortSignal.removeEventListener('abort', onExtAbort);
              }
            }

            // Standard non-streaming call with timeout + user abort support
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
            const localCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const onExternalAbort = () => { if (localCtrl) localCtrl.abort(); };
            if (abortSignal) abortSignal.addEventListener('abort', onExternalAbort, { once: true });

            const timeoutId = setTimeout(() => { if (localCtrl) localCtrl.abort(); }, timeoutMs);
            let resp;
            try {
              resp = await Promise.race([
                fetch(url, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload),
                  ...(localCtrl ? { signal: localCtrl.signal } : {})
                }),
                new Promise((_, reject) => setTimeout(() => reject(new Error(`요청 시간 초과 (${Math.round(timeoutMs / 1000)}초)`)), timeoutMs))
              ]);
            } finally {
              clearTimeout(timeoutId);
              if (abortSignal) abortSignal.removeEventListener('abort', onExternalAbort);
            }

            if (abortSignal?.aborted) {
              const ae = new Error('사용자가 번역을 취소했습니다.');
              ae.isUserAbort = true;
              throw ae;
            }

            if (!resp.ok) {
              const errData = await resp.json().catch(() => ({}));
              const errMsg = errData?.error?.message || `HTTP ${resp.status}`;
              addAppLog('error', `Gemini API 오류 (${modelId}, HTTP ${resp.status})`, errMsg);
              const err = new Error(`[${modelId}] HTTP ${resp.status}: ${errMsg}`);
              err.status = resp.status;
              throw err;
            }

            const data = await resp.json();
            const cand = data?.candidates?.[0];
            const finishReason = cand?.finishReason || 'STOP';
            const rawOut = cand?.content?.parts?.[0]?.text || '';
            if (!rawOut) {
              const blockReason = data?.promptFeedback?.blockReason || finishReason;
              throw new Error(`API 응답이 비어 있습니다. (사유: ${blockReason || 'UNKNOWN'})`);
            }
            if (finishReason && finishReason !== 'STOP') {
              addAppLog('warn', `응답 종료 사유: ${finishReason} (${modelId})`, '토큰 초과 또는 필터로 일부가 잘렸을 수 있습니다.');
            }
            if (onProgress) onProgress({ stage: 'done', model: modelId, done: totalParagraphs, total: totalParagraphs, pct: 100 });
            return { text: rawOut, modelUsed: modelId, finishReason };
          } catch (err) {
            if (err?.isUserAbort || abortSignal?.aborted) {
              const ae = new Error('사용자가 번역을 취소했습니다.');
              ae.isUserAbort = true;
              throw ae;
            }
            lastError = err;
            const msg = err?.message || String(err);
            const kind = classifyGeminiError(err.status, msg);
            addAppLog('error', `모델 요청 실패 (${modelId}, ${kind})`, msg);

            if (kind === 'not_found') {
              markModelCooldown(modelId, '404 미지원');
              break;
            }
            if (kind === 'timeout') {
              markModelCooldown(modelId, '응답 시간 초과');
              break; // Immediately switch to faster fallback model (0s wasted!)
            }
            if (kind === 'rate_limit') {
              markModelCooldown(modelId, '429 한도 초과');
              if (mIdx < chain.length - 1) break;
              if (overloadCount < 1) {
                overloadCount++;
                if (onProgress) onProgress({ stage: 'retry', model: modelId, waitSec: 6, done: 0, total: totalParagraphs, pct: 0 });
                await sleepWithAbort(6000, abortSignal);
                continue;
              }
              break;
            }
            if (kind === 'overload') {
              if (overloadCount < maxOverloadRetries) {
                overloadCount++;
                if (onProgress) onProgress({ stage: 'retry', model: modelId, waitSec: 1.5, done: 0, total: totalParagraphs, pct: 0 });
                await sleepWithAbort(1500, abortSignal);
                continue;
              }
              markModelCooldown(modelId, '503 서버 과부하');
              break;
            }
            if (kind === 'network') {
              if (networkCount < maxNetworkRetries) {
                networkCount++;
                const waitSec = networkCount === 1 ? 2 : 4;
                showToast(`네트워크 일시 끊김 — ${waitSec}초 후 재연결 (${networkCount}/${maxNetworkRetries})`, 'warn');
                if (onProgress) onProgress({ stage: 'retry', model: modelId, waitSec, done: 0, total: totalParagraphs, pct: 0 });
                await sleepWithAbort(waitSec * 1000, abortSignal);
                continue;
              }
              throw new Error('네트워크 연결이 끊어졌습니다. (VPN·절전 모드·데이터 연결을 확인해 주세요)');
            }
            throw err;
          }
        }
      }
      throw lastError || new Error('모든 모델 요청이 실패했습니다.');
    }

    async function callGeminiJson(prompt, temperature = 0.25) {
      const { text } = await callGeminiWithFallback({
        body: {
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature, responseMimeType: 'application/json' }
        },
        stream: false
      });
      const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      return JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
    }

    function buildColomoXmlInput(paragraphs) {
      const lines = paragraphs.map((p, i) => `<p id="${i + 1}">${p}</p>`).join('\n');
      return `<main id="원문">\n${lines}\n</main>\n<main id="번역">`;
    }

    function parseColomoXmlOutput(rawText, expectedCount, glossary) {
      const results = [];
      const regex = /<p\s+id=["'](\d+)["']>([\s\S]*?)<\/p>/gi;
      const map = {};
      let match;
      while ((match = regex.exec(rawText)) !== null) {
        map[Number(match[1])] = match[2].trim();
      }

      if (Object.keys(map).length > 0) {
        for (let i = 1; i <= expectedCount; i++) {
          let line = map[i] || '';
          (glossary || []).forEach(g => {
            if (g.src && g.tgt) line = line.split(g.src).join(g.tgt);
          });
          results.push(line || '(번역 누락)');
        }
        return results;
      }

      const plainLines = rawText
        .replace(/<\/?main[^>]*>/gi, '')
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);
      const out = [];
      for (let i = 0; i < expectedCount; i++) {
        out.push(plainLines[i] || '(번역 누락)');
      }
      return out;
    }

    function demoTranslateParagraphs(paragraphs, glossary) {
      const demoDict = [
        ['レオン', '레온'], ['ミリア', '미리아'], ['アレン', '알렌'], ['クロ', '쿠로'], ['王都', '왕도'],
        ['辺境の村に着いて三日目、森の奥に古びた小屋を見つけた。', '변경의 마을에 도착한 지 사흘째, 숲속 깊은 곳에서 낡은 오두막을 발견했다.'],
        ['壊れかけた錬金釜を修理していると、扉を叩く音が響いた。', '망가져 가던 연금 솥을 수리하고 있자니, 문을 두드리는 소리가 울렸다.'],
        ['「あの、ここが新しい薬屋さんの家ですか？」', '「저기, 여기가 새로 온 약방 주인집인가요?」'],
        ['そこに立っていたのは、赤いマントを羽織った少女ミリアだった。', '그곳에 서 있던 것은 붉은 망토를 두른 소녀 미리아였다.'],
        ['目を開けると、そこは見慣れた学園の寮の天井だった。', '눈을 뜨자, 그곳은 낯익은 학원 기숙사의 천장이었다.'],
        ['「……夢か？ いや、これは十年前の朝だ」', '「……꿈인가? 아니, 이건 10년 전의 아침이다.」'],
        ['手のひらを見つめる。黒炎の呪いはまだ刻まれていない。', '손바닥을 내려다본다. 흑염의 저주는 아직 새겨져 있지 않다.'],
        ['今度こそ、アレンは誰にも奪わせないと心に誓った。', '이번에야말로 알렌은 누구에게도 빼앗기지 않겠다고 마음속으로 맹세했다.'],
        ['雨の降る夜ほど、厄介な客がやって来るものだ。', '비가 내리는 밤일수록 성가신 손님이 찾아오기 마련이다.'],
        ['カウンターの上で丸くなっていた黒猫のクロが、片目だけを開けた。', '카운터 위에서 몸을 말고 있던 검은 고양이 쿠로가 한쪽 눈만 떴다.'],
        ['「おいおい、こんな時間に誰だよ」', '「어이쿠, 이런 시간에 누구야.」']
      ];
      return paragraphs.map(p => {
        let out = p;
        (glossary || []).forEach(g => { if (g.src && g.tgt) out = out.split(g.src).join(g.tgt); });
        for (const [jp, kr] of demoDict) {
          if (p === jp) return kr;
          out = out.split(jp).join(kr);
        }
        return out === p ? `[데모 번역] ${out}` : out;
      });
    }

    function isSymbolOnlyParagraph(p) {
      const t = String(p || '').trim();
      if (!t) return true;
      // Contains no Japanese, Korean, Latin letters, or digits -> pure separator/punctuation
      return !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7afA-Za-z0-9]/.test(t);
    }

    function buildSmartChunks(items, maxChars = 2200, maxParas = 55) {
      const chunks = [];
      let cur = [];
      let curChars = 0;
      for (const item of items) {
        const len = item.text.length;
        if (cur.length > 0 && (cur.length >= maxParas || curChars + len > maxChars)) {
          chunks.push(cur);
          cur = [];
          curChars = 0;
        }
        cur.push(item);
        curChars += len;
      }
      if (cur.length > 0) chunks.push(cur);
      return chunks;
    }

    function filterRelevantGlossary(paragraphs, glossary) {
      if (!Array.isArray(glossary) || glossary.length === 0) return [];
      const joined = paragraphs.join('\n');
      return glossary.filter(g => g && g.src && g.tgt && joined.includes(g.src));
    }

    async function translateParagraphsWithAI(paragraphs, styleNote, glossary, onProgress = null, options = {}) {
      const { abortSignal = null, onChunkDone = null } = options || {};
      const apiKey = state.settings.apiKey.trim();
      if (!apiKey) {
        for (let i = 1; i <= paragraphs.length; i++) {
          if (abortSignal?.aborted) {
            const ae = new Error('사용자가 번역을 취소했습니다.');
            ae.isUserAbort = true;
            throw ae;
          }
          if (onProgress) onProgress({ stage: 'streaming', model: '데모 모드', done: i, total: paragraphs.length, pct: Math.round((i / paragraphs.length) * 100) });
          await new Promise(r => setTimeout(r, 35));
        }
        return { paragraphs: demoTranslateParagraphs(paragraphs, glossary), modelUsed: '데모 모드' };
      }

      // 1) Separate pure symbol/separator lines so AI never drops/shifts IDs
      const resultArray = new Array(paragraphs.length).fill('(번역 누락)');
      const translatable = [];
      paragraphs.forEach((p, idx) => {
        if (isSymbolOnlyParagraph(p)) {
          resultArray[idx] = p;
        } else {
          translatable.push({ origIdx: idx, text: p });
        }
      });

      if (translatable.length === 0) {
        return { paragraphs: resultArray, modelUsed: state.settings.model || 'gemini-3.8-flash' };
      }

      // 2) Smart char+paragraph chunking (max 2200 chars or 55 paras) + 2-way Parallel Execution!
      const chunks = buildSmartChunks(translatable, 2200, 55);
      const total = translatable.length;
      const totalChunks = chunks.length;
      const chunkDoneCounts = new Array(totalChunks).fill(0);
      let completedChunks = 0;
      let lastModel = state.settings.model || 'gemini-3.8-flash';

      function emitAggregatedProgress(stage, model, extra = {}) {
        if (!onProgress) return;
        const doneNow = Math.min(total, chunkDoneCounts.reduce((a, b) => a + b, 0));
        const pct = completedChunks === totalChunks ? 100 : Math.min(99, Math.round((doneNow / total) * 100));
        onProgress({ ...extra, stage, model, totalChunks, done: doneNow, total, pct });
      }

      async function runSingleChunk(chunkItems, chunkZeroIdx, allowSplitOnMaxTokens = true) {
        const chunkTexts = chunkItems.map(it => it.text);
        const relGlossary = filterRelevantGlossary(chunkTexts, glossary);
        const noteBlock = [
          styleNote ? `- 번역 지침: ${styleNote}` : '',
          relGlossary.length > 0 ? `- 고유명사/치환: ${relGlossary.map(g => `${g.src} -> ${g.tgt}`).join(', ')}` : ''
        ].filter(Boolean).join('\n') || '없음';

        const systemInstruction = state.settings.systemPrompt.replace('{{note}}', noteBlock);
        const userPayload = buildColomoXmlInput(chunkTexts);

        const { text, modelUsed, finishReason } = await callGeminiWithFallback({
          body: {
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userPayload }] }],
            generationConfig: {
              temperature: Number(state.settings.temperature) || 0.7,
              topP: 0.85
            }
          },
          stream: true,
          totalParagraphs: chunkTexts.length,
          abortSignal,
          timeoutMs: 35000,
          onProgress: (info) => {
            if (info.stage === 'streaming' || info.stage === 'done') {
              chunkDoneCounts[chunkZeroIdx] = Math.max(chunkDoneCounts[chunkZeroIdx], info.done || 0);
            }
            emitAggregatedProgress(info.stage, info.model, { chunkIdx: chunkZeroIdx + 1, waitSec: info.waitSec });
          }
        });

        if (finishReason === 'MAX_TOKENS' && allowSplitOnMaxTokens && chunkItems.length >= 12) {
          addAppLog('warn', `MAX_TOKENS 감지 → 구간 자동 절반 분할 재시도 (${chunkItems.length}문단)`);
          const mid = Math.ceil(chunkItems.length / 2);
          const firstHalf = await runSingleChunk(chunkItems.slice(0, mid), chunkZeroIdx, false);
          const secondHalf = await runSingleChunk(chunkItems.slice(mid), chunkZeroIdx, false);
          return { parsed: [...firstHalf.parsed, ...secondHalf.parsed], modelUsed: secondHalf.modelUsed };
        }

        const parsed = parseColomoXmlOutput(text, chunkTexts.length, relGlossary);
        return { parsed, modelUsed };
      }

      // Concurrency = 2: cuts 104-paragraph chapter time in HALF (40s -> ~18-22s)!
      const CONCURRENCY = Math.min(2, totalChunks);
      let nextChunkIdx = 0;

      async function worker() {
        while (nextChunkIdx < totalChunks) {
          const c = nextChunkIdx++;
          const chunkItems = chunks[c];
          const { parsed, modelUsed } = await runSingleChunk(chunkItems, c, true);
          lastModel = modelUsed;
          chunkItems.forEach((it, k) => {
            resultArray[it.origIdx] = parsed[k] || '(번역 누락)';
          });
          chunkDoneCounts[c] = chunkItems.length;
          completedChunks++;

          if (typeof onChunkDone === 'function') {
            try { onChunkDone([...resultArray], completedChunks, totalChunks, lastModel, c === 0); } catch (e) {}
          }
          emitAggregatedProgress(completedChunks === totalChunks ? 'done' : 'streaming', lastModel, { chunkIdx: c + 1 });
        }
      }

      await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
      return { paragraphs: resultArray, modelUsed: lastModel };
    }
