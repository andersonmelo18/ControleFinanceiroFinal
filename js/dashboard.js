// dashboard.js

// ====================== INICIALIZAÇÃO ======================
let entradas = JSON.parse(localStorage.getItem("entradas")) || [];
let despesas = JSON.parse(localStorage.getItem("despesas")) || [];
let fixos = JSON.parse(localStorage.getItem("fixos")) || [];
let cartoes = JSON.parse(localStorage.getItem("cartoes")) || [];
let pendencias = JSON.parse(localStorage.getItem("pendencias")) || [];
let investimentos = JSON.parse(localStorage.getItem("investimentos")) || [];
let closingCash = parseFloat(localStorage.getItem("closingCash")) || 0;

// ====================== FUNÇÕES AUXILIARES ======================
function formatarValor(valor) {
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calcularTotal(array, campo = 'valor') {
    return array.reduce((total, item) => total + parseFloat(item[campo] || 0), 0);
}

// ====================== ATUALIZAÇÃO DE CARDS ======================
function atualizarCards() {
    const totalEntradas = calcularTotal(entradas);
    const totalDespesas = calcularTotal(despesas);
    const totalFixos = calcularTotal(fixos);
    const totalCartoes = calcularTotal(cartoes);
    const totalInvestimentos = calcularTotal(investimentos);

    const saldoAtual = closingCash + totalEntradas - totalDespesas - totalFixos - totalCartoes;

    document.getElementById("card-saldo").textContent = formatarValor(saldoAtual);
    document.getElementById("card-entradas").textContent = formatarValor(totalEntradas);
    document.getElementById("card-despesas").textContent = formatarValor(totalDespesas);
    document.getElementById("card-fixos").textContent = formatarValor(totalFixos);
    document.getElementById("card-cartoes").textContent = formatarValor(totalCartoes);
    document.getElementById("card-investimentos").textContent = formatarValor(totalInvestimentos);
}

// ====================== GRÁFICOS ======================
function gerarGraficos() {
    const ctxResumo = document.getElementById("graficoResumo").getContext("2d");
    new Chart(ctxResumo, {
        type: "doughnut",
        data: {
            labels: ["Entradas", "Despesas", "Fixos", "Cartões", "Investimentos"],
            datasets: [{
                data: [
                    calcularTotal(entradas),
                    calcularTotal(despesas),
                    calcularTotal(fixos),
                    calcularTotal(cartoes),
                    calcularTotal(investimentos)
                ],
                backgroundColor: [
                    "rgba(75, 192, 192, 0.7)",
                    "rgba(255, 99, 132, 0.7)",
                    "rgba(255, 206, 86, 0.7)",
                    "rgba(153, 102, 255, 0.7)",
                    "rgba(54, 162, 235, 0.7)"
                ],
                borderColor: [
                    "rgba(75, 192, 192, 1)",
                    "rgba(255, 99, 132, 1)",
                    "rgba(255, 206, 86, 1)",
                    "rgba(153, 102, 255, 1)",
                    "rgba(54, 162, 235, 1)"
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: "bottom" },
                title: { display: true, text: "Resumo Financeiro" }
            }
        }
    });
}

// ====================== ALERTAS ======================
function verificarPendencias() {
    const pendenciasPendentes = pendencias.filter(p => p.status === "Pendente");
    const alertaElem = document.getElementById("alerta-pendencias");

    if(alertaElem){
        if(pendenciasPendentes.length > 0){
            alertaElem.textContent = `Você possui ${pendenciasPendentes.length} pendência(s) pendente(s)!`;
            alertaElem.style.display = "block";
        } else {
            alertaElem.style.display = "none";
        }
    }
}

// ====================== INICIALIZAÇÃO ======================
document.addEventListener("DOMContentLoaded", () => {
    atualizarCards();
    gerarGraficos();
    verificarPendencias();
});
