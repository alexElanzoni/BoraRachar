// =========================================================
// ESTADO E PERSISTÊNCIA
// =========================================================
const STORAGE_KEY = 'borarachar_v2_dados';

const PARTICIPANTES_INICIAIS = [
    { id: 'alex', nome: 'Alex', foto: 'imagens/alex.jpg' },
    { id: 'anderson', nome: 'Anderson', foto: 'imagens/anderson.jpg' },
    { id: 'roberta', nome: 'Roberta', foto: 'imagens/roberta.jpg' }
];

let estado = {
    nomeViagem: '',
    participantes: [...PARTICIPANTES_INICIAIS],
    gastos: [],
    pagadorAtivoId: 'alex'
};

function carregarEstado() {
    try {
        const salvo = localStorage.getItem(STORAGE_KEY);
        if (salvo) {
            const parsed = JSON.parse(salvo);
            if (parsed && Array.isArray(parsed.participantes)) {
                estado = parsed;
                console.log('✅ Dados carregados do navegador');
            }
        } else {
            console.log('ℹ️ Nenhum dado salvo ainda');
        }
    } catch (e) {
        console.error('❌ Erro ao carregar dados:', e);
    }
}

function salvarEstado() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
        console.log('💾 Dados salvos');
    } catch (e) {
        console.error('❌ Erro ao salvar dados:', e);
    }
}

// =========================================================
// ELEMENTOS
// =========================================================
const telaCapa = document.getElementById('telaCapa');
const telaGastos = document.getElementById('telaGastos');
const listaAvatares = document.getElementById('listaAvatares');
const btnVoltarCapa = document.getElementById('btnVoltarCapa');
const tituloViagemTela2 = document.getElementById('tituloViagemTela2');
const avatarPagadorAtivo = document.getElementById('avatarPagadorAtivo');
const nomePagadorAtivo = document.getElementById('nomePagadorAtivo');
const formGasto = document.getElementById('formGasto');
const descGasto = document.getElementById('descGasto');
const valorGasto = document.getElementById('valorGasto');
const dataGasto = document.getElementById('dataGasto');
const checkParticipantes = document.getElementById('checkParticipantes');
const listaAcertos = document.getElementById('listaAcertos');
const listaHistorico = document.getElementById('listaHistorico');

// Confere se todos os elementos existem
const elementosObrigatorios = {
    telaCapa, telaGastos, listaAvatares, btnVoltarCapa, tituloViagemTela2,
    avatarPagadorAtivo, nomePagadorAtivo, formGasto, descGasto, valorGasto,
    dataGasto, checkParticipantes, listaAcertos, listaHistorico
};
Object.entries(elementosObrigatorios).forEach(([nome, el]) => {
    if (!el) console.error('❌ Elemento NÃO encontrado no HTML: ' + nome);
});

