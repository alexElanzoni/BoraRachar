// =========================================================
// SELO: tecido de seda ao vento + carimbo gigante ao clicar
// =========================================================
(function () {
    const selo = document.getElementById('btnVoltarPortfolio');

    if (!selo) {
        console.error('❌ Selo: #btnVoltarPortfolio NÃO encontrado no HTML');
        return;
    }

    const destino = selo.getAttribute('href');
    const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const appWrap = document.querySelector('.app-wrap');
    const imgFonte = selo.querySelector('img');

    let carimbando = false;
    let camadaAtual = null;

    console.log('✅ Selo pronto. Link: ' + destino);

    // =====================================================
    // PARTE 1: O TECIDO DE SEDA
    // =====================================================
    const SRC_W = 900;   // tamanho do tecido "esticado" (desenho de origem)
    const SRC_H = 650;
    const ATRASO_ENTRADA = 2300;  // ms: espera os avatares subirem
    const DURACAO_ENTRADA = 3400; // ms: tempo do voo até pousar

    function montarSeda(estampa) {
        // --- Desenha o tecido plano (seda marfim + carimbo) ---
        const tecido = document.createElement('canvas');
        tecido.width = SRC_W;
        tecido.height = SRC_H;
        const t = tecido.getContext('2d');

        const base = t.createLinearGradient(0, 0, SRC_W, SRC_H);
        base.addColorStop(0, '#FDF6E4');
        base.addColorStop(0.5, '#F4E8CC');
        base.addColorStop(1, '#E9D9B4');
        t.fillStyle = base;
        t.fillRect(0, 0, SRC_W, SRC_H);

        // fios do tecido, bem suaves
        t.strokeStyle = 'rgba(150,120,70,0.06)';
        t.lineWidth = 1;
        for (let y = 0; y < SRC_H; y += 6) {
            t.beginPath();
            t.moveTo(0, y);
            t.lineTo(SRC_W, y);
            t.stroke();
        }

        // brilho de seda
        const brilhoSeda = t.createLinearGradient(0, 0, SRC_W, 0);
        brilhoSeda.addColorStop(0, 'rgba(255,255,255,0)');
        brilhoSeda.addColorStop(0.3, 'rgba(255,255,255,0.35)');
        brilhoSeda.addColorStop(0.5, 'rgba(255,255,255,0)');
        brilhoSeda.addColorStop(0.8, 'rgba(255,255,255,0.25)');
        brilhoSeda.addColorStop(1, 'rgba(255,255,255,0)');
        t.fillStyle = brilhoSeda;
        t.fillRect(0, 0, SRC_W, SRC_H);

        // barra (acabamento da borda)
        t.strokeStyle = 'rgba(140,100,50,0.35)';
        t.lineWidth = 5;
        t.strokeRect(3, 3, SRC_W - 6, SRC_H - 6);

        // carimbo estampado
        const margem = 40;
        const w = SRC_W - margem * 2;
        const h = w * estampa.naturalHeight / estampa.naturalWidth;
        t.globalAlpha = 0.92;
        t.drawImage(estampa, margem, (SRC_H - h) / 2, w, h);
        t.globalAlpha = 1;

        // --- Canvas onde o tecido voa ---
        const tela = document.createElement('canvas');
        tela.id = 'canvasSeda';
        tela.setAttribute('aria-hidden', 'true');
        document.body.appendChild(tela);

        const ctx = tela.getContext('2d');
        if (!ctx) {
            console.error('❌ Seda: navegador sem suporte a canvas');
            return;
        }

        const buf = document.createElement('canvas'); // etapa intermediária
        const bctx = buf.getContext('2d');

        let dpr = 1, restX = 0, restY = 0, panoW = 0, panoH = 0, ampY = 0, bufHcss = 0;

        function medir() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            const regW = Math.min(620, window.innerWidth);
            const regH = Math.min(560, window.innerHeight);

            tela.style.width = regW + 'px';
            tela.style.height = regH + 'px';
            tela.width = Math.round(regW * dpr);
            tela.height = Math.round(regH * dpr);

            const r = selo.getBoundingClientRect();
            panoW = r.width || 200;
            panoH = panoW * SRC_H / SRC_W;
            restX = r.left + r.width / 2 - (window.innerWidth - regW);
            restY = r.top + r.height / 2;

            ampY = panoH * 0.16;
            bufHcss = panoH + ampY * 2;
            buf.width = Math.round(panoW * dpr);
            buf.height = Math.round(bufHcss * dpr);
        }
        medir();
        window.addEventListener('resize', medir);

        let ultimo = performance.now();
        let tt = 0;        // "relógio" do vento
        let vel = 1;       // velocidade (diminui no mouse)
        let escala = 1;

        function desenhar(agora) {
            try {
                const dt = Math.min(0.05, (agora - ultimo) / 1000);
                ultimo = agora;

                const sobMouse = selo.matches(':hover');
                vel += ((sobMouse ? 0.35 : 1) - vel) * Math.min(1, dt * 4);
                const alvoEscala = carimbando ? 0.9 : (sobMouse ? 1.08 : 1);
                escala += (alvoEscala - escala) * Math.min(1, dt * 8);
                tt += dt * vel;

                // Progresso do voo de entrada (0 = fora da tela, 1 = pousou)
                const p = menosMovimento
                    ? 1
                    : Math.min(1, Math.max(0, (agora - ATRASO_ENTRADA) / DURACAO_ENTRADA));

                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.clearRect(0, 0, tela.width, tela.height);

                if (p > 0) {
                    const e = 1 - Math.pow(1 - p, 3);
                    const voo = 1 - e;       // 1 = começando | 0 = pousado
                    const onda = 1 + voo * 1.4; // mais agitado enquanto voa

                    // --- ETAPA 1: ondas na vertical (fatias verticais) ---
                    const colunas = 96;
                    const cw = buf.width;
                    const ch = Math.round(panoH * dpr);
                    const desloc = Math.round(ampY * dpr);
                    const sw = cw / colunas;

                    bctx.clearRect(0, 0, buf.width, buf.height);

                    for (let i = 0; i < colunas; i++) {
                        const u = i / colunas;
                        const fase = u * Math.PI * 2 * 1.1 - tt * 1.7 + 0.8 * Math.sin(tt * 0.6);
                        const forca = 0.55 + 0.45 * u;   // a ponta solta ondula mais
                        const s = Math.sin(fase);
                        const c = Math.cos(fase);

                        const dyy = desloc * 0.9 * forca * onda * s;
                        const altura = ch * (1 + 0.08 * forca * c * onda);
                        const srcLargura = Math.min(SRC_W / colunas + 1, SRC_W - u * SRC_W);

                        bctx.drawImage(
                            tecido,
                            u * SRC_W, 0, srcLargura, SRC_H,
                            i * sw, desloc + dyy - (altura - ch) / 2, sw + 1, altura
                        );

                        // luz e sombra nas dobras
                        const sombra = Math.max(0, -c) * 0.28 * forca;
                        const luz = Math.max(0, c) * 0.22 * forca;
                        bctx.globalCompositeOperation = 'source-atop';
                        if (sombra > 0.01) {
                            bctx.fillStyle = 'rgba(70,45,20,' + sombra + ')';
                            bctx.fillRect(i * sw, 0, sw + 1, buf.height);
                        }
                        if (luz > 0.01) {
                            bctx.fillStyle = 'rgba(255,255,255,' + luz + ')';
                            bctx.fillRect(i * sw, 0, sw + 1, buf.height);
                        }
                        bctx.globalCompositeOperation = 'source-over';
                    }

                    // --- Caminho do tecido: à deriva, nunca repete igual ---
                    const derivaX = 16 * Math.sin(tt * 0.55) + 9 * Math.sin(tt * 1.17 + 1.3);
                    const derivaY = 11 * Math.sin(tt * 0.42 + 2) + 7 * Math.sin(tt * 0.93 + 0.4);
                    const giro = 0.10 * Math.sin(tt * 0.47 + 0.6) + 0.05 * Math.sin(tt * 1.31) - 0.05;

                    // Voo de entrada: vem de fora, em curva, girando
                    const entraX = voo * 540 + Math.sin(voo * 6) * 50 * voo;
                    const entraY = -voo * 360 + Math.sin(voo * 8 + 1) * 70 * voo;
                    const entraGiro = voo * 3.2;

                    // --- ETAPA 2: ondas na horizontal (fatias horizontais) ---
                    ctx.save();
                    ctx.translate(restX + derivaX + entraX, restY + derivaY + entraY);
                    ctx.rotate(giro + entraGiro);
                    ctx.scale(escala, escala);
                    ctx.globalAlpha = Math.min(1, p * 8);

                    const linhas = 90;
                    const sh = buf.height / linhas;
                    const ampX = panoW * 0.07 * onda;

                    for (let j = 0; j < linhas; j++) {
                        const v = j / linhas;
                        const fase2 = v * Math.PI * 2 * 1.3 - tt * 1.2 + 1.1;
                        const forca2 = 0.5 + 0.5 * Math.sin(v * Math.PI);
                        const dx = ampX * forca2 * Math.sin(fase2);

                        ctx.drawImage(
                            buf,
                            0, j * sh, buf.width, sh + 1,
                            -panoW / 2 + dx, -bufHcss / 2 + v * bufHcss, panoW, bufHcss / linhas + 0.8
                        );
                    }
                    ctx.restore();
                }
            } catch (erro) {
                console.error('❌ Seda: erro ao desenhar, parando.', erro);
                return;
            }

            if (!menosMovimento) requestAnimationFrame(desenhar);
        }

        requestAnimationFrame(desenhar);
        console.log('✅ Seda ao vento ativada');
    }

    if (!imgFonte) {
        console.error('❌ Selo: não achei a <img> dentro do link. Confira o index.html');
    } else {
        const estampa = new Image();
        estampa.onerror = () => console.error('❌ Seda: imagem não achou -> ' + imgFonte.getAttribute('src'));
        estampa.onload = () => {
            try {
                montarSeda(estampa);
            } catch (erro) {
                console.error('❌ Seda: erro ao montar o tecido:', erro);
            }
        };
        estampa.src = imgFonte.src;
    }

    // =====================================================
    // PARTE 2: CARIMBO GIGANTE AO CLICAR
    // =====================================================
    function criarCarimboGigante() {
        const desenho = selo.querySelector('svg, img');
        if (!desenho) {
            console.error('❌ Selo: não achei o desenho (svg ou img) dentro do selo');
            return null;
        }

        const camada = document.createElement('div');
        camada.className = 'carimbo-gigante-camada';
        camada.setAttribute('aria-hidden', 'true');

        const carimbo = document.createElement('div');
        carimbo.className = 'carimbo-gigante';
        carimbo.appendChild(desenho.cloneNode(true));

        camada.appendChild(carimbo);
        document.body.appendChild(camada);
        return camada;
    }

    function irParaPortfolio() {
        console.log('➡️ Indo para: ' + destino);
        window.location.href = destino;
    }

    selo.addEventListener('click', (e) => {
        try {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;

            e.preventDefault();

            if (carimbando) return;
            carimbando = true;

            selo.classList.add('carimbando');

            if (menosMovimento) {
                setTimeout(irParaPortfolio, 200);
                return;
            }

            camadaAtual = criarCarimboGigante();
            if (!camadaAtual) {
                irParaPortfolio();
                return;
            }
            console.log('🛂 CARIMBADO!');

            setTimeout(() => {
                if (appWrap) {
                    appWrap.classList.add('tela-tremendo');
                    setTimeout(() => appWrap.classList.remove('tela-tremendo'), 300);
                }
            }, 280);

            setTimeout(() => {
                if (camadaAtual) camadaAtual.classList.add('saindo');
            }, 1250);

            setTimeout(irParaPortfolio, 1550);
        } catch (erro) {
            console.error('❌ Selo: erro ao carimbar, indo direto.', erro);
            irParaPortfolio();
        }
    });

    // Se a pessoa voltar com o botão "voltar" do navegador, limpa a tela
    window.addEventListener('pageshow', (e) => {
        if (!e.persisted) return;
        console.log('↩️ Página restaurada, limpando o carimbo');
        carimbando = false;
        selo.classList.remove('carimbando');
        if (camadaAtual) {
            camadaAtual.remove();
            camadaAtual = null;
        }
    });
})();