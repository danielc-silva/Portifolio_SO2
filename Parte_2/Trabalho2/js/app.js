/* ==========================================================================
   Sistemas Multithreading — Guia Interativo (Trabalho 2 de SO2)
   JavaScript puro — Simuladores visuais, Lei de Amdahl e Quiz passo a passo
   ========================================================================== */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const live = document.getElementById('a11y-live');
  function announce(text) {
    if (!live) return;
    live.textContent = '';
    requestAnimationFrame(() => {
      live.textContent = text;
    });
  }

  initA11y(announce);
  initNav();
  initXRay();

  const mappingApi = initMappingSimulator();
  initTicketSimulator();
  initRaceSimulator();
  initSimTabs(() => {
    if (mappingApi && mappingApi.redraw) mappingApi.redraw();
  });

  initAmdahl();
  initCodeCopy(announce);
  initQuiz(announce);
});

/* ==========================================================================
   1. ACESSIBILIDADE (Tema Claro/Escuro e Fonte A-/A+)
   ========================================================================== */
function initA11y(announce) {
  const html = document.documentElement;
  const btnTheme = document.getElementById('btn-theme');
  const themeSr = document.getElementById('theme-sr');
  const btnDec = document.getElementById('btn-font-dec');
  const btnReset = document.getElementById('btn-font-reset');
  const btnInc = document.getElementById('btn-font-inc');
  const fontLabel = document.getElementById('font-label');

  // Tema (padrão claro minimalista, respeitando preferência salva)
  const THEME_KEY = 'so2_t2_clean_theme';
  let savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (_) {}

  function setTheme(theme, silent) {
    const dark = theme === 'dark';
    html.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (btnTheme) {
      btnTheme.setAttribute('aria-pressed', String(dark));
      btnTheme.setAttribute('aria-label', dark ? 'Ativar modo claro' : 'Ativar modo escuro');
    }
    if (themeSr) themeSr.textContent = dark ? 'Modo escuro ativo' : 'Modo claro ativo';
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch (_) {}
    if (!silent) announce(dark ? 'Modo escuro ativado.' : 'Modo claro ativado.');
  }

  setTheme(savedTheme === 'dark' ? 'dark' : 'light', true);

  if (btnTheme) {
    btnTheme.addEventListener('click', () => {
      const curr = html.getAttribute('data-theme');
      setTheme(curr === 'dark' ? 'light' : 'dark', false);
    });
  }

  // Fonte (A- / 100% / A+)
  const FONT_KEY = 'so2_t2_clean_font';
  const STEPS = [88, 94, 100, 108, 116, 125];
  let idx = 2;

  try {
    const saved = Number(localStorage.getItem(FONT_KEY));
    const found = STEPS.indexOf(saved);
    if (found !== -1) idx = found;
  } catch (_) {}

  function applyFont(silent) {
    const pct = STEPS[idx];
    html.style.setProperty('--font-scale', pct + '%');
    if (fontLabel) fontLabel.textContent = pct + '%';
    if (btnDec) btnDec.disabled = idx === 0;
    if (btnInc) btnInc.disabled = idx === STEPS.length - 1;
    try { localStorage.setItem(FONT_KEY, String(pct)); } catch (_) {}
    if (!silent) announce('Tamanho da fonte: ' + pct + '%.');
  }

  applyFont(true);

  if (btnDec) btnDec.addEventListener('click', () => { if (idx > 0) { idx--; applyFont(false); } });
  if (btnInc) btnInc.addEventListener('click', () => { if (idx < STEPS.length - 1) { idx++; applyFont(false); } });
  if (btnReset) btnReset.addEventListener('click', () => { idx = 2; applyFont(false); });
}

/* ==========================================================================
   2. PROGRESSO DE LEITURA E SCROLL-SPY LIMPO
   ========================================================================== */
function initNav() {
  const bar = document.getElementById('reading-progress');
  const track = bar ? bar.parentElement : null;
  const links = Array.from(document.querySelectorAll('.nav-link[data-nav]'));
  const targets = links
    .map((a) => document.getElementById(a.dataset.nav))
    .filter(Boolean);

  let raf = false;

  function update() {
    const scrollY = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, Math.max(0, Math.round((scrollY / maxScroll) * 100))) : 0;

    if (bar) bar.style.width = pct + '%';
    if (track) track.setAttribute('aria-valuenow', String(pct));

    // Scroll-spy preciso
    let activeId = targets.length ? targets[0].id : '';
    for (let i = 0; i < targets.length; i++) {
      if (targets[i].getBoundingClientRect().top <= 240) {
        activeId = targets[i].id;
      }
    }
    if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 10 && targets.length) {
      activeId = targets[targets.length - 1].id;
    }

    links.forEach((a) => {
      const match = a.dataset.nav === activeId;
      a.classList.toggle('active', match);
      if (match) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });

    raf = false;
  }

  window.addEventListener('scroll', () => {
    if (!raf) {
      requestAnimationFrame(update);
      raf = true;
    }
  }, { passive: true });

  update();
}

/* ==========================================================================
   3. SEÇÃO 1 — RAIO-X PROCESSO VS. THREAD (2 COLUNAS LIMPAS)
   ========================================================================== */
