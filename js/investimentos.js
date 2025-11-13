/* ==============================
   INVESTIMENTOS.JS – Controle e Gráfico de Investimentos
   ============================== */

let investments = [];
let chartInvestment = null;

// -------------------- Submissão --------------------
function handleInvestmentSubmit(e) {
    e.preventDefault();

    const date = document.getElementById('investment-date').value;
    const bank = document.getElementById('investment-bank').value;
    const type = document.getElementById('investment-type').value;
    const value = parseFloat(document.getElementById('investment-value').value);
    const action = document.getElementById('investment-action').value; // "Aplicar" ou "Resgatar"

    if (!date || !bank || !type || isNaN(value)) {
        alert('Preencha todos os campos corretamente.');
        return;
    }

    const newInvestment = {
        id: generateId('inv'),
        date,
        bank,
        type,
        value,
        action
    };

    investments.push(newInvestment);
    saveInvestments();
    renderInvestments();
    calculateInvestmentYield();
    e.target.reset();
}

// -------------------- Salvar no Firebase --------------------
function saveInvestments() {
    const ref = db.ref(`${FIREBASE_PATH}master_investments`);
    const dataToSave = investments.reduce((acc, i) => {
        acc[i.id] = i;
        return acc;
    }, {});
    ref.set(dataToSave);
}

// -------------------- Carregar dados --------------------
function loadInvestments() {
    const ref = db.ref(`${FIREBASE_PATH}master_investments`);
    ref.once('value', snapshot => {
        const data = snapshot.val() || {};
        investments = Object.values(data);
        renderInvestments();
        calculateInvestmentYield();
    });
}

// -------------------- Renderizar tabela --------------------
function renderInvestments() {
    const tbody = document.getElementById('investments-log-body');
    if (!tbody) return;

    tbody.innerHTML = investments
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(inv => {
            const color = inv.action === 'Aplicar' ? 'var(--cor-sucesso)' : 'var(--cor-erro)';
            return `
                <tr>
                    <td>${inv.date}</td>
                    <td>${inv.bank}</td>
                    <td>${inv.type}</td>
                    <td style="color:${color};">${formatBRL(inv.value)}</td>
                    <td>${inv.action}</td>
                    <td><button onclick="removeInvestment('${inv.id}')">🗑️</button></td>
                </tr>
            `;
        }).join('');
}

// -------------------- Remover investimento --------------------
function removeInvestment(id) {
    if (!confirm('Remover este investimento?')) return;
    investments = investments.filter(inv => inv.id !== id);
    saveInvestments();
    renderInvestments();
    calculateInvestmentYield();
}

// -------------------- Cálculo de rendimento --------------------
function calculateInvestmentYield() {
    const cdiRateInput = document.getElementById('cdi-rate');
    const cdiRate = cdiRateInput ? (parseFloat(cdiRateInput.value) / 100) : 1.0;
    const CDI_DAILY = 0.00045; // taxa diária (~13.65% a.a.)

    let totalBalance = 0;
    const monthlyBalance = {};

    investments
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .forEach(inv => {
            const monthKey = inv.date.substring(0, 7);
            if (!monthlyBalance[monthKey]) {
                monthlyBalance[monthKey] = { invested: 0, yield: 0, balance: 0 };
            }

            if (inv.action === 'Aplicar') totalBalance += inv.value;
            else if (inv.action === 'Resgatar') totalBalance -= inv.value;

            monthlyBalance[monthKey].balance = totalBalance;
        });

    const months = Object.keys(monthlyBalance).sort();
    months.forEach((month, i) => {
        const days = new Date(month.split('-')[0], month.split('-')[1], 0).getDate();
        const prevBalance = i > 0 ? monthlyBalance[months[i - 1]].balance : 0;
        const yieldAmount = prevBalance * CDI_DAILY * days * cdiRate;
        monthlyBalance[month].yield = yieldAmount;
        monthlyBalance[month].balance += yieldAmount;
    });

    renderInvestmentChart(monthlyBalance);
}

// -------------------- Renderizar gráfico --------------------
function renderInvestmentChart(data) {
    const ctx = document.getElementById('chart-investment');
    if (!ctx) return;

    const labels = Object.keys(data).map(key => formatDisplayMonth(key));
    const balances = Object.values(data).map(item => item.balance);
    const yields = Object.values(data).map(item => item.yield);

    if (chartInvestment) chartInvestment.destroy();

    chartInvestment = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Saldo Total',
                    data: balances,
                    backgroundColor: 'rgba(33, 150, 243, 0.6)',
                    borderColor: 'rgba(33, 150, 243, 1)',
                    borderWidth: 1,
                    yAxisID: 'y'
                },
                {
                    label: 'Rendimento do Mês',
                    data: yields,
                    backgroundColor: 'rgba(76, 175, 80, 0.8)',
                    borderColor: 'rgba(76, 175, 80, 1)',
                    type: 'line',
                    fill: false,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    position: 'left',
                    title: { display: true, text: 'Saldo Total (R$)' }
                },
                y1: {
                    beginAtZero: true,
                    position: 'right',
                    grid: { drawOnChartArea: false },
                    title: { display: true, text: 'Rendimento (R$)' }
                }
            },
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

// -------------------- Inicialização --------------------
function initInvestments() {
    const form = document.getElementById('investment-form');
    if (form) form.addEventListener('submit', handleInvestmentSubmit);

    const cdiRateInput = document.getElementById('cdi-rate');
    if (cdiRateInput) cdiRateInput.addEventListener('change', calculateInvestmentYield);

    loadInvestments();
}

document.addEventListener('DOMContentLoaded', initInvestments);

// Exportar funções globais
window.removeInvestment = removeInvestment;
window.calculateInvestmentYield = calculateInvestmentYield;
