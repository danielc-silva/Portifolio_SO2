/* ==========================================================================
   MINI-JOGO 2 (AULA 7) — Socket Rush
   Montador de Pipeline de Syscalls TCP (Servidor & Cliente) + Roteador TCP/UDP & RPC
   ========================================================================== */

window.KernelOps = window.KernelOps || {};
window.KernelOps.Games = window.KernelOps.Games || {};

window.KernelOps.Games.aula7 = (function () {
  const TOTAL_ROUNDS = 8;

  const SYSCALL_INFO = {
    'socket()': 'Aloca estrutura do socket no kernel e retorna um File Descriptor (FD).',
    'bind()': 'Associa o socket a um endereço IP local e número de porta (ex.: 127.0.0.1:8080).',
    'listen()': 'Coloca em modo passivo e cria a Fila SYN e a Fila de Aceite (backlog).',
    'accept()': 'Retira a primeira conexão pronta da Fila de Aceite e gera um novo FD para o cliente.',
    'connect()': 'Inicia o handshake TCP de 3 vias conectando o cliente ao IP + porta do servidor.',
    'recv() / send()': 'Troca bytes através dos buffers circulares Rx e Tx do kernel.',
    'send() / recv()': 'Envia requisição (copiando para buffer Tx) e lê resposta (buffer Rx).',
    'close()': 'Decrementa o contador de referências do FD no kernel e envia TCP FIN ao zerar.'
  };

  const ROUNDS = [
    {
      type: 'sequence',
      phase: 'ETAPA 1 • PIPELINE DO SERVIDOR TCP (AF_INET / SOCK_STREAM)',
      prompt: 'Monte a sequência exata das syscalls para inicializar e atender conexões em um Servidor TCP:',
      hint: 'Clique nas syscalls abaixo na ordem correta de execução no kernel (clique em um slot preenchido para remover).',
      expected: ['socket()', 'bind()', 'listen()', 'accept()', 'recv() / send()', 'close()'],
      bank: ['accept()', 'close()', 'socket()', 'recv() / send()', 'listen()', 'bind()'],
      successExplanation:
        'Pipeline do Servidor TCP impecável! <code>socket()</code> cria o FD → <code>bind()</code> registra IP+porta → <code>listen()</code> abre Fila SYN e Fila de Aceite (backlog) → <code>accept()</code> retorna novo FD dedicado ao cliente → <code>recv()/send()</code> troca dados → <code>close()</code> encerra.',
      failPrefix:
        'A ordem correta do Servidor TCP é: <code>socket() → bind() → listen() → accept() → recv() / send() → close()</code>. Lembre que <code>listen()</code> precisa vir depois do <code>bind()</code> e antes do <code>accept()</code> para ativar a Fila de Aceite!'
    },
    {
      type: 'sequence',
      phase: 'ETAPA 1 • PIPELINE DO CLIENTE TCP (LOOPBACK 127.0.0.1:8080)',
      prompt: 'Agora monte o fluxo correto do Cliente TCP! Atenção: há 2 syscalls exclusivas de servidor infiltradas no banco.',
      hint: 'O cliente não precisa escutar conexões passivas — selecione apenas as 4 syscalls corretas na ordem.',
      expected: ['socket()', 'connect()', 'send() / recv()', 'close()'],
      bank: ['listen()', 'send() / recv()', 'close()', 'accept()', 'connect()', 'socket()'],
      successExplanation:
        'Conexão estabelecida em <code>127.0.0.1:8080</code>! O cliente usa uma porta efêmera acima de 1024 e chama <code>socket() → connect() → send() / recv() → close()</code>. Já <code>listen()</code> e <code>accept()</code> pertencem apenas ao servidor passivo!',
      failPrefix:
        'O Cliente TCP executa apenas: <code>socket() → connect() → send() / recv() → close()</code>. Ele não chama <code>listen()</code> nem <code>accept()</code>, pois quem inicia a conexão ativa é o <code>connect()</code>.'
    },
    {
      type: 'router',
      phase: 'ETAPA 2 • ROTEADOR DE PACOTES (TCP VS. UDP)',
      packetTag: 'PORTA 80 (HTTP) • TRANSAÇÃO BANCÁRIA',
      scenario: 'Sistema de pagamento web exige que todos os bytes cheguem intactos, sem perdas e exatamente na ordem em que foram enviados.',
      meta: 'Requisito: Confiabilidade total e controle de fluxo (buffers Rx/Tx)',
      correct: 'TCP',
      explanation:
        '<strong>TCP (<code>SOCK_STREAM</code>)</strong> é orientado à conexão, confiável e ordenado: garante retransmissão de pacotes perdidos e entrega na ordem certa — ideal para HTTP (porta 80), banco e transferências críticas.'
    },
    {
      type: 'router',
      phase: 'ETAPA 2 • ROTEADOR DE PACOTES (TCP VS. UDP)',
      packetTag: 'VOIP / JOGO FPS ONLINE • TEMPO REAL',
      scenario: 'Chamada de voz e telemetria de jogo multiplayer precisam da menor latência possível; se um pacote atrasar ou se perder, é melhor descartá-lo do que travar aguardando retransmissão.',
      meta: 'Requisito: Datagramas leves, sem handshake de conexão',
      correct: 'UDP',
      explanation:
        '<strong>UDP (<code>SOCK_DGRAM</code>)</strong> é sem conexão e mais leve (menor overhead). É perfeito para streaming ao vivo, voz (VoIP) e jogos em tempo real, onde baixa latência vale mais do que retransmitir pacotes antigos.'
    },
    {
      type: 'router',
      phase: 'ETAPA 2 • ROTEADOR DE PACOTES (TCP VS. UDP)',
      packetTag: 'PORTA 21 (FTP) • BINÁRIO DO KERNEL',
      scenario: 'Download de um arquivo executável de firmware: se 1 único byte chegar fora de ordem ou faltando, o binário inteiro fica corrompido.',
      meta: 'Requisito: Fluxo contínuo de bytes com garantia de entrega',
      correct: 'TCP',
      explanation:
        'Transferência de arquivos como FTP (porta 21, porta bem conhecida <code>&lt; 1024</code>) requer integridade absoluta e ordenação — características exclusivas do <strong>TCP (<code>SOCK_STREAM</code>)</strong>.'
    },
    {
      type: 'router',
      phase: 'ETAPA 2 • ROTEADOR DE PACOTES (TCP VS. UDP)',
      packetTag: 'CONSULTA DNS RÁPIDA • 1 DATAGRAMA',
      scenario: 'Resolução rápida de nome de domínio enviando uma pequena requisição de um único pacote e recebendo uma resposta curta sem custo de abrir e fechar conexão.',
      meta: 'Requisito: Baixíssimo overhead em transações curtas',
      correct: 'UDP',
      explanation:
        'Consultas rápidas de requisição-resposta curta (como DNS padrão) aproveitam o <strong>UDP (<code>SOCK_DGRAM</code>)</strong> para evitar o custo de handshake 3-vias e encerramento do TCP.'
    },
    {
      type: 'quiz',
      phase: 'ETAPA 3 • RPC (REMOTE PROCEDURE CALL) & CLIENTE-SERVIDOR',
      prompt: 'No RPC, uma chamada a um servidor remoto parece uma função local comum. Qual componente empacota os parâmetros em bytes (marshaling) antes de enviar pela rede?',
      hint: 'Revise a seção 7.1 da Aula 7 sobre abstração de troca de mensagens.',
      options: [
        {
          id: 'stub',
          title: 'Stub (Cliente Stub / Servidor Stub)',
          desc: 'Empacota parâmetros (marshaling), envia via socket e desempacota o retorno.',
          correct: true
        },
        {
          id: 'backlog',
          title: 'Fila de Backlog do listen()',
          desc: 'Limita o número de conexões TCP prontas aguardando accept().',
          correct: false
        },
        {
          id: 'loopback',
          title: 'Endereço de Loopback (127.0.0.1)',
          desc: 'Interface virtual que redireciona tráfego para a própria máquina.',
          correct: false
        }
      ],
      explanation:
        'No <strong>RPC (Remote Procedure Call)</strong>, o <strong>Stub</strong> atua como intermediário local: ele empacota os argumentos da função (<strong>marshaling</strong>), envia a mensagem ao servidor e desempacota a resposta, escondendo os detalhes de rede.'
    },
    {
      type: 'quiz',
      phase: 'ETAPA 3 • ESCALABILIDADE C10K, LOOPBACK & IPC LOCAL',
      prompt: 'Para escalar um servidor Linux para 10.000+ conexões (Problema C10K) sem varrer FDs em O(N) como select()/poll(), qual mecanismo responde em O(1), e o que representa 127.0.0.1?',
      hint: 'Conecte os conceitos de socket no kernel (8.1) e escalabilidade (8.2).',
      options: [
        {
          id: 'epoll_ok',
          title: 'epoll (Árvore Rubro-Negra + Ready List) em O(1); 127.0.0.1 é o endereço de Loopback da própria máquina',
          desc: 'Evita criar 1 thread por cliente e testa cliente/servidor localmente.',
          correct: true
        },
        {
          id: 'fork_wrong',
          title: 'fork() de um processo por pacote em O(1); 127.0.0.1 é o gateway padrão da internet',
          desc: 'Herda FDs e fecha automaticamente sem contador de referências.',
          correct: false
        },
        {
          id: 'pipe_wrong',
          title: 'wait() do processo pai; 127.0.0.1 é reservado para portas abaixo de 1024',
          desc: 'Pipe de terminal (cat | grep) caracteriza cliente-servidor.',
          correct: false
        }
      ],
      explanation:
        'O <strong><code>epoll</code></strong> do Linux usa Árvore Rubro-Negra + Ready List para responder eventos em <code>O(1)</code> (vencendo o Problema C10K). E <strong><code>127.0.0.1</code></strong> é o endereço de <strong>loopback</strong> (própria máquina). Além disso, <code>wait()</code> e pipes <code>cat | grep</code> NÃO são cliente-servidor!'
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
        if (r.type === 'sequence') renderSequence(r);
        else if (r.type === 'router') renderRouter(r);
        else renderQuiz(r);
      }

      function renderSequence(r) {
        const chosen = [];
        let locked = false;

        function draw() {
          const slotsHtml = r.expected
            .map(function (_, i) {
              const val = chosen[i];
              return (
                '<button class="sr-slot ' + (val ? 'filled' : '') + '" data-slot="' + i + '" ' + (locked ? 'disabled' : '') + '>' +
                '  <span class="sr-slot-num">PASSO ' + (i + 1) + '</span>' +
                '  <span class="sr-slot-val">' + (val || '...') + '</span>' +
                '  <span class="sr-slot-sub">' + (val ? 'Clique para remover' : 'Aguardando syscall') + '</span>' +
                '</button>'
              );
            })
            .join('');

          const bankHtml = r.bank
            .map(function (call) {
              const used = chosen.indexOf(call) !== -1;
              return (
                '<button class="sr-chip" data-call="' + call + '" ' + (used || locked ? 'disabled' : '') + '>' +
                call +
                '</button>'
              );
            })
            .join('');

          const lastCall = chosen.length ? chosen[chosen.length - 1] : null;
          const logText = lastCall
            ? '> kernel_trace: ' + lastCall + ' — ' + (SYSCALL_INFO[lastCall] || '')
            : '> kernel_trace: aguardando primeira syscall do pipeline...';

          container.innerHTML =
            '<div class="stage-intro-bar">' +
            '  <div>' +
            '    <span class="stage-phase-tag">' + r.phase + '</span>' +
            '    <div class="stage-prompt">' + r.prompt + '</div>' +
            '    <p class="stage-hint">' + r.hint + '</p>' +
            '  </div>' +
            '</div>' +
            '<div class="sr-pipeline">' + slotsHtml + '</div>' +
            '<div class="panel-mini-title"><span>BANCO DE SYSCALLS DISPONÍVEIS</span><span>' + chosen.length + ' / ' + r.expected.length + ' PREENCHIDOS</span></div>' +
            '<div class="sr-bank">' + bankHtml + '</div>' +
            '<div class="sr-kernel-log">' + logText + '</div>' +
            '<div style="display:flex; justify-content:flex-end; gap:0.65rem; margin-top:1rem; flex-wrap:wrap;">' +
            '  <button id="btn-sr-clear" class="btn btn-outline" ' + (chosen.length === 0 || locked ? 'disabled' : '') + '>↺ Limpar Pipeline</button>' +
            '  <button id="btn-sr-submit" class="btn btn-primary" ' + (chosen.length !== r.expected.length || locked ? 'disabled' : '') + '>▶ Compilar e Executar Fluxo</button>' +
            '</div>';

          container.querySelectorAll('.sr-chip').forEach(function (chip) {
            chip.addEventListener('click', function () {
              if (locked || chosen.length >= r.expected.length) return;
              api.audio.click();
              chosen.push(chip.getAttribute('data-call'));
              draw();
            });
          });

          container.querySelectorAll('.sr-slot').forEach(function (slot) {
            slot.addEventListener('click', function () {
              if (locked) return;
              const idx = Number(slot.getAttribute('data-slot'));
              if (idx < chosen.length) {
                api.audio.click();
                chosen.splice(idx, 1);
                draw();
              }
            });
          });

          const btnClear = container.querySelector('#btn-sr-clear');
          if (btnClear) {
            btnClear.addEventListener('click', function () {
              if (locked) return;
              api.audio.click();
              chosen.length = 0;
              draw();
            });
          }

          const btnSubmit = container.querySelector('#btn-sr-submit');
          if (btnSubmit) {
            btnSubmit.addEventListener('click', function () {
              if (locked || chosen.length !== r.expected.length) return;
              locked = true;
              let allCorrect = true;
              const slotEls = container.querySelectorAll('.sr-slot');
              r.expected.forEach(function (exp, i) {
                if (chosen[i] === exp) {
                  slotEls[i].classList.add('is-correct');
                } else {
                  slotEls[i].classList.add('is-wrong');
                  allCorrect = false;
                }
              });

              container.querySelectorAll('button').forEach(function (b) {
                b.disabled = true;
              });

              if (allCorrect) {
                hits += 1;
                score += 175;
              }

              api.reportResult({
                correct: allCorrect,
                points: allCorrect ? 175 : 0,
                title: allCorrect ? 'Pipeline de Sockets Compilado com Sucesso!' : 'Ordem das Syscalls Incorreta',
                explanation: allCorrect ? r.successExplanation : r.failPrefix,
                onNext: nextRound
              });
            });
          }
        }

        draw();
      }

      function renderRouter(r) {
        container.innerHTML =
          '<div class="stage-intro-bar">' +
          '  <div>' +
          '    <span class="stage-phase-tag">' + r.phase + '</span>' +
          '    <div class="stage-prompt">Qual protocolo de transporte (AF_INET) você deve rotear para este pacote?</div>' +
          '  </div>' +
          '</div>' +
          '<div class="sr-packet-stage">' +
          '  <div class="packet-card">' +
          '    <div class="packet-header">📦 PACOTE RECEBIDO • ' + r.packetTag + '</div>' +
          '    <div class="packet-scenario">' + r.scenario + '</div>' +
          '    <div class="packet-meta">' + r.meta + '</div>' +
          '  </div>' +
          '  <div class="choice-grid" style="max-width:640px; margin:0 auto;">' +
          '    <button class="choice-btn" data-proto="TCP">' +
          '      <strong><span class="badge badge-cyan">TCP</span> SOCK_STREAM</strong>' +
          '      <small>Orientado à conexão, confiável, ordenado e com controle de fluxo.</small>' +
          '    </button>' +
          '    <button class="choice-btn" data-proto="UDP">' +
          '      <strong><span class="badge badge-amber">UDP</span> SOCK_DGRAM</strong>' +
          '      <small>Sem conexão, datagramas independentes, mais leve e baixa latência.</small>' +
          '    </button>' +
          '  </div>' +
          '</div>';

        const buttons = container.querySelectorAll('.choice-btn');
        let answered = false;

        buttons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (answered) return;
            answered = true;
            const picked = btn.getAttribute('data-proto');
            const isOk = picked === r.correct;

            buttons.forEach(function (b) {
              b.disabled = true;
              const p = b.getAttribute('data-proto');
              if (p === r.correct) b.classList.add('correct');
              else if (p === picked && !isOk) b.classList.add('wrong');
            });

            if (isOk) {
              hits += 1;
              score += 115;
            }

            api.reportResult({
              correct: isOk,
              points: isOk ? 115 : 0,
              title: isOk ? 'Pacote Roteado via ' + r.correct + '!' : 'Protocolo Ideal: ' + r.correct,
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
              score += 125;
            }

            api.reportResult({
              correct: isOk,
              points: isOk ? 125 : 0,
              title: isOk ? 'Diagnóstico de Sockets Correto!' : 'Ponto-Chave da Aula 7',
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
