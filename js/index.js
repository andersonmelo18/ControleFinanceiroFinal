// index.js

// ====================== INICIALIZAÇÃO ======================
let entradas = JSON.parse(localStorage.getItem("entradas")) || [];
let despesas = JSON.parse(localStorage.getItem("despesas")) || [];
let fixos = JSON.parse(localStorage.getItem("fixos")) || [];
let cartoes = JSON.parse(localStorage.getItem("cartoes")) || [];
let pendencias = JSON.parse(localStorage.getItem("pendencias")) || [];
let closingCash = parseFloat(localStorage.getItem("closingCash")) || 0;

// ====================== FUNÇÕES AUXILIARES ======================
function formatarValor(valor) {
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calcularTotal(array, campo = 'valor') {
    return array.reduce((total, item) => total + parseFloat(item[campo] || 0), 0);
}

// ====================== ATUALIZAÇÃO DE RESUMO ======================
function atualizarResumo() {
    const totalEntradas = calcularTotal(entradas);
    const totalDespesas = calcularTotal(despesas);
    const totalFixos = calcularTotal(fixos);
    const totalCartoes = calcularTotal(cartoes);
    const saldoAtual = closingCash + totalEntradas - totalDespesas - totalFixos;

    document.getElementById("total-entradas").textContent = formatarValor(totalEntradas);
    document.getElementById("total-despesas").textContent = formatarValor(totalDespesas);
    document.getElementById("total-fixos").textContent = formatarValor(totalFixos);
    document.getElementById("total-cartoes").textContent = formatarValor(totalCartoes);
    document.getElementById("saldo-atual").textContent = formatarValor(saldoAtual);
}

// ====================== GRÁFICOS ======================
function gerarGraficos() {
    const ctx = document.getElementById("graficoResumo").getContext("2d");

    const data = {
        labels: ["Entradas", "Despesas", "Fixos", "Cartões"],
        datasets: [{
            label: "Resumo Financeiro",
            data: [
                calcularTotal(entradas),
                calcularTotal(despesas),
                calcularTotal(fixos),
                calcularTotal(cartoes)
            ],
            backgroundColor: [
                "rgba(75, 192, 192, 0.7)",
                "rgba(255, 99, 132, 0.7)",
                "rgba(255, 206, 86, 0.7)",
                "rgba(153, 102, 255, 0.7)"
            ],
            borderColor: [
                "rgba(75, 192, 192, 1)",
                "rgba(255, 99, 132, 1)",
                "rgba(255, 206, 86, 1)",
                "rgba(153, 102, 255, 1)"
            ],
            borderWidth: 1
        }]
    };

    new Chart(ctx, {
        type: "bar",
        data: data,
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                title: { display: true, text: "Resumo Financeiro" }
            }
        }
    });
}

// ====================== EXPORTAR CSV ======================
function exportarCSV() {
    let csvContent = "data:text/csv;charset=utf-8,Descrição,Valor,Data\n";

    entradas.forEach(e => {
        csvContent += `${e.descricao},${e.valor},${e.data}\n`;
    });
    despesas.forEach(d => {
        csvContent += `${d.descricao},-${d.valor},${d.data}\n`;
    });
    fixos.forEach(f => {
        csvContent += `${f.descricao},-${f.valor},${f.vencimento}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "resumo_financeiro.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ====================== INICIALIZAÇÃO ======================
document.addEventListener("DOMContentLoaded", () => {
    atualizarResumo();
    gerarGraficos();

    const btnExport = document.getElementById("btn-export-csv");
    if (btnExport) btnExport.addEventListener("click", exportarCSV);
});
