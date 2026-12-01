/* ==========================================================================
   MINI-JOGO 1 (AULA 6) — Thread Guardian
   Simulador visual de Mutex / Race Condition / Deadlock + Mapeamento N:1, 1:1, M:N
   ========================================================================== */

window.KernelOps = window.KernelOps || {};
window.KernelOps.Games = window.KernelOps.Games || {};

window.KernelOps.Games.aula6 = (function () {
  const TOTAL_ROUNDS = 8;

  const ROUNDS = [
    {
      type: 'sim',
      phase: 'FASE 1 • SIMULADOR DE REGIÃO CRÍTICA',
      prompt: 'Proteja a variável compartilhada saldo contra Condição de Corrida (2 Threads)',
      hint: 'Clique em "Iniciar Simulação". Trave o Mutex quando T1 alcançar a Região Crítica e libere-o assim que T1 terminar (antes do Watchdog de Deadlock estourar).',
      initialSaldo: 1000,
      deposit: 100,
      watchdogSec: 6.0,
      threads: [
        { id: 'T1', label: 'T1 (+100)', speed: 12.5, delay: 0.0, stack: '0x7FA1' },
        { id: 'T2', label: 'T2 (+100)', speed: 12.2, delay: 1.15, stack: '0x7FB8' }
      ],
      successExplanation:
        'Excelente sincronização! O <code>Mutex</code> garantiu exclusão mútua na região crítica (<code>saldo = saldo + 100</code>), colocando T2 em estado <code>BLOCKED</code> até o <code>unlock()</code>. Em C++, <code>lock_guard&lt;mutex&gt;</code> automatiza essa liberação ao sair do escopo.',
      raceExplanation:
        '<strong>Condição de Corrida (Race Condition)!</strong> Duas threads leram e escreveram na variável compartilhada <code>saldo</code> ao mesmo tempo sem Mutex, causando perda de atualização (Lost Update). Sempre trave o Mutex antes da segunda thread entrar na região crítica!',
      deadlockExplanation:
        '<strong>Deadlock / Trava Presa!</strong> O Mutex permaneceu bloqueado depois que a thread concluiu a região crítica, impedindo as demais threads em <code>BLOCKED</code> de avançarem. Liberar a trava imediatamente (ou usar <code>lock_guard</code>) evita impasse.'
    },
    {
      type: 'sim',
      phase: 'FASE 1 • SIMULADOR DE ALTA CONCORRÊNCIA',
      prompt: 'Coordene 3 threads concorrentes disputando saldo sem Race Condition nem Deadlock',
      hint: 'Trave o Mutex para proteger T1 (bloqueando T2), libere após T1 sair e trave novamente para proteger T2 enquanto T3 se aproxima!',
      initialSaldo: 500,
      deposit: 100,
      watchdogSec: 6.0,
      threads: [
        { id: 'T1', label: 'T1 (+100)', speed: 13.5, delay: 0.0, stack: '0x8A10' },
        { id: 'T2', label: 'T2 (+100)', speed: 13.2, delay: 1.2, stack: '0x8B20' },
        { id: 'T3', label: 'T3 (+100)', speed: 13.0, delay: 4.5, stack: '0x8C30' }
      ],
      successExplanation:
        'Mestre da Exclusão Mútua! Todas as 3 threads executaram a região crítica em sequência segura, preservando <code>saldo = 800</code> sem colisões e sem deixar threads presas em espera infinita.',
      raceExplanation:
        '<strong>Condição de Corrida!</strong> Pelo menos duas das três threads acessaram <code>saldo</code> simultaneamente sem trava ativa. Como threads dividem o mesmo <code>heap</code> e variáveis globais, o acesso concorrente com escrita corrompe os dados.',
      deadlockExplanation:
        '<strong>Deadlock detectado pelo Watchdog!</strong> Uma trava não liberada mantém as threads seguintes eternamente em <code>BLOCKED</code>. Na Aula 6, vimos que até cancelamento assíncrono de threads é perigoso justamente por deixar travas presas!'
    },
    {
      type: 'deadlock_quiz',
      phase: 'FASE 2 • DEFESA CONTRA DEADLOCK',
      prompt: 'T1 segurou mutex_saldo e pediu mutex_log. T2 segurou mutex_log e pediu mutex_saldo. O sistema travou!',
      hint: 'Analise o impasse circular entre as duas threads e escolha a correção correta de arquitetura.',
      code:
        '<span class="cm">// T1 executa: lock(mutex_saldo) → espera mutex_log</span>\n' +
        '<span class="cm">// T2 executa: lock(mutex_log)   → espera mutex_saldo</span>\n' +
        '<span class="kw">lock_guard</span>&lt;<span class="fn">mutex</span>&gt; l1(mutex_saldo); <span class="cm">// ordem consistente evita ciclo!</span>',
      options: [
        {
          id: 'order',
          title: 'Impor ordem global de travas (ambas travam mutex_saldo antes de mutex_log)',
          desc: 'Elimina a espera circular que gera Deadlock.',
          correct: true
        },
        {
          id: 'spin',
          title: 'Trocar os Mutexes por Spinlocks mantendo a mesma ordem cruzada',
          desc: 'Usar espera ocupada no lugar de bloqueio.',
          correct: false
        },
        {
          id: 'async',
          title: 'Usar cancelamento assíncrono para encerrar T1 imediatamente',
          desc: 'Forçar encerramento brusco sem esperar pontos seguros.',
          correct: false
        }
      ],
      explanation:
        'O <strong>Deadlock</strong> ocorre por espera circular quando T1 e T2 adquirem travas em ordens opostas. Padronizar a ordem de aquisição quebra o ciclo. Spinlocks na mesma ordem apenas queimam CPU em deadlock, e cancelamento assíncrono pode deixar travas presas para sempre.'
    },
    {
      type: 'quiz',
      phase: 'FASE 2 • ANATOMIA DE THREADS VS. PROCESSOS',
      prompt: 'Qual conjunto de recursos pertence EXCLUSIVAMENTE (privado) a cada thread dentro de um mesmo processo?',
      hint: 'Lembre-se do que diferencia threads ("processos leves") de processos isolados.',
      options: [
        {
          id: 'private_ok',
          title: 'Pilha de execução (Stack), Contador de Programa (PC) e Registradores',
          desc: 'Cada fluxo mantém suas variáveis locais e ponto de execução próprio.',
          correct: true
        },
        {
          id: 'heap_globals',
          title: 'Memória Heap, Variáveis Globais e Código do Programa',
          desc: 'Espaço de endereçamento inteiro do processo.',
          correct: false
        },
        {
          id: 'fds_sockets',
          title: 'Arquivos abertos (File Descriptors) e Sockets de rede',
          desc: 'Recursos do SO alocados ao processo.',
          correct: false
        }
      ],
      explanation:
        'Threads de um mesmo processo <strong>compartilham</strong> espaço de endereçamento (código, variáveis globais e <code>heap</code>), arquivos abertos e sockets. O que cada thread tem <strong>só dela</strong> é: <code>Stack</code> (variáveis locais), <code>PC</code> (Contador de Programa) e registradores da CPU.'
    },
    {
      type: 'mapping',
      phase: 'FASE 3 • DESAFIO DE MAPEAMENTO DE THREADS',
      prompt: 'Uma única thread do aplicativo faz uma leitura bloqueante de disco (E/S) e o processo inteiro congela, sem aproveitar os 8 núcleos da CPU.',
      hint: 'Qual modelo de mapeamento ULT → KLT apresenta exatamente esse comportamento?',
      correctModel: 'N:1',
      explanation:
        'No modelo <strong>Muitos-para-Um (N:1)</strong>, várias threads de usuário (ULT) são gerenciadas por biblioteca sobre 1 única thread de kernel (KLT). A troca de contexto é rápida, mas se 1 thread bloqueia em E/S, o processo inteiro trava e não há paralelismo multicore.'
    },
    {
      type: 'mapping',
      phase: 'FASE 3 • DESAFIO DE MAPEAMENTO DE THREADS',
      prompt: 'Modelo padrão adotado pelo Linux e Windows: garante bloqueio isolado e paralelismo real em múltiplos núcleos, ao custo de maior overhead de criação no kernel.',
      hint: 'Identifique o mapeamento padrão dos sistemas operacionais modernos.',
      correctModel: '1:1',
      explanation:
        'No modelo <strong>Um-para-Um (1:1)</strong>, cada thread de usuário corresponde diretamente a 1 thread do kernel (KLT). Ele entrega paralelismo real em CPUs multicore e bloqueio isolado, embora criar muitas threads custe mais recursos no kernel.'
    },
    {
      type: 'mapping',
      phase: 'FASE 3 • DESAFIO DE MAPEAMENTO DE THREADS',
      prompt: 'O runtime multiplexa M threads de usuário em um pool menor de N threads de kernel (M ≥ N), equilibrando eficiência com paralelismo, porém com implementação bem mais complexa.',
      hint: 'Qual modelo combina flexibilidade de espaço de usuário com múltiplas KLTs?',
      correctModel: 'M:N',
      explanation:
        'O modelo <strong>Muitos-para-Muitos (M:N)</strong> multiplexa M threads de usuário em N threads de kernel (<code>M >= N</code>). Evita que um bloqueio pare o processo todo e aproveita múltiplos núcleos sem criar 1 KLT para cada ULT, mas é o mais complexo de implementar.'
    },
    {
      type: 'quiz',
      phase: 'FASE 4 • CONCORRÊNCIA, PARALELISMO & THREAD POOL',
      prompt: 'Um servidor web de alto tráfego está estourando a memória ao criar uma nova thread para cada requisição. Qual arquitetura resolve isso, e qual a diferença entre concorrência e paralelismo?',
      hint: 'Combine o recurso prático da Aula 6.4 com a definição da Aula 6.2.',
      options: [
        {
          id: 'pool_ok',
          title: 'Usar Thread Pool (conjunto fixo pegando tarefas de uma fila); Concorrência intercala (até 1 núcleo) e Paralelismo roda simultaneamente (multicore)',
          desc: 'Controla o consumo de memória e distingue corretamente time slicing de execução simultânea.',
          correct: true
        },
        {
          id: 'tls_wrong',
          title: 'Usar apenas TLS (Thread Local Storage); Concorrência e Paralelismo são sinônimos que exigem multicore',
          desc: 'TLS limita a criação de threads automaticamente.',
          correct: false
        },
        {
          id: 'sem_wrong',
          title: 'Criar processos separados com IPC; Concorrência exige 2 CPUs e Paralelismo roda em 1 núcleo',
          desc: 'Inverte os conceitos de processos leves e paralelismo.',
          correct: false
        }
      ],
      explanation:
        'A <strong>Thread Pool</strong> mantém um conjunto fixo de threads prontas consumindo tarefas de uma fila, evitando estourar memória em picos de tráfego. E atenção para a prova: <strong>Concorrência</strong> é intercalar tarefas (<em>time slicing</em>, funciona em 1 núcleo); <strong>Paralelismo</strong> é executar no mesmo instante físico (exige multicore)!'
    }
  ];

  function renderMappingSVG(highlightModel) {
    let lines = '';
    if (highlightModel === 'N:1') {
      lines =
        '<line x1="90" y1="42" x2="260" y2="112" stroke="#10b981" stroke-width="3" />' +
        '<line x1="205" y1="42" x2="260" y2="112" stroke="#10b981" stroke-width="3" />' +
        '<line x1="320" y1="42" x2="260" y2="112" stroke="#10b981" stroke-width="3" />' +
        '<line x1="435" y1="42" x2="260" y2="112" stroke="#10b981" stroke-width="3" />';
    } else if (highlightModel === '1:1') {
      lines =
        '<line x1="90" y1="42" x2="90" y2="112" stroke="#38bdf8" stroke-width="3" />' +
        '<line x1="205" y1="42" x2="205" y2="112" stroke="#38bdf8" stroke-width="3" />' +
        '<line x1="320" y1="42" x2="320" y2="112" stroke="#38bdf8" stroke-width="3" />' +
        '<line x1="435" y1="42" x2="435" y2="112" stroke="#38bdf8" stroke-width="3" />';
    } else if (highlightModel === 'M:N') {
      lines =
        '<line x1="90" y1="42" x2="170" y2="112" stroke="#a78bfa" stroke-width="3" />' +
        '<line x1="205" y1="42" x2="170" y2="112" stroke="#a78bfa" stroke-width="3" />' +
        '<line x1="205" y1="42" x2="355" y2="112" stroke="#a78bfa" stroke-width="2.5" stroke-dasharray="5 4" />' +
        '<line x1="320" y1="42" x2="355" y2="112" stroke="#a78bfa" stroke-width="3" />' +
        '<line x1="435" y1="42" x2="355" y2="112" stroke="#a78bfa" stroke-width="3" />';
    } else {
      lines =
        '<text x="262" y="84" text-anchor="middle" fill="#64748b" font-family="JetBrains Mono, monospace" font-size="13">[ Escolha o modelo ULT → KLT abaixo ]</text>';
    }

    const kltNodes =
      highlightModel === 'N:1'
        ? '<rect x="210" y="112" width="100" height="30" rx="7" fill="#0f172a" stroke="#10b981" stroke-width="2"/><text x="260" y="131" text-anchor="middle" fill="#34d399" font-family="JetBrains Mono, monospace" font-size="11">1 KLT</text>'
        : highlightModel === 'M:N'
        ? '<rect x="125" y="112" width="90" height="30" rx="7" fill="#0f172a" stroke="#a78bfa" stroke-width="2"/><text x="170" y="131" text-anchor="middle" fill="#c4b5fd" font-family="JetBrains Mono, monospace" font-size="11">KLT 1</text>' +
          '<rect x="310" y="112" width="90" height="30" rx="7" fill="#0f172a" stroke="#a78bfa" stroke-width="2"/><text x="355" y="131" text-anchor="middle" fill="#c4b5fd" font-family="JetBrains Mono, monospace" font-size="11">KLT 2</text>'
        : '<rect x="50" y="112" width="80" height="30" rx="7" fill="#0f172a" stroke="#38bdf8" stroke-width="1.8"/><text x="90" y="131" text-anchor="middle" fill="#38bdf8" font-family="JetBrains Mono, monospace" font-size="11">KLT 1</text>' +
          '<rect x="165" y="112" width="80" height="30" rx="7" fill="#0f172a" stroke="#38bdf8" stroke-width="1.8"/><text x="205" y="131" text-anchor="middle" fill="#38bdf8" font-family="JetBrains Mono, monospace" font-size="11">KLT 2</text>' +
          '<rect x="280" y="112" width="80" height="30" rx="7" fill="#0f172a" stroke="#38bdf8" stroke-width="1.8"/><text x="320" y="131" text-anchor="middle" fill="#38bdf8" font-family="JetBrains Mono, monospace" font-size="11">KLT 3</text>' +
          '<rect x="395" y="112" width="80" height="30" rx="7" fill="#0f172a" stroke="#38bdf8" stroke-width="1.8"/><text x="435" y="131" text-anchor="middle" fill="#38bdf8" font-family="JetBrains Mono, monospace" font-size="11">KLT 4</text>';

    return (
      '<svg class="mapping-svg" viewBox="0 0 525 152" role="img" aria-label="Diagrama de mapeamento de threads">' +
      '<text x="8" y="28" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="10">USER</text>' +
      '<text x="8" y="131" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="10">KERN</text>' +
      '<line x1="48" y1="78" x2="510" y2="78" stroke="rgba(148,163,184,0.22)" stroke-dasharray="4 4"/>' +
      lines +
      '<rect x="55" y="12" width="70" height="30" rx="7" fill="#1e293b" stroke="#64748b"/><text x="90" y="31" text-anchor="middle" fill="#f1f5f9" font-family="JetBrains Mono, monospace" font-size="11">ULT 1</text>' +
      '<rect x="170" y="12" width="70" height="30" rx="7" fill="#1e293b" stroke="#64748b"/><text x="205" y="31" text-anchor="middle" fill="#f1f5f9" font-family="JetBrains Mono, monospace" font-size="11">ULT 2</text>' +
      '<rect x="285" y="12" width="70" height="30" rx="7" fill="#1e293b" stroke="#64748b"/><text x="320" y="31" text-anchor="middle" fill="#f1f5f9" font-family="JetBrains Mono, monospace" font-size="11">ULT 3</text>' +
      '<rect x="400" y="12" width="70" height="30" rx="7" fill="#1e293b" stroke="#64748b"/><text x="435" y="31" text-anchor="middle" fill="#f1f5f9" font-family="JetBrains Mono, monospace" font-size="11">ULT 4</text>' +
      kltNodes +
      '</svg>'
    );
  }

  return {
    create: function (container, api) {
      let roundIdx = 0;
      let hits = 0;
      let score = 0;
      let rafId = null;
      let keyHandler = null;
      let destroyed = false;

      function stopSim() {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (keyHandler) {
          window.removeEventListener('keydown', keyHandler);
          keyHandler = null;
        }
      }

      function nextRound() {
        stopSim();
        if (destroyed) return;
        roundIdx += 1;
        if (roundIdx >= TOTAL_ROUNDS) {
          api.finishMission({ hits: hits, total: TOTAL_ROUNDS, score: score });
        } else {
          renderRound();
        }
      }

      function renderRound() {
        stopSim();
        api.setRound(roundIdx + 1, TOTAL_ROUNDS);
        const r = ROUNDS[roundIdx];

        if (r.type === 'sim') {
          renderSimRound(r);
        } else if (r.type === 'mapping') {
          renderMappingRound(r);
        } else {
          renderQuizRound(r);
        }
      }

      function renderSimRound(r) {
        const CS_START = 56;
        const CS_END = 82;
        const FINISH_X = 93;
        const expectedFinal = r.initialSaldo + r.deposit * r.threads.length;

        const sim = {
          started: false,
          finished: false,
          elapsed: 0,
          saldo: r.initialSaldo,
          mutexLocked: false,
          mutexOwner: null,
          waitingRelease: false,
          watchdogElapsed: 0,
          threads: r.threads.map(function (t) {
            return {
              id: t.id,
              label: t.label,
              speed: t.speed,
              delay: t.delay,
              stack: t.stack,
              x: 10,
              state: 'READY',
              credited: false
            };
          })
        };

        const tracksHtml = sim.threads
          .map(function (t) {
            return (
              '<div class="tg-track-row" data-tid="' + t.id + '">' +
              '  <div class="tg-thread-meta">' +
              '    <div><span class="tg-thread-id">' + t.id + '</span> <span class="tg-private-tag">Stack:' + t.stack + ' • PC privado</span></div>' +
              '    <span class="tg-state-pill READY" id="pill-' + t.id + '">READY</span>' +
              '  </div>' +
              '  <div class="tg-lane">' +
              '    <div class="tg-zone-critical"></div>' +
              '    <span class="tg-zone-label">REGIÃO CRÍTICA (saldo)</span>' +
              '    <div class="tg-runner" id="runner-' + t.id + '" style="left: 10%">' + t.label + '</div>' +
              '  </div>' +
              '</div>'
            );
          })
          .join('');

        container.innerHTML =
          '<div class="stage-intro-bar">' +
          '  <div>' +
          '    <span class="stage-phase-tag">' + r.phase + '</span>' +
          '    <div class="stage-prompt">' + r.prompt + '</div>' +
          '    <p class="stage-hint">' + r.hint + '</p>' +
          '  </div>' +
          '</div>' +
          '<div class="tg-arena">' +
          '  <div class="tg-tracks-panel">' +
          '    <div class="panel-mini-title"><span>THREADS DO PROCESSO (EXECUÇÃO CONCORRENTE)</span><span>HEAP COMPARTILHADO →</span></div>' +
          tracksHtml +
          '  </div>' +
          '  <div class="tg-vault-panel">' +
          '    <div class="panel-mini-title"><span>MEMÓRIA COMPARTILHADA</span><span>C++ MUTEX</span></div>' +
          '    <div class="vault-readout">' +
          '      <div class="vault-var">int saldo (Global / Heap)</div>' +
          '      <div id="tg-saldo-val" class="vault-value">' + r.initialSaldo + '</div>' +
          '      <div class="vault-expected">Esperado ao fim: <strong>' + expectedFinal + '</strong></div>' +
          '    </div>' +
          '    <div id="tg-mutex-card" class="mutex-status-card">' +
          '      <div id="tg-mutex-text" class="mutex-state-text">🔓 MUTEX LIVRE</div>' +
          '      <div id="tg-mutex-owner" class="vault-expected">Nenhuma thread travou a região crítica</div>' +
          '      <div class="watchdog-bar-wrap">' +
          '        <div class="watchdog-label"><span>DEADLOCK WATCHDOG</span><span id="tg-wd-pct">OK</span></div>' +
          '        <div class="progress-track progress-track-sm"><div id="tg-wd-bar" class="progress-fill" style="width: 0%; background: var(--rose);"></div></div>' +
          '      </div>' +
          '    </div>' +
          '  </div>' +
          '</div>' +
          '<div class="tg-controls">' +
          '  <div id="tg-cue" class="tg-action-cue">Clique em "Iniciar Simulação" quando estiver pronto.</div>' +
          '  <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">' +
          '    <button id="btn-tg-start" class="btn btn-primary btn-lg">▶ Iniciar Simulação</button>' +
          '    <button id="btn-tg-mutex" class="btn btn-cyan btn-lg hidden">🔒 TRAVAR MUTEX (Espaço)</button>' +
          '  </div>' +
          '</div>';

        const btnStart = container.querySelector('#btn-tg-start');
        const btnMutex = container.querySelector('#btn-tg-mutex');
        const cueEl = container.querySelector('#tg-cue');
        const saldoEl = container.querySelector('#tg-saldo-val');
        const mutexCard = container.querySelector('#tg-mutex-card');
        const mutexText = container.querySelector('#tg-mutex-text');
        const mutexOwnerEl = container.querySelector('#tg-mutex-owner');
        const wdBar = container.querySelector('#tg-wd-bar');
        const wdPct = container.querySelector('#tg-wd-pct');

        function syncVisuals() {
          sim.threads.forEach(function (t) {
            const runner = container.querySelector('#runner-' + t.id);
            const pill = container.querySelector('#pill-' + t.id);
            if (!runner || !pill) return;
            runner.style.left = t.x + '%';
            runner.className = 'tg-runner';
            if (t.state === 'CRITICAL') runner.classList.add('in-cs');
            else if (t.state === 'BLOCKED') runner.classList.add('is-blocked');
            else if (t.state === 'CRASH') runner.classList.add('is-crash');
            pill.className = 'tg-state-pill ' + t.state;
            pill.textContent = t.state;
          });

          saldoEl.textContent = sim.saldo;

          if (sim.mutexLocked) {
            mutexCard.className = 'mutex-status-card ' + (sim.waitingRelease ? 'danger' : 'locked');
            mutexText.textContent = '🔒 MUTEX TRAVADO';
            mutexOwnerEl.textContent = sim.mutexOwner
              ? 'Dono atual: ' + sim.mutexOwner + (sim.waitingRelease ? ' (aguardando unlock!)' : ' (na região crítica)')
              : 'Armado para a próxima thread que entrar';
            btnMutex.textContent = '🔓 LIBERAR MUTEX (Espaço)';
            btnMutex.className = 'btn btn-amber btn-lg';
          } else {
            mutexCard.className = 'mutex-status-card';
            mutexText.textContent = '🔓 MUTEX LIVRE';
            mutexOwnerEl.textContent = 'Região crítica desprotegida';
            btnMutex.textContent = '🔒 TRAVAR MUTEX (Espaço)';
            btnMutex.className = 'btn btn-cyan btn-lg';
          }

          const wdRatio = Math.min(100, (sim.watchdogElapsed / r.watchdogSec) * 100);
          wdBar.style.width = wdRatio + '%';
          wdPct.textContent = sim.waitingRelease ? Math.max(0, r.watchdogSec - sim.watchdogElapsed).toFixed(1) + 's' : 'OK';
        }

        function endSim(outcome) {
          if (sim.finished) return;
          sim.finished = true;
          stopSim();
          btnMutex.disabled = true;

          if (outcome === 'win') {
            hits += 1;
            const pts = 160;
            score += pts;
            cueEl.textContent = '✅ Região crítica protegida com sucesso! Saldo íntegro: ' + sim.saldo;
            api.reportResult({
              correct: true,
              points: pts,
              title: 'Região Crítica Protegida! (Saldo = ' + sim.saldo + ')',
              explanation: r.successExplanation,
              onNext: nextRound
            });
          } else if (outcome === 'race') {
            sim.saldo = expectedFinal - r.deposit; // Lost update visual!
            saldoEl.classList.add('corrupted');
            sim.threads.forEach(function (t) {
              if (t.state === 'CRITICAL') t.state = 'CRASH';
            });
            syncVisuals();
            cueEl.textContent = '💥 COLISÃO! Condição de Corrida corrompeu saldo para ' + sim.saldo + '!';
            api.reportResult({
              correct: false,
              points: 0,
              title: 'Condição de Corrida! (Lost Update)',
              explanation: r.raceExplanation,
              onNext: nextRound
            });
          } else {
            sim.threads.forEach(function (t) {
              if (t.state === 'BLOCKED' || t.id === sim.mutexOwner) t.state = 'CRASH';
            });
            syncVisuals();
            cueEl.textContent = '⛔ DEADLOCK! O Mutex não foi liberado a tempo.';
            api.reportResult({
              correct: false,
              points: 0,
              title: 'Deadlock Detectado pelo Watchdog!',
              explanation: r.deadlockExplanation,
              onNext: nextRound
            });
          }
        }

        function toggleMutex() {
          if (!sim.started || sim.finished) return;
          if (!sim.mutexLocked) {
            sim.mutexLocked = true;
            api.audio.lock();
            // If exactly one thread is already inside CS without owner, assign ownership to it
            const inside = sim.threads.filter(function (t) {
              return t.state === 'CRITICAL';
            });
            if (inside.length === 1) {
              sim.mutexOwner = inside[0].id;
            }
          } else {
            // Unlocking!
            api.audio.unlock();
            const owner = sim.threads.find(function (t) {
              return t.id === sim.mutexOwner;
            });
            sim.mutexLocked = false;
            sim.mutexOwner = null;
            sim.waitingRelease = false;
            sim.watchdogElapsed = 0;

            if (owner && owner.credited && owner.x >= CS_END - 0.5) {
              owner.state = 'DONE';
              owner.x = CS_END + 2;
            }

            // Wake up first blocked thread into CS; any other queued threads step back to approach fairly
            const blockedList = sim.threads.filter(function (t) {
              return t.state === 'BLOCKED';
            });
            if (blockedList.length > 0) {
              blockedList[0].state = 'CRITICAL';
              blockedList[0].x = CS_START + 0.5;
              for (let bi = 1; bi < blockedList.length; bi++) {
                blockedList[bi].state = 'RUNNING';
                blockedList[bi].x = CS_START - 16 - (bi - 1) * 8;
              }
            }
          }
          syncVisuals();
        }

        function startLoop() {
          if (sim.started) return;
          sim.started = true;
          api.audio.click();
          btnStart.classList.add('hidden');
          btnMutex.classList.remove('hidden');
          cueEl.textContent = '👀 Observe as threads! Trave o Mutex quando T1 entrar na zona amarela.';

          let lastTs = performance.now();

          function tick(now) {
            if (sim.finished || destroyed) return;
            const dt = Math.min(0.05, (now - lastTs) / 1000);
            lastTs = now;
            sim.elapsed += dt;

            sim.threads.forEach(function (t) {
              if (t.state === 'DONE' || t.state === 'CRASH') {
                if (t.state === 'DONE' && t.x < FINISH_X) {
                  t.x = Math.min(FINISH_X, t.x + t.speed * 1.4 * dt);
                }
                return;
              }

              if (sim.elapsed < t.delay) {
                t.state = 'READY';
                return;
              }

              if (t.state === 'READY') {
                t.state = 'RUNNING';
              }

              if (t.state === 'RUNNING') {
                t.x += t.speed * dt;
                if (t.x >= CS_START) {
                  if (sim.mutexLocked) {
                    if (sim.mutexOwner === null) {
                      sim.mutexOwner = t.id;
                      t.state = 'CRITICAL';
                    } else if (sim.mutexOwner !== t.id) {
                      t.x = CS_START - 2.5;
                      t.state = 'BLOCKED';
                    }
                  } else {
                    t.state = 'CRITICAL';
                  }
                }
              } else if (t.state === 'BLOCKED') {
                // Waits until mutex is unlocked (handled in toggleMutex) or free
                if (!sim.mutexLocked) {
                  t.state = 'CRITICAL';
                  t.x = CS_START + 0.5;
                }
              } else if (t.state === 'CRITICAL') {
                if (t.x < CS_END) {
                  t.x += t.speed * 0.72 * dt;
                  if (t.x >= CS_END) {
                    t.x = CS_END;
                    if (!t.credited) {
                      t.credited = true;
                      sim.saldo += r.deposit;
                    }
                    if (sim.mutexLocked && sim.mutexOwner === t.id) {
                      sim.waitingRelease = true;
                      cueEl.textContent = '⚡ ' + t.id + ' gravou saldo = ' + sim.saldo + '! Clique em LIBERAR MUTEX agora!';
                    } else {
                      t.state = 'DONE';
                    }
                  }
                }
              }
            });

            // Check Race Condition: 2+ threads simultaneously inside CRITICAL
            const inCS = sim.threads.filter(function (t) {
              return t.state === 'CRITICAL';
            });
            if (inCS.length >= 2) {
              endSim('race');
              return;
            }

            // Helpful dynamic cue
            const approaching = sim.threads.some(function (t) {
              return t.state === 'RUNNING' && t.x > 36 && t.x < CS_START;
            });
            const anyBlocked = sim.threads.some(function (t) {
              return t.state === 'BLOCKED';
            });
            if (sim.waitingRelease) {
              sim.watchdogElapsed += dt;
              if (sim.watchdogElapsed >= r.watchdogSec) {
                endSim('deadlock');
                return;
              }
            } else if (sim.mutexLocked && sim.mutexOwner === null && anyBlocked) {
              sim.watchdogElapsed += dt;
              if (sim.watchdogElapsed >= r.watchdogSec) {
                endSim('deadlock');
                return;
              }
            } else if (!sim.mutexLocked && (inCS.length === 1 || approaching)) {
              cueEl.textContent = '⚠️ Thread chegando na Região Crítica! Clique em 🔒 TRAVAR MUTEX!';
            } else if (sim.mutexLocked && sim.mutexOwner && !sim.waitingRelease) {
              cueEl.textContent = '🛡️ Mutex ativo! ' + sim.mutexOwner + ' operando com exclusão mútua...';
            }

            syncVisuals();

            // Check Win: all threads DONE and saldo matches
            const allDone = sim.threads.every(function (t) {
              return t.state === 'DONE' && t.x >= FINISH_X - 1;
            });
            if (allDone) {
              endSim('win');
              return;
            }

            rafId = requestAnimationFrame(tick);
          }

          rafId = requestAnimationFrame(tick);
        }

        btnStart.addEventListener('click', startLoop);
        btnMutex.addEventListener('click', toggleMutex);

        keyHandler = function (e) {
          if (e.code === 'Space' && sim.started && !sim.finished) {
            e.preventDefault();
            toggleMutex();
          } else if (e.code === 'Enter' && !sim.started && !sim.finished) {
            e.preventDefault();
            startLoop();
          }
        };
        window.addEventListener('keydown', keyHandler);
      }

      function renderMappingRound(r) {
        const models = [
          {
            id: 'N:1',
            title: 'Muitos-para-Um (N:1)',
            desc: 'Várias threads de usuário (ULT) sobre 1 única thread de kernel (KLT).'
          },
          {
            id: '1:1',
            title: 'Um-para-Um (1:1)',
            desc: 'Cada ULT mapeada diretamente para 1 KLT dedicada no sistema operacional.'
          },
          {
            id: 'M:N',
            title: 'Muitos-para-Muitos (M:N)',
            desc: 'Multiplexa M threads de usuário em N threads de kernel (M ≥ N).'
          }
        ];

        container.innerHTML =
          '<div class="stage-intro-bar">' +
          '  <div>' +
          '    <span class="stage-phase-tag">' + r.phase + '</span>' +
          '    <div class="stage-prompt">' + r.prompt + '</div>' +
          '    <p class="stage-hint">' + r.hint + '</p>' +
          '  </div>' +
          '</div>' +
          '<div id="tg-map-viz" class="mapping-diagram">' + renderMappingSVG(null) + '</div>' +
          '<div class="choice-grid">' +
          models
            .map(function (m) {
              return (
                '<button class="choice-btn" data-model="' + m.id + '">' +
                '  <strong><span class="badge">' + m.id + '</span> ' + m.title + '</strong>' +
                '  <small>' + m.desc + '</small>' +
                '</button>'
              );
            })
            .join('') +
          '</div>';

        const buttons = container.querySelectorAll('.choice-btn');
        const viz = container.querySelector('#tg-map-viz');
        let answered = false;

        buttons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (answered) return;
            answered = true;
            const chosen = btn.getAttribute('data-model');
            const isOk = chosen === r.correctModel;

            viz.innerHTML = renderMappingSVG(r.correctModel);
            buttons.forEach(function (b) {
              b.disabled = true;
              const mid = b.getAttribute('data-model');
              if (mid === r.correctModel) b.classList.add('correct');
              else if (mid === chosen && !isOk) b.classList.add('wrong');
            });

            if (isOk) {
              hits += 1;
              score += 120;
            }
            api.reportResult({
              correct: isOk,
              points: isOk ? 120 : 0,
              title: isOk ? 'Mapeamento ' + r.correctModel + ' Correto!' : 'Resposta Esperada: Modelo ' + r.correctModel,
              explanation: r.explanation,
              onNext: nextRound
            });
          });
        });
      }

      function renderQuizRound(r) {
        const codeBlock = r.code ? '<pre class="code-snippet">' + r.code + '</pre>' : '';

        container.innerHTML =
          '<div class="stage-intro-bar">' +
          '  <div>' +
          '    <span class="stage-phase-tag">' + r.phase + '</span>' +
          '    <div class="stage-prompt">' + r.prompt + '</div>' +
          '    <p class="stage-hint">' + r.hint + '</p>' +
          '  </div>' +
          '</div>' +
          codeBlock +
          '<div class="choice-grid">' +
          r.options
            .map(function (opt) {
              return (
                '<button class="choice-btn" data-id="' + opt.id + '">' +
                '  <strong>' + opt.title + '</strong>' +
                '  <small>' + opt.desc + '</small>' +
                '</button>'
              );
            })
            .join('') +
          '</div>';

        const buttons = container.querySelectorAll('.choice-btn');
        let answered = false;

        buttons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (answered) return;
            answered = true;
            const chosenId = btn.getAttribute('data-id');
            const chosenOpt = r.options.find(function (o) {
              return o.id === chosenId;
            });
            const isOk = !!(chosenOpt && chosenOpt.correct);

            buttons.forEach(function (b) {
              b.disabled = true;
              const oid = b.getAttribute('data-id');
              const optObj = r.options.find(function (o) {
                return o.id === oid;
              });
              if (optObj && optObj.correct) b.classList.add('correct');
              else if (oid === chosenId && !isOk) b.classList.add('wrong');
            });

            if (isOk) {
              hits += 1;
              score += 120;
            }
            api.reportResult({
              correct: isOk,
              points: isOk ? 120 : 0,
              title: isOk ? 'Conceito de Multithreading Dominado!' : 'Revise este Conceito da Aula 6',
              explanation: r.explanation,
              onNext: nextRound
            });
          });
        });
      }

      renderRound();

      return {
        destroy: function () {
          destroyed = true;
          stopSim();
        }
      };
    }
  };
})();
