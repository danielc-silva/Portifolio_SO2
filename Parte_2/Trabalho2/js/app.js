/* ==========================================================================
   Sistemas Multithreading — Guia Interativo (Trabalho 2 de SO2)
   JavaScript puro (zero dependências) — Todos os módulos interativos
   ========================================================================== */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const announcer = document.getElementById('a11y-announcer');

  function announce(msg) {
    if (!announcer) return;
    announcer.textContent = '';
    requestAnimationFrame(() => {
      announcer.textContent = msg;
    });
  }

  initAccessibility(announce);
  initNavigation();
  initXRay();
  initCpuSimulator();
  initMappingLab();
  initLifecycle();
  initMutexSimulator();
  initAmdahlCalculator();
  initCodeCopy(announce);
  initQuiz(announce);
});

/* ==========================================================================
   1. ACESSIBILIDADE (Tema Claro/Escuro, Fonte A-/A+, Drawer Mobile)
   ========================================================================== */
function initAccessibility(announce) {
  const html = document.documentElement;
  const themeBtn = document.getElementById('btn-theme-toggle');
  const themeText = document.getElementById('theme-toggle-text');
  const btnDec = document.getElementById('btn-font-dec');
  const btnReset = document.getElementById('btn-font-reset');
  const btnInc = document.getElementById('btn-font-inc');
  const fontLabel = document.getElementById('font-size-label');

  // --- Tema Claro / Escuro ---
  const THEME_KEY = 'so2_trabalho2_theme';
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem(THEME_KEY);
  } catch (_) {}

  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');

  function applyTheme(theme, silent) {
    const isDark = theme === 'dark';
    html.setAttribute('data-theme', isDark ? 'dark' : 'light');
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeBtn.setAttribute('aria-label', isDark ? 'Ativar modo claro' : 'Ativar modo escuro');
    }
    if (themeText) {
      themeText.textContent = isDark ? 'Claro' : 'Escuro';
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch (_) {}
    if (!silent) {
      announce(isDark ? 'Modo escuro ativado.' : 'Modo claro ativado.');
    }
  }

  applyTheme(initialTheme, true);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = html.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark', false);
    });
  }

  // --- Tamanho da Fonte (A- / 100% / A+) ---
  const FONT_KEY = 'so2_trabalho2_font';
  const FONT_STEPS = [85, 92, 100, 110, 120, 130];
  let stepIdx = 2; // 100%

  try {
    const saved = Number(localStorage.getItem(FONT_KEY));
    const idx = FONT_STEPS.indexOf(saved);
    if (idx !== -1) stepIdx = idx;
  } catch (_) {}

  function applyFont(silent) {
    const pct = FONT_STEPS[stepIdx];
    html.style.setProperty('--font-scale', pct + '%');
    if (fontLabel) fontLabel.textContent = pct + '%';
    if (btnDec) btnDec.disabled = stepIdx === 0;
    if (btnInc) btnInc.disabled = stepIdx === FONT_STEPS.length - 1;
    try {
      localStorage.setItem(FONT_KEY, String(pct));
    } catch (_) {}
    if (!silent) {
      announce('Tamanho da fonte ajustado para ' + pct + '%.');
    }
  }

  applyFont(true);

  if (btnDec) {
    btnDec.addEventListener('click', () => {
      if (stepIdx > 0) {
        stepIdx--;
        applyFont(false);
      }
    });
  }

  if (btnInc) {
    btnInc.addEventListener('click', () => {
      if (stepIdx < FONT_STEPS.length - 1) {
        stepIdx++;
        applyFont(false);
      }
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      stepIdx = 2;
      applyFont(false);
    });
  }

  // --- Menu Lateral Mobile ---
  const sidebar = document.getElementById('sidebar-nav');
  const backdrop = document.getElementById('sidebar-backdrop');
  const btnOpen = document.getElementById('btn-mobile-menu');
  const btnClose = document.getElementById('btn-close-menu');

  function setDrawer(open) {
    if (!sidebar || !backdrop) return;
    sidebar.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    if (btnOpen) btnOpen.setAttribute('aria-expanded', String(open));
    if (open && btnClose) {
      btnClose.focus();
    }
  }

  if (btnOpen) btnOpen.addEventListener('click', () => setDrawer(true));
  if (btnClose) btnClose.addEventListener('click', () => setDrawer(false));
  if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar && sidebar.classList.contains('is-open')) {
      setDrawer(false);
      if (btnOpen) btnOpen.focus();
    }
  });

  if (sidebar) {
    sidebar.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => setDrawer(false));
    });
  }
}

/* ==========================================================================
   2. BARRA DE PROGRESSO DE LEITURA E SCROLL-SPY
   ========================================================================== */
function initNavigation() {
  const progressBar = document.getElementById('reading-progress-bar');
  const progressTrack = progressBar ? progressBar.parentElement : null;
  const sections = Array.from(document.querySelectorAll('section[id^="secao-"]'));
  const tocLinks = Array.from(document.querySelectorAll('.toc-link'));
  const quickPills = Array.from(document.querySelectorAll('.quick-pill'));

  function setActiveSection(id) {
    tocLinks.forEach((a) => {
      const match = a.dataset.section === id;
      a.classList.toggle('active', match);
      if (match) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });

    quickPills.forEach((a) => {
      const match = a.dataset.section === id;
      a.classList.toggle('active', match);
    });
  }

  function updateScrollSpy() {
    if (!sections.length) return;
    const offset = 150;
    let currentId = sections[0].id;
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= offset) {
        currentId = sections[i].id;
      }
    }
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;
    if (atBottom) {
      currentId = sections[sections.length - 1].id;
    }
    setActiveSection(currentId);
  }

  let ticking = false;
  function updateReadingProgress() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))) : 0;
    if (progressBar) progressBar.style.width = pct + '%';
    if (progressTrack) progressTrack.setAttribute('aria-valuenow', String(pct));
    updateScrollSpy();
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateReadingProgress);
      ticking = true;
    }
  }, { passive: true });
  updateReadingProgress();
}

/* ==========================================================================
   3. SEÇÃO 1 — RAIO-X INTERATIVO (PROCESSO VS. THREAD)
   ========================================================================== */
