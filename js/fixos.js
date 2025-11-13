/* =======================================================
   FIXOS.JS — Controle de Despesas Fixas e Dívidas
   ======================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("fixed-expense-form");
  const body = document.getElementById("fixed-expenses-log-body");

  let fixedExpenses = [];
  let masterPlans = {};
  let cardMonthlyData = {};
  let currentMonth = new Date();

  const CARTOES = ["💳 Cartão 1", "💳 Cartão 2", "💳 Cartão 3"];
  const DINHEIRO_PIX = ["Dinheiro", "PIX"];

  // ------------------ UTIL ------------------
  function getMonthKey(date) {
    return date.toISOString().slice(0, 7);
  }

  function formatCurrency(v) {
    return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  async function getRef(path) {
    return db.ref(path);
  }

  // ------------------ LOAD ------------------
  async function loadData() {
    const monthKey = getMonthKey(currentMonth);

    const [fixSnap, masterSnap, cardsSnap] = await Promise.all([
      getRef(`financeiro/${monthKey}/fixedExpenses`).then(r => r.get()),
      getRef("financeiro/master_plans").then(r => r.get()),
      getRef(`financeiro/${monthKey}/cards`).then(r => r.get())
    ]);

    fixedExpenses = Object.values(fixSnap.val() || {});
    masterPlans = masterSnap.val() || {};
    cardMonthlyData = cardsSnap.val() || {
      startingCash: 0,
      closingCash: 0,
      initialBalances: CARTOES.reduce((a, id) => ({ ...a, [id]: 0 }), {}),
      monthlyExpenses: CARTOES.reduce((a, id) => ({ ...a, [id]: 0 }), {})
    };

    projectFromMasterPlans();
    renderFixedExpenses();
  }

  // ------------------ FORM ------------------
  async function handleSubmit(e) {
    e.preventDefault();

    const desc = document.getElementById("fixed-expense-description").value;
    const value = parseFloat(document.getElementById("fixed-expense-value").value);
    const payment = document.getElementById("fixed-expense-payment").value;
    const recurrence = document.getElementById("fixed-expense-recurrence").value;
    const totalInstallments =
      recurrence === "Parcelada"
        ? parseInt(document.getElementById("fixed-expense-total-installments").value)
        : 0;

    if (!desc || !value || !payment || !recurrence) {
      alert("⚠️ Preencha todos os campos obrigatórios!");
      return;
    }

    const newId = `fix_${Date.now()}`;
    const newExpense = {
      id: newId,
      description: desc,
      value,
      payment,
      recurrence,
      totalInstallments,
      date: new Date().toISOString().slice(0, 10),
      isPaid: false
    };

    // Se for Mensal ou Parcelada → salva no master plan
    if (recurrence !== "Única") {
      masterPlans[newId] = newExpense;
      await db.ref("financeiro/master_plans").set(masterPlans);
    }

    // Salva também no mês atual
    const monthKey = getMonthKey(currentMonth);
    fixedExpenses.push(newExpense);
    await db.ref(`financeiro/${monthKey}/fixedExpenses`).set(
      fixedExpenses.reduce((acc, f) => ({ ...acc, [f.id]: f }), {})
    );

    form.reset();
    toggleRecurrenceForm("Única");
    renderFixedExpenses();
    alert("✅ Despesa fixa adicionada com sucesso!");
  }

  // ------------------ PROJEÇÃO ------------------
  function projectFromMasterPlans() {
    const monthKey = getMonthKey(currentMonth);
    const projectedIds = new Set(fixedExpenses.map(e => e.masterId));

    Object.values(masterPlans).forEach(plan => {
      let shouldProject = false;
      let projected = { ...plan };
      const planStart = new Date(plan.date);
      const startKey = getMonthKey(planStart);
      const diff =
        (parseInt(monthKey.split("-")[0]) - parseInt(startKey.split("-")[0])) * 12 +
        (parseInt(monthKey.split("-")[1]) - parseInt(startKey.split("-")[1]));

      if (plan.recurrence === "Mensal") {
        shouldProject = true;
      } else if (plan.recurrence === "Parcelada" && diff >= 0 && diff < plan.totalInstallments) {
        shouldProject = true;
        projected.description = `${plan.description} (${diff + 1}/${plan.totalInstallments})`;
      }

      if (shouldProject && !projectedIds.has(plan.id)) {
        projected.id = `proj_${Date.now()}_${plan.id}`;
        projected.masterId = plan.id;
        projected.isProjection = true;
        projected.isPaid = false;
        fixedExpenses.push(projected);
      }
    });
  }

  // ------------------ RENDER ------------------
  function renderFixedExpenses() {
    if (!body) return;
    body.innerHTML = fixedExpenses
      .map(f => {
        const color = CARTOES.includes(f.payment)
          ? 'style="color:var(--cor-primaria)"'
          : 'style="color:var(--cor-destaque)"';
        const status = f.isPaid ? "✅ Paga" : "🔴 Pendente";
        return `
          <tr>
            <td>${f.description}</td>
            <td ${color}>${formatCurrency(f.value)}</td>
            <td>${f.payment}</td>
            <td>${f.recurrence}</td>
            <td>
              <span>${status}</span>
              <button class="action-btn" onclick="toggleFixedPaid('${f.id}')">${f.isPaid ? "Desmarcar" : "Pagar"}</button>
            </td>
            <td><button class="remove-btn" onclick="removeFixed('${f.id}')">❌</button></td>
          </tr>
        `;
      })
      .join("");
  }

  // ------------------ TOGGLE STATUS ------------------
  window.toggleFixedPaid = async function (id) {
    const f = fixedExpenses.find(e => e.id === id);
    if (!f) return;

    f.isPaid = !f.isPaid;
    if (DINHEIRO_PIX.includes(f.payment)) {
      cardMonthlyData.closingCash += f.isPaid ? -f.value : f.value;
      await db.ref(`financeiro/${getMonthKey(currentMonth)}/cards`).set(cardMonthlyData);
    }

    await db
      .ref(`financeiro/${getMonthKey(currentMonth)}/fixedExpenses`)
      .set(fixedExpenses.reduce((acc, e) => ({ ...acc, [e.id]: e }), {}));
    renderFixedExpenses();
  };

  // ------------------ REMOVER ------------------
  window.removeFixed = async function (id) {
    if (!confirm("Tem certeza que deseja remover esta despesa?")) return;
    fixedExpenses = fixedExpenses.filter(e => e.id !== id);
    await db.ref(`financeiro/${getMonthKey(currentMonth)}/fixedExpenses`).set(
      fixedExpenses.reduce((acc, e) => ({ ...acc, [e.id]: e }), {})
    );
    renderFixedExpenses();
  };

  // ------------------ UI AUX ------------------
  window.toggleRecurrenceForm = function (type) {
    const g = document.getElementById("parcelas-group");
    if (!g) return;
    g.style.display = type === "Parcelada" ? "block" : "none";
  };

  if (form) form.addEventListener("submit", handleSubmit);
  loadData();
});
