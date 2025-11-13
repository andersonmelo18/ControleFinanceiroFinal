/* =======================================================
   ENTRADAS.JS — Controle de Receitas / Entradas
   ======================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("entry-form");
  const logBody = document.getElementById("entries-log-body");

  let entries = [];
  let cardMonthlyData = {};
  let currentMonth = new Date();

  const MESES_PT = [
    "Janeiro","Fevereiro","Março","Abril","Maio","Junho",
    "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"
  ];

  // -------------------- UTIL --------------------
  function getMonthKey(date) {
    return date.toISOString().slice(0, 7);
  }

  function formatBRL(value) {
    return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function parseValue(v) {
    return parseFloat(v?.toString().replace(",", ".")) || 0;
  }

  // -------------------- FIREBASE REF --------------------
  function ref(path) {
    return db.ref(path);
  }

  // -------------------- LOAD --------------------
  async function loadEntries() {
    const monthKey = getMonthKey(currentMonth);

    const [entriesSnap, cardSnap] = await Promise.all([
      ref(`financeiro/${monthKey}/entries`).get(),
      ref(`financeiro/${monthKey}/cards`).get()
    ]);

    entries = Object.values(entriesSnap.val() || {});
    cardMonthlyData = cardSnap.val() || { startingCash: 0, closingCash: 0 };

    renderEntries();
    updateMonthDisplay();
    updateSummary();
  }

  function updateMonthDisplay() {
    const label = document.getElementById("current-month-display");
    if (label) {
      const [y, m] = getMonthKey(currentMonth).split("-");
      label.textContent = `${MESES_PT[parseInt(m) - 1]} de ${y}`;
    }
  }

  // -------------------- SUBMIT --------------------
  async function handleSubmit(e) {
    e.preventDefault();

    const entry = {
      id: `entry_${Date.now()}`,
      date: document.getElementById("entry-date").value,
      platform: document.getElementById("entry-platform").value,
      value: parseValue(document.getElementById("entry-value").value),
      km: parseValue(document.getElementById("entry-km").value),
      hours: parseValue(document.getElementById("entry-hours").value),
      gas: parseValue(document.getElementById("entry-gas").value),
      otherCosts: parseValue(document.getElementById("entry-other-costs").value)
    };

    if (!entry.date || !entry.platform || !entry.value) {
      alert("⚠️ Preencha os campos obrigatórios!");
      return;
    }

    entries.push(entry);

    await ref(`financeiro/${getMonthKey(currentMonth)}/entries`).set(
      entries.reduce((acc, e) => ({ ...acc, [e.id]: e }), {})
    );

    form.reset();
    renderEntries();
    updateSummary();
  }

  // -------------------- RENDER --------------------
  function renderEntries() {
    if (!logBody) return;

    logBody.innerHTML = entries
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .map(e => {
        const lucroLiquido = e.value - e.gas - e.otherCosts;
        return `
          <tr>
            <td>${e.date}</td>
            <td>${e.platform}</td>
            <td>${formatBRL(e.value)}</td>
            <td>${formatBRL(lucroLiquido)}</td>
            <td>
              <button class="remove-btn" onclick="removeEntry('${e.id}')">❌</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // -------------------- REMOVE --------------------
  window.removeEntry = async function (id) {
    if (!confirm("Deseja realmente excluir esta entrada?")) return;

    entries = entries.filter(e => e.id !== id);

    await ref(`financeiro/${getMonthKey(currentMonth)}/entries`).set(
      entries.reduce((acc, e) => ({ ...acc, [e.id]: e }), {})
    );

    renderEntries();
    updateSummary();
  };

  // -------------------- SUMÁRIO --------------------
  function updateSummary() {
    const totalBruto = entries.reduce((sum, e) => sum + e.value, 0);
    const totalLiquido = entries.reduce((sum, e) => sum + (e.value - e.gas - e.otherCosts), 0);
    const totalKm = entries.reduce((sum, e) => sum + e.km, 0);
    const totalHoras = entries.reduce((sum, e) => sum + e.hours, 0);

    const mediaHora = totalHoras > 0 ? totalLiquido / totalHoras : 0;
    const mediaKm = totalKm > 0 ? totalLiquido / totalKm : 0;

    if (document.getElementById("total-entries-value"))
      document.getElementById("total-entries-value").textContent = formatBRL(totalLiquido);
    if (document.getElementById("total-bruto-value"))
      document.getElementById("total-bruto-value").textContent = formatBRL(totalBruto);
    if (document.getElementById("media-hora"))
      document.getElementById("media-hora").textContent = formatBRL(mediaHora);
    if (document.getElementById("media-km"))
      document.getElementById("media-km").textContent = formatBRL(mediaKm);
  }

  // -------------------- MÊS ANTERIOR / PRÓXIMO --------------------
  window.changeMonth = function (delta) {
    currentMonth.setMonth(currentMonth.getMonth() + delta);
    loadEntries();
  };

  if (form) form.addEventListener("submit", handleSubmit);
  loadEntries();
});
