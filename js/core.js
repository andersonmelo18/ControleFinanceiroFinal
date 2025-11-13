// core.js

// ====================== INICIALIZAÇÃO GLOBAL ======================
let entradas = JSON.parse(localStorage.getItem("entradas")) || [];
let despesas = JSON.parse(localStorage.getItem("despesas")) || [];
let fixos = JSON.parse(localStorage.getItem("fixos")) || [];
let cartoes = JSON.parse(localStorage.getItem("cartoes")) || [];
let pendencias = JSON.parse(localStorage.getItem("pendencias")) || [];
let investimentos = JSON.parse(localStorage.getItem("investimentos")) || [];
let closingCash = parseFloat(localStorage.getItem("closingCash")) || 0;

// ====================== FUNÇÕES GLOBAIS ======================
function salvarDados() {
    localStorage.setItem("entradas", JSON.stringify(entradas));
    localStorage.setItem("despesas", JSON.stringify(despesas));
    localStorage.setItem("fixos", JSON.stringify(fixos));
    localStorage.setItem("cartoes", JSON.stringify(cartoes));
    localStorage.setItem("pendencias", JSON.stringify(pendencias));
    localStorage.setItem("investimentos", JSON.stringify(investimentos));
    localStorage.setItem("closingCash", closingCash);
}

function formatarValor(valor) {
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calcularTotal(array, campo = 'valor') {
    return array.reduce((total, item) => total + parseFloat(item[campo] || 0), 0);
}

function atualizarSaldo() {
    const totalEntradas = calcularTotal(entradas);
    const totalDespesas = calcularTotal(despesas);
    const totalFixos = calcularTotal(fixos);
    const totalCartoes = calcularTotal(cartoes);
    const totalInvestimentos = calcularTotal(investimentos);
    const saldoAtual = closingCash + totalEntradas - totalDespesas - totalFixos - totalCartoes;

    const saldoElem = document.getElementById("saldo-atual");
    if(saldoElem){
        saldoElem.textContent = formatarValor(saldoAtual);
    }

    return saldoAtual;
}

// ====================== EXPORTAÇÃO CSV ======================
function exportarCSV(nomeArquivo = "resumo_financeiro.csv") {
    let csvContent = "data:text/csv;charset=utf-8,Tipo,Descrição,Valor,Data\n";

    entradas.forEach(e => csvContent += `Entrada,${e.descricao},${e.valor},${e.data}\n`);
    despesas.forEach(d => csvContent += `Despesa,${d.descricao},-${d.valor},${d.data}\n`);
    fixos.forEach(f => csvContent += `Fixo,${f.descricao},-${f.valor},${f.vencimento}\n`);
    pendencias.forEach(p => csvContent += `Pendência,${p.descricao},${p.valor},${p.vencimento}\n`);
    investimentos.forEach(i => csvContent += `Investimento,${i.descricao},${i.valor},${i.data}\n`);
    cartoes.forEach(c => csvContent += `Cartão,${c.descricao},-${c.valor},${c.vencimento || ""}\n`);

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", nomeArquivo);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ====================== EXPORTAÇÃO PDF ======================
function exportarPDF(nomeArquivo = "resumo_financeiro.pdf") {
    if(typeof html2pdf === "undefined"){
        console.error("Biblioteca html2pdf não carregada!");
        return;
    }
    const elemento = document.body;
    html2pdf().set({
        margin: 0.5,
        filename: nomeArquivo,
        html2canvas: { scale: 2 },
        jsPDF: { unit: "in", format: "letter", orientation: "portrait" }
    }).from(elemento).save();
}

// ====================== INICIALIZAÇÃO ======================
document.addEventListener("DOMContentLoaded", () => {
    atualizarSaldo();

    const btnExportCSV = document.getElementById("btn-export-csv");
    if(btnExportCSV) btnExportCSV.addEventListener("click", () => exportarCSV());

    const btnExportPDF = document.getElementById("btn-export-pdf");
    if(btnExportPDF) btnExportPDF.addEventListener("click", () => exportarPDF());
});
