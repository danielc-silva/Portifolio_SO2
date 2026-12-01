/* ==========================================================================
   MINI-JOGO 4 (AULA 9) — RTOS Deadline Defense
   Controle de Admissão Soma(Ci/Pi)<=1, Escalonamento RMS & EDF, Inversão de Prioridades
   ========================================================================== */

window.KernelOps = window.KernelOps || {};
window.KernelOps.Games = window.KernelOps.Games || {};

window.KernelOps.Games.aula9 = (function () {
  const TOTAL_ROUNDS = 8;

  const ROUNDS = [
    {
      type: 'admission',
      phase: 'FASE 1 • CONTROLE DE ADMISSÃO (SOMA Ci / Pi <= 1)',
      prompt: 'Uma nova tarefa crítica periódica chegou ao sistema. O Controle de Admissão deve ACEITAR ou REJEITAR?',
      hint: 'Calcule o uso de CPU somando Ci / Pi das tarefas ativas com a nova tarefa.',
      active: [
        { name: 'T1 • Sensor Freio ABS', c: 50, p: 100, color: '#34d399' },
        { name: 'T2 • Estabilizador', c: 30, p: 200, color: '#38bdf8' }
      ],
      incoming: { name: 'T3 • Telemetria Motor', c: 100, p: 500 },
      shouldAdmit: true,
      formula: '(50/100) + (30/200) + (100/500) = 0,50 + 0,15 + 0,20 = 0,85 (85%) <= 1',
      explanation:
        '<strong>Sistema Escalonável (ADMITIR)!</strong> Este é exatamente o cálculo da Aula 9: <code>(50/100) + (30/200) + (100/500) = 0,50 + 0,15 + 0,20 = 0,85</code> (85% da CPU). Como <code>0,85 &lt;= 1</code>, o Controle de Admissão aceita a tarefa com segurança!'
    },
    {
      type: 'admission',
      phase: 'FASE 1 • CONTROLE DE ADMISSÃO (HARD REAL-TIME)',
      prompt: 'Nova tarefa de Radar de Colisão solicitando CPU em um controlador aéreo Hard Real-Time. Admitir ou Rejeitar?',
      hint: 'Atenção: se a soma ultrapassar 1,00 (100%), deadlines críticos serão inevitavelmente perdidos!',
      active: [
        { name: 'T1 • Piloto Automático', c: 40, p: 100, color: '#34d399' },
        { name: 'T2 • Controle Altímetro', c: 60, p: 150, color: '#38bdf8' }
      ],
      incoming: { name: 'T3 • Radar Colisão', c: 75, p: 250 },
      shouldAdmit: false,
      formula: '(40/100) + (60/150) + (75/250) = 0,40 + 0,40 + 0,30 = 1,10 (110%) > 1',
      explanation:
        '<strong>DEVE REJEITAR!</strong> A utilização total seria <code>0,40 + 0,40 + 0,30 = 1,10</code> (110% &gt; 1). Em um RTOS <strong>Hard Real-Time</strong>, admitir carga acima de 100% viola o determinismo e causa perda de prazos absolutos!'
    },
    {
      type: 'admission',
      phase: 'FASE 1 • CONTROLE DE ADMISSÃO (LIMITE TEÓRICO EDF)',
      prompt: 'O escalonador está em modo EDF. Verifique se a nova tarefa periódica passa no teste Soma(Ci / Pi) <= 1:',
      hint: 'Some as frações Ci / Pi das 3 tarefas e compare com 1,00.',
      active: [
        { name: 'T1 • Monitor UTI ECG', c: 30, p: 100, color: '#34d399' },
        { name: 'T2 • Bomba Infusão', c: 80, p: 200, color: '#38bdf8' }
      ],
      incoming: { name: 'T3 • Oxímetro', c: 150, p: 500 },
      shouldAdmit: true,
      formula: '(30/100) + (80/200) + (150/500) = 0,30 + 0,40 + 0,30 = 1,00 (100%) <= 1',
      explanation:
        '<strong>ADMITIR no limite exato (100%)!</strong> <code>0,30 + 0,40 + 0,30 = 1,00 &lt;= 1</code>. O algoritmo <strong>EDF (Earliest Deadline First)</strong> teoricamente consegue atingir até <strong>100%</strong> de utilização da CPU, enquanto o RMS nem sempre chega a 100%.'
    },
    {
      type: 'dispatch',
      phase: 'FASE 2 • DESPACHANTE DE PRIORIDADES — MODO RMS',
      algo: 'RMS (Rate Monotonic — Prioridade Estática)',
      clock: 't = 0 ms',
      prompt: 'Sob o algoritmo RMS (Rate Monotonic), qual tarefa periódica recebe a MAIOR prioridade para entrar na CPU agora?',
      hint: 'Regra do RMS: não olhe apenas o menor Ci — olhe a frequência (período Pi)!',
      tasks: [
        { id: 'A', name: 'T_A • Controle Airbag', c: 20, p: 100, d: 100, tag: 'Hard RT' },
        { id: 'B', name: 'T_B • Sensor Temperatura', c: 10, p: 200, d: 200, tag: 'Hard RT' },
        { id: 'C', name: 'T_C • Freio ABS (Roda)', c: 15, p: 50, d: 50, tag: 'Hard RT' }
      ],
      correctId: 'C',
      explanation:
        'No <strong>RMS (Rate Monotonic)</strong>, a prioridade é <strong>estática e preemptiva</strong>: a tarefa com <strong>menor período (maior frequência)</strong> recebe a maior prioridade! Como <code>T_C</code> tem <code>Pi = 50 ms</code> (menor que 100 ms e 200 ms), ela ganha a CPU.'
    },
    {
      type: 'dispatch',
      phase: 'FASE 2 • DESPACHANTE DE PRIORIDADES — MODO EDF',
      algo: 'EDF (Earliest Deadline First — Prioridade Dinâmica)',
      clock: 't = 40 ms',
      prompt: 'Estamos no instante t = 40 ms sob escalonamento EDF. Qual tarefa deve ser despachada imediatamente para evitar falha Hard Real-Time?',
      hint: 'Regra do EDF: prioridade dinâmica baseada no prazo (deadline) absoluto mais próximo!',
      tasks: [
        { id: 'A', name: 'T_A • Válvula Pressão', c: 15, p: 80, d: 90, tag: 'Restam 50ms' },
        { id: 'B', name: 'T_B • Atuador Robô', c: 20, p: 120, d: 65, tag: 'Restam 25ms' },
        { id: 'C', name: 'T_C • Giroscópio', c: 10, p: 100, d: 100, tag: 'Restam 60ms' }
      ],
      correctId: 'B',
      explanation:
        'No <strong>EDF (Earliest Deadline First)</strong>, a prioridade é <strong>dinâmica e preemptiva</strong>: vence a tarefa com o <strong>deadline mais próximo</strong>! Mesmo tendo período maior (120 ms), <code>T_B</code> vence em <code>D = 65 ms</code> (faltam só 25 ms).'
    },
    {
      type: 'dispatch',
      phase: 'FASE 2 • PREEMPÇÃO DINÂMICA (EDF)',
      algo: 'EDF • Evento Aperiódico Crítico',
      clock: 't = 70 ms',
      prompt: 'T_A está rodando na CPU, mas T_B acabou de chegar com deadline apertado! Em modo EDF preemptivo, quem deve ocupar a CPU agora?',
      hint: 'Lembre que o EDF não exige que todas as tarefas sejam periódicas e sempre prioriza o menor deadline.',
      tasks: [
        { id: 'A', name: 'T_A • Rotina em Execução', c: 20, p: 60, d: 120, tag: 'Rodando' },
        { id: 'B', name: 'T_B • Alerta Obstáculo', c: 10, p: 150, d: 85, tag: 'Chegou agora!' },
        { id: 'C', name: 'T_C • Diagnóstico', c: 15, p: 100, d: 105, tag: 'Pronta' }
      ],
      correctId: 'B',
      explanation:
        '<strong>Preempção imediata para T_B!</strong> Como <code>D = 85 ms</code> é o deadline mais próximo (antes de 105 ms e 120 ms), o kernel RTOS pausa <code>T_A</code> e despacha <code>T_B</code>. Além disso, diferentemente do RMS, o EDF aceita eventos <strong>aperiódicos</strong>.'
    },
    {
      type: 'inversion',
      phase: 'FASE 3 • INCIDENTE MARS PATHFINDER (INVERSÃO DE PRIORIDADES)',
      prompt: 'ALERTA! A tarefa ALTA está bloqueada esperando um Mutex retido pela tarefa BAIXA, enquanto a tarefa MÉDIA tomou a CPU e trava tudo! Qual protocolo resolve isso?',
      hint: 'Pense na solução clássica estudada na seção 10.2 da Aula 9.',
      options: [
        {
          id: 'inherit',
          title: 'Protocolo de Herança de Prioridade (Priority Inheritance)',
          desc: 'A tarefa BAIXA herda temporariamente a prioridade ALTA até liberar o Mutex.',
          correct: true
        },
        {
          id: 'rr',
          title: 'Trocar o escalonador para Round-Robin com quantum fixo',
          desc: 'Dividir fatias iguais de tempo entre todas as tarefas.',
          correct: false
        },
        {
          id: 'kill_high',
          title: 'Rebaixar a tarefa ALTA para Soft Real-Time e ignorar o deadline',
          desc: 'Tolerar o atraso do sensor crítico.',
          correct: false
        }
      ],
      explanation:
        'O famoso bug da sonda <strong>Mars Pathfinder</strong> foi uma <strong>Inversão de Prioridades</strong>! Com o <strong>Protocolo de Herança de Prioridade</strong>, a tarefa de baixa prioridade herda temporariamente a prioridade alta, impede a média de roubar a CPU, libera rápido o Mutex e destrava a tarefa crítica. E nunca se usa Round-Robin com quantum em tarefas críticas!'
    },
    {
      type: 'quiz',
      phase: 'FASE 3 • LATÊNCIA DE EVENTO & HARD VS. SOFT REAL-TIME',
      prompt: 'Qual a fórmula correta da Latência de Evento em um RTOS, e qual o objetivo principal que diferencia um sistema Hard Real-Time (ex.: QNX, VxWorks, ABS)?',
      hint: 'Combine os conceitos das seções 10.1 e 10.2 da Aula 9.',
      options: [
        {
          id: 'rtos_ok',
          title: 'Latência de Interrupção + Latência de Despacho; objetivo é previsibilidade/determinismo (perder 1 deadline Hard RT é falha grave)',
          desc: 'Diferente de Soft RT (ex.: streaming), onde atraso eventual só reduz qualidade.',
          correct: true
        },
        {
          id: 'avg_fast',
          title: 'Latência de Rede + Latência de Disco; objetivo é ter o maior desempenho médio (throughput)',
          desc: 'Entregar resultado correto depois do prazo ainda conta como sucesso.',
          correct: false
        },
        {
          id: 'only_isr',
          title: 'Apenas tempo de quantum do Round-Robin; Hard e Soft Real-Time possuem a mesma tolerância a atrasos',
          desc: 'Não há diferença entre freio ABS e streaming de vídeo.',
          correct: false
        }
      ],
      explanation:
        '<strong>Latência de Evento = Latência de Interrupção</strong> (chegada até início da ISR) <strong>+ Latência de Despacho</strong> (kernel pausar processo atual e colocar a tarefa RT na CPU). O foco de um RTOS não é ser o mais rápido na média, mas sim <strong>previsível e determinístico</strong>: no Hard Real-Time (ABS, avião, UTI), entregar após o deadline é falha!'
    }
  ];

  return {
    create: function (container, api) {
      let roundIdx = 0;
      let hits = 0;
      let score = 0;
      let destroyed = false;

      function nextRound() {
        if (destroyed) return;
        roundIdx += 1;
        if (roundIdx >= TOTAL_ROUNDS) {
          api.finishMission({ hits: hits, total: TOTAL_ROUNDS, score: score });
        } else {
          renderRound();
        }
      }

      function renderRound() {
        api.setRound(roundIdx + 1, TOTAL_ROUNDS);
        const r = ROUNDS[roundIdx];
        if (r.type === 'admission') renderAdmission(r);
        else if (r.type === 'dispatch') renderDispatch(r);
        else if (r.type === 'inversion') renderInversion(r);
        else renderQuiz(r);
      }

      function renderAdmission(r) {
        const activeSum = r.active.reduce(function (acc, t) {
          return acc + t.c / t.p;
        }, 0);
        const incU = r.incoming.c / r.incoming.p;
        const totalU = activeSum + incU;

        const activeSegs = r.active
          .map(function (t) {
            const pct = (t.c / t.p) * 100;
            return (
              '<div class="rtos-seg" style="width:' + pct + '%; background:' + t.color + ';">' +
              Math.round(pct) + '%</div>'
            );
          })
          .join('');

        const activeCards = r.active
          .map(function (t) {
            return (
              '<div class="rtos-task-pill">' +
              '  <strong>' + t.name + '</strong>' +
              '  <div>Ci = ' + t.c + 'ms • Pi = ' + t.p + 'ms</div>' +
              '  <div style="color:var(--emerald-bright);">Uso: ' + t.c + '/' + t.p + ' = ' + (t.c / t.p).toFixed(2) + '</div>' +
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
          '<div class="rtos-util-card">' +
          '  <div class="rtos-meter-head">' +
          '    <span>UTILIZAÇÃO ATUAL DA CPU: <strong>' + Math.round(activeSum * 100) + '%</strong></span>' +
          '    <span id="rtos-total-label">Com nova tarefa: <strong>?%</strong> (Limite: 100%)</span>' +
          '  </div>' +
          '  <div class="rtos-meter-track" id="rtos-meter-track">' + activeSegs + '</div>' +
          '  <div class="rtos-task-list">' +
          activeCards +
          '    <div class="rtos-task-pill incoming">' +
          '      <strong>⚡ NOVA: ' + r.incoming.name + '</strong>' +
          '      <div>Ci = ' + r.incoming.c + 'ms • Pi = ' + r.incoming.p + 'ms</div>' +
          '      <div style="color:var(--amber-bright);">Calcular: ' + r.incoming.c + ' / ' + r.incoming.p + ' = ?</div>' +
          '    </div>' +
          '  </div>' +
          '</div>' +
          '<div class="choice-grid">' +
          '  <button class="choice-btn" data-act="admit">' +
          '    <strong>✅ ADMITIR TAREFA</strong>' +
          '    <small>Soma(Ci / Pi) &lt;= 1 — cabe na CPU sem violar o teste de escalonabilidade.</small>' +
          '  </button>' +
          '  <button class="choice-btn" data-act="reject">' +
          '    <strong>⛔ REJEITAR TAREFA</strong>' +
          '    <small>Soma(Ci / Pi) &gt; 1 — ultrapassa 100% da CPU e causaria perda de deadlines!</small>' +
          '  </button>' +
          '</div>';

        const buttons = container.querySelectorAll('.choice-btn');
        const track = container.querySelector('#rtos-meter-track');
        const totalLabel = container.querySelector('#rtos-total-label');
        let answered = false;

        buttons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (answered) return;
            answered = true;
            const choseAdmit = btn.getAttribute('data-act') === 'admit';
            const isOk = choseAdmit === r.shouldAdmit;

            // Animate full utilization bar reveal
            const incPct = Math.min(100 - activeSum * 100, incU * 100);
            const overflow = totalU > 1.0001;
            const seg = document.createElement('div');
            seg.className = 'rtos-seg ' + (overflow ? 'rtos-seg-overflow' : 'rtos-seg-incoming');
            seg.style.width = (overflow ? Math.max(12, incPct) : incU * 100) + '%';
            seg.textContent = overflow ? 'OVERFLOW!' : '+' + Math.round(incU * 100) + '%';
            track.appendChild(seg);

            totalLabel.innerHTML =
              'Resultado: <strong style="color:' +
              (overflow ? 'var(--rose-bright)' : 'var(--emerald-bright)') +
              '">' +
              Math.round(totalU * 100) +
              '% (' +
              totalU.toFixed(2) +
              ')</strong>';

            buttons.forEach(function (b) {
              b.disabled = true;
              const isAdmitBtn = b.getAttribute('data-act') === 'admit';
              if (isAdmitBtn === r.shouldAdmit) b.classList.add('correct');
              else if (isAdmitBtn === choseAdmit && !isOk) b.classList.add('wrong');
            });

            if (isOk) {
              hits += 1;
              score += 140;
            }

            api.reportResult({
              correct: isOk,
              points: isOk ? 140 : 0,
              title: isOk
                ? 'Controle de Admissão Correto! (' + r.formula + ')'
                : 'Atenção ao Cálculo: ' + r.formula,
              explanation: r.explanation,
              onNext: nextRound
            });
          });
        });
      }

      function renderDispatch(r) {
        container.innerHTML =
          '<div class="stage-intro-bar">' +
          '  <div>' +
          '    <span class="stage-phase-tag">' + r.phase + '</span>' +
          '    <div class="stage-prompt">' + r.prompt + '</div>' +
          '    <p class="stage-hint">' + r.hint + '</p>' +
          '  </div>' +
          '</div>' +
          '<div class="rtos-gantt-box">' +
          '  <div class="rtos-clock-strip">' +
          '    <span>🕒 RELÓGIO DO KERNEL: <strong>' + r.clock + '</strong></span>' +
          '    <span class="rtos-algo-pill">' + r.algo + '</span>' +
          '  </div>' +
          '  <div class="rtos-dispatch-grid">' +
          r.tasks
            .map(function (t) {
              return (
                '<button class="rtos-task-btn" data-tid="' + t.id + '">' +
                '  <strong>' + t.name + '</strong>' +
                '  <div style="font-size:0.78rem; color:var(--text-2); margin-top:0.2rem;">' + t.tag + '</div>' +
                '  <div class="rtos-task-specs">' +
                '    <span class="spec-tag">Ci = ' + t.c + 'ms</span>' +
                '    <span class="spec-tag">Pi = ' + t.p + 'ms</span>' +
                '    <span class="spec-tag deadline">Deadline = ' + t.d + 'ms</span>' +
                '  </div>' +
                '</button>'
              );
            })
            .join('') +
          '  </div>' +
          '</div>';

        const buttons = container.querySelectorAll('.rtos-task-btn');
        let answered = false;

        buttons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (answered) return;
            answered = true;
            const picked = btn.getAttribute('data-tid');
            const isOk = picked === r.correctId;

            buttons.forEach(function (b) {
              b.disabled = true;
              const tid = b.getAttribute('data-tid');
              if (tid === r.correctId) b.classList.add('correct');
              else if (tid === picked && !isOk) b.classList.add('wrong');
            });

            if (isOk) {
              hits += 1;
              score += 135;
            }

            const winner = r.tasks.find(function (t) {
              return t.id === r.correctId;
            });

            api.reportResult({
              correct: isOk,
              points: isOk ? 135 : 0,
              title: isOk
                ? 'Deadline Salvo! ' + winner.name + ' despachada!'
                : 'Deadline Perdido! Prioridade era de ' + winner.name,
              explanation: r.explanation,
              onNext: nextRound
            });
          });
        });
      }

      function renderInversion(r) {
        container.innerHTML =
          '<div class="stage-intro-bar">' +
          '  <div>' +
          '    <span class="stage-phase-tag">' + r.phase + '</span>' +
          '    <div class="stage-prompt">' + r.prompt + '</div>' +
          '    <p class="stage-hint">' + r.hint + '</p>' +
          '  </div>' +
          '</div>' +
          '<div class="pi-diagram">' +
          '  <div class="pi-node high" id="pi-high">' +
          '    <strong>🔴 PRIORIDADE ALTA</strong>' +
          '    <div style="margin-top:0.35rem; color:var(--rose-bright);">BLOQUEADA</div>' +
          '    <div style="color:var(--text-2); margin-top:0.2rem;">Esperando Mutex_Bus</div>' +
          '  </div>' +
          '  <div class="pi-node med" id="pi-med">' +
          '    <strong>🟡 PRIORIDADE MÉDIA</strong>' +
          '    <div style="margin-top:0.35rem; color:var(--amber-bright);">TOMANDO A CPU!</div>' +
          '    <div style="color:var(--text-2); margin-top:0.2rem;">Atrasa tarefa Baixa</div>' +
          '  </div>' +
          '  <div class="pi-node low" id="pi-low">' +
          '    <strong>🔵 PRIORIDADE BAIXA</strong>' +
          '    <div style="margin-top:0.35rem; color:var(--cyan-bright);">SEGURA Mutex_Bus</div>' +
          '    <div style="color:var(--text-2); margin-top:0.2rem;">Sem CPU para liberar!</div>' +
          '  </div>' +
          '</div>' +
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

            // Visual animation showing Priority Inheritance resolving the inversion
            const lowNode = container.querySelector('#pi-low');
            if (lowNode) {
              lowNode.classList.add('inherited');
              lowNode.innerHTML =
                '<strong>🟢 BAIXA → HERDOU ALTA!</strong>' +
                '<div style="margin-top:0.35rem; color:var(--emerald-bright);">PREEMPTA MÉDIA</div>' +
                '<div style="color:var(--text-2); margin-top:0.2rem;">Libera Mutex_Bus rápido!</div>';
            }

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
              score += 140;
            }

            api.reportResult({
              correct: isOk,
              points: isOk ? 140 : 0,
              title: isOk ? 'Inversão de Prioridades Neutralizada!' : 'Solução: Protocolo de Herança de Prioridade',
              explanation: r.explanation,
              onNext: nextRound
            });
          });
        });
      }

      function renderQuiz(r) {
        container.innerHTML =
          '<div class="stage-intro-bar">' +
          '  <div>' +
          '    <span class="stage-phase-tag">' + r.phase + '</span>' +
          '    <div class="stage-prompt">' + r.prompt + '</div>' +
          '    <p class="stage-hint">' + r.hint + '</p>' +
          '  </div>' +
          '</div>' +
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
              score += 130;
            }

            api.reportResult({
              correct: isOk,
              points: isOk ? 130 : 0,
              title: isOk ? 'Determinismo RTOS Confirmado!' : 'Conceito Essencial da Aula 9',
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
        }
      };
    }
  };
})();
