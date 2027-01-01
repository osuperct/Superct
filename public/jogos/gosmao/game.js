
(function () {
  "use strict";
  var canvas = document.getElementById("game");
  /* Aberto direto no navegador (Chrome do celular, arquivo baixado,
     link público) a página é a janela principal; dentro do
     aplicativo ela roda embutida (iframe). Isso muda tudo na TV:
     no Chrome de verdade a tela cheia nativa funciona (sem tela
     verde), esconde a barra de endereço e enche a televisão; a
     tela verde só acontecia no webview do aplicativo.
     ATENÇÃO (tela preta, 2026-12-23): dentro do aplicativo a página
     também pode ser a janela principal do webview (self === top),
     então só isso NÃO basta para saber que é o Chrome. Quando o
     JOGAR passou a pedir tela cheia sozinho, no aplicativo ele
     entrou na tela cheia nativa do webview, que só pinta o fundo
     da página — antes verde-escuro ("tela verde"), agora preto,
     porque o fundo virou preto para as bordas da TV. Por isso o
     webview do aplicativo é detectado pelo agente do navegador e
     tratado como embutido: lá dentro, nada de tela cheia nativa
     (nem no JOGAR, nem no botão da TV — lá é o Modo TV).
     E AINDA ASSIM deu tela preta no aplicativo (2026-12-23, à
     noite): o agente do aplicativo não traz nenhuma das marcas
     acima e a página é a janela principal, então ele era
     confundido com o Chrome e o JOGAR pedia a tela cheia nativa.
     Correção definitiva: inverter a lógica — só é "navegador de
     verdade" quem se IDENTIFICA positivamente como tal (marca
     Google Chrome/Edge/Samsung/Opera no userAgentData, ou
     computador com ponteiro fino). Celular sem identificação
     positiva é tratado como aplicativo: abre direto na capa, o
     botão amarelo gira por CSS preenchendo a tela e nada de
     tela cheia nativa. No Chrome de verdade nada muda. */
  function isInAppWebView() {
    var ua = navigator.userAgent || "";
    /* Android WebView (o do aplicativo): "; wv)" no agente;
       o Chrome de verdade nunca traz isso */
    if (/; wv\)/.test(ua)) return true;
    /* webviews de outros aplicativos (redes sociais etc.) */
    if (/(FBAN|FBAV|FB_IAB|Instagram|MicroMessenger|Snapchat|TikTok|Muse)/i.test(ua)) return true;
    /* iOS: WKWebView não traz o token Safari/ que o Safari e o
       Chrome do iPhone trazem */
    if (/(iPhone|iPad|iPod)/.test(ua) && /AppleWebKit/.test(ua) &&
        !/Safari\//.test(ua)) return true;
    /* pontes nativas que só existem dentro de aplicativo */
    if (window.ReactNativeWebView) return true;
    if (window.webkit && window.webkit.messageHandlers &&
        Object.keys(window.webkit.messageHandlers).length) return true;
    return false;
  }
  function isTopLevelBrowser() {
    if (isInAppWebView()) return false;
    /* identificação POSITIVA do navegador: o Chrome de verdade
       (e Edge/Samsung/Opera) declara a própria marca; o webview
       do aplicativo declara "Android WebView"/só "Chromium", ou
       nem declara nada. Sem marca de navegador, não é Chrome.
       ATENÇÃO (TV, 2026-12-23): o link publicado abre o jogo
       EMBUTIDO (iframe) dentro da página do link. Antes, estar
       embutido já desqualificava o navegador: o Victor entrou
       pelo Google (Chrome), espelhou na TV e nunca ficou em
       tela cheia, porque o jogo se achava "dentro do aplicativo"
       e só oferecia o Modo TV, sem pedir a tela cheia nativa.
       Quem tem marca positiva de navegador é navegador de
       verdade mesmo embutido — a tela cheia pedida de dentro do
       quadro funciona quando a página do link permite, e se ela
       não permitir, o botão da TV cai para o Modo TV (guia de
       virar o celular e reespelhar). Dentro do aplicativo nada
       muda: lá não há marca positiva, então continua sem tela
       cheia nativa (era a tela preta). */
    var uad = navigator.userAgentData;
    if (uad && uad.brands && uad.brands.length) {
      for (var i = 0; i < uad.brands.length; i++) {
        if (/Google Chrome|Microsoft Edge|Samsung Internet|Opera/.test(
              uad.brands[i].brand || "")) return true;
      }
      return false;
    }
    /* sem userAgentData (Safari/Firefox/TV): embutido sem marca
       positiva continua sendo tratado como aplicativo */
    try { if (window.self !== window.top) return false; } catch (e) { return false; }
    /* computador/TV (ponteiro fino ou nenhum) segue como
       navegador de verdade, com tela cheia; celular sem
       identificação positiva = aplicativo, sem tela cheia
       nativa (era a tela preta) */
    return !(window.matchMedia &&
             window.matchMedia("(pointer: coarse)").matches);
  }
  /* navegador da própria televisão (Chrome do Android TV/Google
     TV, Tizen, webOS...): não tem toque (ponteiro fino/nenhum),
     então o JOGAR precisa pedir a tela cheia para ele também,
     senão o jogo abre com as barras do navegador da TV */
  function isTvBrowser() {
    return /(Android TV|GoogleTV|SMART-TV|SmartTV|Tizen|Web0S|webOS|BRAVIA|CrKey)/i
      .test(navigator.userAgent || "");
  }
  /* ---------- Bloqueio da página do link público ----------
     Confirmado no celular do Victor (2026-12-23): pelo link no
     Google/Chrome, o jogo ficou na horizontal mas com o endereço
     e as barras de cima e de baixo, e o controle NÃO conectou;
     entrando sem ser pelo link (dentro do aplicativo), o
     controle conecta. Os dois sintomas juntos têm uma causa só:
     a página do link público embute o jogo num quadro (iframe)
     de outra origem SEM liberar "fullscreen" nem "gamepad" para
     ele. Sem essa liberação, o Chrome recusa a tela cheia
     (document.fullscreenEnabled === false: as barras ficam) e
     esconde o controle (getGamepads vazio, sem evento de
     conexão). Nenhum código dentro do jogo consegue furar isso:
     quem libera é a página que embute. Então o jogo agora
     DETECTA o bloqueio e para de prometer o que o link não
     entrega: o botão azul vira "TV + CONTROLE" e abre o guia
     com o caminho que funciona (dentro do aplicativo, onde o
     controle conecta), e o aviso do controle na capa explica o
     bloqueio em vez de mandar reconectar à toa. Se um dia a
     página do link liberar as permissões, a detecção desliga
     sozinha e a tela cheia/controle pelo link voltam a valer. */
  function isEmbedded() {
    try { return window.self !== window.top; } catch (e) { return true; }
  }
  function featureAllowed(name) {
    try {
      var pp = document.permissionsPolicy || document.featurePolicy;
      if (pp && pp.allowsFeature) return !!pp.allowsFeature(name);
    } catch (e) {}
    return null; /* navegador sem a consulta: não dá para afirmar */
  }
  function linkBlocksFullscreen() {
    return isEmbedded() && isTopLevelBrowser() &&
      document.fullscreenEnabled === false &&
      !document.webkitFullscreenEnabled;
  }
  function linkBlocksGamepad() {
    return isEmbedded() && featureAllowed("gamepad") === false;
  }
  function linkBlocked() {
    return linkBlocksFullscreen() || linkBlocksGamepad();
  }
  if (isTopLevelBrowser()) document.body.classList.add("browser");
  var ctx = canvas.getContext("2d", { alpha: false });
  /* Câmera afastada (zoom out): o jogo roda num mundo virtual mais largo
     que a tela do celular, então dá para ver bem mais cenário à frente —
     cones, bases e coletáveis aparecem com antecedência. Na horizontal o
     mundo virtual é ainda mais largo, aproveitando a tela deitada. */
  var W = 0, H = 0, groundY = 0, DPR = 1, viewScale = 1, cssW = 0, cssH = 0;
  /* Fluidez na horizontal (reclamação do Victor: personagens
     movimentando travados deitado). Deitado, o contêiner girado por
     CSS + o cenário bem mais largo pesam bem mais no celular, então:
     o teto de resolução cai um pouco só na horizontal com toque e,
     se mesmo assim os quadros vierem lentos, a resolução interna
     desce em degraus sozinha até o movimento ficar liso (o desenho
     continua o mesmo, só um pouco mais macio). Na vertical e no
     computador nada muda. */
  var perfScale = 1, perfFrames = 0, perfMs = 0, perfCooldownUntil = 0;
  function renderDPR() { return DPR * (cssW > cssH ? perfScale : 1); }
  function applyCanvasSize() {
    var rd = renderDPR();
    canvas.width = Math.max(1, Math.round(cssW * rd));
    canvas.height = Math.max(1, Math.round(cssH * rd));
    ctx.setTransform(rd * viewScale, 0, 0, rd * viewScale, 0, 0);
  }
  function adaptPerf(ts, rawMs) {
    if (cssW <= cssH || perfScale <= 0.58) return;
    if (state !== "playing" && state !== "winScene" && state !== "caughtScene") {
      perfFrames = 0; perfMs = 0; return;
    }
    if (rawMs < 4 || rawMs > 90 || ts < perfCooldownUntil) return;
    perfFrames++; perfMs += rawMs;
    if (perfFrames >= 24) {
      var avg = perfMs / perfFrames;
      perfFrames = 0; perfMs = 0;
      if (avg > 21) { /* abaixo de ~47 quadros/s: alivia um degrau */
        perfScale = Math.max(0.58, perfScale - (avg > 34 ? 0.22 : 0.14));
        perfCooldownUntil = ts + 1400;
        applyCanvasSize(); /* antes do draw(): sem piscar a tela */
      }
    }
  }

  function resize() {
    var wrapEl = document.getElementById("wrap");
    var newCssW = wrapEl.clientWidth || window.innerWidth;
    var newCssH = wrapEl.clientHeight || window.innerHeight;
    if (newCssW === cssW && newCssH === cssH && W > 0) return;
    /* teto de pixels do canvas (~4,2 MP): em tela cheia numa TV ou
       monitor grande, backing store gigante pode virar superfície
       que não pinta direito ao espelhar (tela verde); o teto mantém
       a imagem nítida sem pesar */
    var coarsePtr = !!(window.matchMedia &&
      window.matchMedia("(pointer: coarse)").matches);
    var dprCap = (coarsePtr && newCssW >= newCssH * 1.25) ? 1.75 : 2;
    DPR = Math.min(dprCap, window.devicePixelRatio || 1,
      Math.max(1, Math.sqrt(4200000 / Math.max(1, newCssW * newCssH))));
    var oldW = W, oldGroundY = groundY;
    cssW = newCssW; cssH = newCssH;
    var aspect = cssW / Math.max(1, cssH);
    /* campo de visão bem mais aberto: mundo virtual bem mais largo que a
       tela, na vertical e na horizontal, para ver cones, lama e bases
       chegando com bastante antecedência */
    var vw = aspect <= 0.6 ? 820 : aspect >= 1.6 ? 1470 : 820 + (aspect - 0.6) * 650;
    viewScale = cssW / vw;
    if (viewScale > 0.95) { vw = cssW / 0.95; viewScale = 0.95; }
    W = vw; H = cssH / viewScale;
    /* chão mais alto: a ação fica acima dos botões de toque */
    var groundH = aspect < 0.85 ? clamp(H * 0.21, 250, 330)
      : aspect < 1.25 ? clamp(H * 0.22, 150, 240)
      : clamp(H * 0.25, 108, 152);
    groundY = H - groundH;
    applyCanvasSize();
    /* girou o celular no meio da partida: remapeia tudo para a nova vista */
    if (oldW > 0 && typeof player !== "undefined" && player) {
      var fx = W / oldW, dy = groundY - oldGroundY;
      player.x *= fx; player.y += dy;
      if (gosmao) { gosmao.x *= fx; if (gosmao.waitX) gosmao.waitX *= fx; }
      platforms.forEach(function (pl) { pl.x *= fx; pl.w *= fx; pl.y += dy; });
      bases.forEach(function (b) { b.x *= fx; b.w = baseW(); });
      items.forEach(function (it) { it.x *= fx; it.y += dy; });
      cones.forEach(function (c) { c.x *= fx; });
      muds.forEach(function (m) { m.x *= fx; m.w *= fx; });
      if (player.baseLock) player.lockOffset *= fx;
      burps.forEach(function (b) { b.x *= fx; b.y += dy; if (b.baseY !== undefined) b.baseY += dy; });
      particles.forEach(function (pt) { pt.x *= fx; pt.y += dy; });
      texts.forEach(function (t) { t.x *= fx; t.y += dy; });
      if (shower) shower.x *= fx;
      if (attack && attack.front > -200) attack.front *= fx;
    }
  }
  /* ================= Horizontal: giro manual robusto + reserva =================
     No celular do Victor (Android, webview do app) tocar em "Jogar na
     horizontal" deixava a tela verde escura, só o fundo, sem o jogo.
     Causas prováveis nesse ambiente: o pedido de tela cheia / trava de
     orientação do webview (promessa que trava ou vista em tela cheia
     que só pinta o fundo) e o contêiner girado posicionado fora da
     área visível. Correção, sem depender de dvh/vw/vh:
     1) nada de tela cheia nem trava de orientação — o toque gira o
        contêiner 90° na hora, com largura/altura/left/top em PIXELS
        calculados de window.innerWidth/innerHeight (visualViewport
        quando existe), position fixed e transform-origin explícito;
     2) depois de girar, confere o retângulo real do contêiner: se ele
        não cobrir a tela, cai sozinho para a reserva;
     3) reserva: horizontal embutida — jogo largo em faixa 16:9 no meio
        da tela em pé, maior possível, sem girar nada. O botão
        "🟩 Tela verde? Toque aqui" leva para ela na mão também.
     Se o aparelho girar de verdade (rotação liberada), o giro manual é
     desfeito para não girar duas vezes. Como o giro é no contêiner pai,
     canvas, HUD, botões e toques acompanham. Quem deita o celular para
     o outro lado usa "🔄 Virar o lado". */
  var manualLand = false;   /* giro manual por CSS ligado */
  var manualFlip = false;   /* giro manual para o outro lado (-90°) */
  var embeddedLand = false; /* horizontal embutida 16:9 (reserva) */
  var nativeLocked = false; /* a tela está deitada de verdade */
  var landGen = 0;          /* invalida verificações antigas do giro */

  function availSize() {
    /* tela INTEIRA da janela, sem descontar nada: descontar a
       barra de baixo do aplicativo deixava uma faixa preta e o
       jogo não preenchia a tela na horizontal (reclamação do
       Victor dentro do aplicativo, 2026-12-23). Girado, o
       contêiner fixo cobre a janela toda; os botões de toque já
       têm respiro próprio nas bordas. */
    var w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) {
      var vv = window.visualViewport;
      w = (vv && vv.width) || 360;
      h = (vv && vv.height) || 640;
    }
    return { w: Math.max(200, Math.round(w)), h: Math.max(200, Math.round(h)) };
  }
  function applyLayout() {
    var land = manualLand || embeddedLand || (window.matchMedia &&
      window.matchMedia("(orientation: landscape) and (max-height: 620px)").matches);
    document.body.classList.toggle("land", !!land);
    var wrapEl = document.getElementById("wrap");
    if (manualLand) {
      var a = availSize();
      /* deitado: largura = altura da tela em pé, altura = largura dela,
         centro do contêiner exatamente no centro da tela visível */
      wrapEl.style.position = "fixed";
      wrapEl.style.margin = "0";
      wrapEl.style.width = a.h + "px";
      wrapEl.style.height = a.w + "px";
      wrapEl.style.left = Math.round(a.w / 2) + "px";
      wrapEl.style.top = Math.round(a.h / 2) + "px";
      wrapEl.style.transformOrigin = "50% 50%";
    } else if (embeddedLand) {
      var b = availSize();
      var eh = Math.min(b.h, Math.round(b.w * 9 / 16));
      wrapEl.style.position = "fixed";
      wrapEl.style.margin = "0";
      wrapEl.style.width = b.w + "px";
      wrapEl.style.height = eh + "px";
      wrapEl.style.left = "0px";
      wrapEl.style.top = Math.round((b.h - eh) / 2) + "px";
      wrapEl.style.transformOrigin = "50% 50%";
    } else {
      wrapEl.style.position = ""; wrapEl.style.margin = "";
      wrapEl.style.width = ""; wrapEl.style.height = "";
      wrapEl.style.left = ""; wrapEl.style.top = "";
      wrapEl.style.transformOrigin = "";
    }
  }
  /* força o canvas a redimensionar/redesenhar mesmo se o tamanho
     calculado coincidir com o anterior (o loop redesenha todo quadro) */
  function forceResize() { cssW = 0; cssH = 0; resize(); }
  function updateLandButtons() {
    var label = (manualLand || embeddedLand || nativeLocked || tvMode ||
                 (isFullscreen() && window.innerWidth > window.innerHeight))
      ? "📱↕️ Voltar para vertical" : "📱↔️ Jogar na horizontal";
    var btns = document.querySelectorAll(".landBtn");
    for (var i = 0; i < btns.length; i++) btns[i].textContent = label;
    var eb = document.getElementById("btnEmbedSide");
    if (eb) eb.textContent = embeddedLand
      ? "↻ Tentar girar a tela" : "⬛ Tela preta? Toque aqui";
    updateFsButtons();
  }
  function setManualLand(on, quiet) {
    manualLand = on;
    if (on) { embeddedLand = false; document.body.classList.remove("embedded-land"); }
    document.body.classList.toggle("manual-land", on);
    applyLayout();
    forceResize();
    updateLandButtons();
    if (on && !quiet && (state === "cover" || state === "hero" || state === "playing")) {
      banner("📱↔️ MODO HORIZONTAL!<small>Vire o celular deitado! Ficou de cabeça para baixo? Toque em 🔄 Virar o lado</small>", 3600);
    }
  }
  function setEmbeddedLand(on, quiet) {
    embeddedLand = on;
    if (on) { manualLand = false; document.body.classList.remove("manual-land"); }
    document.body.classList.toggle("embedded-land", on);
    applyLayout();
    forceResize();
    updateLandButtons();
    if (on && !quiet && (state === "cover" || state === "hero" || state === "playing" || state === "paused")) {
      banner("📱↔️ HORIZONTAL NA TELA!<small>O jogo ficou largo aqui mesmo, sem precisar virar o celular</small>", 3600);
    }
  }
  /* confere se o contêiner girado realmente cobre a tela visível;
     se ficou fora ou pequeno (tela verde), cai para a faixa 16:9 */
  function verifyManualLand(gen) {
    function check() {
      if (gen !== landGen || !manualLand) return;
      var a = availSize();
      var wrapEl = document.getElementById("wrap");
      var r = wrapEl.getBoundingClientRect();
      var ok = r.width >= a.w * 0.85 && r.height >= a.h * 0.85 &&
               r.left <= a.w * 0.15 && r.top <= a.h * 0.15 &&
               r.right >= a.w * 0.85 && r.bottom >= a.h * 0.85 &&
               /* o contêiner em si (sem o giro) tem que estar
                  deitado: largura de layout maior que a altura.
                  ATENÇÃO: o retângulo girado na tela em pé fica
                  MAIS ALTO que largo (é a tela em pé coberta) —
                  conferir r.width > r.height aqui derrubava TODO
                  giro bom para a faixa 16:9, e o jogo nunca
                  preenchia a tela na horizontal no aplicativo */
               wrapEl.offsetWidth > wrapEl.offsetHeight;
      /* sem teste de elementFromPoint no centro: aviso/botão de
         resgate por cima derrubava o giro bom para a faixa 16:9
         (que NÃO preenche a tela) mesmo com a geometria certa.
         Só cai para a faixa se o retângulo girado realmente não
         cobrir a tela. */
      if (!ok) setEmbeddedLand(true);
    }
    requestAnimationFrame(function () { setTimeout(check, 80); });
    /* confere de novo depois que a vista assenta: no webview o
       tamanho visível muda atrasado e o giro pode sair do lugar */
    setTimeout(check, 750);
  }
  function exitFullscreenSafe() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        var p = document.exitFullscreen();
        if (p && p.catch) p.catch(function () {});
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch (e) {}
  }
  function unlockOrientationSafe() {
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } catch (e) {}
  }

  /* ================= TV espelhada: Modo TV (celular) / tela cheia (PC) =================
     Espelhando o celular em pé na TV, o modo horizontal manual (giro
     por CSS) aparece DEITADO dentro da TV, porque a TV recebe o quadro
     em pé do celular com o jogo girado dentro dele. Para a imagem ir
     direita e preencher a TV, quem tem que mandar o quadro deitado é
     o próprio celular — e isso depende da ORDEM: virar o celular
     deitado (rotação automática ligada) e só então começar a
     espelhar, para a sessão com a TV já nascer deitada. Espelhar em
     pé e girar depois mantém o quadro em pé na TV.
     A tela cheia NATIVA do navegador foi tentada duas vezes no
     celular do Victor (Xiaomi, dentro do app) e nas duas deu TELA
     VERDE na TV: primeiro pedida só no #wrap com trava de orientação,
     depois na página inteira com a trava atrasada. O jogo continuava
     rodando por trás (quadros e tamanhos certos), mas a superfície
     em tela cheia do webview só pintava o fundo verde-azulado — isso
     a página não consegue consertar nem detectar. Então, no celular
     (ponteiro grosso), o botão da TV NÃO pede mais tela cheia nativa
     nem trava de orientação: ele liga o MODO TV — sem giro por CSS
     (o vídeo do Victor mostrou o giro manual deitado na faixa da
     TV), com o guia passo a passo e o estado ao vivo da tela para
     ele deitar o celular de verdade e só então (re)espelhar. Sem
     tela cheia nativa, sem tela verde, sem imagem deitada na faixa.
     No computador (ponteiro fino, ex.: HDMI na TV) a tela cheia de
     verdade continua, pedida na página inteira, com vigia de quadros
     e conferência de cobertura; se não liberar, mantém o modo que
     estava e avisa, sem travar nada. */
  var fsPending = false;      /* pedido de tela cheia em andamento */
  var fsWanted = false;       /* foi a gente que pediu (para o aviso) */
  var fsPrevLand = null;      /* "manual" | "embedded" | null: modo de antes */
  var fsRestoreOnExit = false;/* verificação falhou: restaurar ao sair */
  var fsVerifyTimer = null;
  var fsLockTimer = null;     /* trava de orientação atrasada (1x só) */
  var fsRescueTimer = null;   /* botão de resgate nos 1ºs segundos */
  var fsWatchGen = 0;         /* invalida vigias de quadros antigos */
  var tvMode = false;         /* Modo TV do celular (sem tela cheia nativa) */
  var tvNativeToasted = false;/* já avisou que deitou de verdade no Modo TV */
  var tvGuideOpen = false;    /* guia passo a passo do Modo TV na tela */
  var tvGuideVariant = "app"; /* "app" (dentro do aplicativo) | "link" (link no Google, bloqueado) */
  var linkBlockedToasted = false; /* aviso do bloqueio do link: 1x por sessão */

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  /* celular/tablet: é onde a tela cheia nativa deu tela verde 2x */
  function isCoarsePointer() {
    return !!(window.matchMedia &&
      window.matchMedia("(pointer: coarse)").matches);
  }
  function updateFsButtons() {
    var on = isFullscreen();
    var coarse = isCoarsePointer();
    var label = on ? "⛶ SAIR DA TELA CHEIA"
      : (coarse && !isTopLevelBrowser())
        ? (tvMode ? "📺 SAIR DO MODO TV" : "📺 MODO TV")
        /* pelo link bloqueado, prometer "TELA CHEIA" era o erro:
           o botão abre o guia do caminho que funciona */
        : (coarse && linkBlocked())
          ? (tvMode ? "📺 SAIR DO MODO TV" : "📺 TV + CONTROLE")
          : "⛶ TELA CHEIA (TV)";
    var btns = document.querySelectorAll(".fsBtn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].textContent = label;
      btns[i].setAttribute("aria-label", label);
    }
    var hud = document.getElementById("btnFsHud");
    if (hud) {
      hud.textContent = (on || tvMode) ? "✕"
        : (coarse && (!isTopLevelBrowser() || linkBlocked())) ? "📺" : "⛶";
      hud.classList.toggle("fsOn", on || tvMode);
      hud.setAttribute("aria-label", label);
      hud.setAttribute("title", label + " — tecla F ou △/Y no controle");
    }
    document.body.classList.toggle("fs", on);
  }
  function lockLandscapeSafe() {
    /* Nunca travar a orientação: junto com a tela cheia nativa, a
       trava é a suspeita da tela verde no celular do Victor. Quem
       deita o aparelho é ele, com a rotação automática ligada. */
  }
  /* Modo TV (celular): NADA de giro por CSS aqui. O vídeo do Victor
     (2026-12-23) mostrou o resultado do giro manual espelhado: a TV
     recebe o quadro EM PÉ do celular e o jogo aparece DEITADO numa
     faixa vertical no meio da televisão — no celular segurando
     deitado parecia certo, na TV não enche nunca. Quem tem que
     deitar é a TELA do celular (rotação automática), e o
     espelhamento tem que (re)começar depois disso. Como a página não
     gira a tela do aparelho (tela cheia nativa deu tela verde 2x
     neste webview), o Modo TV agora:
     1) desfaz qualquer giro por CSS — imagem direita, legível até
        na faixa, nunca deitada dentro dela;
     2) abre o guia passo a passo com o estado AO VIVO da tela
        (vermelho = em pé/faixa, verde = deitado/pode espelhar);
     3) quando a tela deita de verdade, o layout largo já assume
        sozinho e o guia confirma: espelhe (de novo) agora. */
  function isNativeLandscape() {
    return window.innerWidth > window.innerHeight + 20;
  }
  function fillTvGuide() {
    /* dois guias no mesmo painel: dentro do aplicativo (virar o
       celular e reespelhar) e pelo link bloqueado (explicar por
       que as barras ficam e o controle não conecta no Google, e
       mostrar o caminho que funciona) */
    var title = document.getElementById("tvGuideTitle");
    var steps = document.getElementById("tvGuideSteps");
    var warn = document.getElementById("tvGuideWarn");
    if (tvGuideVariant === "link") {
      title.textContent = "📺 TV + CONTROLE";
      steps.innerHTML =
        "<li><b>Não é defeito do controle nem do jogo:</b> a página do link público embute o jogo e <b>não libera tela cheia nem controle</b> para ele. Por isso, pelo Google, o endereço e as barras de cima e de baixo continuam na horizontal e o controle não conecta.</li>" +
        "<li><b>Para TV com controle:</b> abra o jogo <b>dentro do aplicativo</b> (sem ser pelo link) — lá o controle conecta. Ligue a <b>rotação automática</b>, vire o celular deitado e <b>só então espelhe</b>; se já espelhava, pare e espelhe de novo deitado.</li>" +
        "<li><b>Pelo link</b> dá para jogar <b>no toque</b>: vire o celular deitado e espelhe. A imagem vai larga, mas as barras de cima e de baixo continuam aparecendo na TV.</li>";
      warn.innerHTML = "⚠️ Reconectar o controle ou apertar botão pelo link <b>não resolve</b> enquanto a página do link não liberar. Quer jogar agora mesmo assim? Feche este guia e toque em <b>JOGAR</b> — no toque funciona.";
    } else {
      title.textContent = "📺 MODO TV";
      steps.innerHTML =
        "<li><b>Ligue a rotação automática</b> do celular (deslize de cima para baixo e toque no ícone de girar a tela).</li>" +
        "<li><b>Vire o celular deitado</b> e espere o aviso acima ficar <b>verde</b>. É a tela do celular que tem que deitar de verdade.</li>" +
        "<li><b>Só então comece a espelhar</b> na TV. Se já estava espelhando, <b>pare e espelhe de novo</b> com ele deitado: espelhar em pé trava a imagem na faixa.</li>";
      warn.innerHTML = "⚠️ Para a TV, <b>não use o botão amarelo “Jogar na horizontal”</b>: ele gira o jogo só por dentro do celular em pé, e aí a TV mostra a imagem deitada numa faixa no meio. E <b>não adianta abrir pelo link no Google/Chrome</b>: a página do link não libera tela cheia nem controle, então as barras de cima e de baixo ficam e o controle não conecta. Dentro do aplicativo, o controle conecta.";
    }
  }
  function updateTvGuide() {
    if (!tvGuideOpen) return;
    var ok = isNativeLandscape();
    var st = document.getElementById("tvGuideStatus");
    if (tvGuideVariant === "link") {
      /* pelo link, deitar não destrava nada: nunca mostrar verde */
      st.textContent = ok
        ? "🟡 Deitado — mas pelo link as barras ficam e o controle não conecta"
        : "🔴 Pelo link: barras do Google ficam e o controle não conecta";
      st.classList.remove("ok");
      document.getElementById("btnTvGuideOk").textContent =
        "Entendi — vou jogar no toque";
      return;
    }
    st.textContent = ok
      ? "🟢 Celular deitado de verdade! Espelhe agora — se já espelhava, pare e espelhe de novo"
      : "🔴 Celular em pé: a TV recebe só uma faixa";
    st.classList.toggle("ok", ok);
    document.getElementById("btnTvGuideOk").textContent = ok
      ? "📺 Agora espelhe e jogue!" : "Entendi — vou virar o celular";
  }
  function openTvGuide() {
    tvGuideOpen = true;
    fillTvGuide();
    document.getElementById("tvGuide").classList.add("on");
    updateTvGuide();
    if (typeof syncPadFocusForScreen === "function") syncPadFocusForScreen();
  }
  function closeTvGuide() {
    if (!tvGuideOpen) return;
    tvGuideOpen = false;
    document.getElementById("tvGuide").classList.remove("on");
    if (typeof syncPadFocusForScreen === "function") syncPadFocusForScreen();
  }
  function enterTvMode(variant) {
    tvGuideVariant = variant === "link" ? "link" : "app";
    tvMode = true;
    tvNativeToasted = false;
    landGen++;
    /* desfaz o giro por CSS: era ele que deitava a imagem na faixa */
    if (manualLand || embeddedLand) clearCssLandModes();
    nativeLocked = isNativeLandscape();
    applyLayout(); forceResize(); updateLandButtons();
    /* lendo o guia ninguém morre: pausa a partida se estiver rolando */
    if (typeof state !== "undefined" && state === "playing" &&
        typeof togglePause === "function") togglePause();
    openTvGuide();
  }
  function exitTvMode() {
    tvMode = false;
    tvNativeToasted = false;
    landGen++;
    closeTvGuide();
    setManualLand(false, true);
    setEmbeddedLand(false, true);
    nativeLocked = false;
    updateLandButtons();
    padToastMsg("📺 Modo TV desligado");
  }
  function clearCssLandModes() {
    landGen++; /* cancela qualquer verificação de giro pendente */
    manualLand = false;
    embeddedLand = false;
    document.body.classList.remove("manual-land");
    document.body.classList.remove("embedded-land");
    applyLayout();
    forceResize();
    updateLandButtons();
  }
  function restorePrevLand() {
    var prev = fsPrevLand;
    fsPrevLand = null;
    if (prev === "manual") {
      setManualLand(true, true);
      verifyManualLand(++landGen);
    } else if (prev === "embedded") {
      setEmbeddedLand(true, true);
    }
  }
  function fsFail() {
    if (!fsPending && !fsWanted) return;
    fsPending = false;
    fsWanted = false;
    restorePrevLand(); /* mantém o modo que estava, sem travar */
    updateFsButtons();
    padToastMsg(isCoarsePointer() && isTopLevelBrowser()
      ? "⛶ Toque no botão ⛶ na tela do celular para a tela cheia (o controle sozinho não libera)"
      : "⛶ Não liberou a tela cheia aqui — tente de novo pelo botão ⛶ ou pela tecla F");
  }
  /* vigia da tela verde: se ao entrar em tela cheia os quadros
     pararem de desenhar (superfície travada no webview), sai sozinho
     e volta ao modo anterior em vez de deixar o Victor na tela verde */
  function watchFullscreenPaint() {
    var gen = ++fsWatchGen;
    var frames = 0;
    var t0 = performance.now();
    function tick() {
      if (gen !== fsWatchGen || !isFullscreen()) return;
      frames++;
      if (performance.now() - t0 < 1500) { requestAnimationFrame(tick); return; }
      if (frames < 4) {
        fsRestoreOnExit = true;
        padToastMsg("⛶ A tela cheia travou aqui — voltei ao modo anterior");
        unlockOrientationSafe();
        exitFullscreenSafe();
      }
    }
    requestAnimationFrame(tick);
  }
  function toggleFullscreen(opts) {
    try { initAudio(); } catch (e) {}
    /* Celular DENTRO do aplicativo: Modo TV sem tela cheia nativa
       (era a tela verde na TV, duas vezes). No Chrome de verdade
       (arquivo baixado/link aberto direto) a tela cheia nativa é o
       caminho certo: esconde a barra de endereço e a borda de
       baixo, e a TV enche inteira — segue para o pedido abaixo. */
    if (isCoarsePointer() && !isTopLevelBrowser() && !isFullscreen()) {
      if (tvMode) exitTvMode(); else enterTvMode();
      return;
    }
    /* Chrome de verdade, mas a página que embute o jogo (a do
       link publicado) não liberou tela cheia para o quadro:
       pedir só geraria erro. No toque explícito no botão da TV,
       cai para o Modo TV (virar o celular deitado e reespelhar
       enche a televisão do mesmo jeito); no pedido automático
       do JOGAR, só segue o jogo, sem abrir guia por cima. */
    if (!isFullscreen() && document.fullscreenEnabled === false &&
        !document.webkitFullscreenEnabled) {
      if (opts && opts.auto) {
        /* JOGAR pelo link bloqueado: não travar o jogo, mas
           também não fingir que entrou em tela cheia — avisa
           uma vez por que as barras ficam e onde está o guia */
        if (isCoarsePointer() && linkBlocked() && !linkBlockedToasted) {
          linkBlockedToasted = true;
          padToastMsg("📺 Pelo link, a página não libera tela cheia nem controle no Google — as barras ficam. Toque no botão azul 📺 TV + CONTROLE para o caminho que funciona", 7000);
        }
        return;
      }
      if (isCoarsePointer()) {
        if (tvMode) exitTvMode();
        else enterTvMode(linkBlocked() ? "link" : "app");
      } else {
        padToastMsg("⛶ A página do link não liberou a tela cheia aqui — abra o link direto no navegador da TV");
      }
      return;
    }
    if (isFullscreen()) {
      fsWanted = false;
      fsPrevLand = null; /* sair volta ao normal, sem giro por CSS */
      fsRestoreOnExit = false;
      unlockOrientationSafe();
      exitFullscreenSafe();
      return;
    }
    if (fsPending) return;
    /* página inteira, não só o #wrap (era a tela verde na TV) */
    var rootEl = document.documentElement;
    var req = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
    if (!req) {
      padToastMsg("⛶ Tela cheia não disponível aqui — gire o celular deitado para espelhar na TV");
      return;
    }
    fsPrevLand = manualLand ? "manual" : embeddedLand ? "embedded" : null;
    fsPending = true;
    fsWanted = true;
    fsRestoreOnExit = false;
    /* desfaz o giro por CSS ANTES: em tela cheia/paisagem real a
       imagem tem que ir direita para a TV, nunca deitada dentro dela */
    if (manualLand || embeddedLand) clearCssLandModes();
    try {
      var p = req.call(rootEl);
      if (p && p.then) {
        /* quem cuida da entrada é o fullscreenchange; aqui nada de
           trava de orientação nem redimensionar junto com o pedido */
        p.then(function () { fsPending = false; })
         .catch(function () { fsFail(); });
      } else {
        /* navegadores antigos não devolvem promessa: confere depois */
        setTimeout(function () {
          if (fsPending && !isFullscreen()) fsFail();
        }, 1000);
      }
    } catch (e) { fsFail(); }
  }
  function handleFullscreenChange() {
    if (fsVerifyTimer) { clearTimeout(fsVerifyTimer); fsVerifyTimer = null; }
    if (fsLockTimer) { clearTimeout(fsLockTimer); fsLockTimer = null; }
    if (fsRescueTimer) { clearTimeout(fsRescueTimer); fsRescueTimer = null; }
    if (isFullscreen()) {
      fsPending = false;
      /* defesa extra: tela cheia nunca convive com o giro por CSS */
      if (manualLand || embeddedLand) clearCssLandModes();
      if (window.innerWidth > window.innerHeight) nativeLocked = true;
      applyLayout(); forceResize(); updateLandButtons();
      /* um respiro e confere o tamanho já assentado (sem forçar
         realocar o canvas várias vezes, que piscava a superfície) */
      setTimeout(function () {
        if (isFullscreen()) { applyLayout(); resize(); }
      }, 350);
      /* botão de resgate visível nos primeiros segundos, mesmo na
         partida: se a TV ficar verde, dá para sair num toque */
      document.body.classList.add("fs-rescue");
      fsRescueTimer = setTimeout(function () {
        fsRescueTimer = null;
        document.body.classList.remove("fs-rescue");
      }, 7000);
      if (fsWanted) {
        fsWanted = false;
        padToastMsg("⛶ Tela cheia! Imagem direita na TV 📺 △/Y ou F para sair");
      }
      watchFullscreenPaint();
      /* No Chrome de verdade, já em tela cheia, deita a tela e
         trava na horizontal: é isso que faz o espelhamento encher
         a TV sem barra de endereço. Dentro do aplicativo, nada de
         trava (suspeita da tela verde no webview). */
      if (isTopLevelBrowser() && isCoarsePointer() &&
          screen.orientation && screen.orientation.lock) {
        try {
          var lp = screen.orientation.lock("landscape");
          if (lp && lp.catch) lp.catch(function () {});
        } catch (e) {}
      }
      fsVerifyTimer = setTimeout(function () {
        fsVerifyTimer = null;
        if (!isFullscreen()) return;
        var r = document.getElementById("wrap").getBoundingClientRect();
        var covers = r.width >= window.innerWidth * 0.85 &&
                     r.height >= window.innerHeight * 0.85;
        if (!covers) {
          /* entrou mas não cobriu a tela (risco de tela verde):
             sai sozinho e volta ao modo que estava */
          fsRestoreOnExit = true;
          padToastMsg("⛶ A tela cheia não pegou aqui — voltei ao modo anterior");
          unlockOrientationSafe();
          exitFullscreenSafe();
          return;
        }
        fsPrevLand = null; /* deu certo: sair depois volta ao normal */
      }, 2400); /* tempo de a trava girar o aparelho antes de conferir */
    } else {
      fsPending = false;
      fsWanted = false;
      fsWatchGen++; /* cancela o vigia de quadros */
      document.body.classList.remove("fs-rescue");
      unlockOrientationSafe();
      if (fsRestoreOnExit) {
        fsRestoreOnExit = false;
        restorePrevLand();
      } else {
        fsPrevLand = null;
      }
      if (window.innerWidth <= window.innerHeight) nativeLocked = false;
      applyLayout(); forceResize(); updateLandButtons();
      setTimeout(onViewportChange, 140);
    }
  }
  function toggleLand() {
    landGen++;
    if (tvMode) {
      /* "Voltar para vertical" no Modo TV desliga o Modo TV inteiro */
      exitTvMode();
      return;
    }
    if (isFullscreen()) {
      /* já está em paisagem de verdade (TV): "voltar para vertical"
         é sair da tela cheia, sem aplicar giro por CSS nenhum */
      toggleFullscreen();
      return;
    }
    if (manualLand || embeddedLand) {
      setManualLand(false);
      setEmbeddedLand(false);
      nativeLocked = false;
      unlockOrientationSafe();
      exitFullscreenSafe();
      updateLandButtons();
      return;
    }
    if (nativeLocked) {
      nativeLocked = false;
      unlockOrientationSafe();
      exitFullscreenSafe();
      updateLandButtons();
      return;
    }
    if (window.innerWidth > window.innerHeight) {
      /* já está deitado de verdade, não gira nada */
      nativeLocked = true;
      applyLayout(); forceResize(); updateLandButtons();
      return;
    }
    /* gira JÁ, no toque, sem tela cheia nem trava de orientação
       (eram os suspeitos da tela verde no webview) e confere o giro */
    setManualLand(true);
    verifyManualLand(landGen);
  }
  function onViewportChange() {
    /* em tela cheia a paisagem é real: o giro por CSS nunca fica ligado
       (era ele que deixava a imagem deitada dentro da TV espelhada) */
    if (isFullscreen() && (manualLand || embeddedLand)) {
      manualLand = false;
      embeddedLand = false;
      document.body.classList.remove("manual-land");
      document.body.classList.remove("embedded-land");
      updateLandButtons();
    }
    if (isFullscreen() && window.innerWidth > window.innerHeight) {
      nativeLocked = true;
    }
    /* a rotação do aparelho funcionou no meio do modo manual/embutido:
       a tela já está deitada de verdade, desfaz para não girar 2x */
    if ((manualLand || embeddedLand) && window.innerWidth > window.innerHeight + 20) {
      manualLand = false;
      embeddedLand = false;
      nativeLocked = true;
      document.body.classList.remove("manual-land");
      document.body.classList.remove("embedded-land");
      updateLandButtons();
      if (tvMode && !tvNativeToasted) {
        /* deitou de verdade: agora o quadro que vai para a TV já é
           deitado — espelhar (de novo) enche a televisão direita */
        tvNativeToasted = true;
        padToastMsg(tvGuideVariant === "link"
          ? "📺 Deitado! Pelo link as barras ficam — para TV cheia com controle, abra dentro do aplicativo"
          : "📺 Deitou de verdade! Espelhe agora para encher a TV", 6000);
      }
    }
    if (nativeLocked && window.innerWidth <= window.innerHeight) {
      nativeLocked = false;
      updateLandButtons();
    }
    /* Modo TV: o guia acompanha a tela ao vivo; deitou de verdade
       (sem giro por CSS), avisa que é hora de (re)espelhar */
    if (tvMode && isNativeLandscape()) {
      nativeLocked = true;
      if (!tvNativeToasted) {
        tvNativeToasted = true;
        padToastMsg(tvGuideVariant === "link"
          ? "📺 Deitado! Pelo link as barras ficam — para TV cheia com controle, abra dentro do aplicativo"
          : "📺 Deitou de verdade! Espelhe agora para encher a TV", 6000);
      }
    } else if (tvMode) {
      tvNativeToasted = false; /* voltou para em pé: pode avisar de novo */
    }
    updateTvGuide();
    applyLayout();
    resize();
  }
  window.addEventListener("resize", onViewportChange);
  window.addEventListener("orientationchange", function () { setTimeout(onViewportChange, 60); });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onViewportChange);
  document.addEventListener("fullscreenchange", handleFullscreenChange);
  document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  applyLayout();
  resize();

  /* ================= Assets ================= */
  function loadImg(src) { var i = new Image(); i.src = src; return i; }
  var gosmaoSheet = loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/bb7e672f-305d-446b-b878-ada40cec8389/gosmao-gosmao-spritesheet.png");
  var HEROES = {
    kal: { name: "KAL-EL", sheet: loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/9c9c5c8f-640b-41c3-adac-dcd2231bc65f/gosmao-kal-el-spritesheet.png"),
           run: loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/359d021b-3b9a-4802-ada2-8e6d9b308ec1/gosmao-kal-el-run-spritesheet.png"),
           flip: loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/f083e81c-4d8e-47ab-9fa2-d369101fba50/gosmao-kal-el-flip-spritesheet.png"), glow: "rgba(56,189,248," },
    miah: { name: "MIAH", sheet: loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/52870d2f-c38a-42d8-af71-0d3c54196571/gosmao-miah-spritesheet.png"),
            run: loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/9de1c5df-5a31-4451-881d-3ca64dbbcd8d/gosmao-miah-run-spritesheet.png"),
            flip: loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/887a449a-8868-4dfa-b7bf-d7dfd81bebf7/gosmao-miah-flip-spritesheet.png"), glow: "rgba(232,121,249," }
  };
  var selectedHero = "kal";
  /* uniforme oficial do Super CT (fotos do Victor): regata vermelha
     de lava com o escudo SUPER CT grande no peito */
  var oficialShield = loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/1af4ce14-ce1d-4ccc-bbac-abbb4c9426b9/gosmao-logo-super-ct-uniforme.jpg");
  var oficialTexture = loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/b8d475d3-228c-437b-aba4-a5c1ce437344/gosmao-textura-uniforme-super-ct.jpg");
  /* costas do moletom: Kal-El e Miah batendo os punhos sobre o logo */
  var moletomBack = loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/eede2072-1801-4c82-9140-36ebe59c41d9/gosmao-logo-super-ct-herois-costas.jpg");
  var cortaventoBack = loadImg("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/ec8940be-5bb1-4f97-93f8-d6314af34ebc/gosmao-logo-super-ct-herois-costas-branco.jpg");

  /* ================= Áudio ================= */
  var audioCtx = null, masterGain = null, sfxGain = null;
  var muted = false;
  /* No arquivo exportado (um HTML só, aberto no Chrome do celular
     e espelhado na TV), cada MP3 vem embutido como
     data:application/octet-stream;base64,... — tipo genérico que
     o Chrome aceita para imagem (ele reconhece pelo conteúdo),
     mas RECUSA para áudio: o play() falha com NotSupportedError
     e o jogo fica sem voz, sem pum e sem a música do tubarão,
     mesmo com a imagem perfeita na TV. A correção é trocar o
     tipo embutido para audio/mpeg e recarregar o elemento, antes
     de qualquer play(). Na página servida (assets/ de verdade) o
     src não é data:, então nada muda. */
  function fixAudioSrc(el) {
    if (!el) return el;
    var src = el.getAttribute("src") || el.src || "";
    if (src.indexOf("data:") === 0 && src.indexOf("data:audio/") !== 0) {
      el.src = src.replace(/^data:[^;,]+/, "data:audio/mpeg");
      try { el.load(); } catch (e) {}
    }
    return el;
  }
  var voice = fixAudioSrc(document.getElementById("audioVoice") ||
    new Audio("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/bbd3e0eb-af54-4c3a-bdfd-229392ee378e/gosmao-gosmao-voz.mp3"));
  voice.preload = "metadata"; /* carrega inteiro no 1º toque */
  /* prioridade da voz: nenhuma frase do Gosmão é cortada nem tem
     arroto por cima — o arroto espera a frase terminar */
  var voiceSegId = 0, voiceTimer = null, voiceSegEndAt = 0;
  var voiceSegDur = 0, voiceSegRemaining = 0;
  var pendingBurpKind = null, pendingBurpAt = 0;
  /* Sons cortados da mídia do Victor: o pum de verdade, do trecho
     de 1:09 a 1:16 da mídia (7,0s, normalizado, com fades nas
     pontas), a música de fundo do tubarão (trecho de 1:26 a 1:50
     da mídia, 24s com fades nas pontas) e a música da seleção de
     personagens (trecho de 2:04 a 2:15 da mídia, 11s normalizado,
     com fades nas pontas, em loop na escolha do herói). O pum toca
     uma vez só, sem loop: a nuvem do ataque e a cena de captura
     foram alongadas para acompanhar os 7 segundos do trecho. */
  var PUM_DUR = 7.0; /* duração do trecho 1:09-1:16 da mídia */
  /* O arquivo do pum começa com ~0,52s de quase silêncio (medido:
     o barulho forte só entra aos 0,56s) — era isso que fazia o som
     sair atrasado em relação à nuvem aparecendo. O elemento fica
     estacionado já nesse ponto (parkPum) e o play() do ataque
     começa direto no barulho, junto com o pum visual, sem busca
     (seek) na hora de tocar, que no celular atrasaria de novo. */
  var PUM_ONSET = 0.52;
  var pumAudio = fixAudioSrc(document.getElementById("audioPum") ||
    new Audio("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/fb4f1160-cfdc-445a-8488-87ab9d496be5/gosmao-pum-1m09-1m16.mp3"));
  pumAudio.preload = "metadata"; pumAudio.volume = 0.95;
  pumAudio.loop = false; /* trecho inteiro, uma vez, sem repetir */
  pumAudio.playbackRate = 1;
  var sharkAudio = fixAudioSrc(document.getElementById("audioShark") ||
    new Audio("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/f517ea46-76c8-41e2-aa49-06cff417f902/gosmao-fundo-tubarao-1m26-1m50.mp3"));
  sharkAudio.preload = "metadata"; sharkAudio.loop = true; sharkAudio.volume = 0;
  var sharkVol = 0, pumActive = false, burpDuckUntil = 0;
  var sharkNextTry = 0; /* não martelar play() se o Chrome bloquear */
  /* seleção de personagens: trecho de 2:04 a 2:15 da mídia do
     Victor, em loop só na escolha do herói (ver syncMenuMusic) */
  var selectAudio = fixAudioSrc(document.getElementById("audioSelect") ||
    new Audio("https://project--f98de061-dc8c-43b5-9c7f-56210aba7b2d.lovable.app/__l5e/assets-v1/f89bb137-8bd9-4157-a09a-56ad6808b4f1/gosmao-selecao-2m04-2m15.mp3"));
  selectAudio.preload = "metadata"; selectAudio.loop = true; selectAudio.volume = 0;
  var selectVol = 0;
  var selectNextTry = 0; /* idem: não martelar play() bloqueado */
  var voiceIntroBlocked = false; /* frase inicial recusada pelo Chrome */

  /* ---- Destravar o som no Chrome ----
     O Chrome só libera áudio depois de um toque/tecla na página;
     botão do CONTROLE não conta. Partida começada só pelo controle
     (TV espelhada) ficava muda: voz e tubarão bloqueados em
     silêncio. Agora: qualquer toque destrava, e se mesmo assim o
     play() for recusado, aparece o botão grande 🔊 para tocar. */
  function showSoundUnlock() {
    if (!muted) document.getElementById("btnSoundUnlock").classList.add("on");
  }
  function hideSoundUnlock() {
    document.getElementById("btnSoundUnlock").classList.remove("on");
  }
  function primeAudioEl(el) {
    if (!el || !el.paused || muted) return;
    if (el === pumAudio && pumActive) return;
    el.muted = true;
    var p = el.play();
    function done() {
      el.muted = false;
      /* se a partida começou enquanto destravava, não pausa nada:
         a voz/música que acabou de entrar continua tocando */
      if (typeof state !== "undefined" &&
          (state === "playing" || state === "caughtScene" ||
           state === "winScene")) return;
      /* idem na capa: a música do tubarão que acabou de entrar
         (syncMenuMusic) continua tocando, sem pausa nem volta ao zero */
      if (el === sharkAudio && typeof state !== "undefined" &&
          state === "cover" && coverMusicOn && !muted) return;
      /* idem na seleção: o trecho de 2:04-2:15 que acabou de
         entrar (syncMenuMusic) continua tocando em loop */
      if (el === selectAudio && typeof state !== "undefined" &&
          state === "hero" && selectMusicOn && !muted) return;
      el.pause();
      /* o pum estaciona já no começo do barulho (PUM_ONSET), pronto
         para o ataque; os outros voltam ao início */
      try { el.currentTime = el === pumAudio ? PUM_ONSET : 0; } catch (e) {}
    }
    if (p && p.then) p.then(done).catch(function () { el.muted = false; });
    else done();
  }
  function unlockAudio() {
    initAudio();
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    sharkNextTry = 0;
    if (typeof state !== "undefined" && state === "playing") {
      /* partida já rolando muda: a voz do início entra agora e a
         música do tubarão entra junto, os dois ainda dentro do
         toque (gesto do usuário), sem depender do próximo quadro */
      if (!muted && voiceIntroBlocked && !voiceSpeaking() &&
          typeof elapsed !== "undefined" && elapsed < 19.5) {
        voiceIntroBlocked = false;
        playVoice(0, 0, true);
      }
      if (!muted && sharkAudio.paused) {
        var sp = sharkAudio.play();
        if (sp && sp.catch) sp.catch(function () {});
      }
      hideSoundUnlock();
    } else {
      primeAudioEl(voice); primeAudioEl(pumAudio);
      /* na capa o tubarão não é só primado: ele É a música da capa
         e entra audível já neste toque, pelo syncMenuMusic abaixo;
         idem o trecho da seleção na escolha do herói. Fora da tela
         deles, os dois só são primados (carregam e destravam) */
      if (typeof state === "undefined" || state !== "cover")
        primeAudioEl(sharkAudio);
      if (typeof state === "undefined" || state !== "hero")
        primeAudioEl(selectAudio);
    }
    syncMenuMusic(); /* primeiro toque libera a música da capa/herói */
  }
  document.addEventListener("pointerdown", unlockAudio, true);
  document.addEventListener("keydown", unlockAudio, true);
  document.getElementById("btnSoundUnlock").addEventListener("click", unlockAudio);

  function initAudio() {
    if (audioCtx) { if (audioCtx.state === "suspended") audioCtx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    masterGain = audioCtx.createGain(); masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(audioCtx.destination);
    sfxGain = audioCtx.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(masterGain);
  }
  function tone(freqA, freqB, dur, type, vol, delay, dest) {
    if (!audioCtx) return;
    var t = audioCtx.currentTime + (delay || 0);
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freqA, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noiseBurst(dur, vol, cutoff, delay) {
    if (!audioCtx) return;
    var t = audioCtx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = audioCtx.createBufferSource(); src.buffer = buf;
    var f = audioCtx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff || 900;
    var g = audioCtx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start(t);
  }
  /* Peido / arroto engraçados sintetizados: onda grave tremendo */
  function rasp(startF, endF, dur, vol, type) {
    if (!audioCtx) return;
    var t = audioCtx.currentTime;
    var o = audioCtx.createOscillator(), g = audioCtx.createGain(), f = audioCtx.createBiquadFilter();
    o.type = type || "sawtooth";
    o.frequency.setValueAtTime(startF, t);
    o.frequency.exponentialRampToValueAtTime(endF, t + dur);
    var lfo = audioCtx.createOscillator(), lfoG = audioCtx.createGain();
    lfo.frequency.value = 26; lfoG.gain.value = startF * 0.55;
    lfo.connect(lfoG); lfoG.connect(o.frequency);
    f.type = "lowpass"; f.frequency.value = 620;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(sfxGain);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
    noiseBurst(dur * 0.85, vol * 0.35, 500);
  }
  var SFX = {
    jump: function () { tone(320, 720, 0.18, "sine", 0.16); },
    flip: function () { tone(500, 1100, 0.3, "triangle", 0.14); noiseBurst(0.25, 0.05, 2400); },
    collect: function () { tone(880, 880, 0.09, "sine", 0.16); tone(1318, 1318, 0.14, "sine", 0.16, 0.07); },
    showerItem: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, f, 0.13, "triangle", 0.15, i * 0.06); }); noiseBurst(0.3, 0.04, 5000, 0.05); },
    heart: function () { [659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.16, "sine", 0.17, i * 0.08); }); },
    fart: function () { startPumSound(); }, /* pum de verdade, cortado da mídia do Victor */
    burp: function () { requestBurpSound("sfx"); }, /* espera a frase terminar */
    tick: function () { tone(880, 880, 0.09, "square", 0.1); },
    burpWarn: function () { tone(165, 430, 0.34, "sawtooth", 0.07); tone(330, 660, 0.22, "square", 0.045, 0.16); noiseBurst(0.3, 0.05, 900); },
    cough: function () { for (var i = 0; i < 3; i++) { noiseBurst(0.11, 0.2, 1400, i * 0.17); tone(240, 150, 0.1, "square", 0.07, i * 0.17); } },
    trip: function () { tone(300, 110, 0.22, "triangle", 0.18); noiseBurst(0.15, 0.1, 700); },
    faceplant: function () { noiseBurst(0.22, 0.32, 420); tone(170, 55, 0.3, "sine", 0.3); tone(900, 1500, 0.16, "sine", 0.07, 0.06); },
    mud: function () { noiseBurst(0.28, 0.24, 380); tone(220, 70, 0.28, "sine", 0.16); },
    mudStep: function () { noiseBurst(0.12, 0.13, 320); tone(160, 80, 0.12, "sine", 0.08); },
    warn: function () { tone(587, 587, 0.14, "square", 0.1); tone(587, 587, 0.14, "square", 0.1, 0.2); tone(880, 880, 0.24, "square", 0.11, 0.4); },
    safe: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.16, "triangle", 0.16, i * 0.09); }); },
    fanfare: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, f, 0.24, "triangle", 0.19, i * 0.15); }); noiseBurst(0.7, 0.05, 6000, 0.4); },
    lose: function () { [392, 370, 349, 311].forEach(function (f, i) { tone(f, f * 0.97, 0.3, "triangle", 0.17, i * 0.24); }); },
    sneeze: function () {
      tone(520, 760, 0.14, "sine", 0.1);
      noiseBurst(0.2, 0.3, 2800, 0.15);
      tone(820, 300, 0.18, "square", 0.09, 0.15);
      noiseBurst(0.12, 0.14, 1800, 0.34);
    },
    squeak: function () { tone(rand(900, 1400), rand(1500, 2100), 0.09, "sine", 0.05); },
    stomp: function () { tone(88, 44, 0.16, "sine", 0.34); noiseBurst(0.12, 0.16, 300); },
    heartbeat: function () { tone(64, 40, 0.14, "sine", 0.4); tone(58, 38, 0.12, "sine", 0.3, 0.16); }
  };

  /* ---- Músicas dos menus (pedido do Victor) ----
     Capa = a música do tubarão da mídia dele (trecho de 1:26 a
     1:50, o mesmo arquivo do fundo da partida, reaproveitado no
     mesmo elemento em loop, em volume agradável); escolha do
     herói = outro trecho da mesma mídia, de 2:04 a 2:15 (11s em
     loop), no lugar da musiquinha sintetizada de antes. Só entram
     depois do primeiro toque/tecla (o navegador libera o som aí)
     e param ao sair da tela, no mute e ao começar a partida
     (onde o tubarão recomeça do zero, abaixado sob a voz).
     Na partida, nada muda: tubarão + voz. */
  /* música da capa: o tubarão em loop, no mesmo elemento da
     partida (sem arquivo novo). O volume quem manda é o
     updateChaseSound (alvo 0,50 na capa, com fade suave); aqui
     só arma e dá o play dentro do toque que liberou o som. */
  var coverMusicOn = false; /* capa já liberada pelo 1º toque */
  function startCoverMusic() {
    coverMusicOn = true;
    if (muted || typeof state === "undefined" || state !== "cover") return;
    sharkAudio.loop = true;
    sharkAudio.playbackRate = 1; /* ritmo original do trecho */
    if (sharkAudio.paused && Date.now() >= sharkNextTry) {
      var p = sharkAudio.play();
      if (p && p.catch) p.catch(function () {
        sharkNextTry = Date.now() + 1000; /* tenta de novo no update */
      });
    }
  }
  /* música da seleção: trecho de 2:04 a 2:15 em loop. O arquivo
     é bem mais baixinho que o tubarão (média de -32,6 dB contra
     -19,3 dB, medido), então o alvo é 0,90 para ficar audível e
     agradável sem estourar (o pico dele é -2,5 dB). O volume quem
     manda é o updateSelectMusic (fade suave de entrada); aqui só
     arma e dá o play dentro do toque que liberou o som. */
  var selectMusicOn = false; /* seleção já liberada pelo 1º toque */
  function startSelectMusic() {
    selectMusicOn = true;
    if (muted || typeof state === "undefined" || state !== "hero") return;
    selectAudio.loop = true;
    selectAudio.playbackRate = 1; /* ritmo original do trecho */
    if (selectAudio.paused && Date.now() >= selectNextTry) {
      var p = selectAudio.play();
      if (p && p.catch) p.catch(function () {
        selectNextTry = Date.now() + 1000; /* tenta de novo no update */
      });
    }
  }
  function stopSelectMusic() {
    selectVol = 0;
    selectAudio.volume = 0;
    if (!selectAudio.paused) selectAudio.pause();
    /* volta ao começo do trecho: ao entrar de novo na seleção,
       a música recomeça do 2:04 */
    try {
      if (selectAudio.currentTime > 0.01) selectAudio.currentTime = 0;
    } catch (e) {}
  }
  /* fade/volume da seleção, chamado todo quadro pelo loop (igual
     ao updateChaseSound da capa/partida): na escolha do herói,
     sobe suave até 0,90 e mantém o loop tocando (tentando de
     novo se o Chrome recusou o play sem toque); fora dela, se
     algo sobrou tocando, abaixa rápido e para. */
  function updateSelectMusic(dt) {
    var hero = state === "hero" && !muted && selectMusicOn;
    var target = hero ? 0.9 : 0;
    if (hero) {
      selectAudio.loop = true;
      selectAudio.playbackRate = 1;
      if (selectAudio.paused && Date.now() >= selectNextTry) {
        var p = selectAudio.play();
        if (p && p.catch) p.catch(function () {
          selectNextTry = Date.now() + 1000;
        });
      }
    }
    var rate = !hero ? 7 : (target < selectVol ? 6 : 2.2);
    var k = 1 - Math.exp(-rate * dt);
    selectVol += (target - selectVol) * k;
    if (!hero && selectVol < 0.012) {
      if (!selectAudio.paused || selectAudio.volume > 0) stopSelectMusic();
      return;
    }
    selectAudio.volume = clamp(selectVol, 0, 1);
  }
  /* capa = tubarão (1:26-1:50); escolha do herói = trecho de
     2:04-2:15; qualquer outra tela, sem música de menu (na
     partida/pausa quem manda no tubarão é o updateChaseSound) */
  function syncMenuMusic() {
    if (!muted && typeof state !== "undefined" && state === "cover") {
      stopSelectMusic(); /* saiu da seleção: o trecho dela para */
      startCoverMusic();
      return;
    }
    if (!muted && typeof state !== "undefined" && state === "hero") {
      stopChaseSound(); /* saiu da capa: o tubarão da capa para */
      startSelectMusic();
      return;
    }
    stopSelectMusic();
  }

  /* ---- Voz do Gosmão com prioridade total ----
     Uma frase que está tocando NUNCA é interrompida por outra nem
     tem arroto por cima: o arroto fica na fila e só toca quando a
     frase termina inteira. */
  function voiceSpeaking() { return !voice.paused && !voice.ended; }
  function stopVoice() {
    voice.pause(); voiceSegId++;
    if (voiceTimer) { clearTimeout(voiceTimer); voiceTimer = null; }
    voiceSegEndAt = 0; voiceSegDur = 0; voiceSegRemaining = 0;
    pendingBurpKind = null; voice.dataset.resume = "";
  }
  function flushPendingBurp() {
    if (!pendingBurpKind || muted) { pendingBurpKind = null; return; }
    if (state !== "playing" || Date.now() - pendingBurpAt > 14000) {
      pendingBurpKind = null; return;
    }
    var kind = pendingBurpKind; pendingBurpKind = null;
    if (kind === "voice") {
      if (!playVoice(14.4, 2.8)) { burpDuckUntil = Date.now() + 700; rasp(215, 95, 0.5, 0.26, "square"); }
    } else { burpDuckUntil = Date.now() + 700; rasp(215, 95, 0.5, 0.26, "square"); }
  }
  function finishVoiceSegment(id) {
    if (voiceSegId !== id) return;
    voiceTimer = null; voiceSegEndAt = 0; voiceSegDur = 0;
    voice.pause();
    flushPendingBurp(); /* frase acabou inteira: agora sim o arroto */
  }
  function playVoice(from, dur, force) {
    if (muted) return false;
    if (voiceSpeaking() && !force) return false; /* não corta a frase */
    var id = ++voiceSegId;
    if (voiceTimer) { clearTimeout(voiceTimer); voiceTimer = null; }
    pendingBurpKind = null;
    try { voice.currentTime = from; } catch (e) {}
    var p = voice.play();
    if (p && p.then) {
      p.then(function () {
        if (from === 0) voiceIntroBlocked = false;
        hideSoundUnlock();
      }).catch(function (err) {
        /* qualquer recusa (bloqueio do Chrome OU formato recusado)
           mostra o botão de ligar o som: nunca ficar mudo calado.
           AbortError é só pausa nossa interrompendo o play(). */
        if (err && err.name !== "AbortError") {
          if (from === 0) voiceIntroBlocked = true;
          showSoundUnlock();
        }
      });
    }
    voiceSegDur = dur || 0;
    voiceSegRemaining = 0;
    voiceSegEndAt = Date.now() + (dur ? dur * 1000
      : (isFinite(voice.duration) ? Math.max(0, voice.duration - from) * 1000 : 20000));
    if (dur) voiceTimer = setTimeout(function () { finishVoiceSegment(id); }, dur * 1000);
    return true;
  }
  voice.addEventListener("ended", function () {
    voiceSegEndAt = 0; voiceSegDur = 0;
    flushPendingBurp();
  });
  /* Arroto: se o Gosmão está falando, espera a frase terminar;
     senão toca na hora (voz real ou sintetizado, alternando). */
  function requestBurpSound(kind) {
    if (muted) return;
    if (voiceSpeaking()) {
      pendingBurpKind = kind; pendingBurpAt = Date.now();
      return;
    }
    if (kind === "voice") {
      if (!playVoice(14.4, 2.8)) { burpDuckUntil = Date.now() + 700; rasp(215, 95, 0.5, 0.26, "square"); }
    } else { burpDuckUntil = Date.now() + 700; rasp(215, 95, 0.5, 0.26, "square"); }
  }

  /* ---- Pum de verdade: trecho de 1:09 a 1:16 (7s) ----
     Começa na hora que ele solta a nuvem, já no barulho (pulando
     os ~0,52s de silêncio do início do arquivo, ver PUM_ONSET), e
     toca até o fim do trecho, sem loop e sem corte brusco (o
     arquivo já tem fade nas pontas; o finzinho some junto com a
     nuvem se dissipando). O volume acompanha a frente da nuvem de
     leve: sobe conforme ela se aproxima do herói e se mantém
     audível depois que passa, para o pum inteiro ser ouvido. */
  function parkPum() {
    try { pumAudio.currentTime = PUM_ONSET; } catch (e) {}
  }
  function startPumSound() {
    if (muted) return;
    pumActive = true;
    /* normalmente já está estacionado no barulho (parkPum ao parar
       e ao destravar o som): só busca se estiver fora do ponto,
       para o play() não esperar seek nenhum e o som sair junto
       com a nuvem aparecendo */
    try {
      if (Math.abs(pumAudio.currentTime - PUM_ONSET) > 0.04) parkPum();
    } catch (e) {}
    pumAudio.volume = 0.78;
    var p = pumAudio.play();
    if (p && p.catch) p.catch(function () {
      pumActive = false;
      rasp(105, 48, 1.15, 0.34, "sawtooth"); /* reserva: pum sintetizado */
    });
  }
  function stopPumSound() {
    pumActive = false;
    if (!pumAudio.paused) pumAudio.pause();
    parkPum(); /* já deixa pronto no barulho para o próximo ataque */
  }
  function updatePumSound(front, cxp) {
    if (!pumActive || muted) return;
    var d = cxp - front; /* distância da nuvem até o herói */
    var v = d > 0
      ? 0.74 + 0.24 * clamp(1 - d / Math.max(240, W * 0.75), 0, 1)
      : Math.max(0.70, 0.98 + d / Math.max(300, W) * 0.22);
    pumAudio.volume = clamp(v, 0, 0.98);
  }

  /* ---- Música de fundo: trecho do tubarão (1:26 a 1:50) ----
     Loop contínuo de 24s durante TODA a partida — inclusive com o
     herói na base e o Gosmão esperando lá fora — substituindo o
     loop curto anterior (um loop só, sem embolar). Volume de fundo:
     sobe um pouco com a proximidade/pressão e na contagem
     "SAI DA BASE!", mas abaixa sob a voz do Victor, o pum e o
     arroto, e volta depois. O ritmo fica o original da mídia, sem
     acelerar a música. O mesmo trecho é a música da capa (loop a
     0,50, ver syncMenuMusic). Para na pausa, no mute, na escolha de herói
     e nas telas de fim/vitória (stopChaseSound nos pontos de troca
     de estado; aqui, fora de "playing" o alvo é zero).
     Volume-base elevado a pedido do Victor (0,42 -> 0,57 e depois
     mais um pouco: base 0,66, teto 0,94); o ducking continua
     proporcional, então a voz, o pum e o arroto seguem na frente
     sem distorção. */
  function stopChaseSound() {
    sharkVol = 0;
    sharkAudio.volume = 0;
    if (!sharkAudio.paused) sharkAudio.pause();
  }
  function updateChaseSound(dt) {
    var exitCount = typeof baseExitT !== "undefined" && baseExitT > 0;
    var playing = state === "playing" && !muted;
    /* na capa, o mesmo tubarão é a música do menu: loop em
       volume agradável (0,50), depois do primeiro toque */
    var cover = state === "cover" && !muted && coverMusicOn;
    var target = cover ? 0.5 : 0;
    if (playing) {
      target = 0.66 + chaseRatio * 0.23 +
        Math.min(0.08, Math.max(0, pressureMul - 1) * 0.034);
      if (exitCount) {
        target = Math.max(target, 0.76 + (1 - clamp(baseExitT / BASE_EXIT_TIME, 0, 1)) * 0.18);
      }
      if (voiceSpeaking()) target *= 0.38; /* voz do Victor na frente */
      if (pumActive) target *= 0.34; /* pum tocando: fundo abaixa */
      if (Date.now() < burpDuckUntil) target *= 0.45; /* arroto na frente */
      target = clamp(target, 0, 0.94);
    }
    if (playing || cover) {
      sharkAudio.playbackRate = 1; /* ritmo original do trecho */
      if (sharkAudio.paused && Date.now() >= sharkNextTry) {
        var p = sharkAudio.play();
        if (p && p.then) {
          p.then(hideSoundUnlock).catch(function (err) {
            sharkNextTry = Date.now() + 1000;
            /* botão 🔊 só se a partida ficou muda; na capa, sem
               toque ainda, nada de botão — entra no 1º toque */
            if (playing && err && err.name !== "AbortError")
              showSoundUnlock();
          });
        }
      }
    }
    /* abaixa rápido sob voz/pum/arroto; volta suave, sem tranco */
    var rate = !(playing || cover) ? 7 : (target < sharkVol ? 6 : 2.2);
    var k = 1 - Math.exp(-rate * dt);
    sharkVol += (target - sharkVol) * k;
    if (!(playing || cover) && sharkVol < 0.012) { stopChaseSound(); return; }
    sharkAudio.volume = clamp(sharkVol, 0, 1);
  }

  /* água do chuveirão correndo (ruído filtrado em loop) */
  var waterSrc = null, waterGain = null;
  function startWaterSound() {
    if (!audioCtx || waterSrc) return;
    var len = audioCtx.sampleRate * 2;
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      d[i] = last * 3.2 + white * 0.14;
    }
    waterSrc = audioCtx.createBufferSource();
    waterSrc.buffer = buf; waterSrc.loop = true;
    var f = audioCtx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1700;
    waterGain = audioCtx.createGain();
    waterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    waterGain.gain.exponentialRampToValueAtTime(0.16, audioCtx.currentTime + 0.5);
    waterSrc.connect(f); f.connect(waterGain); waterGain.connect(sfxGain);
    waterSrc.start();
  }
  function stopWaterSound() {
    if (!waterSrc || !audioCtx) { waterSrc = null; return; }
    var src = waterSrc, g = waterGain;
    waterSrc = null; waterGain = null;
    try {
      g.gain.cancelScheduledValues(audioCtx.currentTime);
      g.gain.setValueAtTime(g.gain.value, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
      src.stop(audioCtx.currentTime + 0.4);
    } catch (e) {}
  }

  function setMuted(m) {
    muted = m;
    document.getElementById("btnSound").textContent = muted ? "🔇" : "🔊";
    if (masterGain && audioCtx) masterGain.gain.value = muted ? 0 : 1;
    if (muted) {
      stopVoice(); stopPumSound(); stopChaseSound(); stopSelectMusic();
    } else {
      syncMenuMusic(); /* religou o som na capa/herói: a música volta */
    }
  }
  document.getElementById("btnSound").addEventListener("click", function () {
    initAudio(); setMuted(!muted);
  });

  /* ================= Estado do jogo ================= */
  var state = "cover"; /* cover | hero | playing | paused | winScene | caughtScene | over | win */
  var caughtT = 0, caughtFlags = {}, caughtCause = "lama";
  /* Quedas na lama (contador 🟤🟤⚪): a contagem é da PARTIDA INTEIRA
     e NUNCA zera — sabonete, chuveirinho e coração/vida NÃO apagam
     queda nenhuma (reclamação do Victor: com a contagem zerando, o
     personagem caía 3 vezes e não perdia). Na 3ª queda ele agarra o
     herói na hora e leva TODAS as vidas: perdeu. O que sabonete e
     chuveirinho limpam é só a SUJEIRA (mudDirty: lentidão e avanço
     dele), além de afastar o Gosmão um pouquinho/moderadamente.
     Perseguição: o Gosmão corre SEMPRE atrás do herói — mesmo com o
     herói parado aquecendo no lugar ele continua se aproximando.
     Ele só para de correr quando o herói entra numa base: aí espera
     lá fora, rondando e rindo, sem pegar o herói escondido. */
  var mudLevel = 0, mudDirty = 0, mudHits = 0, mudSeq = 0; /* mudLevel = quedas na partida (não zera); mudDirty = sujeira limpável */
  var chaseRatio = 0, chaseWarnStage = 0; /* 0 = longe, 1 = alcançou */
  /* Pressão: parado sem comando fora da base, o Gosmão acelera cada vez
     mais (idleTime cresce e multiplica o avanço dele). Correndo para a
     frente o tempo parado zera rápido; dentro da base também. */
  var idleTime = 0, idleWarnStage = 0, pressureMul = 1, stompT = 0;
  var diffStage = 0; /* avisos da dificuldade crescente (45s, 75s, 90s) */
  var winT = 0, winFlags = {}, WIN_SCENE_TIME = 7.2;
  var time = 0, elapsed = 0, lives = 3, distance = 0;
  /* Pontuação do ranking dos alunos (fórmula aprovada):
     tempo sobrevivido (s) x 10 + vidas restantes x 150
     - danos sofridos x 75 + 500 de bônus se der banho no Gosmão.
     Dano sofrido: cone = 1, queda na lama = 1, arroto = 1,
     pum fora da base = 2 (as 2 vidas que ele tira) e ser pego
     pelo Gosmão = as vidas que ele leva de uma vez. */
  var PTS_PER_SECOND = 10, PTS_PER_LIFE = 150, PTS_PER_DAMAGE = 75, WIN_BONUS = 500;
  var damageTaken = 0, victory = false, scoreSent = false;
  /* recorde só em memória, enquanto o jogo estiver aberto:
     armazenamento externo bloqueava a publicação do link
     ("armazenamento externo não compatível") e o link ficava
     preso na versão antiga, a da tela preta */
  var bestScore = null;
  var superCtRun = null;
  function superCtEvent(type, values) {
    if (window.parent === window) return;
    window.parent.postMessage(Object.assign({type: type, run: superCtRun}, values || {}), window.location.origin);
  }
  function scoreParts() {
    var seconds = Math.max(0, Math.floor(elapsed));
    var timePts = seconds * PTS_PER_SECOND;
    var livesPts = Math.max(0, lives) * PTS_PER_LIFE;
    var damagePts = damageTaken * PTS_PER_DAMAGE;
    var bonus = victory ? WIN_BONUS : 0;
    return { seconds: seconds, timePts: timePts, livesPts: livesPts,
             damagePts: damagePts, bonus: bonus,
             total: timePts + livesPts - damagePts + bonus };
  }
  function currentScore() { return scoreParts().total; }
  function fmtNum(n) {
    var neg = n < 0;
    var txt = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (neg ? "-" : "") + txt;
  }
  function fmtPts(n) { return (n > 0 ? "+" : "") + fmtNum(n); }
  function refreshRecordLabel() {
    var el = document.getElementById("recordHowto");
    if (el) el.textContent = bestScore === null
      ? "🏆 Seu recorde: ainda sem recorde, faça o primeiro!"
      : "🏆 Seu recorde: " + fmtNum(bestScore) + " pontos";
  }
  /* ================= Lojinha de roupinhas =================
     Moedas do Super CT: no fim de cada partida o jogador ganha
     max(0, pontos / 10) moedas (+50 se bater o recorde). Moedas e
     roupinhas compradas são compartilhadas entre Kal-El e Miah; a
     roupinha equipada é de cada herói. Vale enquanto o jogo estiver aberto.
     O Pintinho Amarelinho não se compra: é o prêmio de consolação
     de quem perde muito — desbloqueia de graça após 5 derrotas
     acumuladas. A roupinha é desenhada sobre o sprite (chapéu,
     cachecol, capa, coroa, gosma, biquinho...), então funciona em
     todas as animações sem mexer nas folhas de sprites. */
  var OUTFITS = [
    { id: "padrao",   name: "Uniforme Super CT",    emoji: "👕", price: 0,
      desc: "O uniforme clássico da academia!", aura: null, bg: ["#155e75", "#083344"] },
    { id: "munhequeira", name: "Munhequeira Brasil Super CT", emoji: "🇧🇷", price: 50,
      desc: "Munhequeira atoalhada amarela e verde nos dois pulsos, com a bandeira do Brasil bordada e etiqueta SUPER CT!",
      aura: "rgba(34,197,94,", bg: ["#14532d", "#713f12"] },
    { id: "oficial",  name: "Uniforme Oficial Super CT", emoji: "🔥", price: 100,
      desc: "A camiseta vermelha de lava oficial vestida no corpo, com o escudo SUPER CT no peito!",
      aura: "rgba(249,115,22,", bg: ["#991b1b", "#431407"] },
    { id: "moletom",  name: "Moletom Super CT",     emoji: "🧥", price: 150,
      desc: "Moletom preto de manga longa com capuz e bolso canguru, escudinho no peito e Kal-El e Miah batendo os punhos nas costas!",
      aura: "rgba(148,163,184,", bg: ["#334155", "#0f172a"] },
    { id: "cortavento", name: "Corta-Vento Super CT", emoji: "🌬️", price: 175,
      desc: "Corta-vento branco de manga longa com capuz de forro preto, zíper preto, escudinho no peito e os heróis batendo os punhos nas costas!",
      aura: "rgba(226,232,240,", bg: ["#475569", "#1e293b"] },
    { id: "tubarao",  name: "Tubarão",              emoji: "🦈", price: 200,
      desc: "Fantasia de tubarão vestida no corpo, com barbatana, barriga branca e dentinhos: tã-tã-tã-tã!", aura: "rgba(56,189,248,", bg: ["#075985", "#082f49"] },
    { id: "natal",    name: "Natal",                emoji: "🎅", price: 250,
      desc: "Fantasia de Papai Noel vestida no corpo, com gorro completo tampando o cabelo, pelúcia, cinto e luzinhas piscando! No Kal-El tem barba branca de Papai Noel; na Miah, sem barba!", aura: "rgba(248,113,113,", bg: ["#991b1b", "#14532d"] },
    { id: "dourado",  name: "Dourado Campeão",      emoji: "👑", price: 300,
      desc: "Macacão dourado de campeão vestindo o corpo todo, com coroa e cinto!", aura: "rgba(250,204,21,", bg: ["#a16207", "#422006"] },
    { id: "capa",     name: "Capa de Super-Herói",  emoji: "🦸", price: 400,
      desc: "Fantasia de super-herói vestida no corpo, com máscara, emblema no peito, luvas e capa vermelha presa nos ombros voando atrás de você!", aura: "rgba(239,68,68,", bg: ["#991b1b", "#450a0a"] },
    { id: "gosmao",   name: "Gosmão Verde",         emoji: "🤢", price: 500,
      desc: "Fantasia completa do Gosmão vestida no corpo: máscara com o rosto dele tampando a cabeça, regata cinza, gosma escorrendo e um enxame de moscas zumbindo em volta... eca, que nojo!", aura: "rgba(132,204,22,", bg: ["#3f6212", "#1a2e05"] },
    { id: "lendario", name: "Lendário Super CT",    emoji: "👑", price: null, special: true,
      desc: "A roupinha exclusiva dos campeões: preto e dourado com veias de lava, ombreiras douradas, capa vermelha curta, munhequeiras douradas, shorts e tênis brilhando!",
      aura: "rgba(250,204,21,", bg: ["#451a03", "#0c0a09"] },
    { id: "pintinho", name: "Pintinho Amarelinho",  emoji: "🐣", price: null, special: true,
      desc: "Fantasia de Pintinho Amarelinho completa vestida no corpo, com cabeça de pintinho tampando o rosto, crista, biquinho, asinhas e rabinho!",
      aura: "rgba(253,224,71,", bg: ["#ca8a04", "#713f12"] }
  ];
  var OUTFIT_BY_ID = {};
  OUTFITS.forEach(function (o) { OUTFIT_BY_ID[o.id] = o; });
  var PINTINHO_DEFEATS = 5;
  var LENDARIO_SCORE = 2000; /* Lendário: 2.000+ pontos numa partida */
  /* lojinha só em memória, enquanto o jogo estiver aberto
     (mesmo motivo do recorde: publicar o link sem travar) */
  var shop = { coins: 0, owned: ["padrao"],
               equipped: { kal: "padrao", miah: "padrao" }, defeats: 0 };
  function saveShop() { /* em memória: nada a salvar fora da sessão */ }
  function ownsOutfit(id) { return shop.owned.indexOf(id) >= 0; }
  var lendarioJustUnlocked = false;
  if (bestScore !== null && bestScore >= LENDARIO_SCORE && !ownsOutfit("lendario")) {
    shop.owned.push("lendario"); lendarioJustUnlocked = true; saveShop();
  }
  function outfitOf(heroKey) { return OUTFIT_BY_ID[shop.equipped[heroKey]] || OUTFIT_BY_ID.padrao; }
  var coinsEarned = 0, recordBonusCoins = 0, pintinhoJustUnlocked = false, awardDone = false;
  var shopHero = "kal", shopReturn = "cover"; /* cover | hero | over | win */

  /* ---- roupinhas VESTIDAS no corpo, pose a pose ----
     Nada de adesivo flutuando: a roupa é pintada dentro da silhueta
     real de cada quadro do sprite (o tecido preto do uniforme vira
     lava, moletom, corta-vento ou fantasia, com o sombreado original
     preservado), as mangas longas seguem os braços de cada pose até
     o pulso (a mão fica de fora) e a munhequeira fica exatamente nos
     pulsos, acompanhando a corrida, o pulo, a base, a vitória e a
     cambalhota — no Kal-El e na Miah. Mãos, pernas e tênis nunca são
     cobertos; rosto e cabelo só nas fantasias completas que o Victor
     pediu assim (gorro do Papai Noel tampando o cabelo, cabeça do
     Pintinho Amarelinho tampando o rosto e máscara com o rosto do
     Gosmão tampando a cabeça, com moscas zumbindo em volta).
     Origem nos pés, herói
     olhando para +x
     (o espelhamento já foi aplicado por quem chama). */
  function rrPath(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }
  function starPath(c, cx, cy, r, rot) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 ? r * 0.45 : r;
      var a = (rot || -Math.PI / 2) + i * Math.PI / 5;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }
  /* tecido de cada roupinha: tronco, pernas (null = calça original),
     manga longa e punho. "lava" usa a textura da foto do uniforme. */
  var OUTFIT_STYLE = {
    oficial:    { torso: "lava",          legs: null,        sleeve: null,      cuff: null,      sash: "lava" },
    lendario:   { torso: "lendario",      legs: "lendario",  sleeve: null,      cuff: null,      sash: "lendario" },
    moletom:    { torso: [24, 28, 36],    legs: null,        sleeve: "#1a1f28", cuff: "#11141a", sash: [17, 20, 26] },
    cortavento: { torso: [243, 246, 250], legs: null,        sleeve: "#f1f5f9", cuff: "#dbe4ee", sash: [51, 65, 85] },
    tubarao:    { torso: [100, 116, 139], legs: [71, 85, 105],  sleeve: "#64748b", cuff: "#475569" },
    natal:      { torso: [205, 32, 38],   legs: [22, 101, 52],  sleeve: "#c81e26", cuff: "#ffffff", sash: [28, 25, 23] },
    dourado:    { torso: [234, 179, 8],   legs: [202, 138, 4],  sleeve: "#eab308", cuff: "#a16207" },
    capa:       { torso: [37, 64, 175],   legs: [30, 58, 138],  sleeve: "#2540af", cuff: "#dc2626" },
    gosmao:     { torso: [132, 204, 22],  legs: [101, 163, 13], sleeve: "#84cc16", cuff: "#4d7c0f" },
    pintinho:   { torso: [250, 204, 21],  legs: [234, 179, 8],  sleeve: "#facc15", cuff: "#f59e0b" }
  };
  /* poses MEDIDAS nos sprites (coordenadas u/v dentro da célula):
     cada braço é [ombro, cotovelo, pulso] com o pulso exatamente
     no centro da munhequeira preta desenhada no sprite — é isso
     que faz manga, bainha e munhequeira ficarem coladas no corpo
     em cada quadro, sem flutuar. Braço escondido atrás do corpo
     é null (nada é desenhado nele). */
  var POSE_ARMS = {
    kal: {
      sheet: [
        [[[.33,.44],[.267,.50],[.231,.554]],   [[.585,.45],[.65,.575],[.722,.552]]],
        [[[.335,.43],[.291,.461],[.274,.519]], [[.59,.44],[.66,.53],[.690,.481]]],
        [[[.345,.435],[.305,.476],[.290,.540]],[[.595,.445],[.69,.565],[.733,.521]]],
        [[[.405,.43],[.367,.469],[.314,.518]], [[.63,.44],[.745,.575],[.815,.558]]],
        [[[.40,.385],[.315,.30],[.225,.213]],  [[.585,.375],[.645,.285],[.661,.196]]],
        [[[.335,.42],[.287,.428],[.228,.448]], [[.595,.425],[.715,.45],[.787,.413]]],
        [[[.36,.475],[.245,.50],[.179,.529]],  [[.60,.515],[.735,.60],[.825,.630]]],
        [[[.405,.45],[.349,.509],[.383,.573]], [[.585,.445],[.635,.525],[.605,.55]]]
      ],
      run: [
        [[[.40,.445],[.346,.491],[.375,.544]], [[.59,.445],[.665,.54],[.703,.514]]],
        [[[.405,.45],[.382,.506],[.446,.540]], [[.585,.45],[.62,.55],[.658,.542]]],
        [[[.40,.44],[.348,.479],[.347,.538]],  [[.595,.445],[.68,.54],[.735,.518]]],
        [[[.405,.45],[.38,.503],[.442,.538]],  [[.585,.45],[.62,.548],[.653,.549]]],
        [[[.40,.445],[.348,.49],[.369,.545]],  [[.59,.445],[.668,.538],[.707,.508]]],
        [[[.36,.435],[.312,.46],[.301,.513]],  [[.60,.43],[.69,.515],[.746,.486]]]
      ],
      flip: [
        [[[.455,.30],[.44,.20],[.43,.10]],     [[.50,.30],[.485,.20],[.478,.11]]],
        [[[.46,.32],[.43,.45],[.455,.56]],     [[.52,.34],[.52,.45],[.505,.545]]],
        [null,                                  [[.82,.46],[.85,.35],[.815,.24]]],
        [[[.30,.70],[.21,.79],[.165,.885]],    [[.55,.76],[.52,.68],[.475,.615]]],
        [[[.555,.375],[.45,.385],[.355,.39]],  [[.575,.39],[.53,.385],[.478,.375]]],
        [[[.58,.50],[.60,.56],[.645,.60]],     [[.62,.48],[.685,.525],[.755,.545]]]
      ]
    },
    miah: {
      sheet: [
        [[[.365,.40],[.302,.433],[.246,.483]], [[.575,.42],[.645,.525],[.707,.510]]],
        [[[.365,.395],[.311,.423],[.299,.488]],[[.57,.415],[.62,.495],[.674,.474]]],
        [[[.40,.39],[.35,.416],[.318,.479]],   [[.60,.42],[.685,.515],[.747,.501]]],
        [[[.365,.375],[.31,.39],[.251,.432]],  [[.575,.405],[.66,.46],[.725,.432]]],
        [[[.50,.36],[.515,.24],[.522,.135]],   [[.575,.355],[.625,.24],[.64,.145]]],
        [[[.38,.385],[.329,.392],[.282,.433]], [[.58,.40],[.66,.428],[.715,.406]]],
        [[[.40,.47],[.315,.52],[.331,.571]],   [[.575,.50],[.56,.595],[.621,.600]]],
        [[[.43,.415],[.392,.456],[.454,.496]], null]
      ],
      run: [
        [[[.365,.435],[.336,.502],[.350,.560]],[[.575,.43],[.655,.545],[.679,.514]]],
        [null,                                  [[.57,.425],[.545,.54],[.568,.558]]],
        [[[.37,.42],[.332,.474],[.306,.537]],  [[.585,.435],[.68,.545],[.719,.508]]],
        [null,                                  [[.57,.425],[.545,.54],[.568,.56]]],
        [[[.37,.44],[.346,.501],[.354,.557]],  [[.585,.435],[.665,.545],[.700,.531]]],
        [[[.365,.41],[.312,.449],[.289,.507]], [[.585,.44],[.66,.54],[.706,.519]]]
      ],
      flip: [
        [[[.55,.30],[.60,.20],[.635,.115]],    [[.58,.31],[.645,.21],[.675,.13]]],
        [[[.47,.36],[.45,.50],[.465,.60]],     [[.50,.38],[.50,.52],[.51,.615]]],
        [null,                                  [[.83,.42],[.80,.32],[.755,.245]]],
        [[[.42,.72],[.47,.62],[.50,.535]],     [[.46,.74],[.55,.65],[.60,.575]]],
        [[[.55,.36],[.47,.37],[.415,.375]],    [[.57,.38],[.51,.39],[.46,.395]]],
        [[[.60,.54],[.65,.62],[.69,.66]],      [[.64,.51],[.71,.57],[.755,.62]]]
      ]
    }
  };
  /* tronco medido: pescoço, cintura, centro do peito, meia-largura
     do tronco, centro da barra e inclinação da barra (corrida) */
  function poseFor(kind, frame, heroKey) {
    var kal = heroKey !== "miah";
    var p = kal
      ? { neck: 0.365, waist: 0.58, chest: [0.525, 0.455], halfW: 0.125,
          botU: 0.515, lean: 0.12, head: { u: 0.545, v: 0.235, top: 0.05 } }
      : { neck: 0.35, waist: 0.555, chest: [0.545, 0.445], halfW: 0.105,
          botU: 0.53, lean: 0.10, head: { u: 0.56, v: 0.22, top: 0.05 } };
    p.flip = kind === "flip";
    if (p.flip) { /* cabeça medida em cada quadro da cambalhota
                     (u, v, giro), para a máscara do Gosmão girar
                     junto com o corpo, sem flutuar */
      var flipHeads = kal
        ? [[.40,.17,-.18],[.60,.20,1.05],[.52,.42,3.0],[.52,.78,2.25],[.51,.60,.15],[.49,.62,.10]]
        : [[.38,.15,-.15],[.62,.19,1.0],[.52,.43,3.1],[.50,.80,2.3],[.52,.58,.10],[.52,.60,.05]];
      p.flipHead = flipHeads[Math.min(flipHeads.length - 1, Math.max(0, frame))];
    }
    if (kind === "sheet" && frame === 4) { /* vitória, braços para cima */
      if (kal) { p.neck = 0.36; p.waist = 0.575; p.chest = [0.52, 0.45];
                 p.halfW = 0.13; p.botU = 0.51; p.head = { u: 0.50, v: 0.26, top: 0.08 }; }
      else { p.neck = 0.35; p.waist = 0.55; p.chest = [0.555, 0.44];
             p.halfW = 0.10; p.botU = 0.545; p.head = { u: 0.55, v: 0.22, top: 0.07 }; }
      p.lean = 0.02;
    } else if (kind === "sheet" && frame === 5) { /* pulo / agarrado */
      if (kal) { p.neck = 0.375; p.waist = 0.585; p.chest = [0.525, 0.465]; }
      else { p.neck = 0.355; p.waist = 0.545; p.chest = [0.55, 0.435]; p.botU = 0.535; }
      p.lean = 0.06;
    } else if (kind === "sheet" && frame === 6) { /* agachado na base / pouso */
      if (kal) { p.neck = 0.435; p.waist = 0.655; p.chest = [0.53, 0.545];
                 p.halfW = 0.15; p.botU = 0.52; p.head = { u: 0.60, v: 0.34, top: 0.13 }; }
      else { p.neck = 0.42; p.waist = 0.63; p.chest = [0.555, 0.525];
             p.halfW = 0.13; p.botU = 0.54; p.head = { u: 0.63, v: 0.28, top: 0.10 }; }
      p.lean = 0.02;
    } else if (kind === "sheet" && frame === 7) { /* em pé, escolha do herói */
      if (kal) { p.neck = 0.375; p.waist = 0.60; p.chest = [0.525, 0.465];
                 p.halfW = 0.12; p.head = { u: 0.535, v: 0.24, top: 0.09 }; }
      else { p.neck = 0.355; p.waist = 0.555; p.chest = [0.555, 0.45];
             p.halfW = 0.10; p.botU = 0.545; p.head = { u: 0.565, v: 0.225, top: 0.09 }; }
      p.lean = 0.02;
    }
    var table = POSE_ARMS[kal ? "kal" : "miah"][kind] || POSE_ARMS.kal.sheet;
    p.arms = table[Math.min(table.length - 1, Math.max(0, frame))];
    return p;
  }
  function ptXY(pt, dw, dh) { return [(pt[0] - 0.5) * dw, (pt[1] - 1) * dh]; }
  function lerpPt(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }

  /* textura de lava da foto, pronta para amostrar pixel a pixel */
  var lavaTexData = null;
  function getLavaTex() {
    if (lavaTexData) return lavaTexData;
    if (!oficialTexture.complete || !oficialTexture.naturalWidth) return null;
    try {
      var cv = document.createElement("canvas");
      cv.width = 280; cv.height = 232;
      var c = cv.getContext("2d");
      c.drawImage(oficialTexture, 0, 0, cv.width, cv.height);
      lavaTexData = { w: cv.width, h: cv.height,
                      data: c.getImageData(0, 0, cv.width, cv.height).data };
    } catch (e) { lavaTexData = null; }
    return lavaTexData;
  }
  /* quadro do sprite com a roupa pintada no tecido do corpo:
     só os pixels do uniforme (tronco/mangas/calça) mudam de cor,
     mantendo dobras, contorno e sombreado originais. */
  var dressedCache = {}, dressedBroken = false;
  function dressedSprite(heroKey, sheet, kind, frame, cols, outfitId) {
    var style = OUTFIT_STYLE[outfitId];
    if (!style || dressedBroken || !sheet.complete || !sheet.naturalWidth) return null;
    var key = heroKey + "|" + kind + "|" + frame + "|" + outfitId;
    if (dressedCache[key]) return dressedCache[key];
    var cellW = sheet.naturalWidth / cols, cellH = sheet.naturalHeight / 2;
    var cv = document.createElement("canvas");
    cv.width = cellW; cv.height = cellH;
    var c = cv.getContext("2d");
    c.drawImage(sheet, (frame % cols) * cellW, Math.floor(frame / cols) * cellH,
                cellW, cellH, 0, 0, cellW, cellH);
    var pose = poseFor(kind, frame, heroKey);
    var lava = (style.torso === "lava" || style.torso === "lendario") ? getLavaTex() : null;
    var lendario = outfitId === "lendario";
    var shortsCut = Math.min(pose.waist + 0.185, 0.80);
    var skinCol = heroKey === "miah" ? [246, 205, 165] : [243, 196, 150];
    try {
      var img = c.getImageData(0, 0, cellW, cellH), d = img.data;
      for (var y = 0; y < cellH; y++) {
        var v = y / cellH;
        for (var x = 0; x < cellW; x++) {
          var i = (y * cellW + x) * 4, a = d[i + 3];
          if (a < 30) continue;
          var u = x / cellW, r = d[i], g = d[i + 1], b = d[i + 2];
          var lum = 0.299 * r + 0.587 * g + 0.114 * b;
          var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          /* pele (rosto, mãos, antebraços) e cabelo ficam intactos;
             cabelo só acima dos ombros, para a faixa/faixa roxa do
             uniforme não ser confundida com cabelo */
          var skin = r > 135 && r > g + 16 && g > b + 6 && g - b < 72 && r - g < 78;
          var hairZone = pose.flip || v < pose.neck + 0.07;
          var hair = hairZone && ((b >= r - 12 && lum > 85) ||
                     (r > 168 && b > 138 && g < 185 && lum > 108 && v < 0.42));
          if (skin || hair) continue;
          var hu = (u - pose.head.u) / 0.17, hv = (v - pose.head.v) / 0.15;
          if (!pose.flip && hu * hu + hv * hv < 1 && v < pose.neck - 0.01) continue;
          /* munhequeira preta original: fica, para a nova cobrir */
          var nearWrist = false;
          for (var wi = 0; wi < 2; wi++) {
            var armW = pose.arms[wi];
            if (!armW) continue;
            var wp = armW[2];
            var wdx = u - wp[0], wdy = (v - wp[1]) * 1.17;
            if (wdx * wdx + wdy * wdy < 0.0016) nearWrist = true;
          }
          if (nearWrist && !style.sleeve) continue;
          var chestBox = u > pose.chest[0] - pose.halfW && u < pose.chest[0] + pose.halfW &&
                         v > pose.neck + 0.02 && v < pose.waist;
          var sash = v > pose.waist - 0.025 && v < pose.waist + 0.13 &&
                     u > pose.botU - pose.halfW - 0.06 && u < pose.botU + pose.halfW + 0.06;
          var sashCol = mx - mn > 70 && lum > 60 && lum < 215;
          var white = lum > 165 && mx - mn < 70 && v > pose.neck - 0.03 && v < pose.waist;
          var clothing = lum < 110 || (mx - mn > 55 && lum < 228 && v > pose.neck - 0.03) ||
                         chestBox || sash || white;
          /* tênis e meia do Lendário brilham preto/dourado/lava */
          if (lendario && !pose.flip && v >= 0.815) {
            var txS = Math.floor(Math.min(0.999, Math.max(0, (u - 0.18) / 0.68)) * ((lava ? lava.w : 1) - 1));
            var tyS = Math.floor(Math.min(0.999, Math.max(0, (v - 0.28) / 0.44)) * ((lava ? lava.h : 1) - 1));
            var tiS = lava ? (tyS * lava.w + txS) * 4 : 0;
            var veinS = lava ? Math.pow(Math.max(0, Math.min(1, (lava.data[tiS] - 172) / 82)), 2) : 0;
            if (v < 0.845 && lum > 140) { /* meia preta */
              d[i] = 18; d[i + 1] = 18; d[i + 2] = 24;
            } else if (v >= 0.845) {
              var baseS = Math.min(1.1, 0.35 + lum / 130);
              if (v > 0.935) { d[i] = 249; d[i + 1] = 115; d[i + 2] = 22; } /* sola de lava */
              else {
                d[i]     = 22 * baseS * (1 - veinS * 0.7) + (lava ? lava.data[tiS] * veinS * 0.7 : 0);
                d[i + 1] = 23 * baseS * (1 - veinS * 0.7) + (lava ? lava.data[tiS + 1] * veinS * 0.7 : 0);
                d[i + 2] = 30 * baseS * (1 - veinS * 0.7) + (lava ? lava.data[tiS + 2] * veinS * 0.7 : 0);
              }
            }
            continue;
          }
          if (!clothing) continue;
          /* barra da camiseta acompanha o quadril inclinado na corrida */
          var hemV = pose.waist + 0.035 + (u - pose.chest[0]) * pose.lean;
          var col = (pose.flip || v < hemV) ? style.torso : style.legs;
          if (sash && v >= pose.waist - 0.005 && style.sash &&
              (v < pose.waist + 0.02 || sashCol)) col = style.sash;
          if (!col) continue;
          if (col === "lava" || col === "lendario") {
            /* estampa contínua da foto, sem emenda nem salto entre
               quadros: a textura é amostrada uma vez sobre o tronco */
            var tx = 0, ty = 0, ti = 0;
            if (lava) {
              tx = Math.floor(Math.min(0.999, Math.max(0, (u - 0.18) / 0.68)) * (lava.w - 1));
              ty = Math.floor(Math.min(0.999, Math.max(0, (v - 0.28) / 0.44)) * (lava.h - 1));
              ti = (ty * lava.w + tx) * 4;
            }
            if (col === "lava") {
              var nr = lava ? lava.data[ti] : 220;
              var ng = lava ? lava.data[ti + 1] : 42;
              var nb = lava ? lava.data[ti + 2] : 34;
              var ls = Math.min(1.15, 0.80 + lum / 160);
              if (lum < 18) ls *= 0.6;
              d[i] = Math.min(255, nr * ls); d[i + 1] = Math.min(255, ng * ls);
              d[i + 2] = Math.min(255, nb * ls);
            } else if (!pose.flip && v >= pose.waist && !(sash && sashCol) && v >= shortsCut) {
              /* abaixo do shorts preto: perna de verdade */
              if (Math.abs(v - shortsCut) < 0.009) {
                var gs = Math.min(1.15, 0.7 + lum / 150);
                d[i] = 250 * gs; d[i + 1] = 204 * gs; d[i + 2] = 21 * gs;
              } else {
                var ss = Math.min(1.12, 0.80 + lum / 230);
                if (lum < 18) ss *= 0.55;
                d[i] = Math.min(255, skinCol[0] * ss);
                d[i + 1] = Math.min(255, skinCol[1] * ss);
                d[i + 2] = Math.min(255, skinCol[2] * ss);
              }
            } else {
              /* preto lendário com veias de lava onde a foto brilha */
              var vein = lava ? Math.pow(Math.max(0, Math.min(1, (lava.data[ti] - 172) / 82)), 2) : 0;
              var base = Math.min(1.1, 0.35 + lum / 130);
              if (lum < 18) base *= 0.6;
              d[i]     = 26 * base * (1 - vein) + (lava ? lava.data[ti] * vein * 1.05 : 0);
              d[i + 1] = 27 * base * (1 - vein) + (lava ? lava.data[ti + 1] * vein * 1.05 : 0);
              d[i + 2] = 34 * base * (1 - vein) + (lava ? lava.data[ti + 2] * vein * 1.05 : 0);
              if (!pose.flip && v >= pose.waist && Math.abs(v - shortsCut) < 0.009 && !(sash && sashCol)) {
                var gs2 = Math.min(1.15, 0.7 + lum / 150);
                d[i] = 250 * gs2; d[i + 1] = 204 * gs2; d[i + 2] = 21 * gs2;
              }
            }
          } else {
            var s2 = outfitId === "cortavento" && col === style.torso
              ? 0.70 + lum / 230 : 0.42 + lum / 95;
            s2 = Math.min(1.18, s2);
            if (lum < 18) s2 *= 0.55; /* contorno continua contorno */
            d[i] = Math.min(255, col[0] * s2);
            d[i + 1] = Math.min(255, col[1] * s2);
            d[i + 2] = Math.min(255, col[2] * s2);
          }
        }
      }
      c.putImageData(img, 0, 0);
    } catch (e) { dressedBroken = true; return null; }
    dressedCache[key] = cv;
    return cv;
  }
  /* escudinho SUPER CT pequeno no peito (moletom e corta-vento) */
  function drawSmallShield(c, dw, dh, cx, cy, w) {
    var h = w * 0.967, x = cx - w / 2, y = cy - h / 2;
    var pts = [[0.50, 0.045], [0.875, 0.20], [0.955, 0.40], [0.74, 0.75],
               [0.50, 0.965], [0.26, 0.75], [0.045, 0.40], [0.125, 0.20]];
    c.save();
    c.beginPath();
    pts.forEach(function (pt, i) {
      var px = x + pt[0] * w, py = y + pt[1] * h;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    });
    c.closePath(); c.clip();
    if (oficialShield.complete && oficialShield.naturalWidth) {
      c.drawImage(oficialShield, x, y, w, h);
    } else {
      c.fillStyle = "#0f172a"; c.fillRect(x, y, w, h);
      c.fillStyle = "#fbbf24"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "800 " + Math.max(6, Math.round(dh * 0.034)) + "px 'Baloo 2', sans-serif";
      c.fillText("SUPER CT", cx, cy);
    }
    c.restore();
  }
  /* manga longa vestida no braço: ombro -> cotovelo -> pulso da pose,
     parando antes da mão, com punho na cor do acabamento */
  function drawSleeves(c, dw, dh, id, pose) {
    var style = OUTFIT_STYLE[id];
    if (!style || !style.sleeve) return;
    pose.arms.forEach(function (arm, ai) {
      if (!arm) return;
      var pts = arm.map(function (pt) { return ptXY(pt, dw, dh); });
      c.save(); c.lineCap = "round"; c.lineJoin = "round";
      c.strokeStyle = ai === 0 ? "rgba(0,0,0,.38)" : "rgba(0,0,0,.30)";
      c.lineWidth = dh * 0.104;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      c.lineTo(pts[1][0], pts[1][1]); c.lineTo(pts[2][0], pts[2][1]); c.stroke();
      c.strokeStyle = style.sleeve;
      if (ai === 0) c.globalAlpha = 0.88; /* braço de trás, um tom abaixo */
      c.lineWidth = dh * 0.088;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      c.lineTo(pts[1][0], pts[1][1]); c.lineTo(pts[2][0], pts[2][1]); c.stroke();
      c.globalAlpha = 1;
      /* luz na parte de cima da manga, para parecer tecido de verdade */
      c.strokeStyle = "rgba(255,255,255,.20)";
      c.lineWidth = dh * 0.028;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1] - dh * 0.022);
      c.lineTo(pts[1][0], pts[1][1] - dh * 0.022);
      c.lineTo(pts[2][0], pts[2][1] - dh * 0.022); c.stroke();
      if (id === "pintinho") {
        /* peninhas da asinha, costuradas ao longo da manga */
        c.strokeStyle = "rgba(202,138,4,.8)"; c.lineWidth = Math.max(1.2, dh * 0.011);
        [0.3, 0.55, 0.8].forEach(function (ff) {
          var fp = ptXY(lerpPt(arm[0], arm[1], ff), dw, dh);
          c.beginPath(); c.arc(fp[0], fp[1] + dh * 0.012, dh * 0.034, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
          var fp2 = ptXY(lerpPt(arm[1], arm[2], ff * 0.8), dw, dh);
          c.beginPath(); c.arc(fp2[0], fp2[1] + dh * 0.012, dh * 0.030, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
        });
      }
      if (id === "gosmao") {
        /* verrugas e pingos de gosma nos braços da fantasia */
        [0.35, 0.7].forEach(function (ff, fi) {
          var gp = ptXY(lerpPt(arm[0], arm[1], ff), dw, dh);
          c.fillStyle = "#4d7c0f";
          c.beginPath(); c.arc(gp[0], gp[1] - dh * 0.018, dh * 0.020, 0, 6.29); c.fill();
          var gp2 = ptXY(lerpPt(arm[1], arm[2], ff), dw, dh);
          c.fillStyle = "#65a30d";
          c.beginPath();
          c.ellipse(gp2[0], gp2[1] + dh * (0.035 + fi * 0.012),
                    dh * 0.016, dh * 0.030, 0, 0, 6.29);
          c.fill();
        });
      }
      /* punho encostado na mão: luva vermelha comprida no herói,
         pelúcia branca fofa no Papai Noel, punho normal no resto */
      var cuffFrom = id === "capa" ? 0.52 : id === "natal" ? 0.66 : 0.76;
      var cuffA = ptXY(lerpPt(arm[1], arm[2], cuffFrom), dw, dh);
      c.strokeStyle = style.cuff;
      c.lineWidth = dh * (id === "natal" ? 0.108 : 0.098);
      c.beginPath(); c.moveTo(cuffA[0], cuffA[1]);
      c.lineTo(pts[2][0], pts[2][1]); c.stroke();
      if (id === "capa") { /* filete dourado na boca da luva */
        var gloveEdge = ptXY(lerpPt(arm[1], arm[2], 0.52), dw, dh);
        var gAng = Math.atan2(pts[2][1] - pts[1][1], pts[2][0] - pts[1][0]);
        c.strokeStyle = "#facc15"; c.lineWidth = Math.max(1.6, dh * 0.016);
        c.beginPath();
        c.moveTo(gloveEdge[0] - Math.sin(gAng) * dh * 0.05, gloveEdge[1] + Math.cos(gAng) * dh * 0.05);
        c.lineTo(gloveEdge[0] + Math.sin(gAng) * dh * 0.05, gloveEdge[1] - Math.cos(gAng) * dh * 0.05);
        c.stroke();
      } else if (id === "natal") { /* bolinhas de pelúcia no punho */
        c.fillStyle = "#ffffff";
        [0.72, 0.86, 1].forEach(function (ff) {
          var pp = ptXY(lerpPt(arm[1], arm[2], ff), dw, dh);
          c.beginPath(); c.arc(pp[0], pp[1], dh * 0.040, 0, 6.29); c.fill();
        });
      }
      c.restore();
    });
  }
  /* munhequeira colada no pulso de verdade: centro exatamente no
     pulso medido do sprite, girando junto com o antebraço de cada
     pose. "brasil" = atoalhada amarela/verde com bandeirinha e
     etiqueta SUPER CT; "ouro" = preta e dourada do Lendário. */
  function drawWristbands(c, dw, dh, pose, kind) {
    pose.arms.forEach(function (arm, ai) {
      if (!arm) return;
      var elbow = ptXY(arm[1], dw, dh), wrist = ptXY(arm[2], dw, dh);
      var ang = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]);
      var bw = dh * 0.056, bh = dh * 0.078; /* ao longo do braço x volta do pulso */
      c.save();
      c.translate(wrist[0], wrist[1]); c.rotate(ang); c.lineJoin = "round";
      c.fillStyle = "rgba(0,0,0,.28)"; /* sombrinha de contato no pulso */
      rrPath(c, -bw / 2 + dh * 0.006, -bh / 2 + dh * 0.010, bw, bh, dh * 0.024); c.fill();
      if (kind === "ouro") {
        c.fillStyle = "#14141a";
        c.strokeStyle = "#a16207"; c.lineWidth = Math.max(1.2, dh * 0.011);
        rrPath(c, -bw / 2, -bh / 2, bw, bh, dh * 0.022); c.fill(); c.stroke();
        c.fillStyle = "#facc15"; /* filetes dourados nas bordas */
        c.fillRect(-bw * 0.36, -bh / 2 + 1, bw * 0.13, bh - 2);
        c.fillRect(bw * 0.23, -bh / 2 + 1, bw * 0.13, bh - 2);
        c.fillStyle = "#eab308"; /* plaquinha dourada no meio */
        c.strokeStyle = "#854d0e"; c.lineWidth = Math.max(1, dh * 0.008);
        c.beginPath();
        c.moveTo(0, -bh * 0.30); c.lineTo(bw * 0.22, 0);
        c.lineTo(0, bh * 0.30); c.lineTo(-bw * 0.22, 0);
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#f97316"; /* veinha de lava na plaquinha */
        c.beginPath(); c.arc(0, 0, bh * 0.10, 0, 6.29); c.fill();
      } else {
        c.fillStyle = "#facc15";
        c.strokeStyle = "rgba(20,83,45,.7)"; c.lineWidth = Math.max(1.2, dh * 0.011);
        rrPath(c, -bw / 2, -bh / 2, bw, bh, dh * 0.024); c.fill(); c.stroke();
        c.fillStyle = "#16a34a"; /* faixa verde do meio */
        c.fillRect(-bw * 0.21, -bh / 2 + 1, bw * 0.42, bh - 2);
        c.strokeStyle = "rgba(20,83,45,.35)"; c.lineWidth = Math.max(1, dh * 0.007);
        for (var fI = 0; fI < 5; fI++) { /* felpinhas do atoalhado */
          c.beginPath();
          c.moveTo(-bw / 2 + bw * (0.12 + fI * 0.19), -bh / 2 + 2);
          c.lineTo(-bw / 2 + bw * (0.12 + fI * 0.19), bh / 2 - 2);
          c.stroke();
        }
        if (ai === 1) {
          /* bandeirinha bordada: losango amarelo e círculo azul */
          c.fillStyle = "#fde047";
          c.beginPath();
          c.moveTo(0, -bh * 0.34); c.lineTo(bw * 0.20, 0);
          c.lineTo(0, bh * 0.34); c.lineTo(-bw * 0.20, 0);
          c.closePath(); c.fill();
          c.fillStyle = "#1d4ed8";
          c.beginPath(); c.arc(0, 0, bh * 0.17, 0, 6.29); c.fill();
          c.strokeStyle = "#ffffff"; c.lineWidth = Math.max(1, dh * 0.008);
          c.beginPath();
          c.moveTo(-bh * 0.15, bh * 0.06);
          c.quadraticCurveTo(0, -bh * 0.05, bh * 0.15, -bh * 0.08);
          c.stroke();
        } else {
          drawSmallShield(c, dw, dh, 0, 0, bw * 0.62);
        }
      }
      c.restore();
    });
  }
  /* escudo SUPER CT no peito, proporcional ao tronco medido */
  function drawChestShield(c, dw, dh, pose) {
    var chestX = (pose.chest[0] - 0.5) * dw, chestY = (pose.chest[1] - 1) * dh;
    var shW = pose.halfW * 1.5 * dw, shH = shW * 0.967;
    var shX = chestX - shW / 2, shY = chestY + dh * 0.01 - shH / 2;
    var pts = [[0.50, 0.045], [0.875, 0.20], [0.955, 0.40], [0.74, 0.75],
               [0.50, 0.965], [0.26, 0.75], [0.045, 0.40], [0.125, 0.20]];
    c.save();
    c.beginPath();
    pts.forEach(function (pt, i) {
      var px = shX + pt[0] * shW, py = shY + pt[1] * shH;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    });
    c.closePath(); c.clip();
    if (oficialShield.complete && oficialShield.naturalWidth) {
      c.drawImage(oficialShield, shX, shY, shW, shH);
    } else {
      c.fillStyle = "#0f172a"; c.fillRect(shX, shY, shW, shH);
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = "#fbbf24";
      c.font = "800 " + Math.round(dh * 0.055) + "px 'Baloo 2', sans-serif";
      c.fillText("SUPER", chestX, chestY - dh * 0.025);
      c.fillStyle = "#ffffff";
      c.font = "800 " + Math.round(dh * 0.047) + "px 'Baloo 2', sans-serif";
      c.fillText("CT", chestX, chestY + dh * 0.03);
    }
    c.restore();
  }
  /* bainha da manga curta atravessando o braço, na altura certa */
  function drawSleeveHems(c, dw, dh, pose, col, trim) {
    pose.arms.forEach(function (arm) {
      if (!arm) return;
      var a = ptXY(lerpPt(arm[0], arm[1], 0.62), dw, dh);
      var b = ptXY(arm[1], dw, dh), s0 = ptXY(arm[0], dw, dh);
      var ang = Math.atan2(b[1] - s0[1], b[0] - s0[0]);
      var px = -Math.sin(ang), py = Math.cos(ang), L = dh * 0.034;
      c.strokeStyle = col; c.lineWidth = Math.max(2, dh * 0.013); c.lineCap = "round";
      c.beginPath();
      c.moveTo(a[0] - px * L, a[1] - py * L); c.lineTo(a[0] + px * L, a[1] + py * L);
      c.stroke();
      if (trim) {
        var a2 = ptXY(lerpPt(arm[0], arm[1], 0.72), dw, dh);
        c.strokeStyle = trim; c.lineWidth = Math.max(1.4, dh * 0.008);
        c.beginPath();
        c.moveTo(a2[0] - px * L * 0.92, a2[1] - py * L * 0.92);
        c.lineTo(a2[0] + px * L * 0.92, a2[1] + py * L * 0.92);
        c.stroke();
      }
    });
  }
  /* ---- fantasia do Gosmão: máscara, fedor e enxame de moscas ----
     A máscara é o rosto do Gosmão das sprites: monstro verde sujo
     de chifrinhos, gorrinho azul listrado, sobrancelhas peludas,
     olhos amarelos de pálpebra caída, focinho, bocão aberto com
     dentes pontudos e língua, verrugas e gosma escorrendo. Ela
     tampa a cabeça inteira do herói, encaixada sobre os ombros.
     As moscas zumbem em órbitas ao redor da cabeça e do corpo
     (umas atrás, outras na frente), com vibração e rastrinho. */
  var GOSMAO_FLIES = [
    { anchor: "head", rx: 0.45, ry: 0.155, sp: -2.6, ph: 0.5, sz: 0.90, back: true },
    { anchor: "body", rx: 0.46, ry: 0.125, sp:  2.2, ph: 2.4, sz: 0.85, back: true },
    { anchor: "head", rx: 0.39, ry: 0.195, sp:  3.1, ph: 4.0, sz: 0.80, back: true },
    { anchor: "head", rx: 0.43, ry: 0.145, sp:  3.4, ph: 1.2, sz: 1.05 },
    { anchor: "head", rx: 0.46, ry: 0.175, sp: -2.9, ph: 3.3, sz: 0.95 },
    { anchor: "head", rx: 0.37, ry: 0.215, sp:  4.0, ph: 5.1, sz: 0.85 },
    { anchor: "body", rx: 0.44, ry: 0.135, sp: -3.0, ph: 0.8, sz: 1.00 },
    { anchor: "body", rx: 0.46, ry: 0.105, sp:  2.5, ph: 2.9, sz: 0.90 },
    { anchor: "body", rx: 0.40, ry: 0.165, sp:  3.7, ph: 4.6, sz: 0.80 }
  ];
  function gosmaoAnchors(dw, dh, pose) {
    if (pose.flip && pose.flipHead) {
      return { head: ptXY(pose.flipHead, dw, dh), body: [0, -dh * 0.48] };
    }
    return {
      head: [(pose.head.u - 0.5) * dw, (pose.head.v - 1) * dh],
      body: [(pose.chest[0] - 0.5) * dw, ((pose.chest[1] + pose.waist) / 2 - 1) * dh]
    };
  }
  function drawFly(c, x, y, ang, s, t, ph) {
    c.save(); c.translate(x, y); c.rotate(ang);
    var flap = 0.55 + 0.45 * Math.sin(t * 58 + ph * 9); /* asinhas batendo */
    c.fillStyle = "rgba(255,255,255,.78)";
    [-1, 1].forEach(function (sd) {
      c.beginPath();
      c.ellipse(-s * 0.15, sd * s * (0.55 + flap * 0.45),
                s * 0.95, s * 0.42, sd * (0.5 + flap * 0.35), 0, 6.29);
      c.fill();
    });
    c.fillStyle = "#292524"; /* corpinho listrado da mosca */
    c.beginPath(); c.ellipse(0, 0, s * 1.05, s * 0.68, 0, 0, 6.29); c.fill();
    c.strokeStyle = "rgba(214,211,209,.75)"; c.lineWidth = Math.max(0.8, s * 0.22);
    [-0.45, 0.05].forEach(function (fx) {
      c.beginPath();
      c.moveTo(s * fx, -s * 0.55); c.lineTo(s * fx, s * 0.55); c.stroke();
    });
    c.fillStyle = "#1c1917"; /* cabecinha com olhões vermelhos */
    c.beginPath(); c.arc(s * 1.05, 0, s * 0.58, 0, 6.29); c.fill();
    c.fillStyle = "#dc2626";
    [-1, 1].forEach(function (sd) {
      c.beginPath(); c.arc(s * 1.28, sd * s * 0.30, s * 0.30, 0, 6.29); c.fill();
    });
    c.restore();
  }
  function drawGosmaoFlies(c, dw, dh, t, pose, backLayer) {
    var anchors = gosmaoAnchors(dw, dh, pose);
    GOSMAO_FLIES.forEach(function (fly) {
      if (!!fly.back !== !!backLayer) return;
      var anchor = anchors[fly.anchor];
      var a = t * fly.sp + fly.ph;
      var posAt = function (aa) {
        return [anchor[0] + Math.cos(aa) * fly.rx * dw +
                  Math.sin(t * 13 + fly.ph * 7) * dw * 0.011,
                anchor[1] + Math.sin(aa) * fly.ry * dh +
                  Math.sin(t * 17 + fly.ph * 5) * dh * 0.008];
      };
      var p = posAt(a);
      for (var k = 3; k >= 1; k--) { /* rastrinho do zumbido */
        var tp = posAt(a - k * 0.16 * (fly.sp > 0 ? 1 : -1));
        c.globalAlpha = 0.10 + (3 - k) * 0.07;
        c.fillStyle = "#365314";
        c.beginPath(); c.arc(tp[0], tp[1], dh * 0.0085 * fly.sz, 0, 6.29); c.fill();
      }
      c.globalAlpha = 1;
      var vx = -Math.sin(a) * fly.rx * dw * fly.sp;
      var vy = Math.cos(a) * fly.ry * dh * fly.sp;
      drawFly(c, p[0], p[1], Math.atan2(vy, vx), dh * 0.021 * fly.sz, t, fly.ph);
    });
  }
  function drawGosmaoMask(c, dw, dh, t, cx, cy, rot, scale) {
    var rx = dw * 0.335 * scale, ry = dh * 0.215 * scale;
    var lw = Math.max(1.4, dh * 0.015 * scale);
    c.save(); c.translate(cx, cy); c.rotate(rot || 0);
    c.lineJoin = "round"; c.lineCap = "round";
    /* chifrinhos amarelo-esverdeados, atrás do gorrinho */
    [-1, 1].forEach(function (sd) {
      var hx = sd * rx * 0.60, hy = -ry * 0.80;
      var hornGrad = c.createLinearGradient(hx, hy, hx + sd * rx * 0.1, hy - ry * 0.42);
      hornGrad.addColorStop(0, "#a3b86b"); hornGrad.addColorStop(1, "#e7f0b8");
      c.fillStyle = hornGrad; c.strokeStyle = "#4d7c0f"; c.lineWidth = lw * 0.8;
      c.beginPath();
      c.moveTo(hx - rx * 0.13, hy + ry * 0.10);
      c.quadraticCurveTo(hx - rx * 0.16, hy - ry * 0.28, hx + sd * rx * 0.10, hy - ry * 0.44);
      c.quadraticCurveTo(hx + rx * 0.14, hy - ry * 0.20, hx + rx * 0.15, hy + ry * 0.10);
      c.quadraticCurveTo(hx, hy + ry * 0.20, hx - rx * 0.13, hy + ry * 0.10);
      c.closePath(); c.fill(); c.stroke();
    });
    /* cabeça verde de monstro sujo, bochechas e queixo largos */
    var headGrad = c.createLinearGradient(0, -ry, 0, ry);
    headGrad.addColorStop(0, "#a3e635");
    headGrad.addColorStop(0.55, "#84cc16");
    headGrad.addColorStop(1, "#65a30d");
    c.fillStyle = headGrad; c.strokeStyle = "#3f6212"; c.lineWidth = lw;
    c.beginPath();
    c.moveTo(-rx * 0.70, -ry * 0.80);
    c.quadraticCurveTo(-rx * 0.25, -ry * 1.04, rx * 0.30, -ry * 0.98);
    c.quadraticCurveTo(rx * 0.82, -ry * 0.90, rx * 0.94, -ry * 0.42);
    c.quadraticCurveTo(rx * 1.04, ry * 0.08, rx * 0.88, ry * 0.48);
    c.quadraticCurveTo(rx * 0.72, ry * 0.92, rx * 0.28, ry * 1.02);
    c.quadraticCurveTo(-rx * 0.18, ry * 1.08, -rx * 0.62, ry * 0.86);
    c.quadraticCurveTo(-rx * 1.02, ry * 0.55, -rx * 0.98, ry * 0.02);
    c.quadraticCurveTo(-rx * 0.96, -ry * 0.50, -rx * 0.70, -ry * 0.80);
    c.closePath(); c.fill(); c.stroke();
    /* brilho gosmento na testa */
    c.fillStyle = "rgba(236,252,203,.45)";
    c.beginPath();
    c.ellipse(-rx * 0.34, -ry * 0.66, rx * 0.34, ry * 0.20, -0.35, 0, 6.29);
    c.fill();
    /* gorrinho azul listrado entre os chifres, igual ao dele */
    c.save(); c.translate(rx * 0.04, -ry * 0.94); c.rotate(-0.05);
    c.fillStyle = "#2563eb"; c.strokeStyle = "#1e3a8a"; c.lineWidth = lw * 0.8;
    c.beginPath();
    c.moveTo(-rx * 0.40, ry * 0.10);
    c.quadraticCurveTo(-rx * 0.38, -ry * 0.30, 0, -ry * 0.34);
    c.quadraticCurveTo(rx * 0.38, -ry * 0.30, rx * 0.40, ry * 0.10);
    c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = lw * 0.95;
    c.beginPath();
    c.moveTo(-rx * 0.37, -ry * 0.10);
    c.quadraticCurveTo(0, -ry * 0.20, rx * 0.37, -ry * 0.10);
    c.stroke();
    c.fillStyle = "#1d4ed8"; /* barrinha dobrada do gorro */
    rrPath(c, -rx * 0.42, ry * 0.06, rx * 0.84, ry * 0.17, ry * 0.08);
    c.fill(); c.strokeStyle = "#1e3a8a"; c.lineWidth = lw * 0.7; c.stroke();
    c.restore();
    /* verrugas e manchas de sujeira na cara */
    [[-0.78, -0.30, 0.075], [-0.86, 0.28, 0.06], [0.84, -0.52, 0.065],
     [0.88, 0.30, 0.08], [-0.52, -0.78, 0.055], [0.58, 0.78, 0.06]].forEach(function (wt) {
      c.fillStyle = "#4d7c0f";
      c.beginPath(); c.arc(rx * wt[0], ry * wt[1], rx * wt[2], 0, 6.29); c.fill();
      c.fillStyle = "rgba(217,249,157,.8)";
      c.beginPath();
      c.arc(rx * wt[0] - rx * wt[2] * 0.3, ry * wt[1] - rx * wt[2] * 0.3,
            rx * wt[2] * 0.32, 0, 6.29);
      c.fill();
    });
    c.fillStyle = "rgba(101,77,32,.35)"; /* sujeirinha marrom */
    [[-0.62, 0.52, 0.16, 0.10], [0.70, -0.72, 0.14, 0.09]].forEach(function (st) {
      c.beginPath();
      c.ellipse(rx * st[0], ry * st[1], rx * st[2], ry * st[3], 0.4, 0, 6.29);
      c.fill();
    });
    /* sobrancelhas peludas e malvadas */
    c.strokeStyle = "#1c1917"; c.lineWidth = dh * 0.027 * scale;
    c.beginPath();
    c.moveTo(-rx * 0.58, -ry * 0.64);
    c.quadraticCurveTo(-rx * 0.30, -ry * 0.56, -rx * 0.02, -ry * 0.46);
    c.moveTo(rx * 0.16, -ry * 0.48);
    c.quadraticCurveTo(rx * 0.44, -ry * 0.56, rx * 0.70, -ry * 0.66);
    c.stroke();
    c.lineWidth = lw * 0.75; /* fiozinhos espetados da sobrancelha */
    [[-0.48, -0.62, -0.54, -0.76], [-0.28, -0.57, -0.30, -0.72],
     [0.34, -0.55, 0.32, -0.70], [0.56, -0.61, 0.62, -0.75]].forEach(function (hr) {
      c.beginPath();
      c.moveTo(rx * hr[0], ry * hr[1]); c.lineTo(rx * hr[2], ry * hr[3]);
      c.stroke();
    });
    /* olhos amarelos de pálpebra caída, olhando para a frente */
    [[-0.20, 0.30], [0.42, 0.24]].forEach(function (eye) {
      var ex = rx * eye[0], ey = -ry * 0.28;
      var erx = rx * eye[1], ery = ry * 0.30;
      var eyeGrad = c.createLinearGradient(ex, ey - ery, ex, ey + ery);
      eyeGrad.addColorStop(0, "#fef08a"); eyeGrad.addColorStop(1, "#eab308");
      c.fillStyle = eyeGrad; c.strokeStyle = "#365314"; c.lineWidth = lw * 0.85;
      c.beginPath(); c.ellipse(ex, ey, erx, ery, 0, 0, 6.29); c.fill(); c.stroke();
      c.fillStyle = "#422006"; /* pupila */
      c.beginPath();
      c.ellipse(ex + erx * 0.34, ey + ery * 0.10, erx * 0.30, ery * 0.44, 0, 0, 6.29);
      c.fill();
      c.fillStyle = "#ffffff";
      c.beginPath(); c.arc(ex + erx * 0.44, ey - ery * 0.08, dh * 0.010 * scale, 0, 6.29); c.fill();
      c.fillStyle = "#65a30d"; /* pálpebra verde caída por cima */
      c.beginPath();
      c.moveTo(ex - erx, ey - ery * 0.25);
      c.quadraticCurveTo(ex, ey - ery * 1.25, ex + erx, ey - ery * 0.25);
      c.quadraticCurveTo(ex, ey + ery * 0.28, ex - erx, ey - ery * 0.25);
      c.closePath(); c.fill();
      c.strokeStyle = "#365314"; c.lineWidth = lw * 0.8;
      c.beginPath(); /* linha da pálpebra e olheira embaixo */
      c.moveTo(ex - erx, ey - ery * 0.25);
      c.quadraticCurveTo(ex, ey + ery * 0.28, ex + erx, ey - ery * 0.25);
      c.moveTo(ex - erx * 0.8, ey + ery * 0.95);
      c.quadraticCurveTo(ex, ey + ery * 1.30, ex + erx * 0.8, ey + ery * 0.95);
      c.stroke();
    });
    /* focinho com duas narinas */
    c.fillStyle = "#a3e635"; c.strokeStyle = "#4d7c0f"; c.lineWidth = lw * 0.75;
    c.beginPath();
    c.ellipse(rx * 0.14, -ry * 0.01, rx * 0.19, ry * 0.135, 0, 0, 6.29);
    c.fill(); c.stroke();
    c.fillStyle = "#365314";
    [-1, 1].forEach(function (sd) {
      c.beginPath();
      c.ellipse(rx * 0.14 + sd * rx * 0.075, -ry * 0.01, rx * 0.035, ry * 0.045, 0, 0, 6.29);
      c.fill();
    });
    /* bocão aberto do Gosmão: língua, dentes pontudos e gosma */
    var mouthPath = function () {
      c.beginPath();
      c.moveTo(-rx * 0.70, ry * 0.16);
      c.quadraticCurveTo(-rx * 0.30, ry * 0.34, rx * 0.10, ry * 0.30);
      c.quadraticCurveTo(rx * 0.55, ry * 0.26, rx * 0.80, ry * 0.08);
      c.quadraticCurveTo(rx * 0.78, ry * 0.62, rx * 0.38, ry * 0.86);
      c.quadraticCurveTo(-rx * 0.05, ry * 1.00, -rx * 0.48, ry * 0.78);
      c.quadraticCurveTo(-rx * 0.74, ry * 0.55, -rx * 0.70, ry * 0.16);
      c.closePath();
    };
    var mouthGrad = c.createLinearGradient(0, ry * 0.2, 0, ry * 0.95);
    mouthGrad.addColorStop(0, "#7f1d1d"); mouthGrad.addColorStop(1, "#450a0a");
    mouthPath(); c.fillStyle = mouthGrad; c.fill();
    c.save(); mouthPath(); c.clip();
    c.fillStyle = "#ec4899"; /* língua rosada no fundo do bocão */
    c.beginPath();
    c.ellipse(rx * 0.06, ry * 0.88, rx * 0.44, ry * 0.30, 0, 0, 6.29);
    c.fill();
    c.strokeStyle = "rgba(157,23,77,.7)"; c.lineWidth = lw * 0.8;
    c.beginPath();
    c.moveTo(rx * 0.06, ry * 0.66);
    c.quadraticCurveTo(rx * 0.10, ry * 0.82, rx * 0.06, ry * 0.96);
    c.stroke();
    c.fillStyle = "#fefce8"; c.strokeStyle = "rgba(120,113,108,.8)";
    c.lineWidth = lw * 0.55;
    [[-0.58, 0.24, 0.30], [-0.36, 0.30, 0.38], [-0.12, 0.32, 0.26],
     [0.14, 0.31, 0.40], [0.40, 0.28, 0.30], [0.64, 0.20, 0.34]].forEach(function (th) {
      c.beginPath(); /* presas de cima, pontudas para baixo */
      c.moveTo(rx * (th[0] - 0.075), ry * th[1]);
      c.lineTo(rx * (th[0] + 0.075), ry * th[1]);
      c.lineTo(rx * th[0], ry * (th[1] + th[2]));
      c.closePath(); c.fill(); c.stroke();
    });
    [[-0.46, 0.80, 0.24], [-0.18, 0.90, 0.28], [0.18, 0.90, 0.24],
     [0.50, 0.80, 0.28]].forEach(function (th) {
      c.beginPath(); /* dentinhos de baixo, pontudos para cima */
      c.moveTo(rx * (th[0] - 0.065), ry * th[1]);
      c.lineTo(rx * (th[0] + 0.065), ry * th[1]);
      c.lineTo(rx * th[0], ry * (th[1] - th[2]));
      c.closePath(); c.fill(); c.stroke();
    });
    c.restore();
    mouthPath(); c.strokeStyle = "#365314"; c.lineWidth = lw; c.stroke();
    c.strokeStyle = "rgba(63,98,18,.75)"; c.lineWidth = lw * 0.8;
    c.beginPath(); /* ruguinhas do sorriso nas bochechas */
    c.moveTo(-rx * 0.84, ry * 0.10);
    c.quadraticCurveTo(-rx * 0.76, ry * 0.30, -rx * 0.82, ry * 0.48);
    c.moveTo(rx * 0.92, ry * 0.02);
    c.quadraticCurveTo(rx * 0.86, ry * 0.24, rx * 0.90, ry * 0.42);
    c.stroke();
    /* gosma escorrendo da testa e pingando do queixo */
    [[-0.66, -0.86, 0.34, 0], [0.76, -0.80, 0.28, 2.1]].forEach(function (dr) {
      var dripLen = ry * dr[2] * (0.9 + 0.18 * Math.sin(t * 3 + dr[3]));
      c.fillStyle = "#65a30d"; c.strokeStyle = "#3f6212"; c.lineWidth = lw * 0.6;
      c.beginPath();
      c.moveTo(rx * dr[0] - rx * 0.055, ry * dr[1]);
      c.quadraticCurveTo(rx * dr[0] - rx * 0.05, ry * dr[1] + dripLen * 0.7,
                         rx * dr[0], ry * dr[1] + dripLen);
      c.quadraticCurveTo(rx * dr[0] + rx * 0.05, ry * dr[1] + dripLen * 0.7,
                         rx * dr[0] + rx * 0.055, ry * dr[1]);
      c.closePath(); c.fill(); c.stroke();
    });
    [[-0.38, 0.94, 0.30, 1.2], [0.02, 1.04, 0.38, 3.4], [0.44, 0.92, 0.26, 5.0]].forEach(function (dr) {
      var dripLen = ry * dr[2] * (0.9 + 0.2 * Math.sin(t * 2.6 + dr[3]));
      c.fillStyle = "#84cc16"; c.strokeStyle = "#3f6212"; c.lineWidth = lw * 0.6;
      c.beginPath();
      c.moveTo(rx * dr[0] - rx * 0.06, ry * dr[1]);
      c.quadraticCurveTo(rx * dr[0] - rx * 0.055, ry * dr[1] + dripLen * 0.72,
                         rx * dr[0], ry * dr[1] + dripLen);
      c.quadraticCurveTo(rx * dr[0] + rx * 0.055, ry * dr[1] + dripLen * 0.72,
                         rx * dr[0] + rx * 0.06, ry * dr[1]);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "rgba(236,252,203,.75)";
      c.beginPath();
      c.arc(rx * dr[0] - rx * 0.02, ry * dr[1] + dripLen * 0.55, dh * 0.008 * scale, 0, 6.29);
      c.fill();
    });
    c.restore();
  }
  /* peças atrás do corpo, presas nele: capa nos ombros, capuz
     descansando atrás da cabeça, rabinho da fantasia na cintura */
  function drawOutfitBack(c, dw, dh, id, t, pose) {
    c.save(); c.lineJoin = "round";
    var headX = (pose.head.u - 0.5) * dw, headY = (pose.head.v - 1) * dh;
    var waistY = (pose.waist - 1) * dh;
    if ((id === "capa" || id === "lendario") && !pose.flip) {
      /* capa de fantasia de verdade: presa nos DOIS ombros da pose
         (a borda de cima acompanha a linha dos ombros, atrás do
         corpo), fluindo para trás com dobras e barra ondulada que
         balança com a corrida — nada flutuando solto */
      var chestXB = (pose.chest[0] - 0.5) * dw;
      var neckYB = (pose.neck - 1) * dh;
      var hwB = pose.halfW * dw;
      var botXB = (pose.botU - 0.5) * dw;
      var capeLen = id === "lendario" ? 0.66 : 1; /* capa curta do Lendário */
      var wave = Math.sin(t * 7) * dh * 0.035;
      var wave2 = Math.sin(t * 7 + 1.4) * dh * 0.05;
      var shBack = [chestXB - hwB * 0.95, neckYB + dh * 0.055];
      var shFront = [chestXB + hwB * 0.95, neckYB + dh * 0.045];
      var hemY = waistY + dh * 0.30 * capeLen;
      var tipX = chestXB - dw * 0.82 * capeLen;
      var capeGrad = c.createLinearGradient(shFront[0], neckYB, tipX, hemY);
      capeGrad.addColorStop(0, "#dc2626");
      capeGrad.addColorStop(0.55, "#b91c1c");
      capeGrad.addColorStop(1, "#7f1d1d");
      c.fillStyle = capeGrad;
      c.strokeStyle = "rgba(69,10,10,.65)"; c.lineWidth = Math.max(1.4, dh * 0.014);
      c.beginPath();
      c.moveTo(shFront[0], shFront[1]);
      /* borda presa nos ombros, atrás do pescoço */
      c.quadraticCurveTo(chestXB, neckYB - dh * 0.015, shBack[0], shBack[1]);
      /* voo para trás, subindo um pouco com o vento da corrida */
      c.quadraticCurveTo(chestXB - dw * 0.42 * capeLen, neckYB + dh * 0.02 + wave2,
                         tipX, waistY - dh * 0.02 + wave2);
      /* barra ondulada da capa, em três pontas */
      c.quadraticCurveTo(tipX + dw * 0.10, hemY - dh * 0.10 + wave,
                         chestXB - dw * 0.52 * capeLen, hemY + wave);
      c.quadraticCurveTo(chestXB - dw * 0.40 * capeLen, hemY - dh * 0.09 + wave2,
                         chestXB - dw * 0.28 * capeLen, hemY + dh * 0.015 + wave2);
      c.quadraticCurveTo(chestXB - dw * 0.18 * capeLen, hemY - dh * 0.08 + wave,
                         botXB - hwB * 0.55, hemY - dh * 0.03);
      /* borda interna descendo colada nas costas até o ombro da frente */
      c.quadraticCurveTo(botXB - hwB * 0.9, waistY + dh * 0.02, shFront[0], shFront[1]);
      c.closePath(); c.fill(); c.stroke();
      /* dobras do tecido, saindo dos ombros até a barra */
      c.strokeStyle = "rgba(69,10,10,.5)"; c.lineWidth = Math.max(1.2, dh * 0.012);
      [[0.72, 0.02], [0.50, 0.10], [0.30, 0.16]].forEach(function (fd, fi) {
        c.beginPath();
        c.moveTo(shBack[0] + dw * 0.02, shBack[1] + dh * 0.01);
        c.quadraticCurveTo(chestXB - dw * fd[0] * capeLen * 0.62,
                           (neckYB + hemY) / 2 + (fi % 2 ? wave : wave2),
                           chestXB - dw * fd[0] * capeLen, hemY - dh * fd[1] + wave);
        c.stroke();
      });
      c.strokeStyle = "rgba(254,202,202,.45)"; /* luz na dobra do meio */
      c.beginPath();
      c.moveTo(shBack[0] + dw * 0.05, shBack[1] + dh * 0.03);
      c.quadraticCurveTo(chestXB - dw * 0.34 * capeLen, (neckYB + hemY) / 2 + wave2,
                         chestXB - dw * 0.46 * capeLen, hemY - dh * 0.06 + wave);
      c.stroke();
    } else if ((id === "moletom" || id === "cortavento") && !pose.flip) {
      /* capuz de verdade, caído atrás da cabeça e preso nos ombros */
      var hoodCol = id === "moletom" ? "#14181f" : "#eef2f7";
      var lining = id === "moletom" ? "#262c38" : "#0f172a";
      c.fillStyle = hoodCol;
      c.strokeStyle = id === "moletom" ? "rgba(0,0,0,.6)" : "rgba(100,116,139,.75)";
      c.lineWidth = Math.max(1.2, dh * 0.012);
      c.beginPath();
      c.moveTo(headX - dw * 0.08, headY - dh * 0.07);
      c.quadraticCurveTo(headX - dw * 0.34, headY - dh * 0.06, headX - dw * 0.33, headY + dh * 0.07);
      c.quadraticCurveTo(headX - dw * 0.32, headY + dh * 0.19, headX - dw * 0.15, headY + dh * 0.21);
      c.quadraticCurveTo(headX - dw * 0.03, headY + dh * 0.14, headX - dw * 0.04, headY + dh * 0.01);
      c.quadraticCurveTo(headX - dw * 0.04, headY - dh * 0.04, headX - dw * 0.08, headY - dh * 0.07);
      c.fill(); c.stroke();
      c.fillStyle = lining; /* forro espiando na borda do capuz */
      c.beginPath();
      c.ellipse(headX - dw * 0.255, headY + dh * 0.05, dw * 0.042, dh * 0.052, -0.25, 0, 6.29);
      c.fill();
      c.strokeStyle = id === "moletom" ? "rgba(255,255,255,.16)" : "rgba(100,116,139,.45)";
      c.lineWidth = Math.max(1, dh * 0.009);
      c.beginPath(); /* dobra do capuz caído */
      c.moveTo(headX - dw * 0.28, headY - dh * 0.01);
      c.quadraticCurveTo(headX - dw * 0.20, headY + dh * 0.06, headX - dw * 0.24, headY + dh * 0.15);
      c.stroke();
    } else if (id === "pintinho" && !pose.flip) {
      /* rabinho de penas costurado no quadril da fantasia, encostado
         no corpo (a base das penas fica dentro da cintura) */
      var tailX = (pose.botU - 0.5) * dw - pose.halfW * dw * 0.85;
      c.fillStyle = "#facc15";
      c.strokeStyle = "#ca8a04"; c.lineWidth = Math.max(1.2, dh * 0.012);
      [[-0.13, -0.015, -0.75], [-0.17, 0.05, -0.3], [-0.14, 0.115, 0.2]].forEach(function (f) {
        c.beginPath();
        c.ellipse(tailX + dw * f[0], waistY + dh * f[1], dw * 0.155, dh * 0.052, f[2], 0, 6.29);
        c.fill(); c.stroke();
      });
      c.fillStyle = "#fde047"; /* peninhas claras por cima do rabinho */
      [[-0.15, 0.015, -0.5], [-0.16, 0.08, -0.05]].forEach(function (f) {
        c.beginPath();
        c.ellipse(tailX + dw * f[0], waistY + dh * f[1], dw * 0.11, dh * 0.036, f[2], 0, 6.29);
        c.fill();
      });
    } else if (id === "tubarao" && !pose.flip) {
      c.fillStyle = "#64748b"; /* nadadeira caudal presa na cintura */
      c.strokeStyle = "#334155"; c.lineWidth = Math.max(1.2, dh * 0.012);
      c.beginPath();
      c.moveTo(-dw * 0.20, waistY + dh * 0.02);
      c.quadraticCurveTo(-dw * 0.48, waistY - dh * 0.10, -dw * 0.52, waistY - dh * 0.22);
      c.quadraticCurveTo(-dw * 0.38, waistY + dh * 0.02, -dw * 0.50, waistY + dh * 0.16);
      c.quadraticCurveTo(-dw * 0.34, waistY + dh * 0.12, -dw * 0.20, waistY + dh * 0.10);
      c.closePath(); c.fill(); c.stroke();
    } else if (id === "gosmao") {
      if (!pose.flip) {
        /* nuvenzinha de fedor atrás dos ombros e fiozinhos de
           cheiro subindo dos lados do corpo */
        var chestXB2 = (pose.chest[0] - 0.5) * dw;
        var neckYB2 = (pose.neck - 1) * dh;
        c.fillStyle = "rgba(132,204,22,.16)";
        [[-0.36, 0.03, 0.075], [-0.27, -0.04, 0.058], [0.38, 0.01, 0.070],
         [0.30, -0.05, 0.055]].forEach(function (puff, pi) {
          var bobP = Math.sin(t * 2.4 + pi * 1.7) * dh * 0.012;
          c.beginPath();
          c.arc(chestXB2 + dw * puff[0], neckYB2 + dh * puff[1] + bobP,
                dh * puff[2], 0, 6.29);
          c.fill();
        });
        c.strokeStyle = "rgba(101,163,13,.55)";
        c.lineWidth = Math.max(1.2, dh * 0.013);
        [-0.44, 0.47].forEach(function (sx, si) {
          var rise = (t * 0.35 + si * 0.5) % 1; /* cheiro subindo */
          c.globalAlpha = 0.35 + 0.65 * Math.sin(rise * Math.PI);
          c.beginPath();
          for (var wi = 0; wi <= 12; wi++) {
            var wf = wi / 12;
            var wx = chestXB2 + dw * sx + Math.sin(wf * 9 + t * 3 + si * 2) * dw * 0.035;
            var wy = waistY - dh * (0.02 + wf * 0.34) - rise * dh * 0.05;
            if (wi === 0) c.moveTo(wx, wy); else c.lineTo(wx, wy);
          }
          c.stroke();
        });
        c.globalAlpha = 1;
      }
      drawGosmaoFlies(c, dw, dh, t, pose, true); /* moscas de trás */
    }
    c.restore();
  }
  /* Barba branca de Papai Noel SÓ do Kal-El (na Miah não tem):
     nasce nas costeletas, abraça o queixo sem tampar olho nem
     boca, tem bigodão embaixo do nariz e a ponta desce fofa
     sobre o casaco, balançando de leve com o movimento. */
  function drawSantaBeard(c, dw, dh, t, headX, headY, neckY) {
    var sway = Math.sin(t * 5.2) * dw * 0.010;
    var tipX = headX + dw * 0.015 + sway, tipY = neckY + dh * 0.145;
    c.save(); c.lineJoin = "round"; c.lineCap = "round";
    var grad = c.createLinearGradient(headX, headY, tipX, tipY);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.65, "#f8fafc");
    grad.addColorStop(1, "#dbe7f3");
    c.fillStyle = grad;
    c.strokeStyle = "rgba(100,116,139,.55)"; c.lineWidth = Math.max(1.2, dh * 0.011);
    c.beginPath();
    c.moveTo(headX - dw * 0.150, headY + dh * 0.045); /* costeleta */
    c.quadraticCurveTo(headX - dw * 0.205, headY + dh * 0.115,
                       headX - dw * 0.165, headY + dh * 0.195);
    c.quadraticCurveTo(headX - dw * 0.105, neckY + dh * 0.085, tipX, tipY);
    c.quadraticCurveTo(headX + dw * 0.135 + sway, neckY + dh * 0.065,
                       headX + dw * 0.190, headY + dh * 0.165);
    c.quadraticCurveTo(headX + dw * 0.218, headY + dh * 0.125,
                       headX + dw * 0.190, headY + dh * 0.100); /* bochecha da frente */
    c.quadraticCurveTo(headX + dw * 0.110, headY + dh * 0.125,
                       headX + dw * 0.020, headY + dh * 0.112); /* embaixo da boca */
    c.quadraticCurveTo(headX - dw * 0.080, headY + dh * 0.090,
                       headX - dw * 0.150, headY + dh * 0.045);
    c.closePath(); c.fill(); c.stroke();
    /* bolinhas fofas na borda, para parecer pelúcia de verdade */
    c.fillStyle = "#ffffff";
    [[-0.175, 0.095, 0.036], [-0.180, 0.160, 0.041], [-0.128, 0.222, 0.042],
     [-0.050, 0.258, 0.039], [0.045, 0.265, 0.037], [0.130, 0.228, 0.040],
     [0.185, 0.180, 0.038], [0.202, 0.128, 0.033]].forEach(function (pb) {
      c.beginPath();
      c.arc(headX + dw * pb[0] + sway * Math.max(0, pb[1] - 0.1),
            headY + dh * pb[1], dh * pb[2], 0, 6.29);
      c.fill();
    });
    /* fios da barba descendo até a ponta */
    c.strokeStyle = "rgba(148,163,184,.65)"; c.lineWidth = Math.max(1, dh * 0.009);
    [[-0.105, 0.135, -0.070, 0.22], [-0.032, 0.14, -0.016, 0.245],
     [0.045, 0.14, 0.045, 0.23], [0.112, 0.145, 0.100, 0.21]].forEach(function (st) {
      c.beginPath();
      c.moveTo(headX + dw * st[0], headY + dh * st[1]);
      c.quadraticCurveTo(headX + dw * (st[0] + st[2]) / 2 + sway * 0.5,
                         headY + dh * (st[1] + st[3]) / 2,
                         headX + dw * st[2] + sway, headY + dh * st[3]);
      c.stroke();
    });
    /* bigodão de Papai Noel embaixo do nariz, sem tampar a boca */
    c.fillStyle = "#ffffff";
    c.strokeStyle = "rgba(100,116,139,.45)"; c.lineWidth = Math.max(1, dh * 0.008);
    [[0.065, 0.082, -0.30], [0.148, 0.088, 0.28]].forEach(function (mu) {
      c.beginPath();
      c.ellipse(headX + dw * mu[0], headY + dh * mu[1],
                dw * 0.068, dh * 0.021, mu[2], 0, 6.29);
      c.fill(); c.stroke();
    });
    c.restore();
  }
  /* detalhes da roupa no tronco e na cabeça, ancorados na pose */
  function drawOutfitFront(c, dw, dh, id, t, head, pose, heroKey) {
    if (id === "padrao") return;
    c.save(); c.lineJoin = "round"; c.lineCap = "round";
    var lw = Math.max(1.4, dh * 0.015);
    var neckY = (pose.neck - 1) * dh, waistY = (pose.waist - 1) * dh;
    var chestX = (pose.chest[0] - 0.5) * dw, chestY = (pose.chest[1] - 1) * dh;
    var headX = (pose.head.u - 0.5) * dw, headY = (pose.head.v - 1) * dh;
    var topY = (pose.head.top - 1) * dh;
    if (id === "munhequeira") {
      drawWristbands(c, dw, dh, pose, "brasil");
    } else if (id === "oficial") {
      /* camiseta de lava vestida de verdade: gola na base do
         pescoço, bainha da manga curta atravessando o braço e o
         escudo SUPER CT centrado no peito, proporcional ao tronco */
      if (!pose.flip) {
        var hwO = pose.halfW * dw;
        c.strokeStyle = "rgba(69,10,10,.85)"; c.lineWidth = lw * 1.05;
        c.beginPath(); /* gola redonda */
        c.moveTo(chestX - hwO * 0.55, neckY + dh * 0.032);
        c.quadraticCurveTo(chestX, neckY + dh * 0.082, chestX + hwO * 0.55, neckY + dh * 0.028);
        c.stroke();
        drawSleeveHems(c, dw, dh, pose, "#7f1d1d", "#f97316");
        drawChestShield(c, dw, dh, pose);
      }
    } else if (id === "lendario") {
      /* Lendário Super CT: gola em V dourada, escudo no peito,
         filetes dourados, ombreiras nos ombros, munhequeiras
         douradas nos pulsos e brilhinhos de campeão */
      if (!pose.flip) {
        var hwL = pose.halfW * dw;
        c.strokeStyle = "#facc15"; c.lineWidth = lw * 1.15;
        c.beginPath(); /* gola em V dourada */
        c.moveTo(chestX - hwL * 0.55, neckY + dh * 0.035);
        c.lineTo(chestX, neckY + dh * 0.09);
        c.lineTo(chestX + hwL * 0.55, neckY + dh * 0.035);
        c.stroke();
        c.strokeStyle = "rgba(234,179,8,.9)"; c.lineWidth = lw * 0.8;
        [-1, 1].forEach(function (sd) { /* filetes descendo do escudo */
          c.beginPath();
          c.moveTo(chestX + sd * hwL * 0.72, chestY + dh * 0.055);
          c.quadraticCurveTo(chestX + sd * hwL * 0.92, (chestY + waistY) / 2,
                             (pose.botU - 0.5) * dw + sd * hwL * 0.88, waistY + dh * 0.02);
          c.stroke();
        });
        drawSleeveHems(c, dw, dh, pose, "#a16207", "#facc15");
        drawChestShield(c, dw, dh, pose);
        /* ombreiras douradas em camadas, presas nos ombros */
        pose.arms.forEach(function (arm, ai) {
          if (!arm) return;
          var sx = chestX + (ai ? hwL * 0.92 : -hwL * 0.92);
          var sy = neckY + dh * 0.075, R = dh * (ai ? 0.038 : 0.032);
          for (var pi = 0; pi < 3; pi++) {
            c.fillStyle = pi % 2 ? "#ca8a04" : "#eab308";
            c.strokeStyle = "#854d0e"; c.lineWidth = Math.max(1, dh * 0.008);
            c.beginPath();
            c.ellipse(sx, sy + pi * dh * 0.016, R - pi * dh * 0.004,
                      R * 0.82, 0, Math.PI, 0);
            c.closePath(); c.fill(); c.stroke();
          }
          c.fillStyle = "#fef08a";
          c.beginPath(); c.arc(sx, sy - R * 0.55, dh * 0.011, 0, 6.29); c.fill();
        });
        drawWristbands(c, dw, dh, pose, "ouro");
        for (var sI = 0; sI < 4; sI++) { /* brilhinhos lendários */
          var sx2 = chestX + dw * (-0.16 + sI * 0.11);
          var sy2 = chestY + dh * (sI % 2 ? 0.10 : -0.085);
          c.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 4.5 + sI * 1.7));
          c.fillStyle = "#fef9c3";
          starPath(c, sx2, sy2, dh * 0.026, -Math.PI / 2 + t * 1.5 + sI); c.fill();
        }
        c.globalAlpha = 1;
      } else {
        drawWristbands(c, dw, dh, pose, "ouro");
      }
    } else if (id === "moletom") {
      if (!pose.flip) {
        var swayM = Math.sin(t * 6) * dw * 0.016;
        c.strokeStyle = "#e5e7eb"; c.lineWidth = lw * 0.95; /* cordões do capuz */
        [[-0.05, -0.07], [0.07, 0.09]].forEach(function (cord) {
          c.beginPath();
          c.moveTo(chestX + dw * cord[0], neckY + dh * 0.02);
          c.quadraticCurveTo(chestX + dw * cord[0] + swayM, neckY + dh * 0.09,
            chestX + dw * cord[1] + swayM, neckY + dh * 0.135);
          c.stroke();
          c.fillStyle = "#f8fafc";
          c.beginPath();
          c.arc(chestX + dw * cord[1] + swayM, neckY + dh * 0.14, dh * 0.013, 0, 6.29);
          c.fill();
        });
        drawSmallShield(c, dw, dh, chestX + dw * 0.135, neckY + dh * 0.095, dw * 0.165);
        /* bolso canguru costurado na barriga do moletom */
        c.fillStyle = "rgba(255,255,255,.07)";
        c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = lw * 0.8;
        c.beginPath();
        c.moveTo(chestX - dw * 0.11, waistY - dh * 0.105);
        c.lineTo(chestX + dw * 0.14, waistY - dh * 0.105);
        c.lineTo(chestX + dw * 0.19, waistY - dh * 0.018);
        c.lineTo(chestX - dw * 0.16, waistY - dh * 0.018);
        c.closePath(); c.fill(); c.stroke();
        c.beginPath();
        c.moveTo(chestX - dw * 0.11, waistY - dh * 0.105);
        c.lineTo(chestX - dw * 0.16, waistY - dh * 0.018);
        c.moveTo(chestX + dw * 0.14, waistY - dh * 0.105);
        c.lineTo(chestX + dw * 0.19, waistY - dh * 0.018);
        c.stroke();
        /* barra canelada */
        c.fillStyle = "rgba(0,0,0,.45)";
        rrPath(c, chestX - dw * 0.215, waistY - dh * 0.02, dw * 0.45, dh * 0.04, dh * 0.012); c.fill();
        c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = lw * 0.55;
        for (var rI = 0; rI < 8; rI++) {
          c.beginPath();
          c.moveTo(chestX + dw * (-0.18 + rI * 0.052), waistY - dh * 0.018);
          c.lineTo(chestX + dw * (-0.18 + rI * 0.052), waistY + dh * 0.018);
          c.stroke();
        }
      }
    } else if (id === "cortavento") {
      if (!pose.flip) {
        c.fillStyle = "#0f172a"; /* forro preto aparecendo na gola */
        c.beginPath();
        c.moveTo(chestX - dw * 0.09, neckY + dh * 0.002);
        c.quadraticCurveTo(chestX + dw * 0.02, neckY + dh * 0.045, chestX + dw * 0.13, neckY);
        c.lineTo(chestX + dw * 0.07, neckY + dh * 0.075);
        c.lineTo(chestX - dw * 0.03, neckY + dh * 0.075);
        c.closePath(); c.fill();
        c.strokeStyle = "#0f172a"; c.lineWidth = lw * 1.45; /* zíper preto central */
        c.beginPath();
        c.moveTo(chestX + dw * 0.02, neckY + dh * 0.07);
        c.lineTo(chestX + dw * 0.02, waistY + dh * 0.015);
        c.stroke();
        c.strokeStyle = "rgba(15,23,42,.5)"; c.lineWidth = lw * 0.55;
        for (var zI = 0; zI < 6; zI++) {
          var zy = neckY + dh * (0.10 + zI * 0.032);
          if (zy > waistY) break;
          c.beginPath();
          c.moveTo(chestX + dw * 0.006, zy); c.lineTo(chestX + dw * 0.034, zy);
          c.stroke();
        }
        c.fillStyle = "#0f172a"; /* puxador do zíper */
        rrPath(c, chestX + dw * 0.009, neckY + dh * 0.045, dw * 0.022, dh * 0.04, dh * 0.009); c.fill();
        drawSmallShield(c, dw, dh, chestX + dw * 0.145, neckY + dh * 0.095, dw * 0.16);
        c.strokeStyle = "#0f172a"; c.lineWidth = lw * 1.0; /* bolsos com zíper */
        c.beginPath();
        c.moveTo(chestX - dw * 0.175, waistY - dh * 0.095);
        c.lineTo(chestX - dw * 0.14, waistY - dh * 0.025);
        c.moveTo(chestX + dw * 0.205, waistY - dh * 0.095);
        c.lineTo(chestX + dw * 0.175, waistY - dh * 0.025);
        c.stroke();
        c.fillStyle = "rgba(100,116,139,.35)"; /* barra elástica */
        rrPath(c, chestX - dw * 0.215, waistY - dh * 0.018, dw * 0.45, dh * 0.038, dh * 0.012); c.fill();
      }
    } else if (id === "tubarao") {
      if (!pose.flip) {
        /* barriga branca da fantasia, costurada na frente do tronco */
        c.fillStyle = "#f8fafc";
        c.strokeStyle = "rgba(71,85,105,.55)"; c.lineWidth = lw * 0.7;
        c.beginPath();
        c.ellipse(chestX + dw * 0.055, (neckY + waistY) / 2 + dh * 0.02,
                  dw * 0.088, (waistY - neckY) * 0.40, 0.08, 0, 6.29);
        c.fill(); c.stroke();
        /* colar de dentinhos na gola da fantasia */
        c.fillStyle = "#ffffff";
        for (var dI = 0; dI < 5; dI++) {
          var dx = chestX + dw * (-0.10 + dI * 0.055);
          c.beginPath();
          c.moveTo(dx, neckY + dh * 0.015);
          c.lineTo(dx + dw * 0.045, neckY + dh * 0.015);
          c.lineTo(dx + dw * 0.022, neckY + dh * 0.062);
          c.closePath(); c.fill();
        }
      }
      if (head && !pose.flip) { /* barbatana dorsal presa no capuz da fantasia */
        c.fillStyle = "#64748b"; c.strokeStyle = "#334155"; c.lineWidth = lw;
        c.beginPath();
        c.moveTo(headX - dw * 0.20, topY + dh * 0.10);
        c.quadraticCurveTo(headX - dw * 0.16, topY - dh * 0.13, headX + dw * 0.18, topY - dh * 0.07);
        c.quadraticCurveTo(headX + dw * 0.02, topY + dh * 0.02, headX + dw * 0.15, topY + dh * 0.10);
        c.quadraticCurveTo(headX - dw * 0.02, topY + dh * 0.14, headX - dw * 0.20, topY + dh * 0.10);
        c.fill(); c.stroke();
        c.fillStyle = "#94a3b8";
        c.beginPath();
        c.moveTo(headX - dw * 0.10, topY + dh * 0.07);
        c.quadraticCurveTo(headX - dw * 0.07, topY - dh * 0.06, headX + dw * 0.08, topY - dh * 0.035);
        c.quadraticCurveTo(headX - dw * 0.01, topY + dh * 0.03, headX + dw * 0.04, topY + dh * 0.075);
        c.closePath(); c.fill();
      }
    } else if (id === "natal") {
      /* Fantasia de Papai Noel vestida de verdade e regulada no
         corpo: casaco vermelho cobrindo o tronco medido da pose,
         faixa de pelúcia no meio, saia do casaco acompanhando o
         quadril, cinto na cintura e gorro COMPLETO tampando todo
         o cabelo (pedido do Victor: pode esconder o cabelo). */
      var hwN = pose.halfW * dw, botXN = (pose.botU - 0.5) * dw;
      if (!pose.flip) {
        /* saia do casaco sobre o quadril, barra seguindo a inclinação */
        var hemDrop = pose.lean * hwN;
        c.fillStyle = "#b91c1c"; c.strokeStyle = "rgba(69,10,10,.6)"; c.lineWidth = lw * 0.8;
        c.beginPath();
        c.moveTo(botXN - hwN * 1.02, waistY - dh * 0.01 - hemDrop);
        c.lineTo(botXN + hwN * 1.02, waistY - dh * 0.01 + hemDrop);
        c.lineTo(botXN + hwN * 1.16, waistY + dh * 0.105 + hemDrop);
        c.quadraticCurveTo(botXN, waistY + dh * 0.145, botXN - hwN * 1.16, waistY + dh * 0.105 - hemDrop);
        c.closePath(); c.fill(); c.stroke();
        /* faixa de pelúcia branca no meio do casaco, do pescoço ao cinto */
        c.fillStyle = "#ffffff";
        rrPath(c, chestX - dw * 0.026, neckY + dh * 0.018, dw * 0.062,
               waistY - neckY - dh * 0.01, dw * 0.03); c.fill();
        for (var fI = 0; fI < 5; fI++) {
          var fyN = neckY + dh * (0.045 + fI * 0.045);
          if (fyN > waistY - dh * 0.03) break;
          c.beginPath(); c.arc(chestX + dw * 0.005, fyN, dh * 0.030, 0, 6.29); c.fill();
        }
        /* costuras laterais do casaco, coladas no tronco */
        c.strokeStyle = "rgba(69,10,10,.45)"; c.lineWidth = lw * 0.7;
        [-1, 1].forEach(function (sd) {
          c.beginPath();
          c.moveTo(chestX + sd * hwN * 0.82, neckY + dh * 0.05);
          c.quadraticCurveTo(chestX + sd * hwN * 0.95, (neckY + waistY) / 2,
                             botXN + sd * hwN * 0.98, waistY - dh * 0.02);
          c.stroke();
        });
        /* gola de pelúcia abraçando o pescoço */
        c.fillStyle = "#ffffff";
        for (var gI = 0; gI < 6; gI++) {
          c.beginPath();
          c.arc(chestX + (gI - 2.5) * hwN * 0.36,
                neckY + dh * 0.026 + Math.abs(gI - 2.5) * dh * 0.005,
                dh * 0.032, 0, 6.29);
          c.fill();
        }
        /* cinto preto com fivela dourada, exatamente na cintura da pose */
        c.fillStyle = "#1c1917";
        rrPath(c, botXN - hwN * 1.08, waistY - dh * 0.040, hwN * 2.16, dh * 0.054, dh * 0.016); c.fill();
        c.fillStyle = "#facc15"; c.strokeStyle = "#a16207"; c.lineWidth = lw * 0.7;
        rrPath(c, botXN - dw * 0.012, waistY - dh * 0.048, dw * 0.095, dh * 0.070, dh * 0.014);
        c.fill(); c.stroke();
        c.fillStyle = "#1c1917";
        rrPath(c, botXN + dw * 0.008, waistY - dh * 0.033, dw * 0.055, dh * 0.040, dh * 0.01); c.fill();
        /* barra de pelúcia na borda da saia do casaco */
        c.fillStyle = "#ffffff";
        for (var bI = 0; bI < 7; bI++) {
          var bxN = botXN + (bI - 3) * hwN * 0.36;
          c.beginPath();
          c.arc(bxN, waistY + dh * 0.118 + (bxN - botXN) * pose.lean -
                Math.abs(bI - 3) * dh * 0.004, dh * 0.030, 0, 6.29);
          c.fill();
        }
        /* luzinhas costuradas no peito, dentro da largura do tronco */
        var cols = ["#facc15", "#38bdf8", "#f472b6", "#4ade80", "#fb923c"];
        c.strokeStyle = "rgba(20,83,45,.9)"; c.lineWidth = lw * 0.7;
        c.beginPath();
        c.moveTo(chestX - hwN * 0.85, chestY - dh * 0.035);
        c.quadraticCurveTo(chestX, chestY + dh * 0.03, chestX + hwN * 0.9, chestY - dh * 0.035);
        c.stroke();
        for (var lI = 0; lI < 5; lI++) {
          var lx = chestX + (lI - 2) * hwN * 0.44;
          var ly = chestY - dh * 0.035 + Math.sin(lI / 4 * Math.PI) * dh * 0.042;
          c.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(t * 5 + lI * 1.3));
          c.fillStyle = cols[lI];
          c.beginPath(); c.arc(lx, ly, dh * 0.023, 0, 6.29); c.fill();
          c.globalAlpha = 0.35;
          c.beginPath(); c.arc(lx, ly, dh * 0.038, 0, 6.29); c.fill();
        }
        c.globalAlpha = 1;
      }
      if (head && !pose.flip) {
        /* GORRO COMPLETO: cobre o cabelo inteiro — copa grande sobre
           a cabeça, aba de trás descendo até o pescoço atrás da
           orelha, faixa de pelúcia na testa, ponta caída para trás
           e pompom. Só o rosto fica de fora, como fantasia mesmo. */
        var pomX = headX - dw * 0.47, pomY = headY - dh * 0.115;
        /* ponta do gorro caída para trás, saindo da copa */
        c.fillStyle = "#dc2626"; c.strokeStyle = "#7f1d1d"; c.lineWidth = lw;
        c.beginPath();
        c.moveTo(headX - dw * 0.10, topY - dh * 0.015);
        c.quadraticCurveTo(headX - dw * 0.34, topY - dh * 0.055, pomX + dw * 0.03, pomY - dh * 0.01);
        c.quadraticCurveTo(headX - dw * 0.33, headY - dh * 0.085, headX - dw * 0.24, headY - dh * 0.045);
        c.quadraticCurveTo(headX - dw * 0.16, topY + dh * 0.045, headX - dw * 0.10, topY - dh * 0.015);
        c.closePath(); c.fill(); c.stroke();
        /* copa + aba de trás tampando todo o cabelo */
        var hatGrad = c.createLinearGradient(headX - dw * 0.3, topY, headX + dw * 0.2, headY);
        hatGrad.addColorStop(0, "#ef4444");
        hatGrad.addColorStop(0.6, "#dc2626");
        hatGrad.addColorStop(1, "#b91c1c");
        c.fillStyle = hatGrad;
        c.beginPath();
        c.moveTo(headX + dw * 0.205, headY - dh * 0.030); /* testa, na frente */
        c.quadraticCurveTo(headX + dw * 0.20, topY - dh * 0.035, headX + dw * 0.02, topY - dh * 0.055);
        c.quadraticCurveTo(headX - dw * 0.24, topY - dh * 0.06, headX - dw * 0.335, headY - dh * 0.075);
        c.quadraticCurveTo(headX - dw * 0.375, headY + dh * 0.03, headX - dw * 0.315, neckY + dh * 0.015);
        c.quadraticCurveTo(headX - dw * 0.18, neckY + dh * 0.04, headX - dw * 0.035, neckY - dh * 0.015);
        c.quadraticCurveTo(headX - dw * 0.02, headY + dh * 0.035, headX - dw * 0.045, headY - dh * 0.01);
        c.quadraticCurveTo(headX + dw * 0.06, headY - dh * 0.045, headX + dw * 0.205, headY - dh * 0.030);
        c.closePath(); c.fill(); c.stroke();
        /* dobras do tecido do gorro */
        c.strokeStyle = "rgba(69,10,10,.45)"; c.lineWidth = lw * 0.75;
        c.beginPath();
        c.moveTo(headX - dw * 0.05, topY - dh * 0.04);
        c.quadraticCurveTo(headX - dw * 0.13, headY - dh * 0.09, headX - dw * 0.16, headY - dh * 0.03);
        c.moveTo(headX - dw * 0.26, topY + dh * 0.01);
        c.quadraticCurveTo(headX - dw * 0.28, headY + dh * 0.04, headX - dw * 0.24, neckY - dh * 0.02);
        c.stroke();
        c.strokeStyle = "rgba(254,202,202,.5)";
        c.beginPath();
        c.moveTo(headX + dw * 0.10, topY - dh * 0.03);
        c.quadraticCurveTo(headX + dw * 0.02, headY - dh * 0.10, headX - dw * 0.02, headY - dh * 0.045);
        c.stroke();
        /* faixa de pelúcia branca na testa, fofa e bem encaixada */
        c.fillStyle = "#ffffff"; c.strokeStyle = "rgba(100,116,139,.55)"; c.lineWidth = lw * 0.7;
        c.beginPath();
        c.moveTo(headX - dw * 0.30, headY + dh * 0.012);
        c.quadraticCurveTo(headX - dw * 0.02, headY - dh * 0.055, headX + dw * 0.225, headY - dh * 0.038);
        c.quadraticCurveTo(headX + dw * 0.245, headY + dh * 0.005, headX + dw * 0.20, headY + dh * 0.014);
        /* borda de baixo desce mais atrás e no meio, tampando a
           franja e a lateral do cabelo sem cobrir o olho */
        c.quadraticCurveTo(headX + dw * 0.02, headY + dh * 0.045, headX - dw * 0.14, headY + dh * 0.062);
        c.quadraticCurveTo(headX - dw * 0.27, headY + dh * 0.065, headX - dw * 0.30, headY + dh * 0.012);
        c.closePath(); c.fill(); c.stroke();
        for (var pI = 0; pI < 8; pI++) { /* bolinhas da pelúcia da faixa */
          var pxN = headX + dw * (-0.27 + pI * 0.07);
          var pyN = headY + dh * (0.034 - pI * 0.006) + Math.abs(pI - 4.5) * dh * 0.004;
          c.beginPath(); c.arc(pxN, pyN, dh * 0.031, 0, 6.29); c.fill();
        }
        /* pompom branco bem fofinho na ponta */
        c.fillStyle = "#ffffff";
        [[0, 0, 0.062], [-0.045, 0.02, 0.045], [0.045, 0.018, 0.046],
         [-0.02, -0.04, 0.044], [0.03, -0.035, 0.042]].forEach(function (pb) {
          c.beginPath();
          c.arc(pomX + dw * pb[0], pomY + dh * pb[1], dh * pb[2], 0, 6.29);
          c.fill();
        });
        c.strokeStyle = "rgba(100,116,139,.45)"; c.lineWidth = lw * 0.65;
        c.beginPath(); c.arc(pomX, pomY, dh * 0.062, 0, 6.29); c.stroke();
        /* barba de Papai Noel só no Kal-El; a Miah fica sem barba */
        if (heroKey === "kal") drawSantaBeard(c, dw, dh, t, headX, headY, neckY);
      } else if (pose.flip && pose.flipHead && heroKey === "kal") {
        /* cambalhota: a barba gira junto com a cabeça do Kal-El */
        var fhN = ptXY(pose.flipHead, dw, dh);
        c.save();
        c.translate(fhN[0], fhN[1]); c.rotate(pose.flipHead[2]);
        drawSantaBeard(c, dw, dh, t, 0, 0, dh * 0.13);
        c.restore();
      }
    } else if (id === "dourado") {
      if (!pose.flip) {
        c.fillStyle = "#a16207"; /* cinto de campeão */
        rrPath(c, chestX - dw * 0.225, waistY - dh * 0.036, dw * 0.47, dh * 0.05, dh * 0.016); c.fill();
        c.fillStyle = "#fef08a";
        rrPath(c, chestX + dw * 0.01, waistY - dh * 0.044, dw * 0.12, dh * 0.066, dh * 0.014); c.fill();
        c.fillStyle = "#dc2626";
        c.beginPath(); c.arc(chestX + dw * 0.07, waistY - dh * 0.011, dh * 0.024, 0, 6.29); c.fill();
        c.strokeStyle = "#fef08a"; c.lineWidth = lw * 1.1; /* gola em V */
        c.beginPath();
        c.moveTo(chestX - dw * 0.12, neckY + dh * 0.01);
        c.lineTo(chestX + dw * 0.02, neckY + dh * 0.085);
        c.lineTo(chestX + dw * 0.15, neckY + dh * 0.005);
        c.stroke();
        for (var sI = 0; sI < 4; sI++) { /* brilhinhos no tecido dourado */
          var sx = chestX + dw * (-0.14 + sI * 0.10);
          var sy = chestY + dh * (sI % 2 ? 0.045 : -0.045);
          c.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 4.5 + sI * 1.7));
          c.fillStyle = "#fef9c3";
          starPath(c, sx, sy, dh * 0.030, -Math.PI / 2 + t * 1.5 + sI); c.fill();
        }
        c.globalAlpha = 1;
      }
      if (head && !pose.flip) { /* coroa dourada */
        c.save();
        c.translate(headX, topY + dh * 0.10); c.rotate(-0.06); c.scale(0.82, 0.82);
        c.fillStyle = "#facc15"; c.strokeStyle = "#a16207"; c.lineWidth = lw;
        c.beginPath();
        c.moveTo(-dw * 0.26, 0);
        c.lineTo(-dw * 0.26, -dh * 0.155); c.lineTo(-dw * 0.125, -dh * 0.06);
        c.lineTo(0, -dh * 0.19); c.lineTo(dw * 0.125, -dh * 0.06);
        c.lineTo(dw * 0.26, -dh * 0.155); c.lineTo(dw * 0.26, 0);
        c.closePath(); c.fill(); c.stroke();
        rrPath(c, -dw * 0.28, -dh * 0.05, dw * 0.56, dh * 0.07, dh * 0.028);
        c.fillStyle = "#eab308"; c.fill(); c.stroke();
        [[-0.26, -0.175, "#ef4444"], [0, -0.21, "#38bdf8"], [0.26, -0.175, "#22c55e"]].forEach(function (g) {
          c.fillStyle = g[2];
          c.beginPath(); c.arc(dw * g[0], dh * g[1], dh * 0.030, 0, 6.29); c.fill();
          c.strokeStyle = "#a16207"; c.lineWidth = lw * 0.7; c.stroke();
        });
        c.fillStyle = "#dc2626";
        c.beginPath(); c.arc(0, -dh * 0.015, dh * 0.028, 0, 6.29); c.fill();
        c.restore();
      }
    } else if (id === "capa") {
      /* Fantasia de super-herói vestida de verdade: macacão azul no
         tronco medido da pose, emblema no peito, gola e presilhas
         da capa nos ombros (a capa voa atrás, presa nelas), cinto,
         sunga vermelha sobre o quadril, luvas vermelhas e máscara
         de herói bem encaixada no rosto. Nada flutuando. */
      var hwC = pose.halfW * dw, botXC = (pose.botU - 0.5) * dw;
      if (!pose.flip) {
        /* sunga vermelha do herói sobre o quadril */
        c.fillStyle = "#dc2626"; c.strokeStyle = "rgba(69,10,10,.6)"; c.lineWidth = lw * 0.8;
        c.beginPath();
        c.moveTo(botXC - hwC * 1.04, waistY + dh * 0.008);
        c.lineTo(botXC + hwC * 1.04, waistY + dh * 0.008);
        c.lineTo(botXC + hwC * 0.92, waistY + dh * 0.105);
        c.quadraticCurveTo(botXC, waistY + dh * 0.135, botXC - hwC * 0.92, waistY + dh * 0.105);
        c.closePath(); c.fill(); c.stroke();
        /* costuras do macacão acompanhando o tronco */
        c.strokeStyle = "rgba(23,37,84,.55)"; c.lineWidth = lw * 0.7;
        [-1, 1].forEach(function (sd) {
          c.beginPath();
          c.moveTo(chestX + sd * hwC * 0.80, neckY + dh * 0.06);
          c.quadraticCurveTo(chestX + sd * hwC * 0.94, (neckY + waistY) / 2,
                             botXC + sd * hwC * 0.96, waistY - dh * 0.02);
          c.stroke();
        });
        c.beginPath(); /* linha do peitoral */
        c.moveTo(chestX - hwC * 0.72, chestY + dh * 0.075);
        c.quadraticCurveTo(chestX, chestY + dh * 0.115, chestX + hwC * 0.78, chestY + dh * 0.07);
        c.stroke();
        /* gola vermelha em V, de onde a capa sai */
        c.fillStyle = "#dc2626"; c.strokeStyle = "#7f1d1d"; c.lineWidth = lw * 0.8;
        c.beginPath();
        c.moveTo(chestX - hwC * 0.88, neckY + dh * 0.028);
        c.quadraticCurveTo(chestX, neckY + dh * 0.005, chestX + hwC * 0.92, neckY + dh * 0.022);
        c.lineTo(chestX + hwC * 0.55, neckY + dh * 0.075);
        c.lineTo(chestX + dw * 0.01, neckY + dh * 0.115);
        c.lineTo(chestX - hwC * 0.5, neckY + dh * 0.075);
        c.closePath(); c.fill(); c.stroke();
        /* emblema de herói no peito: escudo vermelho/dourado com estrela */
        var emX = chestX + dw * 0.015, emY = chestY + dh * 0.012, emW = hwC * 1.28, emH = dh * 0.135;
        c.fillStyle = "#dc2626"; c.strokeStyle = "#facc15"; c.lineWidth = lw * 1.05;
        c.beginPath();
        c.moveTo(emX - emW / 2, emY - emH / 2);
        c.lineTo(emX + emW / 2, emY - emH / 2);
        c.lineTo(emX + emW * 0.34, emY + emH * 0.28);
        c.lineTo(emX, emY + emH / 2);
        c.lineTo(emX - emW * 0.34, emY + emH * 0.28);
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#1e40af";
        c.beginPath();
        c.moveTo(emX - emW * 0.38, emY - emH * 0.36);
        c.lineTo(emX + emW * 0.38, emY - emH * 0.36);
        c.lineTo(emX + emW * 0.25, emY + emH * 0.20);
        c.lineTo(emX, emY + emH * 0.36);
        c.lineTo(emX - emW * 0.25, emY + emH * 0.20);
        c.closePath(); c.fill();
        c.fillStyle = "#fde047"; c.strokeStyle = "#a16207"; c.lineWidth = lw * 0.6;
        starPath(c, emX, emY - dh * 0.004, dh * 0.042); c.fill(); c.stroke();
        /* presilhas douradas da capa nos dois ombros + correntinha */
        var claspL = [chestX - hwC * 0.88, neckY + dh * 0.052];
        var claspR = [chestX + hwC * 0.92, neckY + dh * 0.048];
        c.strokeStyle = "#eab308"; c.lineWidth = lw * 0.85;
        c.beginPath();
        c.moveTo(claspL[0], claspL[1]);
        c.quadraticCurveTo(chestX, neckY + dh * 0.105, claspR[0], claspR[1]);
        c.stroke();
        [claspL, claspR].forEach(function (cl) {
          c.fillStyle = "#facc15"; c.strokeStyle = "#a16207"; c.lineWidth = lw * 0.8;
          c.beginPath(); c.arc(cl[0], cl[1], dh * 0.033, 0, 6.29); c.fill(); c.stroke();
          c.fillStyle = "#dc2626";
          c.beginPath(); c.arc(cl[0], cl[1], dh * 0.016, 0, 6.29); c.fill();
        });
        /* cinto dourado de super-herói, exatamente na cintura */
        c.fillStyle = "#eab308"; c.strokeStyle = "#a16207"; c.lineWidth = lw * 0.75;
        rrPath(c, botXC - hwC * 1.08, waistY - dh * 0.038, hwC * 2.16, dh * 0.052, dh * 0.015);
        c.fill(); c.stroke();
        c.strokeStyle = "rgba(133,77,14,.8)"; c.lineWidth = lw * 0.65;
        [-0.62, -0.3, 0.42, 0.72].forEach(function (pf) {
          c.beginPath();
          c.moveTo(botXC + hwC * pf, waistY - dh * 0.034);
          c.lineTo(botXC + hwC * pf, waistY + dh * 0.010);
          c.stroke();
        });
        c.fillStyle = "#dc2626"; c.strokeStyle = "#7f1d1d";
        rrPath(c, botXC - dw * 0.008, waistY - dh * 0.046, dw * 0.088, dh * 0.068, dh * 0.014);
        c.fill(); c.stroke();
        c.fillStyle = "#fde047";
        starPath(c, botXC + dw * 0.036, waistY - dh * 0.012, dh * 0.024); c.fill();
      }
      if (head && !pose.flip) {
        /* máscara de herói bem encaixada: faixa presa atrás da
           orelha e máscara vermelha sobre os olhos, com o olhinho
           branco de herói — regulada no rosto da pose */
        c.strokeStyle = "#b91c1c"; c.lineWidth = dh * 0.030; c.lineCap = "round";
        c.beginPath();
        c.moveTo(headX - dw * 0.17, headY - dh * 0.028);
        c.quadraticCurveTo(headX - dw * 0.05, headY - dh * 0.045, headX + dw * 0.02, headY - dh * 0.032);
        c.stroke();
        c.fillStyle = "#dc2626"; c.strokeStyle = "#facc15"; c.lineWidth = lw * 0.9;
        c.beginPath();
        c.moveTo(headX - dw * 0.045, headY - dh * 0.018); /* ponta de trás */
        c.quadraticCurveTo(headX + dw * 0.05, headY - dh * 0.072, headX + dw * 0.145, headY - dh * 0.048);
        c.quadraticCurveTo(headX + dw * 0.195, headY - dh * 0.028, headX + dw * 0.185, headY + dh * 0.008);
        c.quadraticCurveTo(headX + dw * 0.16, headY + dh * 0.042, headX + dw * 0.115, headY + dh * 0.030);
        c.quadraticCurveTo(headX + dw * 0.085, headY + dh * 0.012, headX + dw * 0.05, headY + dh * 0.038);
        c.quadraticCurveTo(headX - dw * 0.01, headY + dh * 0.045, headX - dw * 0.045, headY - dh * 0.018);
        c.closePath(); c.fill(); c.stroke();
        /* olhinho branco de herói dentro da máscara */
        c.save();
        c.translate(headX + dw * 0.098, headY - dh * 0.004); c.rotate(-0.12);
        c.fillStyle = "#ffffff"; c.strokeStyle = "rgba(69,10,10,.7)"; c.lineWidth = lw * 0.6;
        c.beginPath(); c.ellipse(0, 0, dw * 0.042, dh * 0.021, 0, 0, 6.29); c.fill(); c.stroke();
        c.restore();
        c.strokeStyle = "rgba(254,202,202,.65)"; c.lineWidth = lw * 0.65;
        c.beginPath(); /* brilho na máscara */
        c.moveTo(headX + dw * 0.01, headY - dh * 0.038);
        c.quadraticCurveTo(headX + dw * 0.08, headY - dh * 0.055, headX + dw * 0.14, headY - dh * 0.040);
        c.stroke();
      }
    } else if (id === "gosmao") {
      /* Fantasia completa do Gosmão, como fantasia mesmo: corpo
         verde sujo vestido no tronco, regata cinza rasgadinha com
         etiqueta GOSMÃO igual à dele, barriguinha, manchas de
         sujeira, gosma pingando, MÁSCARA com o rosto do Gosmão
         tampando a cabeça do personagem e um enxame de moscas
         zumbindo em volta (pedido do Victor). */
      if (!pose.flip) {
        var hwG = pose.halfW * dw;
        var botXG = (pose.botU - 0.5) * dw;
        /* barriguinha verde-clara embaixo da regata */
        c.fillStyle = "#bef264"; c.strokeStyle = "rgba(63,98,18,.6)";
        c.lineWidth = lw * 0.75;
        c.beginPath();
        c.ellipse(botXG + dw * 0.015, waistY + dh * 0.075,
                  hwG * 0.92, dh * 0.085, 0.05, 0, 6.29);
        c.fill(); c.stroke();
        c.fillStyle = "rgba(77,124,15,.75)"; /* umbiguinho da fantasia */
        c.beginPath();
        c.arc(botXG + dw * 0.03, waistY + dh * 0.075, dh * 0.011, 0, 6.29);
        c.fill();
        /* regata cinza do Gosmão, vestida no tronco com alças nos
           ombros, gola cavada, cavas e barra rasgadinha */
        var tankGrad = c.createLinearGradient(chestX, neckY, chestX, waistY);
        tankGrad.addColorStop(0, "#a8adb5");
        tankGrad.addColorStop(0.6, "#8b9099");
        tankGrad.addColorStop(1, "#6e737c");
        c.fillStyle = tankGrad; c.strokeStyle = "#4b4f57"; c.lineWidth = lw * 0.85;
        c.beginPath();
        c.moveTo(chestX - hwG * 1.02, neckY + dh * 0.028);
        c.quadraticCurveTo(chestX - hwG * 0.45, neckY + dh * 0.105,
                           chestX + dw * 0.01, neckY + dh * 0.112);
        c.quadraticCurveTo(chestX + hwG * 0.55, neckY + dh * 0.105,
                           chestX + hwG * 1.04, neckY + dh * 0.022);
        c.quadraticCurveTo(chestX + hwG * 0.86, neckY + dh * 0.115,
                           chestX + hwG * 1.00, chestY + dh * 0.045);
        c.quadraticCurveTo(botXG + hwG * 1.08, waistY - dh * 0.02,
                           botXG + hwG * 1.02, waistY + dh * 0.018);
        /* barra rasgadinha da regata */
        c.lineTo(botXG + hwG * 0.62, waistY - dh * 0.008);
        c.lineTo(botXG + hwG * 0.34, waistY + dh * 0.022);
        c.lineTo(botXG - hwG * 0.02, waistY - dh * 0.006);
        c.lineTo(botXG - hwG * 0.38, waistY + dh * 0.020);
        c.lineTo(botXG - hwG * 0.70, waistY - dh * 0.010);
        c.lineTo(botXG - hwG * 1.00, waistY + dh * 0.014);
        c.quadraticCurveTo(botXG - hwG * 1.06, waistY - dh * 0.03,
                           chestX - hwG * 0.98, chestY + dh * 0.04);
        c.quadraticCurveTo(chestX - hwG * 0.84, neckY + dh * 0.11,
                           chestX - hwG * 1.02, neckY + dh * 0.028);
        c.closePath(); c.fill(); c.stroke();
        /* dobras e sujeira na regata */
        c.strokeStyle = "rgba(75,79,87,.55)"; c.lineWidth = lw * 0.7;
        [[-0.55, 0.06, -0.42], [0.62, 0.05, 0.50]].forEach(function (fold) {
          c.beginPath();
          c.moveTo(chestX + hwG * fold[0], chestY + dh * fold[1]);
          c.quadraticCurveTo(chestX + hwG * fold[2], (chestY + waistY) / 2,
                             botXG + hwG * fold[0], waistY - dh * 0.03);
          c.stroke();
        });
        c.fillStyle = "rgba(101,163,13,.55)"; /* manchas de gosma na regata */
        [[-0.62, 0.02, 0.30], [0.72, 0.09, 0.24], [-0.15, 0.115, 0.20]].forEach(function (st) {
          c.beginPath();
          c.ellipse(chestX + hwG * st[0], chestY + dh * st[1],
                    hwG * st[2], dh * 0.026, 0.5, 0, 6.29);
          c.fill();
        });
        /* etiqueta costurada GOSMÃO no peito da regata */
        c.save();
        c.translate(chestX + hwG * 0.18, chestY + dh * 0.060);
        c.rotate(-0.04);
        var patchW = hwG * 1.55, patchH = dh * 0.058;
        c.fillStyle = "#d8d3c8"; c.strokeStyle = "#57534e"; c.lineWidth = lw * 0.6;
        rrPath(c, -patchW / 2, -patchH / 2, patchW, patchH, dh * 0.010);
        c.fill(); c.stroke();
        c.strokeStyle = "rgba(87,83,78,.85)"; c.lineWidth = Math.max(0.8, dh * 0.005);
        c.setLineDash([dh * 0.012, dh * 0.009]);
        rrPath(c, -patchW / 2 + dh * 0.008, -patchH / 2 + dh * 0.007,
               patchW - dh * 0.016, patchH - dh * 0.014, dh * 0.008);
        c.stroke(); c.setLineDash([]);
        c.fillStyle = "#3f6212";
        c.font = "800 " + Math.max(6, Math.round(dh * 0.034)) + "px 'Baloo 2', sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText("GOSMÃO", 0, dh * 0.002);
        c.restore();
        /* gosma escorrendo da gola e pingando da barra da regata */
        c.fillStyle = "#65a30d"; c.strokeStyle = "#3f6212"; c.lineWidth = lw * 0.6;
        [[-0.72, 0.055, 0.045], [0.05, 0.10, 0.06], [0.78, 0.045, 0.04]].forEach(function (dr, di) {
          var lenG = dh * dr[2] * (0.9 + 0.2 * Math.sin(t * 2.8 + di * 2.2));
          var dxG = chestX + hwG * dr[0], dyG = neckY + dh * dr[1];
          c.beginPath();
          c.moveTo(dxG - dw * 0.020, dyG);
          c.quadraticCurveTo(dxG - dw * 0.018, dyG + lenG * 0.7, dxG, dyG + lenG);
          c.quadraticCurveTo(dxG + dw * 0.018, dyG + lenG * 0.7, dxG + dw * 0.020, dyG);
          c.closePath(); c.fill(); c.stroke();
        });
        [[-0.80, 0.055], [-0.25, 0.075], [0.38, 0.06], [0.88, 0.045]].forEach(function (dr, di) {
          var lenG2 = dh * dr[1] * (0.9 + 0.22 * Math.sin(t * 2.4 + di * 1.9));
          var dxG2 = botXG + hwG * dr[0], dyG2 = waistY + dh * 0.012;
          c.beginPath();
          c.moveTo(dxG2 - dw * 0.022, dyG2);
          c.quadraticCurveTo(dxG2 - dw * 0.02, dyG2 + lenG2 * 0.72, dxG2, dyG2 + lenG2);
          c.quadraticCurveTo(dxG2 + dw * 0.02, dyG2 + lenG2 * 0.72, dxG2 + dw * 0.022, dyG2);
          c.closePath(); c.fill(); c.stroke();
        });
        /* verrugas e bolhinhas na barriga e nas pernas da fantasia */
        c.fillStyle = "#4d7c0f";
        [[-0.55, 0.085, 0.020], [0.62, 0.10, 0.024], [0.15, 0.145, 0.017]].forEach(function (wt) {
          c.beginPath();
          c.arc(botXG + hwG * wt[0], waistY + dh * wt[1], dh * wt[2], 0, 6.29);
          c.fill();
        });
        c.fillStyle = "#d9f99d";
        [[-0.30, 0.055, 0.016], [0.45, 0.065, 0.013]].forEach(function (bb) {
          c.beginPath();
          c.arc(botXG + hwG * bb[0], waistY + dh * bb[1], dh * bb[2], 0, 6.29);
          c.fill();
        });
        /* colarinho de gosma onde a máscara encaixa nos ombros */
        c.fillStyle = "#65a30d"; c.strokeStyle = "#3f6212"; c.lineWidth = lw * 0.65;
        for (var gI = 0; gI < 6; gI++) {
          c.beginPath();
          c.arc(chestX + (gI - 2.5) * hwG * 0.44,
                neckY + dh * 0.022 + Math.abs(gI - 2.5) * dh * 0.008,
                dh * 0.040, 0, 6.29);
          c.fill(); c.stroke();
        }
      }
      /* máscara com o rosto do Gosmão tampando a cabeça inteira,
         em todas as poses — na cambalhota ela gira com o corpo */
      if (head && !pose.flip) {
        drawGosmaoMask(c, dw, dh, t, headX - dw * 0.01, headY - dh * 0.008, 0, 1);
      } else if (pose.flip && pose.flipHead) {
        var fhPt = ptXY(pose.flipHead, dw, dh);
        drawGosmaoMask(c, dw, dh, t, fhPt[0], fhPt[1], pose.flipHead[2], 0.94);
      }
      drawGosmaoFlies(c, dw, dh, t, pose, false); /* enxame na frente */
    } else if (id === "pintinho") {
      /* Fantasia de Pintinho Amarelinho completa, como fantasia
         mesmo: corpo amarelinho vestido no tronco, barriguinha
         creme, asinhas de penas nas mangas, rabinho no quadril e
         CABEÇA de pintinho completa tampando o rosto e o cabelo
         do personagem (pedido do Victor), com biquinho, olhinhos
         e crista — bem encaixada sobre os ombros. */
      var hwP = pose.halfW * dw;
      if (!pose.flip) {
        /* barriguinha creme costurada na frente do corpo */
        c.fillStyle = "#fef9c3"; c.strokeStyle = "rgba(202,138,4,.55)"; c.lineWidth = lw * 0.7;
        c.beginPath();
        c.ellipse(chestX + dw * 0.03, (neckY + waistY) / 2 + dh * 0.035,
                  hwP * 0.66, (waistY - neckY) * 0.36, 0.06, 0, 6.29);
        c.fill(); c.stroke();
        /* peninhas amarelas costuradas no tronco da fantasia */
        c.strokeStyle = "rgba(202,138,4,.75)"; c.lineWidth = lw * 0.85;
        for (var row = 0; row < 3; row++) {
          for (var colI = 0; colI < 4; colI++) {
            var fx = chestX + (colI - 1.5) * hwP * 0.52 + (row % 2) * hwP * 0.22;
            var fy = neckY + dh * (0.085 + row * 0.062);
            if (fy > waistY - dh * 0.02) continue;
            c.beginPath();
            c.arc(fx, fy, dw * 0.050, 0.15 * Math.PI, 0.85 * Math.PI);
            c.stroke();
          }
        }
        /* colarinho de peninhas onde a cabeça da fantasia encaixa */
        c.fillStyle = "#fde047"; c.strokeStyle = "#ca8a04"; c.lineWidth = lw * 0.75;
        for (var pI = 0; pI < 6; pI++) {
          c.beginPath();
          c.arc(chestX + (pI - 2.5) * hwP * 0.42,
                neckY + dh * 0.030 + Math.abs(pI - 2.5) * dh * 0.007,
                dh * 0.048, 0, 6.29);
          c.fill(); c.stroke();
        }
      }
      if (head && !pose.flip) {
        var hxP = headX - dw * 0.015, hyP = headY - dh * 0.010;
        var rxP = dw * 0.315, ryP = dh * 0.205;
        /* borda fofinha de plumas em volta da cabeça da fantasia */
        c.fillStyle = "#fde047";
        for (var bI = 0; bI < 14; bI++) {
          var ba = bI / 14 * Math.PI * 2;
          c.beginPath();
          c.arc(hxP + Math.cos(ba) * rxP * 0.97, hyP + Math.sin(ba) * ryP * 0.97,
                dh * 0.046, 0, 6.29);
          c.fill();
        }
        /* cabeça completa do pintinho, tampando rosto e cabelo */
        var headGrad = c.createLinearGradient(hxP, hyP - ryP, hxP, hyP + ryP);
        headGrad.addColorStop(0, "#fef08a");
        headGrad.addColorStop(0.55, "#fde047");
        headGrad.addColorStop(1, "#facc15");
        c.fillStyle = headGrad; c.strokeStyle = "#ca8a04"; c.lineWidth = lw;
        c.beginPath(); c.ellipse(hxP, hyP, rxP, ryP, 0, 0, 6.29); c.fill(); c.stroke();
        /* peninhas desenhadas nas laterais da cabeça */
        c.strokeStyle = "rgba(202,138,4,.65)"; c.lineWidth = lw * 0.8;
        [[-0.20, -0.06], [-0.23, 0.03], [-0.18, 0.11], [0.24, -0.11]].forEach(function (fa) {
          c.beginPath();
          c.arc(hxP + dw * fa[0], hyP + dh * fa[1], dw * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
          c.stroke();
        });
        /* papinho creme embaixo do bico */
        c.fillStyle = "#fef9c3"; c.strokeStyle = "rgba(202,138,4,.45)"; c.lineWidth = lw * 0.65;
        c.beginPath();
        c.ellipse(hxP + dw * 0.07, hyP + dh * 0.145, dw * 0.135, dh * 0.058, 0, 0, 6.29);
        c.fill(); c.stroke();
        /* cristinha vermelha no topo da cabeça */
        c.fillStyle = "#ef4444"; c.strokeStyle = "#b91c1c"; c.lineWidth = lw * 0.75;
        [[-0.085, 0.028, 0.050], [0.0, -0.012, 0.058], [0.085, 0.028, 0.050]].forEach(function (g) {
          c.beginPath();
          c.arc(hxP + dw * g[0], hyP - ryP + dh * g[1], dh * g[2], 0, 6.29);
          c.fill(); c.stroke();
        });
        /* olhinhos grandes e brilhantes da fantasia */
        [[0.015, 0.040], [0.155, 0.044]].forEach(function (eye) {
          var exP = hxP + dw * eye[0], eyP = hyP - dh * 0.052;
          c.fillStyle = "#ffffff"; c.strokeStyle = "rgba(146,64,14,.65)"; c.lineWidth = lw * 0.65;
          c.beginPath(); c.ellipse(exP, eyP, dw * eye[1], dh * 0.052, 0, 0, 6.29); c.fill(); c.stroke();
          c.fillStyle = "#1c1917";
          c.beginPath(); c.ellipse(exP + dw * 0.014, eyP + dh * 0.004, dw * 0.021, dh * 0.034, 0, 0, 6.29); c.fill();
          c.fillStyle = "#ffffff";
          c.beginPath(); c.arc(exP + dw * 0.020, eyP - dh * 0.014, dh * 0.011, 0, 6.29); c.fill();
          c.strokeStyle = "#92400e"; c.lineWidth = lw * 0.8; /* cílios */
          c.beginPath();
          c.moveTo(exP - dw * eye[1] * 0.7, eyP - dh * 0.042);
          c.lineTo(exP - dw * eye[1] * 1.05, eyP - dh * 0.062);
          c.moveTo(exP + dw * eye[1] * 0.55, eyP - dh * 0.046);
          c.lineTo(exP + dw * eye[1] * 0.85, eyP - dh * 0.068);
          c.stroke();
        });
        /* bochechinhas rosas */
        c.fillStyle = "rgba(244,114,182,.55)";
        [[-0.115, 0.045], [0.255, 0.055]].forEach(function (ch) {
          c.beginPath();
          c.ellipse(hxP + dw * ch[0], hyP + dh * ch[1], dw * 0.045, dh * 0.030, 0, 0, 6.29);
          c.fill();
        });
        /* biquinho laranja bem no meio da carinha */
        c.fillStyle = "#fb923c"; c.strokeStyle = "#c2410c"; c.lineWidth = lw * 0.85;
        c.beginPath(); /* parte de cima do bico */
        c.moveTo(hxP + dw * 0.055, hyP + dh * 0.018);
        c.quadraticCurveTo(hxP + dw * 0.20, hyP - dh * 0.012, hxP + dw * 0.30, hyP + dh * 0.038);
        c.quadraticCurveTo(hxP + dw * 0.20, hyP + dh * 0.062, hxP + dw * 0.065, hyP + dh * 0.058);
        c.quadraticCurveTo(hxP + dw * 0.045, hyP + dh * 0.038, hxP + dw * 0.055, hyP + dh * 0.018);
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#f97316";
        c.beginPath(); /* parte de baixo do bico */
        c.moveTo(hxP + dw * 0.075, hyP + dh * 0.062);
        c.quadraticCurveTo(hxP + dw * 0.19, hyP + dh * 0.068, hxP + dw * 0.265, hyP + dh * 0.048);
        c.quadraticCurveTo(hxP + dw * 0.20, hyP + dh * 0.105, hxP + dw * 0.095, hyP + dh * 0.098);
        c.quadraticCurveTo(hxP + dw * 0.065, hyP + dh * 0.080, hxP + dw * 0.075, hyP + dh * 0.062);
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "rgba(194,65,12,.85)"; /* narina do biquinho */
        c.beginPath(); c.arc(hxP + dw * 0.115, hyP + dh * 0.028, dh * 0.009, 0, 6.29); c.fill();
      }
    }
    c.restore();
  }
  /* herói inteiro vestido: capa/capuz atrás, sprite com a roupa no
     tecido do corpo, mangas nos braços e detalhes da peça */
  function drawDressedHero(c, heroKey, sheet, kind, frame, cols, dw, dh, outfitId, t, headOn) {
    var pose = poseFor(kind, frame, heroKey);
    drawOutfitBack(c, dw, dh, outfitId, t, pose);
    var dressed = dressedSprite(heroKey, sheet, kind, frame, cols, outfitId);
    if (dressed) {
      c.drawImage(dressed, -dw / 2, -dh, dw, dh);
    } else {
      var cellW = sheet.naturalWidth / cols, cellH = sheet.naturalHeight / 2;
      c.drawImage(sheet, (frame % cols) * cellW, Math.floor(frame / cols) * cellH,
                  cellW, cellH, -dw / 2, -dh, dw, dh);
    }
    drawSleeves(c, dw, dh, outfitId, pose);
    drawOutfitFront(c, dw, dh, outfitId, t, headOn, pose, heroKey);
  }

  /* ---- tela da lojinha ---- */
  function shopSay(msg) { document.getElementById("shopMsg").textContent = msg || ""; }
  function refreshShopLabels() {
    var label = "🛍️ LOJINHA · 🪙 " + fmtNum(shop.coins);
    ["btnShopCover", "btnShopHero", "btnShopOver", "btnShopWin"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = label;
    });
  }
  function refreshOutfitBadges() {
    ["kal", "miah"].forEach(function (k) {
      var el = document.getElementById(k === "kal" ? "outfitKal" : "outfitMiah");
      if (el) {
        var o = outfitOf(k);
        el.textContent = o.emoji + " " + o.name;
        el.classList.toggle("oficial", o.id === "oficial");
      }
    });
    drawHeroPreviews();
  }
  /* escolha do herói: Kal-El e Miah já vestindo a roupinha equipada */
  function drawHeroPreviews() {
    [["kal", "previewKal"], ["miah", "previewMiah"]].forEach(function (pair) {
      var cv = document.getElementById(pair[1]);
      if (!cv) return;
      var c = cv.getContext("2d");
      c.clearRect(0, 0, cv.width, cv.height);
      var hero = HEROES[pair[0]];
      if (!hero.sheet.complete || !hero.sheet.naturalWidth) return;
      c.fillStyle = "rgba(0,0,0,.28)";
      c.beginPath(); c.ellipse(cv.width / 2, cv.height - 12, 74, 11, 0, 0, 6.29); c.fill();
      var dh = 282, dw = dh * 360 / 420;
      c.save();
      c.translate(cv.width / 2, cv.height - 10);
      drawDressedHero(c, pair[0], hero.sheet, "sheet", 7, 4, dw, dh,
                      outfitOf(pair[0]).id, 1.3, true);
      c.restore();
    });
  }
  function drawOutfitPreview(cv, heroKey, outfit) {
    var c = cv.getContext("2d");
    var pw = cv.width, ph = cv.height;
    var grad = c.createLinearGradient(0, 0, 0, ph);
    grad.addColorStop(0, outfit.bg[0]); grad.addColorStop(1, outfit.bg[1]);
    c.fillStyle = grad; c.fillRect(0, 0, pw, ph);
    c.fillStyle = "rgba(0,0,0,.30)";
    c.beginPath(); c.ellipse(pw / 2, ph - 16, pw * 0.34, 13, 0, 0, 6.29); c.fill();
    var hero = HEROES[heroKey];
    var sheet = (hero.run && hero.run.complete && hero.run.naturalWidth) ? hero.run : hero.sheet;
    if (sheet && sheet.complete && sheet.naturalWidth) {
      var kind = sheet === hero.run ? "run" : "sheet";
      var cols = sheet === hero.run ? 3 : 4;
      var cellW = sheet.naturalWidth / cols, cellH = sheet.naturalHeight / 2;
      var dh = ph * 0.82, dw = dh * cellW / cellH;
      c.save();
      c.translate(pw / 2, ph - 14);
      drawDressedHero(c, heroKey, sheet, kind, 0, cols, dw, dh, outfit.id, 1.3, true);
      c.restore();
      var backImg = outfit.id === "moletom" ? moletomBack :
                    outfit.id === "cortavento" ? cortaventoBack : null;
      if (backImg && backImg.complete && backImg.naturalWidth) {
        /* selinho com a estampa das costas (moletom/corta-vento) */
        var inW = pw * 0.46, inH = inW * backImg.naturalHeight / backImg.naturalWidth;
        var inX = pw - inW - 8, inY = ph - inH - 8;
        c.save();
        c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 10; c.shadowOffsetY = 3;
        rrPath(c, inX, inY, inW, inH, 12);
        c.fillStyle = "#11141a"; c.fill();
        c.shadowColor = "transparent";
        c.clip();
        c.drawImage(backImg, inX, inY, inW, inH);
        c.restore();
        c.strokeStyle = "#facc15"; c.lineWidth = 3;
        rrPath(c, inX, inY, inW, inH, 12); c.stroke();
        c.fillStyle = "#facc15";
        rrPath(c, inX + 6, inY - 11, 74, 22, 11); c.fill();
        c.fillStyle = "#422006";
        c.font = "800 14px 'Baloo 2', sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText("COSTAS", inX + 43, inY + 1);
      }
    } else {
      c.font = "110px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(outfit.emoji, pw / 2, ph / 2);
    }
  }
  function renderShop() {
    document.getElementById("shopCoins").textContent = fmtNum(shop.coins);
    document.getElementById("shopRecord").textContent =
      bestScore === null ? "ainda sem recorde" : fmtNum(bestScore) + " pontos";
    var tabs = "";
    ["kal", "miah"].forEach(function (k) {
      tabs += '<button class="shopTab' + (k === "miah" ? " miah" : "") +
        (shopHero === k ? " on" : "") + '" data-hero="' + k + '" role="tab" aria-selected="' +
        (shopHero === k) + '">' + (k === "kal" ? "💙" : "💜") + " " + HEROES[k].name +
        " · " + outfitOf(k).emoji + "</button>";
    });
    document.getElementById("shopTabs").innerHTML = tabs;
    var html = "";
    OUTFITS.forEach(function (o) {
      var owned = ownsOutfit(o.id);
      var equipped = shop.equipped[shopHero] === o.id;
      var lockedPintinho = o.special && !owned;
      html += '<div class="shopCard' + (equipped ? " equipped" : "") +
        (o.special ? " special" : "") + (o.id === "lendario" ? " lendario" : "") +
        '" data-card="' + o.id + '">' +
        '<canvas class="preview" width="264" height="300" data-preview="' + o.id +
        '" role="img" aria-label="' + HEROES[shopHero].name + " vestindo " + o.name + '"></canvas>' +
        '<div class="nome">' + o.emoji + " " + o.name + "</div>" +
        '<div class="desc">' + o.desc + "</div>";
      if (o.id === "lendario" && !owned) {
        var rec = bestScore === null ? 0 : bestScore;
        html += '<div class="preco locked">Faça ' + fmtNum(LENDARIO_SCORE) +
          '+ pontos numa partida para desbloquear 👑<br>Recorde: ' +
          fmtNum(rec) + "/" + fmtNum(LENDARIO_SCORE) + "</div>" +
          '<div class="unlockBarWrap"><div class="unlockBar" style="width:' +
          Math.min(100, Math.round(rec / LENDARIO_SCORE * 100)) + '%"></div></div>' +
          '<button class="buyBtn lockedBtn" data-act="locked" data-id="' + o.id +
          '">🔒 ' + fmtNum(LENDARIO_SCORE) + "+ PONTOS 👑</button>";
      } else if (lockedPintinho) {
        var prog = Math.min(shop.defeats, PINTINHO_DEFEATS);
        html += '<div class="preco locked">Perca ' + PINTINHO_DEFEATS +
          ' vezes para desbloquear 🐣<br>Derrotas: ' + prog + "/" + PINTINHO_DEFEATS + "</div>" +
          '<div class="unlockBarWrap"><div class="unlockBar" style="width:' +
          Math.round(prog / PINTINHO_DEFEATS * 100) + '%"></div></div>' +
          '<button class="buyBtn lockedBtn" data-act="locked" data-id="' + o.id +
          '">🔒 PERCA ' + PINTINHO_DEFEATS + " VEZES 🐣</button>";
      } else if (equipped) {
        html += '<div class="preco owned">Vestindo agora! ✨</div>' +
          '<button class="buyBtn isEquipped" data-act="equipped" data-id="' + o.id +
          '">✓ EQUIPADO</button>';
      } else if (owned) {
        html += '<div class="preco owned">' +
          (o.id === "lendario" ? "Desbloqueada, campeão! 👑" :
           o.special ? "Desbloqueada! 🐣" : "Já é sua! 🎉") + "</div>" +
          '<button class="buyBtn equip" data-act="equip" data-id="' + o.id +
          '">EQUIPAR</button>';
      } else {
        html += '<div class="preco">🪙 ' + fmtNum(o.price) + " moedas</div>" +
          '<button class="buyBtn" data-act="buy" data-id="' + o.id +
          '">COMPRAR · 🪙 ' + fmtNum(o.price) + "</button>";
      }
      html += "</div>";
    });
    var grid = document.getElementById("shopGrid");
    grid.innerHTML = html;
    grid.querySelectorAll("canvas[data-preview]").forEach(function (cv) {
      drawOutfitPreview(cv, shopHero, OUTFIT_BY_ID[cv.getAttribute("data-preview")]);
    });
    /* a grade foi redesenhada: devolve o destaque do controle ao
       mesmo item (aba ou roupinha) que estava selecionado */
    if (padConnected && state === "shop") {
      setPadFocus(findPadFocusByKey(padFocusKey) || defaultPadFocusEl(), false);
    }
  }
  function openShop(from) {
    initAudio();
    shopReturn = from;
    shopHero = selectedHero;
    state = "shop";
    stopChaseSound(); stopPumSound(); stopVoice(); stopSelectMusic();
    renderShop();
    showScreen("shopScreen");
    if (lendarioJustUnlocked) {
      lendarioJustUnlocked = false;
      shopSay("👑 LENDÁRIO! Você fez " + fmtNum(LENDARIO_SCORE) +
        "+ pontos e desbloqueou a roupinha Lendário Super CT! Equipe e brilhe, campeão! 🔥");
      SFX.fanfare();
    } else if (pintinhoJustUnlocked) {
      pintinhoJustUnlocked = false;
      shopSay("🐣 Você ganhou a roupinha do Pintinho Amarelinho! Equipe e saia piando por aí!");
      SFX.showerItem();
    } else {
      shopSay("Escolha a roupinha do " + HEROES[shopHero].name + "! 👕");
    }
  }
  function closeShop() {
    state = shopReturn;
    syncMenuMusic(); /* voltou para a capa/herói: música de novo */
    refreshShopLabels();
    refreshOutfitBadges();
    showScreen(shopReturn === "cover" ? "cover" :
               shopReturn === "hero" ? "heroScreen" :
               shopReturn === "win" ? "winScreen" : "overScreen");
    /* voltando da lojinha com o controle, o destaque fica no botão
       da lojinha de onde a pessoa entrou */
    if (padConnected) {
      setPadFocus(document.getElementById(
        shopReturn === "cover" ? "btnShopCover" :
        shopReturn === "hero" ? "btnShopHero" :
        shopReturn === "win" ? "btnShopWin" : "btnShopOver"), false);
    }
  }
  function buyOutfit(id) {
    var o = OUTFIT_BY_ID[id];
    if (!o || ownsOutfit(id) || o.price === null) return false;
    if (shop.coins < o.price) {
      shopSay("😢 Faltam " + fmtNum(o.price - shop.coins) +
        " moedas para a roupinha " + o.emoji + " " + o.name +
        "! Jogue mais uma partida e ganhe moedas 🏃");
      SFX.trip();
      var card = document.querySelector('[data-card="' + id + '"]');
      if (card) {
        card.classList.remove("shake");
        void card.offsetWidth;
        card.classList.add("shake");
      }
      return false;
    }
    shop.coins -= o.price;
    shop.owned.push(id);
    shop.equipped[shopHero] = id; /* comprou, já sai vestindo */
    saveShop(); refreshShopLabels(); refreshOutfitBadges();
    renderShop();
    shopSay("🎉 Você comprou " + o.emoji + " " + o.name + "! O " +
      HEROES[shopHero].name + " já está vestindo!");
    SFX.showerItem();
    return true;
  }
  function equipOutfit(id, heroKey) {
    if (!OUTFIT_BY_ID[id] || !ownsOutfit(id)) return false;
    var k = heroKey || shopHero;
    shop.equipped[k] = id;
    saveShop(); refreshOutfitBadges();
    if (state === "shop") {
      renderShop();
      shopSay(OUTFIT_BY_ID[id].emoji + " " + HEROES[k].name + " agora veste " +
        OUTFIT_BY_ID[id].name + "!");
    }
    SFX.collect();
    return true;
  }
  document.getElementById("shopTabs").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-hero]") : null;
    if (!btn) return;
    shopHero = btn.getAttribute("data-hero");
    initAudio(); SFX.squeak();
    renderShop();
    shopSay("Escolha a roupinha do " + HEROES[shopHero].name + "! 👕");
  });
  document.getElementById("shopGrid").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-act]") : null;
    if (!btn) return;
    initAudio();
    var act = btn.getAttribute("data-act"), id = btn.getAttribute("data-id");
    if (act === "buy") buyOutfit(id);
    else if (act === "equip") equipOutfit(id);
    else if (act === "locked" && id === "lendario") {
      shopSay("👑 O Lendário Super CT é só para campeões: faça " + fmtNum(LENDARIO_SCORE) +
        "+ pontos numa partida! Seu recorde é " +
        (bestScore === null ? "ainda sem recorde" : fmtNum(bestScore) + " pontos") + "!");
      SFX.squeak();
    }
    else if (act === "locked") {
      shopSay("🐣 O Pintinho Amarelinho é o prêmio de quem perde " + PINTINHO_DEFEATS +
        " vezes! Você já perdeu " + Math.min(shop.defeats, PINTINHO_DEFEATS) +
        " — faltam " + Math.max(0, PINTINHO_DEFEATS - shop.defeats) + "!");
      SFX.squeak();
    }
  });
  document.getElementById("btnShopBack").addEventListener("click", closeShop);
  document.getElementById("btnShopCover").addEventListener("click", function () { openShop("cover"); });
  document.getElementById("btnShopHero").addEventListener("click", function () { openShop("hero"); });
  document.getElementById("btnShopOver").addEventListener("click", function () { openShop("over"); });
  document.getElementById("btnShopWin").addEventListener("click", function () { openShop("win"); });
  /* folhas carregando depois: redesenha as prévias da lojinha */
  ["kal", "miah"].forEach(function (k) {
    [HEROES[k].run, HEROES[k].sheet, HEROES[k].flip, oficialShield, oficialTexture, moletomBack, cortaventoBack].forEach(function (img) {
      if (img && !img.complete) {
        img.addEventListener("load", function () {
          dressedCache = {}; lavaTexData = null;
          drawHeroPreviews();
          if (state === "shop") renderShop();
        });
      }
    });
  });

  /* conta detalhada do fim da partida: cada linha da fórmula + total
     em destaque + recorde local do jogador */
  function renderScoreBox(elId, parts, isNewRecord) {
    var rows =
      '<div class="scoreRow"><span>⏱ Tempo sobrevivido: ' + fmtTime(parts.seconds) +
        ' (' + parts.seconds + 's × ' + PTS_PER_SECOND + ')</span>' +
        '<span class="pts">' + fmtPts(parts.timePts) + '</span></div>' +
      '<div class="scoreRow"><span>❤️ Vidas restantes: ' + Math.max(0, lives) +
        ' × ' + PTS_PER_LIFE + '</span>' +
        '<span class="pts">' + fmtPts(parts.livesPts) + '</span></div>' +
      '<div class="scoreRow"><span>💥 Danos sofridos: ' + damageTaken +
        ' × ' + PTS_PER_DAMAGE + '</span>' +
        '<span class="pts neg">' + (parts.damagePts ? "-" + fmtNum(parts.damagePts) : "0") + '</span></div>';
    if (parts.bonus) {
      rows += '<div class="scoreRow"><span>🚿 Bônus do banho no Gosmão</span>' +
        '<span class="pts">' + fmtPts(parts.bonus) + '</span></div>';
    }
    rows += '<div class="scoreRow total"><span>⭐ TOTAL</span>' +
      '<span class="pts">' + fmtNum(parts.total) + ' pontos</span></div>';
    rows += '<div class="scoreRow record' + (isNewRecord ? ' newRecord' : '') + '"><span>' +
      (isNewRecord ? '🎉 NOVO RECORDE!' : '🏆 Seu recorde') + '</span>' +
      '<span class="pts">' + fmtNum(bestScore) + ' pontos</span></div>';
    rows += '<div class="scoreRow coins"><span>🪙 Moedas ganhas' +
      (recordBonusCoins ? ' (inclui +' + recordBonusCoins + ' do recorde!)' : '') +
      ' · saldo: ' + fmtNum(shop.coins) + '</span>' +
      '<span class="pts">+' + fmtNum(coinsEarned) + ' 🪙</span></div>';
    if (lendarioJustUnlocked) {
      rows += '<div class="scoreRow lendario"><span>👑 LENDÁRIO! ' + fmtNum(LENDARIO_SCORE) +
        '+ pontos! Você desbloqueou a roupinha Lendário Super CT! Equipe na lojinha! 🛍️</span></div>';
    } else if (!ownsOutfit("lendario")) {
      rows += '<div class="scoreExtra">👑 Lendário Super CT: faça ' + fmtNum(LENDARIO_SCORE) +
        '+ pontos numa partida para desbloquear (recorde: ' +
        (bestScore === null ? "—" : fmtNum(bestScore)) + ")!</div>";
    }
    if (pintinhoJustUnlocked) {
      rows += '<div class="scoreRow pintinho"><span>🐣 Você ganhou a roupinha do ' +
        'Pintinho Amarelinho! Equipe na lojinha! 🛍️</span></div>';
    } else if (!ownsOutfit("pintinho") && !victory) {
      rows += '<div class="scoreExtra">🐣 Derrotas: ' +
        Math.min(shop.defeats, PINTINHO_DEFEATS) + "/" + PINTINHO_DEFEATS +
        " — perca " + PINTINHO_DEFEATS + " vezes e ganhe a roupinha do Pintinho Amarelinho!</div>";
    }
    rows += '<div class="scoreExtra">🏃 Você correu ' + Math.floor(distance) + 'm no circuito' +
      (mudHits ? ' · 🟤 caiu ' + mudHits + 'x na lama' : '') + '</div>';
    document.getElementById(elId).innerHTML = rows;
  }
  /* sem integração externa: recorde, moedas e roupinhas vivem só
     em memória, enquanto o jogo estiver aberto (o envio para fora
     bloqueava a publicação do link por "armazenamento externo
     não compatível") */
  function sendScoreToApp(parts) {
    if (scoreSent) return;
    scoreSent = true;
    superCtEvent("gosmao:resultado", {segundos: parts.seconds, vidas: Math.max(0, lives), danos: damageTaken, venceu: victory});
  }
  var scroll = 0, scrollSpeed = 0, worldX = 0;
  var player = null, gosmao = null;
  var platforms = [], bases = [], items = [], cones = [], muds = [], burps = [], particles = [], texts = [];
  var spawn = {};
  var attack = null; /* {phase:'warn'|'cloud'|'fade', t, front, hitDone, safe, breath} */
  /* Depois que o pum passa, quem demorar escondido na base é pego:
     contagem curta "SAI DA BASE!" e o Gosmão entra e agarra. */
  var BASE_EXIT_TIME = 2.6;
  var baseExitArmed = false, baseExitT = 0, baseExitStage = 0;
  var nextAttackAt = 19, nextBurpAt = 7, burpCount = 0, burpWarnT = 0;
  var shower = null, showerAnnounced = false;
  var bannerTimer = null;
  /* comandos combinados de três fontes independentes — toque, teclado
     e controle — para uma fonte soltar o botão sem apagar a outra */
  var input = { left: false, right: false, down: false };
  var touchInput = { left: false, right: false };
  var keyInput = { left: false, right: false };
  var padInput = { left: false, right: false, down: false };
  function refreshInput() {
    input.left = touchInput.left || keyInput.left || padInput.left;
    input.right = touchInput.right || keyInput.right || padInput.right;
    input.down = padInput.down;
  }
  /* estado do controle (Gamepad API): Xbox, PlayStation e genéricos
     usam o mapeamento padrão do navegador (botão 0 = A/X, 1 = B/○,
     9 = Start, 12-15 = D-pad, eixos 0/1 = analógico esquerdo) */
  var padConnected = false, activePadIndex = null;
  var padKnown = {}, padPrevButtons = {}, padPrevAxes = {};
  var padPrevUp = false, padMenuDir = null, padMenuNextAt = 0;
  var padFocusEl = null, padFocusKey = "", padToastTimer = null;
  var WIN_TIME = 120;

  function showScreen(id) {
    ["cover", "heroScreen", "pauseScreen", "overScreen", "winScreen", "shopScreen"].forEach(function (s) {
      document.getElementById(s).classList.toggle("on", s === id);
    });
    var inGame = (state === "playing" || state === "paused" || state === "caughtScene");
    document.body.classList.toggle("playing",
      state === "playing" || state === "winScene" || state === "caughtScene");
    document.getElementById("hud").classList.toggle("on", inGame);
    document.getElementById("touch").classList.toggle("on", state === "playing");
    document.getElementById("btnSkipWin").classList.toggle("on", state === "winScene");
    syncPadFocusForScreen(); /* controle: destaca o item inicial do menu */
  }
  function banner(html, ms) {
    var b = document.getElementById("banner");
    b.innerHTML = html;
    b.classList.add("show");
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { b.classList.remove("show"); }, ms || 2200);
  }
  function addText(x, y, str, color, size) {
    var sz = (size || 24) * 1.14;
    var half = Math.min(W / 2 - 8, str.length * sz * 0.31);
    texts.push({ x: clamp(x, half, W - half), y: y, str: str,
      color: color || "#fff", size: sz, life: 1.25 });
  }
  function burst(x, y, colors, n, speed, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = rand(speed * 0.3, speed);
      particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: rand(0.45, 0.95), maxLife: 0.95, size: rand(size * 0.5, size),
        color: colors[i % colors.length], shape: Math.random() < 0.5 ? "rect" : "circ",
        rot: rand(0, 6.28), vr: rand(-6, 6), grav: 520 });
    }
  }

  function newPlayer() {
    return { x: anchorX(), y: groundY - 54, w: 34, h: 54, vx: 0, vy: 0,
      face: 1, ground: true, jumps: 0, flip: 0, flipFace: 1, flipDone: false,
      landTimer: 0, landFlip: false, runPhase: 0, invuln: 0, cough: 0, squash: 0,
      fall: 0, fallFace: 1, fallThud: false, deadT: 0,
      inMud: false, muddy: 0, mudStepT: 0, baseLock: null, lockOffset: 0, lastMoveAt: -10,
      mudCountCooldown: 0, cleanCooldown: 0 };
  }

  function startGame() {
    superCtRun = crypto.randomUUID();
    superCtEvent("gosmao:inicio");
    initAudio();
    stopSelectMusic(); /* partida: sai a música do menu, entra o tubarão */
    state = "playing";
    time = 0; elapsed = 0; lives = 3; distance = 0; worldX = 0;
    damageTaken = 0; victory = false; scoreSent = false;
    coinsEarned = 0; recordBonusCoins = 0; pintinhoJustUnlocked = false; lendarioJustUnlocked = false; awardDone = false;
    platforms = []; bases = []; items = []; cones = []; muds = []; burps = []; particles = []; texts = [];
    attack = null; shower = null; showerAnnounced = false;
    mudLevel = 0; mudDirty = 0; mudHits = 0; chaseRatio = 0; chaseWarnStage = 0; scrollSpeed = 0;
    idleTime = 0; idleWarnStage = 0; pressureMul = 1; stompT = 0; diffStage = 0;
    /* primeiro aviso só depois da frase inteira do início (17,2s) */
    nextAttackAt = 19.5; nextBurpAt = 6.5; burpCount = 0; burpWarnT = 0;
    baseExitArmed = false; baseExitT = 0; baseExitStage = 0;
    document.getElementById("baseExit").classList.remove("on");
    player = newPlayer();
    gosmao = { x: -gosmaoH() * 0.16, pose: 0, poseT: 0, runPhase: 0,
               waiting: false, waitX: -gosmaoH() * 0.16, laughT: 0 };
    spawn = { platform: 1.2, item: 1.1, cone: 3.9, base: 12.8, mud: 5.0 };
    /* primeira base logo no começo, inteira na tela, para aprender onde se esconder */
    bases.push({ x: clamp(W * 0.60, 0, W - baseW() - 18), w: baseW(), color: 0 });
    showScreen(null);
    updateHUD();
    stopPumSound(); stopVoice();
    playVoice(0, 0, true); /* voz inteira do Gosmão, sem corte */
    stopChaseSound();
    try { sharkAudio.currentTime = 0; } catch (e) {} /* fundo do tubarão (1:26-1:50) desde o começo, abaixado sob a voz */
    updateChaseSound(0.016);
    banner("HOJE TEM CIRCUITO! 🔥<small>Segure ▶ para correr! Ele fecha a distância mesmo correndo e acelera se você parar — colete sabonetes 🧼 e só na BASE ele para! ⛺</small>", 3400);
  }

  function endGame(win, cause) {
    victory = !!win;
    state = win ? "win" : "over";
    stopChaseSound();
    stopWaterSound();
    stopPumSound(); stopVoice();
    baseExitArmed = false; baseExitT = 0;
    document.getElementById("breath").classList.remove("on");
    document.getElementById("baseExit").classList.remove("on");
    var parts = scoreParts();
    var isNewRecord = bestScore !== null && parts.total > bestScore;
    if (bestScore === null || parts.total > bestScore) {
      bestScore = parts.total; /* em memória, nesta sessão */
    }
    refreshRecordLabel();
    /* lojinha: moedas pela pontuação (+bônus de recorde) e o
       contador de derrotas que desbloqueia o Pintinho Amarelinho */
    if (!awardDone) {
      awardDone = true;
      recordBonusCoins = isNewRecord ? 50 : 0;
      coinsEarned = Math.max(0, Math.floor(parts.total / 10)) + recordBonusCoins;
      shop.coins += coinsEarned;
      if (parts.total >= LENDARIO_SCORE && !ownsOutfit("lendario")) {
        shop.owned.push("lendario");
        lendarioJustUnlocked = true;
      }
      if (!win) {
        shop.defeats++;
        if (shop.defeats >= PINTINHO_DEFEATS && !ownsOutfit("pintinho")) {
          shop.owned.push("pintinho");
          pintinhoJustUnlocked = true;
        }
      }
      saveShop();
      refreshShopLabels();
    }
    sendScoreToApp(parts);
    if (win) {
      SFX.fanfare();
      renderScoreBox("winScore", parts, isNewRecord);
      var ws = document.getElementById("winScreen");
      ws.querySelectorAll(".bubble").forEach(function (b) { b.remove(); });
      for (var i = 0; i < 26; i++) {
        var bub = document.createElement("div");
        bub.className = "bubble";
        var s = rand(14, 54);
        bub.style.width = s + "px"; bub.style.height = s + "px";
        bub.style.left = rand(1, 96) + "%"; bub.style.bottom = "-60px";
        bub.style.animationDuration = rand(3.2, 6.5) + "s";
        bub.style.animationDelay = rand(0, 3) + "s";
        ws.appendChild(bub);
      }
      showScreen("winScreen");
    } else {
      SFX.lose(); SFX.burp();
      if (lendarioJustUnlocked) {
        setTimeout(function () { SFX.fanfare(); }, 800); /* 2.000+ pontos: lendário! */
      } else if (pintinhoJustUnlocked) {
        setTimeout(function () { SFX.showerItem(); }, 800); /* piou, ganhou o pintinho! */
      }
      if (cause === "gosmao") {
        document.getElementById("overTitle").textContent = "O GOSMÃO TE PEGOU!";
        document.getElementById("overSub").textContent = caughtCause === "base"
          ? "O pum passou e você demorou para sair da base... ele ENTROU, agarrou você, virou o bumbum e te sufocou no peido! 🤢💨 Levou TODAS as vidas! Depois que a nuvem passar, saia correndo da base!"
          : caughtCause === "lama"
          ? "Você caiu 3 vezes na lama 🟤🟤🟤, ele agarrou você rindo, virou o bumbum e te sufocou no peido! 🤢💨 Levou TODAS as vidas! A contagem da lama não zera com sabão 🧼, chuveirinho 🚿 nem vida ❤️ — da próxima, pule as poças!"
          : "Ele te alcançou fora da base, agarrou você, virou o bumbum e te sufocou no peido! 🤢💨 Levou TODAS as vidas! 👹 Parado aquecendo ele continua chegando — só dentro da BASE ele para. Pegue sabonetes 🧼 e chuveirinhos 🚿 para afastar ele!";
      } else {
        document.getElementById("overTitle").textContent = "O FEDOR TE PEGOU!";
        document.getElementById("overSub").textContent =
          "O fedor venceu dessa vez: arroto tira 1 vida e o pum fora da base tira 2! Pule o arroto, se esconda do pum... Herói do Super CT nunca desiste!";
      }
      renderScoreBox("overScore", parts, isNewRecord);
      showScreen("overScreen");
    }
  }

  /* Cena de vitória alongada: o Gosmão debaixo do chuveirão por vários
     segundos, coberto de bolhas, tremendo e espirrando, com o herói
     comemorando ao lado — só depois vem o painel "VOCÊ VENCEU!" */
  function startWinScene() {
    state = "winScene";
    winT = 0; winFlags = {};
    victory = true; /* bônus de +500 entra na conta da pontuação */
    attack = null; burps = []; burpWarnT = 0; cones = []; muds = []; bases = []; platforms = []; items = [];
    mudLevel = 0; mudDirty = 0; chaseRatio = 0; chaseWarnStage = 0; scrollSpeed = 0;
    idleTime = 0; idleWarnStage = 0; pressureMul = 1;
    if (gosmao) gosmao.waiting = false;
    if (player) { player.baseLock = null; player.fall = 0; player.inMud = false; }
    document.getElementById("breath").classList.remove("on");
    document.getElementById("baseExit").classList.remove("on");
    baseExitArmed = false; baseExitT = 0;
    stopVoice(); stopPumSound();
    stopChaseSound(); /* banho: a música de fundo do tubarão para */
    startWaterSound();
    SFX.showerItem();
    banner("🚿 BANHO DO GOSMÃO!<small>Olha ele debaixo do chuveirão! 🫧 Bônus de +500 pontos!</small>", 3000);
    showScreen(null);
    updateHUD();
  }
  function finishWinScene() {
    if (state !== "winScene") return;
    stopWaterSound();
    endGame(true);
  }
  function updateWinScene(dt) {
    winT += dt;
    var gh = gosmaoH();
    var cx = W * (W > H ? 0.52 : 0.56);
    var k = 1 - Math.exp(-3.1 * dt);
    if (shower) shower.x += (cx - shower.x) * k;
    gosmao.x += (cx - gh / 2 - gosmao.x) * k;
    gosmao.runPhase += dt * 9;
    player.x += (cx - gh * 0.94 - player.x) * k;
    player.y += (groundY - player.h - player.y) * k;
    player.vx = 0; player.vy = 0; player.ground = true; player.face = 1;
    player.runPhase += dt * 8;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.cough > 0) player.cough -= dt;

    if (winT > 0.9 && !winFlags.confetti1) {
      winFlags.confetti1 = true;
      burst(player.x + player.w / 2, player.y - 30,
        ["#fef08a", "#84cc16", "#38bdf8", "#f472b6", "#fb923c"], 42, 300, 12);
      addText(player.x + player.w / 2, player.y - 86, "🎉 CONSEGUI!", "#fef08a", 27);
    }
    [2.3, 4.8].forEach(function (st, i) {
      if (winT > st && !winFlags["sneeze" + i]) {
        winFlags["sneeze" + i] = true;
        SFX.sneeze();
        addText(cx + gh * 0.3, groundY - gh - 34, "ATCHIM! 🤧", "#bae6fd", 30);
        burst(cx + gh * 0.22, groundY - gh * 0.74,
          ["#ffffff", "#bae6fd", "#a5f3fc"], 26, 240, 11);
      }
    });
    if (winT > 3.5 && !winFlags.mid) {
      winFlags.mid = true;
      banner("🫧 Ele está ficando cheirosinho!<small>A gosma está escorrendo toda...</small>", 2600);
    }
    if (winT > 6.1 && !winFlags.confetti2) {
      winFlags.confetti2 = true;
      SFX.fanfare();
      burst(cx, groundY - gh - 20, ["#fef08a", "#84cc16", "#38bdf8", "#f472b6"], 46, 320, 12);
      addText(cx, groundY - gh - 58, "✨ CHEIROSINHO! ✨", "#d9f99d", 30);
    }
    /* gosma escorrendo, bolhas subindo e espuma voando */
    if (winT > 0.85) {
      if (Math.random() < dt * 24) {
        particles.push({ x: cx + rand(-gh * 0.33, gh * 0.33),
          y: groundY - rand(8, gh * 0.78), vx: rand(-14, 14), vy: rand(70, 160),
          life: rand(0.5, 0.9), maxLife: 0.9, size: rand(8, 17),
          color: ["#65a30d", "#84cc16", "#4d7c0f"][Math.floor(rand(0, 3))],
          shape: "circ", rot: 0, vr: 0, grav: 320 });
      }
      if (Math.random() < dt * 16) {
        particles.push({ x: cx + rand(-gh * 0.58, gh * 0.58),
          y: groundY - rand(0, gh * 0.92), vx: rand(-16, 16), vy: -rand(42, 98),
          life: rand(0.7, 1.3), maxLife: 1.3, size: rand(7, 18),
          color: "rgba(224,242,254,.9)", shape: "circ", rot: 0, vr: 0, grav: -16 });
      }
      if (Math.random() < dt * 22) {
        particles.push({ x: cx + rand(-52, 52), y: groundY - gh - rand(0, 30),
          vx: rand(-80, 80), vy: rand(-36, 70),
          life: rand(0.35, 0.6), maxLife: 0.6, size: rand(6, 13),
          color: "#ffffff", shape: "circ", rot: 0, vr: 0, grav: 430 });
      }
      winFlags.squeakT = (winFlags.squeakT || 0) - dt;
      if (winFlags.squeakT <= 0) { winFlags.squeakT = rand(0.55, 1.05); SFX.squeak(); }
    }
    for (var q = particles.length - 1; q >= 0; q--) {
      var pt = particles[q];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vy += pt.grav * dt; pt.rot += pt.vr * dt;
      if (pt.life <= 0) particles.splice(q, 1);
    }
    for (var s2 = texts.length - 1; s2 >= 0; s2--) {
      texts[s2].life -= dt; texts[s2].y -= 44 * dt;
      if (texts[s2].life <= 0) texts.splice(s2, 1);
    }
    if (winT >= WIN_SCENE_TIME) finishWinScene();
  }

  /* O Gosmão pegou o herói (alcançou fora da base, entrou na base
     depois do SAI DA BASE ou acelerou após a 3ª queda na lama):
     agarra rindo, o herói se debate, ele VIRA O BUMBUM e peida bem
     no herói, que fica sufocado no fedor tossindo, tampando o
     nariz, com olho espiralando e mosca em volta — e perde TODAS
     as vidas de uma vez. O pum é o trecho inteiro de 1:09 a 1:16
     da mídia (7s), então a cena de sufoco dura ~8,9s no total
     (agarra, vira, peida os 7s inteiros e reage), e só depois vem
     a tela de derrota com a pontuação, como sempre. */
  var CAUGHT_TURN_T = 0.95, CAUGHT_FART_T = 1.30;
  var CAUGHT_FART_END = CAUGHT_FART_T + PUM_DUR; /* 8,30s: fim do trecho */
  var CAUGHT_SCENE_TIME = CAUGHT_FART_END + 0.55; /* reação final */
  function startCatch(cause) {
    if (state !== "playing") return;
    state = "caughtScene";
    caughtCause = cause || (mudLevel >= 3 ? "lama" : "alcancou");
    caughtT = 0; caughtFlags = {};
    damageTaken += Math.max(0, lives); /* ser pego: dano = vidas levadas */
    lives = 0;
    scrollSpeed = 0;
    attack = null; burps = []; burpWarnT = 0;
    document.getElementById("breath").classList.remove("on");
    if (player) {
      player.baseLock = null; player.fall = 0; player.vx = 0; player.vy = 0;
      player.invuln = 0; player.cough = 0; player.squash = 0;
    }
    gosmao.pose = 4; gosmao.poseT = 99; gosmao.waiting = false; /* rindo de boca aberta */
    stopChaseSound();
    stopPumSound(); stopVoice();
    baseExitArmed = false; baseExitT = 0;
    document.getElementById("baseExit").classList.remove("on");
    playVoice(14.4, 2.8, true); /* risada da voz real ao agarrar; para quando o pum começa */
    banner(caughtCause === "base"
      ? "👹 DEMOROU NA BASE!<small>O pum passou, ele ENTROU na base e te pegou! Levou TODAS as vidas! 💔💔💔</small>"
      : caughtCause === "lama"
      ? "👹 O GOSMÃO TE PEGOU!<small>Caiu 3 vezes na lama 🟤🟤🟤! Ele levou TODAS as vidas! 💔💔💔</small>"
      : "👹 O GOSMÃO TE ALCANÇOU!<small>Fora da base ele não para! Levou TODAS as vidas! 💔💔💔</small>", 2600);
    burst(player.x + player.w / 2, player.y + 30,
      ["#65a30d", "#84cc16", "#6b4423", "#a3e635"], 34, 260, 14);
    showScreen(null);
    updateHUD();
  }
  function updateCaughtScene(dt) {
    caughtT += dt;
    var gh = gosmaoH(), k = 1 - Math.exp(-5.2 * dt);
    var farting = caughtT >= CAUGHT_FART_T;
    /* 1) agarra e levanta o herói, que se debate; 2) vira o bumbum
       para ele; 3) peida bem nele e segura o herói dentro da nuvem
       verde, sufocado no fedor. A dupla fica enquadrada na tela. */
    var targetGx = clamp(player.x - gh * 0.58, 8, Math.max(8, W - gh * 1.14));
    gosmao.x += (targetGx - gosmao.x) * k;
    gosmao.runPhase += dt * 11;
    gosmao.pose = farting ? 6 : 4; /* rindo -> peidando de bumbum virado */
    gosmao.poseT = 99;
    var heroTx = gosmao.x + gh * (farting ? 0.66 : 0.60);
    var heroTy = groundY - player.h - (farting ? 16 : 30) +
      Math.sin(caughtT * (farting ? 21 : 13)) * (farting ? 4.5 : 7);
    player.x += (heroTx - player.x) * k;
    player.y += (heroTy - player.y) * k;
    player.face = -1; /* de cara para o Gosmão... e para o bumbum dele */
    player.vx = 0; player.vy = 0;
    if (player.cough > 0) player.cough -= dt;
    if (caughtT > 0.45 && !caughtFlags.socorro) {
      caughtFlags.socorro = true;
      addText(player.x + player.w / 2, player.y - 92, "SOCORRO! 😱", "#fecaca", 27);
    }
    if (caughtT > CAUGHT_TURN_T && !caughtFlags.virou) {
      caughtFlags.virou = true;
      addText(player.x + player.w / 2, player.y - 96, "😱 ELE VIROU O BUMBUM!", "#fef08a", 26);
      SFX.squeak();
    }
    if (farting && !caughtFlags.peidou) {
      caughtFlags.peidou = true;
      stopVoice(); /* a risada para: agora é o pum de verdade da mídia */
      startPumSound();
      pumAudio.volume = 0.95;
      player.cough = 1.1;
      banner("💨 SUFOCOU NO FEDOR! 🤢<small>O Gosmão peidou bem no herói... e o pum não acaba! Tampando o nariz e tossindo!</small>", 3400);
      burst(gosmao.x + gh * 0.78, groundY - gh * 0.42,
        ["#4d7c0f", "#65a30d", "#84cc16", "#a3e635"], 36, 240, 17);
    }
    if (farting) {
      /* pum inteiro da mídia (7s) em volume cheio, abaixando só
         de leve no finzinho, junto com o fade do próprio arquivo */
      if (pumActive && !muted) {
        pumAudio.volume = caughtT < CAUGHT_FART_END - 0.6 ? 0.95
          : Math.max(0.30, 0.95 - (caughtT - (CAUGHT_FART_END - 0.6)) * 1.05);
      }
      /* tosse em ondas durante o pum inteiro, herói verde na nuvem */
      [1.62, 2.42, 3.22, 4.02, 4.82, 5.62, 6.42, 7.22, 7.95].forEach(function (ct, ci) {
        if (caughtT > ct && !caughtFlags["tosse" + ci]) {
          caughtFlags["tosse" + ci] = true;
          player.cough = 0.95;
          SFX.cough();
        }
      });
      /* nuvem de fedor saindo do bumbum e envolvendo o herói: as
         partículas crescem e se espalham conforme a fumaça enche
         a tela no tempo do pum */
      var smokeP = clamp((caughtT - CAUGHT_FART_T) / PUM_DUR, 0, 1);
      if (Math.random() < dt * (30 + smokeP * 55)) {
        particles.push({
          x: gosmao.x + gh * rand(0.60, 0.86) + rand(-1, 1) * smokeP * W * 0.30,
          y: groundY - gh * rand(0.26, 0.58) - rand(0, smokeP * H * 0.42),
          vx: rand(26, 105) + rand(-70, 70) * smokeP, vy: rand(-72, -18),
          life: rand(0.65, 1.25), maxLife: 1.25,
          size: rand(17, 36) * (1 + smokeP * 1.1),
          color: ["#4d7c0f", "#65a30d", "#84cc16", "#a3e635"][Math.floor(rand(0, 4))],
          shape: "circ", rot: 0, vr: 0, grav: -26 });
      }
    }
    if (caughtT > 2.15 && !caughtFlags.risada) {
      caughtFlags.risada = true;
      addText(gosmao.x + gh * 0.24, groundY - gh * 0.94, "HA HA HA! 👹", "#bef264", 25);
    }
    if (caughtT > 4.55 && !caughtFlags.cof) {
      caughtFlags.cof = true;
      addText(player.x + player.w / 2, player.y - 96, "COF! COF! 🤢", "#d9f99d", 27);
    }
    if (caughtT > 5.35 && !caughtFlags.fumaca) {
      caughtFlags.fumaca = true;
      addText(W / 2, Math.max(88, groundY - gh - 118),
        "💨 A FUMAÇA TÁ TOMANDO A TELA! 🤢", "#d9f99d", 27);
    }
    if (caughtT > 6.75 && !caughtFlags.naoAguenta) {
      caughtFlags.naoAguenta = true;
      addText(player.x + player.w / 2, player.y - 96, "😱 NÃO ACABA ESSE PUM?!", "#fef08a", 26);
      addText(gosmao.x + gh * 0.24, groundY - gh * 0.94, "HA HA HA! 👹💨", "#bef264", 25);
    }
    if (caughtT > CAUGHT_FART_END && !caughtFlags.fimPum) {
      caughtFlags.fimPum = true;
      stopPumSound();
      addText(player.x + player.w / 2, player.y - 98, "🤢 QUE FEDOR!!!", "#d9f99d", 28);
    }
    if (!farting && Math.random() < dt * 14) { /* gosma e lama pingando da luta */
      particles.push({ x: player.x + rand(-8, 42), y: player.y + rand(18, 58),
        vx: rand(-46, 46), vy: rand(-24, 60), life: rand(0.4, 0.8), maxLife: 0.8,
        size: rand(7, 14), color: ["#65a30d", "#6b4423", "#84cc16"][Math.floor(rand(0, 3))],
        shape: "circ", rot: 0, vr: 0, grav: 520 });
    }
    for (var q = particles.length - 1; q >= 0; q--) {
      var pt = particles[q];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vy += pt.grav * dt; pt.rot += pt.vr * dt;
      if (pt.life <= 0) particles.splice(q, 1);
    }
    for (var s2 = texts.length - 1; s2 >= 0; s2--) {
      texts[s2].life -= dt; texts[s2].y -= 44 * dt;
      if (texts[s2].life <= 0) texts.splice(s2, 1);
    }
    if (caughtT >= CAUGHT_SCENE_TIME) endGame(false, "gosmao");
  }
  /* contador de quedas na lama: 🟤🟤⚪ = caiu 2, falta 1 para ele pegar */
  function mudCounterText() {
    var dots = "";
    for (var i = 0; i < 3; i++) dots += i < mudLevel ? "🟤" : "⚪";
    return dots;
  }
  /* sabonete/chuveirinho empurram o Gosmão só um pouco para trás —
     nunca para longe da tela: ele continua visível e logo volta a
     se aproximar, então coletar é alívio, não fuga garantida */
  function pushGosmaoBack(amount) {
    if (!gosmao) return;
    var minX = -gosmaoH() * 0.16 - 44;
    gosmao.x = Math.max(minX, gosmao.x - amount);
    if (gosmao.waitX !== undefined) gosmao.waitX = Math.max(minX, gosmao.waitX - amount);
  }
  function fmtTime(s) {
    s = Math.max(0, Math.ceil(s));
    return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
  }
  /* HUD sem reescrever o DOM a cada quadro: reescrever texto e
     largura 60x/s dentro do contêiner girado forçava repintura da
     camada inteira e os personagens andavam travados na horizontal.
     Agora cada pedaço só é escrito quando o valor realmente muda. */
  var elCache = {}, hudCache = {};
  function el(id) { return elCache[id] || (elCache[id] = document.getElementById(id)); }
  function setHudText(id, val) {
    if (hudCache[id] !== val) { hudCache[id] = val; el(id).textContent = val; }
  }
  function updateHUD() {
    var hearts = "";
    for (var i = 0; i < Math.min(9, lives); i++) hearts += "♥";
    setHudText("hearts", hearts || "—");
    setHudText("livesNum", String(lives));
    setHudText("score", fmtNum(currentScore()));
    setHudText("dmg", String(damageTaken));
    var remain = WIN_TIME - elapsed;
    setHudText("showerTime", shower ? "VAI!" : fmtTime(remain));
    var barPct = Math.round(clamp(elapsed / WIN_TIME * 100, 0, 100) * 4) / 4;
    if (hudCache.showerBar !== barPct) {
      hudCache.showerBar = barPct;
      el("showerBar").style.width = barPct + "%";
    }
    if (hudCache.mudLevel !== mudLevel) {
      hudCache.mudLevel = mudLevel;
      var mudPill = el("mudPill");
      mudPill.classList.toggle("danger", mudLevel === 2);
      mudPill.classList.toggle("critical", mudLevel >= 3);
      mudPill.setAttribute("aria-label", "Quedas na lama: " + mudLevel + " de 3");
    }
    setHudText("mudDots", mudCounterText() +
      (mudLevel >= 3 ? " ELE TE PEGOU!" : mudLevel === 2 ? " MAIS 1 = PERDEU!" : ""));
  }

  /* ================= Ações ================= */
  function doJump() {
    if (state !== "playing" || !player) return;
    var p = player;
    if (p.fall > 0 || p.deadT > 0) return; /* caído no chão: espera levantar */
    p.lastMoveAt = elapsed;
    if (p.baseLock) p.baseLock = null; /* pular é sair da base de propósito */
    if (p.ground) {
      /* na lama o pulo é pesado: sai bem mais baixo, espirrando lama */
      p.vy = p.inMud ? -668 : -862; p.ground = false; p.jumps = 1; p.squash = -0.16;
      if (p.inMud) {
        SFX.mud();
        burst(p.x + p.w / 2, groundY - 4, ["#6b4423", "#8a5a2b", "#4e2f18"], 16, 170, 11);
        addText(p.x + p.w / 2, p.y - 30, "PULO PESADO! 🟤", "#d6a35c", 20);
      } else {
        SFX.jump();
        burst(p.x + p.w / 2, p.y + p.h, ["#ffffff", "#bae6fd"], 6, 90, 7);
      }
    } else if (p.jumps === 1) {
      /* segundo pulo em seguida: cambalhota desenhada, ritmo natural
         (sujo de lama, a cambalhota também fica mais pesada) */
      p.vy = p.muddy > 0.4 ? -748 : -822; p.jumps = 2;
      p.flip = 0.0001; p.flipDone = false;
      p.flipFace = p.face || 1;
      SFX.flip();
      addText(p.x + p.w / 2, p.y - 26, "CAMBALHOTA! 🤸", "#fef08a", 21);
    }
  }

  /* Dano do fedor: arroto acertou = -1 vida; pum fora da base = -2
     vidas de uma vez. Tosse verde e invulnerabilidade breve para não
     perder várias vidas em sequência no mesmo ataque. */
  function hurt(cause, amount) {
    var p = player;
    if (p.invuln > 0 || state !== "playing") return false;
    amount = amount || 1;
    damageTaken += amount; /* arroto = 1 dano; pum = 2 danos */
    lives = Math.max(0, lives - amount);
    p.invuln = cause === "peido" ? 2.1 : 1.65;
    p.cough = 1.5;
    p.baseLock = null;
    SFX.cough();
    burst(p.x + p.w / 2, p.y + 22, ["#84cc16", "#a3e635", "#65a30d"], 26, 205, 13);
    if (cause === "peido") {
      addText(p.x + p.w / 2, p.y - 40, "-2 VIDAS! O PUM TE PEGOU! 🤢💔💔", "#fca5a5", 27);
      banner("💨 -2 VIDAS! O PUM TE PEGOU!<small>Fora da base o pum tira DUAS vidas! Se esconda numa BASE! ⛺</small>", 2400);
    } else {
      addText(p.x + p.w / 2, p.y - 40, "-1 VIDA! ARROTÃO! 🤢💔", "#bef264", 26);
    }
    updateHUD();
    if (lives <= 0) { setTimeout(function () { if (state === "playing") endGame(false); }, 750); }
    return true;
  }

  /* Tropeçou no cone: cai de cara no chão (animação de queda com
     estrelinhas), perde 1 vida e fica invulnerável por um tempo para
     não perder várias vidas seguidas. O cone tomba junto. */
  function tripOnCone(cone) {
    var p = player;
    damageTaken += 1; /* tropeçou no cone: 1 dano */
    cone.hit = true; cone.knocked = true; cone.knockT = 0;
    p.baseLock = null;
    p.fall = 1.32; p.fallFace = p.face || 1; p.fallThud = false;
    p.vx *= 0.32; p.flip = 0; p.flipDone = false;
    SFX.trip();
    burst(cone.x, groundY - 8, ["#fb923c", "#ffffff"], 12, 140, 9);
    if (p.invuln <= 0) {
      lives--;
      p.invuln = 2.0;
      addText(p.x + p.w / 2, p.y - 40, "TROPEÇOU NO CONE! -1 VIDA 💔", "#fdba74", 25);
      updateHUD();
      if (lives <= 0) p.deadT = 1.0; /* levanta... e o fedor venceu */
    } else {
      addText(p.x + p.w / 2, p.y - 40, "TROPEÇOU NO CONE! 😵", "#fdba74", 23);
      updateHUD();
    }
  }

  function playerInBase() {
    var cx = player.x + player.w / 2;
    for (var i = 0; i < bases.length; i++) {
      var b = bases[i];
      if (cx > b.x + 16 && cx < b.x + b.w - 16 && player.y + player.h > groundY - 26) return b;
    }
    return null;
  }
  /* centro do herói sobre uma base, mesmo pulando lá dentro:
     para sair da contagem tem que sair de verdade, para o lado */
  function playerOverBase() {
    var cx = player.x + player.w / 2;
    for (var i = 0; i < bases.length; i++) {
      var b = bases[i];
      if (cx > b.x + 16 && cx < b.x + b.w - 16) return b;
    }
    return null;
  }

  /* ================= Ataques do Gosmão ================= */
  /* Uma base só serve se estiver INTEIRA na tela e fora do alcance do Gosmão */
  function baseUsable(b, atX) {
    var x = atX === undefined ? b.x : atX;
    return x >= 6 && x + b.w <= W - 6 && x + b.w / 2 > gosmao.x + gosmaoH() * 0.62;
  }
  function ensureBaseVisible() {
    if (bases.some(function (b) { return baseUsable(b); })) return;
    var bw = baseW();
    /* entra pela direita já no aviso e desliza devagar até o centro-direita:
       fica inteira na tela durante todo o aviso e a nuvem */
    var targetX = clamp(W * 0.74 - bw / 2, W * 0.44, W - bw - 18);
    var off = null;
    bases.forEach(function (b) { if (!off && b.x > W - 60) off = b; });
    if (off) { off.x = targetX; off.w = bw; }
    else bases.push({ x: targetX, w: bw, color: Math.floor(rand(0, 4)) });
    /* nada de cone nem lama dentro da base garantida */
    cones = cones.filter(function (c) { return c.x < targetX - 36 || c.x > targetX + bw + 36; });
    muds = muds.filter(function (m) { return m.x + m.w < targetX - 30 || m.x > targetX + bw + 30; });
  }
  /* Um pouco antes do aviso, manda uma base entrar deslizando pela direita
     para ela já estar inteira na tela quando o Gosmão avisar */
  function preSpawnBase(baseSpeed) {
    if (attack || shower) return;
    var remain = nextAttackAt - elapsed;
    if (remain > 1.2 || remain < 0.6) return;
    var projected = bases.some(function (b) {
      return baseUsable(b, b.x - baseSpeed * remain - 42 * 1.2);
    });
    var incoming = bases.some(function (b) { return b.x > W - 300; });
    if (!projected && !incoming) {
      bases.push({ x: W + 36, w: baseW(), color: Math.floor(rand(0, 4)) });
    }
  }
  function nearestBase() {
    var cx = player.x + player.w / 2, best = null, bestD = 1e9;
    bases.forEach(function (b) {
      var d = Math.abs(b.x + b.w / 2 - cx);
      if (b.x + b.w > -10 && b.x < W + 10 && d < bestD) { best = b; bestD = d; }
    });
    if (!best) bases.forEach(function (b) {
      var d = Math.abs(b.x + b.w / 2 - cx);
      if (d < bestD) { best = b; bestD = d; }
    });
    return best;
  }
  /* Ataque normal do pum: nos últimos 0,9s do aviso ele PARA de
     perseguir, VIRA o bumbum para o herói (espelha girando no
     próprio eixo, igual na cena de captura — o sprite peida para
     a esquerda, então sem virar o pum saía das costas), faz força
     tremendo e solta a nuvem a partir do bumbum, com o trecho de
     7s sincronizado. Durante a nuvem ele fica plantado peidando;
     no fade vira de volta e só então volta a perseguir. */
  var ATTACK_TURN_DUR = 0.9;
  function attackFartMirror() {
    if (!attack) return null;
    var m, tp;
    if (attack.phase === "warn") {
      if (attack.t > ATTACK_TURN_DUR) return null;
      tp = clamp(1 - attack.t / ATTACK_TURN_DUR, 0, 1);
      tp = tp * tp * (3 - 2 * tp); /* giro suave, sem tranco */
      m = Math.cos(tp * Math.PI); /* 1 -> -1: de frente -> bumbum p/ herói */
    } else if (attack.phase === "cloud") {
      return -1; /* bumbum virado para o herói o pum inteiro */
    } else if (attack.phase === "fade") {
      tp = clamp(attack.t / ((attack.fadeDur || 1.15) * 0.72), 0, 1);
      tp = tp * tp * (3 - 2 * tp);
      m = -Math.cos(tp * Math.PI); /* -1 -> 1: vira de volta p/ perseguir */
    } else return null;
    if (Math.abs(m) < 0.07) m = m < 0 ? -0.07 : 0.07; /* de perfil no meio do giro */
    return m;
  }
  function startWarning() {
    baseExitArmed = false; baseExitT = 0; /* novo pum: a contagem zera */
    document.getElementById("baseExit").classList.remove("on");
    /* o aviso dura até a frase terminar inteira: a nuvem (e o pum)
       só vêm depois, sem cortar o final nem tocar por cima */
    attack = { phase: "warn",
      t: Math.max(3.35 - clamp(elapsed / WIN_TIME, 0, 1) * 0.35, 3.55),
      front: -160, hitDone: false, safe: false, breath: 1 };
    gosmao.pose = 4; gosmao.poseT = 1.6; /* rindo de boca aberta */
    playVoice(9.0, 3.4); /* "Se escondam em suas bases..." até a pausa (12,4s) */
    banner("💨 O PEIDO VAI PEGAR VOCÊS!<small>Corre para dentro de uma BASE! ⛺ Fora dela, o pum tira 2 VIDAS!</small>", 3200);
    ensureBaseVisible(); /* a base NUNCA fica fora da tela no aviso */
  }
  function startCloud() {
    attack.phase = "cloud"; attack.t = 0; attack.front = -140;
    attack.breath = 1;
    /* o pum é o trecho de 7s (1:09-1:16), tocado já a partir do
       barulho (PUM_ONSET): a travessia da nuvem foi alongada e o
       fade final completa o tempo da nuvem. Perto do fim da
       partida a nuvem vem um pouquinho mais rápida e o fade
       compensa, mantendo os 7s e a dificuldade. */
    var progC = clamp(elapsed / WIN_TIME, 0, 1);
    attack.cloudDur = 5.85 - progC * 0.30;
    attack.fadeDur = PUM_DUR - attack.cloudDur;
    gosmao.pose = 6; gosmao.poseT = PUM_DUR; /* já virado: peidando de bumbum para o herói */
    SFX.fart(); /* som primeiro, já no barulho: junto com a nuvem aparecendo */
    burst(gosmao.x + gosmaoH() * 0.66, groundY - gosmaoH() * 0.40,
      ["#4d7c0f", "#65a30d", "#84cc16", "#a3e635"], 34, 250, 16);
  }
  function finishCloud() {
    var wasSafe = attack.safe && !attack.hitDone;
    attack = null;
    gosmao.pose = 0; gosmao.poseT = 0; /* já virou de volta: volta a perseguir correndo */
    stopPumSound(); /* a nuvem passou: o barulho do pum acaba junto */
    document.getElementById("breath").classList.remove("on");
    if (wasSafe) {
      SFX.safe();
      baseExitArmed = true; /* demorou na base agora, ele entra e pega! */
      banner(playerInBase()
        ? "⏰ O PUM PASSOU! SAI DA BASE!<small>Sem dano! 💪 Demorou escondido, o Gosmão ENTRA e te pega!</small>"
        : "😮‍💨 AGUENTOU O FEDOR!<small>Sem dano! 💪 Não fique escondido na base: ele entra e pega!</small>", 2400);
      burst(player.x + player.w / 2, player.y, ["#fef08a", "#84cc16", "#38bdf8", "#f472b6"], 30, 260, 11);
    }
    nextAttackAt = elapsed + rand(12.5, 16.5) - clamp(elapsed / WIN_TIME, 0, 1) * 2.4;
    updateHUD();
  }
  /* Arroto: primeiro um aviso curto (ele enche a boca, som de alerta e
     "ARROTO! PULA!"), depois a nuvem sai BAIXA, na altura das pernas/
     corpo do herói em pé no chão. Ficar parado ou correndo no chão
     acerta (-1 vida); pular na hora certa passa por cima dela. Ela
     não sobe para pegar quem pulou, nem vai tão baixa que dê para só
     correr: a velocidade acompanha a largura da tela e aumenta um
     pouco conforme os 2 minutos passam. */
  function startBurpWarn() {
    burpWarnT = 0.5 - clamp(elapsed / WIN_TIME, 0, 1) * 0.12;
    gosmao.pose = 5; gosmao.poseT = 0.62; /* boca cheia, prestes a arrotar */
    if (!voiceSpeaking()) SFX.burpWarn(); /* nada por cima da frase */
    addText(gosmao.x + gosmaoH() * 0.72, groundY - gosmaoH() - 30,
      "🤢 ARROTO VINDO! PULA! ⬆", "#bef264", 25);
  }
  function launchBurp() {
    burpWarnT = 0;
    gosmao.pose = 5; gosmao.poseT = 0.85; /* arrotando nuvem verde */
    burpCount++;
    /* arrotão + risadinha da voz real (ou sintetizado): se ele está
       falando, o som espera a frase terminar inteira */
    requestBurpSound(burpCount % 2 === 0 ? "voice" : "sfx");
    var prog = clamp(elapsed / WIN_TIME, 0, 1);
    var mouthX = gosmao.x + gosmaoH() * 0.78;
    var pcx = player ? player.x + player.w / 2 : W * 0.3;
    var baseY = groundY - 46; /* altura das pernas/corpo em pé: força o pulo */
    burps.push({ x: Math.min(mouthX, pcx - 84), y: baseY, baseY: baseY, r: 30,
      vx: clamp(W * 0.37, 335, 515) + rand(-8, 28) + prog * 58,
      wob: rand(0, 6.28), life: 4, passed: false });
    /* arrotos um pouco mais frequentes conforme o tempo passa */
    nextBurpAt = elapsed + rand(4.4, 6.2) - prog * 1.5;
  }
  function doBurp() { startBurpWarn(); }
  function gosmaoH() { return clamp(Math.min(H * 0.40, W * 0.30), 150, 232); }
  function heroH() { return clamp(Math.min(H * 0.25, W * 0.185), 96, 138); }
  function baseW() { return clamp(W * 0.30, 198, 268); }
  function anchorX() { return W * 0.30; } /* herói mais à esquerda: mais visão à frente */
  function moveToward(cur, target, maxDelta) {
    if (cur < target) return Math.min(target, cur + maxDelta);
    return Math.max(target, cur - maxDelta);
  }

  /* Caiu na lama: conta 1 queda no contador 🟤🟤⚪ da partida (nunca
     zera: sabão, chuveirinho e vida não apagam), fica lento/sujo e o
     Gosmão dá um avanço. Na 3ª queda ele agarra NA HORA e leva todas
     as vidas — sem chance de sabonete/base salvar depois. Ficar
     parado dentro da poça não conta de novo; sair e cair de novo,
     conta (com uma folguinha para não contar a borda). */
  function onMudEnter(mud) {
    var p = player;
    if (!mud || p.mudCountCooldown > 0) return;
    p.mudCountCooldown = 1.35;
    mudHits++;
    damageTaken += 1; /* caiu na lama: 1 dano */
    mudLevel = Math.min(3, mudLevel + 1);
    mudDirty = Math.min(3, mudDirty + 1);
    p.muddy = 2.4;
    if (gosmao && !gosmao.waiting) gosmao.x += clamp(W * 0.036, 28, 52); /* avanço dele */
    var pcx = p.x + p.w / 2;
    if (mudLevel === 1) {
      addText(pcx, p.y - 44, "CAIU NA LAMA! " + mudCounterText() + " ELE ACELEROU!", "#e7b36a", 24);
      if (!attack) banner("🟤 CAIU NA LAMA! " + mudCounterText() + "<small>Você ficou lento e ele chegou mais perto! Sabonete 🧼 limpa a sujeira, mas NÃO apaga essa queda da contagem!</small>", 2600);
    } else if (mudLevel === 2) {
      addText(pcx, p.y - 44, "LAMA DE NOVO! " + mudCounterText() + " MUITO PERTO!", "#fdba74", 24);
      if (!attack) banner("⚠️ CUIDADO! " + mudCounterText() + "<small>Mais UMA queda na lama e ele te pega e leva TODAS as vidas! Sabão, chuveirinho e vida NÃO zeram a contagem — pule as poças!</small>", 3000);
      gosmao.pose = 4; gosmao.poseT = 1.1;
      SFX.warn();
    } else {
      addText(pcx, p.y - 48, "3ª LAMA! " + mudCounterText() + " ELE TE PEGOU!", "#fca5a5", 26);
      gosmao.pose = 4; gosmao.poseT = 1.6;
      updateHUD();
      startCatch("lama"); /* 3ª queda: agarra na hora, leva TODAS as vidas */
      return;
    }
    updateHUD();
  }

  /* ================= Atualização ================= */
  function update(dt) {
    time += dt;
    if (state === "winScene") { updateWinScene(dt); return; }
    if (state === "caughtScene") { updateCaughtScene(dt); return; }
    if (state !== "playing") return;
    elapsed += dt;
    /* dificuldade crescente anunciada: ele acelera aos 45s e 75s e
       fica FURIOSO nos últimos 30s (espera o pum acabar para avisar) */
    if (!attack && !shower && diffStage < 3) {
      var diffAt = [45, 75, 90];
      if (elapsed >= diffAt[diffStage]) {
        diffStage++;
        if (diffStage === 1) {
          banner("🔥 ELE ESTÁ ACELERANDO!<small>Arrotos e pum vêm mais vezes — não desperdice sabonetes 🧼 nem chuveirinhos 🚿!</small>", 2600);
          SFX.warn();
        } else if (diffStage === 2) {
          banner("👹 ELE ESTÁ FICANDO FURIOSO!<small>Mais cones, mais lama e ele colado atrás de você. Aguenta firme!</small>", 2600);
          gosmao.pose = 4; gosmao.poseT = 1.2;
          SFX.warn();
        } else {
          banner("😱 ÚLTIMOS 30 SEGUNDOS!<small>O Gosmão está FURIOSO! Corre, pula os arrotos e se esconde do pum — o chuveirão está chegando! 🚿</small>", 3200);
          gosmao.pose = 4; gosmao.poseT = 1.5;
          if (!playVoice(14.4, 2.8)) SFX.warn(); /* arrotão + risada inteiros */
        }
      }
    }
    var p = player;
    var prevHeroCx = p.x + p.w / 2, prevHeroFeet = p.y + p.h;

    /* --- base: dentro dela, sem apertar direção, o herói TRAVA ---
       fica agachado segurando o fôlego, parado no mesmo lugar da base,
       sem deslizar para a esquerda nem ser empurrado pela rolagem.
       Só sai quando o jogador aperta ◀, ▶ ou PULAR de propósito. */
    if (input.left || input.right) p.lastMoveAt = elapsed;
    if (p.baseLock && (input.left || input.right)) p.baseLock = null;
    /* trava se entrou na base de propósito (correndo/pulando e parando
       lá dentro) ou se o peido está vindo; uma base que só passa por
       cima do herói parado fora de ataque não prende ele */
    if (!p.baseLock && p.fall <= 0 && p.ground && !input.left && !input.right &&
        (attack || elapsed - p.lastMoveAt < 1.6)) {
      var baseHere = playerInBase();
      if (baseHere) {
        p.baseLock = baseHere;
        p.lockOffset = p.x - baseHere.x;
        p.vx = 0;
        addText(p.x + p.w / 2, p.y - 44,
          attack ? "SEGURA O FÔLEGO! 😮‍💨" : "ESCONDIDO NA BASE! ⛺ ▶ para sair",
          "#fef08a", 21);
      }
    }

    /* --- lama: caiu na poça, fica lento, sujo e o Gosmão acelera --- */
    if (p.cleanCooldown > 0) p.cleanCooldown -= dt;
    if (p.mudCountCooldown > 0) p.mudCountCooldown -= dt;
    var wasInMud = p.inMud;
    var pcx = p.x + p.w / 2;
    var mudHere = null;
    if (!p.baseLock && !playerInBase() && p.ground && p.y + p.h > groundY - 8) {
      for (var mi = 0; mi < muds.length; mi++) {
        if (pcx > muds[mi].x + 14 && pcx < muds[mi].x + muds[mi].w - 14) { mudHere = muds[mi]; break; }
      }
    }
    p.inMud = !!mudHere;
    if (p.inMud) {
      p.muddy = 2.4;
      if (!wasInMud) {
        SFX.mud();
        p.squash = 0.18;
        burst(pcx, groundY - 4, ["#6b4423", "#8a5a2b", "#4e2f18", "#a9743a"], 20, 185, 12);
        onMudEnter(mudHere);
        if (state !== "playing") return; /* 3ª lama: já foi pego */
      }
      /* lama espirrando nos passos (correndo ou aquecendo no lugar) */
      p.mudStepT -= dt;
      if (p.mudStepT <= 0) {
        p.mudStepT = (input.left || input.right) ? 0.24 : 0.42;
        if (input.left || input.right) SFX.mudStep();
        burst(pcx, groundY - 3, ["#6b4423", "#8a5a2b"], 6, 115, 9);
      }
    } else if (mudDirty > 0) {
      p.muddy = Math.max(p.muddy, 1.6); /* sujo até limpar com sabonete */
      if (p.ground && Math.random() < dt * 5) {
        particles.push({ x: pcx + rand(-16, 16), y: p.y + p.h - rand(6, 30),
          vx: rand(-12, 12), vy: rand(30, 80), life: 0.4, maxLife: 0.4,
          size: rand(5, 9), color: "#6b4423", shape: "circ", rot: 0, vr: 0, grav: 520 });
      }
    } else if (p.muddy > 0) {
      p.muddy = Math.max(0, p.muddy - dt);
    }

    /* --- movimento SÓ com comando ---
       Segurando ▶: corre de verdade, pernas no ritmo da velocidade e o
       circuito rola. Soltou: ele para de se deslocar e o circuito para
       junto, mas as pernas continuam correndo NO LUGAR, aquecendo —
       nunca desliza com as pernas paradas. Na base: agachado. */
    var commandDir = (input.right && !input.left) ? 1 : (input.left && !input.right) ? -1 : 0;
    if (commandDir !== 0) p.face = commandDir;
    var dirtyFactor = 1 - mudDirty * 0.13; /* sujo = mais lento (limpar ajuda; a contagem fica) */
    var forwardSpeed = (392 + Math.min(96, elapsed * 0.8)) * dirtyFactor * (p.inMud ? 0.43 : 1);
    var backwardSpeed = 338 * dirtyFactor * (p.inMud ? 0.46 : 1);
    var scrollAllowed = !p.baseLock && p.fall <= 0 && p.deadT <= 0 &&
      !(attack && attack.phase !== "warn") && !(shower && shower.x <= W * 0.72);
    var vxTarget = 0, scrollTarget = 0;
    if (p.baseLock || p.fall > 0 || p.deadT > 0) {
      vxTarget = 0; scrollTarget = 0;
    } else if (commandDir > 0) {
      if (scrollAllowed) {
        /* perto da âncora, a corrida vira rolagem do circuito;
           longe dela, ele corre pela tela até voltar para a âncora */
        vxTarget = clamp((anchorX() - p.x) * 2.4, -150, forwardSpeed * 0.82);
        scrollTarget = forwardSpeed - vxTarget;
      } else {
        vxTarget = forwardSpeed * 0.94; /* nuvem/chuveiro: corre pela tela */
        scrollTarget = 0;
      }
    } else if (commandDir < 0) {
      vxTarget = -backwardSpeed;
      scrollTarget = 0;
    }
    if (!p.ground && commandDir === 0 && p.fall <= 0 && !p.baseLock) {
      /* no ar sem comando: mantém o embalo do pulo, sem deslizar no chão */
      p.vx *= Math.pow(0.72, dt);
      scrollSpeed *= Math.pow(0.6, dt);
    } else {
      var vxRate = (vxTarget === 0 ? 3600 : p.ground ? 2500 : 1650) * (p.inMud ? 0.62 : 1);
      var scrollRate = scrollTarget === 0 ? 3300 : 1750;
      p.vx = moveToward(p.vx, vxTarget, vxRate * dt);
      scrollSpeed = moveToward(scrollSpeed, scrollTarget, scrollRate * dt);
      if (p.baseLock) { p.vx = 0; scrollSpeed = 0; }
    }
    scroll = scrollSpeed * dt;
    worldX += scroll;
    if (scroll > 0) { distance += scroll / 46; }
    var groundSpeed = p.vx + scrollSpeed; /* velocidade dele em relação ao chão */

    /* --- jogador --- */
    if (p.baseLock) {
      /* travado na base: posição fixa, agachado segurando o fôlego */
      p.x = p.baseLock.x + p.lockOffset;
      p.y = groundY - p.h;
      p.vx = 0; p.vy = 0; p.ground = true; p.face = 1;
    } else {
      p.x += p.vx * dt;
      var minX = gosmao.x + gosmaoH() * 0.50;
      if (p.x < minX) { p.x = minX; if (p.vx < 0) p.vx = 0; }
      if (p.x > W - p.w - 8) {
        p.x = W - p.w - 8;
        if (p.vx > 0) {
          if (scrollAllowed && commandDir > 0) scrollSpeed += p.vx; /* vira rolagem */
          p.vx = 0;
        }
      }
    }
    p.vy += 1950 * dt;
    /* controle para baixo no ar: desce mais rápido (o jogo não tem
       movimento para baixo no chão; na base ele já fica agachado) */
    if (input.down && !p.ground && !p.baseLock && p.vy > -160) {
      p.vy = Math.min(1450, p.vy + 2200 * dt);
    }
    var prevFeet = p.y + p.h;
    p.y += p.vy * dt;
    var wasGround = p.ground;
    p.ground = false;
    /* plataformas (só por cima) */
    if (p.vy >= 0) {
      for (var i = 0; i < platforms.length; i++) {
        var pl = platforms[i], feet = p.y + p.h;
        if (p.x + p.w > pl.x + 4 && p.x < pl.x + pl.w - 4 &&
            prevFeet <= pl.y + 12 && feet >= pl.y) {
          p.y = pl.y - p.h; p.vy = 0; p.ground = true;
        }
      }
    }
    if (p.y + p.h >= groundY) { p.y = groundY - p.h; p.vy = 0; p.ground = true; }
    if (p.ground && !wasGround) {
      p.landTimer = 0.16;
      p.landFlip = p.flip > 0 || p.flipDone;
      p.jumps = 0; p.flip = 0; p.flipDone = false; p.squash = 0.15;
      burst(p.x + p.w / 2, p.y + p.h, ["#ffffff"], 5, 70, 6);
    }
    if (p.ground) {
      p.jumps = 0;
      /* corrida natural (folha de 6 quadros, braços balançando em
         oposição às pernas): com comando, no ritmo da velocidade real;
         sem comando, corrida no lugar (aquecimento), com a posição
         fixa e o circuito parado — nada de deslizar nem braço parado */
      if (!p.baseLock && p.fall <= 0) {
        var legSpeed = Math.abs(p.vx + scrollSpeed);
        var legRate;
        if (commandDir !== 0) legRate = clamp(8.2 + legSpeed / 34, 11, 15.8);
        else if (legSpeed > 28) legRate = 6 + legSpeed / 38; /* freando */
        else legRate = 8.4; /* aquecendo no mesmo lugar */
        p.runPhase += dt * legRate * (p.inMud ? 0.68 : 1);
      }
    }
    if (p.fall > 0) {
      var fallBefore = p.fall;
      p.fall = Math.max(0, p.fall - dt);
      if (!p.fallThud && fallBefore > 0.97 && p.fall <= 0.97) {
        /* bateu de cara no chão: poeira, estrelinhas e o baque */
        p.fallThud = true;
        SFX.faceplant();
        p.squash = 0.22;
        burst(p.x + p.w / 2 + p.fallFace * 44, groundY - 8,
          ["#fef08a", "#ffffff", "#facc15"], 16, 170, 11);
        addText(p.x + p.w / 2 + p.fallFace * 40, groundY - 92, "⭐💫⭐", "#fef08a", 24);
      }
    }
    if (p.deadT > 0) {
      p.deadT -= dt;
      if (p.deadT <= 0 && state === "playing") { endGame(false); return; }
    }
    if (p.landTimer > 0) p.landTimer -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.cough > 0) p.cough -= dt;
    p.squash *= Math.pow(0.001, dt);
    if (p.flip > 0) {
      p.flip += dt / 0.66; /* ritmo natural da cambalhota desenhada */
      if (p.flip >= 1) { p.flip = 0; p.flipDone = true; }
    }
    /* --- Gosmão: perseguição de verdade ---
       Ele corre SEMPRE atrás do herói. Herói correndo para a frente:
       ele acompanha mantendo a distância (sujo de lama, vai ganhando).
       Herói parado aquecendo no lugar, caído ou atolado: ele continua
       correndo e se aproximando — ficar parado é perigoso!
       Ele SÓ para de correr quando o herói entra numa base: aí espera
       lá fora, rondando devagar e rindo, sem pegar o herói escondido.
       Saiu da base, ele volta a perseguir. Se alcançar o herói fora
       da base, agarra e leva TODAS as vidas. Para afastar ele, o
       herói coleta sabonetes e chuveirinhos (ver collect()). */
    var ghNow = gosmaoH();
    var baseNow = playerInBase();
    var inBaseNow = !!baseNow;
    var gosmaoBaselineX = -ghNow * 0.16;
    var gapNow = p.x - (gosmao.x + ghNow * 0.56); /* distância até a garra dele */
    var baselineGap = Math.max(80, anchorX() - (gosmaoBaselineX + ghNow * 0.56));
    var prog = clamp(elapsed / WIN_TIME, 0, 1);
    var fury = clamp((elapsed - 90) / 30, 0, 1); /* últimos 30s: furioso */
    var idleRate = clamp(W * 0.052, 34, 74) * (1 + prog * 0.18 + fury * 0.12);
    /* --- PRESSÃO: parou de andar, ele ACELERA ---
       Sem comando para a frente e fora da base, idleTime cresce e o
       avanço dele é multiplicado: ~1,6x com 1s parado, ~2,4x com 2s,
       até ~3,8x — a distância fecha rápido e o jogador sente ele
       chegando. Correndo para a frente ele TAMBÉM fecha a distância
       devagar (mais rápido conforme o tempo passa e furioso no fim):
       sabonete/chuveirinho e base viram necessidade para respirar,
       mas jogando bem dá para sobreviver os 2 minutos.
       Dentro da base ele continua parando/rondando como antes. */
    if (inBaseNow) { idleTime = 0; idleWarnStage = 0; }
    else if (commandDir > 0 && p.fall <= 0 && p.deadT <= 0) {
      idleTime = Math.max(0, idleTime - dt * 3.2);
      if (idleTime < 0.35) idleWarnStage = 0;
    } else {
      idleTime += dt * (commandDir < 0 ? 0.55 : 1);
    }
    pressureMul = 1 + Math.min(2.8, Math.max(0, idleTime - 0.18) * 0.78);
    var closing; /* quanto a distância encolhe por segundo */
    if (inBaseNow) {
      closing = 0;
    } else if (p.fall > 0 || p.deadT > 0) {
      closing = (idleRate * 0.82 + mudDirty * 13) * (1 + (pressureMul - 1) * 0.45); /* caído: ele chega */
    } else if (mudLevel >= 3) {
      /* 3 quedas na lama: vem agarrar; correndo bem atrasa, parado pega rápido */
      closing = clamp(W * 0.062, 48, 88) * (1 + fury * 0.12);
      if (commandDir > 0) closing *= 0.88;
      else closing *= 1.12 + (pressureMul - 1) * 0.8;
      if (p.inMud) closing *= 1.2;
    } else if (commandDir > 0) {
      if (p.inMud) closing = idleRate * 0.88 + mudDirty * 14 + prog * 4; /* atolado correndo */
      else if (gapNow > baselineGap + 8) closing = 8 + prog * 6 + fury * 3; /* alívio do sabonete dura pouco */
      else if (mudDirty > 0) closing = mudDirty * clamp(W * 0.016, 12, 21) + prog * 4.5; /* sujo: ele ganha */
      else if (gapNow < baselineGap - 26) closing = 0.9 + prog * 3.4 + fury * 1.8; /* colado: fecha devagar, sem folga */
      else closing = 2.4 + prog * 7.2 + fury * 4.2; /* limpo e correndo: ele fecha mesmo assim */
      /* correr bem segura ele por um tempo, mas a distância encolhe:
         coletar sabonete/chuveirinho e usar a base é o respiro */
    } else if (commandDir < 0) {
      closing = (idleRate * 0.95 + mudDirty * 15) * (1 + (pressureMul - 1) * 0.68);
    } else {
      /* parado aquecendo no lugar (ou no ar sem comando): ele ACELERA! */
      closing = (idleRate + mudDirty * 15) * pressureMul;
      if (!p.ground) closing *= 0.66;
      if (p.inMud) closing *= 1.25; /* atolado parado: chega mais rápido */
      if (elapsed < 2.5 && mudDirty === 0) closing *= 0.45; /* folga para começar */
    }
    /* sinais de pressão enquanto está parado: avisos, risada, batida */
    if (!inBaseNow && commandDir <= 0 && elapsed >= 3) {
      var idleWarnAt = [0, 0.45, 1.15, 2.0];
      while (idleWarnStage < 3 && idleTime >= idleWarnAt[idleWarnStage + 1]) {
        idleWarnStage++;
        if (idleWarnStage === 1) {
          addText(p.x + p.w / 2, p.y - 62, "👹 ELE ESTÁ CHEGANDO! CORRE!", "#fde68a", 25);
          SFX.heartbeat();
        } else if (idleWarnStage === 2) {
          addText(p.x + p.w / 2, p.y - 62, "⚠️ PARADO NÃO! ELE ACELEROU!", "#fed7aa", 26);
          gosmao.pose = 4; gosmao.poseT = 1.0; /* rindo enquanto acelera */
          SFX.warn();
        } else {
          addText(p.x + p.w / 2, p.y - 62, "😱 CORREEE! ELE VAI TE PEGAR!", "#fecaca", 27);
          gosmao.pose = 4; gosmao.poseT = 1.1;
          playVoice(14.4, 2.8); /* arrotão + risada da voz real, sem nada por cima */
        }
      }
      /* pisadas dele cada vez mais rápidas + poeira nos pés */
      stompT -= dt * pressureMul;
      if (stompT <= 0 && idleTime > 0.45) {
        stompT = 0.42;
        SFX.stomp();
        burst(gosmao.x + ghNow * 0.42, groundY - 2,
          ["#a3e635", "#65a30d", "#ffffff"], 7, 120, 9);
      }
    }
    /* ataque do pum: ele PARA de perseguir para virar o bumbum,
       fica plantado peidando a nuvem inteira e vira de volta no
       fade — só depois do pum ele volta a perseguir */
    var fartStop = attack && (attack.phase === "cloud" ||
      attack.phase === "fade" ||
      (attack.phase === "warn" && attack.t <= ATTACK_TURN_DUR));
    if (fartStop) {
      if (inBaseNow && !gosmao.waiting) {
        gosmao.waiting = true;
        gosmao.waitX = Math.min(gosmao.x, baseNow.x - ghNow * 0.62);
        gosmao.laughT = 0;
      } else if (!inBaseNow) gosmao.waiting = false;
      gosmao.pose = attack.phase === "warn" ? 4 : 6; /* virando rindo -> peidando */
      gosmao.poseT = 0.5; /* renovado a cada quadro enquanto dura o pum */
      /* x e runPhase parados: plantado no lugar, sem correr */
    } else if (baseExitT > 0 && (baseNow || playerOverBase())) {
      /* o pum já passou e o herói demorou: ele vem ENTRANDO na base */
      gosmao.waiting = false;
      var creep = 1 - clamp(baseExitT / BASE_EXIT_TIME, 0, 1);
      var creepX = (baseNow || playerOverBase()).x - ghNow * (0.62 - creep * 0.34);
      gosmao.x = moveToward(gosmao.x, creepX, (75 + creep * 150) * dt);
      gosmao.runPhase += dt * (8 + creep * 6.5);
      if (gosmao.poseT <= 0) { gosmao.pose = 4; gosmao.poseT = 0.7; }
    } else if (inBaseNow) {
      /* entrou na base: ele para de correr na hora e espera lá fora,
         rondando devagar no mesmo lugar e rindo do herói escondido */
      if (!gosmao.waiting) {
        gosmao.waiting = true;
        gosmao.waitX = Math.min(gosmao.x, baseNow.x - ghNow * 0.62);
        gosmao.laughT = 0;
        addText(gosmao.x + ghNow * 0.52, groundY - ghNow - 26,
          "⛺ ELE PAROU LÁ FORA!", "#fef08a", 22);
      }
      var paceX = gosmao.waitX + Math.sin(time * 1.7) * 9;
      gosmao.x = moveToward(gosmao.x, paceX, 95 * dt); /* ronda, sem correr */
      gosmao.laughT -= dt;
      if (!attack && gosmao.poseT <= 0 && gosmao.laughT <= 0) {
        gosmao.pose = 4; gosmao.poseT = 1.15; gosmao.laughT = 2.3; /* rindo lá fora */
      }
    } else {
      gosmao.waiting = false;
      var gosmaoVx;
      if (commandDir > 0 && p.fall <= 0 && p.deadT <= 0) {
        /* acompanha o herói na tela mantendo/ganhando a distância */
        gosmaoVx = p.vx + closing;
      } else {
        /* herói parado, caído ou vindo para trás: ele avança para a direita */
        gosmaoVx = closing;
      }
      gosmao.x += gosmaoVx * dt;
      gosmao.x = clamp(gosmao.x, gosmaoBaselineX - 44, p.x - ghNow * 0.56 + 12);
      gosmao.runPhase += dt * (9.2 + prog * 2.2 + fury * 2.4 + mudDirty * 2.1 +
        (closing > 24 ? 1.8 : 0) +
        (commandDir <= 0 ? (pressureMul - 1) * 4.6 : 0)); /* pernas acelerando */
      if (gosmao.poseT <= 0 && Math.random() < dt * (0.16 + prog * 0.14 + mudDirty * 0.14) && !attack) {
        gosmao.pose = 4; gosmao.poseT = 0.9;
      }
    }
    if (gosmao.poseT > 0) { gosmao.poseT -= dt; if (gosmao.poseT <= 0) gosmao.pose = 0; }

    /* avisos conforme ele se aproxima (parado, lama, queda...) */
    gapNow = p.x - (gosmao.x + ghNow * 0.56);
    chaseRatio = clamp((baselineGap - gapNow) / baselineGap, 0, 1);
    if (!inBaseNow) {
      var warnAt = [0, 0.38, 0.68, 0.86];
      while (chaseWarnStage > 0 && chaseRatio < warnAt[chaseWarnStage] - 0.07) chaseWarnStage--;
      while (chaseWarnStage < 3 && chaseRatio >= warnAt[chaseWarnStage + 1]) {
        chaseWarnStage++;
        if (chaseWarnStage === 1) {
          addText(p.x + p.w / 2, p.y - 56, "👹 ELE ESTÁ CHEGANDO! CORRA!", "#fde68a", 23);
        } else if (chaseWarnStage === 2) {
          addText(p.x + p.w / 2, p.y - 56, "⚠️ ELE ESTÁ MUITO PERTO!", "#fed7aa", 24);
          SFX.warn();
        } else {
          addText(p.x + p.w / 2, p.y - 56, "😱 ELE VAI TE PEGAR! CORRA!", "#fecaca", 25);
          gosmao.pose = 4; gosmao.poseT = 1.0;
          SFX.warn();
        }
      }
    }

    /* alcançou o herói fora da base? Agarra e leva TODAS as vidas.
       (Numa plataforma alta ele não alcança: espera embaixo.) */
    if (!inBaseNow && p.deadT <= 0 && gapNow <= -4 &&
        p.y + p.h > groundY - ghNow * 0.74) {
      startCatch(mudLevel >= 3 ? "lama" : "alcancou");
      return;
    }

    /* --- cenário anda --- */
    function moveArr(arr, extra) {
      for (var j = arr.length - 1; j >= 0; j--) {
        arr[j].px = arr[j].x; /* posição anterior: coleta varrida */
        arr[j].x -= scroll + (extra || 0);
        if (arr[j].x < -320) arr.splice(j, 1);
      }
    }
    moveArr(platforms); moveArr(bases); moveArr(items); moveArr(cones); moveArr(muds);
    cones.forEach(function (cn) { if (cn.knocked && cn.knockT < 1) cn.knockT = Math.min(1, cn.knockT + dt * 3.2); });
    if (shower && scrollSpeed > 0) shower.x -= scroll;

    /* --- geradores: só nascem coisas novas correndo para a frente;
       parado aquecendo no lugar, o circuito não anda nem empilha --- */
    var spawnDt = dt * clamp(scrollSpeed / 330, 0, 1);
    if (!shower) {
      spawn.platform -= spawnDt;
      if (spawn.platform <= 0) {
        spawn.platform = rand(2.3, 3.5);
        var py = groundY - (Math.random() < 0.55 ? rand(114, 140) : rand(214, 240));
        var pw = rand(168, 262);
        platforms.push({ x: W + 60, y: py, w: pw, color: Math.floor(rand(0, 5)) });
        if (Math.random() < 0.52) spawnItemRow(W + 60 + pw / 2, py - 40);
      }
      spawn.item -= spawnDt;
      if (spawn.item <= 0) { spawn.item = rand(2.6, 3.9); spawnItemRow(W + 80, groundY - rand(54, 92)); }
      spawn.cone -= spawnDt;
      if (spawn.cone <= 0) {
        if (obstacleAhead(W + 60, 70)) spawn.cone = 0.7;
        else {
          spawn.cone = rand(4.0, 5.8) - prog * 0.9;
          cones.push({ x: W + 60, hit: false, knocked: false, knockT: 0 });
        }
      }
      spawn.mud -= spawnDt;
      if (spawn.mud <= 0) {
        var mudW = rand(235, 330);
        if ((attack && attack.phase === "cloud") || obstacleAhead(W + 90, mudW)) spawn.mud = 0.8;
        else {
          spawn.mud = rand(5.9, 8.5) - prog * 1.3;
          muds.push({ x: W + 90, w: mudW, seed: rand(0, 100), id: ++mudSeq });
        }
      }
      spawn.base -= spawnDt;
      if (spawn.base <= 0) {
        if (obstacleAhead(W + 80, baseW())) spawn.base = 0.8;
        else {
          spawn.base = rand(16, 20.5) - prog * 1.5; /* base bem longe da outra */
          bases.push({ x: W + 80, w: baseW(), color: Math.floor(rand(0, 4)) });
        }
      }
    }

    /* --- coletáveis: área GENEROSA ao redor do herói DESENHADO ---
       O corpo físico tem 54px, mas Kal-El/Miah são desenhados com
       heroH() (~96-138px): o círculo antigo de 60px no centro físico
       deixava sabonete/coração alto passar pela cabeça da Miah sem
       computar. Agora a coleta é a distância até o corpo desenhado
       inteiro (pés até a cabeça), com folga larga dos lados, varrida
       entre a posição anterior e a atual do item e do herói (não
       depende de frame/posição exata) e com um ímãzinho: item que
       chega perto voa para o herói. Funciona correndo, pulando,
       caindo e aquecendo no lugar, para os dois heróis. */
    var heroCxNow = p.x + p.w / 2, heroFeetNow = p.y + p.h;
    var bodyH = heroH();
    function distToBody(ix, iy, cx, feet) {
      var topY = feet - bodyH * 0.92, botY = feet - 6;
      var nearY = clamp(iy, topY, botY);
      var ddx = ix - cx, ddy = iy - nearY;
      return Math.sqrt(ddx * ddx + ddy * ddy);
    }
    for (var k = items.length - 1; k >= 0; k--) {
      var it = items[k];
      var bobIt = Math.sin(time * 3.4 + (it.ph || 0)) * 5; /* mesmo balanço do desenho */
      var iyNow = it.y + bobIt;
      var dNow = distToBody(it.x, iyNow, heroCxNow, heroFeetNow);
      /* ímã: perto do herói, o item voa para ele (e computa na hora) */
      if (dNow < 138 && p.fall <= 0 && iyNow > heroFeetNow - bodyH - 64) {
        var pull = 560 * dt;
        var tx = heroCxNow, ty = heroFeetNow - bodyH * 0.52;
        var mdx = tx - it.x, mdy = ty - it.y;
        var md = Math.sqrt(mdx * mdx + mdy * mdy) || 1;
        var step = Math.min(md, pull);
        it.x += mdx / md * step; it.y += mdy / md * step;
        iyNow = it.y + bobIt;
        dNow = distToBody(it.x, iyNow, heroCxNow, heroFeetNow);
      }
      var got = dNow < 76;
      if (!got && it.px !== undefined) {
        /* varredura: item e herói se cruzaram entre um frame e outro? */
        for (var sw = 1; sw <= 3 && !got; sw++) {
          var f = sw / 4;
          var sx = it.px + (it.x - it.px) * f;
          var scx = prevHeroCx + (heroCxNow - prevHeroCx) * f;
          var sfeet = prevHeroFeet + (heroFeetNow - prevHeroFeet) * f;
          if (distToBody(sx, iyNow, scx, sfeet) < 76) got = true;
        }
      }
      if (got) {
        collect(it);
        items.splice(k, 1);
      }
    }
    /* --- cones: tropeçou, caiu de cara e perdeu vida --- */
    for (var c = 0; c < cones.length; c++) {
      var cone = cones[c];
      if (!cone.hit && !p.baseLock && p.fall <= 0 && p.ground &&
          Math.abs((p.x + p.w / 2) - cone.x) < 31 && p.y + p.h > groundY - 8) {
        tripOnCone(cone);
      }
    }
    /* --- arrotos-projétil baixos: no chão acerta, pulando passa ---
       A nuvem viaja na altura das pernas/corpo do herói em pé. A
       colisão é com o corpo desenhado (pés até quase a cabeça): em pé
       ou correndo no chão ela encosta; com os pés bem acima dela
       (pulo na hora certa) ela passa por baixo sem acertar. Dentro
       de uma base, a base protege e a nuvem se desfaz nela. */
    for (var bIdx = burps.length - 1; bIdx >= 0; bIdx--) {
      var bp = burps[bIdx];
      bp.x += bp.vx * dt; bp.wob += dt * 7; bp.life -= dt;
      bp.y = bp.baseY + Math.sin(bp.wob) * 5; /* ondula pouquinho, sem subir */
      if (bp.life <= 0 || bp.x > W + 80) { burps.splice(bIdx, 1); continue; }
      var heroCx = p.x + p.w / 2, feetY = p.y + p.h;
      var bodyTop = feetY - heroH() * 0.88;
      var nearX = clamp(bp.x, heroCx - 24, heroCx + 24);
      var nearY = clamp(bp.y, bodyTop, feetY);
      var ex = (bp.x - nearX) / (bp.r * 1.05), ey = (bp.y - nearY) / (bp.r * 0.82);
      if (ex * ex + ey * ey < 1) {
        if (playerInBase()) {
          addText(heroCx, p.y - 44, "A BASE TE PROTEGEU DO ARROTO! ⛺", "#fef08a", 22);
          burst(bp.x, bp.y, ["#84cc16", "#a3e635", "#ffffff"], 14, 150, 10);
          burps.splice(bIdx, 1);
        } else if (hurt("arroto", 1)) {
          burps.splice(bIdx, 1);
        } else if (p.invuln > 0) {
          burps.splice(bIdx, 1);
        }
        continue;
      }
      if (!bp.passed && bp.x > heroCx + 46) {
        bp.passed = true;
        if (!playerInBase() && feetY < groundY - 55 && p.fall <= 0) {
          addText(heroCx, p.y - 36, "DESVIOU DO ARROTO! ⬆ Sem dano!", "#d9f99d", 22);
        }
      }
    }

    /* --- ataque do peido --- */
    preSpawnBase(scrollSpeed);
    /* sem pum colado no fim: aviso (3,55s) + trecho inteiro (7s)
       precisam caber antes do chuveirão, para nada cortar o pum */
    if (!shower && !attack && elapsed >= nextAttackAt &&
        elapsed <= WIN_TIME - 11) startWarning();
    if (attack) {
      if (attack.phase === "warn") {
        attack.t -= dt;
        if (attack.t <= ATTACK_TURN_DUR && !attack.turnWarned) {
          attack.turnWarned = true;
          addText(clamp(gosmao.x + gosmaoH() * 0.52, 130, W - 130),
            groundY - gosmaoH() - 34, "😱 ELE VIROU O BUMBUM!", "#fef08a", 26);
          if (!voiceSpeaking()) SFX.squeak(); /* sem nada por cima da frase */
        }
        if (attack.t <= 0) startCloud();
      } else if (attack.phase === "cloud") {
        attack.t += dt;
        attack.front += (W + 330) / (attack.cloudDur || 5.85) * dt;
        var inBase = !!playerInBase();
        var cxp = p.x + p.w / 2;
        updatePumSound(attack.front, cxp); /* pum soando até a nuvem passar */
        if (attack.front >= cxp && !attack.hitDone && !attack.safe) {
          if (inBase) attack.safe = true;
          else { attack.hitDone = true; hurt("peido", 2); }
        }
        if (attack.safe && !inBase && !attack.hitDone && attack.front < W + 60) {
          attack.hitDone = true; attack.safe = false;
          hurt("peido", 2);
          addText(cxp, p.y - 64, "SAIU ANTES DA HORA!", "#fca5a5", 22);
        }
        /* barra de fôlego */
        var breathEl = el("breath");
        if (inBase && attack.front > cxp - 240) {
          if (!breathEl.classList.contains("on")) breathEl.classList.add("on");
          attack.breath = Math.max(0.04, attack.breath - dt / (6.4 - prog * 0.6));
          var breathPct = Math.round(attack.breath * 100);
          if (hudCache.breathBar !== breathPct) {
            hudCache.breathBar = breathPct;
            el("breathBar").style.width = breathPct + "%";
          }
          var breathLow = attack.breath < 0.3;
          if (hudCache.breathLow !== breathLow) {
            hudCache.breathLow = breathLow;
            el("breathBar").style.background = breathLow
              ? "linear-gradient(90deg,#f97316,#facc15)"
              : "linear-gradient(90deg,#22d3ee,#a5f3fc)";
          }
        } else if (breathEl.classList.contains("on")) breathEl.classList.remove("on");
        if (attack.front > W + 190) { attack.phase = "fade"; attack.t = 0; }
      } else if (attack.phase === "fade") {
        attack.t += dt;
        el("breath").classList.remove("on");
        /* a nuvem se dissipa enquanto o trecho do pum termina:
           volume abaixa de leve, junto com o fade do arquivo */
        var fadeDur = attack.fadeDur || 1.15;
        if (pumActive && !muted) {
          pumAudio.volume = Math.max(0.18,
            0.74 * (1 - 0.72 * clamp(attack.t / fadeDur, 0, 1)));
        }
        if (attack.t > fadeDur) finishCloud();
      }
    }

    /* --- depois do pum: demorou na base, ele entra e pega ---
       A contagem vale enquanto o herói estiver escondido depois que
       a nuvem passou (saiu e voltou a se esconder, conta de novo).
       Zerou: o Gosmão entra na base, agarra e leva TODAS as vidas. */
    var exitEl = el("baseExit");
    if (!attack && baseExitArmed && playerOverBase() && p.deadT <= 0) {
      if (baseExitT <= 0) {
        baseExitT = BASE_EXIT_TIME; baseExitStage = 3;
        addText(p.x + p.w / 2, p.y - 58, "⏰ SAI DA BASE! 3", "#fecaca", 27);
        SFX.tick();
      }
      baseExitT -= dt;
      var exitSecs = Math.ceil(baseExitT);
      if (exitSecs < baseExitStage && exitSecs >= 1) {
        baseExitStage = exitSecs;
        addText(p.x + p.w / 2, p.y - 58,
          exitSecs === 1 ? "😱 SAI! ELE VAI ENTRAR!" : "⏰ SAI DA BASE! " + exitSecs,
          exitSecs === 1 ? "#fca5a5" : "#fecaca", 27);
        SFX.tick();
        if (exitSecs === 1) SFX.heartbeat();
      }
      if (!exitEl.classList.contains("on")) exitEl.classList.add("on");
      setHudText("baseExitLabel", "⏰ SAI DA BASE! " + Math.max(1, exitSecs));
      var exitPct = Math.round(clamp(baseExitT / BASE_EXIT_TIME * 100, 0, 100));
      if (hudCache.baseExitBar !== exitPct) {
        hudCache.baseExitBar = exitPct;
        el("baseExitBar").style.width = exitPct + "%";
      }
      if (baseExitT <= 0) {
        exitEl.classList.remove("on");
        startCatch("base"); /* entrou na base e agarrou: todas as vidas */
        return;
      }
    } else {
      if (baseExitT > 0 && !playerOverBase()) {
        addText(p.x + p.w / 2, p.y - 52, "🏃 SAIU A TEMPO!", "#d9f99d", 23);
        SFX.collect();
      }
      baseExitT = 0; baseExitStage = 0;
      exitEl.classList.remove("on");
    }

    /* --- arrotos periódicos: aviso curto, depois a nuvem baixa --- */
    if (burpWarnT > 0) {
      if (attack || shower) {
        burpWarnT = 0; /* o pum/chuveirão interrompe o arroto */
        nextBurpAt = elapsed + rand(3.0, 4.6);
      } else {
        burpWarnT -= dt;
        if (burpWarnT <= 0) launchBurp();
      }
    } else if (!shower && !attack && elapsed >= nextBurpAt) {
      startBurpWarn();
    }

    /* --- chuveiro gigante da vitória --- */
    if (!shower && elapsed >= WIN_TIME) {
      shower = { x: W + 160 };
      banner("🚿 O CHUVEIRO GIGANTE APARECEU!<small>Corre até ele para dar banho no Gosmão!</small>", 3400);
      SFX.showerItem();
    }
    if (shower) {
      if (p.x + p.w / 2 > shower.x - 66) {
        startWinScene(); /* cena do banho antes do painel de vitória */
        return;
      }
    }

    /* partículas e textos */
    for (var q = particles.length - 1; q >= 0; q--) {
      var pt = particles[q];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vy += pt.grav * dt; pt.rot += pt.vr * dt;
      if (pt.life <= 0) particles.splice(q, 1);
    }
    for (var s = texts.length - 1; s >= 0; s--) {
      texts[s].life -= dt; texts[s].y -= 44 * dt;
      if (texts[s].life <= 0) texts.splice(s, 1);
    }
    updateHUD();
  }
  function playerInBaseAhead(x) {
    return bases.some(function (b) { return x > b.x - 40 && x < b.x + b.w + 40; });
  }
  /* o trecho [x, x+w] que vai nascer encosta em base, cone ou lama?
     (para nunca nascer cone/lama dentro de base, nem um em cima do outro) */
  function obstacleAhead(x, w) {
    var hit = function (ox, ow) { return x < ox + ow + 46 && x + w > ox - 46; };
    return bases.some(function (b) { return hit(b.x, b.w); }) ||
      cones.some(function (c) { return hit(c.x - 34, 68); }) ||
      muds.some(function (m) { return hit(m.x, m.w); });
  }
  function spawnItemRow(cx, cy) {
    var roll = Math.random();
    if (roll < 0.07) { items.push({ x: cx, y: cy, type: "heart", ph: rand(0, 6) }); return; }
    if (roll < 0.19) { items.push({ x: cx, y: cy, type: "shower", ph: rand(0, 6) }); return; }
    var n = 2 + Math.floor(rand(0, 3));
    for (var i = 0; i < n; i++) {
      items.push({ x: cx + (i - (n - 1) / 2) * 56,
        y: cy - Math.sin(i / (n - 1) * Math.PI) * 26, type: "soap", ph: rand(0, 6) });
    }
  }
  /* Para afastar o Gosmão, o herói coleta sabonetes e chuveirinhos —
     alívio, não salvação da contagem: sabonete empurra ele só um
     pouquinho e limpa 1 nível de SUJEIRA; chuveirinho empurra
     moderadamente e limpa toda a sujeira; coração dá +1 vida. NENHUM
     deles mexe em mudLevel: as quedas da lama contam a partida
     inteira e a 3ª perde, mesmo limpo e com vida sobrando. */
  function collect(it) {
    var p = player;
    /* anel de comemoração no ponto da coleta: computou, na hora! */
    burst(it.x, it.y,
      it.type === "heart" ? ["#fda4af", "#fb7185", "#ffffff"]
        : ["#bae6fd", "#ffffff", "#fbcfe8", "#7dd3fc"],
      18, 200, 11);
    if (it.type === "soap") {
      SFX.collect();
      pushGosmaoBack(clamp(W * 0.011, 8, 14));
      if (mudDirty > 0 && p.cleanCooldown <= 0) {
        mudDirty--;
        p.cleanCooldown = 0.9;
        if (mudDirty === 0) p.muddy = Math.min(p.muddy, 0.7);
        addText(p.x + p.w / 2, p.y - 42,
          "🧼 Sabonete! Limpou a sujeira e ele recuou — mas a contagem fica " +
          mudCounterText() + "!", "#bae6fd", 23);
        burst(p.x + p.w / 2, p.y + 24, ["#bae6fd", "#ffffff", "#fbcfe8"], 24, 210, 11);
      } else {
        addText(it.x, it.y - 26, "🧼 Sabonete! Ele recuou um pouquinho!", "#bae6fd", 21);
        burst(it.x, it.y, ["#bae6fd", "#ffffff", "#fbcfe8"], 12, 150, 9);
      }
    } else if (it.type === "shower") {
      SFX.showerItem();
      pushGosmaoBack(clamp(W * 0.038, 30, 56));
      if (mudDirty > 0) {
        mudDirty = 0; p.muddy = Math.min(p.muddy, 0.7);
        addText(p.x + p.w / 2, p.y - 42,
          "🚿 Chuveirinho! Limpou toda a sujeira e ele recuou — mas a contagem fica " +
          mudCounterText() + "!", "#a5f3fc", 23);
        burst(p.x + p.w / 2, p.y + 24, ["#7dd3fc", "#ffffff", "#38bdf8"], 28, 230, 11);
      } else {
        addText(it.x, it.y - 28, "🚿 Chuveirinho! Ele recuou, mas já volta!", "#a5f3fc", 22);
        burst(it.x, it.y, ["#7dd3fc", "#ffffff", "#38bdf8"], 18, 190, 9);
      }
    } else { /* coração */
      if (lives < 9) {
        lives++; SFX.heart();
        addText(p.x + p.w / 2, p.y - 36, "+1 VIDA! ❤️" + (mudLevel > 0 ? " (a lama continua " + mudCounterText() + ")" : ""), "#fda4af", 26);
      } else {
        SFX.heart();
        addText(p.x + p.w / 2, p.y - 36, "❤️ VIDAS NO MÁXIMO! (9)", "#fda4af", 24);
      }
      burst(it.x, it.y, ["#fda4af", "#fb7185", "#ffffff"], 16, 170, 10);
    }
    updateHUD();
  }

  /* ================= Desenho ================= */
  var TATAME = ["#2563eb", "#f97316", "#7c3aed", "#0891b2", "#db2777", "#65a30d"];
  var BASE_COLORS = [["#0284c7", "#e879f9"], ["#f97316", "#facc15"], ["#7c3aed", "#38bdf8"], ["#16a34a", "#facc15"]];
  var PLAT_COLORS = ["#f97316", "#2563eb", "#db2777", "#16a34a", "#eab308"];

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, groundY);
    g.addColorStop(0, "#0e7490"); g.addColorStop(0.55, "#155e75"); g.addColorStop(1, "#164e63");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, groundY);
    /* faixas da parede da academia (preenchem a tela alta da vertical) */
    for (var bandY = groundY - 300; bandY > -60; bandY -= 330) {
      ctx.fillStyle = "rgba(255,255,255,.05)";
      ctx.fillRect(0, bandY, W, 165);
      ctx.fillStyle = "rgba(249,115,22,.28)";
      ctx.fillRect(0, bandY + 165, W, 5);
    }
    /* janelas altas em fileiras, da parede de baixo até o topo */
    var winW = 156, gap = 218, off = -(worldX * 0.25 % gap);
    for (var rowY = groundY - 452; rowY > 44; rowY -= 330) {
      for (var x = off - gap; x < W + gap; x += gap) {
        ctx.fillStyle = "rgba(186,230,253,.88)";
        rr(x, rowY, winW, 104, 14); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.55)";
        ctx.fillRect(x + 15, rowY, 21, 104);
        ctx.strokeStyle = "rgba(8,47,73,.8)"; ctx.lineWidth = 6;
        rr(x, rowY, winW, 104, 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + winW / 2, rowY); ctx.lineTo(x + winW / 2, rowY + 104); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, rowY + 52); ctx.lineTo(x + winW, rowY + 52); ctx.stroke();
      }
    }
    /* flâmulas coloridas penduradas na parede alta */
    var banColors = ["#f97316", "#db2777", "#2563eb", "#16a34a", "#eab308"];
    var banOff = -(worldX * 0.18 % 372);
    for (var banY = groundY - 640; banY > 66; banY -= 330) {
      for (var bi = -1; bi < W / 372 + 1; bi++) {
        var bx = banOff + bi * 372 + 150;
        ctx.fillStyle = banColors[(((bi + Math.floor(banY / 330)) % 5) + 5) % 5];
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(bx, banY); ctx.lineTo(bx + 58, banY); ctx.lineTo(bx + 58, banY + 104);
        ctx.lineTo(bx + 29, banY + 82); ctx.lineTo(bx, banY + 104);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(255,255,255,.92)";
        ctx.font = "800 30px 'Baloo 2', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("★", bx + 29, banY + 44);
        ctx.fillStyle = "rgba(255,255,255,.5)";
        ctx.fillRect(bx + 6, banY + 58, 46, 5);
      }
    }
    /* bandeirinhas de festa */
    var flagColors = ["#f97316", "#e879f9", "#facc15", "#38bdf8", "#84cc16"];
    ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (var fx = 0; fx <= W; fx += 24) {
      var fy = 18 + Math.sin((fx + worldX * 0.4) / 130) * 9;
      if (fx === 0) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
    }
    ctx.stroke();
    var foff = -(worldX * 0.4 % 64);
    for (var i = -1; i < W / 64 + 1; i++) {
      var px = foff + i * 64;
      var py = 18 + Math.sin((px + worldX * 0.4) / 130) * 9;
      ctx.fillStyle = flagColors[((i % 5) + 5) % 5];
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(px + 30, py + 2); ctx.lineTo(px + 15, py + 30);
      ctx.closePath(); ctx.fill();
    }
    /* placa SUPER CT */
    var signCycle = W + 560;
    var signX = W + 180 - ((worldX * 0.16) % signCycle);
    ctx.save();
    ctx.translate(signX, clamp(groundY - 292, 126, 238));
    ctx.fillStyle = "rgba(2,32,44,.88)";
    rr(-118, -30, 236, 60, 16); ctx.fill();
    ctx.strokeStyle = "#f97316"; ctx.lineWidth = 4; rr(-118, -30, 236, 60, 16); ctx.stroke();
    ctx.font = "800 37px 'Baloo 2', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff"; ctx.fillText("SUPER ", -38, 2);
    ctx.fillStyle = "#fb923c"; ctx.fillText("CT", 62, 2);
    ctx.restore();
    /* círculos coloridos da parede da academia */
    var circOff = -(worldX * 0.35 % 340);
    for (var circY = groundY - 265; circY > 30; circY -= 330) {
      for (var ci = -1; ci < W / 340 + 1; ci++) {
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = ["#facc15", "#e879f9", "#38bdf8", "#84cc16"][((ci % 4) + 4) % 4];
        ctx.beginPath(); ctx.arc(circOff + ci * 340 + 120, circY, 74, 0, 6.29); ctx.fill();
        ctx.globalAlpha = 0.2;
        ctx.beginPath(); ctx.arc(circOff + ci * 340 + 235, circY + 80, 40, 0, 6.29); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.fillStyle = "rgba(249,115,22,.85)";
    ctx.fillRect(0, groundY - 132, W, 10);
    /* colchonetes na parede */
    var matW = 118, moff = -(worldX * 0.55 % matW);
    for (var m = -1; m < W / matW + 1; m++) {
      ctx.fillStyle = TATAME[(((m + Math.floor(worldX * 0.55 / matW)) % 6) + 6) % 6];
      ctx.globalAlpha = 0.5;
      rr(moff + m * matW + 4, groundY - 118, matW - 8, 112, 10); ctx.fill();
      ctx.globalAlpha = 1;
    }
    /* tatames do chão */
    var tile = 132, toff = -(worldX % tile), baseIdx = Math.floor(worldX / tile);
    for (var tI = -1; tI < W / tile + 1; tI++) {
      ctx.fillStyle = TATAME[(((tI + baseIdx) % 6) + 6) % 6];
      ctx.fillRect(toff + tI * tile, groundY, tile, H - groundY);
      ctx.fillStyle = "rgba(255,255,255,.16)";
      ctx.fillRect(toff + tI * tile, groundY, tile, 7);
      ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.lineWidth = 3;
      ctx.strokeRect(toff + tI * tile, groundY, tile, H - groundY);
      /* risquinhos de tatame */
      ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 2;
      for (var sI = 1; sI < 4; sI++) {
        ctx.beginPath();
        ctx.moveTo(toff + tI * tile + 10, groundY + sI * (H - groundY) / 4);
        ctx.lineTo(toff + tI * tile + tile - 10, groundY + sI * (H - groundY) / 4);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(0,0,0,.22)";
    ctx.fillRect(0, groundY - 3, W, 5);
  }

  function drawPlatform(pl) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(pl.x + pl.w / 2, groundY + 12, pl.w / 2, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = PLAT_COLORS[pl.color];
    rr(pl.x, pl.y, pl.w, 30, 10); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    rr(pl.x + 5, pl.y + 4, pl.w - 10, 9, 5); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = 3;
    rr(pl.x, pl.y, pl.w, 30, 10); ctx.stroke();
    /* bambolê pendurado na ponta */
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(pl.x + pl.w - 16, pl.y + 44, 21, 0, 6.29); ctx.stroke();
    ctx.restore();
  }

  function drawCone(cone) {
    var x = cone.x;
    ctx.save();
    ctx.translate(x, groundY);
    if (cone.knocked) {
      /* cone tombado pelo tropeço, caindo para a frente */
      var kt = cone.knockT || 0;
      ctx.rotate(1.32 * (1 - Math.pow(1 - kt, 2)));
      ctx.translate(0, -6 * kt);
    } else {
      /* halo pulsante no chão: o cone chama atenção de longe */
      var pulse = 0.5 + Math.sin(time * 7 + x * 0.02) * 0.28;
      ctx.fillStyle = "rgba(250,204,21," + (pulse * 0.45) + ")";
      ctx.beginPath(); ctx.ellipse(0, 5, 56, 12, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "rgba(250,204,21," + pulse + ")"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, 5, 56, 12, 0, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ctx.beginPath(); ctx.ellipse(0, 4, 36, 7, 0, 0, 6.29); ctx.fill();
    /* corpo bem maior, com contorno escuro */
    ctx.lineJoin = "round";
    ctx.fillStyle = "#f97316";
    ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-29, 0); ctx.lineTo(0, -88); ctx.lineTo(29, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-19.5, -31); ctx.lineTo(19.5, -31); ctx.lineTo(13.5, -55); ctx.lineTo(-13.5, -55);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(124,45,18,.55)"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.beginPath(); ctx.moveTo(-8, -79); ctx.lineTo(-2, -79); ctx.lineTo(-12, -33); ctx.lineTo(-17, -33);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c2410c"; rr(-41, -7, 82, 11, 4); ctx.fill();
    ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 3; rr(-41, -7, 82, 11, 4); ctx.stroke();
    ctx.restore();
  }

  function drawMud(m) {
    var cx = m.x + m.w / 2, cy = groundY + 11;
    ctx.save();
    /* mancha escura no tatame + poça marrom brilhante */
    ctx.fillStyle = "rgba(46,29,15,.55)";
    ctx.beginPath(); ctx.ellipse(cx, cy + 3, m.w / 2 + 16, 19, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#5d3a1e";
    ctx.beginPath(); ctx.ellipse(cx, cy, m.w / 2, 17, 0, 0, 6.29); ctx.fill();
    /* bordas irregulares da poça */
    ctx.fillStyle = "#6b4423";
    for (var i = 0; i < 7; i++) {
      var bx = m.x + (i + 0.5) * m.w / 7 + Math.sin(m.seed + i * 2.3) * 9;
      var br = 17 + ((m.seed + i * 37) % 15);
      ctx.beginPath(); ctx.ellipse(bx, cy + Math.sin(m.seed + i) * 3, br, 11, 0, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = "#7d5128";
    ctx.beginPath(); ctx.ellipse(cx, cy - 2, m.w * 0.38, 12, 0, 0, 6.29); ctx.fill();
    /* brilho molhado */
    ctx.fillStyle = "rgba(255,224,178,.34)";
    ctx.beginPath(); ctx.ellipse(cx - m.w * 0.16, cy - 5, m.w * 0.2, 5, -0.06, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + m.w * 0.22, cy + 3, m.w * 0.12, 3.6, 0.05, 0, 6.29); ctx.fill();
    /* bolhinhas estourando na lama */
    for (var bI = 0; bI < 5; bI++) {
      var ph = (time * 0.55 + bI * 0.23 + m.seed * 0.01) % 1;
      var bubX = m.x + m.w * (0.16 + bI * 0.17) + Math.sin(m.seed + bI * 3.1) * 8;
      ctx.globalAlpha = 0.75 * (1 - ph);
      ctx.strokeStyle = "#a9743a"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(bubX, cy - 3, 4 + ph * 9, (4 + ph * 9) * 0.42, 0, 0, 6.29); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    /* ondinhas nos pés do herói atolado */
    if (player && player.inMud) {
      var pcx2 = player.x + player.w / 2;
      if (pcx2 > m.x && pcx2 < m.x + m.w) {
        for (var rI = 0; rI < 2; rI++) {
          var rp = (time * 1.5 + rI * 0.5) % 1;
          ctx.globalAlpha = 0.65 * (1 - rp);
          ctx.strokeStyle = "#d6a35c"; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(pcx2, cy - 1, 18 + rp * 46, 5 + rp * 9, 0, 0, 6.29);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
    /* plaquinha de aviso na entrada da poça */
    ctx.save();
    ctx.translate(m.x + 26, groundY);
    ctx.rotate(-0.05);
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-3.5, -52, 7, 52);
    ctx.fillStyle = "#fef3c7"; rr(-37, -86, 74, 38, 9); ctx.fill();
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 3.5; rr(-37, -86, 74, 38, 9); ctx.stroke();
    ctx.font = "800 21px 'Baloo 2', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#713f12"; ctx.fillText("🟤 LAMA", 0, -66);
    ctx.restore();
    ctx.restore();
  }

  function drawBaseBack(b) {
    var cols = BASE_COLORS[b.color], h = b.w * 0.86;
    var glow = attack && (attack.phase === "warn" || attack.phase === "cloud");
    ctx.save();
    if (glow) {
      var pulse = 0.55 + Math.sin(time * 9) * 0.3;
      ctx.fillStyle = "rgba(250,204,21," + (pulse * 0.42) + ")";
      ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, groundY - h / 2, b.w * 0.74, h * 0.74, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "rgba(250,204,21," + (0.45 + pulse * 0.5) + ")";
      ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -time * 60;
      ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, groundY + 4, b.w * 0.62, 15, 0, 0, 6.29); ctx.stroke();
      ctx.setLineDash([]);
    }
    /* fundo da barraca */
    ctx.fillStyle = cols[0];
    ctx.beginPath();
    ctx.moveTo(b.x, groundY); ctx.lineTo(b.x + 16, groundY - h);
    ctx.lineTo(b.x + b.w - 16, groundY - h); ctx.lineTo(b.x + b.w, groundY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(3,30,44,.9)";
    ctx.beginPath();
    ctx.moveTo(b.x + 34, groundY); ctx.lineTo(b.x + 48, groundY - h + 30);
    ctx.lineTo(b.x + b.w - 48, groundY - h + 30); ctx.lineTo(b.x + b.w - 34, groundY);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawBaseFront(b) {
    var cols = BASE_COLORS[b.color], h = b.w * 0.86;
    ctx.save();
    /* teto e laterais semitransparentes: o herói aparece escondido lá dentro */
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = cols[1];
    ctx.beginPath();
    ctx.moveTo(b.x - 8, groundY - h + 16); ctx.lineTo(b.x + b.w / 2, groundY - h - 30);
    ctx.lineTo(b.x + b.w + 8, groundY - h + 16); ctx.lineTo(b.x + b.w - 22, groundY - h + 16);
    ctx.lineTo(b.x + b.w / 2, groundY - h - 6); ctx.lineTo(b.x + 22, groundY - h + 16);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = cols[0];
    ctx.beginPath();
    ctx.moveTo(b.x, groundY); ctx.lineTo(b.x + 16, groundY - h + 8);
    ctx.lineTo(b.x + 40, groundY - h + 26); ctx.lineTo(b.x + 30, groundY);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b.x + b.w, groundY); ctx.lineTo(b.x + b.w - 16, groundY - h + 8);
    ctx.lineTo(b.x + b.w - 40, groundY - h + 26); ctx.lineTo(b.x + b.w - 30, groundY);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    /* plaquinha BASE */
    var bob = Math.sin(time * 3 + b.x * 0.01) * 2.5;
    ctx.translate(b.x + b.w / 2, groundY - h - 50 + bob);
    ctx.fillStyle = "#fef08a"; rr(-56, -20, 112, 40, 11); ctx.fill();
    ctx.strokeStyle = "#a16207"; ctx.lineWidth = 3.5; rr(-56, -20, 112, 40, 11); ctx.stroke();
    ctx.font = "800 25px 'Baloo 2', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#713f12"; ctx.fillText("⛺ BASE", 0, 1);
    ctx.restore();
  }

  function drawItem(it) {
    var bobY = Math.sin(time * 3.4 + it.ph) * 5;
    ctx.save();
    ctx.translate(it.x, it.y + bobY);
    ctx.scale(1.34, 1.34);
    var glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, "rgba(255,255,255,.5)"); glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 6.29); ctx.fill();
    if (it.type === "soap") {
      if (mudDirty >= 1 || mudLevel >= 2 || chaseRatio >= 0.62) { /* limpa a sujeira e afasta ele (contagem fica) */
        var ring = 30 + Math.sin(time * 8) * 5;
        ctx.strokeStyle = "rgba(125,211,252,.95)"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, ring, 0, 6.29); ctx.stroke();
        ctx.font = "800 15px 'Baloo 2', sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText(mudDirty > 0 ? "LIMPA E AFASTA!" : "AFASTA ELE!", 0, -ring - 8);
      }
      ctx.rotate(-0.18);
      ctx.fillStyle = "#f9a8d4"; rr(-21, -13, 42, 26, 11); ctx.fill();
      ctx.strokeStyle = "#db2777"; ctx.lineWidth = 3; rr(-21, -13, 42, 26, 11); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.75)"; rr(-15, -9, 22, 7, 4); ctx.fill();
      ctx.fillStyle = "rgba(224,242,254,.95)";
      [[-14, -20, 6], [4, -25, 8], [17, -18, 5]].forEach(function (bb) {
        ctx.beginPath(); ctx.arc(bb[0], bb[1], bb[2], 0, 6.29); ctx.fill();
        ctx.strokeStyle = "rgba(125,211,252,.9)"; ctx.lineWidth = 1.6; ctx.stroke();
      });
    } else if (it.type === "shower") {
      if (mudDirty >= 1 || chaseRatio >= 0.5) { /* limpa toda a sujeira e afasta bastante */
        var sRing = 32 + Math.sin(time * 8) * 5;
        ctx.strokeStyle = "rgba(125,211,252,.95)"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, sRing, 0, 6.29); ctx.stroke();
        ctx.font = "800 15px 'Baloo 2', sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText(mudDirty > 0 ? "LIMPA A SUJEIRA!" : "AFASTA MUITO!", 0, -sRing - 8);
      }
      ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(10, -26); ctx.lineTo(10, -12); ctx.quadraticCurveTo(10, -4, 0, -4); ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.moveTo(-17, 6); ctx.lineTo(17, 6); ctx.lineTo(8, -6); ctx.lineTo(-8, -6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 3.4;
      for (var i = -2; i <= 2; i++) {
        var dy = ((time * 46 + i * 7) % 18);
        ctx.beginPath(); ctx.moveTo(i * 7, 10 + dy * 0.4); ctx.lineTo(i * 8.4, 20 + dy * 0.4); ctx.stroke();
      }
    } else { /* coração */
      var s = 1 + Math.sin(time * 6 + it.ph) * 0.1;
      ctx.scale(s, s);
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.bezierCurveTo(-24, -2, -17, -20, -6, -20);
      ctx.bezierCurveTo(-1.5, -20, 0, -15, 0, -12);
      ctx.bezierCurveTo(0, -15, 1.5, -20, 6, -20);
      ctx.bezierCurveTo(17, -20, 24, -2, 0, 15);
      ctx.fill();
      ctx.strokeStyle = "#9f1239"; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.beginPath(); ctx.ellipse(-8, -11, 4.6, 3, -0.6, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  function drawGosmao(overlay) {
    if (!gosmaoSheet.complete || !gosmaoSheet.naturalWidth) return;
    var gh = gosmaoH(), gw = gh; /* células quadradas 420x420 */
    /* pressão visual: quanto mais perto (e acelerando atrás de quem
       parou), maior ele fica na tela, ancorado nos pés */
    var pressScale = 1;
    if (state === "playing" && !gosmao.waiting) {
      pressScale = 1 + chaseRatio * 0.20 + Math.min(0.10, (pressureMul - 1) * 0.05) +
        clamp((elapsed - 90) / 30, 0, 1) * 0.07; /* furioso no fim: maior */
    }
    if (state === "caughtScene") pressScale = 1.16; /* captura em destaque */
    var dgw = gw * pressScale, dgh = gh * pressScale;
    var dgx = gosmao.x - (dgw - gw) * 0.42;
    var frame;
    if (state === "winScene") frame = winT < 0.85 ? Math.floor(gosmao.runPhase / (Math.PI / 2)) % 4 : 7;
    else if (gosmao.waiting && !(gosmao.poseT > 0 && (gosmao.pose === 5 || gosmao.pose === 6))) {
      frame = 4; /* herói na base: parou de correr, espera lá fora rindo */
    }
    else if (gosmao.poseT > 0) frame = gosmao.pose;
    else frame = Math.floor(gosmao.runPhase / (Math.PI / 2)) % 4; /* correndo atrás */
    /* ataque do pum: virando (rindo, fazendo força) -> peidando de
       bumbum para o herói -> virando de volta no fade */
    var atkMirror = state === "playing" ? attackFartMirror() : null;
    if (atkMirror !== null) frame = attack.phase === "warn" ? 4 : 6;
    var cellW = gosmaoSheet.naturalWidth / 4, cellH = gosmaoSheet.naturalHeight / 2;
    var bob = frame < 4 ? -Math.abs(Math.sin(gosmao.runPhase)) * 7 : Math.sin(time * 5) * 2.5;
    ctx.save();
    if (!overlay) { /* na frente da nuvem: sem sombra nem nuvenzinha repetidas */
      ctx.fillStyle = "rgba(0,0,0,.3)";
      ctx.beginPath(); ctx.ellipse(dgx + dgw / 2, groundY + 10, dgw * 0.36, 10, 0, 0, 6.29); ctx.fill();
    }
    /* nuvenzinha de fedor atrás dele */
    if (!overlay && (frame < 4 || frame === 4)) {
      for (var i = 0; i < 5; i++) {
        var ph = (time * 1.6 + i * 0.37) % 1;
        ctx.globalAlpha = 0.34 * (1 - ph);
        ctx.fillStyle = "#65a30d";
        ctx.beginPath();
        ctx.arc(dgx + 16 - ph * 56, groundY - dgh * 0.42 - ph * 44, 13 + ph * 26, 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (frame === 7) {
      /* debaixo do chuveirão: tremendo, balançando e espirrando */
      var shake = Math.sin(time * 37) * 2.8;
      [2.3, 4.8].forEach(function (st) {
        if (winT > st && winT < st + 0.45) {
          shake += (1 - (winT - st) / 0.45) * 8 * Math.sin(time * 56);
        }
      });
      ctx.translate(gosmao.x + gw / 2 + shake, groundY + 4);
      ctx.rotate(Math.sin(time * 8.5) * 0.028);
      ctx.drawImage(gosmaoSheet, (frame % 4) * cellW, Math.floor(frame / 4) * cellH,
        cellW, cellH, -gw / 2, -gh + Math.sin(time * 11) * 2, gw, gh);
    } else if (state === "caughtScene") {
      /* captura: rindo agarrando o herói, depois VIRA de costas
         (espelha girando no próprio eixo) e peida de bumbum para
         ele, rebolando enquanto a nuvem verde sai */
      var cFrame = caughtT < CAUGHT_FART_T ? 4 : 6;
      var mirror = 1;
      if (caughtT > CAUGHT_TURN_T) {
        var tp = clamp((caughtT - CAUGHT_TURN_T) /
                       (CAUGHT_FART_T - CAUGHT_TURN_T), 0, 1);
        mirror = Math.cos(tp * Math.PI);
        if (Math.abs(mirror) < 0.07) mirror = mirror < 0 ? -0.07 : 0.07;
      }
      var fartWiggle = caughtT >= CAUGHT_FART_T ? Math.sin(caughtT * 17) : 0;
      ctx.translate(dgx + dgw / 2 + fartWiggle * 3.2, groundY + 4);
      ctx.rotate(fartWiggle * 0.022);
      ctx.scale(mirror * (1 + Math.abs(fartWiggle) * 0.018),
                1 - Math.abs(fartWiggle) * 0.020);
      ctx.drawImage(gosmaoSheet, (cFrame % 4) * cellW, Math.floor(cFrame / 4) * cellH,
        cellW, cellH, -dgw / 2, -dgh + bob, dgw, dgh);
    } else if (atkMirror !== null) {
      /* ataque normal: gira no próprio eixo até o bumbum apontar
         para o herói, faz força tremendo no aviso e rebola
         peidando a nuvem inteira; no fade gira de volta */
      var strain = attack.phase === "warn"
        ? clamp(1 - attack.t / ATTACK_TURN_DUR, 0, 1) : 0;
      var wig = attack.phase === "cloud" ? Math.sin(time * 17)
        : attack.phase === "fade" ? Math.sin(time * 17) * Math.max(0, 1 - attack.t / 0.5)
        : Math.sin(time * 30) * strain; /* tremendo de força antes de soltar */
      ctx.translate(dgx + dgw / 2 + wig * 3.2, groundY + 4);
      ctx.rotate(wig * 0.022);
      ctx.scale(atkMirror * (1 + Math.abs(wig) * 0.018 + strain * 0.03),
                1 - Math.abs(wig) * 0.020 - strain * 0.045);
      ctx.drawImage(gosmaoSheet, (frame % 4) * cellW, Math.floor(frame / 4) * cellH,
        cellW, cellH, -dgw / 2, -dgh + bob, dgw, dgh);
    } else {
      ctx.drawImage(gosmaoSheet, (frame % 4) * cellW, Math.floor(frame / 4) * cellH,
        cellW, cellH, dgx, groundY - dgh + bob + 4, dgw, dgh);
    }
    ctx.restore();
  }

  /* corrida natural: folha nova de 6 quadros (3x2), braços balançando
     em oposição às pernas — com comando corre se deslocando; sem
     comando, corre no lugar aquecendo, braços e pernas mexendo */
  function heroRunFrame(p) {
    return Math.floor(p.runPhase / (Math.PI / 3)) % 6;
  }
  function heroFrame(p) {
    if (state === "caughtScene") return 5; /* agarrado, se debatendo */
    if (p.baseLock) return 6; /* agachado na base, segurando o fôlego */
    if (!p.ground) return (!p.flipDone && p.vy < -120) ? 4 : 5;
    if (p.landTimer > 0) return 6;
    return heroRunFrame(p);
  }
  /* lama grudada no herói (pernas, tênis e respingos no uniforme) */
  function drawMudOnHero(p, dw, dh) {
    if (p.muddy <= 0 && !p.inMud) return;
    var a = clamp(0.35 + Math.max(p.muddy, p.inMud ? 1.6 : 0) / 2.4 * 0.6 + mudDirty * 0.12, 0.35, 0.98);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = "#5d3a1e";
    var spots = [
      [-0.20, -0.045, 0.17, 0.055], [0.16, -0.04, 0.19, 0.06],
      [-0.13, -0.16, 0.13, 0.09], [0.12, -0.20, 0.12, 0.10],
      [-0.05, -0.32, 0.10, 0.07], [0.18, -0.38, 0.075, 0.06],
      [-0.20, -0.46, 0.06, 0.05], [0.04, -0.55, 0.055, 0.045],
      [0.22, -0.62, 0.045, 0.04], [-0.10, -0.68, 0.04, 0.035]
    ];
    spots.forEach(function (sp, i) {
      ctx.fillStyle = i % 3 === 0 ? "#7d5128" : "#5d3a1e";
      ctx.beginPath();
      ctx.ellipse(sp[0] * dw, sp[1] * dh, sp[2] * dw, sp[3] * dh, 0.3, 0, 6.29);
      ctx.fill();
    });
    /* fio de lama escorrendo da perna */
    ctx.strokeStyle = "#6b4423"; ctx.lineWidth = Math.max(3, dh * 0.035); ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(dw * 0.1, -dh * 0.3);
    ctx.quadraticCurveTo(dw * 0.14, -dh * 0.18, dw * 0.1, -dh * 0.07);
    ctx.stroke();
    ctx.restore();
  }
  function drawPlayer() {
    var p = player, hero = HEROES[selectedHero];
    var cx = p.x + p.w / 2, feetY = p.y + p.h;
    if (state === "winScene") feetY -= Math.abs(Math.sin(winT * 6.4)) * 18; /* pulando de alegria */
    /* sombra */
    var shadowY = groundY, shadowD = groundY - feetY;
    platforms.forEach(function (pl) {
      if (cx > pl.x && cx < pl.x + pl.w && pl.y >= feetY - 4 && pl.y - feetY < shadowD) {
        shadowD = pl.y - feetY; shadowY = pl.y;
      }
    });
    if (shadowD < 320) {
      var sh = 1 - Math.min(0.6, shadowD / 430);
      ctx.fillStyle = "rgba(0,0,0," + (0.34 * sh) + ")";
      ctx.beginPath(); ctx.ellipse(cx + (p.fall > 0 ? p.fallFace * 30 : 0), shadowY + 5, (p.fall > 0 ? 52 : 24) * sh, 6 * sh, 0, 0, 6.29); ctx.fill();
    }
    ctx.save();
    if (p.invuln > 0 && p.fall <= 0 && state === "playing" && Math.floor(time * 13) % 2 === 0) ctx.globalAlpha = 0.45;
    var outfit = outfitOf(selectedHero); /* roupinha equipada da lojinha */
    var glowCol = outfit.aura || hero.glow;
    var aura = ctx.createRadialGradient(cx, feetY - 52, 4, cx, feetY - 52, 66);
    aura.addColorStop(0, glowCol + "0.32)"); aura.addColorStop(1, glowCol + "0)");
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.ellipse(cx, feetY - 52, 48, 66, 0, 0, 6.29); ctx.fill();

    var dh = heroH() * (state === "caughtScene" ? 1.22 : 1); /* sufoco em destaque */
    var flipSheet = hero.flip;
    var flipping = flipSheet.complete && flipSheet.naturalWidth && p.flip > 0 && p.fall <= 0;
    var landingFlip = flipSheet.complete && flipSheet.naturalWidth && !flipping &&
      p.landFlip && p.landTimer > 0 && p.ground && p.fall <= 0;
    if (p.fall > 0 && hero.sheet.complete && hero.sheet.naturalWidth) {
      /* QUEDA do tropeço: gira para a frente, cai de cara no chão,
         fica estatelado com estrelinhas e depois levanta agachado */
      var fallElapsed = 1.25 - p.fall;
      var fallAmt;
      if (fallElapsed < 0.28) { var ft = fallElapsed / 0.28; fallAmt = ft * ft; }
      else if (fallElapsed < 0.9) fallAmt = 1;
      else { var gt = (fallElapsed - 0.9) / 0.35; fallAmt = 1 - gt * gt * (3 - 2 * gt); }
      var fCellW2 = hero.sheet.naturalWidth / 4, fCellH2 = hero.sheet.naturalHeight / 2;
      var fDw2 = dh * fCellW2 / fCellH2;
      var fFrame2 = fallElapsed > 0.9 ? 6 : 5; /* assustado caindo / levantando */
      ctx.translate(cx, feetY + 2 - dh * 0.27 * fallAmt);
      ctx.scale(p.fallFace, 1);
      ctx.rotate(1.38 * fallAmt);
      drawDressedHero(ctx, selectedHero, hero.sheet, "sheet", fFrame2, 4,
                      fDw2, dh, outfit.id, time, true);
      drawMudOnHero(p, fDw2, dh);
      ctx.setTransform(renderDPR() * viewScale, 0, 0, renderDPR() * viewScale, 0, 0);
      if (fallElapsed > 0.28 && fallElapsed < 1.08) {
        /* estrelinhas girando na cabeça dele, estatelado no chão */
        var headX = cx + p.fallFace * dh * 0.78, headY = feetY - dh * 0.34;
        ctx.font = "24px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (var stI = 0; stI < 3; stI++) {
          var sa = time * 6.5 + stI * 2.09;
          ctx.fillText("⭐", headX + Math.cos(sa) * 30, headY + Math.sin(sa) * 11);
        }
      }
    } else if (flipping || landingFlip) {
      var fFrame = flipping ? Math.min(4, Math.floor(p.flip * 5)) : 5;
      var fCellW = flipSheet.naturalWidth / 3, fCellH = flipSheet.naturalHeight / 2;
      var fDw = dh * fCellW / fCellH;
      ctx.translate(cx, feetY + 2);
      ctx.scale(p.flipFace, 1);
      /* cambalhota: a roupa gira junto com o corpo; sem acessório
         de cabeça, mas manga e munhequeira seguem os pulsos */
      drawDressedHero(ctx, selectedHero, flipSheet, "flip", fFrame, 3,
                      fDw, dh, outfit.id, time, false);
      drawMudOnHero(p, fDw, dh);
    } else if (hero.sheet.complete && hero.sheet.naturalWidth) {
      /* correndo (com comando) ou aquecendo no lugar (sem comando):
         folha nova de corrida com braços. Pulo, pouso, base e
         comemoração seguem da folha anterior. */
      var useRun = state === "playing" && p.ground && !p.baseLock && p.landTimer <= 0 &&
        hero.run && hero.run.complete && hero.run.naturalWidth;
      var sheet = useRun ? hero.run : hero.sheet;
      var cols = useRun ? 3 : 4;
      var frame;
      if (state === "winScene") frame = Math.floor(winT * 3.2) % 2 ? 4 : 7;
      else if (useRun) frame = heroRunFrame(p);
      else if (p.ground && !p.baseLock && p.landTimer <= 0 && state === "playing") {
        frame = Math.floor(p.runPhase / (Math.PI / 2)) % 4; /* reserva enquanto a folha carrega */
      } else frame = heroFrame(p);
      var cellW = sheet.naturalWidth / cols, cellH = sheet.naturalHeight / 2;
      var dw = dh * cellW / cellH;
      var bob = useRun ? -Math.abs(Math.sin(p.runPhase)) * 3.4
        : p.baseLock ? Math.sin(time * 3.2) * 1.4 : 0; /* respirando agachado */
      ctx.translate(cx, feetY + 2 + bob);
      if (state === "caughtScene") {
        /* se debatendo agarrado; no peido, sacode sufocado no fedor */
        ctx.rotate(caughtT >= CAUGHT_FART_T
          ? Math.sin(caughtT * 19) * 0.15
          : Math.sin(caughtT * 16) * 0.09);
      }
      /* agachado na base fica um pouco mais baixinho, segurando o fôlego */
      var crouchY = p.baseLock ? 0.9 + Math.sin(time * 3.2) * 0.015 : 1;
      ctx.scale(p.face * (1 + p.squash * 0.35), (1 - p.squash * 0.7) * crouchY);
      drawDressedHero(ctx, selectedHero, sheet, useRun ? "run" : "sheet",
                      frame, cols, dw, dh, outfit.id, time, true);
      drawMudOnHero(p, dw, dh);
      /* tossindo verde depois do fedor */
      if (p.cough > 0) {
        ctx.globalAlpha = Math.min(0.55, p.cough);
        ctx.fillStyle = "#65a30d";
        for (var i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(p.face * (26 + i * 13), -dh * 0.78 + Math.sin(time * 9 + i) * 5, 8 + i * 3.4, 0, 6.29);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.font = "800 17px 'Baloo 2', sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#d9f99d";
        ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 3.5;
        ctx.save(); ctx.scale(p.face, 1); /* texto legível mesmo virado para o Gosmão */
        ctx.strokeText("COF! COF!", 0, -dh - 14);
        ctx.fillText("COF! COF!", 0, -dh - 14);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /* Sufoco cômico da captura: jato de fedor saindo do bumbum do
     Gosmão direto no herói agarrado, nuvem verde envolvendo o
     corpo, rosto verde, olho espiralando lacrimejando, mãozinha
     tampando o nariz, caveirinhas e moscas girando em volta. */
  function drawCaughtFart() {
    if (state !== "caughtScene" || caughtT < CAUGHT_FART_T || !player || !gosmao) return;
    var gh = gosmaoH(), dh = heroH() * 1.22, dw = dh * 360 / 420;
    var cx = player.x + player.w / 2, feetY = player.y + player.h;
    var headY = feetY - dh * 0.76;
    var fade = clamp((caughtT - CAUGHT_FART_T) / 0.32, 0, 1) *
      (caughtT > CAUGHT_FART_END
        ? clamp(1 - (caughtT - CAUGHT_FART_END) / 0.62, 0, 1) : 1);
    if (fade <= 0) return;
    var cols = ["#3f6212", "#4d7c0f", "#65a30d", "#84cc16", "#a3e635"];
    ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round";
    /* jato de puffs do bumbum até o herói, sem parar */
    var buttX = gosmao.x + gh * 0.68, buttY = groundY - gh * 0.40;
    for (var i = 0; i < 15; i++) {
      var ph = (caughtT * 1.85 + i / 15) % 1;
      var jx = buttX + (cx - buttX) * ph + Math.sin(caughtT * 9 + i * 2.3) * 9 * ph;
      var jy = buttY + (headY + dh * 0.22 - buttY) * ph +
        Math.cos(caughtT * 7.5 + i * 1.9) * 13 * ph;
      ctx.globalAlpha = fade * (0.46 - ph * 0.16);
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.arc(jx, jy, 12 + ph * 31, 0, 6.29); ctx.fill();
    }
    /* nuvem envolvendo o herói inteiro, fervendo em volta dele */
    for (var j = 0; j < 20; j++) {
      var a = j / 20 * Math.PI * 2 + Math.sin(caughtT * 2.6 + j) * 0.16;
      var wob = 1 + Math.sin(caughtT * 6.5 + j * 2.17) * 0.14;
      var nx = cx + Math.cos(a) * dw * 0.58 * wob;
      var ny = feetY - dh * 0.47 + Math.sin(a) * dh * 0.50 * wob;
      ctx.globalAlpha = fade * (0.15 + (j % 4) * 0.045);
      ctx.fillStyle = cols[j % cols.length];
      ctx.beginPath(); ctx.arc(nx, ny, dh * (0.105 + (j % 3) * 0.028), 0, 6.29); ctx.fill();
    }
    /* FUMAÇA ENCHENDO A TELA no tempo do pum (7s): começa leve ao
       redor do herói e vai tomando a tela inteira conforme o
       trecho avança — puffs nascem perto do bumbum/herói e se
       espalham para os cantos, a névoa verde engrossa e as bordas
       fecham, até quase cobrir tudo no fim do pum. O rosto, a
       mãozinha no nariz, as caveirinhas e o letreiro são
       desenhados depois, por cima da fumaça. */
    var smokeProg = clamp((caughtT - CAUGHT_FART_T) / PUM_DUR, 0, 1);
    var smokeEase = smokeProg * smokeProg * (3 - 2 * smokeProg);
    var smokeFade = caughtT <= CAUGHT_FART_END ? 1
      : clamp(1 - (caughtT - CAUGHT_FART_END) / 0.55 * 0.38, 0.62, 1);
    var ox = (buttX + cx) / 2, oy = (buttY + headY) / 2;
    var maxDim = Math.max(W, H);
    /* névoa verde expandindo a partir da dupla */
    var haze = ctx.createRadialGradient(ox, oy, 10, ox, oy,
      130 + smokeEase * maxDim * 0.98);
    haze.addColorStop(0, "rgba(101,163,13," + (0.30 * smokeFade) + ")");
    haze.addColorStop(0.55, "rgba(77,124,15," +
      ((0.10 + 0.34 * smokeEase) * smokeFade) + ")");
    haze.addColorStop(1, "rgba(63,98,18," +
      (0.52 * smokeEase * smokeFade) + ")");
    ctx.globalAlpha = 1; ctx.fillStyle = haze;
    ctx.fillRect(-24, -24, W + 48, H + 48);
    /* puffs tomando a tela: perto primeiro, cantos por último */
    for (var pi = 0; pi < 120; pi++) {
      var r1 = Math.abs(Math.sin(pi * 127.1 + 311.7) * 43758.5453) % 1;
      var r2 = Math.abs(Math.sin(pi * 269.5 + 183.3) * 28001.8384) % 1;
      var r3 = Math.abs(Math.sin(pi * 419.2 + 97.1) * 12543.1234) % 1;
      var px = r1 * W + Math.sin(caughtT * 0.65 + pi * 1.7) * 14;
      var py = r2 * H + Math.cos(caughtT * 0.55 + pi * 2.3) * 11 -
        smokeEase * 18 * r3;
      var dist = Math.sqrt(Math.pow((px - ox) / W, 2) +
                           Math.pow((py - oy) / H, 2));
      var thresh = clamp(dist * 0.82 + r3 * 0.16 - 0.06, 0, 0.95);
      var act = clamp((smokeEase - thresh) / 0.15, 0, 1);
      if (act <= 0) continue;
      ctx.globalAlpha = smokeFade * act * (0.13 + r2 * 0.18) *
        (0.55 + 0.70 * smokeEase);
      ctx.fillStyle = cols[pi % cols.length];
      ctx.beginPath();
      ctx.arc(px, py, (30 + r3 * 66) * (0.45 + 0.75 * act) *
        (1 + smokeEase * 0.38), 0, 6.29);
      ctx.fill();
    }
    /* tinta verde geral + bordas fechando (vinheta de fedor) */
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(54,83,20," +
      (0.36 * smokeEase * smokeEase * smokeFade) + ")";
    ctx.fillRect(-24, -24, W + 48, H + 48);
    var vig = ctx.createRadialGradient(cx, oy, maxDim * (0.78 - 0.60 * smokeEase),
      cx, oy, maxDim * 0.98);
    vig.addColorStop(0, "rgba(38,66,8,0)");
    vig.addColorStop(1, "rgba(38,66,8," + (0.84 * smokeEase * smokeFade) + ")");
    ctx.fillStyle = vig;
    ctx.fillRect(-24, -24, W + 48, H + 48);
    /* moscas e caveirinhas se espalhando pela tela com a fumaça */
    var flyN = Math.floor(3 + smokeEase * 13);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (var fj = 0; fj < flyN; fj++) {
      var fr1 = Math.abs(Math.sin(fj * 311.7 + 74.7) * 24634.6345) % 1;
      var fr2 = Math.abs(Math.sin(fj * 157.3 + 269.5) * 18743.2113) % 1;
      ctx.globalAlpha = smokeFade * (0.35 + 0.65 * smokeEase);
      ctx.font = Math.round(21 + fr2 * 17) + "px sans-serif";
      ctx.fillText(fj % 2 ? "🪰" : "💀",
        fr1 * W + Math.sin(caughtT * 2.6 + fj * 2.1) * 26,
        fr2 * H * 0.82 + 30 + Math.cos(caughtT * 3.1 + fj * 1.6) * 18);
    }
    ctx.globalAlpha = fade;
    /* rosto ficando verde de tanto fedor */
    ctx.globalAlpha = fade * 0.27;
    ctx.fillStyle = "#65a30d";
    ctx.beginPath();
    ctx.ellipse(cx - dw * 0.05, headY + dh * 0.035, dw * 0.205, dh * 0.135, -0.08, 0, 6.29);
    ctx.fill();
    ctx.globalAlpha = fade;
    /* olho espiralando (tonto de fedor) */
    var eyeX = cx - dw * 0.105, eyeY = headY - dh * 0.012;
    ctx.strokeStyle = "#1c1917"; ctx.lineWidth = Math.max(2, dh * 0.020);
    ctx.beginPath();
    for (var sp = 0; sp <= 26; sp++) {
      var sa = sp / 26 * Math.PI * 4.6 + caughtT * 7;
      var sr = 1.5 + sp / 26 * dh * 0.052;
      var sx = eyeX + Math.cos(sa) * sr, sy = eyeY + Math.sin(sa) * sr * 0.88;
      if (sp === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    /* lágrimas escorrendo do olho */
    ctx.fillStyle = "#7dd3fc";
    for (var td = 0; td < 3; td++) {
      var tph = (caughtT * 1.35 + td / 3) % 1;
      var tx2 = eyeX - dw * 0.035 + td * dw * 0.045;
      var ty2 = eyeY + dh * 0.055 + tph * dh * 0.20;
      ctx.globalAlpha = fade * (1 - tph * 0.75);
      ctx.beginPath();
      ctx.ellipse(tx2, ty2, dh * 0.020, dh * 0.034, 0.25, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = fade;
    /* mãozinha tampando/apertando o nariz */
    var noseX = cx - dw * 0.205 + Math.sin(caughtT * 19) * 2.2;
    var noseY = headY + dh * 0.050;
    var skin = selectedHero === "miah" ? "#f6cda5" : "#f3c496";
    ctx.strokeStyle = skin; ctx.lineWidth = dh * 0.072;
    ctx.beginPath();
    ctx.moveTo(cx + dw * 0.10, feetY - dh * 0.56);
    ctx.quadraticCurveTo(cx - dw * 0.02, feetY - dh * 0.50, noseX + dw * 0.05, noseY + dh * 0.035);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.strokeStyle = "rgba(120,72,20,.65)"; ctx.lineWidth = Math.max(1.4, dh * 0.013);
    ctx.beginPath(); ctx.arc(noseX, noseY, dh * 0.058, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.beginPath(); /* dedinhos apertando o nariz */
    ctx.moveTo(noseX - dh * 0.040, noseY - dh * 0.030);
    ctx.lineTo(noseX + dh * 0.018, noseY + dh * 0.006);
    ctx.moveTo(noseX - dh * 0.034, noseY + dh * 0.038);
    ctx.lineTo(noseX + dh * 0.022, noseY + dh * 0.004);
    ctx.stroke();
    /* espirais de fedor subindo da cabeça */
    ctx.strokeStyle = "#84cc16"; ctx.lineWidth = Math.max(2.4, dh * 0.024);
    for (var stI = 0; stI < 3; stI++) {
      var stx = cx + (stI - 1) * dw * 0.30;
      var sty = headY - dh * 0.17 - ((caughtT * 34 + stI * 17) % 26);
      ctx.globalAlpha = fade * 0.85;
      ctx.beginPath();
      ctx.arc(stx, sty, dh * 0.045, caughtT * 5 + stI * 2, caughtT * 5 + stI * 2 + 4.2);
      ctx.stroke();
    }
    ctx.globalAlpha = fade;
    /* caveirinhas e moscas girando em volta da cabeça */
    ctx.font = Math.round(dh * 0.20) + "px sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (var fi = 0; fi < 6; fi++) {
      var fa = caughtT * 3.4 + fi * Math.PI / 3;
      ctx.fillText(fi % 2 ? "🪰" : "💀",
        cx + Math.cos(fa) * dw * 0.66,
        headY - dh * 0.04 + Math.sin(fa) * dh * 0.17);
    }
    /* letreiro do sufoco, estourando na tela */
    if (caughtT > CAUGHT_FART_T + 0.18) {
      var pop = 1 + Math.max(0, 0.35 - (caughtT - CAUGHT_FART_T - 0.18)) * 0.9 +
        Math.sin(caughtT * 8) * 0.018;
      var fs = clamp(W * 0.047, 30, 46) * pop;
      var lx = clamp((gosmao.x + gh * 0.5 + cx) / 2, W * 0.30, W * 0.72);
      var ly = Math.max(96, groundY - gh - 64);
      ctx.save();
      ctx.translate(lx, ly); ctx.rotate(Math.sin(caughtT * 6) * 0.025);
      ctx.font = "800 " + fs + "px 'Baloo 2', sans-serif";
      ctx.lineWidth = Math.max(5, fs * 0.16);
      ctx.strokeStyle = "rgba(20,45,5,.92)";
      ctx.strokeText("SUFOCOU NO FEDOR! 🤢💨", 0, 0);
      ctx.fillStyle = "#d9f99d";
      ctx.fillText("SUFOCOU NO FEDOR! 🤢💨", 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  /* aviso visual do arroto: nuvenzinha verde crescendo na boca dele
     com "PULA!" piscando — dá tempo de preparar o pulo */
  function drawBurpWarn() {
    if (burpWarnT <= 0 || !gosmao || state !== "playing") return;
    var gh = gosmaoH();
    var mx = gosmao.x + gh * 0.78, my = groundY - 46;
    var grow = 1 - burpWarnT / 0.55;
    ctx.save();
    ctx.globalAlpha = 0.55 + grow * 0.4;
    ctx.fillStyle = "#65a30d";
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * Math.PI * 2 + time * 9;
      ctx.beginPath();
      ctx.arc(mx + Math.cos(a) * (8 + grow * 16), my + Math.sin(a) * (6 + grow * 11),
        7 + grow * 13, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (Math.floor(time * 7) % 2 === 0) {
      ctx.font = "800 25px 'Baloo 2', sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 4.5; ctx.strokeStyle = "rgba(4,32,40,.88)";
      var tx = clamp(mx + 26, 76, W - 76), ty = groundY - gh - 58;
      ctx.strokeText("⬆ PULA!", tx, ty);
      ctx.fillStyle = "#fef08a"; ctx.fillText("⬆ PULA!", tx, ty);
    }
    ctx.restore();
  }
  function drawBurp(bp) {
    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.scale(1.18, 0.86); /* nuvem larga e baixa, na altura das pernas */
    var cols = ["#4d7c0f", "#65a30d", "#84cc16", "#a3e635"];
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * Math.PI * 2 + bp.wob * 0.35;
      var rad = bp.r * (0.55 + 0.2 * Math.sin(bp.wob + i * 2.1));
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rad * 0.62, Math.sin(a) * rad * 0.55, rad * 0.62, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = (bp.r * 0.95) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("💀", 0, 1);
    ctx.restore();
  }

  /* jato do pum saindo do bumbum virado para o herói e entrando
     na massa da nuvem: a nuvem nasce dele, não das costas */
  function drawFartJet() {
    if (!attack || attack.phase === "warn" || !gosmao) return;
    var gh = gosmaoH();
    var pressScale = gosmao.waiting ? 1
      : 1 + chaseRatio * 0.20 + Math.min(0.10, (pressureMul - 1) * 0.05) +
        clamp((elapsed - 90) / 30, 0, 1) * 0.07;
    var dgw = gh * pressScale, dgh = gh * pressScale;
    var dgx = gosmao.x - (dgw - gh) * 0.42;
    var buttX = dgx + dgw * 0.78, buttY = groundY - dgh * 0.40;
    var fadeA = attack.phase === "fade"
      ? Math.max(0, 1 - attack.t / (attack.fadeDur || 1.15)) : 1;
    var cols = ["#3f6212", "#4d7c0f", "#65a30d", "#84cc16", "#a3e635"];
    ctx.save();
    for (var i = 0; i < 16; i++) {
      var ph = (time * 1.9 + i / 16) % 1;
      var jx = buttX + ph * dgw * 1.05;
      var jy = buttY + Math.sin(time * 9 + i * 2.3) * 12 * ph - ph * dgh * 0.10;
      ctx.globalAlpha = fadeA * (0.52 - ph * 0.30);
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.arc(jx, jy, 13 + ph * 40, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  function drawCloud() {
    if (!attack || attack.phase === "warn") return;
    var front = attack.phase === "fade" ? W + 260 : attack.front;
    var alpha = attack.phase === "fade"
      ? Math.max(0, 0.92 * (1 - attack.t / (attack.fadeDur || 1.15))) : 0.92;
    ctx.save();
    ctx.globalAlpha = alpha;
    var top = groundY - clamp(H * 0.42, 230, 330);
    var cols = ["#3f6212", "#4d7c0f", "#65a30d", "#84cc16"];
    /* massa da nuvem atrás da frente */
    ctx.fillStyle = cols[1];
    ctx.fillRect(-60, top + 46, front + 60, groundY - top - 40);
    for (var i = 0; i < 90; i++) {
      var seed = i * 137.5;
      var cx = ((seed * 7.3) % Math.max(1, front + 190)) - 90 + Math.sin(time * 2.2 + i) * 9;
      if (cx > front + 26) continue;
      var cy = top + ((seed * 3.1) % (groundY - top)) + Math.cos(time * 1.8 + i * 1.7) * 8;
      var r = 30 + (seed % 44);
      ctx.fillStyle = cols[i % 4];
      ctx.globalAlpha = alpha * (0.55 + (i % 5) * 0.1);
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
    }
    /* frente ondulada */
    ctx.globalAlpha = alpha;
    for (var j = 0; j < 12; j++) {
      var fy = top + j * (groundY - top) / 11;
      ctx.fillStyle = cols[j % 4];
      ctx.beginPath();
      ctx.arc(front + Math.sin(time * 5 + j * 1.9) * 17, fy, 40 + (j % 3) * 13, 0, 6.29);
      ctx.fill();
    }
    /* caveirinhas e mosquinhas no fedor */
    ctx.font = "30px sans-serif"; ctx.textAlign = "center";
    for (var sIdx = 0; sIdx < 6; sIdx++) {
      var sx = front - 70 - sIdx * 150 + Math.sin(time * 3 + sIdx * 2) * 14;
      if (sx < -30) continue;
      var sy = top + 60 + (sIdx % 3) * 74 + Math.cos(time * 2.6 + sIdx) * 10;
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillText(sIdx % 2 ? "💀" : "🪰", sx, sy);
    }
    ctx.restore();
  }

  function showerTopY() { return Math.max(76, groundY - clamp(gosmaoH() + 122, 252, 362)); }
  function drawShowerWater(x, topY, halfW, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "rgba(125,211,252,.9)"; ctx.lineWidth = 4.2; ctx.lineCap = "round";
    var n = Math.floor(halfW / 11);
    for (var i = -n; i <= n; i++) {
      var len = groundY - topY - 26;
      var off = (time * 380 + i * 53) % 92;
      for (var d = 0; d < len; d += 92) {
        var yy = topY + 24 + d + off;
        if (yy > groundY - 6) continue;
        ctx.beginPath();
        ctx.moveTo(x + i * 11, yy);
        ctx.lineTo(x + i * 12.6, Math.min(groundY - 2, yy + 32));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawShower() {
    if (!shower) return;
    var x = shower.x, topY = showerTopY();
    ctx.save();
    /* arco-íris de chegada */
    ctx.globalAlpha = 0.5;
    ["#f87171", "#fb923c", "#facc15", "#4ade80", "#38bdf8"].forEach(function (col, i) {
      ctx.strokeStyle = col; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.arc(x, groundY, 168 - i * 12, Math.PI, 0); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    /* cano e chuveiro gigante */
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 17; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + 118, groundY); ctx.lineTo(x + 118, topY);
    ctx.quadraticCurveTo(x + 118, topY - 34, x + 62, topY - 34);
    ctx.lineTo(x, topY - 34);
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(x - 62, topY + 16); ctx.lineTo(x + 62, topY + 16);
    ctx.lineTo(x + 26, topY - 26); ctx.lineTo(x - 26, topY - 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 4; ctx.stroke();
    /* água caindo + bolhas */
    drawShowerWater(x, topY, 56, 0.9);
    for (var bI = 0; bI < 14; bI++) {
      var bx = x + Math.sin(bI * 2.7 + time * 1.4) * 66;
      var by = groundY - ((time * 66 + bI * 47) % (groundY - topY));
      ctx.fillStyle = "rgba(224,242,254,.75)";
      ctx.beginPath(); ctx.arc(bx, by, 5 + (bI % 4) * 2.4, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "rgba(125,211,252,.9)"; ctx.lineWidth = 1.4; ctx.stroke();
    }
    /* poça de espuma */
    ctx.fillStyle = "rgba(240,249,255,.92)";
    for (var fI = -3; fI <= 3; fI++) {
      ctx.beginPath();
      ctx.ellipse(x + fI * 30, groundY + 6, 34, 11, 0, 0, 6.29); ctx.fill();
    }
    ctx.font = "800 24px 'Baloo 2', sans-serif"; ctx.textAlign = "center";
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(3,40,60,.85)";
    var label = "🚿 BANHO DO GOSMÃO!";
    ctx.strokeText(label, x, topY - 58 + Math.sin(time * 3.4) * 4);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText(label, x, topY - 58 + Math.sin(time * 3.4) * 4);
    ctx.restore();
  }

  function drawBaseArrow(target) {
    var cx = target.x + target.w / 2;
    ctx.save();
    if (cx >= 30 && cx <= W - 30) {
      /* seta quicando em cima da base, com plaquinha */
      var ay = Math.max(94, groundY - target.w * 0.86 - 118) + Math.sin(time * 8) * 8;
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 4; ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 15, ay - 52); ctx.lineTo(cx + 15, ay - 52); ctx.lineTo(cx + 15, ay - 22);
      ctx.lineTo(cx + 34, ay - 22); ctx.lineTo(cx, ay + 16); ctx.lineTo(cx - 34, ay - 22);
      ctx.lineTo(cx - 15, ay - 22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.font = "800 25px 'Baloo 2', sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 6; ctx.strokeStyle = "rgba(4,32,40,.9)";
      ctx.strokeText("⛺ BASE AQUI!", cx, ay - 66);
      ctx.fillStyle = "#fef08a"; ctx.fillText("⛺ BASE AQUI!", cx, ay - 66);
    } else {
      /* base fora da tela (não deve acontecer no aviso): seta na borda */
      var dir = cx < 30 ? -1 : 1;
      var ex = dir < 0 ? 40 : W - 40, ey = groundY - 210 + Math.sin(time * 8) * 8;
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 4; ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(ex + dir * 34, ey); ctx.lineTo(ex - dir * 6, ey - 30);
      ctx.lineTo(ex - dir * 6, ey - 13); ctx.lineTo(ex - dir * 32, ey - 13);
      ctx.lineTo(ex - dir * 32, ey + 13); ctx.lineTo(ex - dir * 6, ey + 13);
      ctx.lineTo(ex - dir * 6, ey + 30);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.font = "800 22px 'Baloo 2', sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 5; ctx.strokeStyle = "rgba(4,32,40,.9)";
      ctx.strokeText("BASE!", ex, ey - 44);
      ctx.fillStyle = "#fef08a"; ctx.fillText("BASE!", ex, ey - 44);
    }
    ctx.restore();
  }
  /* avisinhos na borda direita: cone, base ou chuveiro chegando */
  function drawEdgeWarnings() {
    if (state !== "playing") return;
    var badges = [];
    cones.forEach(function (c) { if (c.x > W + 6 && c.x < W + 300 && !c.knocked) badges.push("⚠️"); });
    muds.forEach(function (m) { if (m.x > W + 6 && m.x < W + 340) badges.push("🟤"); });
    bases.forEach(function (b) { if (b.x > W + 6 && b.x < W + 340 && !attack) badges.push("⛺"); });
    if (shower && shower.x > W + 6) badges.push("🚿");
    badges.slice(0, 2).forEach(function (icon, i) {
      var bx = W - 34, by = groundY - 92 - i * 62 + Math.sin(time * 7 + i) * 4;
      ctx.save();
      ctx.fillStyle = "rgba(4,32,40,.82)";
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, 25, 0, 6.29); ctx.fill(); ctx.stroke();
      ctx.font = "26px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(icon, bx, by + 1);
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(bx + 30, by); ctx.lineTo(bx + 18, by - 9); ctx.lineTo(bx + 18, by + 9);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    });
  }

  function drawWinPuddle() {
    if (!shower) return;
    var gh = gosmaoH(), x = shower.x;
    var grow = clamp((winT - 0.7) / 4.5, 0, 1);
    ctx.save();
    /* poça de gosma escorrida no tatame */
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = "#4d7c0f";
    ctx.beginPath();
    ctx.ellipse(x, groundY + 10, 34 + grow * gh * 0.58, 9 + grow * 8, 0, 0, 6.29);
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#84cc16";
    ctx.beginPath();
    ctx.ellipse(x - gh * 0.2, groundY + 13, 22 + grow * gh * 0.34, 7 + grow * 5, 0, 0, 6.29);
    ctx.fill();
    /* montinho de espuma nos pés dele */
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = "rgba(240,249,255,.95)";
    for (var fI = -4; fI <= 4; fI++) {
      var fr = (13 + (Math.abs(fI) % 3) * 5) * (0.5 + grow * 0.7);
      ctx.beginPath();
      ctx.ellipse(x + fI * gh * 0.13, groundY + 4 - (fI % 2) * 4, fr, fr * 0.52, 0, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDanger() {
    if (state !== "playing" || !gosmao || !player) return;
    var waiting = gosmao.waiting || !!playerInBase();
    var idlePress = !waiting && idleTime > 0.55;
    if (!waiting && mudLevel <= 0 && chaseRatio < 0.3 && !idlePress) return;
    var gh = gosmaoH();
    var severe = !waiting && (mudLevel >= 3 || chaseRatio >= 0.82 || idleTime > 2.9);
    var label = waiting ? "⛺ ESPERANDO LÁ FORA... 😆"
      : severe ? "😱 ELE VAI TE PEGAR! CORRE!"
      : idlePress ? "👹 ELE ESTÁ CHEGANDO! CORRE!"
      : mudLevel === 2 ? "⚠️ 2 LAMAS! MAIS 1 = PERDEU!"
      : chaseRatio >= 0.6 ? "⚠️ MUITO PERTO!"
      : "👹 ELE ESTÁ CHEGANDO!";
    var lx = clamp(gosmao.x + gh * 0.52, 152, W - 152);
    var ly = Math.max(84, groundY - gh - 30) + Math.sin(time * (severe ? 13 : 8)) * 5;
    ctx.save();
    ctx.font = "800 " + (severe ? 27 : 23) + "px 'Baloo 2', sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 6; ctx.strokeStyle = "rgba(40,16,4,.9)";
    ctx.strokeText(label, lx, ly);
    ctx.fillStyle = waiting ? "#fef08a" : severe ? "#fecaca"
      : (mudLevel === 2 || chaseRatio >= 0.6) ? "#fed7aa" : "#fde68a";
    ctx.fillText(label, lx, ly);
    if (!waiting && (mudLevel >= 2 || chaseRatio >= 0.55 || idleTime > 1.6)) { /* bordas pulsando: perigo! */
      var pulse = 0.16 + Math.sin(time * (severe ? 11 : 7)) * 0.09;
      ctx.strokeStyle = severe
        ? "rgba(239,68,68," + (pulse + 0.22) + ")" : "rgba(249,115,22," + (pulse + 0.14) + ")";
      ctx.lineWidth = severe ? 22 : 15;
      ctx.strokeRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0b3d4a";
    ctx.fillRect(-24, -24, W + 48, H + 48);
    /* tremidinha de pressão: ele perto/acelerando faz a tela tremer
       de leve; na base ou longe, tela firme */
    var shakeAmp = 0;
    if (state === "playing" && gosmao && !gosmao.waiting && player && !playerInBase()) {
      shakeAmp = clamp((chaseRatio - 0.42) * 7, 0, 4.2) +
        clamp((idleTime - 0.8) * 1.5, 0, 3.4);
      if (mudLevel >= 3) shakeAmp += 1.6;
    }
    ctx.save();
    if (shakeAmp > 0.15) {
      ctx.translate(Math.sin(time * 47) * shakeAmp, Math.cos(time * 39) * shakeAmp * 0.7);
    }
    drawBackground();
    if (state === "cover" || state === "hero" || state === "shop") { ctx.restore(); return; }
    muds.forEach(drawMud);
    platforms.forEach(drawPlatform);
    cones.forEach(drawCone);
    bases.forEach(drawBaseBack);
    if (state === "winScene") drawWinPuddle();
    drawShower();
    items.forEach(drawItem);
    drawGosmao();
    if (player) drawPlayer();
    bases.forEach(drawBaseFront);
    drawCaughtFart(); /* nuvem do peido envolvendo o herói sufocado */
    burps.forEach(drawBurp);
    drawBurpWarn();
    if (state === "winScene" && shower) {
      /* cortina de água também na frente dele: banho de verdade */
      drawShowerWater(shower.x, showerTopY(), 64, 0.5);
    }
    drawCloud();
    /* o Gosmão peidando fica NA FRENTE da própria nuvem, de bumbum
       virado para o herói, com o jato saindo dele para a massa */
    drawFartJet();
    if (attack && attack.phase !== "warn") drawGosmao(true);
    /* seta bem visível apontando para a base mais próxima */
    if (attack && (attack.phase === "warn" || attack.phase === "cloud") &&
        !attack.safe && !attack.hitDone && player) {
      var target = nearestBase();
      if (target) drawBaseArrow(target);
    }
    drawEdgeWarnings();
    drawDanger();
    particles.forEach(function (pt) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
      if (pt.shape === "rect") ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.7);
      else { ctx.beginPath(); ctx.arc(0, 0, pt.size / 2, 0, 6.29); ctx.fill(); }
      ctx.restore();
    });
    texts.forEach(function (t) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, t.life * 1.5);
      ctx.font = "800 " + t.size + "px 'Baloo 2', sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 4.5; ctx.strokeStyle = "rgba(4,32,40,.85)";
      ctx.strokeText(t.str, t.x, t.y);
      ctx.fillStyle = t.color; ctx.fillText(t.str, t.x, t.y);
      ctx.restore();
    });
    ctx.restore(); /* fim da tremidinha de pressão */
  }

  var lastTs = 0, loopFrame = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    var rawMs = lastTs ? ts - lastTs : 16.7;
    var dt = Math.min(0.033, rawMs / 1000 || 0.016);
    lastTs = ts;
    loopFrame++;
    /* controle conectado: lê todo quadro; sem controle, só procura
       um de vez em quando (getGamepads todo quadro pesava à toa) */
    if (padConnected || loopFrame % 10 === 0) pollGamepad();
    if (state === "playing" || state === "winScene" || state === "caughtScene") update(dt);
    else time += dt;
    updateChaseSound(dt); /* música de fundo do tubarão (1:26-1:50) em loop na partida */
    updateSelectMusic(dt); /* trecho de 2:04-2:15 em loop na escolha do herói */
    adaptPerf(ts, rawMs); /* horizontal travando? alivia a resolução */
    draw();
  }
  requestAnimationFrame(loop);

  /* ================= Controles ================= */
  function bindHold(el, on, off) {
    function start(e) { e.preventDefault(); el.classList.add("pressed"); on(); }
    function end(e) { e.preventDefault(); el.classList.remove("pressed"); if (off) off(); }
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("pointerleave", end);
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  bindHold(document.getElementById("btnLeft"),
    function () { touchInput.left = true; refreshInput(); },
    function () { touchInput.left = false; refreshInput(); });
  bindHold(document.getElementById("btnRight"),
    function () { touchInput.right = true; refreshInput(); },
    function () { touchInput.right = false; refreshInput(); });
  bindHold(document.getElementById("btnJump"), function () { initAudio(); doJump(); });

  var keysDown = {};
  function refreshKeyInput() {
    keyInput.left = !!(keysDown.ArrowLeft || keysDown.KeyA);
    keyInput.right = !!(keysDown.ArrowRight || keysDown.KeyD);
    refreshInput();
  }
  window.addEventListener("keydown", function (e) {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].indexOf(e.code) >= 0) e.preventDefault();
    keysDown[e.code] = true; refreshKeyInput();
    if (state === "hero" && howtoOpen && howtoPanelEl &&
        (e.code === "ArrowDown" || e.code === "ArrowUp")) {
      e.preventDefault();
      howtoPanelEl.scrollTop += e.code === "ArrowDown" ? 150 : -150;
    }
    if (e.repeat) return;
    initAudio();
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") {
      if (state === "playing") doJump();
      else if (state === "cover") toHeroScreen();
      else if (state === "winScene") finishWinScene();
    }
    if (e.code === "Enter") {
      if (state === "cover") toHeroScreen();
      else if (state === "over" || state === "win") startGame();
    }
    if (e.code === "KeyF") toggleFullscreen(); /* tela cheia (TV) */
    if (e.code === "Escape" && tvGuideOpen) closeTvGuide();
    else if (e.code === "Escape" && howtoOpen && state === "hero") setHowtoOpen(false);
    else if (e.code === "Escape" && isFullscreen()) {
      /* Esc em tela cheia só sai da tela cheia (o navegador cuida),
         sem pausar a partida junto */
    } else if (e.code === "Escape" && state === "shop") closeShop();
    else if (e.code === "KeyP" || e.code === "Escape") togglePause();
    if (e.code === "KeyM") setMuted(!muted);
  });
  window.addEventListener("keyup", function (e) {
    keysDown[e.code] = false; refreshKeyInput();
  });
  window.addEventListener("blur", function () {
    keysDown = {}; refreshKeyInput();
    touchInput.left = touchInput.right = false; refreshInput();
  });

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      stopChaseSound();
      if (pumActive && !pumAudio.paused) pumAudio.pause(); /* continua no resume */
      if (voiceSpeaking()) {
        voice.pause(); voice.dataset.resume = "1";
        if (voiceTimer) { clearTimeout(voiceTimer); voiceTimer = null; }
        voiceSegRemaining = Math.max(0, voiceSegEndAt - Date.now());
      }
      showScreen("pauseScreen");
    } else if (state === "paused") {
      state = "playing";
      showScreen(null);
      initAudio();
      if (pumActive && !muted && pumAudio.paused) {
        var pp = pumAudio.play(); if (pp && pp.catch) pp.catch(function () {});
      }
      if (voice.dataset.resume === "1" && !muted) {
        voice.dataset.resume = "";
        var p = voice.play(); if (p && p.catch) p.catch(function () {});
        if (voiceSegDur > 0 && voiceSegRemaining > 0) {
          var id = voiceSegId;
          voiceSegEndAt = Date.now() + voiceSegRemaining;
          voiceTimer = setTimeout(function () { finishVoiceSegment(id); }, voiceSegRemaining);
          voiceSegRemaining = 0;
        }
      }
    }
    syncMenuMusic();
  }
  document.getElementById("btnPause").addEventListener("click", togglePause);
  /* (togglePause chama syncMenuMusic no fim: pausado, sem música) */
  document.getElementById("btnResume").addEventListener("click", togglePause);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state === "playing") togglePause();
    else if (document.hidden) {
      stopSelectMusic(); /* saiu da tela: silêncio */
      if (state === "cover") stopChaseSound(); /* tubarão da capa idem */
    }
    else syncMenuMusic(); /* voltou para a capa/herói: música volta */
  });

  function toHeroScreen() {
    initAudio();
    state = "hero";
    stopChaseSound();
    stopPumSound(); stopVoice();
    baseExitArmed = false; baseExitT = 0;
    document.getElementById("baseExit").classList.remove("on");
    setHowtoOpen(false); /* chega na escolha com as regras fechadas */
    showScreen("heroScreen");
    syncMenuMusic(); /* troca para a música da escolha do herói */
  }
  document.getElementById("btnPlay").addEventListener("click", function () {
    /* No Chrome de verdade (arquivo baixado ou link público, TV
       espelhada), JOGAR já entra em tela cheia: some a barra de
       endereço e a borda de baixo, e o jogo ocupa a televisão
       inteira. Dentro de aplicativo (webview ou embutido) nunca:
       lá a tela cheia nativa só pinta o fundo preto — foi a
       "tela preta" no aplicativo — e o Modo TV segue pelo botão
       azul. isTopLevelBrowser() já exclui o webview do app. */
    unlockAudio();
    /* celular espelhando (toque) e navegador da própria TV
       (sem toque): nos dois, JOGAR já entra em tela cheia.
       No computador comum, não: lá a tela cheia é só pelo
       botão ⛶/tecla F, como sempre foi. */
    if (isTopLevelBrowser() && (isCoarsePointer() || isTvBrowser()) &&
        !isFullscreen()) {
      toggleFullscreen({ auto: true });
    }
    toHeroScreen();
  });
  document.getElementById("cardKal").addEventListener("click", function () {
    selectedHero = "kal"; startGame();
  });
  document.getElementById("cardMiah").addEventListener("click", function () {
    selectedHero = "miah"; startGame();
  });
  /* botão "COMO JOGAR" abaixo dos personagens: abre/fecha o painel
     rolável com todas as regras; a setinha gira junto */
  var btnHowtoEl = document.getElementById("btnHowto");
  var howtoWrapEl = document.getElementById("howtoWrap");
  var howtoPanelEl = document.getElementById("howtoPanel");
  var howtoTrackEl = document.getElementById("howtoScrollTrack");
  var howtoThumbEl = document.getElementById("howtoScrollThumb");
  var howtoOpen = false;
  /* barra de rolagem verde sempre visível no painel das regras:
     o tamanho e a posição dela mostram quanto falta ler */
  function updateHowtoThumb() {
    if (!howtoPanelEl || !howtoThumbEl) return;
    var trackH = howtoPanelEl.clientHeight - 20;
    var ratio = howtoPanelEl.scrollHeight > 0
      ? howtoPanelEl.clientHeight / howtoPanelEl.scrollHeight : 1;
    if (ratio >= 1 || trackH <= 0) { howtoThumbEl.style.display = "none"; return; }
    howtoThumbEl.style.display = "block";
    var thumbH = Math.max(36, trackH * ratio);
    var maxScroll = howtoPanelEl.scrollHeight - howtoPanelEl.clientHeight;
    var top = maxScroll > 0
      ? (trackH - thumbH) * howtoPanelEl.scrollTop / maxScroll : 0;
    howtoThumbEl.style.height = thumbH + "px";
    howtoThumbEl.style.transform = "translateY(" + top + "px)";
  }
  function setHowtoOpen(open) {
    howtoOpen = !!open;
    if (!btnHowtoEl || !howtoWrapEl || !howtoPanelEl) return;
    btnHowtoEl.setAttribute("aria-expanded", howtoOpen ? "true" : "false");
    howtoWrapEl.hidden = !howtoOpen;
    if (howtoOpen) {
      howtoPanelEl.scrollTop = 0;
      updateHowtoThumb();
      /* garante o botão e o começo das regras na tela (deitado a
         tela é baixa e o painel empurra o resto para baixo) */
      var reduced = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      try {
        howtoWrapEl.scrollIntoView({ block: "nearest",
          behavior: reduced ? "auto" : "smooth" });
      } catch (e) { /* sem rolagem suave: o painel já está aberto */ }
    } else {
      /* fechou as regras: volta para o topo da escolha, senão a
         tela fica rolada e os botões dos cantos somem de vista */
      var hs = document.getElementById("heroScreen");
      if (hs && hs.scrollTop > 0) {
        var reduced2 = window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        try {
          hs.scrollTo({ top: 0, behavior: reduced2 ? "auto" : "smooth" });
        } catch (e) { hs.scrollTop = 0; }
      }
    }
  }
  if (btnHowtoEl) btnHowtoEl.addEventListener("click", function () {
    initAudio();
    setHowtoOpen(!howtoOpen);
  });
  if (howtoPanelEl) howtoPanelEl.addEventListener("scroll", updateHowtoThumb);
  window.addEventListener("resize", function () {
    if (howtoOpen) updateHowtoThumb();
  });
  /* arrastar/tocar na barra verde também rola as regras */
  if (howtoTrackEl && howtoPanelEl) {
    var howtoDragging = false;
    function howtoDragTo(e) {
      var r = howtoTrackEl.getBoundingClientRect();
      var thumbH = howtoThumbEl ? howtoThumbEl.offsetHeight : 36;
      var maxScroll = howtoPanelEl.scrollHeight - howtoPanelEl.clientHeight;
      /* girado na horizontal manual, a barra fica deitada na tela:
         o arrasto segue o eixo dela, com o sentido do giro */
      var rotated = r.width > r.height;
      var len = rotated ? r.width : r.height;
      var pos = rotated ? e.clientX - r.left : e.clientY - r.top;
      if (rotated && !document.body.classList.contains("manual-flip")) {
        pos = len - pos;
      }
      var span = Math.max(1, len - thumbH);
      var frac = (pos - thumbH / 2) / span;
      howtoPanelEl.scrollTop = Math.max(0, Math.min(1, frac)) * maxScroll;
    }
    howtoTrackEl.addEventListener("pointerdown", function (e) {
      howtoDragging = true;
      try { howtoTrackEl.setPointerCapture(e.pointerId); } catch (err) {}
      howtoDragTo(e);
      e.preventDefault();
    });
    howtoTrackEl.addEventListener("pointermove", function (e) {
      if (howtoDragging) howtoDragTo(e);
    });
    ["pointerup", "pointercancel"].forEach(function (ev) {
      howtoTrackEl.addEventListener(ev, function () { howtoDragging = false; });
    });
  }
  document.getElementById("btnAgain").addEventListener("click", startGame);
  document.getElementById("btnAgainWin").addEventListener("click", startGame);
  document.getElementById("btnHeroOver").addEventListener("click", toHeroScreen);
  document.getElementById("btnHeroWin").addEventListener("click", toHeroScreen);
  document.getElementById("btnQuitPause").addEventListener("click", toHeroScreen);
  document.getElementById("btnSkipWin").addEventListener("click", function () {
    initAudio(); finishWinScene();
  });

  /* ================= Controle (Gamepad API) =================
     Xbox, PlayStation e controles genéricos no navegador do
     computador e do celular, pelo mapeamento padrão:
       analógico esquerdo / D-pad: corre ◀ ▶, cima pula, baixo
         desce rápido no ar e navega nos menus;
       botão A (Xbox) / X (PlayStation), índice 0: pula e confirma;
       botão B / ○, índice 1: volta (na partida, pausa);
       botão Y (Xbox) / △ (PlayStation), índice 3: tela cheia (TV);
       Start / Options, índice 9: pausa e retoma.
     Nos menus (capa, herói, lojinha, pausa e telas finais) o item
     selecionado ganha um anel amarelo e a navegação é espacial:
     aperta para o lado e o destaque vai para o botão daquele lado. */
  function padToastMsg(msg, ms) {
    var el = document.getElementById("padToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    if (padToastTimer) clearTimeout(padToastTimer);
    padToastTimer = setTimeout(function () { el.classList.remove("show"); }, ms || 2600);
  }
  function refreshPadHint() {
    var el = document.getElementById("padHint");
    if (!el) return;
    var blocked = !padConnected && linkBlocksGamepad();
    el.textContent = padConnected
      ? "🎮 Controle conectado! Analógico/D-pad move · A/X pula · Start pausa · △/Y TV"
      : blocked
        ? "🎮 Pelo link, a página não libera o controle aqui — ele não conecta pelo Google. Abra o jogo dentro do aplicativo para o controle funcionar (no toque, joga normal)"
        : "🎮 Conecte o controle e aperte um botão: analógico/D-pad move · A/X pula · Start pausa · △/Y TV";
    el.classList.toggle("on", padConnected);
    el.classList.toggle("blocked", blocked);
    refreshRotateHint();
  }
  /* aviso da capa acompanha a detecção: pelo link bloqueado, nada
     de prometer que JOGAR entra em tela cheia no Chrome — era a
     promessa que o Victor testou e não funcionou (barras de cima
     e de baixo ficaram, controle não conectou) */
  function refreshRotateHint() {
    var el = document.getElementById("rotateHint");
    if (!el) return;
    el.textContent = linkBlocked()
      ? "📱 Na horizontal você vê muito mais do circuito! Toque no botão amarelo e vire o celular deitado. Para TV com controle, abra o jogo dentro do aplicativo: pelo link no Google, as barras de cima e de baixo ficam e o controle não conecta — o botão azul 📺 TV + CONTROLE explica o caminho."
      : "📱 Na horizontal você vê muito mais do circuito! Toque no botão amarelo: o jogo gira na hora, aí é só virar o celular deitado — funciona mesmo com a rotação travada. Para espelhar na TV, use o botão azul ⛶/📺 no canto.";
  }
  function padButtonPressed(pad, i) {
    var b = pad && pad.buttons && pad.buttons[i];
    return !!(b && (b.pressed || b.value > 0.5));
  }
  function padDirs(pad) {
    var axisX = (pad.axes && isFinite(pad.axes[0])) ? pad.axes[0] : 0;
    var axisY = (pad.axes && isFinite(pad.axes[1])) ? pad.axes[1] : 0;
    var dUp = padButtonPressed(pad, 12), dDown = padButtonPressed(pad, 13);
    var dLeft = padButtonPressed(pad, 14), dRight = padButtonPressed(pad, 15);
    /* controle genérico sem botões de D-pad: alguns expõem a
       cruzinha como eixo "hat" (eixo 9, valores de -1 a 1) */
    if (!dUp && !dDown && !dLeft && !dRight && pad.mapping !== "standard" &&
        pad.buttons && pad.buttons.length < 16 && pad.axes && pad.axes.length > 9 &&
        pad.axes[9] >= -1.01 && pad.axes[9] <= 1.01) {
      var hatDirs = [["up"], ["up", "right"], ["right"], ["down", "right"],
                     ["down"], ["down", "left"], ["left"], ["up", "left"]];
      var hat = hatDirs[Math.round((pad.axes[9] + 1) / 0.2857142857)];
      if (hat) {
        dUp = hat.indexOf("up") >= 0; dDown = hat.indexOf("down") >= 0;
        dLeft = hat.indexOf("left") >= 0; dRight = hat.indexOf("right") >= 0;
      }
    }
    var menuDir = null;
    if (dLeft || dRight || dUp || dDown) {
      if (dLeft && !dRight && !dUp && !dDown) menuDir = "left";
      else if (dRight && !dLeft && !dUp && !dDown) menuDir = "right";
      else if (dUp && !dDown && !dLeft && !dRight) menuDir = "up";
      else if (dDown && !dUp && !dLeft && !dRight) menuDir = "down";
      else if (dLeft && !dRight) menuDir = "left";
      else if (dRight && !dLeft) menuDir = "right";
      else if (dUp && !dDown) menuDir = "up";
      else if (dDown && !dUp) menuDir = "down";
    } else if (Math.abs(axisX) > 0.55 || Math.abs(axisY) > 0.55) {
      menuDir = Math.abs(axisX) >= Math.abs(axisY)
        ? (axisX < 0 ? "left" : "right") : (axisY < 0 ? "up" : "down");
    }
    return {
      left: axisX < -0.32 || dLeft,
      right: axisX > 0.32 || dRight,
      up: axisY < -0.55 || dUp,
      down: axisY > 0.65 || dDown,
      menuDir: menuDir
    };
  }
  function getConnectedPads() {
    if (!navigator.getGamepads) return [];
    var list = [];
    try {
      var pads = navigator.getGamepads();
      for (var i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected !== false) list.push(pads[i]);
      }
    } catch (e) { /* navegador sem Gamepad API: segue no toque/teclado */ }
    return list;
  }
  function getActivePad() {
    var pads = getConnectedPads();
    for (var i = 0; i < pads.length; i++) {
      if (pads[i].index === activePadIndex) return pads[i];
    }
    return null;
  }
  function snapshotPad(pad) {
    var btns = [];
    if (pad.buttons) {
      for (var i = 0; i < pad.buttons.length; i++) btns.push(padButtonPressed(pad, i));
    }
    padPrevButtons[pad.index] = btns;
    padPrevAxes[pad.index] = pad.axes ? Array.prototype.slice.call(pad.axes) : [];
  }
  function padEdge(pad, i) {
    var prev = padPrevButtons[pad.index];
    return padButtonPressed(pad, i) && !(prev && prev[i]);
  }
  function padActivityEdge(pad) {
    var i;
    if (pad.buttons) {
      for (i = 0; i < pad.buttons.length; i++) if (padEdge(pad, i)) return true;
    }
    if (pad.axes) {
      var prev = padPrevAxes[pad.index] || [];
      for (i = 0; i < pad.axes.length; i++) {
        if (Math.abs(pad.axes[i]) > 0.7 && Math.abs(prev[i] || 0) <= 0.4) return true;
      }
    }
    return false;
  }
  function clearPadFocus() {
    var marked = document.querySelectorAll(".padFocus, .padCardFocus");
    for (var i = 0; i < marked.length; i++) {
      marked[i].classList.remove("padFocus");
      marked[i].classList.remove("padCardFocus");
    }
    padFocusEl = null; padFocusKey = "";
  }
  function padFocusKeyOf(el) {
    if (!el) return "";
    if (el.id) return "id:" + el.id;
    if (el.getAttribute("data-hero")) return "hero:" + el.getAttribute("data-hero");
    if (el.getAttribute("data-id")) return "act:" + el.getAttribute("data-id");
    return "";
  }
  function findPadFocusByKey(key) {
    if (!key) return null;
    var kind = key.split(":")[0], value = key.slice(kind.length + 1);
    if (kind === "id") return document.getElementById(value);
    if (kind === "hero") return document.querySelector('#shopTabs [data-hero="' + value + '"]');
    if (kind === "act") return document.querySelector('#shopGrid [data-id="' + value + '"]');
    return null;
  }
  function setPadFocus(el, scroll) {
    clearPadFocus();
    if (!el) return;
    padFocusEl = el;
    padFocusKey = padFocusKeyOf(el);
    el.classList.add("padFocus");
    var card = el.closest ? el.closest(".shopCard") : null;
    if (card) card.classList.add("padCardFocus");
    if (scroll && el.scrollIntoView) {
      var reduced = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      try {
        el.scrollIntoView({ block: "nearest", inline: "nearest",
                            behavior: reduced ? "auto" : "smooth" });
      } catch (e) { el.scrollIntoView(false); }
    }
  }
  function isPadMenuState() {
    return tvGuideOpen || state === "cover" || state === "hero" || state === "shop" ||
           state === "paused" || state === "over" || state === "win";
  }
  function getPadMenuItems() {
    var items = [];
    if (tvGuideOpen) {
      /* guia do Modo TV aberto: o controle navega só nele */
      ["btnTvGuideOk", "btnTvGuideExit"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) items.push(el);
      });
      return items.filter(function (el) {
        return el && !el.disabled && el.getClientRects().length > 0;
      });
    }
    function byIds(ids) {
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) items.push(el);
      });
    }
    /* ordem visual da barra da capa na horizontal: lojinha, vertical, JOGAR, tela cheia */
    if (state === "cover") byIds(["btnShopCover", "btnLandCover", "btnPlay", "btnFsCover"]);
    else if (state === "hero") byIds(["cardKal", "cardMiah", "btnHowto", "btnShopHero", "btnLandHero"]);
    else if (state === "paused") {
      byIds(["btnResume", "btnFsPause", "btnLandPause", "btnQuitPause",
             "btnFsHud", "btnPause", "btnSound"]);
    }
    else if (state === "over") byIds(["btnAgain", "btnShopOver", "btnHeroOver"]);
    else if (state === "win") byIds(["btnAgainWin", "btnShopWin", "btnHeroWin"]);
    else if (state === "shop") {
      var found = document.querySelectorAll(
        "#shopTabs .shopTab, #shopGrid .buyBtn, #btnShopBack");
      for (var i = 0; i < found.length; i++) items.push(found[i]);
    }
    /* no modo horizontal manual, "Virar o lado" também é alcançável */
    var flip = document.getElementById("btnFlipSide");
    if (flip && isPadMenuState()) items.push(flip);
    return items.filter(function (el) {
      return el && !el.disabled && el.getClientRects().length > 0;
    });
  }
  function defaultPadFocusEl() {
    if (tvGuideOpen) return document.getElementById("btnTvGuideOk");
    if (state === "cover") return document.getElementById("btnPlay");
    if (state === "hero") {
      return document.getElementById(selectedHero === "miah" ? "cardMiah" : "cardKal");
    }
    if (state === "paused") return document.getElementById("btnResume");
    if (state === "over") return document.getElementById("btnAgain");
    if (state === "win") return document.getElementById("btnAgainWin");
    if (state === "shop") {
      return document.querySelector("#shopGrid .buyBtn") ||
             document.querySelector("#shopTabs .shopTab.on") ||
             document.getElementById("btnShopBack");
    }
    return null;
  }
  function syncPadFocusForScreen() {
    if (!padConnected) { clearPadFocus(); return; }
    if (isPadMenuState()) setPadFocus(defaultPadFocusEl(), false);
    else clearPadFocus();
    /* direção já segurada ao trocar de tela não navega de imediato:
       dá tempo de soltar o analógico/D-pad */
    var pad = getActivePad();
    padMenuDir = pad ? padDirs(pad).menuDir : null;
    padMenuNextAt = performance.now() + 800;
  }
  function padDirVector(dir) {
    /* no horizontal manual o jogo está girado na tela: a direção do
       controle é convertida para as coordenadas da tela girada */
    var manual = document.body.classList.contains("manual-land");
    var flip = document.body.classList.contains("manual-flip");
    if (manual && !flip) {
      return dir === "right" ? [0, 1] : dir === "left" ? [0, -1] :
             dir === "down" ? [-1, 0] : [1, 0];
    }
    if (manual && flip) {
      return dir === "right" ? [0, -1] : dir === "left" ? [0, 1] :
             dir === "down" ? [1, 0] : [-1, 0];
    }
    return dir === "right" ? [1, 0] : dir === "left" ? [-1, 0] :
           dir === "down" ? [0, 1] : [0, -1];
  }
  function movePadFocus(dir) {
    /* regras abertas e destaque no botão COMO JOGAR: cima/baixo
       rola o painel das regras; só sai do botão quando a rolagem
       chega no fim (para os lados, navega normal) */
    if (state === "hero" && howtoOpen && padFocusEl === btnHowtoEl &&
        howtoPanelEl) {
      var v0 = padDirVector(dir);
      if (v0[0] === 0 && v0[1] !== 0) {
        var before = howtoPanelEl.scrollTop;
        howtoPanelEl.scrollTop = before + v0[1] * 150;
        if (howtoPanelEl.scrollTop !== before) return true;
      }
    }
    var items = getPadMenuItems();
    if (!items.length) return false;
    if (!padFocusEl || items.indexOf(padFocusEl) < 0) {
      setPadFocus(defaultPadFocusEl(), true);
      return true;
    }
    var v = padDirVector(dir);
    var cur = padFocusEl.getBoundingClientRect();
    var cx = cur.left + cur.width / 2, cy = cur.top + cur.height / 2;
    var best = null, bestScore = Infinity;
    items.forEach(function (el) {
      if (el === padFocusEl) return;
      var r = el.getBoundingClientRect();
      var dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      var primary = dx * v[0] + dy * v[1];
      if (primary < 10) return;
      var perp = Math.abs(dx * v[1] - dy * v[0]);
      var score = primary + perp * 2.4;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (!best) return false;
    setPadFocus(best, true);
    if (audioCtx && audioCtx.state === "running" && !muted) SFX.squeak();
    return true;
  }
  function confirmPadFocus() {
    var items = getPadMenuItems();
    var el = (padFocusEl && items.indexOf(padFocusEl) >= 0)
      ? padFocusEl : defaultPadFocusEl();
    if (!el) return;
    setPadFocus(el, false);
    initAudio();
    el.click(); /* mesmo caminho do toque: lojinha, herói, horizontal... */
    if (isPadMenuState()) {
      var nowItems = getPadMenuItems();
      if (!padFocusEl || nowItems.indexOf(padFocusEl) < 0) {
        setPadFocus(defaultPadFocusEl(), false);
      }
    }
  }
  function padBack() {
    if (howtoOpen && state === "hero") setHowtoOpen(false);
    else if (tvGuideOpen) closeTvGuide();
    else if (state === "shop") closeShop();
    else if (state === "hero") { state = "cover"; showScreen("cover"); syncMenuMusic(); }
    else if (state === "over" || state === "win") toHeroScreen();
    else if (state === "paused" || state === "playing") togglePause();
    else if (state === "winScene") { initAudio(); finishWinScene(); }
  }
  function announcePadConnected(pad) {
    padConnected = true;
    activePadIndex = pad.index;
    padKnown[pad.index] = true;
    snapshotPad(pad); /* o botão que acordou o controle não confirma nada */
    padPrevUp = padDirs(pad).up;
    refreshPadHint();
    padToastMsg("🎮 Controle conectado!");
    syncPadFocusForScreen();
  }
  function clearPadInput() {
    if (padInput.left || padInput.right || padInput.down) {
      padInput.left = padInput.right = padInput.down = false;
      refreshInput();
    }
  }
  window.addEventListener("gamepadconnected", function (e) {
    if (e.gamepad) announcePadConnected(e.gamepad);
  });
  window.addEventListener("gamepaddisconnected", function (e) {
    if (!e.gamepad) return;
    var idx = e.gamepad.index;
    delete padKnown[idx];
    delete padPrevButtons[idx];
    delete padPrevAxes[idx];
    if (idx !== activePadIndex) return;
    activePadIndex = null;
    clearPadInput();
    padPrevUp = false; padMenuDir = null;
    var others = getConnectedPads().filter(function (p) { return p.index !== idx; });
    if (others.length) {
      activePadIndex = others[0].index;
      padConnected = true;
      snapshotPad(others[0]);
      padPrevUp = padDirs(others[0]).up;
      refreshPadHint();
      syncPadFocusForScreen();
    } else {
      padConnected = false;
      clearPadFocus();
      refreshPadHint();
      padToastMsg("🎮 Controle desconectado");
    }
  });
  function pollGamepad() {
    if (!navigator.getGamepads) return;
    var pads = getConnectedPads();
    if (!pads.length) {
      if (padConnected) {
        padConnected = false; activePadIndex = null;
        padKnown = {}; padPrevButtons = {}; padPrevAxes = {};
        clearPadInput();
        padPrevUp = false; padMenuDir = null;
        clearPadFocus();
        refreshPadHint();
      }
      return;
    }
    var suppress = false;
    var newPads = pads.filter(function (p) { return !padKnown[p.index]; });
    if (newPads.length) {
      newPads.forEach(function (p) { padKnown[p.index] = true; snapshotPad(p); });
      if (activePadIndex === null) {
        announcePadConnected(newPads[0]);
        suppress = true;
      }
    }
    var pad = null, i;
    for (i = 0; i < pads.length; i++) {
      if (pads[i].index === activePadIndex) pad = pads[i];
    }
    if (!pad) {
      pad = pads[0];
      activePadIndex = pad.index;
      padConnected = true;
      snapshotPad(pad);
      suppress = true;
      refreshPadHint();
      syncPadFocusForScreen();
    }
    if (!padConnected) { padConnected = true; refreshPadHint(); }
    /* apertou botão/mexeu o analógico de outro controle: ele assume */
    if (!suppress) {
      for (i = 0; i < pads.length; i++) {
        if (pads[i] !== pad && padActivityEdge(pads[i])) {
          pad = pads[i];
          activePadIndex = pad.index;
          padPrevUp = false; padMenuDir = null; padMenuNextAt = 0;
          break;
        }
      }
    }
    var dirs = padDirs(pad);
    var now = performance.now();
    var aEdge = !suppress && padEdge(pad, 0);       /* A / X: pula, confirma */
    var bEdge = !suppress && padEdge(pad, 1);       /* B / ○: volta */
    var fsEdge = !suppress && padEdge(pad, 3);      /* Y / △: tela cheia (TV) */
    var backEdge = !suppress && padEdge(pad, 8);    /* View/Share: volta/pausa */
    var startEdge = !suppress && padEdge(pad, 9);   /* Start/Options: pausa */
    var upEdge = !suppress && dirs.up && !padPrevUp;
    padPrevUp = dirs.up;

    if (fsEdge) toggleFullscreen();
    if (tvGuideOpen) {
      /* guia do Modo TV: A/X confirma, B/○ fecha — nada de retomar
         a partida nem pular atrás do guia */
      clearPadInput();
      if (bEdge || backEdge) closeTvGuide();
      else if (aEdge) confirmPadFocus();
      if (tvGuideOpen && dirs.menuDir) {
        if (dirs.menuDir !== padMenuDir) {
          movePadFocus(dirs.menuDir);
          padMenuDir = dirs.menuDir;
          padMenuNextAt = now + 380;
        } else if (now >= padMenuNextAt) {
          movePadFocus(dirs.menuDir);
          padMenuNextAt = now + 140;
        }
      } else if (!dirs.menuDir) {
        padMenuDir = null;
      }
    } else if (state === "playing") {
      padInput.left = dirs.left;
      padInput.right = dirs.right;
      padInput.down = dirs.down;
      refreshInput();
      if (startEdge || bEdge || backEdge) togglePause();
      else if (aEdge || upEdge) { initAudio(); doJump(); }
    } else {
      clearPadInput();
      if (state === "winScene") {
        if (aEdge || bEdge || startEdge) { initAudio(); finishWinScene(); }
      } else if (state === "paused") {
        if (startEdge || bEdge || backEdge) togglePause();
        else if (aEdge) confirmPadFocus();
      } else if (isPadMenuState()) {
        if (bEdge || backEdge) padBack();
        else if (aEdge) confirmPadFocus();
      }
      if (isPadMenuState()) {
        if (dirs.menuDir) {
          if (dirs.menuDir !== padMenuDir) {
            movePadFocus(dirs.menuDir);
            padMenuDir = dirs.menuDir;
            padMenuNextAt = now + 380; /* segurar repete depois de uma pausa */
          } else if (now >= padMenuNextAt) {
            movePadFocus(dirs.menuDir);
            padMenuNextAt = now + 140;
          }
        } else {
          padMenuDir = null;
        }
      } else {
        padMenuDir = dirs.menuDir;
        padMenuNextAt = now + 800;
      }
    }
    pads.forEach(snapshotPad);
  }
  refreshPadHint();
  /* botão "Jogar na horizontal" / "Voltar para vertical" (capa, herói, pausa) */
  var landBtns = document.querySelectorAll(".landBtn");
  for (var lb = 0; lb < landBtns.length; lb++) {
    landBtns[lb].addEventListener("click", toggleLand);
  }
  /* botões "⛶ Tela cheia (TV)": capa, pausa e HUD durante a partida */
  var fsBtns = document.querySelectorAll(".fsBtn");
  for (var fb = 0; fb < fsBtns.length; fb++) {
    fsBtns[fb].addEventListener("click", toggleFullscreen);
  }
  document.getElementById("btnFsHud").addEventListener("click", toggleFullscreen);
  /* guia do Modo TV: confirmar fecha o guia (Modo TV segue ligado,
     esperando a tela deitar); sair desliga o Modo TV inteiro */
  document.getElementById("btnTvGuideOk").addEventListener("click", closeTvGuide);
  document.getElementById("btnTvGuideExit").addEventListener("click", exitTvMode);
  /* "Virar o lado": para quem deita o celular para o outro lado */
  document.getElementById("btnFlipSide").addEventListener("click", function () {
    manualFlip = !manualFlip;
    document.body.classList.toggle("manual-flip", manualFlip);
  });
  /* "Tela verde? Toque aqui": reserva embutida 16:9 sem girar;
     já nela, o mesmo botão tenta o giro de novo. Em tela cheia ele
     é o resgate: sai dela, destrava a orientação e cai na faixa
     16:9, que sempre pinta — nada de ficar preso na tela verde */
  document.getElementById("btnEmbedSide").addEventListener("click", function () {
    landGen++;
    if (isFullscreen()) {
      fsPrevLand = "embedded";
      fsRestoreOnExit = true;
      fsWanted = false;
      unlockOrientationSafe();
      exitFullscreenSafe();
      padToastMsg("⬛ Saí da tela cheia — jogo na faixa larga, sem tela preta");
      /* se a saída não vier (webview teimoso), força a faixa mesmo assim */
      setTimeout(function () {
        if (!isFullscreen() && !embeddedLand) setEmbeddedLand(true);
      }, 900);
      return;
    }
    if (embeddedLand) {
      setManualLand(true);
      verifyManualLand(landGen);
    } else {
      setEmbeddedLand(true);
    }
  });
  updateLandButtons();

  refreshRecordLabel();
  refreshShopLabels();
  refreshOutfitBadges();
  showScreen("cover");

  /* gancho de verificação (não aparece na tela) */
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") window.GOSMAO_GAME = {
    get state() { return state; },
    get fullscreen() { return isFullscreen(); },
    get topLevelBrowser() { return isTopLevelBrowser(); },
    get inAppWebView() { return isInAppWebView(); },
    get soundUnlockVisible() {
      return document.getElementById("btnSoundUnlock").classList.contains("on");
    },
    unlockAudio: unlockAudio,
    get selectMusicPlaying() {
      return state === "hero" && !selectAudio.paused;
    },
    get selectMusicVolume() { return selectAudio.volume; },
    get selectMusicTime() { return selectAudio.currentTime; },
    get coverMusicPlaying() {
      return state === "cover" && !sharkAudio.paused;
    },
    get coverMusicVolume() { return sharkAudio.volume; },
    get tvMode() { return tvMode; },
    get tvGuideOpen() { return tvGuideOpen; },
    get tvGuideVariant() { return tvGuideVariant; },
    get linkBlocked() { return linkBlocked(); },
    get linkBlocksFullscreen() { return linkBlocksFullscreen(); },
    get linkBlocksGamepad() { return linkBlocksGamepad(); },
    get nativeLandscape() { return isNativeLandscape(); },
    get manualLand() { return manualLand; },
    get embeddedLand() { return embeddedLand; },
    toggleFullscreen: toggleFullscreen,
    get lives() { return lives; },
    get score() { return currentScore(); },
    get damageTaken() { return damageTaken; },
    get bestScore() { return bestScore; },
    get victory() { return victory; },
    get elapsed() { return elapsed; },
    get attackPhase() { return attack ? attack.phase : null; },
    get inBase() { return player ? !!playerInBase() : false; },
    get showerOn() { return !!shower; },
    get winT() { return winT; },
    get caughtT() { return caughtT; },
    get caughtSmoke() {
      return state === "caughtScene"
        ? clamp((caughtT - CAUGHT_FART_T) / PUM_DUR, 0, 1) : 0;
    },
    get gosmaoMirror() { return attackFartMirror(); },
    get caughtCause() { return caughtCause; },
    get view() { return { W: W, H: H, scale: viewScale, groundY: groundY, cssW: cssW, cssH: cssH, dpr: renderDPR(), perfScale: perfScale, canvasW: canvas.width, canvasH: canvas.height }; },
    get bases() { return bases.map(function (b) { return { x: b.x, w: b.w }; }); },
    get cones() { return cones.map(function (c) { return c.x; }); },
    get muds() { return muds.map(function (m) { return { x: m.x, w: m.w }; }); },
    get playerX() { return player ? player.x : null; },
    get playerY() { return player ? player.y : null; },
    get playerVX() { return player ? player.vx : null; },
    get playerVY() { return player ? player.vy : null; },
    get locked() { return player ? !!player.baseLock : false; },
    get fall() { return player ? player.fall : 0; },
    get inMud() { return player ? player.inMud : false; },
    get invuln() { return player ? player.invuln : 0; },
    get mudLevel() { return mudLevel; },
    get mudDirty() { return mudDirty; },
    get mudHits() { return mudHits; },
    get gosmaoX() { return gosmao ? gosmao.x : null; },
    get gosmaoWaiting() { return gosmao ? !!gosmao.waiting : false; },
    get gosmaoRunPhase() { return gosmao ? gosmao.runPhase : 0; },
    get chaseRatio() { return chaseRatio; },
    get sharkPlaying() { return !sharkAudio.paused; },
    get sharkVol() { return sharkAudio.volume; },
    get bgPlaying() { return !sharkAudio.paused; },
    get bgVol() { return sharkAudio.volume; },
    get bgLoop() { return sharkAudio.loop; },
    get bgSrc() { return sharkAudio.src; },
    get bgTime() { return sharkAudio.currentTime; },
    get pumPlaying() { return !pumAudio.paused; },
    get pumLoop() { return pumAudio.loop; },
    get pumVol() { return pumAudio.volume; },
    get pumTime() { return pumAudio.currentTime; },
    get pumSrc() { return pumAudio.src; },
    get pumDur() { return pumAudio.duration; },
    get voicePlaying() { return voiceSpeaking(); },
    get voiceTime() { return voice.currentTime; },
    get baseExitT() { return baseExitT; },
    get baseExitArmed() { return baseExitArmed; },
    get burpWarnT() { return burpWarnT; },
    get burps() { return burps.map(function (b) { return { x: b.x, y: b.y, r: b.r, vx: b.vx }; }); },
    get gosmaoGap() {
      return (player && gosmao) ? player.x - (gosmao.x + gosmaoH() * 0.56) : null;
    },
    get scrollSpeed() { return scrollSpeed; },
    get hero() { return selectedHero; },
    get items() { return items.map(function (it) { return { x: it.x, y: it.y, type: it.type }; }); },
    get idleTime() { return idleTime; },
    get pressureMul() { return pressureMul; },
    get diffStage() { return diffStage; },
    get nextAttackAt() { return nextAttackAt; },
    get nextBurpAt() { return nextBurpAt; },
    get runPhase() { return player ? player.runPhase : 0; },
    get heroFrameNow() { return player ? heroFrame(player) : null; },
    get heroRunFrameNow() { return player ? heroRunFrame(player) : null; },
    get coins() { return shop.coins; },
    get coinsEarned() { return coinsEarned; },
    get defeats() { return shop.defeats; },
    get ownedOutfits() { return shop.owned.slice(); },
    get equippedOutfits() { return { kal: shop.equipped.kal, miah: shop.equipped.miah }; },
    get outfit() { return shop.equipped[selectedHero]; },
    openShop: function (from) { openShop(from || state); },
    closeShop: closeShop,
    buyOutfit: buyOutfit,
    equipOutfit: equipOutfit,
    addCoins: function (n) { shop.coins += n; saveShop(); refreshShopLabels(); if (state === "shop") renderShop(); },
    get padConnected() { return padConnected; },
    get padFocus() {
      return padFocusEl
        ? (padFocusEl.id || padFocusEl.getAttribute("data-id") ||
           padFocusEl.getAttribute("data-hero")) : null;
    },
    get padInput() {
      return { left: padInput.left, right: padInput.right, down: padInput.down };
    },
    pollGamepad: pollGamepad,
    get manualLand() { return manualLand; },
    get manualFlip() { return manualFlip; },
    get embeddedLand() { return embeddedLand; },
    get nativeLocked() { return nativeLocked; },
    toggleLand: toggleLand,
    setManualLand: setManualLand,
    setEmbeddedLand: setEmbeddedLand,
    start: function (hero) { selectedHero = hero || "kal"; startGame(); },
    jump: doJump,
    setElapsed: function (s) { elapsed = s; },
    forceAttack: function () { if (state === "playing" && !attack) startWarning(); },
    forceBurp: function () { if (state === "playing") doBurp(); },
    forceCone: function () {
      if (state === "playing" && player) {
        cones.push({ x: player.x + player.w / 2 + 90, hit: false, knocked: false, knockT: 0 });
      }
    },
    forceMud: function () {
      if (state === "playing" && player) {
        muds.push({ x: player.x + player.w / 2 - 60, w: 270, seed: 7, id: ++mudSeq });
      }
    },
    forceSoap: function () {
      if (state === "playing" && player) {
        items.push({ x: player.x + player.w / 2 + 90, y: player.y + player.h / 2, type: "soap", ph: 0 });
      }
    },
    forceHeart: function (dx, dy) {
      if (state === "playing" && player) {
        items.push({ x: player.x + player.w / 2 + (dx === undefined ? 90 : dx),
          y: player.y + player.h / 2 + (dy === undefined ? 0 : dy), type: "heart", ph: 0 });
      }
    },
    forceItemAt: function (type, dx, dy) {
      if (state === "playing" && player) {
        items.push({ x: player.x + player.w / 2 + (dx || 0),
          y: player.y + player.h / 2 + (dy || 0), type: type || "soap", ph: 0 });
      }
    },
    forceShowerItem: function () {
      if (state === "playing" && player) {
        items.push({ x: player.x + player.w / 2 + 90, y: player.y + player.h / 2, type: "shower", ph: 0 });
      }
    },
    forceCatch: function (cause) { if (state === "playing") startCatch(cause || "alcancou"); },
    forceWin: function () {
      if (state === "playing") { shower = { x: W * 0.62 }; startWinScene(); }
    },
    skipWin: finishWinScene
  };
})();