function initXRay() {
  const DATA = {
    dados: {
      title: 'Dados e Variáveis Globais',
      badge: 'Exige sincronização',
      badgeClass: 'badge-warn',
      text: 'Visíveis para todas as threads ao mesmo tempo. Se duas threads alterarem a mesma variável sem trava, ocorre Condição de Corrida.'
    },
    heap: {
      title: 'Memória Heap (Alocação Dinâmica)',
      badge: 'Compartilhado via ponteiro',
      badgeClass: 'badge-warn',
      text: 'Objetos criados com new ou malloc ficam no Heap compartilhado. Permite comunicação ultrarrápida sem cópia, mas exige cuidado com escritas simultâneas.'
    },
    codigo: {
      title: 'Código do Programa (.text)',
      badge: 'Somente leitura (Seguro)',
      badgeClass: 'badge-ok',
      text: 'Guarda as instruções binárias do programa. Como é somente leitura, várias threads podem executar a mesma função ao mesmo tempo sem conflito.'
    },
    arquivos: {
      title: 'Arquivos Abertos e Sockets',
      badge: 'Compartilhado no Processo',
      badgeClass: 'badge-warn',
      text: 'A tabela de arquivos e conexões de rede pertence ao processo. Escrever no mesmo arquivo ou em std::cout ao mesmo tempo pode misturar a saída.'
    },
    stack: {
      title: 'Pilha de Execução (Stack)',
      badge: 'Privado • Sem corrida',
      badgeClass: 'badge-ok',
      text: 'Cada thread possui sua própria pilha para variáveis locais e chamadas de função — portanto, variáveis locais não interferem entre threads.'
    },
    registradores: {
      title: 'Registradores da CPU',
      badge: 'Privado • Salvo no TCB',
      badgeClass: 'badge-accent',
      text: 'Guardam valores intermediários dos cálculos de cada thread. Na troca de contexto, o SO salva e restaura esses registradores no TCB.'
    },
    pc: {
      title: 'Contador de Programa (PC)',
      badge: 'Privado • Fluxo independente',
      badgeClass: 'badge-accent',
      text: 'Aponta para a próxima instrução que aquela thread específica vai rodar, permitindo que cada thread esteja em uma linha diferente do código.'
    }
  };

  const buttons = Array.from(document.querySelectorAll('.xray-item[data-xray]'));
  const titleEl = document.getElementById('xray-title');
  const tagEl = document.getElementById('xray-tag');
  const textEl = document.getElementById('xray-text');

  function select(key) {
    const item = DATA[key];
    if (!item) return;

    buttons.forEach((btn) => {
      const active = btn.dataset.xray === key;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (titleEl) titleEl.textContent = item.title;
    if (tagEl) {
      tagEl.textContent = item.badge;
      tagEl.className = 'status-badge ' + item.badgeClass;
    }
    if (textEl) textEl.textContent = item.text;
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => select(btn.dataset.xray));
  });

  select('dados');
}

/* ==========================================================================
   4. ABAS DO LABORATÓRIO INTERATIVO
   ========================================================================== */
function initSimTabs(onMapVisible) {
  const tabs = Array.from(document.querySelectorAll('.sim-tab[data-sim-tab]'));
  const panels = {
    mutex: document.getElementById('panel-mutex'),
    cpu: document.getElementById('panel-cpu'),
    map: document.getElementById('panel-map')
  };

  function activate(key) {
    tabs.forEach((tab) => {
      const active = tab.dataset.simTab === key;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    Object.keys(panels).forEach((k) => {
      if (panels[k]) panels[k].classList.toggle('hidden', k !== key);
    });

    if (key === 'map' && typeof onMapVisible === 'function') {
      requestAnimationFrame(onMapVisible);
    }
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activate(tab.dataset.simTab));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        const next = tabs[(i + 1) % tabs.length];
        next.focus();
        activate(next.dataset.simTab);
      } else if (e.key === 'ArrowLeft') {
        const prev = tabs[(i - 1 + tabs.length) % tabs.length];
        prev.focus();
        activate(prev.dataset.simTab);
      }
    });
  });
}

/* ==========================================================================
   5. SIMULADOR A — O ÚLTIMO INGRESSO (CONDIÇÃO DE CORRIDA VS. MUTEX)
   ========================================================================== */
