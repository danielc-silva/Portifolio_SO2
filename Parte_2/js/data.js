/* ==========================================================================
   KERNEL OPS — Dados das Aulas da Parte 2 (Aulas 6 a 9) e Patentes
   ========================================================================== */

window.KernelOps = window.KernelOps || {};

window.KernelOps.LESSONS = [
  {
    id: 'aula6',
    number: 'AULA 06',
    gameTitle: 'Thread Guardian',
    lessonTitle: 'Sistemas Multithreading',
    subtitle: 'Simulador de Mutex, Deadlock & Mapeamento N:1 / 1:1 / M:N',
    description:
      'Controle o Mutex em tempo real para proteger a variável compartilhada saldo contra Condições de Corrida sem travar em Deadlock, e domine os modelos de mapeamento de threads.',
    icon: '🧵',
    accent: '#10b981',
    badgeClass: '',
    pdfPath: 'Aula_6/Sistemas%20Multithreading.pdf',
    pdfLabel: 'Aula 6 — Multithreading.pdf',
    topics: ['Mutex & Semáforo', 'Race Condition', 'Deadlock', 'N:1 / 1:1 / M:N', 'Thread Pool'],
    summaryPoints: [
      'Threads compartilham código, variáveis globais, heap e FDs; cada uma tem Stack, PC e registradores próprios.',
      'Concorrência intercala tarefas (time slicing, até 1 núcleo); Paralelismo executa simultaneamente (exige multicore).',
      'Mapeamentos: N:1 (bloqueio trava tudo), 1:1 (padrão Linux/Windows, paralelismo real) e M:N (equilíbrio complexo).',
      'Mutex protege a região crítica contra Condição de Corrida; liberar sempre (ex.: lock_guard) evita Deadlock.'
    ]
  },
  {
    id: 'aula7',
    number: 'AULA 07',
    gameTitle: 'Socket Rush',
    lessonTitle: 'Cliente-Servidor e Sockets',
    subtitle: 'Pipeline de Syscalls TCP, Roteador TCP vs. UDP & RPC',
    description:
      'Monte o fluxo exato das syscalls do Servidor e do Cliente TCP, roteie pacotes entre TCP e UDP conforme o cenário e domine RPC (stubs/marshaling) e loopback 127.0.0.1.',
    icon: '🔌',
    accent: '#06b6d4',
    badgeClass: 'badge-cyan',
    pdfPath: 'Aula_7/Cliente-Servidor%20e%20Programa%C3%A7%C3%A3o%20em%20Sockets.pdf',
    pdfLabel: 'Aula 7 — Sockets e Cliente-Servidor.pdf',
    topics: ['Syscalls TCP', 'TCP vs. UDP', 'RPC & Marshaling', 'Loopback 127.0.0.1', 'epoll O(1)'],
    summaryPoints: [
      'Servidor TCP: socket() → bind() → listen() → accept() → recv()/send() → close().',
      'Cliente TCP: socket() → connect() → send()/recv() → close() (usa porta > 1024; 127.0.0.1 é loopback).',
      'TCP (SOCK_STREAM) é confiável e ordenado; UDP (SOCK_DGRAM) é sem conexão, leve e focado em baixa latência.',
      'RPC usa um stub para empacotar parâmetros (marshaling) e abstrair a troca de mensagens pela rede.'
    ]
  },
  {
    id: 'aula8',
    number: 'AULA 08',
    gameTitle: 'SOR vs. SOD Classifier',
    lessonTitle: 'SOs de Rede e Distribuídos',
    subtitle: 'Classificação Rápida com Timer, Combo, Transparências & DFS',
    description:
      'Classifique cenários reais sob pressão de tempo entre SO de Rede (SOR), SO Distribuído (SOD) e Middleware/DFS para dominar autonomia, imagem única, NFS e microkernel.',
    icon: '🌐',
    accent: '#8b5cf6',
    badgeClass: 'badge-violet',
    pdfPath: 'Aula_8/SOs%20de%20Rede%20e%20Distribu%C3%ADdos.pdf',
    pdfLabel: 'Aula 8 — SOR e SOD.pdf',
    topics: ['SOR vs. SOD', 'Imagem Única', 'Transparências', 'Middleware', 'NFS Stateless'],
    summaryPoints: [
      'SOR e SOD são sistemas fracamente acoplados (CPU, memória local e relógio próprios em cada máquina).',
      'SOR tem alta autonomia e usuário vê IPs/hosts (ex.: SSH); SOD oferece imagem única e transparências.',
      'Transparências do SOD: acesso, localização, migração, concorrência/paralelismo e falhas/escalabilidade.',
      'Middleware (CORBA, HTTP, Pub/Sub), DFS/NFSv3 (servidor stateless + cache no cliente) e Microkernel viabilizam a distribuição.'
    ]
  },
  {
    id: 'aula9',
    number: 'AULA 09',
    gameTitle: 'RTOS Deadline Defense',
    lessonTitle: 'SOs de Tempo Real (RTOS)',
    subtitle: 'Controle de Admissão, Escalonamento RMS / EDF & Prioridades',
    description:
      'Atue como Controle de Admissão calculando Soma(Ci / Pi) <= 1, despache tarefas críticas via RMS ou EDF sem perder deadlines Hard Real-Time e resolva Inversão de Prioridades.',
    icon: '⏱️',
    accent: '#f59e0b',
    badgeClass: 'badge-amber',
    pdfPath: 'Aula_9/SOs%20de%20Tempo%20Real%20(RTOS).pdf',
    pdfLabel: 'Aula 9 — RTOS.pdf',
    topics: ['Hard vs. Soft RT', 'Soma(Ci/Pi) <= 1', 'RMS & EDF', 'Herança de Prioridade', 'Latências'],
    summaryPoints: [
      'RTOS prioriza previsibilidade e determinismo: acertar após o deadline conta como falha (Hard Real-Time = crítico).',
      'Latência de Evento = Latência de Interrupção (até ISR) + Latência de Despacho (troca para tarefa RT).',
      'Teste de escalonabilidade (Controle de Admissão): Soma(Ci / Pi) <= 1.',
      'RMS = prioridade estática (menor período); EDF = dinâmica (deadline mais próximo); Herança de Prioridade resolve Inversão.'
    ]
  }
];

window.KernelOps.RANKS = [
  { minXp: 0, name: 'USER_MODE' },
  { minXp: 400, name: 'THREAD_PILOT' },
  { minXp: 900, name: 'SOCKET_OPS' },
  { minXp: 1500, name: 'DIST_ARCHITECT' },
  { minXp: 2200, name: 'RTOS_GUARDIAN' },
  { minXp: 3000, name: 'KERNEL_MASTER' }
];