function initXRay() {
  const XRAY_DATA = {
    codigo: {
      category: 'shared',
      badge: 'Recurso Compartilhado',
      title: 'Código do Programa (.text)',
      desc: 'Armazena as instruções binárias executáveis carregadas em memória (normalmente em páginas somente leitura). Todas as threads do processo podem executar as mesmas funções simultaneamente.',
      impact: 'Por ser somente leitura, o código nunca gera condição de corrida. O risco está nos dados compartilhados que essas instruções modificam.',
      scope: 'Todo o Processo (Espaço único)',
      risk: 'Nenhum (somente leitura)'
    },
    dados: {
      category: 'shared',
      badge: 'Recurso Compartilhado',
      title: 'Dados e Variáveis Globais (.data / .bss)',
      desc: 'Guarda variáveis globais e estáticas declaradas fora de funções (por exemplo: int saldo = 0;). Qualquer escrita feita por uma thread fica imediatamente visível às demais.',
      impact: 'Principal foco de Condições de Corrida (Race Conditions). Leituras e escritas concorrentes exigem proteção com Mutex, Semáforo ou operações atômicas.',
      scope: 'Todo o Processo',
      risk: 'Alto (exige sincronização)'
    },
    heap: {
      category: 'shared',
      badge: 'Recurso Compartilhado',
      title: 'Memória Heap (Alocação Dinâmica)',
      desc: 'Região de memória alocada em tempo de execução via new, malloc ou containers dinâmicos (como std::vector). Objetos alocados por uma thread podem ser acessados por outras via ponteiros.',
      impact: 'Permite comunicação ultrarrápida sem cópia de dados (zero IPC), mas exige disciplina para evitar data races, vazamentos e uso após liberação (use-after-free).',
      scope: 'Todo o Processo',
      risk: 'Alto se mutável entre threads'
    },
    arquivos: {
      category: 'shared',
      badge: 'Recurso Compartilhado',
      title: 'Arquivos Abertos, Sockets e Sinais',
      desc: 'A tabela de descritores de arquivo (File Descriptors), conexões de rede (sockets TCP/UDP) e o diretório de trabalho pertencem ao processo e são compartilhados entre suas threads.',
      impact: 'Se duas threads escrevem no mesmo arquivo ou em std::cout sem coordenação, os bytes podem se misturar. Fechar um descritor afeta todas as threads.',
      scope: 'Todo o Processo (Tabela de FDs no PCB)',
      risk: 'Médio/Alto (saída intercalada)'
    },
    stack: {
      category: 'private',
      badge: 'Recurso Privado da Thread',
      title: 'Pilha de Execução (Stack)',
      desc: 'Cada thread possui sua própria pilha para armazenar variáveis locais, parâmetros de função e endereços de retorno. Assim, duas threads rodando a mesma função têm cópias independentes de variáveis locais.',
      impact: 'Variáveis locais na stack não sofrem condição de corrida (desde que você não passe o endereço delas para outra thread). É alocada na criação da thread.',
      scope: 'Exclusivo de cada Thread',
      risk: 'Baixo / Nenhum (isolada por padrão)'
    },
    registradores: {
      category: 'private',
      badge: 'Recurso Privado da Thread',
      title: 'Registradores da CPU',
      desc: 'Armazenam valores intermediários de cálculos, ponteiro de pilha (SP) e flags de status da ULA. Na troca de contexto entre threads, o SO salva esses registradores no TCB (Thread Control Block).',
      impact: 'Manter registradores isolados explica a Condição de Corrida: uma thread pode carregar saldo = 5 no seu registrador privado e ser preemptada antes de gravar 6 de volta na memória.',
      scope: 'Exclusivo de cada Thread (salvo no TCB)',
      risk: 'Nenhum (contexto individual de hardware)'
    },
    pc: {
      category: 'private',
      badge: 'Recurso Privado da Thread',
      title: 'Contador de Programa (PC — Program Counter)',
      desc: 'Registrador especial que aponta para o endereço da próxima instrução de máquina que esta thread específica executará no segmento de código.',
      impact: 'Permite que 3 threads estejam em pontos completamente diferentes do mesmo código (por exemplo: T1 na linha 15, T2 no loop da linha 12 e T3 finalizando na linha 19).',
      scope: 'Exclusivo de cada Thread (salvo no TCB)',
      risk: 'Nenhum (fluxo de controle independente)'
    }
  };

  const blocks = Array.from(document.querySelectorAll('.xray-block'));
  const filterBtns = Array.from(document.querySelectorAll('[data-xray-filter]'));
  const badgeEl = document.getElementById('xray-badge');
  const titleEl = document.getElementById('xray-title');
  const descEl = document.getElementById('xray-desc');
  const impactEl = document.getElementById('xray-impact');
  const scopeEl = document.getElementById('xray-scope');
  const riskEl = document.getElementById('xray-risk');

  function selectKey(key) {
    const info = XRAY_DATA[key];
    if (!info) return;

    blocks.forEach((btn) => {
      const isMatch = btn.dataset.xrayKey === key;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    if (badgeEl) {
      badgeEl.textContent = info.badge;
      badgeEl.className = 'inspector-badge ' + (info.category === 'shared' ? 'badge-shared' : 'badge-private');
    }
    if (titleEl) titleEl.textContent = info.title;
    if (descEl) descEl.textContent = info.desc;
    if (impactEl) impactEl.textContent = info.impact;
    if (scopeEl) scopeEl.textContent = info.scope;
    if (riskEl) riskEl.textContent = info.risk;
  }

  blocks.forEach((btn) => {
    const key = btn.dataset.xrayKey;
    btn.addEventListener('click', () => selectKey(key));
    btn.addEventListener('mouseenter', () => selectKey(key));
    btn.addEventListener('focus', () => selectKey(key));
  });

  filterBtns.forEach((fbtn) => {
    fbtn.addEventListener('click', () => {
      const filter = fbtn.dataset.xrayFilter;
      filterBtns.forEach((b) => {
        const active = b === fbtn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      blocks.forEach((blk) => {
        const isShared = blk.classList.contains('block-shared');
        const dim =
          (filter === 'shared' && !isShared) ||
          (filter === 'private' && isShared);
        blk.classList.toggle('dimmed', dim);
      });

      if (filter === 'shared') selectKey('dados');
      else if (filter === 'private') selectKey('stack');
    });
  });

  selectKey('codigo');
}

/* ==========================================================================
   4. SEÇÃO 2 — SIMULADOR CONCORRÊNCIA VS. PARALELISMO
   ========================================================================== */
function initCpuSimulator() {
  const modeBtns = Array.from(document.querySelectorAll('[data-cpu-mode]'));
  const playBtn = document.getElementById('btn-cpu-play');
  const playIcon = document.getElementById('cpu-play-icon');
  const playLabel = document.getElementById('cpu-play-label');
  const resetBtn = document.getElementById('btn-cpu-reset');
  const speedSelect = document.getElementById('cpu-speed');

  const modeBadge = document.getElementById('cpu-mode-badge');
  const tickVal = document.getElementById('cpu-tick-val');
  const switchesVal = document.getElementById('cpu-switches-val');
  const statusVal = document.getElementById('cpu-status-val');
  const coresGrid = document.getElementById('cpu-cores-grid');
  const timelineEl = document.getElementById('cpu-timeline');
  const liveNote = document.getElementById('cpu-live-note');

  const THREAD_NAMES = {
    t1: 'T1 • Interface',
    t2: 'T2 • Cálculo',
    t3: 'T3 • Compressão',
    idle: 'Ocioso / Livre'
  };

  const TARGET_UNITS = 6;

  // Escalas determinísticas: cada thread precisa de 6 unidades (18 unidades totais)
  const SCHEDULES = {
    mono: {
      cores: 1,
      label: 'Concorrência (Time Slicing)',
      note: 'No modo <strong>Monocore</strong>, apenas 1 thread usa a CPU por tick. O escalonador alterna fatias curtas (<em>time slicing</em>) dando a sensação de simultaneidade — conclui as 3 tarefas em <strong>18 ticks</strong> com <strong>17 trocas de contexto</strong>.',
      // Array de ticks; cada tick é array com o que roda em cada core
      ticks: Array.from({ length: 18 }, (_, i) => [['t1', 't2', 't3'][i % 3]])
    },
    dual: {
      cores: 2,
      label: 'Paralelismo + Concorrência (2 Núcleos)',
      note: 'Com <strong>2 núcleos</strong> e 3 threads, há <strong>paralelismo real</strong> (2 threads rodando no mesmo instante) combinado com <strong>concorrência</strong> (escalonamento da 3ª thread). Tempo total cai pela metade: <strong>9 ticks</strong>.',
      ticks: [
        ['t1', 't2'],
        ['t3', 't1'],
        ['t2', 't3'],
        ['t1', 't2'],
        ['t3', 't1'],
        ['t2', 't3'],
        ['t1', 't2'],
        ['t3', 't1'],
        ['t2', 't3']
      ]
    },
    quad: {
      cores: 4,
      label: 'Paralelismo Real Puro (4 Núcleos)',
      note: 'Com <strong>4 núcleos</strong> para 3 threads, T1, T2 e T3 rodam simultaneamente em núcleos dedicados do início ao fim: <strong>0 trocas de contexto</strong>, conclusão em apenas <strong>6 ticks</strong> (3× mais rápido que monocore), e o Core 3 permanece livre para outras tarefas do SO.',
      ticks: Array.from({ length: 6 }, () => ['t1', 't2', 't3', 'idle'])
    }
  };

  let mode = 'mono';
  let currentTick = 0;
  let timer = null;
  let isPlaying = false;
  let switches = 0;
  let prevAssignments = [];
  let progress = { t1: 0, t2: 0, t3: 0 };

  function buildStage() {
    const cfg = SCHEDULES[mode];
    const totalTicks = cfg.ticks.length;

    if (modeBadge) modeBadge.textContent = cfg.label;
    if (liveNote) liveNote.innerHTML = cfg.note;
    if (tickVal) tickVal.textContent = currentTick + ' / ' + totalTicks;
    if (switchesVal) switchesVal.textContent = String(switches);

    // Cores cards
    if (coresGrid) {
      coresGrid.innerHTML = '';
      for (let c = 0; c < cfg.cores; c++) {
        const card = document.createElement('div');
        card.className = 'core-card';
        card.id = 'cpu-core-card-' + c;
        card.innerHTML =
          '<div class="core-head"><span>CORE ' + c + '</span><span class="core-switch-tag hidden" id="cpu-core-sw-' + c + '">Context Switch</span></div>' +
          '<div class="core-slot" id="cpu-core-slot-' + c + '">Aguardando...</div>';
        coresGrid.appendChild(card);
      }
    }

    // Timeline grid
    if (timelineEl) {
      timelineEl.innerHTML = '';
      for (let c = 0; c < cfg.cores; c++) {
        const row = document.createElement('div');
        row.className = 'tl-row';

        const label = document.createElement('span');
        label.className = 'tl-label';
        label.textContent = 'Core ' + c;

        const track = document.createElement('div');
        track.className = 'tl-track';
        track.style.gridTemplateColumns = 'repeat(' + totalTicks + ', minmax(0, 1fr))';

        for (let t = 0; t < totalTicks; t++) {
          const cell = document.createElement('div');
          cell.className = 'tl-cell';
          cell.id = 'tl-' + c + '-' + t;
          cell.textContent = '·';
          track.appendChild(cell);
        }

        row.appendChild(label);
        row.appendChild(track);
        timelineEl.appendChild(row);
      }
    }

    updateProgressBars();
  }

  function updateProgressBars() {
    ['t1', 't2', 't3'].forEach((tid, idx) => {
      const n = idx + 1;
      const units = progress[tid];
      const pct = Math.round((units / TARGET_UNITS) * 100);
      const bar = document.getElementById('tp-bar-' + n);
      const val = document.getElementById('tp-val-' + n);
      if (bar) bar.style.width = pct + '%';
      if (val) val.textContent = units + ' / ' + TARGET_UNITS + ' unidades';
    });
  }

  function setPlayUI(playing) {
    isPlaying = playing;
    if (playIcon) playIcon.textContent = playing ? '⏸' : '▶';
    if (playLabel) playLabel.textContent = playing ? 'Pause' : 'Play';
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    setPlayUI(false);
  }

  function stepTick() {
    const cfg = SCHEDULES[mode];
    const totalTicks = cfg.ticks.length;

    if (currentTick >= totalTicks) {
      stopTimer();
      if (statusVal) statusVal.textContent = 'Concluído em ' + totalTicks + ' ticks!';
      return;
    }

    const assignment = cfg.ticks[currentTick];

    for (let c = 0; c < cfg.cores; c++) {
      const tid = assignment[c];
      const card = document.getElementById('cpu-core-card-' + c);
      const slot = document.getElementById('cpu-core-slot-' + c);
      const swTag = document.getElementById('cpu-core-sw-' + c);
      const cell = document.getElementById('tl-' + c + '-' + currentTick);

      const switched = prevAssignments[c] && prevAssignments[c] !== tid && tid !== 'idle';
      if (switched) switches++;

      if (card) {
        card.className = 'core-card' + (tid !== 'idle' ? ' running-' + tid : '');
      }
      if (slot) {
        slot.textContent = THREAD_NAMES[tid];
      }
      if (swTag) {
        swTag.classList.toggle('hidden', !switched);
      }
      if (cell) {
        cell.className = 'tl-cell ' + tid;
        cell.textContent = tid === 'idle' ? '—' : tid.toUpperCase();
      }

      if (tid !== 'idle') {
        progress[tid] = Math.min(TARGET_UNITS, progress[tid] + 1);
      }
    }

    prevAssignments = assignment.slice();
    currentTick++;

    if (tickVal) tickVal.textContent = currentTick + ' / ' + totalTicks;
    if (switchesVal) switchesVal.textContent = String(switches);
    if (statusVal) {
      statusVal.textContent =
        currentTick >= totalTicks
          ? 'Concluído em ' + totalTicks + ' ticks!'
          : mode === 'mono'
            ? 'Intercalando fatias (Time Slicing)'
            : 'Executando em paralelo';
    }

    updateProgressBars();

    if (currentTick >= totalTicks) {
      stopTimer();
    }
  }

  function resetSim() {
    stopTimer();
    currentTick = 0;
    switches = 0;
    prevAssignments = [];
    progress = { t1: 0, t2: 0, t3: 0 };
    buildStage();
    if (statusVal) statusVal.textContent = 'Pronto para iniciar';
  }

  function startSim() {
    const totalTicks = SCHEDULES[mode].ticks.length;
    if (currentTick >= totalTicks) {
      resetSim();
    }
    setPlayUI(true);
    const delay = speedSelect ? Number(speedSelect.value) : 480;
    stepTick();
    if (currentTick < totalTicks) {
      timer = setInterval(stepTick, delay);
    }
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.cpuMode;
      modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-checked', String(active));
      });
      resetSim();
    });
  });

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (isPlaying) {
        stopTimer();
        if (statusVal) statusVal.textContent = 'Pausado no tick ' + currentTick;
      } else {
        startSim();
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', resetSim);
  }

  if (speedSelect) {
    speedSelect.addEventListener('change', () => {
      if (isPlaying) {
        clearInterval(timer);
        timer = setInterval(stepTick, Number(speedSelect.value));
      }
    });
  }

  resetSim();
}

