# 💻 Portfólio — Sistemas Operacionais II (`Portifolio_SO2`)

Repositório de estudos, resumos e materiais práticos da disciplina de **Sistemas Operacionais II** (**IFSul — Câmpus Passo Fundo**), mantido em [`danielc-silva/Portifolio_SO2`](https://github.com/danielc-silva/Portifolio_SO2).

O conteúdo está organizado em duas etapas: fundamentos de **concorrência e sincronização** na **Parte 1** e **multithreading, sockets, sistemas distribuídos e tempo real (RTOS)** na **Parte 2**, acompanhada de uma aplicação web educativa interativa publicada no GitHub Pages.

---

## 📁 Parte 1 — Concorrência, Sincronização e Impasses

Fundamentos de processos, threads, condições de corrida, primitivas de sincronização e problemas clássicos de computação concorrente.

| Aula | Tema | Resumo do Conteúdo | Material |
| :--- | :--- | :--- | :--- |
| **Aula 0.1** | Processos, Threads e Gerências do SO | Conceito de processo vs. thread, introdução à programação concorrente e papel das gerências de processos, memória e E/S. | [Abrir Markdown](Parte_1/Aula%200.1/aula_0_1.md) |
| **Aula 0.2** | Condições de Corrida e Região Crítica | Exclusão mútua, exemplo do spooler de impressão, variáveis de bloqueio e solução em software pelo **Algoritmo de Peterson**. | [Abrir Markdown](Parte_1/Aula%200.2/aula_0_2.md) |
| **Aula 0.3** | Mutex, Semáforos e Problemas Clássicos | Lock Mutex, spinlock, semáforos binários e de contagem (`wait`/`signal`), **Produtor-Consumidor** e **Leitores-Escritores**. | [Abrir Markdown](Parte_1/Aula%200.3/aula_0_2.md) |
| **Aula 0.4** | Filósofos, Barbeiro Adormecido e Monitores | Problemas clássicos de alocação de recursos compartilhados, soluções com semáforos/mutex e sincronização de alto nível com **Monitores**. | [Abrir PDF](Parte_1/Aula%200.4/Aula_0_4.pdf) |
| **Aula 0.5** | Deadlock, Starvation e Livelock | Condições de Coffman, estratégias de tratamento (Avestruz, Prevenção, Evitação/Banqueiro, Detecção e Recuperação), *aging* e inversão de prioridade. | [Abrir PDF](Parte_1/Aula%200.5/Aula%200.5.pdf) |

---

## 📁 Parte 2 — Multithreading, Sockets, Distribuídos e RTOS

Conteúdos avançados da segunda etapa da disciplina, com materiais em PDF e o jogo educativo **Kernel Ops — Arcade de SO2** focado exclusivamente nas Aulas 6 a 9.

[![Jogar Arcade de SO2](https://img.shields.io/badge/🎮_ACESSAR_JOGOS_INTERATIVOS_%28PARTE_2%29-00C853?style=for-the-badge)](https://danielc-silva.github.io/Portifolio_SO2/Parte_2/)

| Aula | Tema | Resumo do Conteúdo | Material |
| :--- | :--- | :--- | :--- |
| **Aula 6** | Sistemas Multithreading | Recursos compartilhados (*heap*/globais) vs. privados (*stack*/PC/registradores), concorrência vs. paralelismo, modelos **N:1, 1:1 e M:N**, *Thread Pool*, Mutex/Semáforos, Deadlock e código em C++. | [Abrir PDF](Parte_2/Aula_6/Sistemas%20Multithreading.pdf) |
| **Aula 7** | Cliente-Servidor e Programação em Sockets | Paradigma cliente-servidor, **RPC** (*stubs* e *marshaling*), sockets (`IP + porta`, loopback `127.0.0.1`), **TCP vs. UDP**, ordem das syscalls (`socket`, `bind`, `listen`, `accept`, `connect`, `send`/`recv`, `close`) e `epoll`. | [Abrir PDF](Parte_2/Aula_7/Cliente-Servidor%20e%20Programa%C3%A7%C3%A3o%20em%20Sockets.pdf) |
| **Aula 8** | SOs de Rede (SOR) e Distribuídos (SOD) | Sistemas fracamente acoplados, autonomia vs. imagem única, transparências (acesso, localização, migração, concorrência e falhas), **Middleware**, **DFS/NFS** (*stateless*), DSM e Microkernel. | [Abrir PDF](Parte_2/Aula_8/SOs%20de%20Rede%20e%20Distribu%C3%ADdos.pdf) |
| **Aula 9** | SOs de Tempo Real (RTOS) | **Hard vs. Soft Real-Time**, deadlines, latência de interrupção e despacho, inversão e herança de prioridade (*Mars Pathfinder*), teste `Soma(Ci / Pi) <= 1`, controle de admissão, **RMS** e **EDF**. | [Abrir PDF](Parte_2/Aula_9/SOs%20de%20Tempo%20Real%20%28RTOS%29.pdf) |

### 🚀 Trabalho 2 — Sistemas Multithreading (Website Interativo)
Site interativo desenvolvido para o **Trabalho 2 de Sistemas Operacionais II**, seguindo os critérios **C.L.A.R.O.** (Corretude, Legibilidade, Acessibilidade, Rapidez e Objetividade), com simuladores visuais de concorrência/paralelismo, modelos N:1 / 1:1 / M:N, Mutex, calculadora da Lei de Amdahl e quiz.

[![Acessar Trabalho 2 - Sistemas Multithreading](https://img.shields.io/badge/🌐_ACESSAR_TRABALHO_2:_SISTEMAS_MULTITHREADING-2563EB?style=for-the-badge)](https://danielc-silva.github.io/Portifolio_SO2/Parte_2/Trabalho2/)

### 🕹️ Mini-Jogos Interativos (Parte 2)
Disponíveis em [`Parte_2/index.html`](Parte_2/index.html) e online no [GitHub Pages](https://danielc-silva.github.io/Portifolio_SO2/Parte_2/):

1. **🧵 Thread Guardian (Aula 6):** simulador em tempo real de proteção da variável compartilhada `saldo` com Mutex, prevenção de Deadlock e desafios visuais de mapeamento (`N:1`, `1:1`, `M:N`).
2. **🔌 Socket Rush (Aula 7):** montagem do fluxo de syscalls TCP (Servidor e Cliente), roteamento de pacotes entre **TCP** e **UDP**, além de cenários de RPC e loopback.
3. **🌐 SOR vs. SOD Classifier (Aula 8):** jogo de classificação rápida com temporizador e combo entre **SOR**, **SOD** e **Middleware / DFS**.
4. **⏱️ RTOS Deadline Defense (Aula 9):** Controle de Admissão com cálculo de utilização (`Soma(Ci / Pi) <= 1`), escalonamento **RMS** vs. **EDF** e mitigação de Inversão de Prioridades.

---

## 🗂️ Estrutura do Repositório

```text
Portifolio_SO2/
├── README.md
├── Parte_1/
│   ├── Aula 0.1/aula_0_1.md
│   ├── Aula 0.2/aula_0_2.md
│   ├── Aula 0.3/aula_0_2.md
│   ├── Aula 0.4/Aula_0_4.pdf
│   └── Aula 0.5/Aula 0.5.pdf
└── Parte_2/
    ├── index.html
    ├── css/style.css
    ├── js/
    │   ├── audio.js
    │   ├── data.js
    │   ├── game.js
    │   └── games/
    │       ├── threadGuardian.js
    │       ├── socketRush.js
    │       ├── sorSodClassifier.js
    │       └── rtosDefense.js
    ├── Trabalho2/
    │   ├── index.html
    │   ├── css/style.css
    │   └── js/app.js
    ├── Aula_6/Sistemas Multithreading.pdf
    ├── Aula_7/Cliente-Servidor e Programação em Sockets.pdf
    ├── Aula_8/SOs de Rede e Distribuídos.pdf
    └── Aula_9/SOs de Tempo Real (RTOS).pdf
```