// =========================================================
// CÁLCULOS
// =========================================================
function formatarReais(centavos) {
    return ((centavos || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calcularSaldosECertas() {
    const saldos = {};
    estado.participantes.forEach(p => saldos[p.id] = 0);

    estado.gastos.forEach(gasto => {
        const valorCents = gasto.valorCentavos;
        if (saldos[gasto.pagadorId] !== undefined) saldos[gasto.pagadorId] += valorCents;

        const envolvidos = gasto.dividirEntre.filter(id => saldos[id] !== undefined);
        if (envolvidos.length > 0) {
            const cotaBase = Math.floor(valorCents / envolvidos.length);
            const resto = valorCents % envolvidos.length;
            envolvidos.forEach((id, i) => { saldos[id] -= cotaBase + (i < resto ? 1 : 0); });
        }
    });

    const credores = [], devedores = [];
    estado.participantes.forEach(p => {
        const s = saldos[p.id] || 0;
        if (s > 0) credores.push({ id: p.id, nome: p.nome, valor: s });
        if (s < 0) devedores.push({ id: p.id, nome: p.nome, valor: Math.abs(s) });
    });

    const transferencias = [];
    let i = 0, j = 0;
    while (i < devedores.length && j < credores.length) {
        const dev = devedores[i], cred = credores[j];
        const quantia = Math.min(dev.valor, cred.valor);
        if (quantia > 0) transferencias.push({ de: dev.nome, para: cred.nome, centavos: quantia });
        dev.valor -= quantia; cred.valor -= quantia;
        if (dev.valor === 0) i++;
        if (cred.valor === 0) j++;
    }
    return { transferencias };
}

// =========================================================
// RENDERIZAÇÃO
// =========================================================
function renderizarTelaCapa() {
    if (!listaAvatares) return;
    listaAvatares.innerHTML = '';

    estado.participantes.forEach(pessoa => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'avatar-card';

        if (pessoa.foto) {
            card.innerHTML = `<img src="${pessoa.foto}" alt="${pessoa.nome}" class="avatar-foto"><span class="avatar-nome">${pessoa.nome}</span>`;
            const img = card.querySelector('img');
            if (img) {
                img.addEventListener('error', () => console.error('❌ Foto não achou: ' + pessoa.foto));
            }
        } else {
            card.innerHTML = `<div class="avatar-inicial">${pessoa.nome.charAt(0).toUpperCase()}</div><span class="avatar-nome">${pessoa.nome}</span>`;
        }

        card.addEventListener('click', () => abrirTelaGastos(pessoa.id));
        listaAvatares.appendChild(card);
    });
    console.log('✅ Capa renderizada com ' + estado.participantes.length + ' pessoas');
}

function abrirTelaGastos(pagadorId) {
    if (!telaCapa || !telaGastos) return;
    console.log('➡️ Abrindo tela de gastos para: ' + pagadorId);

    estado.pagadorAtivoId = pagadorId;
    salvarEstado();

    const pagador = estado.participantes.find(p => p.id === pagadorId) || estado.participantes[0];
    if (nomePagadorAtivo) nomePagadorAtivo.textContent = pagador.nome;

    if (avatarPagadorAtivo) {
        if (pagador.foto) {
            avatarPagadorAtivo.src = pagador.foto;
            avatarPagadorAtivo.hidden = false;
        } else {
            avatarPagadorAtivo.hidden = true;
        }
    }

    if (tituloViagemTela2) tituloViagemTela2.textContent = (estado.nomeViagem || '').trim() || 'Nossa Viagem';
    if (dataGasto && !dataGasto.value) dataGasto.value = new Date().toISOString().split('T')[0];

    renderizarCheckboxesDivisao();
    renderizarAcertosEHistorico();

    // Troca o fundo do avião pelo papel
    document.body.classList.add('fundo-papel');

    telaCapa.hidden = true;
    telaGastos.hidden = false;
    window.scrollTo(0, 0);
}

function renderizarCheckboxesDivisao() {
    if (!checkParticipantes) return;
    checkParticipantes.innerHTML = '';
    estado.participantes.forEach(p => {
        const label = document.createElement('label');
        label.className = 'chip-check';
        label.innerHTML = `<input type="checkbox" value="${p.id}" checked><span>${p.nome}</span>`;
        checkParticipantes.appendChild(label);
    });
}

function renderizarAcertosEHistorico() {
    if (!listaAcertos || !listaHistorico) return;

    const { transferencias } = calcularSaldosECertas();

    listaAcertos.innerHTML = '';
    if (transferencias.length === 0) {
        listaAcertos.innerHTML = `<div class="tudo-certo">Tudo quitado! Ninguém deve nada no momento.</div>`;
    } else {
        transferencias.forEach(t => {
            const linha = document.createElement('div');
            linha.className = 'linha-acerto';
            linha.innerHTML = `<strong>${t.de}</strong> deve <strong>${formatarReais(t.centavos)}</strong> para <strong>${t.para}</strong>`;
            listaAcertos.appendChild(linha);
        });
    }

    listaHistorico.innerHTML = '';
    if (estado.gastos.length === 0) {
        listaHistorico.innerHTML = `<p style="font-size:0.85rem; color:#5C554B;">Nenhum gasto lançado ainda.</p>`;
    } else {
        estado.gastos.slice().reverse().forEach(gasto => {
            const pagador = estado.participantes.find(p => p.id === gasto.pagadorId);
            const nomePagador = pagador ? pagador.nome : 'Alguém';
            const dataFormatada = gasto.data ? gasto.data.split('-').reverse().join('/') : '';

            const item = document.createElement('div');
            item.className = 'item-historico';
            item.innerHTML = `
                <div class="item-historico-info">
                    <strong>${gasto.descricao} — ${formatarReais(gasto.valorCentavos)}</strong>
                    <span>Pago por ${nomePagador} ${dataFormatada ? 'em ' + dataFormatada : ''}</span>
                </div>
                <button type="button" class="btn-apagar-gasto" title="Excluir gasto">X</button>
            `;

            const btnApagar = item.querySelector('.btn-apagar-gasto');
            if (btnApagar) {
                btnApagar.addEventListener('click', () => {
                    estado.gastos = estado.gastos.filter(g => g.id !== gasto.id);
                    salvarEstado();
                    renderizarAcertosEHistorico();
                    console.log('🗑️ Gasto apagado: ' + gasto.descricao);
                });
            }
            listaHistorico.appendChild(item);
        });
    }
}

// =========================================================
// EVENTOS
// =========================================================
if (btnVoltarCapa) {
    btnVoltarCapa.addEventListener('click', () => {
        console.log('⬅️ Voltando para a capa');
        document.body.classList.remove('fundo-papel');

        if (telaGastos) telaGastos.hidden = true;
        if (telaCapa) telaCapa.hidden = false;
        renderizarTelaCapa();
        window.scrollTo(0, 0);
    });
}

if (formGasto) {
    formGasto.addEventListener('submit', (e) => {
        e.preventDefault();

        try {
            const descricao = descGasto ? descGasto.value.trim() : '';
            const valor = valorGasto ? parseFloat(valorGasto.value) : 0;
            const data = dataGasto ? dataGasto.value : '';
            if (!descricao || !valor || valor <= 0) {
                console.warn('⚠️ Descrição ou valor inválido');
                return;
            }

            const dividirEntre = checkParticipantes
                ? Array.from(checkParticipantes.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value)
                : [];
            if (dividirEntre.length === 0) {
                alert('Selecione pelo menos uma pessoa.');
                return;
            }

            estado.gastos.push({
                id: 'gasto_' + Date.now(),
                descricao,
                valorCentavos: Math.round(valor * 100),
                data,
                pagadorId: estado.pagadorAtivoId,
                dividirEntre
            });

            salvarEstado();
            renderizarAcertosEHistorico();
            console.log('✅ Gasto salvo: ' + descricao);

            if (descGasto) { descGasto.value = ''; descGasto.focus(); }
            if (valorGasto) valorGasto.value = '';
        } catch (erro) {
            console.error('❌ Erro ao salvar gasto:', erro);
        }
    });
}

// =========================================================
// TESTE DA IMAGEM DE FUNDO
// =========================================================
const testeFundo = new Image();
testeFundo.onload = () => console.log('✅ aviao.jpg carregou! Proporção: ' + (testeFundo.width / testeFundo.height).toFixed(2));
testeFundo.onerror = () => console.error('❌ aviao.jpg NÃO achou. Confira a pasta imagens/');
testeFundo.src = 'imagens/aviao.jpg';

// =========================================================
// INICIALIZAÇÃO
// =========================================================
carregarEstado();
renderizarTelaCapa();