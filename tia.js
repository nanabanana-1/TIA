/* ==========================================================================
   T.I.A — tia.js
   Camada de interação do site: progresso (XP, nível, ofensiva), recompensas,
   confete, avisos e animações. O quiz continua funcionando em CSS puro;
   este script só observa e enriquece.

   Uso: antes de </body> em painel.html e em todas as missaoN.html:
        <script src="tia.js" defer></script>
   ========================================================================== */
(() => {
  "use strict";

  /* ---------- Paleta (mesma do CSS do site) ---------- */
  const COR = ["#682BD7", "#B19CD9", "#E9E6FF", "#F2B8D8", "#9BE3C8"];
  const XP_POR_NIVEL = 100;
  const TOTAL_MISSOES = 12;
  const reduzMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Armazenamento (com fallback em memória) ---------- */
  const CHAVE = "tia:v1";
  const padrao = {
    nome: "",
    xp: 0,
    feitas: {},
    ofensiva: 0,
    ultimo: "",
    filtro: "todas",
  };
  let memoria = null;
  const ler = () => {
    try {
      return { ...padrao, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") };
    } catch {
      return memoria ? { ...memoria } : { ...padrao };
    }
  };
  const salvar = (estado) => {
    memoria = { ...estado };
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch {}
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hoje = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const ontem = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return hoje(d);
  };
  const nivelDe = (xp) => Math.floor(xp / XP_POR_NIVEL) + 1;
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  const ofensivaAtual = (e) =>
    e.ultimo === hoje() || e.ultimo === ontem() ? e.ofensiva : 0;

  const css = `
  @keyframes tia-entra{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
  @keyframes tia-balanca{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(7px)}60%{transform:translateX(-5px)}80%{transform:translateX(3px)}}
  @keyframes tia-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.12)}100%{transform:scale(1);opacity:1}}
  @keyframes tia-pulso{0%,100%{box-shadow:0 0 0 0 rgba(104,43,215,.55)}50%{box-shadow:0 0 0 10px rgba(104,43,215,0)}}
  @keyframes tia-flutua{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-5px) rotate(-3deg)}}
  @keyframes tia-brilho{0%{background-position:-200% 0}100%{background-position:200% 0}}

  .tia-entra{animation:tia-entra .55s cubic-bezier(.2,.8,.2,1) both}
  .tia-balanca{animation:tia-balanca .45s ease}
  .tia-pop{animation:tia-pop .4s cubic-bezier(.2,.9,.3,1.3) both}
  .tia-fala{animation:tia-entra .4s ease both}
  .tia__avatar{transition:transform .3s}
  .tia-falando .tia__avatar{animation:tia-flutua .8s ease 2}

  .card{transition:transform .25s ease,border-color .25s ease,box-shadow .25s ease}
  .mission-card:hover{transform:translateY(-4px);border-color:var(--branco);box-shadow:0 14px 30px -14px rgba(104,43,215,.7)}
  .btn{transition:transform .15s ease,filter .2s ease,box-shadow .2s ease}
  .btn:hover{transform:translateY(-2px);box-shadow:0 8px 20px -8px var(--roxo)}
  .btn:active{transform:translateY(0) scale(.98)}
  .opt{transition:transform .15s ease,border-color .2s ease,background .2s ease}
  .opt:hover{transform:translateY(-2px)}

  .xp-bar__fill{transition:width 1.1s cubic-bezier(.2,.8,.2,1);
    background:linear-gradient(90deg,var(--roxo),var(--lavanda),var(--roxo));background-size:200% 100%}
  .xp-bar__fill.tia-brilha{animation:tia-brilho 2.4s linear infinite}

  .tia-feita{border-color:var(--sx-num)!important}
  .tia-feita .mission-card__title::after{content:" ✓";color:var(--sx-num)}
  .tia-selo{align-self:flex-start;font-size:.75rem;font-weight:700;padding:2px 10px;border-radius:99px;
    background:var(--mancha);color:var(--sx-num);border:1px solid var(--sx-num)}
  .tia-proxima{border-color:var(--roxo)!important;animation:tia-pulso 2.2s ease-in-out infinite}
  .tia-proxima::before{content:"Próxima missão";align-self:flex-start;font-size:.75rem;font-weight:700;
    padding:2px 10px;border-radius:99px;background:var(--roxo);color:var(--branco)}
  .tia-contagem{display:block;margin-top:2px;font-size:.75rem;font-weight:400;color:var(--lavanda)}

  .tia-resumo{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;justify-content:space-between;
    margin-top:18px;font-size:.88rem;color:var(--lavanda)}
  .tia-link{background:none;border:0;color:var(--lavanda);font:inherit;text-decoration:underline;cursor:pointer}
  .tia-link:hover{color:var(--branco)}
  .title[data-editavel]{cursor:pointer}
  .title[data-editavel]:hover{filter:brightness(1.25)}

  .tia-avisos{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:50;
    display:grid;gap:10px;justify-items:center;width:max-content;max-width:calc(100vw - 32px);pointer-events:none}
  .tia-aviso{display:flex;align-items:center;gap:12px;padding:12px 18px;border-radius:99px;
    background:var(--cinza);color:var(--branco);border:1px solid var(--lavanda);
    box-shadow:0 12px 30px -10px rgba(0,0,0,.8);font-weight:700;animation:tia-entra .35s ease both}
  .tia-aviso--xp{background:var(--roxo);border-color:var(--roxo)}
  .tia-aviso--nivel{background:var(--mancha);border-color:var(--sx-num);color:var(--sx-num)}
  .tia-aviso--sai{opacity:0;transform:translateY(10px);transition:.35s}
  .tia-aviso small{font-weight:400;color:var(--lilas)}

  .tia-confete{position:fixed;inset:0;width:100%;height:100%;z-index:60;pointer-events:none}

  .tia-dialogo{border:1px solid var(--lavanda);border-radius:18px;padding:26px;background:var(--cinza);
    color:var(--lilas);width:min(92vw,380px);font-family:inherit}
  .tia-dialogo::backdrop{background:rgba(13,13,18,.78);backdrop-filter:blur(3px)}
  .tia-dialogo h2{color:var(--branco);margin-bottom:6px}
  .tia-dialogo p{font-size:.92rem;margin-bottom:14px}
  .tia-dialogo .form__input{margin-bottom:14px}
  .tia-dialogo__acoes{display:flex;gap:10px;justify-content:flex-end}

  @media (prefers-reduced-motion:reduce){
    *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
  }`;
  const estilo = document.createElement("style");
  estilo.textContent = css;
  document.head.appendChild(estilo);

  let pilha;
  function aviso(html, tipo = "", ms = 2600) {
    if (!pilha) {
      pilha = document.createElement("div");
      pilha.className = "tia-avisos";
      pilha.setAttribute("role", "status");
      pilha.setAttribute("aria-live", "polite");
      document.body.appendChild(pilha);
    }
    const el = document.createElement("div");
    el.className = `tia-aviso ${tipo ? "tia-aviso--" + tipo : ""}`;
    el.innerHTML = html;
    pilha.appendChild(el);
    setTimeout(() => {
      el.classList.add("tia-aviso--sai");
      setTimeout(() => el.remove(), 380);
    }, ms);
  }

  function confete(qtd = 150) {
    if (reduzMovimento) return;
    const cv = document.createElement("canvas");
    cv.className = "tia-confete";
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d");
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const L = (cv.width = innerWidth * dpr),
      A = (cv.height = innerHeight * dpr);
    const pecas = Array.from({ length: qtd }, () => ({
      x: L / 2 + (Math.random() - 0.5) * L * 0.25,
      y: A * 0.62,
      vx: (Math.random() - 0.5) * 16 * dpr,
      vy: (-Math.random() * 16 - 7) * dpr,
      g: (0.32 + Math.random() * 0.12) * dpr,
      r: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.3,
      w: (6 + Math.random() * 9) * dpr,
      h: (4 + Math.random() * 7) * dpr,
      cor: COR[(Math.random() * COR.length) | 0],
      vida: 1,
    }));
    (function quadro() {
      ctx.clearRect(0, 0, L, A);
      let vivas = 0;
      for (const p of pecas) {
        p.vy += p.g;
        p.vx *= 0.992;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        if (p.y > A * 0.85) p.vida -= 0.03;
        if (p.vida <= 0) continue;
        vivas++;
        ctx.save();
        ctx.globalAlpha = Math.max(p.vida, 0);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.cor;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      vivas ? requestAnimationFrame(quadro) : cv.remove();
    })();
  }

  function contar(el, ate, ms = 900) {
    if (!el) return;
    const de = Number(el.textContent) || 0;
    if (reduzMovimento || de === ate) {
      el.textContent = ate;
      return;
    }
    const t0 = performance.now();
    (function passo(t) {
      const k = Math.min((t - t0) / ms, 1);
      el.textContent = Math.round(de + (ate - de) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(passo);
    })(t0);
  }

  function registrarAtividade(e) {
    if (e.ultimo === hoje()) return e;
    e.ofensiva = e.ultimo === ontem() ? e.ofensiva + 1 : 1;
    e.ultimo = hoje();
    return e;
  }

  function iniciarPainel() {
    const estado = ler();
    const feitas = Object.keys(estado.feitas).length;

    const titulo = $(".title");
    const pintarNome = () => {
      if (titulo) titulo.textContent = `Olá, ${estado.nome || "aluno"}!`;
    };
    pintarNome();
    if (titulo) {
      titulo.dataset.editavel = "1";
      titulo.title = "Clique para mudar seu nome";
      titulo.tabIndex = 0;
      titulo.setAttribute("role", "button");
      const abrir = () =>
        pedirNome(estado.nome).then((n) => {
          if (n === null) return;
          estado.nome = n.trim().slice(0, 24);
          salvar(estado);
          pintarNome();
        });
      titulo.addEventListener("click", abrir);
      titulo.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          abrir();
        }
      });
      if (!estado.nome && !sessionStorage.getItem("tia:nome-pedido")) {
        try {
          sessionStorage.setItem("tia:nome-pedido", "1");
        } catch {}
        setTimeout(abrir, 500);
      }
    }

    const nivel = nivelDe(estado.xp);
    const noNivel = estado.xp % XP_POR_NIVEL;
    contar($("#stat-nivel"), nivel);
    contar($("#stat-xp"), estado.xp);
    contar($("#stat-ofensiva"), ofensivaAtual(estado));
    const barra = $("#xp-bar-fill");
    if (barra) {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          barra.style.width = `${(noNivel / XP_POR_NIVEL) * 100}%`;
          if (noNivel > 0) barra.classList.add("tia-brilha");
        }),
      );
    }
    const rotulo = $(".xp-bar__label");
    if (rotulo)
      rotulo.textContent = `${noNivel} / ${XP_POR_NIVEL} XP para o nível ${nivel + 1}`;
    const barraBox = $("#xp-bar");
    if (barraBox) {
      barraBox.setAttribute("role", "progressbar");
      barraBox.setAttribute("aria-valuemin", "0");
      barraBox.setAttribute("aria-valuemax", String(XP_POR_NIVEL));
      barraBox.setAttribute("aria-valuenow", String(noNivel));
    }

    const cartoes = $$(".mission-card");
    let proxima = null;
    cartoes.forEach((c, i) => {
      c.classList.add("tia-entra");
      c.style.animationDelay = `${i * 45}ms`;
      const n = (c.id.match(/\d+/) || [])[0];
      const botao = $(".btn", c);
      if (estado.feitas[n]) {
        c.classList.add("tia-feita");
        const selo = document.createElement("span");
        selo.className = "tia-selo";
        selo.textContent = `Concluída · +${estado.feitas[n]} XP`;
        c.insertBefore(selo, $(".mission-card__xp", c));
        if (botao) {
          botao.textContent = "Revisar Missão";
          botao.classList.add("btn--ghost");
        }
      } else if (!proxima && c.offsetParent !== null) {
        proxima = c;
      }
    });

    const resumo = document.createElement("div");
    resumo.className = "tia-resumo";
    resumo.innerHTML = `<span>${feitas} de ${TOTAL_MISSOES} missões concluídas</span>`;
    if (feitas || estado.xp) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tia-link";
      b.textContent = "Reiniciar progresso";
      b.addEventListener("click", () => {
        if (confirm("Apagar todo o seu progresso (XP, nível e missões)?")) {
          const nome = estado.nome;
          salvar({ ...padrao, nome });
          location.reload();
        }
      });
      resumo.appendChild(b);
    }
    barraBox && $(".xp-bar__label").after(resumo);

    const radios = $$(".track__input");
    radios.forEach((r) => {
      const v = r.value;
      const total =
        v === "todas"
          ? cartoes.length
          : cartoes.filter((c) => c.classList.contains(`mission-card--${v}`))
              .length;
      const s = document.createElement("span");
      s.className = "tia-contagem";
      s.textContent = `${total} missões`;
      r.parentElement.appendChild(s);
      r.checked = v === estado.filtro;
      r.addEventListener("change", () => {
        estado.filtro = v;
        salvar(estado);
        cartoes.forEach((c, i) => {
          c.classList.remove("tia-entra");
          void c.offsetWidth;
          c.style.animationDelay = `${i * 25}ms`;
          c.classList.add("tia-entra");
        });
        marcarProxima();
      });
    });
    if (!radios.some((r) => r.checked)) radios[0] && (radios[0].checked = true);

    function marcarProxima() {
      cartoes.forEach((c) => c.classList.remove("tia-proxima"));
      const alvo = cartoes.find(
        (c) =>
          !c.classList.contains("tia-feita") &&
          getComputedStyle(c).display !== "none",
      );
      if (alvo) alvo.classList.add("tia-proxima");
    }
    marcarProxima();
  }

  function pedirNome(atual = "") {
    return new Promise((resolve) => {
      const d = document.createElement("dialog");
      d.className = "tia-dialogo";
      d.innerHTML = `
        <form method="dialog">
          <h2>Como a T.I.A te chama?</h2>
          <p>Seu nome aparece no painel. Fica salvo só neste navegador.</p>
          <input class="form__input" name="nome" maxlength="24" autocomplete="given-name"
                 placeholder="Seu nome" aria-label="Seu nome" value="${atual.replace(/"/g, "&quot;")}">
          <div class="tia-dialogo__acoes">
            <button class="btn btn--ghost" value="cancelar" type="button" data-x>Agora não</button>
            <button class="btn" value="ok">Salvar</button>
          </div>
        </form>`;
      document.body.appendChild(d);
      const campo = $("input", d);
      $("[data-x]", d).addEventListener("click", () => d.close("cancelar"));
      d.addEventListener("close", () => {
        resolve(d.returnValue === "ok" ? campo.value : null);
        d.remove();
      });
      d.showModal();
      campo.focus();
      campo.select();
    });
  }

  function iniciarMissao() {
    const numero = (document.body.id.match(/\d+$/) || [])[0];
    const quiz = $("#quiz-missao");
    if (!numero || !quiz) return;

    const meta = $(".mission__meta");
    const xpMissao =
      Number(((meta && meta.textContent.match(/(\d+)\s*XP/)) || [])[1]) || 50;
    const estado = ler();
    let concluida = !!estado.feitas[numero];
    let encerrada = false;

    $$(".card, .editor").forEach((c, i) => {
      c.classList.add("tia-entra");
      c.style.animationDelay = `${i * 90}ms`;
    });
    if (concluida && meta) {
      meta.insertAdjacentHTML(
        "beforeend",
        ' · <strong style="color:var(--sx-num)">já concluída</strong>',
      );
    }

    /* Tentativa atual = última visível */
    const tentativaAtual = () => {
      const visiveis = $$(".attempt", quiz).filter(
        (a) => getComputedStyle(a).display !== "none",
      );
      return visiveis[visiveis.length - 1];
    };

    /* Reage a cada resposta */
    quiz.addEventListener("change", (ev) => {
      const radio = ev.target;
      if (!radio.matches('input[type="radio"]')) return;
      requestAnimationFrame(() => {
        const certo = radio.closest(".opt--ok") !== null;
        const bloco = radio.closest(".attempt");
        const ultima = bloco && bloco.classList.contains("g3");

        const blank = $(".blank");
        if (blank) {
          blank.classList.remove("tia-pop");
          void blank.offsetWidth;
          blank.classList.add("tia-pop");
        }

        const tia = $(".tia");
        if (tia) {
          tia.classList.add("tia-falando");
          setTimeout(() => tia.classList.remove("tia-falando"), 1700);
          const msg = $$(".msg", tia).find(
            (m) => getComputedStyle(m).display !== "none",
          );
          if (msg) {
            msg.classList.remove("tia-fala");
            void msg.offsetWidth;
            msg.classList.add("tia-fala");
          }
        }

        if (certo) return vitoria();
        const vida = $(`.life-${(bloco.id.match(/\d+$/) || [])[0]}`);
        if (vida) vida.classList.add("tia-pop");
        (tia || quiz).classList.remove("tia-balanca");
        void (tia || quiz).offsetWidth;
        (tia || quiz).classList.add("tia-balanca");
        if (ultima) {
          encerrada = true;
          aviso("Tentativas esgotadas. A T.I.A explica o conceito ao lado.");
        } else aviso("Quase! Leia a dica da T.I.A e tente de novo.");
      });
    });

    function vitoria() {
      encerrada = true;
      confete();
      const antes = nivelDe(estado.xp);
      const ok = $("#resultado-sucesso");
      if (ok) ok.classList.add("tia-entra");
      if (concluida) {
        aviso("Missão já concluída <small>· sem XP extra desta vez</small>");
        return;
      }
      estado.feitas[numero] = xpMissao;
      estado.xp += xpMissao;
      registrarAtividade(estado);
      salvar(estado);
      concluida = true;
      aviso(`+${xpMissao} XP <small>missão ${numero} concluída</small>`, "xp");
      const depois = nivelDe(estado.xp);
      if (depois > antes) {
        setTimeout(() => {
          aviso(
            `Nível ${depois}! <small>continue assim</small>`,
            "nivel",
            3400,
          );
          confete(220);
        }, 900);
      }
      if (estado.ofensiva > 1) {
        setTimeout(
          () =>
            aviso(
              `${estado.ofensiva} dias seguidos <small>sua ofensiva cresceu</small>`,
            ),
          1800,
        );
      }
    }

    /* "Enviar Resposta": só avisa se faltou escolher uma opção */
    const enviar = $("#btn-enviar");
    if (enviar) {
      enviar.addEventListener("click", (ev) => {
        if (encerrada) return;
        const atual = tentativaAtual();
        if (atual && !$("input:checked", atual)) {
          ev.preventDefault();
          const caixa = $(".options", atual);
          caixa.classList.remove("tia-balanca");
          void caixa.offsetWidth;
          caixa.classList.add("tia-balanca");
          aviso("Escolha uma opção antes de enviar.");
        }
      });
    }

    /* Atalhos: teclas 1 a 4 escolhem a opção da tentativa atual */
    document.addEventListener("keydown", (ev) => {
      if (encerrada || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (
        /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) &&
        document.activeElement.type !== "radio"
      )
        return;
      const n = Number(ev.key);
      if (!(n >= 1 && n <= 4)) return;
      const atual = tentativaAtual();
      if (!atual || $("input:checked", atual)) return;
      const alvo = $$('input[type="radio"]', atual)[n - 1];
      if (alvo) {
        alvo.click();
        alvo.focus({ preventScroll: true });
      }
    });

    const caixa = $(".options");
    if (caixa)
      caixa.setAttribute("title", "Dica: use as teclas 1 a 4 para escolher");
  }

  /* ---------- Início ---------- */
  const pronto = () => {
    if (document.body.id === "page-painel") iniciarPainel();
    else if (/^page-missao-\d+$/.test(document.body.id)) iniciarMissao();
  };
  document.readyState === "loading"
    ? document.addEventListener("DOMContentLoaded", pronto)
    : pronto();
})();
