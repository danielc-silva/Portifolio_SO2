/* ==========================================================================
   KERNEL OPS — Motor Principal, HUD, Persistência de XP e Navegação
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'kernel_ops_so2_p2_v1';
  const LESSONS = window.KernelOps.LESSONS;
  const RANKS = window.KernelOps.RANKS;
  const Audio = window.KernelOps.Audio;

  function defaultState() {
    const lessonsMap = {};
    LESSONS.forEach(function (l) {
      lessonsMap[l.id] = {
        progressPct: 0,
        bestScore: 0,
        completed: false
      };
    });
    return {
      xp: 0,
      bestCombo: 0,
      totalHits: 0,
      totalAttempts: 0,
      lessons: lessonsMap
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      base.xp = Number(parsed.xp) || 0;
      base.bestCombo = Number(parsed.bestCombo) || 0;
      base.totalHits = Number(parsed.totalHits) || 0;
      base.totalAttempts = Number(parsed.totalAttempts) || 0;
      if (parsed.lessons) {
        LESSONS.forEach(function (l) {
          if (parsed.lessons[l.id]) {
            base.lessons[l.id] = {
              progressPct: Math.min(100, Number(parsed.lessons[l.id].progressPct) || 0),
              bestScore: Number(parsed.lessons[l.id].bestScore) || 0,
              completed: Boolean(parsed.lessons[l.id].completed)
            };
          }
        });
      }
      return base;
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  let state = loadState();
  let activeGame = null;
  let activeLesson = null;
  let sessionScore = 0;
  let sessionXpEarned = 0;
  let sessionStreak = 0;
  let pendingNext = null;

  // DOM References
  const viewHub = document.getElementById('view-hub');
  const viewGame = document.getElementById('view-game');
  const btnHomeLogo = document.getElementById('btn-home-logo');
  const btnBackMenu = document.getElementById('btn-back-menu');
  const btnOpenPdfs = document.getElementById('btn-open-pdfs');
  const btnClosePdfs = document.getElementById('btn-close-pdfs');
  const btnToggleSfx = document.getElementById('btn-toggle-sfx');
  const btnResetProgress = document.getElementById('btn-reset-progress');

  const hudRankName = document.getElementById('hud-rank-name');
  const hudXpValue = document.getElementById('hud-xp-value');
  const hudTotalPct = document.getElementById('hud-total-pct');
  const hudTotalBar = document.getElementById('hud-total-bar');

  const statMissions = document.getElementById('stat-missions');
  const statAccuracy = document.getElementById('stat-accuracy');
  const statBestCombo = document.getElementById('stat-best-combo');
  const quickPdfsList = document.getElementById('quick-pdfs-list');
  const missionsGrid = document.getElementById('missions-grid');

  const gameLessonBadge = document.getElementById('game-lesson-badge');
  const gameTitle = document.getElementById('game-title');
  const gameRoundCounter = document.getElementById('game-round-counter');
  const gameScoreCounter = document.getElementById('game-score-counter');
  const gameComboCounter = document.getElementById('game-combo-counter');
  const gamePdfLink = document.getElementById('game-pdf-link');
  const gameProgressFill = document.getElementById('game-progress-fill');
  const gameStage = document.getElementById('game-stage');

  const feedbackBox = document.getElementById('feedback-box');
  const feedbackIcon = document.getElementById('feedback-icon');
  const feedbackTitle = document.getElementById('feedback-title');
  const feedbackXp = document.getElementById('feedback-xp');
  const feedbackText = document.getElementById('feedback-text');
  const btnFeedbackNext = document.getElementById('btn-feedback-next');

  const pdfModal = document.getElementById('pdf-modal');
  const pdfModalBody = document.getElementById('pdf-modal-body');

  const summaryModal = document.getElementById('summary-modal');
  const summaryBadge = document.getElementById('summary-badge');
  const summaryTitle = document.getElementById('summary-title');
  const summarySubtitle = document.getElementById('summary-subtitle');
  const summaryScore = document.getElementById('summary-score');
  const summaryHits = document.getElementById('summary-hits');
  const summaryXp = document.getElementById('summary-xp');
  const summaryTakeaways = document.getElementById('summary-takeaways');
  const btnSummaryReplay = document.getElementById('btn-summary-replay');
  const btnSummaryHub = document.getElementById('btn-summary-hub');

  function getRank(xp) {
    let current = RANKS[0].name;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) current = RANKS[i].name;
    }
    return current;
  }

  function getComboMultiplier(streak) {
    if (streak >= 6) return 4;
    if (streak >= 4) return 3;
    if (streak >= 2) return 2;
    return 1;
  }

  function updateHud() {
    hudXpValue.textContent = state.xp.toLocaleString('pt-BR');
    hudRankName.textContent = getRank(state.xp);

    const avgPct = Math.round(
      LESSONS.reduce(function (sum, l) {
        return sum + (state.lessons[l.id] ? state.lessons[l.id].progressPct : 0);
      }, 0) / LESSONS.length
    );
    hudTotalPct.textContent = avgPct + '%';
    hudTotalBar.style.width = avgPct + '%';

    const completedCount = LESSONS.filter(function (l) {
      return state.lessons[l.id] && state.lessons[l.id].completed;
    }).length;
    statMissions.textContent = completedCount + ' / ' + LESSONS.length;

    if (state.totalAttempts > 0) {
      const acc = Math.round((state.totalHits / state.totalAttempts) * 100);
      statAccuracy.textContent = acc + '%';
    } else {
      statAccuracy.textContent = '—';
    }

    statBestCombo.textContent = state.bestCombo + 'x';
  }

  function renderQuickPdfs() {
    quickPdfsList.innerHTML = LESSONS.map(function (l) {
      return (
        '<a class="pdf-chip" href="' +
        l.pdfPath +
        '" target="_blank" rel="noopener noreferrer">' +
        '<span>📄</span> ' +
        l.number +
        ': ' +
        l.lessonTitle +
        '</a>'
      );
    }).join('');
  }

  function renderPdfModal() {
    pdfModalBody.innerHTML =
      '<div class="pdf-drawer-list">' +
      LESSONS.map(function (l) {
        return (
          '<div class="pdf-drawer-item">' +
          '  <div class="pdf-drawer-info">' +
          '    <span class="badge ' +
          l.badgeClass +
          '">' +
          l.number +
          '</span>' +
          '    <h4>' +
          l.icon +
          ' ' +
          l.lessonTitle +
          '</h4>' +
          '    <p>' +
          l.summaryPoints[0] +
          '</p>' +
          '  </div>' +
          '  <a class="btn btn-outline btn-sm" href="' +
          l.pdfPath +
          '" target="_blank" rel="noopener noreferrer">Abrir PDF ↗</a>' +
          '</div>'
        );
      }).join('') +
      '</div>';
  }

  function renderMissionsGrid() {
    missionsGrid.innerHTML = LESSONS.map(function (l) {
      const prog = state.lessons[l.id] || { progressPct: 0, bestScore: 0, completed: false };
      const statusText = prog.completed
        ? '★ CONCLUÍDA (' + prog.progressPct + '%)'
        : prog.progressPct > 0
        ? 'EM ANDAMENTO (' + prog.progressPct + '%)'
        : 'NÃO INICIADA';

      return (
        '<article class="mission-card" style="--card-accent:' +
        l.accent +
        '">' +
        '  <div>' +
        '    <div class="mission-head">' +
        '      <span class="badge ' +
        l.badgeClass +
        '">' +
        l.number +
        ' • ' +
        l.lessonTitle +
        '</span>' +
        '      <span class="mission-status ' +
        (prog.completed ? 'done' : '') +
        '">' +
        statusText +
        '</span>' +
        '    </div>' +
        '    <div class="mission-title-row">' +
        '      <div class="mission-icon" aria-hidden="true">' +
        l.icon +
        '</div>' +
        '      <div>' +
        '        <h3>' +
        l.gameTitle +
        '</h3>' +
        '        <div class="mission-subtitle">' +
        l.subtitle +
        '</div>' +
        '      </div>' +
        '    </div>' +
        '    <p class="mission-desc">' +
        l.description +
        '</p>' +
        '    <div class="topic-pills">' +
        l.topics
          .map(function (t) {
            return '<span class="topic-pill">' + t + '</span>';
          })
          .join('') +
        '    </div>' +
        '  </div>' +
        '  <div>' +
        '    <div class="mission-progress-block">' +
        '      <div class="mission-progress-meta">' +
        '        <span>Progresso na Aula</span>' +
        '        <span>Recorde: <strong>' +
        prog.bestScore +
        ' pts</strong> • ' +
        prog.progressPct +
        '%</span>' +
        '      </div>' +
        '      <div class="progress-track">' +
        '        <div class="progress-fill" style="width:' +
        prog.progressPct +
        '%; background:' +
        l.accent +
        '"></div>' +
        '      </div>' +
        '    </div>' +
        '    <div class="mission-actions">' +
        '      <button class="btn btn-primary btn-play" data-launch="' +
        l.id +
        '">▶ ' +
        (prog.completed ? 'Jogar Novamente' : 'Iniciar Missão') +
        '</button>' +
        '      <a class="btn btn-outline" href="' +
        l.pdfPath +
        '" target="_blank" rel="noopener noreferrer" title="Abrir PDF de ' +
        l.lessonTitle +
        '">📄 PDF</a>' +
        '    </div>' +
        '  </div>' +
        '</article>'
      );
    }).join('');

    missionsGrid.querySelectorAll('[data-launch]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        Audio.click();
        launchMission(btn.getAttribute('data-launch'));
      });
    });
  }

  function hideFeedback() {
    feedbackBox.classList.add('hidden');
    feedbackBox.classList.remove('is-success', 'is-error');
    pendingNext = null;
  }

  function showHub() {
    if (activeGame && typeof activeGame.destroy === 'function') {
      activeGame.destroy();
    }
    activeGame = null;
    activeLesson = null;
    hideFeedback();
    summaryModal.classList.add('hidden');

    viewGame.classList.remove('active');
    viewHub.classList.add('active');
    btnBackMenu.classList.add('hidden');

    updateHud();
    renderMissionsGrid();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function launchMission(lessonId) {
    const lesson = LESSONS.find(function (l) {
      return l.id === lessonId;
    });
    const gameModule = window.KernelOps.Games && window.KernelOps.Games[lessonId];
    if (!lesson || !gameModule) return;

    if (activeGame && typeof activeGame.destroy === 'function') {
      activeGame.destroy();
    }

    activeLesson = lesson;
    sessionScore = 0;
    sessionXpEarned = 0;
    sessionStreak = 0;
    hideFeedback();
    summaryModal.classList.add('hidden');

    gameLessonBadge.textContent = lesson.number;
    gameLessonBadge.className = 'badge ' + (lesson.badgeClass || '');
    gameTitle.textContent = lesson.icon + ' ' + lesson.gameTitle;
    gamePdfLink.href = lesson.pdfPath;
    gameScoreCounter.textContent = '0';
    gameComboCounter.textContent = '1x';
    gameProgressFill.style.width = '0%';
    gameProgressFill.style.background = lesson.accent;

    viewHub.classList.remove('active');
    viewGame.classList.add('active');
    btnBackMenu.classList.remove('hidden');

    let currentRoundNum = 1;
    let totalRoundNum = 1;

    const api = {
      audio: Audio,
      setRound: function (current, total) {
        currentRoundNum = current;
        totalRoundNum = total;
        hideFeedback();
        gameRoundCounter.textContent = current + '/' + total;
        const pct = Math.round(((current - 1) / total) * 100);
        gameProgressFill.style.width = pct + '%';
      },
      reportResult: function (res) {
        state.totalAttempts += 1;
        let gainedXp = 0;

        const partialPct = Math.round((currentRoundNum / totalRoundNum) * 85);
        if (state.lessons[lesson.id] && partialPct > state.lessons[lesson.id].progressPct) {
          state.lessons[lesson.id].progressPct = partialPct;
        }

        if (res.correct) {
          Audio.success();
          state.totalHits += 1;
          sessionStreak += 1;
          const mult = getComboMultiplier(sessionStreak);
          if (mult > state.bestCombo) state.bestCombo = mult;
          const basePts = res.points || 100;
          const earnedScore = Math.round(basePts * (1 + (mult - 1) * 0.25));
          gainedXp = Math.round(earnedScore * 0.65);
          sessionScore += earnedScore;
          sessionXpEarned += gainedXp;
          state.xp += gainedXp;
        } else {
          Audio.error();
          sessionStreak = 0;
          // Award tiny study XP for reviewing the explanation
          gainedXp = 15;
          sessionXpEarned += gainedXp;
          state.xp += gainedXp;
        }

        gameScoreCounter.textContent = sessionScore.toLocaleString('pt-BR');
        gameComboCounter.textContent = getComboMultiplier(sessionStreak) + 'x';
        saveState();
        updateHud();

        feedbackBox.classList.remove('hidden', 'is-success', 'is-error');
        feedbackBox.classList.add(res.correct ? 'is-success' : 'is-error');
        feedbackIcon.textContent = res.correct ? '✓' : '!';
        feedbackTitle.textContent = res.title || (res.correct ? 'Correto!' : 'Revise o conceito');
        feedbackXp.textContent = res.correct ? '+' + gainedXp + ' XP' : '+15 XP (Revisão)';
        feedbackText.innerHTML = res.explanation || '';

        pendingNext = res.onNext || null;
        btnFeedbackNext.focus({ preventScroll: true });
        feedbackBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      },
      finishMission: function (summary) {
        hideFeedback();
        Audio.victory();
        gameProgressFill.style.width = '100%';

        const accuracyPct = Math.round((summary.hits / summary.total) * 100);
        const completionBonus = accuracyPct >= 70 ? 120 : 50;
        state.xp += completionBonus;
        sessionXpEarned += completionBonus;

        const lp = state.lessons[lesson.id];
        lp.progressPct = Math.max(lp.progressPct, Math.max(accuracyPct, 60));
        if (accuracyPct >= 75) lp.progressPct = Math.max(lp.progressPct, 100);
        lp.bestScore = Math.max(lp.bestScore, sessionScore);
        lp.completed = true;

        saveState();
        updateHud();

        summaryBadge.textContent = lesson.number + ' • MISSÃO CONCLUÍDA';
        summaryBadge.className = 'badge ' + (lesson.badgeClass || '');
        summaryTitle.textContent = lesson.gameTitle + ' Finalizado!';
        summarySubtitle.textContent =
          accuracyPct >= 85
            ? 'Desempenho de Kernel Master! Você dominou os conceitos desta aula.'
            : accuracyPct >= 60
            ? 'Ótimo progresso! Revise os pontos abaixo e jogue de novo para alcançar 100%.'
            : 'Boa prática! Confira o resumo e o PDF da aula para consolidar antes da prova.';

        summaryScore.textContent = sessionScore.toLocaleString('pt-BR') + ' pts';
        summaryHits.textContent = summary.hits + ' / ' + summary.total + ' (' + accuracyPct + '%)';
        summaryXp.textContent = '+' + sessionXpEarned + ' XP';

        summaryTakeaways.innerHTML =
          '<h4>RESUMO PARA A PROVA — ' +
          lesson.lessonTitle.toUpperCase() +
          '</h4><ul>' +
          lesson.summaryPoints
            .map(function (pt) {
              return '<li>' + pt + '</li>';
            })
            .join('') +
          '</ul>';

        summaryModal.classList.remove('hidden');
      }
    };

    activeGame = gameModule.create(gameStage, api);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Event Wiring
  btnHomeLogo.addEventListener('click', function () {
    Audio.click();
    showHub();
  });

  btnBackMenu.addEventListener('click', function () {
    Audio.click();
    showHub();
  });

  btnFeedbackNext.addEventListener('click', function () {
    Audio.click();
    const fn = pendingNext;
    hideFeedback();
    if (typeof fn === 'function') fn();
  });

  // Press Enter to advance when feedback banner is visible
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !feedbackBox.classList.contains('hidden') && typeof pendingNext === 'function') {
      if (document.activeElement !== btnFeedbackNext) {
        e.preventDefault();
        btnFeedbackNext.click();
      }
    } else if (e.key === 'Escape') {
      if (!pdfModal.classList.contains('hidden')) {
        pdfModal.classList.add('hidden');
      }
    }
  });

  btnOpenPdfs.addEventListener('click', function () {
    Audio.click();
    renderPdfModal();
    pdfModal.classList.remove('hidden');
  });

  btnClosePdfs.addEventListener('click', function () {
    Audio.click();
    pdfModal.classList.add('hidden');
  });

  pdfModal.addEventListener('click', function (e) {
    if (e.target === pdfModal) pdfModal.classList.add('hidden');
  });

  btnSummaryReplay.addEventListener('click', function () {
    Audio.click();
    if (activeLesson) launchMission(activeLesson.id);
  });

  btnSummaryHub.addEventListener('click', function () {
    Audio.click();
    showHub();
  });

  function updateSfxIcon() {
    const on = Audio.isEnabled();
    btnToggleSfx.textContent = on ? '🔊' : '🔇';
    btnToggleSfx.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  btnToggleSfx.addEventListener('click', function () {
    Audio.toggle();
    updateSfxIcon();
  });

  btnResetProgress.addEventListener('click', function () {
    const ok = window.confirm('Deseja zerar todo o seu XP e progresso das aulas da Parte 2?');
    if (!ok) return;
    state = defaultState();
    saveState();
    updateHud();
    renderMissionsGrid();
  });

  // Initial Boot
  updateSfxIcon();
  renderQuickPdfs();
  renderMissionsGrid();
  updateHud();
})();
