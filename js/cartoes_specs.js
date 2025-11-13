/* =======================================================
   CARTOES_SPECS.JS — Controle de Compras Parceladas
   ======================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("card-specs-form");
  const body = document.getElementById("card-specs-log-body");
  const CARTOES = ["💳 Cartão 1", "💳 Cartão 2", "💳 Cartão 3"];

  let cardSpecs = [];
  let cardMonthlyData = {};
  let currentMonth = new Date();

  function getMonthKey(date) {
    return date.toISOString().slice(0, 7);
  }

  function formatCurrency(v) {
    return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function formatMonthDisplay(key) {
    const [year, month] = key.split("-");
    const nomes = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    return `${nomes[parseInt(month) - 1]} de ${year}`;
  }

  async function loadSpecs() {
    const ref = db.ref("financeiro/card_specs");
    const snap = await ref.get();
    cardSpecs = Object.values(snap.val() || {});
    renderSpecs();
  }

  async function loadCardMonthlyData() {
    const ref = db.ref(`financeiro/${getMonthKey(currentMonth)}/cards`);
    const snap = await ref.get();
    cardMonthlyData = snap.val() || {
      initialBalances: CARTOES.reduce((a, id) => ({ ...a, [id]: 0 }), {}),
      monthlyExpenses: CARTOES.reduce((a, id) => ({ ...a, [id]: 0 }), {}),
      startingCash: 0,
      closingCash: 0
    };
  }

  // --- Projeta parcelas nas faturas do mês ---
  async function projectCardExpensesFromSpecs() {
    const currentKey = getMonthKey(currentMonth);
    const monthlyExpenses = CARTOES.reduce((acc, id) => ({ ...acc, [id]: 0 }), {});

    cardSpecs.forEach(spec => {
      const [startYear, startMonth] = spec.startMonth.split("-");
      const [curYear, curMonth] = currentKey.split("-");
      const diffMonths = (parseInt(curYear) - parseInt(startYear)) * 12 + (parseInt(curMonth) - parseInt(startMonth));

      if (diffMonths >= 0 && diffMonths < spec.installments) {
        const cardId = spec.cardName;
        monthlyExpenses[cardId] += spec.valuePerInstallment;
      }
    });

    // Atualiza no Firebase
    cardMonthlyData.monthlyExpenses = monthlyExpenses;
    await db.ref(`financeiro/${currentKey}/cards`).set(cardMonthlyData);
  }

  // --- Enviar nova compra parcelada ---
  async function handleSubmit(e) {
    e.preventDefault();

    const totalValue = parseFloat(document.getElementById("card-specs-value").value);
    const installments = parseInt(document.getElementById("card-specs-installments").value, 10);
    const cardName = document.getElementById("card-specs-name").value;
    const description = document.getElementById("card-specs-description").value;
    const startMonth = document.getElementById("card-specs-start-month").value;

    if (!totalValue || !installments || !cardName || !startMonth) {
      alert("⚠️ Preencha todos os campos obrigatórios.");
      return;
    }

    const newSpec = {
      id: `spec_${Date.now()}`,
      cardName,
      description,
      totalValue,
      installments,
      startMonth,
      valuePerInstallment: totalValue / installments
    };

    cardSpecs.push(newSpec);
    await db.ref("financeiro/card_specs").set(
      cardSpecs.reduce((acc, s) => ({ ...acc, [s.id]: s }), {})
    );

    await loadCardMonthlyData();
    await projectCardExpensesFromSpecs();

    form.reset();
    renderSpecs();
    alert("✅ Compra parcelada registrada com sucesso!");
  }

  // --- Renderizar tabela de compras parceladas ---
  function renderSpecs() {
    body.innerHTML = cardSpecs
      .sort((a, b) => new Date(b.startMonth) - new Date(a.startMonth))
      .map(spec => `
        <tr>
          <td>${spec.cardName}</td>
          <td>${spec.description}</td>
          <td>${formatCurrency(spec.totalValue)}</td>
          <td>${spec.installments}x ${formatCurrency(spec.valuePerInstallment)}</td>
          <td>${formatMonthDisplay(spec.startMonth)}</td>
          <td>
            <button class="remove-btn" onclick="removeCardSpec('${spec.id}')">❌</button>
          </td>
        </tr>
      `)
      .join("");
  }

  // --- Remover compra parcelada ---
  window.removeCardSpec = async function (id) {
    if (!confirm("Tem certeza que deseja remover esta compra?")) return;

    cardSpecs = cardSpecs.filter(s => s.id !== id);
    await db.ref("financeiro/card_specs").set(
      cardSpecs.reduce((acc, s) => ({ ...acc, [s.id]: s }), {})
    );

    await loadCardMonthlyData();
    await projectCardExpensesFromSpecs();
    renderSpecs();
    alert("🗑️ Compra parcelada removida e faturas atualizadas.");
  };

  // Inicialização
  if (form) form.addEventListener("submit", handleSubmit);
  loadCardMonthlyData().then(loadSpecs);
});