function initTicketSimulator() {
  const btnUnsafe = document.getElementById('btn-run-unsafe');
  const btnSafe = document.getElementById('btn-run-safe');
  const btnStep = document.getElementById('btn-ticket-step');
  const btnSpeed = document.getElementById('btn-ticket-speed');
  const btnReset = document.getElementById('btn-ticket-reset');

  const clientA = document.getElementById('client-a');
  const clientB = document.getElementById('client-b');
  const statusA = document.getElementById('status-a');
  const statusB = document.getElementById('status-b');
  const memA = document.getElementById('mem-a');
  const memB = document.getElementById('mem-b');

  const stepsA = [
    document.getElementById('a-step-1'),
    document.getElementById('a-step-2'),
    document.getElementById('a-step-3')
  ];
  const stepsB = [
    document.getElementById('b-step-1'),
    document.getElementById('b-step-2'),
    document.getElementById('b-step-3')
  ];

  const critBox = document.getElementById('critical-box');
  const gate = document.getElementById('padlock-gate');
  const lockIcon = document.getElementById('padlock-icon');
  const lockText = document.getElementById('padlock-text');
  const stockNum = document.getElementById('stock-number');
  const ticketsWrap = document.getElementById('issued-tickets');
  const narrator = document.getElementById('ticket-narrator');

  // Cenário 1: SEM MUTEX (Condição de Corrida — Estoque acaba em -1!)
  const UNSAFE_STEPS = [
    {
      stock: 1, stockClass: '',
      gateClass: 'gate-danger', icon: '🔓', lockLabel: 'Sem Mutex (Porta Aberta)',
      boxClass: '',
      aCard: 'is-active', bCard: '',
      aStatus: ['Lendo...', 'badge-accent'], bStatus: ['Pronto', 'badge-neutral'],
      aMem: '1', bMem: '—',
      aSteps: ['step-now', '', ''], bSteps: ['', '', ''],
      tickets: [],
      msg: '<strong>Passo 1/6:</strong> Sem cadeado na porta, <strong>Cliente A</strong> entra e lê <code>Estoque = 1</code>.',
      msgState: ''
    },
    {
      stock: 1, stockClass: '',
      gateClass: 'gate-danger', icon: '🔓', lockLabel: 'Sem Mutex — 2 Threads Dentro!',
      boxClass: 'box-err',
      aCard: 'is-active', bCard: 'is-active',
      aStatus: ['Pausado', 'badge-warn'], bStatus: ['Lendo...', 'badge-accent'],
      aMem: '1', bMem: '1',
      aSteps: ['step-done', '', ''], bSteps: ['step-now', '', ''],
      tickets: [],
      msg: '<strong>Passo 2/6:</strong> Antes de A salvar, <strong>Cliente B</strong> também entra e lê <code>Estoque = 1</code>!',
      msgState: 'state-warn'
    },
    {
      stock: 1, stockClass: '',
      gateClass: 'gate-danger', icon: '🔓', lockLabel: 'Sem Mutex — Conflito Iminente',
      boxClass: 'box-err',
      aCard: 'is-active', bCard: '',
      aStatus: ['Aprovado!', 'badge-accent'], bStatus: ['Leu 1...', 'badge-warn'],
      aMem: '1 → 0', bMem: '1',
      aSteps: ['step-done', 'step-now', ''], bSteps: ['step-done', '', ''],
      tickets: [],
      msg: '<strong>Passo 3/6:</strong> Cliente A verifica (<code>1 &gt; 0</code>) e aprova sua compra.',
      msgState: ''
    },
    {
      stock: 1, stockClass: '',
      gateClass: 'gate-danger', icon: '🔓', lockLabel: 'Sem Mutex — Ambos Aprovaram!',
      boxClass: 'box-err',
      aCard: '', bCard: 'is-active',
      aStatus: ['Aprovado!', 'badge-accent'], bStatus: ['Aprovado!', 'badge-accent'],
      aMem: '1 → 0', bMem: '1 → 0',
      aSteps: ['step-done', 'step-done', ''], bSteps: ['step-done', 'step-now', ''],
      tickets: [],
      msg: '<strong>Passo 4/6:</strong> Cliente B também verifica o valor antigo (<code>1 &gt; 0</code>) e aprova a compra!',
      msgState: 'state-warn'
    },
    {
      stock: 0, stockClass: '',
      gateClass: 'gate-danger', icon: '🔓', lockLabel: 'Sem Mutex (Desprotegido)',
      boxClass: 'box-err',
      aCard: 'is-ok', bCard: 'is-active',
      aStatus: ['Ingresso emitido', 'badge-ok'], bStatus: ['Salvando...', 'badge-warn'],
      aMem: '0', bMem: '1 → 0',
      aSteps: ['step-done', 'step-done', 'step-done'], bSteps: ['step-done', 'step-done', ''],
      tickets: [{ text: '🎟️ Ingresso — Cliente A', cls: 't-ok' }],
      msg: '<strong>Passo 5/6:</strong> Cliente A salva <code>Estoque = 0</code> e recebe seu ingresso.',
      msgState: ''
    },
    {
      stock: -1, stockClass: 'num-err',
      gateClass: 'gate-danger', icon: '⚠️', lockLabel: 'Erro: Condição de Corrida!',
      boxClass: 'box-err',
      aCard: 'is-err', bCard: 'is-err',
      aStatus: ['Venda Duplicada!', 'badge-err'], bStatus: ['Venda Duplicada!', 'badge-err'],
      aMem: '0', bMem: '-1',
      aSteps: ['step-done', 'step-done', 'step-err'], bSteps: ['step-done', 'step-done', 'step-err'],
      tickets: [
        { text: '🎟️ Ingresso — Cliente A', cls: 't-err' },
        { text: '🎟️ Ingresso — Cliente B', cls: 't-err' }
      ],
      msg: '<strong>VENDA DUPLICADA (ERRO!):</strong> Cliente B também descontou do estoque, deixando <code>-1</code> — duas pessoas compraram o mesmo único ingresso!',
      msgState: 'state-err'
    }
  ];

  // Cenário 2: COM MUTEX (Exclusão Mútua — Estoque 0, Cliente B recebe Esgotado)
  const SAFE_STEPS = [
    {
      stock: 1, stockClass: '',
      gateClass: 'gate-locked', icon: '🔒', lockLabel: 'Mutex Travado por Cliente A',
      boxClass: 'box-locked',
      aCard: 'is-active', bCard: '',
      aStatus: ['Trancou Mutex', 'badge-accent'], bStatus: ['Pronto', 'badge-neutral'],
      aMem: '—', bMem: '—',
      aSteps: ['', '', ''], bSteps: ['', '', ''],
      tickets: [],
      msg: '<strong>Passo 1/7:</strong> <strong>Cliente A</strong> entra na Região Crítica e <strong>fecha o cadeado 🔒</strong> (<code>mutex.lock()</code>).',
      msgState: ''
    },
    {
      stock: 1, stockClass: '',
      gateClass: 'gate-locked', icon: '🔒', lockLabel: 'Mutex Travado por Cliente A',
      boxClass: 'box-locked',
      aCard: 'is-active', bCard: 'is-waiting',
      aStatus: ['Lendo...', 'badge-accent'], bStatus: ['Aguardando...', 'badge-warn'],
      aMem: '1', bMem: '—',
      aSteps: ['step-now', '', ''], bSteps: ['step-wait', '', ''],
      tickets: [],
      msg: '<strong>Passo 2/7:</strong> Cliente A lê <code>1</code>. <strong>Cliente B tenta entrar, bate no cadeado 🔒</strong> e aguarda na fila.',
      msgState: 'state-warn'
    },
    {
      stock: 1, stockClass: '',
      gateClass: 'gate-locked', icon: '🔒', lockLabel: 'Mutex Travado por Cliente A',
      boxClass: 'box-locked',
      aCard: 'is-active', bCard: 'is-waiting',
      aStatus: ['Aprovado!', 'badge-accent'], bStatus: ['Na fila 🔒', 'badge-warn'],
      aMem: '1 → 0', bMem: '—',
      aSteps: ['step-done', 'step-now', ''], bSteps: ['step-wait', '', ''],
      tickets: [],
      msg: '<strong>Passo 3/7:</strong> Com exclusividade garantida, Cliente A verifica (<code>1 &gt; 0</code>) e aprova a compra.',
      msgState: ''
    },
    {
      stock: 0, stockClass: 'num-ok',
      gateClass: 'gate-safe-free', icon: '🔓', lockLabel: 'Mutex Aberto (Livre)',
      boxClass: 'box-ok',
      aCard: 'is-ok', bCard: 'is-waiting',
      aStatus: ['Comprou ✓', 'badge-ok'], bStatus: ['Liberado!', 'badge-accent'],
      aMem: '0', bMem: '—',
      aSteps: ['step-done', 'step-done', 'step-done'], bSteps: ['', '', ''],
      tickets: [{ text: '🎟️ Ingresso — Cliente A', cls: 't-ok' }],
      msg: '<strong>Passo 4/7:</strong> Cliente A salva <code>Estoque = 0</code>, recebe o ingresso e <strong>abre o cadeado 🔓</strong>.',
      msgState: 'state-ok'
    },
    {
      stock: 0, stockClass: 'num-ok',
      gateClass: 'gate-locked', icon: '🔒', lockLabel: 'Mutex Travado por Cliente B',
      boxClass: 'box-locked',
      aCard: 'is-ok', bCard: 'is-active',
      aStatus: ['Comprou ✓', 'badge-ok'], bStatus: ['Lendo...', 'badge-accent'],
      aMem: '0', bMem: '0',
      aSteps: ['step-done', 'step-done', 'step-done'], bSteps: ['step-now', '', ''],
      tickets: [{ text: '🎟️ Ingresso — Cliente A', cls: 't-ok' }],
      msg: '<strong>Passo 5/7:</strong> Agora é a vez do <strong>Cliente B</strong>: fecha o cadeado 🔒 e lê o valor atualizado <code>Estoque = 0</code>.',
      msgState: ''
    },
    {
      stock: 0, stockClass: 'num-ok',
      gateClass: 'gate-locked', icon: '🔒', lockLabel: 'Mutex Travado por Cliente B',
      boxClass: 'box-locked',
      aCard: 'is-ok', bCard: 'is-active',
      aStatus: ['Comprou ✓', 'badge-ok'], bStatus: ['Sem estoque', 'badge-neutral'],
      aMem: '0', bMem: '0 (Esgotado)',
      aSteps: ['step-done', 'step-done', 'step-done'], bSteps: ['step-done', 'step-now', ''],
      tickets: [{ text: '🎟️ Ingresso — Cliente A', cls: 't-ok' }],
      msg: '<strong>Passo 6/7:</strong> Cliente B verifica (<code>0 == 0</code>), vê que acabou e cancela a compra.',
      msgState: ''
    },
    {
      stock: 0, stockClass: 'num-ok',
      gateClass: 'gate-safe-free', icon: '🔓', lockLabel: 'Mutex Aberto — Tudo Certo!',
      boxClass: 'box-ok',
      aCard: 'is-ok', bCard: 'is-ok',
      aStatus: ['Comprou ✓', 'badge-ok'], bStatus: ['Esgotado (Correto!)', 'badge-ok'],
      aMem: '0', bMem: '0 (Esgotado)',
      aSteps: ['step-done', 'step-done', 'step-done'], bSteps: ['step-done', 'step-done', 'step-done'],
      tickets: [
        { text: '🎟️ Ingresso — Cliente A', cls: 't-ok' },
        { text: '🚫 Cliente B: Esgotado', cls: 't-neutral' }
      ],
      msg: '<strong>EXCLUSÃO MÚTUA CORRETA!</strong> O Mutex evitou a venda duplicada: 1 ingresso vendido para A, estoque em <code>0</code> e aviso de esgotado para B.',
      msgState: 'state-ok'
    }
  ];

  let activeMode = 'unsafe';
  let cursor = 0;
  let timer = null;
  let slowMode = true; // Lenta por padrão para ser super fácil acompanhar

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function paintStep(st) {
    if (stockNum) {
      stockNum.textContent = String(st.stock);
      stockNum.className = 'stock-number mono ' + st.stockClass;
    }
    if (critBox) critBox.className = 'critical-box ' + st.boxClass;
    if (gate) gate.className = 'padlock-gate ' + st.gateClass;
    if (lockIcon) lockIcon.textContent = st.icon;
    if (lockText) lockText.textContent = st.lockLabel;

    if (clientA) clientA.className = 'client-card ' + st.aCard;
    if (clientB) clientB.className = 'client-card ' + st.bCard;

    if (statusA) {
      statusA.textContent = st.aStatus[0];
      statusA.className = 'status-badge ' + st.aStatus[1];
    }
    if (statusB) {
      statusB.textContent = st.bStatus[0];
      statusB.className = 'status-badge ' + st.bStatus[1];
    }

    if (memA) memA.textContent = st.aMem;
    if (memB) memB.textContent = st.bMem;

    stepsA.forEach((el, i) => {
      if (el) el.className = 'step-item ' + (st.aSteps[i] || '');
    });
    stepsB.forEach((el, i) => {
      if (el) el.className = 'step-item ' + (st.bSteps[i] || '');
    });

    if (ticketsWrap) {
      if (!st.tickets.length) {
        ticketsWrap.innerHTML = '<span class="ticket-placeholder">Nenhum ingresso emitido ainda</span>';
      } else {
        ticketsWrap.innerHTML = st.tickets
          .map((t) => '<span class="ticket-chip ' + t.cls + '">' + t.text + '</span>')
          .join('');
      }
    }

    if (narrator) {
      narrator.className = 'narrator-banner ' + st.msgState;
      narrator.innerHTML = st.msg;
    }
  }

  function resetAll() {
    stopTimer();
    cursor = 0;
    paintStep({
      stock: 1, stockClass: '',
      gateClass: 'gate-open', icon: '🔓', lockLabel: 'Porta Aberta (Pronto)',
      boxClass: '',
      aCard: '', bCard: '',
      aStatus: ['Pronto', 'badge-neutral'], bStatus: ['Pronto', 'badge-neutral'],
      aMem: '—', bMem: '—',
      aSteps: ['', '', ''], bSteps: ['', '', ''],
      tickets: [],
      msg: 'Escolha <strong>Rodar SEM Mutex</strong> ou <strong>Rodar COM Mutex</strong> para iniciar a simulação de compra do último ingresso.',
      msgState: ''
    });
  }

  function getSequence() {
    return activeMode === 'safe' ? SAFE_STEPS : UNSAFE_STEPS;
  }

  function stepOnce() {
    const seq = getSequence();
    if (cursor >= seq.length) {
      stopTimer();
      return;
    }
    paintStep(seq[cursor]);
    cursor++;
    if (cursor >= seq.length) {
      stopTimer();
    }
  }

  function runMode(mode) {
    activeMode = mode;
    resetAll();
    const delay = slowMode ? 1200 : 620;
    stepOnce();
    timer = setInterval(stepOnce, delay);
  }

  if (btnUnsafe) btnUnsafe.addEventListener('click', () => runMode('unsafe'));
  if (btnSafe) btnSafe.addEventListener('click', () => runMode('safe'));

  if (btnStep) {
    btnStep.addEventListener('click', () => {
      stopTimer();
      const seq = getSequence();
      if (cursor >= seq.length) {
        cursor = 0;
      }
      stepOnce();
    });
  }

  if (btnSpeed) {
    btnSpeed.addEventListener('click', () => {
      slowMode = !slowMode;
      btnSpeed.textContent = slowMode ? 'Vel: Lenta' : 'Vel: Normal';
      btnSpeed.setAttribute('aria-pressed', String(!slowMode));
      if (timer) {
        stopTimer();
        timer = setInterval(stepOnce, slowMode ? 1200 : 620);
      }
    });
  }

  if (btnReset) btnReset.addEventListener('click', resetAll);

  resetAll();
}