/* ==========================================================================
   5. SEÇÃO 3 — LABORATÓRIO DE MODELOS DE MAPEAMENTO (N:1, 1:1, M:N)
   ========================================================================== */
function initMappingLab() {
  const modelBtns = Array.from(document.querySelectorAll('[data-map-model]'));
  const ioBtn = document.getElementById('btn-map-io');
  const resetBtn = document.getElementById('btn-map-reset');
  const ultsWrap = document.getElementById('map-ults');
  const kltsWrap = document.getElementById('map-klts');
  const svgEl = document.getElementById('map-svg');
  const midBadge = document.getElementById('map-middle-badge');
  const consoleBox = document.getElementById('map-console');
  const consoleText = document.getElementById('map-console-text');
  const prosEl = document.getElementById('map-pros');
  const consEl = document.getElementById('map-cons');
  const examplesEl = document.getElementById('map-examples');

  const MODELS = {
    n1: {
      badge: 'Biblioteca de Threads em User-Space (1 KLT)',
      pros: 'Criação e troca de contexto extremamente rápidas, pois acontecem totalmente em espaço de usuário sem chamadas ao kernel (syscalls).',
      cons: 'Se qualquer thread fizer uma chamada bloqueante de E/S, o kernel bloqueia a única KLT e trava o processo inteiro. Não aproveita CPUs multicore.',
      examples: 'GNU Portable Threads (Pth), Green Threads das primeiras versões do Java (JVM antiga) e corrotinas puras em user-space.',
      normal: {
        consoleClass: '',
        consoleMsg: 'Modelo <strong>Muitos-para-Um (N:1)</strong>: 4 threads de usuário compartilham uma única thread do kernel (Core 0). Clique em simular E/S na Thread 1.',
        ults: [
          { id: 'ULT 1', sub: 'Ativa na KLT 1', state: 'running', status: 'RUNNING' },
          { id: 'ULT 2', sub: 'Fila user-space', state: 'ready', status: 'READY' },
          { id: 'ULT 3', sub: 'Fila user-space', state: 'ready', status: 'READY' },
          { id: 'ULT 4', sub: 'Fila user-space', state: 'ready', status: 'READY' }
        ],
        klts: [
          { id: 'KLT 1', sub: 'Core 0 (Único)', state: 'running', status: 'ATIVA' }
        ],
        links: [
          { u: 0, k: 0, style: 'active' },
          { u: 1, k: 0, style: 'ready' },
          { u: 2, k: 0, style: 'ready' },
          { u: 3, k: 0, style: 'ready' }
        ]
      },
      blocked: {
        consoleClass: 'console-danger',
        consoleMsg: '<strong>IMPACTO N:1 (Processo Travado!):</strong> A Thread 1 chamou leitura de disco (E/S). O kernel bloqueou a única <code>KLT 1</code> — como o kernel desconhece ULT 2, ULT 3 e ULT 4, <strong>todas ficam paralisadas</strong> até a E/S terminar.',
        ults: [
          { id: 'ULT 1', sub: 'Chamada E/S disco', state: 'blocked', status: 'BLOCKED (E/S)' },
          { id: 'ULT 2', sub: 'Sem KLT livre', state: 'stalled', status: 'TRAVADA' },
          { id: 'ULT 3', sub: 'Sem KLT livre', state: 'stalled', status: 'TRAVADA' },
          { id: 'ULT 4', sub: 'Sem KLT livre', state: 'stalled', status: 'TRAVADA' }
        ],
        klts: [
          { id: 'KLT 1', sub: 'Bloqueada no Kernel', state: 'blocked', status: 'BLOCKED' }
        ],
        links: [
          { u: 0, k: 0, style: 'blocked' },
          { u: 1, k: 0, style: 'stalled' },
          { u: 2, k: 0, style: 'stalled' },
          { u: 3, k: 0, style: 'stalled' }
        ]
      }
    },
    '11': {
      badge: 'Mapeamento Direto 1:1 no Kernel do SO',
      pros: 'Bloqueio totalmente isolado (E/S em uma thread não afeta as outras) e paralelismo real simultâneo em múltiplos núcleos de CPU.',
      cons: 'Cada thread de usuário exige criar uma thread no kernel (maior consumo de memória e overhead de syscalls), impondo limite prático de threads por processo.',
      examples: 'Padrão nos sistemas modernos: Linux (NPTL / pthread), Windows (Win32 Threads) e macOS.',
      normal: {
        consoleClass: '',
        consoleMsg: 'Modelo <strong>Um-para-Um (1:1)</strong>: cada ULT possui sua própria KLT dedicada, executando simultaneamente em 4 núcleos.',
        ults: [
          { id: 'ULT 1', sub: 'Fluxo 1', state: 'running', status: 'RUNNING' },
          { id: 'ULT 2', sub: 'Fluxo 2', state: 'running', status: 'RUNNING' },
          { id: 'ULT 3', sub: 'Fluxo 3', state: 'running', status: 'RUNNING' },
          { id: 'ULT 4', sub: 'Fluxo 4', state: 'running', status: 'RUNNING' }
        ],
        klts: [
          { id: 'KLT 1', sub: 'Core 0', state: 'running', status: 'RUNNING' },
          { id: 'KLT 2', sub: 'Core 1', state: 'running', status: 'RUNNING' },
          { id: 'KLT 3', sub: 'Core 2', state: 'running', status: 'RUNNING' },
          { id: 'KLT 4', sub: 'Core 3', state: 'running', status: 'RUNNING' }
        ],
        links: [
          { u: 0, k: 0, style: 'active' },
          { u: 1, k: 1, style: 'active' },
          { u: 2, k: 2, style: 'active' },
          { u: 3, k: 3, style: 'active' }
        ]
      },
      blocked: {
        consoleClass: 'console-success',
        consoleMsg: '<strong>IMPACTO 1:1 (Bloqueio Isolado):</strong> Apenas <code>ULT 1</code> e <code>KLT 1</code> foram bloqueadas na E/S. As threads <strong>ULT 2, ULT 3 e ULT 4 continuam executando em paralelo</strong> normalmente nos núcleos 1, 2 e 3.',
        ults: [
          { id: 'ULT 1', sub: 'Chamada E/S disco', state: 'blocked', status: 'BLOCKED (E/S)' },
          { id: 'ULT 2', sub: 'Sem interrupção', state: 'running', status: 'RUNNING' },
          { id: 'ULT 3', sub: 'Sem interrupção', state: 'running', status: 'RUNNING' },
          { id: 'ULT 4', sub: 'Sem interrupção', state: 'running', status: 'RUNNING' }
        ],
        klts: [
          { id: 'KLT 1', sub: 'Core 0 liberado', state: 'blocked', status: 'BLOCKED' },
          { id: 'KLT 2', sub: 'Core 1', state: 'running', status: 'RUNNING' },
          { id: 'KLT 3', sub: 'Core 2', state: 'running', status: 'RUNNING' },
          { id: 'KLT 4', sub: 'Core 3', state: 'running', status: 'RUNNING' }
        ],
        links: [
          { u: 0, k: 0, style: 'blocked' },
          { u: 1, k: 1, style: 'active' },
          { u: 2, k: 2, style: 'active' },
          { u: 3, k: 3, style: 'active' }
        ]
      }
    },
    mn: {
      badge: 'Escalonador Multiplexado M:N (4 ULTs ↔ 3 KLTs)',
      pros: 'Equilibra alta escalabilidade (milhares de threads leves em user-space) com paralelismo real em múltiplos núcleos sem travar o processo quando uma thread bloqueia.',
      cons: 'Implementação significativamente mais complexa: exige coordenação constante entre o escalonador da aplicação e o escalonador do kernel.',
      examples: 'Runtime da linguagem Go (goroutines em escalonador M:N), Erlang BEAM e versões clássicas do Solaris (LWPs).',
      normal: {
        consoleClass: '',
        consoleMsg: 'Modelo <strong>Muitos-para-Muitos (M:N)</strong>: 4 threads de usuário multiplexadas sobre um pool de 3 KLTs (KLT 3 está disponível no pool).',
        ults: [
          { id: 'ULT 1', sub: 'Mapeada → KLT 1', state: 'running', status: 'RUNNING' },
          { id: 'ULT 2', sub: 'Mapeada → KLT 2', state: 'running', status: 'RUNNING' },
          { id: 'ULT 3', sub: 'Fila user-space', state: 'ready', status: 'READY' },
          { id: 'ULT 4', sub: 'Fila user-space', state: 'ready', status: 'READY' }
        ],
        klts: [
          { id: 'KLT 1', sub: 'Core 0', state: 'running', status: 'RUNNING' },
          { id: 'KLT 2', sub: 'Core 1', state: 'running', status: 'RUNNING' },
          { id: 'KLT 3', sub: 'Core 2 (Pool)', state: 'idle', status: 'DISPONÍVEL' }
        ],
        links: [
          { u: 0, k: 0, style: 'active' },
          { u: 1, k: 1, style: 'active' },
          { u: 2, k: 2, style: 'ready' },
          { u: 3, k: 1, style: 'ready' }
        ]
      },
      blocked: {
        consoleClass: 'console-success',
        consoleMsg: '<strong>IMPACTO M:N (Remapeamento Dinâmico):</strong> <code>ULT 1</code> bloqueou <code>KLT 1</code> na E/S. O escalonador M:N imediatamente <strong>remapeou <code>ULT 3</code> para a <code>KLT 3</code> disponível</strong> (Core 2), mantendo o processo fluido e em paralelo!',
        ults: [
          { id: 'ULT 1', sub: 'Chamada E/S disco', state: 'blocked', status: 'BLOCKED (E/S)' },
          { id: 'ULT 2', sub: 'Segue na KLT 2', state: 'running', status: 'RUNNING' },
          { id: 'ULT 3', sub: 'Remapeada → KLT 3', state: 'running', status: 'REMAPEADA!' },
          { id: 'ULT 4', sub: 'Fila pronta', state: 'ready', status: 'READY' }
        ],
        klts: [
          { id: 'KLT 1', sub: 'Aguardando E/S', state: 'blocked', status: 'BLOCKED' },
          { id: 'KLT 2', sub: 'Core 1', state: 'running', status: 'RUNNING' },
          { id: 'KLT 3', sub: 'Core 2 (Ativada)', state: 'running', status: 'RUNNING' }
        ],
        links: [
          { u: 0, k: 0, style: 'blocked' },
          { u: 1, k: 1, style: 'active' },
          { u: 2, k: 2, style: 'remapped' },
          { u: 3, k: 2, style: 'ready' }
        ]
      }
    }
  };

  let currentModel = 'n1';
  let ioBlocked = false;

  function renderNodes(container, list) {
    if (!container) return;
    container.innerHTML = '';
    list.forEach((item) => {
      const div = document.createElement('div');
      div.className = 'map-node state-' + item.state;
      div.innerHTML =
        '<strong>' + item.id + '</strong>' +
        '<span class="node-sub">' + item.sub + '</span>' +
        '<span class="node-status">' + item.status + '</span>';
      container.appendChild(div);
    });
  }

  function drawLines(links) {
    if (!svgEl || !ultsWrap || !kltsWrap) return;
    const svgRect = svgEl.getBoundingClientRect();
    const ultNodes = Array.from(ultsWrap.children);
    const kltNodes = Array.from(kltsWrap.children);
    const w = svgRect.width || 800;
    const h = svgRect.height || 92;

    svgEl.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svgEl.innerHTML = '';

    links.forEach((lk) => {
      const uEl = ultNodes[lk.u];
      const kEl = kltNodes[lk.k];
      if (!uEl || !kEl) return;

      const uRect = uEl.getBoundingClientRect();
      const kRect = kEl.getBoundingClientRect();

      const x1 = uRect.left + uRect.width / 2 - svgRect.left;
      const y1 = 2;
      const x2 = kRect.left + kRect.width / 2 - svgRect.left;
      const y2 = h - 2;
      const cy = h * 0.5;

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${x1.toFixed(1)} ${y1} C ${x1.toFixed(1)} ${cy}, ${x2.toFixed(1)} ${cy}, ${x2.toFixed(1)} ${y2}`);
      path.setAttribute('class', 'map-line ' + lk.style);
      svgEl.appendChild(path);
    });
  }

  function renderModel() {
    const cfg = MODELS[currentModel];
    const state = ioBlocked ? cfg.blocked : cfg.normal;

    if (midBadge) midBadge.textContent = cfg.badge;
    if (prosEl) prosEl.textContent = cfg.pros;
    if (consEl) consEl.textContent = cfg.cons;
    if (examplesEl) examplesEl.textContent = cfg.examples;

    if (consoleBox) {
      consoleBox.className = 'sim-console ' + state.consoleClass;
    }
    if (consoleText) {
      consoleText.innerHTML = state.consoleMsg;
    }

    if (ioBtn) {
      if (ioBlocked) {
        ioBtn.textContent = '✓ Concluir E/S e Desbloquear Thread 1';
        ioBtn.classList.remove('btn-danger');
        ioBtn.classList.add('btn-success');
      } else {
        ioBtn.textContent = '⚡ Simular Chamada Bloqueante de E/S na Thread 1';
        ioBtn.classList.remove('btn-success');
        ioBtn.classList.add('btn-danger');
      }
    }

    renderNodes(ultsWrap, state.ults);
    renderNodes(kltsWrap, state.klts);

    requestAnimationFrame(() => drawLines(state.links));
  }

  modelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentModel = btn.dataset.mapModel;
      ioBlocked = false;
      modelBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderModel();
    });
  });

  if (ioBtn) {
    ioBtn.addEventListener('click', () => {
      ioBlocked = !ioBlocked;
      renderModel();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      ioBlocked = false;
      renderModel();
    });
  }

  window.addEventListener('resize', () => {
    const cfg = MODELS[currentModel];
    const state = ioBlocked ? cfg.blocked : cfg.normal;
    drawLines(state.links);
  });

  renderModel();
}

/* ==========================================================================
   6. SEÇÃO 4 — CICLO DE VIDA DA THREAD
   ========================================================================== */
function initLifecycle() {
  const STATES = {
    new: {
      badge: 'Estado: New (Criada)',
      transition: 'Próximo estado: Ready',
      desc: 'A thread acabou de ser instanciada pela aplicação (ex.: std::thread t(fn)). O sistema operacional aloca seu descritor (TCB) e sua pilha privada (Stack), preparando-a para ingressar na fila de prontas.',
      triggers: 'Chamada de criação de thread (pthread_create, std::thread, CreateThread).'
    },
    ready: {
      badge: 'Estado: Ready (Pronta)',
      transition: 'Próximo estado: Running (via Escalonador)',
      desc: 'A thread possui todos os recursos necessários para rodar e aguarda na fila de prontas até que o escalonador (dispatcher) lhe conceda um núcleo de CPU.',
      triggers: 'Fim da criação (New → Ready), fim do quantum/preempção (Running → Ready) ou conclusão de E/S/trava (Blocked → Ready).'
    },
    running: {
      badge: 'Estado: Running (Executando)',
      transition: 'Saídas: Ready (preempção) | Blocked (E/S ou lock) | Terminated',
      desc: 'As instruções da thread estão efetivamente rodando em um núcleo físico da CPU. O número máximo de threads em Running simultaneamente é limitado à quantidade de núcleos lógicos.',
      triggers: 'Seleção pelo escalonador (dispatch). Sai se esgotar fatia de tempo, pedir E/S, esperar Mutex ou retornar da função.'
    },
    blocked: {
      badge: 'Estado: Blocked / Waiting (Bloqueada)',
      transition: 'Próximo estado: Ready (nunca direto para Running!)',
      desc: 'A thread foi suspensa voluntariamente ou pelo SO porque precisa aguardar um evento externo (leitura de disco/rede, liberação de Mutex, sleep ou join). Ela não consome CPU enquanto bloqueada.',
      triggers: 'Syscalls de E/S, mutex.lock() já ocupado, condition_variable::wait(), std::this_thread::sleep_for() ou thread.join().'
    },
    terminated: {
      badge: 'Estado: Terminated (Terminada)',
      transition: 'Fim do ciclo de vida',
      desc: 'A thread concluiu sua função principal ou foi cancelada. Seu contexto de execução é encerrado e os recursos privados (Stack e TCB) são devolvidos ao sistema após coleta (join ou modo detached).',
      triggers: 'Retorno normal da função da thread, pthread_exit() ou cancelamento diferido/assíncrono.'
    }
  };

  const stateBtns = Array.from(document.querySelectorAll('.state-node[data-state]'));
  const badgeEl = document.getElementById('lc-badge');
  const transEl = document.getElementById('lc-transition');
  const descEl = document.getElementById('lc-desc');
  const trigEl = document.getElementById('lc-triggers');
  const tourBtn = document.getElementById('btn-lifecycle-tour');

  let tourTimer = null;

  function showState(key, customNote) {
    const info = STATES[key];
    if (!info) return;
    stateBtns.forEach((b) => {
      const active = b.dataset.state === key;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (badgeEl) badgeEl.textContent = info.badge;
    if (transEl) transEl.textContent = customNote || info.transition;
    if (descEl) descEl.textContent = info.desc;
    if (trigEl) trigEl.textContent = info.triggers;
  }

  function stopTour() {
    if (tourTimer) {
      clearTimeout(tourTimer);
      tourTimer = null;
    }
    if (tourBtn) tourBtn.textContent = '▶ Simular Percurso Completo';
  }

  stateBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTour();
      showState(btn.dataset.state);
    });
  });

  if (tourBtn) {
    const TOUR_SEQUENCE = [
      { key: 'new', note: 'Passo 1/7: Thread criada (std::thread)' },
      { key: 'ready', note: 'Passo 2/7: Inserida na fila de prontas' },
      { key: 'running', note: 'Passo 3/7: Escalonada no Core 0' },
      { key: 'blocked', note: 'Passo 4/7: Pediu E/S de disco → suspensa sem gastar CPU' },
      { key: 'ready', note: 'Passo 5/7: Disco respondeu → volta para Ready' },
      { key: 'running', note: 'Passo 6/7: Retoma execução na CPU até concluir' },
      { key: 'terminated', note: 'Passo 7/7: Função retornou → recursos liberados' }
    ];

    tourBtn.addEventListener('click', () => {
      if (tourTimer) {
        stopTour();
        return;
      }
      tourBtn.textContent = '⏹ Parar Percurso';
      let idx = 0;

      function nextHop() {
        const step = TOUR_SEQUENCE[idx];
        showState(step.key, step.note);
        idx++;
        if (idx < TOUR_SEQUENCE.length) {
          tourTimer = setTimeout(nextHop, 1250);
        } else {
          tourTimer = setTimeout(() => {
            stopTour();
          }, 1400);
        }
      }

      nextHop();
    });
  }

  showState('new');
}

/* ==========================================================================
   7. SEÇÃO 5.1 — MINI-SIMULADOR CONDIÇÃO DE CORRIDA VS. MUTEX
   ========================================================================== */
function initMutexSimulator() {
  const modeBtns = Array.from(document.querySelectorAll('[data-mutex-mode]'));
  const btnRun = document.getElementById('btn-mutex-run');
  const btnStep = document.getElementById('btn-mutex-step');
  const btnReset = document.getElementById('btn-mutex-reset');

  const saldoEl = document.getElementById('mutex-saldo-val');
  const lockCard = document.getElementById('mutex-lock-card');
  const lockStatus = document.getElementById('mutex-lock-status');
  const lockOwner = document.getElementById('mutex-lock-owner');

  const cardA = document.getElementById('mt-card-a');
  const cardB = document.getElementById('mt-card-b');
  const opsA = document.getElementById('mt-ops-a');
  const opsB = document.getElementById('mt-ops-b');
  const stateA = document.getElementById('mt-state-a');
  const stateB = document.getElementById('mt-state-b');
  const regA = document.getElementById('mt-reg-a');
  const regB = document.getElementById('mt-reg-b');
  const instrA = document.getElementById('mt-instr-a');
  const instrB = document.getElementById('mt-instr-b');

  const verdictEl = document.getElementById('mutex-verdict');
  const logEl = document.getElementById('mutex-log');
  const stepCounter = document.getElementById('mutex-step-counter');

  let mode = 'unsafe'; // 'unsafe' | 'safe'
  let steps = [];
  let cursor = 0;
  let timer = null;
  let running = false;

  // Gera trace realista de 5 incrementos por thread (esperado = 10)
  function buildTrace(selectedMode) {
    const trace = [];
    let saldo = 0;
    let rA = null;
    let rB = null;
    let doneA = 0;
    let doneB = 0;
    let owner = null;

    function push(ev) {
      trace.push({
        saldo,
        rA,
        rB,
        doneA,
        doneB,
        owner,
        active: ev.active,
        stateA: ev.stateA,
        stateB: ev.stateB,
        instrA: ev.instrA,
        instrB: ev.instrB,
        log: ev.log,
        logType: ev.logType || '',
        conflict: Boolean(ev.conflict)
      });
    }

    if (selectedMode === 'unsafe') {
      // 3 colisões (Lost Updates) + 2 execuções isoladas -> saldo final = 7 (esperado 10!)
      const pattern = ['collide', 'safeA', 'collide', 'safeB', 'collide'];
      pattern.forEach((kind) => {
        if (kind === 'collide') {
          const base = saldo;
          // A lê
          rA = base;
          push({
            active: 'A',
            stateA: ['Executando', 'pill-run'],
            stateB: ['Pronta', 'pill-idle'],
            instrA: `READ saldo → reg_A = ${rA}`,
            instrB: 'Aguardando CPU',
            log: `[Thread A] READ saldo (${base}) para reg_A — preemptada antes de gravar!`
          });
          // B lê o MESMO valor obsoleto!
          rB = base;
          push({
            active: 'B',
            stateA: ['Preemptada', 'pill-wait'],
            stateB: ['Executando', 'pill-run'],
            instrA: `Pausada com reg_A = ${rA}`,
            instrB: `READ saldo → reg_B = ${rB}`,
            log: `[Thread B] READ saldo (${base}) — LEU O MESMO VALOR que Thread A!`,
            logType: 'log-warn'
          });
          // B soma e escreve
          rB = rB + 1;
          saldo = rB;
          doneB++;
          push({
            active: 'B',
            stateA: ['Preemptada', 'pill-wait'],
            stateB: ['Executando', 'pill-run'],
            instrA: `Pausada com reg_A = ${rA} (obsoleto!)`,
            instrB: `ADD + WRITE → saldo = ${saldo}`,
            log: `[Thread B] ADD (${base}+1) e WRITE saldo = ${saldo}.`
          });
          // A retoma com reg_A obsoleto e SOBRESCREVE o incremento de B!
          rA = rA + 1;
          saldo = rA;
          doneA++;
          push({
            active: 'A',
            stateA: doneA === 5 ? ['Concluída', 'pill-done'] : ['Executando', 'pill-run'],
            stateB: doneB === 5 ? ['Concluída', 'pill-done'] : ['Pronta', 'pill-idle'],
            instrA: `ADD + WRITE → saldo = ${saldo} (SOBRESCREVEU!)`,
            instrB: 'Incremento anterior perdido!',
            log: `⚠ CONDIÇÃO DE CORRIDA! [Thread A] gravou ${saldo} usando reg_A obsoleto (${base}+1) — 1 incremento perdido!`,
            logType: 'log-danger',
            conflict: true
          });
        } else if (kind === 'safeA') {
          // A completa sem interrupção (op isolada)
          const base = saldo;
          rA = base;
          rA = rA + 1;
          saldo = rA;
          doneA++;
          push({
            active: 'A',
            stateA: ['Executando', 'pill-run'],
            stateB: ['Pronta', 'pill-idle'],
            instrA: `READ(${base}) → ADD → WRITE(${saldo})`,
            instrB: 'Aguardando',
            log: `[Thread A] Incremento sem conflito: saldo = ${saldo}.`
          });
          // Também faz mais 1 para B isolado para fechar 5 ops cada
          const base2 = saldo;
          rB = base2 + 1;
          saldo = rB;
          doneB++;
          push({
            active: 'B',
            stateA: ['Pronta', 'pill-idle'],
            stateB: ['Executando', 'pill-run'],
            instrA: 'Aguardando',
            instrB: `READ(${base2}) → ADD → WRITE(${saldo})`,
            log: `[Thread B] Incremento sem conflito: saldo = ${saldo}.`
          });
        } else if (kind === 'safeB') {
          // A completa + B completa
          const b1 = saldo;
          rA = b1 + 1;
          saldo = rA;
          doneA++;
          push({
            active: 'A',
            stateA: ['Executando', 'pill-run'],
            stateB: ['Pronta', 'pill-idle'],
            instrA: `READ(${b1}) → ADD → WRITE(${saldo})`,
            instrB: 'Aguardando',
            log: `[Thread A] Incremento sem conflito: saldo = ${saldo}.`
          });
          const b2 = saldo;
          rB = b2 + 1;
          saldo = rB;
          doneB++;
          push({
            active: 'B',
            stateA: ['Pronta', 'pill-idle'],
            stateB: ['Executando', 'pill-run'],
            instrA: 'Aguardando',
            instrB: `READ(${b2}) → ADD → WRITE(${saldo})`,
            log: `[Thread B] Incremento sem conflito: saldo = ${saldo}.`
          });
        }
      });
    } else {
      // MODO SEGURO COM MUTEX: 5 ops A + 5 ops B = exatamente 10!
      for (let round = 1; round <= 5; round++) {
        // Thread A adquire trava
        owner = 'Thread A';
        rA = saldo;
        push({
          active: 'A',
          stateA: ['Na Região Crítica', 'pill-run'],
          stateB: ['Pronta', 'pill-idle'],
          instrA: `lock(trava) → READ saldo = ${rA}`,
          instrB: 'Pronta para tentar lock',
          log: `[Thread A] Adquiriu mutex (lock_guard) e leu saldo = ${rA}.`,
          logType: 'log-success'
        });

        // Nos rounds 1, 3 e 5 mostramos explicitamente B sendo barrada pelo Mutex!
        if (round === 1 || round === 3 || round === 5) {
          push({
            active: 'B',
            stateA: ['Na Região Crítica', 'pill-run'],
            stateB: ['Bloqueada no Mutex', 'pill-wait'],
            instrA: `Mantém trava (reg_A = ${rA})`,
            instrB: 'lock(trava) → BLOQUEADA (aguardando A)',
            log: `[Thread B] Tentou entrar na região crítica, mas foi bloqueada pelo mutex até Thread A liberar.`,
            logType: 'log-warn'
          });
        }

        // Thread A incrementa, grava e libera trava
        rA = rA + 1;
        saldo = rA;
        doneA++;
        owner = null;
        push({
          active: 'A',
          stateA: doneA === 5 ? ['Concluída', 'pill-done'] : ['Pronta', 'pill-idle'],
          stateB: ['Pronta', 'pill-idle'],
          instrA: `WRITE saldo = ${saldo} → unlock(trava)`,
          instrB: 'Desbloqueada para adquirir trava',
          log: `[Thread A] Gravou saldo = ${saldo} e liberou mutex automaticamente.`,
          logType: 'log-success'
        });

        // Agora Thread B entra com exclusividade
        owner = 'Thread B';
        rB = saldo;
        rB = rB + 1;
        saldo = rB;
        doneB++;
        owner = null;
        push({
          active: 'B',
          stateA: doneA === 5 ? ['Concluída', 'pill-done'] : ['Pronta', 'pill-idle'],
          stateB: doneB === 5 ? ['Concluída', 'pill-done'] : ['Na Região Crítica', 'pill-run'],
          instrA: doneA === 5 ? '5/5 incrementos concluídos' : 'Aguardando próximo ciclo',
          instrB: `lock → READ(${saldo - 1}) → WRITE(${saldo}) → unlock`,
          log: `[Thread B] Entrou com exclusividade, atualizou saldo = ${saldo} e liberou mutex.`,
          logType: 'log-success'
        });
      }
    }

    return trace;
  }

  function stopAuto() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    running = false;
    if (btnRun) btnRun.textContent = cursor >= steps.length && steps.length > 0 ? '▶ Executar Novamente' : '▶ Executar Simulação';
  }

  function updateLockUI(owner) {
    if (!lockCard || !lockStatus || !lockOwner) return;
    if (mode === 'unsafe') {
      lockCard.className = 'lock-card lock-disabled';
      lockStatus.textContent = 'DESATIVADO';
      lockOwner.textContent = 'Região crítica desprotegida';
    } else if (owner) {
      lockCard.className = 'lock-card lock-held';
      lockStatus.textContent = 'TRAVADO (' + owner + ')';
      lockOwner.textContent = 'Exclusão mútua ativa — outra thread espera';
    } else {
      lockCard.className = 'lock-card lock-free';
      lockStatus.textContent = 'DESTRAVADO (Livre)';
      lockOwner.textContent = 'Pronto para próxima thread adquirir';
    }
  }

  function applyStep(s, idx) {
    if (saldoEl) saldoEl.textContent = String(s.saldo);
    if (opsA) opsA.textContent = s.doneA + ' / 5 ops';
    if (opsB) opsB.textContent = s.doneB + ' / 5 ops';
    if (regA) regA.textContent = s.rA === null ? '—' : String(s.rA);
    if (regB) regB.textContent = s.rB === null ? '—' : String(s.rB);
    if (instrA) instrA.textContent = s.instrA;
    if (instrB) instrB.textContent = s.instrB;

    if (stateA) {
      stateA.textContent = s.stateA[0];
      stateA.className = 'status-pill ' + s.stateA[1];
    }
    if (stateB) {
      stateB.textContent = s.stateB[0];
      stateB.className = 'status-pill ' + s.stateB[1];
    }

    if (cardA) {
      cardA.className = 'mt-card' + (s.active === 'A' ? ' active-turn' : '') + (s.conflict ? ' conflict-flash' : '');
    }
    if (cardB) {
      cardB.className = 'mt-card' + (s.active === 'B' ? ' active-turn' : '');
    }

    updateLockUI(s.owner);

    if (stepCounter) stepCounter.textContent = 'Passo ' + (idx + 1) + ' / ' + steps.length;

    if (logEl) {
      if (idx === 0) logEl.innerHTML = '';
      const li = document.createElement('li');
      if (s.logType) li.className = s.logType;
      li.textContent = s.log;
      logEl.appendChild(li);
      logEl.scrollTop = logEl.scrollHeight;
    }

    // Veredito ao terminar
    if (idx === steps.length - 1 && verdictEl) {
      verdictEl.classList.remove('hidden', 'verdict-danger', 'verdict-success');
      if (s.saldo === 10) {
        verdictEl.classList.add('verdict-success');
        verdictEl.innerHTML = '✓ <strong>Região Crítica Protegida:</strong> Saldo final = <strong>10</strong> (Esperado: 10). O <code>std::mutex</code> serializou apenas a seção crítica e garantiu consistência determinística.';
      } else {
        const lost = 10 - s.saldo;
        verdictEl.classList.add('verdict-danger');
        verdictEl.innerHTML = '⚠ <strong>Condição de Corrida Detectada!</strong> Saldo final = <strong>' + s.saldo + '</strong> (Esperado: 10) — <strong>' + lost + ' incrementos perdidos</strong> por sobrescrita de registradores obsoletos. Ative o modo <em>Com Mutex</em> para corrigir!';
      }
    }
  }

  function advanceOne() {
    if (cursor >= steps.length) {
      stopAuto();
      return;
    }
    applyStep(steps[cursor], cursor);
    cursor++;
    if (cursor >= steps.length) {
      stopAuto();
    }
  }

  function resetSim() {
    stopAuto();
    steps = buildTrace(mode);
    cursor = 0;

    if (saldoEl) saldoEl.textContent = '0';
    if (opsA) opsA.textContent = '0 / 5 ops';
    if (opsB) opsB.textContent = '0 / 5 ops';
    if (regA) regA.textContent = '—';
    if (regB) regB.textContent = '—';
    if (instrA) instrA.textContent = 'Aguardando execução';
    if (instrB) instrB.textContent = 'Aguardando execução';
    if (stateA) { stateA.textContent = 'Pronta'; stateA.className = 'status-pill pill-idle'; }
    if (stateB) { stateB.textContent = 'Pronta'; stateB.className = 'status-pill pill-idle'; }
    if (cardA) cardA.className = 'mt-card';
    if (cardB) cardB.className = 'mt-card';
    if (verdictEl) verdictEl.classList.add('hidden');
    if (stepCounter) stepCounter.textContent = 'Passo 0';
    if (logEl) {
      logEl.innerHTML = '<li class="log-muted">Clique em <strong>Executar Simulação</strong> ou <strong>Próximo Passo</strong> para observar a execução ' + (mode === 'safe' ? 'protegida por Mutex.' : 'sem Mutex (Condição de Corrida).') + '</li>';
    }
    updateLockUI(null);
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mutexMode;
      modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-checked', String(active));
      });
      resetSim();
    });
  });

  if (btnRun) {
    btnRun.addEventListener('click', () => {
      if (running) {
        stopAuto();
        return;
      }
      if (cursor >= steps.length) {
        resetSim();
      }
      running = true;
      btnRun.textContent = '⏸ Pausar';
      advanceOne();
      if (cursor < steps.length) {
        timer = setInterval(advanceOne, 520);
      }
    });
  }

  if (btnStep) {
    btnStep.addEventListener('click', () => {
      stopAuto();
      if (cursor >= steps.length) {
        resetSim();
      }
      advanceOne();
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', resetSim);
  }

  resetSim();
}

/* ==========================================================================
   8. SEÇÃO 5.3 — CALCULADORA INTERATIVA DA LEI DE AMDAHL
   ========================================================================== */
function initAmdahlCalculator() {
  const sliderP = document.getElementById('slider-p');
  const sliderN = document.getElementById('slider-n');
  const outP = document.getElementById('output-p');
  const outSeq = document.getElementById('output-seq');
  const outN = document.getElementById('output-n');
  const presetBtns = Array.from(document.querySelectorAll('.preset-btn[data-p]'));

  const speedupEl = document.getElementById('amdahl-speedup');
  const limitEl = document.getElementById('amdahl-limit');
  const effEl = document.getElementById('amdahl-efficiency');
  const gustafsonEl = document.getElementById('gustafson-speedup');
  const ceilingNote = document.getElementById('chart-ceiling-note');
  const chartEl = document.getElementById('amdahl-chart');

  const tbSeq = document.getElementById('tb-seq-bar');
  const tbPar = document.getElementById('tb-par-bar');
  const tbSaved = document.getElementById('tb-saved-bar');
  const tbSummary = document.getElementById('tb-summary');

  function calcAmdahl(p, n) {
    return 1 / ((1 - p) + p / n);
  }

  function render() {
    if (!sliderP || !sliderN) return;
    const pPct = Number(sliderP.value);
    const n = Number(sliderN.value);
    const p = pPct / 100;
    const seq = 1 - p;

    sliderP.setAttribute('aria-valuenow', String(pPct));
    sliderN.setAttribute('aria-valuenow', String(n));

    const speedup = calcAmdahl(p, n);
    const maxSpeedup = seq === 0 ? Infinity : 1 / seq;
    const efficiency = (speedup / n) * 100;
    const gustafson = seq + p * n;

    if (outP) outP.textContent = pPct + '%';
    if (outSeq) outSeq.textContent = (100 - pPct) + '%';
    if (outN) outN.textContent = n + (n === 1 ? ' núcleo' : ' núcleos');

    if (speedupEl) speedupEl.textContent = speedup.toFixed(2) + '×';
    if (limitEl) limitEl.textContent = maxSpeedup === Infinity ? '∞ (Linear)' : maxSpeedup.toFixed(2) + '×';
    if (effEl) effEl.textContent = efficiency.toFixed(1) + '%';
    if (gustafsonEl) gustafsonEl.textContent = gustafson.toFixed(2) + '×';
    if (ceilingNote) {
      ceilingNote.textContent = maxSpeedup === Infinity ? 'Teto: Linear (sem parte sequencial)' : 'Teto (N → ∞): ' + maxSpeedup.toFixed(2) + '×';
    }

    // Presets ativos
    presetBtns.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.p) === pPct);
    });

    // Barra de composição do tempo de execução (1 núcleo = 100%)
    const seqTimePct = seq * 100;
    const parTimePct = (p / n) * 100;
    const totalTimePct = seqTimePct + parTimePct;
    const savedPct = Math.max(0, 100 - totalTimePct);

    if (tbSeq) {
      tbSeq.style.width = seqTimePct.toFixed(2) + '%';
      tbSeq.innerHTML = seqTimePct >= 14 ? '<span>Seq ' + Math.round(seqTimePct) + '%</span>' : '';
    }
    if (tbPar) {
      tbPar.style.width = parTimePct.toFixed(2) + '%';
      tbPar.innerHTML = parTimePct >= 14 ? '<span>Par ' + Math.round(parTimePct) + '%</span>' : '';
    }
    if (tbSaved) {
      tbSaved.style.width = savedPct.toFixed(2) + '%';
      tbSaved.innerHTML = savedPct >= 18 ? '<span>−' + Math.round(savedPct) + '% tempo</span>' : '';
    }
    if (tbSummary) {
      tbSummary.innerHTML =
        'Tempo total cai de 100% para <strong>' + totalTimePct.toFixed(1) + '%</strong> (ganho de <strong>' + speedup.toFixed(2) + '×</strong>).';
    }

    // Gráfico de barras comparativo (núcleos padrão + N selecionado)
    if (chartEl) {
      const baseCores = [1, 2, 4, 8, 16, 32, 64];
      const coresSet = new Set(baseCores);
      coresSet.add(n);
      const coresList = Array.from(coresSet).sort((a, b) => a - b);

      const scaleMax = Math.max(calcAmdahl(p, 64), maxSpeedup === Infinity ? 64 : maxSpeedup);
      chartEl.innerHTML = '';

      coresList.forEach((c) => {
        const sVal = calcAmdahl(p, c);
        const barPct = Math.min(100, (sVal / scaleMax) * 100);

        const row = document.createElement('div');
        row.className = 'chart-bar-row' + (c === n ? ' is-selected' : '');

        row.innerHTML =
          '<span class="chart-bar-label">' + c + (c === n ? 'N ★' : 'N') + '</span>' +
          '<div class="chart-bar-track"><div class="chart-bar-fill" style="width:' + barPct.toFixed(2) + '%"></div></div>' +
          '<span class="chart-bar-val">' + sVal.toFixed(2) + '×</span>';

        chartEl.appendChild(row);
      });
    }
  }

  if (sliderP) sliderP.addEventListener('input', render);
  if (sliderN) sliderN.addEventListener('input', render);

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (sliderP) {
        sliderP.value = btn.dataset.p;
        render();
      }
    });
  });

  render();
}

/* ==========================================================================
   9. SEÇÃO 6 — COPIAR CÓDIGO C++
   ========================================================================== */
function initCodeCopy(announce) {
  const btn = document.getElementById('btn-copy-code');
  const label = document.getElementById('copy-code-label');

  const RAW_CPP = `#include <iostream>
#include <thread>
#include <mutex>

// Variável global compartilhada no espaço de endereçamento do processo
int saldo = 0;

// Mutex que garante exclusão mútua ao acessar a região crítica
std::mutex trava;

void depositar(int id, int vezes) {
    for (int i = 0; i < vezes; ++i) {
        // RAII: adquire o mutex aqui e libera automaticamente ao sair do bloco { }
        std::lock_guard<std::mutex> lock(trava);
        saldo = saldo + 1; // Região crítica protegida contra Race Condition
    }
    // Trava separada para evitar intercalação de saída no std::cout
    std::lock_guard<std::mutex> logLock(trava);
    std::cout << "Thread " << id << " terminou.\\n";
}

int main() {
    // Cria e inicia duas threads concorrentes (modelo 1:1 no Linux/Windows)
    std::thread t1(depositar, 1, 10000);
    std::thread t2(depositar, 2, 10000);

    // Barreira: aguarda ambas terminarem antes de encerrar a main()
    t1.join();
    t2.join();

    // Com o mutex, o resultado determinístico é sempre exatamente 20000
    std::cout << "Saldo final: " << saldo << '\\n';
    return 0;
}`;

  if (!btn) return;

  btn.addEventListener('click', async () => {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(RAW_CPP);
        copied = true;
      }
    } catch (_) {}

    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = RAW_CPP;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch (_) {}
      document.body.removeChild(ta);
    }

    if (copied && label) {
      label.textContent = 'Copiado ✓';
      announce('Código C++ copiado para a área de transferência.');
      setTimeout(() => {
        label.textContent = 'Copiar Código';
      }, 2200);
    }
  });
}

/* ==========================================================================
   10. SEÇÃO 7 — QUIZ RELÂMPAGO (5 QUESTÕES ESTILO ENADE / POSCOMP)
   ========================================================================== */
function initQuiz(announce) {
  const QUESTIONS = [
    {
      tag: 'Arquitetura • Processo vs. Thread',
      question: 'Em um processo multithread, quais recursos são PRIVADOS (exclusivos) de cada thread e NÃO são compartilhados com as demais threads do mesmo processo?',
      options: [
        'Memória Heap, variáveis globais e descritores de arquivos abertos.',
        'Pilha de execução (Stack), registradores da CPU e Contador de Programa (PC).',
        'Segmento de código (.text), pilha (Stack) e sockets TCP abertos.',
        'Apenas o Contador de Programa (PC), pois a Stack e os registradores são globais.'
      ],
      correct: 1,
      explanation: 'Cada thread precisa de seu próprio fluxo de controle independente: por isso mantém sua própria Stack (variáveis locais e chamadas), conjunto de Registradores e Contador de Programa (PC). Código, Globais, Heap e Arquivos/Sockets são compartilhados pelo processo.'
    },
    {
      tag: 'Mapeamento • N:1 vs. 1:1 vs. M:N',
      question: 'Um servidor utiliza o modelo de threads Muitos-para-Um (N:1). Se a Thread 1 realizar uma chamada de sistema bloqueante de leitura em disco (E/S), o que ocorre com as demais threads do mesmo processo?',
      options: [
        'Continuam executando normalmente nos outros núcleos disponíveis da CPU.',
        'São automaticamente migradas pelo kernel para outra thread do kernel livre.',
        'Todas ficam bloqueadas, paralisando o processo inteiro até a conclusão da E/S.',
        'Entram imediatamente no estado Terminated por erro de sincronização.'
      ],
      correct: 2,
      explanation: 'No modelo N:1, todas as threads de usuário compartilham apenas 1 thread de kernel. Quando uma faz chamada bloqueante, o kernel bloqueia essa única KLT — travando o processo inteiro. Esse problema é resolvido nos modelos 1:1 (Linux/Windows) e M:N.'
    },
    {
      tag: 'Sincronização • Race Condition e Mutex',
      question: 'Duas threads executam saldo = saldo + 1 exatamente 10.000 vezes cada sem nenhum mecanismo de sincronização. Ao final, o programa imprime saldo = 13.482. Qual é a causa técnica desse comportamento?',
      options: [
        'Ocorreu Deadlock entre as threads, encerrando o loop antes da metade.',
        'A operação saldo = saldo + 1 não é atômica (envolve leitura, soma e escrita), permitindo intercalação e perda de atualizações (Condição de Corrida).',
        'A variável saldo foi alocada na Stack privada de cada thread e somada parcialmente.',
        'O sistema operacional descartou incrementos para economizar energia no escalonador.'
      ],
      correct: 1,
      explanation: 'Sem exclusão mútua (como std::lock_guard<std::mutex>), duas threads podem ler o mesmo valor de saldo em seus registradores privados, somar +1 e sobrescrever o valor gravado pela outra (Lost Update — Condição de Corrida).'
    },
    {
      tag: 'Problemas Clássicos • Concorrência',
      question: 'Qual opção descreve corretamente o fenômeno de Inversão de Prioridade (famoso no incidente da sonda Mars Pathfinder)?',
      options: [
        'Duas threads ficam mudando de estado continuamente sem bloquear, mas sem progredir trabalho útil.',
        'Uma thread de alta prioridade fica bloqueada esperando um recurso retido por uma thread de baixa prioridade, que por sua vez é preemptada por uma thread de prioridade média.',
        'Uma thread recém-criada recebe prioridade máxima permanente, causando exclusão mútua automática.',
        'Ocorre quando o número de threads de usuário excede o número de núcleos físicos do processador.'
      ],
      correct: 1,
      explanation: 'Na Inversão de Prioridade, uma tarefa de prioridade média atrasa indiretamente a de alta prioridade ao preemptar a de baixa prioridade que segura o Mutex. A solução clássica é a Herança de Prioridade. (A alternativa A define Livelock.)'
    },
    {
      tag: 'Desempenho • Lei de Amdahl (POSCOMP)',
      question: 'Um algoritmo possui 80% de código paralelizável (p = 0,80) e 20% estritamente sequencial. Segundo a Lei de Amdahl, qual é o speedup máximo ao executá-lo em N = 4 núcleos — e qual é o limite teórico com infinitos núcleos?',
      options: [
        'Speedup de 4,00× em 4 núcleos e limite infinito com infinitos núcleos.',
        'Speedup de 3,20× em 4 núcleos e limite de 4,00× com infinitos núcleos.',
        'Speedup de 2,50× em 4 núcleos e limite teórico de 5,00× com infinitos núcleos.',
        'Speedup de 2,00× em 4 núcleos e limite teórico de 10,00× com infinitos núcleos.'
      ],
      correct: 2,
      explanation: 'Pela Lei de Amdahl: S(4) = 1 / ((1 − 0,80) + 0,80 / 4) = 1 / (0,20 + 0,20) = 1 / 0,40 = 2,50×. Com N → ∞, o termo p/N tende a zero, restando o teto absoluto S_max = 1 / 0,20 = 5,00×.'
    }
  ];

  const LETTERS = ['A', 'B', 'C', 'D'];
  const container = document.getElementById('quiz-container');
  const progressText = document.getElementById('quiz-progress-text');
  const scoreText = document.getElementById('quiz-score-text');
  const resetBtn = document.getElementById('btn-quiz-reset');
  const retryBtn = document.getElementById('btn-quiz-retry');
  const summaryEl = document.getElementById('quiz-summary');
  const finalScoreEl = document.getElementById('quiz-final-score');
  const finalPctEl = document.getElementById('quiz-final-pct');
  const finalTitleEl = document.getElementById('quiz-final-title');
  const finalMsgEl = document.getElementById('quiz-final-msg');

  let answered = {};
  let score = 0;

  function updateHeader() {
    const count = Object.keys(answered).length;
    if (progressText) progressText.textContent = count + ' de ' + QUESTIONS.length + ' respondidas';
    if (scoreText) scoreText.textContent = 'Pontuação: ' + score + ' / ' + QUESTIONS.length;

    if (count === QUESTIONS.length && summaryEl) {
      const pct = Math.round((score / QUESTIONS.length) * 100);
      summaryEl.classList.remove('hidden');
      if (finalScoreEl) finalScoreEl.textContent = score + '/' + QUESTIONS.length;
      if (finalPctEl) finalPctEl.textContent = pct + '%';

      let title = 'Continue revisando!';
      let msg = 'Revisitando os simuladores de mapeamento, Mutex e a calculadora de Amdahl você fixa todos os conceitos rapidamente.';
      if (score === 5) {
        title = 'Excelente — Domínio Total de Multithreading!';
        msg = 'Você gabaritou as 5 questões estilo ENADE/POSCOMP. Pronto para qualquer avaliação de Sistemas Operacionais II!';
      } else if (score >= 4) {
        title = 'Ótimo desempenho!';
        msg = 'Você demonstrou forte domínio dos conceitos de threads, sincronização e desempenho paralelo.';
      } else if (score >= 3) {
        title = 'Bom progresso!';
        msg = 'Você acertou a maioria. Revise o feedback das questões erradas acima para fechar as lacunas.';
      }

      if (finalTitleEl) finalTitleEl.textContent = title;
      if (finalMsgEl) finalMsgEl.textContent = msg;
      announce('Quiz concluído. Pontuação final: ' + score + ' de ' + QUESTIONS.length + '.');
    } else if (summaryEl) {
      summaryEl.classList.add('hidden');
    }
  }

  function renderQuiz() {
    if (!container) return;
    answered = {};
    score = 0;
    container.innerHTML = '';

    QUESTIONS.forEach((q, qIdx) => {
      const card = document.createElement('article');
      card.className = 'quiz-question-card';
      card.setAttribute('aria-labelledby', 'quiz-q-' + qIdx);

      const head = document.createElement('div');
      head.className = 'quiz-q-head';
      head.innerHTML =
        '<span class="quiz-q-num">Questão ' + (qIdx + 1) + ' de ' + QUESTIONS.length + '</span>' +
        '<span class="quiz-q-tag">' + q.tag + '</span>';

      const qText = document.createElement('p');
      qText.className = 'quiz-q-text';
      qText.id = 'quiz-q-' + qIdx;
      qText.textContent = q.question;

      const optionsWrap = document.createElement('div');
      optionsWrap.className = 'quiz-options';

      const feedback = document.createElement('div');
      feedback.className = 'quiz-feedback hidden';
      feedback.setAttribute('aria-live', 'polite');

      q.options.forEach((optText, optIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option';
        btn.innerHTML =
          '<span class="opt-letter">' + LETTERS[optIdx] + '</span>' +
          '<span>' + optText + '</span>';

        btn.addEventListener('click', () => {
          if (answered[qIdx] !== undefined) return;
          answered[qIdx] = optIdx;
          const isCorrect = optIdx === q.correct;
          if (isCorrect) score++;

          const allBtns = Array.from(optionsWrap.querySelectorAll('.quiz-option'));
          allBtns.forEach((b, i) => {
            b.disabled = true;
            if (i === q.correct) b.classList.add('is-correct');
            else if (i === optIdx && !isCorrect) b.classList.add('is-wrong');
          });

          feedback.classList.remove('hidden', 'fb-correct', 'fb-wrong');
          feedback.classList.add(isCorrect ? 'fb-correct' : 'fb-wrong');
          feedback.innerHTML =
            '<strong>' + (isCorrect ? '✓ Correto! ' : '✕ Incorreto. ') + '</strong>' + q.explanation;

          announce(
            'Questão ' + (qIdx + 1) + ': ' + (isCorrect ? 'Resposta correta.' : 'Resposta incorreta.')
          );
          updateHeader();
        });

        optionsWrap.appendChild(btn);
      });

      card.appendChild(head);
      card.appendChild(qText);
      card.appendChild(optionsWrap);
      card.appendChild(feedback);
      container.appendChild(card);
    });

    updateHeader();
  }

  if (resetBtn) resetBtn.addEventListener('click', renderQuiz);
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      renderQuiz();
      const sec7 = document.getElementById('secao-7');
      if (sec7) sec7.scrollIntoView({ behavior: 'smooth' });
    });
  }

  renderQuiz();
}
