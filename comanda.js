// =========================================================
// COMANDA: mostra quantas pessoas estão na divisão (campo "Pessoas")
// =========================================================
(function () {
    const contagem = document.getElementById('contagemPessoas');
    const lista = document.getElementById('checkParticipantes');

    if (!contagem || !lista) {
        console.error('❌ Comanda: #contagemPessoas ou #checkParticipantes NÃO encontrado no HTML');
        return;
    }

    function atualizar() {
        try {
            const marcados = lista.querySelectorAll('input[type="checkbox"]:checked').length;
            contagem.textContent = String(marcados).padStart(2, '0');
            console.log('🧾 Comanda: pessoas na divisão = ' + marcados);
        } catch (erro) {
            console.error('❌ Comanda: erro ao contar pessoas:', erro);
        }
    }

    // Quando alguém marca ou desmarca um nome
    lista.addEventListener('change', atualizar);

    // Quando os nomes são criados de novo (ao abrir a tela 2)
    new MutationObserver(atualizar).observe(lista, { childList: true });

    atualizar();
})();