/* ==========================================================================
   6. SIMULADOR B — PISTA DE CPU (1 NÚCLEO VS. 3 NÚCLEOS)
   ========================================================================== */
function initRaceSimulator() {
  const modeBtns = Array.from(document.querySelectorAll('.mode-btn[data-cores]'));
  const playBtn = document.getElementById('btn-race-play');
  const resetBtn = document.getElementById('btn-race-reset');
  const timerEl = document.getElementById('race-timer');
  const descEl = document.getElementById('race-mode-desc');
  const rec1 = document.getElementById('record-1core');
  const rec3 = document.getElementById('record-3core');
  const timelineEl = document.getElementById('race-timeline');
  const narrator = document.getElementById('race-narrator');

  const lanes = [1, 2, 3].map((n) => ({
    card: document.getElementById('lane-' + n),
    state: document.getElementById('lane-state-' + n),
    fill: document.getElementById('lane-fill-' + n),
    pct: document.getElementById('lane-pct-' + n)
  }));

  const WORK_PER_TASK = 10; // Cada tarefa = 10 fatias de 0.2s (= 2.0s rodando)
  const SLICE_SECONDS = 0.2;

  let cores = 1;
  let elapsed = 0;
  let tick = 0;
  let prog = [0, 0, 0];
  let timer = null;
  let running = false;

  function renderLanes(activeIndices) {
    lanes.forEach((ln, i) => {
      const done = prog[i] >= WORK_PER_TASK;
      const active = activeIndices.includes(i);
      const pct = Math.round((prog[i] / WORK_PER_TASK) * 100);

      if (ln.fill) ln.fill.style.width = pct + '%';
      if (ln.pct) ln.pct.textContent = done ? '100%' : pct + '%';

      if (ln.card) {
        ln.card.classList.toggle('is-running', active && !done);
        ln.card.classList.toggle('is-done', done);
      }

      if (ln.state) {
        if (done) {
          ln.state.textContent = '✓ Concluída';
        } else if (active) {
          ln.state.textContent = cores === 1 ? '● Rodando (Core 0)' : '● Rodando (Core ' + i + ')';
        } else {
          ln.state.textContent = tick > 0 ? '⏸ Aguardando vez' : 'Pronta';
        }
      }
    });
  }

  function setPlayLabel(isPlaying) {
    running = isPlaying;
    if (playBtn) playBtn.textContent = isPlaying ? '⏸ Pausar' : '▶ Iniciar';
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    setPlayLabel(false);
  }

  function reset() {
    stop();
    elapsed = 0;
    tick = 0;
    prog = [0, 0, 0];

    if (timerEl) timerEl.textContent = '0.0s';
    if (descEl) {
      descEl.textContent = cores === 1 ? '1 tarefa por vez (intercalação)' : '3 tarefas ao mesmo tempo (paralelismo)';
      descEl.className = 'status-badge ' + (cores === 1 ? 'badge-warn' : 'badge-ok');
    }
    if (timelineEl) timelineEl.innerHTML = '';
    if (narrator) {
      narrator.className = 'narrator-banner';
      narrator.innerHTML = cores === 1
        ? 'Em <strong>1 Núcleo</strong>, apenas uma tarefa acende por vez enquanto as outras aguardam (concorrência). Clique em <strong>Iniciar</strong>.'
        : 'Em <strong>3 Núcleos</strong>, T1, T2 e T3 rodam simultaneamente no mesmo instante físico (paralelismo). Clique em <strong>Iniciar</strong>.';
    }
    renderLanes([]);
  }

  function step() {
    const allDone = prog.every((p) => p >= WORK_PER_TASK);
    if (allDone) {
      stop();
      return;
    }

    let activeIndices = [];
    if (cores === 1) {
      const target = tick % 3;
      prog[target] = Math.min(WORK_PER_TASK, prog[target] + 1);
      activeIndices = [target];

      if (timelineEl) {
        const chip = document.createElement('span');
        chip.className = 'gantt-chip c-t' + (target + 1);
        chip.textContent = 'T' + (target + 1);
        timelineEl.appendChild(chip);
        timelineEl.scrollLeft = timelineEl.scrollWidth;
      }
    } else {
      activeIndices = [0, 1, 2];
      prog = prog.map((p) => Math.min(WORK_PER_TASK, p + 1));

      if (timelineEl) {
        const chip = document.createElement('span');
        chip.className = 'gantt-chip c-all';
        chip.textContent = 'T1+T2+T3';
        timelineEl.appendChild(chip);
        timelineEl.scrollLeft = timelineEl.scrollWidth;
      }
    }

    tick++;
    elapsed = tick * SLICE_SECONDS;
    if (timerEl) timerEl.textContent = elapsed.toFixed(1) + 's';

    const finishedNow = prog.every((p) => p >= WORK_PER_TASK);
    renderLanes(finishedNow ? [] : activeIndices);

    if (finishedNow) {
      stop();
      if (cores === 1) {
        if (rec1) rec1.classList.remove('hidden');
        if (narrator) {
          narrator.className = 'narrator-banner state-warn';
          narrator.innerHTML = '<strong>Concluído em 6.0s (Concorrência):</strong> o único núcleo intercalou fatias curtas entre T1, T2 e T3. Agora teste <strong>3 Núcleos</strong>!';
        }
      } else {
        if (rec3) rec3.classList.remove('hidden');
        if (narrator) {
          narrator.className = 'narrator-banner state-ok';
          narrator.innerHTML = '<strong>Concluído em 2.0s (Paralelismo Real):</strong> 3× mais rápido porque os 3 núcleos executaram T1, T2 e T3 ao mesmo tempo!';
        }
      }
    }
  }

  function start() {
    if (prog.every((p) => p >= WORK_PER_TASK)) {
      reset();
    }
    setPlayLabel(true);
    step();
    if (!prog.every((p) => p >= WORK_PER_TASK)) {
      timer = setInterval(step, 200);
    }
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      cores = Number(btn.dataset.cores);
      modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-checked', String(active));
      });
      reset();
    });
  });

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (running) stop();
      else start();
    });
  }

  if (resetBtn) resetBtn.addEventListener('click', reset);

  reset();
}

