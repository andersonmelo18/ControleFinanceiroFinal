/* =======================================================
   CARTOES.JS — Controle de Cartões e Saldos
   ======================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const cardListDiv = document.getElementById("card-list");
  const totalCashInput = document.getElementById("total-cash-input");
  const closingCashDisplay = document.getElementById("closing-cash-display");
  const startingCashDisplay = document.getElementById("starting-cash-display");

  const CARTOES = ["💳 Cartão 1", "💳 Cartão 2", "💳 Cartão 3"];
  const DINHEIRO_PIX = ["💵 Dinheiro", "📲 PIX"];
  let currentMonth = new Date();
  let cardMonthlyData = {
    initialBalances: {},
    monthlyExpenses: {},
    startingCash: 0,
    closingCash: 0
  };

  function getMonthKey(date) {
    return date.toISOString().slice(0, 7);
  }

  function formatCurrency(v) {
    return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  // --- Atualizar exibição do mês ---
  function updateMonthDisplay() {
    const label = document.getElementById("current-month-display");
    const options = { year: "numeric", month: "long" };
    label.textContent = currentMonth.toLocaleDateString("pt-BR", options);
  }

  window.changeMonth = function (delta) {
    currentMonth.setMonth(currentMonth.getMonth() + delta);
    updateMonthDisplay();
    loadCardData();
  };

  // --- Carregar dados do Firebase ---
  async function loadCardData() {
    const monthKey = getMonthKey(currentMonth);
    const ref = db.ref(`financeiro/${monthKey}/cards`);
    const snapshot = await ref.get();
    const data = snapshot.val();

    cardMonthlyData = data || {
      initialBalances: CARTOES.reduce((acc, id) => ({ ...acc, [id]: 0 }), {}),
      monthlyExpenses: CARTOES.reduce((acc, id) => ({ ...acc, [id]: 0 }), {}),
      startingCash: 0,
      closingCash: 0
    };

    renderCardFields();
  }

  // --- Renderizar campos de cartões ---
  function renderCardFields() {
    cardListDiv.innerHTML = CARTOES.map(id => {
      const saldoInicial = cardMonthlyData.initialBalances[id] || 0;
      const gastoMes = cardMonthlyData.monthlyExpenses[id] || 0;
      const faturaAtual = saldoInicial + gastoMes;
      const color = faturaAtual > 0 ? "var(--cor-erro)" : "var(--cor-sucesso)";
      return `
        <div class="card-item card-control">
          <span>${id}</span>
          <span>Saldo Inicial:</span>
          <input type="number" step="0.01" data-card-id="${id}" class="card-input" value="${saldoInicial.toFixed(2)}">
          <span>Despesas do Mês: ${formatCurrency(gastoMes)}</span>
          <span style="color:${color}; font-weight:bold;">Fatura Atual: ${formatCurrency(faturaAtual)}</span>
        </div>
      `;
    }).join("");

    // Caixa (Dinheiro e PIX)
    totalCashInput.value = (cardMonthlyData.startingCash || 0).toFixed(2);
    startingCashDisplay.textContent = formatCurrency(cardMonthlyData.startingCash);
    closingCashDisplay.textContent = formatCurrency(cardMonthlyData.closingCash);
  }

  // --- Salvar saldos iniciais e saldo de caixa ---
  window.saveCardInitialBalances = async function () {
    const monthKey = getMonthKey(currentMonth);
    const newBalances = {};
    document.querySelectorAll(".card-input").forEach(input => {
      newBalances[input.dataset.cardId] = parseFloat(input.value) || 0;
    });

    cardMonthlyData.initialBalances = newBalances;
    cardMonthlyData.startingCash = parseFloat(totalCashInput.value) || 0;

    // Recalcular o saldo final (closes)
    const entriesSnap = await db.ref(`financeiro/${monthKey}/entradas`).get();
    const expensesSnap = await db.ref(`financeiro/${monthKey}/despesas`).get();
    const fixedSnap = await db.ref(`financeiro/${monthKey}/fixos`).get();

    const entradas = Object.values(entriesSnap.val() || {});
    const despesas = Object.values(expensesSnap.val() || {});
    const fixos = Object.values(fixedSnap.val() || {});

    const totalEntradas = entradas.reduce((s, e) => s + (parseFloat(e.valorLiquido || e.valor || 0)), 0);
    const totalDespesasDinPix = despesas.filter(d => DINHEIRO_PIX.includes(d.pagamento))
      .reduce((s, d) => s + parseFloat(d.valor || 0), 0);
    const totalFixosDinPix = fixos.filter(f => f.pago && DINHEIRO_PIX.includes(f.pagamento))
      .reduce((s, f) => s + parseFloat(f.valor || 0), 0);

    cardMonthlyData.closingCash = (cardMonthlyData.startingCash || 0) + totalEntradas - totalDespesasDinPix - totalFixosDinPix;

    await db.ref(`financeiro/${monthKey}/cards`).set(cardMonthlyData);
    alert("💾 Saldos e faturas salvos com sucesso!");
    renderCardFields();
  };

  updateMonthDisplay();
  loadCardData();
});
