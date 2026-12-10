// =========================================================
// TELA 2 (GASTOS) — FUNDO LITORAL + LUZES CALIBRADAS
// =========================================================
(function () {
    // ---------------- 1. IMAGEM DE FUNDO ----------------
    const nomes = ['fundos-gastos', 'fundos_gastos', 'fundo-gastos', 'fundo_gastos',
                   'fundogastos', 'fundos gastos', 'fundo gastos'];
    const pastas = ['imagens/', ''];
    const extensoes = ['.jpg', '.jpeg', '.png', '.webp'];

    const candidatos = [];
    nomes.forEach(nome => {
        extensoes.forEach(ext => {
            pastas.forEach(pasta => {
                const c = pasta + nome + ext;
                if (candidatos.indexOf(c) === -1) candidatos.push(c);
            });
        });
    });

    const MODO = 'cover';
    const raiz = document.documentElement;
    raiz.style.setProperty('--fundo-size', MODO);

    const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let geo = null;
    let corte = { esq: 0, topo: 0, larg: 1, alt: 1 };
    let achou = false;
    let indice = 0;

    // ---------------- 2. TIRAR A BORDA BRANCA ----------------
    function acharBordas(img) {
        const LIMITE = 0.25;
        const CLARO = 205;
        const W = img.naturalWidth;
        const H = img.naturalHeight;

        const fator = Math.min(1, 800 / Math.max(W, H));
        const w = Math.max(1, Math.round(W * fator));
        const h = Math.max(1, Math.round(H * fator));

        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true });
        if (!x) return null;
        x.drawImage(img, 0, 0, w, h);

        let dados;
        try {
            dados = x.getImageData(0, 0, w, h).data;
        } catch (erro) {
            return null;
        }

        function claro(i) {
            return dados[i] >= CLARO && dados[i + 1] >= CLARO && dados[i + 2] >= CLARO;
        }
        function linhaBranca(y) {
            let ok = 0;
            for (let xx = 0; xx < w; xx++) if (claro((y * w + xx) * 4)) ok++;
            return ok / w >= 0.90;
        }
        function colunaBranca(xx) {
            let ok = 0;
            for (let y = 0; y < h; y++) if (claro((y * w + xx) * 4)) ok++;
            return ok / h >= 0.90;
        }

        let topo = 0, base = 0, esq = 0, dir = 0;
        while (topo < h * LIMITE && linhaBranca(topo)) topo++;
        while (base < h * LIMITE && linhaBranca(h - 1 - base)) base++;
        while (esq < w * LIMITE && colunaBranca(esq)) esq++;
        while (dir < w * LIMITE && colunaBranca(w - 1 - dir)) dir++;

        if (topo + base + esq + dir === 0) return null;

        const folga = Math.max(2, Math.round(Math.min(w, h) * 0.004));
        if (topo > 0) topo += folga;
        if (base > 0) base += folga;
        if (esq > 0) esq += folga;
        if (dir > 0) dir += folga;

        return {
            esq: esq / w,
            topo: topo / h,
            larg: 1 - (esq + dir) / w,
            alt: 1 - (topo + base) / h
        };
    }

    function usarOriginal(img, caminho) {
        corte = { esq: 0, topo: 0, larg: 1, alt: 1 };
        geo = { w: img.naturalWidth, h: img.naturalHeight, origW: img.naturalWidth, origH: img.naturalHeight };
        raiz.style.setProperty('--fundo-gastos', 'url("' + caminho + '")');
        desenhar(performance.now() / 1000);
    }

    function aplicarFundo(img, caminho) {
        let bordas = null;
        try {
            bordas = acharBordas(img);
        } catch (erro) {}

        if (!bordas) {
            usarOriginal(img, caminho);
            return;
        }

        try {
            const W = img.naturalWidth;
            const H = img.naturalHeight;
            const sx = Math.round(bordas.esq * W);
            const sy = Math.round(bordas.topo * H);
            const sw = Math.max(1, Math.round(bordas.larg * W));
            const sh = Math.max(1, Math.round(bordas.alt * H));

            const c = document.createElement('canvas');
            c.width = sw;
            c.height = sh;
            const x = c.getContext('2d');
            x.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

            c.toBlob(blob => {
                if (!blob) {
                    usarOriginal(img, caminho);
                    return;
                }
                const url = URL.createObjectURL(blob);
                corte = bordas;
                geo = { w: sw, h: sh, origW: W, origH: H };
                raiz.style.setProperty('--fundo-gastos', 'url("' + url + '")');
                desenhar(performance.now() / 1000);
            }, 'image/jpeg', 0.93);
        } catch (erro) {
            usarOriginal(img, caminho);
        }
    }

    function tentar() {
        if (achou || indice >= candidatos.length) return;
        const caminho = candidatos[indice++];
        const teste = new Image();
        teste.onload = () => {
            achou = true;
            aplicarFundo(teste, caminho);
        };
        teste.onerror = tentar;
        teste.src = caminho;
    }

    // ---------------- 3. LUZES CALIBRADAS ----------------
    const LUZES = [
        { nome: 'lua', x: 56.8, y: 11.1, r: 5.6, f: 0.95, cor: [215, 232, 255] },
        { nome: 'poste da calçada', x: 46.2, y: 53.5, r: 4, f: 1, cor: [255, 200, 132] },
        { nome: 'poste da orla', x: 56.5, y: 11.3, r: 2.6, f: 0.75, cor: [255, 203, 140] },
        { nome: 'lanterna da casa', x: 92.1, y: 47.4, r: 2.4, f: 0.8, cor: [255, 198, 130] },
        { nome: 'lanterna da varanda', x: 89, y: 50.8, r: 2, f: 0.66, cor: [255, 198, 130] },
        { nome: 'restaurante 1', x: 48.2, y: 11.8, r: 2.4, f: 0.7, cor: [255, 196, 126] },
        { nome: 'restaurante 2', x: 73, y: 13.2, r: 2.2, f: 0.66, cor: [255, 196, 126] },
        { nome: 'loja 1', x: 27.2, y: 18.5, r: 2, f: 0.55, cor: [255, 200, 132] },
        { nome: 'loja 2', x: 83.4, y: 6.4, r: 2, f: 0.55, cor: [255, 200, 132] },
        { nome: 'loja 3', x: 92.9, y: 9, r: 1.8, f: 0.52, cor: [255, 200, 132] },
        { nome: 'casa no morro 1', x: 26.9, y: 24.9, r: 1.7, f: 0.55, cor: [255, 198, 128] },
        { nome: 'casa no morro 2', x: 61.4, y: 31.6, r: 1.7, f: 0.55, cor: [255, 198, 128] },
        { nome: 'casa no morro 3', x: 64, y: 30, r: 1.6, f: 0.52, cor: [255, 198, 128] },
        { nome: 'casa no morro 4', x: 66.6, y: 28.4, r: 1.6, f: 0.5, cor: [255, 198, 128] },
        { nome: 'casa no morro 5', x: 69.2, y: 26.2, r: 1.5, f: 0.48, cor: [255, 198, 128] },
        { nome: 'casa no morro 6', x: 71.8, y: 24.4, r: 1.5, f: 0.46, cor: [255, 198, 128] },
        { nome: 'casa alta', x: 92.6, y: 22.8, r: 1.5, f: 0.44, cor: [255, 198, 128] },
        { nome: 'casa à direita 1', x: 86.4, y: 33.6, r: 1.8, f: 0.52, cor: [255, 198, 128] },
        { nome: 'casa à direita 2', x: 97.9, y: 27.6, r: 1.6, f: 0.48, cor: [255, 198, 128] },
        { nome: 'casa à direita 3', x: 77.2, y: 68, r: 1.8, f: 0.5, cor: [255, 198, 128] },
        { nome: 'café 1', x: 80.5, y: 82, r: 2.2, f: 0.52, cor: [255, 202, 140] },
        { nome: 'café 2', x: 88.5, y: 80.2, r: 2, f: 0.48, cor: [255, 202, 140] },
        { nome: 'café 3', x: 96.2, y: 87.9, r: 2.2, f: 0.5, cor: [255, 202, 140] },
        { nome: 'árvore 1', x: 20.5, y: 22, r: 1.8, f: 0.5, cor: [255, 212, 150] },
        { nome: 'árvore 2', x: 68.6, y: 62.1, r: 1.8, f: 0.48, cor: [255, 212, 150] },
        { nome: 'barco grande', x: 17, y: 58.8, r: 2, f: 0.62, cor: [255, 205, 145] },
        { nome: 'barco do meio', x: 25.9, y: 45.9, r: 1.7, f: 0.52, cor: [255, 205, 145] },
        { nome: 'barco pequeno', x: 1, y: 8.1, r: 1.4, f: 0.45, cor: [255, 205, 145] },
        { nome: 'costa 1', x: 3.1, y: 34.2, r: 1.1, f: 0.38, cor: [255, 205, 150] },
        { nome: 'costa 2', x: 5.2, y: 35.8, r: 1.1, f: 0.34, cor: [255, 205, 150] },
        { nome: 'costa 3', x: 9.6, y: 38.1, r: 1, f: 0.32, cor: [255, 205, 150] }
    ];

    LUZES.forEach((l, i) => {
        l.fase = (i * 2.399) % (Math.PI * 2);
        l.vel = 0.7 + (i % 5) * 0.19;
    });

    const REFLEXOS = [];

    // ---------------- 4. CANVAS E DESENHO ----------------
    const canvas = document.createElement('canvas');
    canvas.id = 'canvasLuzes';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let largura = 0;
    let altura = 0;
    let dpr = 1;

    function cor(c, a) {
        return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, a)) + ')';
    }

    function redimensionar() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        largura = window.innerWidth;
        altura = window.innerHeight;
        canvas.width = Math.round(largura * dpr);
        canvas.height = Math.round(altura * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function obterRetanguloImagem() {
        const iw = geo ? geo.w : 1600;
        const ih = geo ? geo.h : 900;
        const escala = (MODO === 'contain')
            ? Math.min(largura / iw, altura / ih)
            : Math.max(largura / iw, altura / ih);

        const rw = iw * escala;
        const rh = ih * escala;
        const rx = (largura - rw) / 2;
        const ry = (altura - rh) / 2;
        return { rx, ry, rw, rh };
    }

    function paraTela(xPct, yPct) {
        const { rx, ry, rw, rh } = obterRetanguloImagem();
const nx = ((xPct / 100) - corte.esq) / corte.larg;
const ny = ((yPct / 100) - corte.topo) / corte.alt;
return {
x: rx + nx * rw,
y: ry + ny * rh,
rw
};
}
function desenhar(t) {
if (!ctx || !largura) return;
ctx.clearRect(0, 0, largura, altura);
if (!document.body.classList.contains('fundo-papel')) return;
ctx.save();
ctx.globalCompositeOperation = 'screen';
LUZES.forEach(l => {
const p = paraTela(l.x, l.y);
const pulso = reduzirMovimento ? 1 : (0.85 + 0.15 * Math.sin(t * l.vel + l.fase));
const raio = (l.r / 100) * p.rw * pulso;
const forca = l.f * pulso;
const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, raio);
grad.addColorStop(0, cor(l.cor, forca));
grad.addColorStop(0.4, cor(l.cor, forca * 0.45));
grad.addColorStop(1, cor(l.cor, 0));
ctx.fillStyle = grad;
ctx.beginPath();
ctx.arc(p.x, p.y, raio, 0, Math.PI * 2);
ctx.fill();
});
REFLEXOS.forEach((ref, idx) => {
const p = paraTela(ref.x, ref.y);
const onda = reduzirMovimento ? 0 : Math.sin(t * 1.6 + idx) * 2.5;
const rx = (ref.r / 100) * p.rw;
const ry = (ref.alt / 100) * p.rw;
const grad = ctx.createRadialGradient(p.x + onda, p.y + ry * 0.5, 1, p.x, p.y + ry * 0.5, ry);
grad.addColorStop(0, 'rgba(255, 205, 140, ' + (ref.f * 0.65) + ')');
grad.addColorStop(1, 'rgba(255, 205, 140, 0)');
ctx.fillStyle = grad;
ctx.beginPath();
ctx.ellipse(p.x + onda, p.y + ry * 0.5, rx, ry, 0, 0, Math.PI * 2);
ctx.fill();
});
ctx.restore();
}
function loop(agora) {
desenhar(agora / 1000);
requestAnimationFrame(loop);
}
// ---------------- INICIALIZAÇÃO ----------------
window.addEventListener('resize', redimensionar);
redimensionar();
tentar();
requestAnimationFrame(loop);
})();