// =========================================================
// FLÂMULA "VOLTAR PORTFÓLIO" AO VENTO
// A cauda do avião fica parada (é o "mastro").
// A faixa de papel ondula como tecido, igual à flâmula antiga.
//
// A faixa é redesenhada menor que no PNG (só ela, o avião
// mantém o tamanho), e o desenho é recortado no topo para
// encostar no canto superior esquerdo.
// =========================================================
(function () {
    const img = document.querySelector('.img-flamula');
    if (!img) {
        console.error('❌ Flâmula: elemento .img-flamula NÃO encontrado no HTML');
        return;
    }

    // ------------------------- AJUSTES -------------------------
    const FAIXA_INICIO = 0.3064;  // onde a faixa começa (fração da largura do PNG)
    const FAIXA_ESCALA = 0.66;    /* tamanho da faixa: 1 = original | 0.66 = 34% menor
                                     mexa aqui para a faixa crescer/diminuir */
    const ANCORA_Y = 0.626;       // altura da corda (a faixa encolhe em volta dela)
    const RECORTE_TOPO = 0.028;   // tira o vazio acima do desenho
    const ONDAS = 1.45;           // quantas ondas cabem na faixa
    const VELOCIDADE = 1.5;       // rad/s (maior = mais rápido)
    const FORCA_ALTURA = 0.075;   // força da onda (fração da altura do desenho)
    const FATIA = 2;              // largura de cada fatia, em pixels
    // -----------------------------------------------------------

    const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Caminhos tentados em ordem. O primeiro é o que está no HTML.
    // Os outros cobrem o caso do arquivo ter sido salvo com outro nome/pasta.
    const caminhos = [];
    function tentarCaminho(c) {
        if (c && caminhos.indexOf(c) === -1) caminhos.push(c);
    }
    tentarCaminho(img.getAttribute('src'));
    tentarCaminho('imagens/botao_voltar.png');
    tentarCaminho('botao_voltar.png');
    tentarCaminho('imagens/botao-voltar.png');
    tentarCaminho('botao-voltar.png');
    tentarCaminho('imagens/botao_voltar_3ec376cf.png');
    tentarCaminho('botao_voltar_3ec376cf.png');

    // curva suave: 0 na corda, 1 já dentro da faixa
    function suave(v) {
        v = Math.min(1, Math.max(0, v));
        return v * v * (3 - 2 * v);
    }

    function montar(original) {
        const L = original.naturalWidth;
        const A = original.naturalHeight;
        if (!L || !A) {
            console.error('❌ Flâmula: imagem carregou sem dimensões.');
            return;
        }

        // ---------- ETAPA 1: redesenha a arte com a faixa menor ----------
        const x0 = Math.round(L * FAIXA_INICIO);
        const ancoraY = A * ANCORA_Y;
        const topo = Math.round(A * RECORTE_TOPO);

        const baseW = Math.round(x0 + (L - x0) * FAIXA_ESCALA);
        const baseH = Math.round(ancoraY + (A - ancoraY) * FAIXA_ESCALA) - topo;

        const base = document.createElement('canvas');
        base.width = baseW;
        base.height = baseH;
        const b = base.getContext('2d');
        if (!b) {
            console.error('❌ Flâmula: navegador sem suporte a canvas.');
            return;
        }

        // cauda + corda: tamanho original
        b.drawImage(original, 0, 0, x0, A, 0, -topo, x0, A);
        // faixa: reduzida, encolhendo em volta da corda
        b.drawImage(
            original,
            x0, 0, L - x0, A,
            x0, ancoraY * (1 - FAIXA_ESCALA) - topo, baseW - x0, A * FAIXA_ESCALA
        );

        // ---------- ETAPA 2: onda na faixa ----------
        const amplitude = baseH * FORCA_ALTURA;
        const inicio = x0 / baseW;

        const canvas = document.createElement('canvas');
        canvas.width = baseW;
        canvas.height = Math.ceil(baseH + amplitude * 2);
        canvas.className = img.className;
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', img.alt || 'Voltar ao Portfólio');

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            console.error('❌ Flâmula: navegador sem suporte a canvas. Mantendo imagem normal.');
            return;
        }

        img.replaceWith(canvas);
        console.log('✅ Flâmula ao vento ativada (' + baseW + 'x' + baseH + ')');

        function desenhar(tempo) {
            try {
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                for (let x = 0; x < baseW; x += FATIA) {
                    const u = x / baseW;
                    const rampa = suave((u - inicio) / 0.055);

                    // Cauda do avião e corda: desenho reto, sem onda
                    if (rampa <= 0.001) {
                        ctx.drawImage(
                            base,
                            x, 0, FATIA, baseH,
                            x, amplitude, FATIA, baseH
                        );
                        continue;
                    }

                    // 0 = começo da faixa | 1 = ponta solta (ondula mais)
                    const avanco = (u - inicio) / (1 - inicio);
                    const forca = rampa * (0.35 + 0.65 * avanco);

                    const fase = avanco * ONDAS * Math.PI * 2 - (tempo / 1000) * VELOCIDADE;
                    const s = Math.sin(fase);
                    const c = Math.cos(fase);

                    // sobe e desce
                    const deslocamentoY = s * amplitude * forca;
                    // leve esticada no pano (dá volume à dobra)
                    const esticada = 1 + 0.05 * forca * c;
                    const h = baseH * esticada;
                    const destinoY = amplitude + deslocamentoY - (h - baseH) / 2;

                    ctx.drawImage(
                        base,
                        x, 0, FATIA, baseH,
                        x, destinoY, FATIA, h
                    );

                    // sombra e luz nas dobras (efeito de tecido)
                    ctx.globalCompositeOperation = 'source-atop';
                    if (s > 0) {
                        ctx.fillStyle = 'rgba(60, 35, 15, ' + (s * 0.16 * forca) + ')';
                        ctx.fillRect(x, 0, FATIA, canvas.height);
                    } else {
                        ctx.fillStyle = 'rgba(255, 255, 255, ' + (-s * 0.16 * forca) + ')';
                        ctx.fillRect(x, 0, FATIA, canvas.height);
                    }
                    ctx.globalCompositeOperation = 'source-over';
                }
            } catch (erro) {
                console.error('❌ Flâmula: erro ao desenhar, parando.', erro);
                return;
            }

            if (!reduzirMovimento) requestAnimationFrame(desenhar);
        }

        requestAnimationFrame(desenhar);
    }

    // Tenta os caminhos um por um, sem travar a página se um falhar
    let indice = 0;
    function carregar() {
        if (indice >= caminhos.length) {
            console.error(
                '❌ Flâmula: não consegui carregar a imagem do botão. Caminhos tentados: ' +
                caminhos.join(' | ') +
                '. Coloque o arquivo em imagens/botao_voltar.png ou ajuste o src no index.html.'
            );
            return;
        }
        const src = caminhos[indice++];
        const teste = new Image();
        teste.onload = () => {
            try {
                img.src = src;      // mantém o <img> apontando para o arquivo certo
                montar(teste);
            } catch (erro) {
                console.error('❌ Flâmula: erro ao criar o efeito:', erro);
            }
        };
        teste.onerror = () => {
            console.warn('⚠️ Flâmula: não achei "' + src + '", tentando o próximo caminho…');
            carregar();
        };
        teste.src = src;
    }

    carregar();
})();
