/* ==========================================================================
   MINI-JOGO 3 (AULA 8) — SOR vs. SOD Classifier
   Jogo de cartas rápido com timer, combo e atalhos 1/2/3: SOR, SOD ou Middleware/DFS
   ========================================================================== */

window.KernelOps = window.KernelOps || {};
window.KernelOps.Games = window.KernelOps.Games || {};

window.KernelOps.Games.aula8 = (function () {
  const DECK_SIZE = 10;
  const TIME_PER_CARD = 14.0;

  const CAT_LABELS = {
    SOR: 'SO de Rede (SOR)',
    SOD: 'SO Distribuído (SOD)',
    MW: 'Middleware / DFS'
  };

  const CARD_BANK = [
    {
      text: 'O usuário precisa informar manualmente o IP (ex.: 192.168.1.15) para acessar outra máquina via SSH ou copiar um arquivo.',
      clue: 'Visão do usuário sobre as máquinas na rede',
      category: 'SOR',
      explanation:
        'Em um <strong>SO de Rede (SOR)</strong>, o usuário enxerga máquinas separadas e precisa informar explicitamente o nome ou IP do host remoto (como ao usar SSH ou compartilhar pastas numa LAN).'
    },
    {
      text: 'O sistema oculta a distribuição física e apresenta uma Imagem Única (Single System Image): tudo parece um único computador gigante.',
      clue: 'Grau de integração e ilusão de máquina única',
      category: 'SOD',
      explanation:
        'A marca registrada de um <strong>SO Distribuído (SOD)</strong> é a <strong>Imagem Única do Sistema</strong>: o próprio SO decide onde executar programas e guardar arquivos sem expor os nós ao usuário.'
    },
    {
      text: 'Transparência de Migração: processos e arquivos podem mudar de máquina física em tempo real sem afetar quem está utilizando.',
      clue: 'Tipo clássico de transparência',
      category: 'SOD',
      explanation:
        'A <strong>Transparência de Migração</strong> é um dos pilares dos <strong>Sistemas Operacionais Distribuídos (SOD)</strong>, permitindo mover processos e arquivos entre nós de forma invisível.'
    },
    {
      text: 'Servidor stateless no NFSv3: não guarda estado de arquivos abertos (facilitando recuperação pós-queda) e usa cache no cliente.',
      clue: 'Arquitetura de arquivos em rede (NFS)',
      category: 'MW',
      explanation:
        'O <strong>NFS (Network File System)</strong> é um exemplo clássico de <strong>DFS (Sistema de Arquivos Distribuído)</strong>. No NFSv3, o servidor é <em>stateless</em> (sem estado), simplificando a recuperação após falhas, combinado com cache no cliente.'
    },
    {
      text: 'Cada máquina da rede local mantém alta autonomia, gerencia seus próprios recursos e roda seu SO independente (Windows ou Linux).',
      clue: 'Autonomia dos nós em sistemas fracamente acoplados',
      category: 'SOR',
      explanation:
        'No <strong>SO de Rede (SOR)</strong>, a autonomia dos nós é <strong>alta</strong>: cada computador gerencia a si mesmo com seu SO local e apenas oferece serviços de rede/compartilhamento.'
    },
    {
      text: 'Camada de software instalada acima de SOs heterogêneos (Windows, Linux, macOS) que padroniza comunicação via HTTP/Web, CORBA ou Publish/Subscribe.',
      clue: 'Abstração prática acima de sistemas diferentes',
      category: 'MW',
      explanation:
        'Como criar um SOD puro do zero é muito complexo, na prática usa-se <strong>Middleware</strong> — uma camada acima de SOs diferentes que padroniza a comunicação baseada em documentos (HTTP), objetos (CORBA), arquivos (NFS) ou eventos (Pub/Sub).'
    },
    {
      text: 'Transparência de Localização: o usuário acessa recursos usando nomes lógicos, sem jamais precisar saber o IP ou em qual máquina física eles estão.',
      clue: 'Nomes lógicos vs. endereços físicos',
      category: 'SOD',
      explanation:
        'A <strong>Transparência de Localização</strong> pertence aos <strong>SODs</strong>: o usuário usa apenas nomes lógicos, enquanto o sistema resolve internamente em qual nó físico o recurso reside.'
    },
    {
      text: 'Tolerância a falhas limitada: se um servidor específico da rede local cair, os arquivos e serviços dele simplesmente ficam indisponíveis.',
      clue: 'Comportamento diante de quedas de nós',
      category: 'SOR',
      explanation:
        'No <strong>SOR</strong>, a complexidade é menor, mas a tolerância a falhas é <strong>limitada</strong>: se um host cair, seus recursos somem. Já no SOD há alta disponibilidade e redundância transparentes.'
    },
    {
      text: 'DSM (Memória Compartilhada Distribuída) simula uma RAM única entre computadores movendo páginas pela rede quando ocorre falta de página.',
      clue: 'Implementação lógica de memória compartilhada em rede',
      category: 'MW',
      explanation:
        'A <strong>DSM (Distributed Shared Memory)</strong> é uma técnica da camada de <strong>Middleware</strong> (junto com RPC e mensagens) que cria a ilusão de uma memória RAM compartilhada sobre máquinas fracamente acopladas.'
    },
    {
      text: 'Acesso a arquivos remotos por modelo Upload/Download (copia localmente, edita e devolve) ou por acesso remoto direto.',
      clue: 'Modelos de operação de arquivos pela rede',
      category: 'MW',
      explanation:
        'Os <strong>Sistemas de Arquivos Distribuídos (DFS)</strong>, como o NFS, operam principalmente por <em>upload/download</em> (copia, edita e devolve) ou por acesso remoto direto às operações do arquivo.'
    },
    {
      text: 'Transparência de Acesso e de Falhas: recursos locais e remotos usam as mesmas operações e o sistema oculta quedas de nós com redundância automática.',
      clue: 'Operações uniformes + ocultação de falhas',
      category: 'SOD',
      explanation:
        'Um <strong>SO Distribuído (SOD)</strong> busca transparência de <strong>Acesso</strong> (mesmas chamadas para local e remoto) e de <strong>Falhas/Escalabilidade</strong> (oculta quedas de nós e cresce sem reescrever aplicações).'
    },
    {
      text: 'Arquitetura Microkernel facilita construir serviços de SO cooperativos distribuídos entre nós porque eles já conversam por mensagens cliente-servidor.',
      clue: 'Base estrutural para distribuir serviços do próprio SO',
      category: 'SOD',
      explanation:
        'A arquitetura <strong>Microkernel</strong> facilita construir um <strong>SOD</strong> porque serviços do sistema (arquivos, processos, rede) já rodam separados trocando mensagens cliente-servidor — facilitando distribuí-los pela rede.'
    }
  ];

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  return {
    create: function (container, api) {
      const deck = shuffle(CARD_BANK).slice(0, DECK_SIZE);
      let idx = 0;
      let hits = 0;
      let score = 0;
      let timerId = null;
      let keyHandler = null;
      let destroyed = false;

      function stopTimer() {
        if (timerId !== null) {
          clearInterval(timerId);
          timerId = null;
        }
        if (keyHandler) {
          window.removeEventListener('keydown', keyHandler);
          keyHandler = null;
        }
      }

      function nextCard() {
        stopTimer();
        if (destroyed) return;
        idx += 1;
        if (idx >= DECK_SIZE) {
          api.finishMission({ hits: hits, total: DECK_SIZE, score: score });
        } else {
          renderCard();
        }
      }

      function renderCard() {
        stopTimer();
        api.setRound(idx + 1, DECK_SIZE);
        const card = deck[idx];
        let timeLeft = TIME_PER_CARD;
        let answered = false;

        container.innerHTML =
          '<div class="stage-intro-bar">' +
          '  <div>' +
          '    <span class="stage-phase-tag">CLASSIFICADOR RÁPIDO • SISTEMAS FRACAMENTE ACOPLADOS</span>' +
          '    <div class="stage-prompt">A qual categoria pertence o cenário abaixo? (Use cliques ou teclas 1, 2, 3)</div>' +
          '  </div>' +
          '</div>' +
          '<div class="cls-timer-row">' +
          '  <span class="hud-label">TEMPO</span>' +
          '  <div class="cls-timer-bar"><div id="cls-timer-fill" class="cls-timer-fill" style="width: 100%"></div></div>' +
          '  <span id="cls-timer-val" class="cls-timer-val">' + TIME_PER_CARD.toFixed(1) + 's</span>' +
          '</div>' +
          '<div class="cls-card-arena">' +
          '  <div class="cls-card">' +
          '    <div class="cls-card-kicker">CENÁRIO #' + (idx + 1) + ' // AULA 08</div>' +
          '    <div class="cls-card-text">' + card.text + '</div>' +
          '    <div class="cls-card-clue">Pista: ' + card.clue + '</div>' +
          '  </div>' +
          '</div>' +
          '<div class="cls-buckets">' +
          '  <button class="cls-bucket" data-cat="SOR">' +
          '    <span class="cls-hotkey">1</span>' +
          '    <span class="cls-bucket-icon">🖥️</span>' +
          '    <strong>SOR</strong>' +
          '    <small>SO de Rede • Alta autonomia, usuário vê IPs/hosts</small>' +
          '  </button>' +
          '  <button class="cls-bucket" data-cat="SOD">' +
          '    <span class="cls-hotkey">2</span>' +
          '    <span class="cls-bucket-icon">🌐</span>' +
          '    <strong>SOD</strong>' +
          '    <small>SO Distribuído • Imagem única e transparências</small>' +
          '  </button>' +
          '  <button class="cls-bucket" data-cat="MW">' +
          '    <span class="cls-hotkey">3</span>' +
          '    <span class="cls-bucket-icon">🧩</span>' +
          '    <strong>Middleware / DFS</strong>' +
          '    <small>Camada sobre SOs, NFS stateless, CORBA, DSM</small>' +
          '  </button>' +
          '</div>';

        const fillEl = container.querySelector('#cls-timer-fill');
        const valEl = container.querySelector('#cls-timer-val');
        const buckets = container.querySelectorAll('.cls-bucket');

        function choose(cat, timedOut) {
          if (answered || destroyed) return;
          answered = true;
          stopTimer();

          const isOk = !timedOut && cat === card.category;

          buckets.forEach(function (b) {
            b.disabled = true;
            const bCat = b.getAttribute('data-cat');
            if (bCat === card.category) b.classList.add('correct');
            else if (bCat === cat && !isOk) b.classList.add('wrong');
          });

          let pts = 0;
          if (isOk) {
            hits += 1;
            const speedBonus = Math.round(timeLeft * 5);
            pts = 90 + speedBonus;
            score += pts;
          }

          api.reportResult({
            correct: isOk,
            points: pts,
            title: timedOut
              ? 'Tempo Esgotado! Categoria: ' + CAT_LABELS[card.category]
              : isOk
              ? 'Classificado: ' + CAT_LABELS[card.category] + '!'
              : 'Categoria Correta: ' + CAT_LABELS[card.category],
            explanation: card.explanation,
            onNext: nextCard
          });
        }

        buckets.forEach(function (b) {
          b.addEventListener('click', function () {
            choose(b.getAttribute('data-cat'), false);
          });
        });

        keyHandler = function (e) {
          if (answered) return;
          if (e.key === '1') choose('SOR', false);
          else if (e.key === '2') choose('SOD', false);
          else if (e.key === '3') choose('MW', false);
        };
        window.addEventListener('keydown', keyHandler);

        const startedAt = performance.now();
        timerId = setInterval(function () {
          if (answered || destroyed) {
            stopTimer();
            return;
          }
          const elapsed = (performance.now() - startedAt) / 1000;
          timeLeft = Math.max(0, TIME_PER_CARD - elapsed);
          const pct = (timeLeft / TIME_PER_CARD) * 100;
          fillEl.style.width = pct + '%';
          valEl.textContent = timeLeft.toFixed(1) + 's';
          if (timeLeft <= 4.5) fillEl.classList.add('warn');
          if (timeLeft <= 0) {
            choose(null, true);
          }
        }, 80);
      }

      renderCard();

      return {
        destroy: function () {
          destroyed = true;
          stopTimer();
        }
      };
    }
  };
})();
