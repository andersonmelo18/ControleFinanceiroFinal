/* =======================================================
   DESPESAS.JS — Controle de Despesas Variáveis
   ======================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("expense-form");
  const tbody = document.getElementById("expense-log-body");
  const categorySelect = document.getElementById("expense-category");
  const paymentSelect = document.getElementById("expense-payment");
  const monthDisplay = document.getElementById("current-month-display");
  const logDisplay = document.getElementById("current-month-log-display");

  const categorias = [
    "Alimentação",
    "Transporte",
    "Mercado",
    "Lazer",
    "Educação",
    "Saúde",
    "Serviços",
    "Outros"
  ];

  const pagamentos = [
    "Dinheiro/PIX",
    "Cartão 1",
    "Cartão 2",
    "Cartão 3"
  ];

  let currentMonth = new Date();

  function formatCurrency(v) {
    return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function getMonthKey(date) {
    return date.toISOString().slice(0, 7);
  }

  function updateMonthDisplay() {
    const options = { year: "numeric", month: "long" };
    const text = currentMonth.toLocaleDateString("pt-BR", options);
    monthDisplay.textContent = text;
    logDisplay.textContent = text;
  }

  window.changeMonth = function (offset) {
    currentMonth.setMonth(currentMonth.getMonth() + offset);
    updateMonthDisplay();
    loadExpenses();
  };

  // === Inicializa selects ===
  function initSelects() {
    categorySelect.innerHTML = "";
    categorias.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      categorySelect.appendChild(opt);
    });

    paymentSelect.innerHTML = "";
    pagamentos.forEach(p => {
      const opt = document.createElement("option");
      opt.value = p;
      opt.textContent = p;
      paymentSelect.appendChild(opt);
    });
  }

  // === Carregar despesas ===
  async function loadExpenses() {
    const monthKey = getMonthKey(currentMonth);
    const ref = db.ref(`financeiro/${monthKey}/despesas`);
    const snapshot = await ref.get();
    const data = snapshot.val() || {};
    tbody.innerHTML = "";

    Object.entries(data).forEach(([id, d]) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${d.data}</td>
        <td>${d.descricao}</td>
        <td>${d.categoria}</td>
        <td>${formatCurrency(Number(d.valor || 0))}</td>
        <td>${d.pagamento}</td>
        <td><button class="delete-btn" data-id="${id}">❌</button></td>
      `;
      tbody.appendChild(tr);
    });
  }

  // === Adicionar despesa ===
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const monthKey = getMonthKey(currentMonth);

    const data = {
      data: document.getElementById("expense-date").value,
      descricao: document.getElementById("expense-description").value,
      categoria: categorySelect.value,
      pagamento: paymentSelect.value,
      valor: parseFloat(document.getElementById("expense-value").value)
    };

    if (!data.data || !data.valor || !data.descricao) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }

    const ref = db.ref(`financeiro/${monthKey}/despesas`);
    await ref.push(data);
    form.reset();
    loadExpenses();
  });

  // === Excluir despesa ===
  tbody.addEventListener("click", async e => {
    if (e.target.classList.contains("delete-btn")) {
      const id = e.target.dataset.id;
      if (confirm("Deseja remover esta despesa?")) {
        const monthKey = getMonthKey(currentMonth);
        const ref = db.ref(`financeiro/${monthKey}/despesas/${id}`);
        await ref.remove();
        loadExpenses();
      }
    }
  });

  // Inicialização
  initSelects();
  updateMonthDisplay();
  loadExpenses();
});
