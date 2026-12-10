// =========================================================
// EFEITOS: hélices girando + luzes do avião
// =========================================================
(function () {
    const palco = document.getElementById('palcoEfeitos');
    const canvas = document.getElementById('canvasHelices');
    const btnVoltar = document.getElementById('btnVoltarPortfolio');

    if (!btnVoltar) {
        console.error('❌ Botão "Voltar ao Portfólio" NÃO encontrado no HTML');
    } else {
        console.log('✅ Botão voltar pronto. Link: ' + btnVoltar.getAttribute('href'));
    }

    if (!palco || !canvas) {
        console.error('❌ Efeitos: #palcoEfeitos ou #canvasHelices NÃO encontrado no HTML');
        return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        console.error('❌ Efeitos: navegador sem suporte a canvas');
        return;
    }

    // ---------------------------------------------------------
    // HÉLICES (já ajustadas por você)
    // ---------------------------------------------------------
    const helices = [
        { nome: 'hélice 1', x: 50.7, y: 28.6, raio: 2.8, inclinacao: -12 },
        { nome: 'hélice 2', x: 59.3, y: 37.4, raio: 3.0, inclinacao: -12 }
    ];

    // ---------------------------------------------------------
    // LUZES (posição em % da imagem do avião)
    // tipo: nav = pisca suave | strobe = flash duplo | pouso = pulsa devagar
    // ---------------------------------------------------------
    const luzes = [
        { nome: 'asa esquerda (vermelha)', tipo: 'nav',    cor: [255, 40, 40],   x: 32.6, y: 20.8, raio: 1.1 },
        { nome: 'asa direita (verde)',     tipo: 'nav',    cor: [40, 255, 90],   x: 62.8, y: 47.6, raio: 1.1 },
        { nome: 'cauda (strobe branco)',   tipo: 'strobe', cor: [255, 255, 255], x: 31.3, y: 55.7, raio: 1.6 },
        { nome: 'nariz (farol)',           tipo: 'pouso',  cor: [255, 240, 200], x: 64.4, y: 19.2, raio: 1.4 }
    ];

    // ---------------------------------------------------------
    // JANELAS: várias luzinhas em linha, entre o início e o fim
    // ---------------------------------------------------------
    const janelas = {
        quantidade: 8,
        cor: [255, 214, 120],
        raio: 0.45,
        inicio: { nome: 'janelas (início)', x: 44.0, y: 48.4 },
        fim:    { nome: 'janelas (fim)',    x: 52.0, y: 35.7 }
    };

    // Tudo que dá para mexer no modo ajuste (teclas 1 a 8)
    const alvos = [...helices, ...luzes, janelas.inicio, janelas.fim];

    const modoAjuste = window.location.search.includes('ajuste');
    const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let razao = 2016 / 1134;
    let largura = 0;
    let altura = 0;
    let selecionada = 0;

    function ajustarPalco() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let w, h;

        if (vw / vh > razao) {
            w = vw;
            h = vw / razao;
        } else {
            h = vh;
            w = vh * razao;
        }

        palco.style.width = w + 'px';
        palco.style.height = h + 'px';
        palco.style.left = (vw - w) / 2 + 'px';
        palco.style.top = (vh - h) / 2 + 'px';

        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        largura = w;
        altura = h;
    }

    const teste = new Image();
    teste.onload = () => {
        razao = teste.naturalWidth / teste.naturalHeight;
        console.log('✅ Imagem do avião: proporção ' + razao.toFixed(2));
        ajustarPalco();
    };
    teste.onerror = () => console.error('❌ aviao.jpg NÃO achou. Confira a pasta imagens/');
    teste.src = 'imagens/aviao.jpg';

    window.addEventListener('resize', ajustarPalco);
    ajustarPalco();

    // ---------------------------------------------------------
    // HÉLICE
    // ---------------------------------------------------------
    function desenharHelice(h, tempo) {
        const cx = (h.x / 100) * largura;
        const cy = (h.y / 100) * altura;
        const R = (h.raio / 100) * largura;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((h.inclinacao * Math.PI) / 180);
        ctx.scale(0.4, 1);

        ctx.beginPath();
        ctx.arc(0, 0, R, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(70, 50, 40, 0.12)';
        ctx.fill();

        const giro = tempo * 0.02;
        for (let i = 0; i < 7; i++) {
            const alpha = 0.30 * (1 - i / 7);
            for (let p = 0; p < 3; p++) {
                const ang = giro - i * 0.22 + p * ((Math.PI * 2) / 3);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(ang) * R, Math.sin(ang) * R);
                ctx.strokeStyle = 'rgba(25, 15, 10, ' + alpha + ')';
                ctx.lineWidth = R * 0.16;
                ctx.lineCap = 'round';
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    // ---------------------------------------------------------
    // BRILHO: uma bolinha de luz com centro claro e borda suave
    // ---------------------------------------------------------
    function brilho(x, y, R, cor, forca) {
        if (forca <= 0.01) return;
        const rgb = cor.join(',');
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, 'rgba(255,255,255,' + forca + ')');
        g.addColorStop(0.25, 'rgba(' + rgb + ',' + (forca * 0.9) + ')');
        g.addColorStop(1, 'rgba(' + rgb + ',0)');

        ctx.save();
        ctx.globalCompositeOperation = 'lighter'; // soma luz, como luz de verdade
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Quanto a luz está acesa agora (0 = apagada, 1 = forte)
    function forcaDaLuz(tipo, tempo) {
        if (tipo === 'nav') {
            const onda = 0.5 + 0.5 * Math.sin(tempo * 0.004);
            return 0.15 + 0.85 * onda * onda;
        }
        if (tipo === 'strobe') {
            const fase = tempo % 1800;
            const flash1 = fase < 90;
            const flash2 = fase > 220 && fase < 310;
            return (flash1 || flash2) ? 1 : 0;
        }
        if (tipo === 'pouso') {
            return 0.6 + 0.4 * Math.sin(tempo * 0.0025);
        }
        return 0;
    }

    function desenharLuz(l, tempo) {
        const x = (l.x / 100) * largura;
        const y = (l.y / 100) * altura;
        const R = (l.raio / 100) * largura;
        brilho(x, y, R, l.cor, forcaDaLuz(l.tipo, tempo));
    }

    function desenharJanelas(tempo) {
        const n = janelas.quantidade;
        const R = (janelas.raio / 100) * largura;

        for (let i = 0; i < n; i++) {
            const t = n === 1 ? 0 : i / (n - 1);
            const x = ((janelas.inicio.x + (janelas.fim.x - janelas.inicio.x) * t) / 100) * largura;
            const y = ((janelas.inicio.y + (janelas.fim.y - janelas.inicio.y) * t) / 100) * altura;
            const forca = 0.7 + 0.3 * Math.sin(tempo * 0.002 + i * 1.7);
            brilho(x, y, R, janelas.cor, forca);
        }
    }

    // ---------------------------------------------------------
    // MODO AJUSTE: marcadores
    // ---------------------------------------------------------
    function desenharMarcadores() {
        alvos.forEach((a, i) => {
            const cx = (a.x / 100) * largura;
            const cy = (a.y / 100) * altura;
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, 7, 0, Math.PI * 2);
            ctx.strokeStyle = i === selecionada ? 'red' : 'yellow';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = i === selecionada ? 'red' : 'yellow';
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText(String(i + 1), cx + 10, cy - 8);
            ctx.restore();
        });
    }

    // ---------------------------------------------------------
    // LOOP DE ANIMAÇÃO
    // ---------------------------------------------------------
    function quadro(tempo) {
        try {
            if (!document.body.classList.contains('fundo-papel')) {
                ctx.clearRect(0, 0, largura, altura);
                helices.forEach(h => desenharHelice(h, tempo));
                luzes.forEach(l => desenharLuz(l, tempo));
                desenharJanelas(tempo);
                if (modoAjuste) desenharMarcadores();
            }
        } catch (erro) {
            console.error('❌ Erro ao desenhar efeitos:', erro);
            return;
        }
        if (!menosMovimento) requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
    console.log('✅ Efeitos ativados (hélices, luzes, mar, nuvens)');

    // ---------------------------------------------------------
    // MODO AJUSTE (só com ?ajuste no endereço)
    // 1 a 8 = escolhe | setas = move | Shift = mais rápido | + e - = tamanho
    // ---------------------------------------------------------
    if (modoAjuste) {
        console.log('🛠️ MODO AJUSTE: clique no fundo da página e tecle de 1 a 8');
        alvos.forEach((a, i) => console.log('   ' + (i + 1) + ' = ' + a.nome));

        window.addEventListener('keydown', (e) => {
            const alvo = alvos[selecionada];
            const passo = e.shiftKey ? 1 : 0.1;

            if (e.key >= '1' && e.key <= String(alvos.length)) selecionada = Number(e.key) - 1;
            else if (e.key === 'ArrowLeft') alvo.x -= passo;
            else if (e.key === 'ArrowRight') alvo.x += passo;
            else if (e.key === 'ArrowUp') alvo.y -= passo;
            else if (e.key === 'ArrowDown') alvo.y += passo;
            else if ((e.key === '+' || e.key === '=') && alvo.raio !== undefined) alvo.raio += 0.1;
            else if (e.key === '-' && alvo.raio !== undefined) alvo.raio -= 0.1;
            else return;

            e.preventDefault();
            const a = alvos[selecionada];
            console.log((selecionada + 1) + ' (' + a.nome + ') → x: ' + a.x.toFixed(1) +
                        ', y: ' + a.y.toFixed(1) +
                        (a.raio !== undefined ? ', raio: ' + a.raio.toFixed(1) : ''));
        });
    }
})();