/* ==========================================================================
   7. SIMULADOR C — MODELOS N:1 VS. 1:1 COM BLOQUEIO DE E/S
   ========================================================================== */
function initMappingSimulator() {
  const modeBtns = Array.from(document.querySelectorAll('.mode-btn[data-map]'));
  const ioBtn = document.getElementById('btn-io-sim');
  const userRow = document.getElementById('map-user-row');
  const kernelRow = document.getElementById('map-kernel-row');
  const svg = document.getElementById('map-svg');
  const narrator = document.getElementById('map-narrator');

  let model = 'n1';
  let blocked = false;

  function makeOrb(title, statusText, cls) {
    const div = document.createElement('div');
    div.className = 'thread-orb ' + cls;
    div.innerHTML = '<strong>' + title + '</strong><span class="orb-state">' + statusText + '</span>';
    return div;
  }

  function drawConnectors() {
    if (!svg || !userRow || !kernelRow) return;
    const svgRect = svg.getBoundingClientRect();
    if (!svgRect.width) return;

    const uEls = Array.from(userRow.children);
    const kEls = Array.from(kernelRow.children);
    const w = svgRect.width;
    const h = svgRect.height || 84;

    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.innerHTML = '';

    uEls.forEach((uEl, i) => {
      const kIdx = model === 'n1' ? 0 : i;
      const kEl = kEls[kIdx];
      if (!kEl) return;

      const uR = uEl.getBoundingClientRect();
      const kR = kEl.getBoundingClientRect();
      const x1 = uR.left + uR.width / 2 - svgRect.left;
      const y1 = 2;
      const x2 = kR.left + kR.width / 2 - svgRect.left;
      const y2 = h - 2;
      const midY = h * 0.52;

      let lineClass = 'c-ok';
      if (blocked) {
        if (model === 'n1') {
          lineClass = i === 0 ? 'c-err' : 'c-warn';
        } else {
          lineClass = i === 0 ? 'c-err' : 'c-ok';
        }
      }

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${x1.toFixed(1)} ${y1} C ${x1.toFixed(1)} ${midY}, ${x2.toFixed(1)} ${midY}, ${x2.toFixed(1)} ${y2}`);
      path.setAttribute('class', 'conn-path ' + lineClass);
      svg.appendChild(path);
    });
  }

  function render() {
    if (!userRow || !kernelRow) return;
    userRow.innerHTML = '';
    kernelRow.innerHTML = '';

    if (model === 'n1') {
      if (!blocked) {
        userRow.appendChild(makeOrb('Thread 1', '▶️ Rodando', 'orb-run'));
        userRow.appendChild(makeOrb('Thread 2', '▶️ Pronta', 'orb-run'));
        userRow.appendChild(makeOrb('Thread 3', '▶️ Pronta', 'orb-run'));
        kernelRow.appendChild(makeOrb('Kernel Thread 1', '▶️ Ativa (1 Núcleo)', 'orb-run'));
      } else {
        userRow.appendChild(makeOrb('Thread 1', '⏸️ Esperando disco', 'orb-blocked'));
        userRow.appendChild(makeOrb('Thread 2', '⏸️ Congelada', 'orb-frozen'));
        userRow.appendChild(makeOrb('Thread 3', '⏸️ Congelada', 'orb-frozen'));
        kernelRow.appendChild(makeOrb('Kernel Thread 1', '⏸️ Bloqueada em E/S', 'orb-blocked'));
      }
    } else {
      if (!blocked) {
        userRow.appendChild(makeOrb('Thread 1', '▶️ Rodando', 'orb-run'));
        userRow.appendChild(makeOrb('Thread 2', '▶️ Rodando', 'orb-run'));
        userRow.appendChild(makeOrb('Thread 3', '▶️ Rodando', 'orb-run'));
        kernelRow.appendChild(makeOrb('KLT 1 (Core 0)', '▶️ Rodando', 'orb-run'));
        kernelRow.appendChild(makeOrb('KLT 2 (Core 1)', '▶️ Rodando', 'orb-run'));
        kernelRow.appendChild(makeOrb('KLT 3 (Core 2)', '▶️ Rodando', 'orb-run'));
      } else {
        userRow.appendChild(makeOrb('Thread 1', '⏸️ Esperando disco', 'orb-blocked'));
        userRow.appendChild(makeOrb('Thread 2', '▶️ Rodando', 'orb-run'));
        userRow.appendChild(makeOrb('Thread 3', '▶️ Rodando', 'orb-run'));
        kernelRow.appendChild(makeOrb('KLT 1 (Core 0)', '⏸️ Pausada (E/S)', 'orb-blocked'));
        kernelRow.appendChild(makeOrb('KLT 2 (Core 1)', '▶️ Rodando', 'orb-run'));
        kernelRow.appendChild(makeOrb('KLT 3 (Core 2)', '▶️ Rodando', 'orb-run'));
      }
    }

    if (ioBtn) {
      if (blocked) {
        ioBtn.textContent = '▶ Concluir E/S e retomar';
        ioBtn.className = 'btn btn-ok-soft';
      } else {
        ioBtn.textContent = 'Simular Thread 1 esperando disco (E/S)';
        ioBtn.className = 'btn btn-danger-soft';
      }
    }

    if (narrator) {
      if (!blocked) {
        narrator.className = 'narrator-banner';
        narrator.innerHTML = model === 'n1'
          ? 'No modelo <strong>N:1</strong>, as 3 threads do programa dividem 1 única thread do kernel. Teste simular uma leitura de disco na Thread 1.'
          : 'No modelo <strong>1:1</strong> (Linux/Windows), cada thread de usuário tem sua própria thread no kernel. Teste simular a leitura de disco.';
      } else if (model === 'n1') {
        narrator.className = 'narrator-banner state-err';
        narrator.innerHTML = '<strong>⏸️ Processo inteiro travado:</strong> a Thread 1 bloqueou a única thread do kernel, congelando Thread 2 e Thread 3 até o disco responder.';
      } else {
        narrator.className = 'narrator-banner state-ok';
        narrator.innerHTML = '<strong>▶️ Sistema responsivo:</strong> apenas a Thread 1 pausou aguardando o disco; Thread 2 e Thread 3 continuam rodando normalmente em outros núcleos!';
      }
    }

    requestAnimationFrame(drawConnectors);
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      model = btn.dataset.map;
      blocked = false;
      modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-checked', String(active));
      });
      render();
    });
  });

  if (ioBtn) {
    ioBtn.addEventListener('click', () => {
      blocked = !blocked;
      render();
    });
  }

  window.addEventListener('resize', drawConnectors);
  render();

  return { redraw: drawConnectors };
}

/* ==========================================================================
   8. SEÇÃO 3 — LEI DE AMDAHL (COMPACTA)
   ========================================================================== */
function initAmdahl() {
  const sliderP = document.getElementById('slider-p');
  const sliderN = document.getElementById('slider-n');
  const valP = document.getElementById('val-p');
  const valSeq = document.getElementById('val-seq');
  const valN = document.getElementById('val-n');
  const speedupEl = document.getElementById('amdahl-speedup');
  const ceilingEl = document.getElementById('amdahl-ceiling');
  const gustafsonEl = document.getElementById('gustafson-val');

  const nLabel = document.getElementById('abar-n-label');
  const barBase = document.getElementById('abar-base');
  const barCurr = document.getElementById('abar-curr');
  const barMax = document.getElementById('abar-max');
  const currVal = document.getElementById('abar-curr-val');
  const maxVal = document.getElementById('abar-max-val');

  function update() {
    if (!sliderP || !sliderN) return;
    const pPct = Number(sliderP.value);
    const n = Number(sliderN.value);
    const p = pPct / 100;
    const s = 1 - p;

    const speedup = 1 / (s + p / n);
    const limit = s === 0 ? Infinity : 1 / s;
    const gustafson = s + p * n;

    if (valP) valP.textContent = pPct + '%';
    if (valSeq) valSeq.textContent = (100 - pPct) + '%';
    if (valN) valN.textContent = n + (n === 1 ? ' núcleo' : ' núcleos');
    if (nLabel) nLabel.textContent = n + (n === 1 ? ' núcleo' : ' núcleos');

    if (speedupEl) speedupEl.textContent = speedup.toFixed(2) + '×';
    if (ceilingEl) ceilingEl.textContent = limit === Infinity ? '∞ (Linear)' : limit.toFixed(2) + '×';
    if (gustafsonEl) gustafsonEl.textContent = gustafson.toFixed(2) + '×';

    if (currVal) currVal.textContent = speedup.toFixed(2) + '×';
    if (maxVal) maxVal.textContent = limit === Infinity ? '∞' : limit.toFixed(2) + '×';

    const refMax = limit === Infinity ? Math.max(n, 16) : Math.max(limit, 1);
    if (barBase) barBase.style.width = Math.min(100, (1 / refMax) * 100).toFixed(1) + '%';
    if (barCurr) barCurr.style.width = Math.min(100, (speedup / refMax) * 100).toFixed(1) + '%';
    if (barMax) barMax.style.width = '100%';
  }

  if (sliderP) sliderP.addEventListener('input', update);
  if (sliderN) sliderN.addEventListener('input', update);
  update();
}

/* ==========================================================================
   9. SEÇÃO 4 — COPIAR CÓDIGO C++
   ========================================================================== */
function initCodeCopy(announce) {
  const btn = document.getElementById('btn-copy');
  if (!btn) return;

  const CODE = `#include <iostream>
#include <thread>
#include <mutex>

int saldo = 0;         // Recurso compartilhado entre as threads
std::mutex trava;      // Cadeado (Mutex) para a região crítica

void depositar(int vezes) {
    for (int i = 0; i < vezes; ++i) {
        // Fecha o cadeado aqui e abre automaticamente ao sair do { }
        std::lock_guard<std::mutex> lock(trava);
        saldo = saldo + 1;
    }
}

int main() {
    std::thread t1(depositar, 10000);
    std::thread t2(depositar, 10000);

    t1.join();  // Aguarda T1 terminar
    t2.join();  // Aguarda T2 terminar

    // Resultado sempre exato: 20000
    std::cout << "Saldo final: " << saldo << '\\n';
    return 0;
}`;

  btn.addEventListener('click', async () => {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(CODE);
        ok = true;
      }
    } catch (_) {}

    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = CODE;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
    }

    if (ok) {
      btn.textContent = 'Copiado ✓';
      announce('Código C++ copiado.');
      setTimeout(() => { btn.textContent = 'Copiar código'; }, 2000);
    }
  });
}

/* ==========================================================================
   10. SEÇÃO 5 — QUIZ RELÂMPAGO (1 PERGUNTA POR VEZ)
   ========================================================================== */
function initQuiz(announce) {
  const QUESTIONS = [
    {
      topic: 'Processo vs. Thread',
      q: 'Quais recursos são PRIVADOS de cada thread dentro de um mesmo processo?',
      opts: [
        'Heap, variáveis globais e arquivos abertos.',
        'Pilha (Stack), registradores da CPU e Contador de Programa (PC).',
        'Código (.text), Heap e sockets de rede.',
        'Apenas o Contador de Programa (PC).'
      ],
      correct: 1,
      exp: 'Cada thread tem sua própria Stack (variáveis locais), Registradores e PC. Código, Globais, Heap e Arquivos são compartilhados pelo processo.'
    },
    {
      topic: 'Concorrência vs. Paralelismo',
      q: 'Qual afirmação diferencia corretamente concorrência de paralelismo?',
      opts: [
        'Concorrência só existe em CPUs multicore; paralelismo funciona em 1 núcleo.',
        'Concorrência intercala fatias de tempo mesmo em 1 núcleo; paralelismo executa tarefas no mesmo instante físico em múltiplos núcleos.',
        'Os dois termos são sinônimos perfeitos em Sistemas Operacionais.',
        'Paralelismo dispensa o uso de sincronização em variáveis globais.'
      ],
      correct: 1,
      exp: 'Em 1 núcleo há concorrência (intercalação / time slicing). O paralelismo real exige vários núcleos executando instruções simultaneamente.'
    },
    {
      topic: 'Modelos N:1 vs. 1:1',
      q: 'No modelo Muitos-para-Um (N:1), o que acontece quando a Thread 1 faz uma chamada bloqueante de leitura em disco (E/S)?',
      opts: [
        'Apenas a Thread 1 pausa; as demais seguem rodando em outros núcleos.',
        'O kernel cria automaticamente novas threads de kernel para as demais.',
        'A única thread de kernel bloqueia e o processo inteiro congela até a E/S terminar.',
        'O programa entra em Deadlock permanente.'
      ],
      correct: 2,
      exp: 'No N:1 todas as threads de usuário dependem de 1 única KLT. Bloquear essa KLT congela todo o processo — problema resolvido no modelo 1:1.'
    },
    {
      topic: 'Condição de Corrida e Mutex',
      q: 'No cenário "O Último Ingresso" (Estoque = 1), por que duas threads sem Mutex conseguem vender 2 ingressos?',
      opts: [
        'Porque a variável de estoque fica isolada na Stack privada de cada thread.',
        'Porque ler, verificar e salvar não formam uma operação atômica: ambas leem 1 antes da primeira salvar 0.',
        'Porque o compilador C++ ignora subtrações quando há mais de uma thread.',
        'Porque o sistema operacional bloqueia o estoque apenas no modelo N:1.'
      ],
      correct: 1,
      exp: 'Sem Mutex protegendo a Região Crítica, as duas threads leem Estoque = 1 e aprovam a compra antes da atualização, causando Condição de Corrida.'
    },
    {
      topic: 'Lei de Amdahl (POSCOMP)',
      q: 'Um programa tem 80% de código paralelizável (p = 0,8) e 20% sequencial. Em 4 núcleos, qual é o speedup máximo e qual é o teto com infinitos núcleos?',
      opts: [
        '4,00× em 4 núcleos e teto infinito.',
        '3,20× em 4 núcleos e teto de 4,00×.',
        '2,50× em 4 núcleos e teto de 5,00×.',
        '2,00× em 4 núcleos e teto de 10,00×.'
      ],
      correct: 2,
      exp: 'S(4) = 1 / (0,2 + 0,8/4) = 1 / 0,4 = 2,50×. Com N → ∞, o teto absoluto é 1 / (1 − p) = 1 / 0,2 = 5,00×.'
    }
  ];

  const KEYS = ['A', 'B', 'C', 'D'];
  const stepLabel = document.getElementById('quiz-step-label');
  const scoreLabel = document.getElementById('quiz-score-label');
  const barFill = document.getElementById('quiz-bar-fill');
  const activeView = document.getElementById('quiz-active-view');
  const resultView = document.getElementById('quiz-result-view');
  const topicEl = document.getElementById('quiz-topic');
  const questionEl = document.getElementById('quiz-question');
  const optionsEl = document.getElementById('quiz-options');
  const feedbackEl = document.getElementById('quiz-feedback');
  const btnNext = document.getElementById('btn-quiz-next');
  const btnRestart = document.getElementById('btn-quiz-restart');
  const resultScore = document.getElementById('result-score');
  const resultTitle = document.getElementById('result-title');
  const resultDesc = document.getElementById('result-desc');

  let current = 0;
  let score = 0;
  let locked = false;

  function renderQuestion() {
    locked = false;
    const item = QUESTIONS[current];

    if (activeView) activeView.classList.remove('hidden');
    if (resultView) resultView.classList.add('hidden');
    if (stepLabel) stepLabel.textContent = 'Questão ' + (current + 1) + ' de ' + QUESTIONS.length;
    if (scoreLabel) scoreLabel.textContent = 'Acertos: ' + score;
    if (barFill) barFill.style.width = (((current + 1) / QUESTIONS.length) * 100) + '%';

    if (topicEl) topicEl.textContent = item.topic;
    if (questionEl) questionEl.textContent = item.q;
    if (feedbackEl) feedbackEl.classList.add('hidden');
    if (btnNext) {
      btnNext.classList.add('hidden');
      btnNext.textContent = current === QUESTIONS.length - 1 ? 'Ver resultado →' : 'Próxima questão →';
    }

    if (optionsEl) {
      optionsEl.innerHTML = '';
      item.opts.forEach((text, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-opt';
        btn.innerHTML = '<span class="opt-key">' + KEYS[i] + '</span><span>' + text + '</span>';

        btn.addEventListener('click', () => {
          if (locked) return;
          locked = true;
          const isRight = i === item.correct;
          if (isRight) score++;

          Array.from(optionsEl.children).forEach((el, idx) => {
            el.disabled = true;
            if (idx === item.correct) el.classList.add('is-correct');
            else if (idx === i && !isRight) el.classList.add('is-wrong');
          });

          if (scoreLabel) scoreLabel.textContent = 'Acertos: ' + score;
          if (feedbackEl) {
            feedbackEl.className = 'quiz-feedback ' + (isRight ? 'fb-ok' : 'fb-err');
            feedbackEl.innerHTML = '<strong>' + (isRight ? '✓ Correto! ' : '✕ Incorreto. ') + '</strong>' + item.exp;
          }
          if (btnNext) btnNext.classList.remove('hidden');

          announce(isRight ? 'Resposta correta.' : 'Resposta incorreta.');
        });

        optionsEl.appendChild(btn);
      });
    }
  }

  function showResult() {
    if (activeView) activeView.classList.add('hidden');
    if (resultView) resultView.classList.remove('hidden');
    if (stepLabel) stepLabel.textContent = 'Concluído';
    if (barFill) barFill.style.width = '100%';
    if (resultScore) resultScore.textContent = score + ' / ' + QUESTIONS.length;

    let title = 'Continue praticando!';
    let desc = 'Teste os simuladores de Mutex, CPU e N:1 vs. 1:1 mais uma vez e refaça o quiz.';
    if (score === 5) {
      title = 'Perfeito — 100% de aproveitamento!';
      desc = 'Você domina concorrência, paralelismo, exclusão mútua, modelos de threads e Lei de Amdahl.';
    } else if (score >= 4) {
      title = 'Ótimo resultado!';
      desc = 'Excelente domínio dos fundamentos de Sistemas Multithreading.';
    } else if (score >= 3) {
      title = 'Bom progresso!';
      desc = 'Você acertou a maioria das questões. Vale revisar os pontos que errou nos simuladores acima.';
    }

    if (resultTitle) resultTitle.textContent = title;
    if (resultDesc) resultDesc.textContent = desc;
    announce('Quiz concluído. Pontuação: ' + score + ' de ' + QUESTIONS.length + '.');
  }

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      if (current < QUESTIONS.length - 1) {
        current++;
        renderQuestion();
      } else {
        showResult();
      }
    });
  }

  if (btnRestart) {
    btnRestart.addEventListener('click', () => {
      current = 0;
      score = 0;
      renderQuestion();
    });
  }

  renderQuestion();
}
