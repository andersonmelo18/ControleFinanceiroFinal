/* ==============================
   PENDENCIAS.JS – Controle de Pendências Financeiras
   ============================== */

let pendencies = [];

// -------------------- Submissão --------------------
function handlePendencySubmit(e) {
    e.preventDefault();

    const description = document.getElementById('pendency-description').value;
    const value = parseFloat(document.getElementById('pendency-value').value);
    const dueDate = document.getElementById('pendency-due-date').value;
    const paymentType = document.getElementById('pendency-payment-type').value;

    if (!description || isNaN(value) || !dueDate) {
        alert('Preencha todos os campos antes de adicionar.');
        return;
    }

    const newPendency = {
        id: generateId('pend'),
        description,
        value,
        dueDate,
        paymentType,
        status: 'pendente',
        date: new Date().toISOString().slice(0, 10)
    };

    pendencies.push(newPendency);
    savePendencies();
    renderPendencies();
    e.target.reset();
}

// -------------------- Salvar no Firebase --------------------
function savePendencies() {
    const ref = db.ref(`${FIREBASE_PATH}master_pendencies`);
    const dataToSave = pendencies.reduce((acc, p) => {
        acc[p.id] = p;
        return acc;
    }, {});
    ref.set(dataToSave);
}

// -------------------- Carregar dados --------------------
function loadPendencies() {
    const ref = db.ref(`${FIREBASE_PATH}master_pendencies`);
    ref.once('value', snapshot => {
        const data = snapshot.val() || {};
        pendencies = Object.values(data);
        renderPendencies();
        updatePendencySummary();
    });
}

// -------------------- Renderizar tabela --------------------
function renderPendencies() {
    const tbody = document.getElementById('pendency-log-body');
    if (!tbody) return;

    tbody.innerHTML = pendencies
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .map(p => {
            const statusClass = p.status === 'paga' ? 'status-paid' : 'status-pending';
            const statusText = p.status === 'paga' ? '✅ Paga' : '🔴 Pendente';
            return `
                <tr class="${p.status === 'paga' ? 'paid-row' : ''}">
                    <td>${p.description}</td>
                    <td>${formatBRL(p.value)}</td>
                    <td>${p.dueDate}</td>
                    <td>${p.paymentType}</td>
                    <td><span class="${statusClass}">${statusText}</span></td>
                    <td>
                        <button class="action-btn" onclick="togglePendencyStatus('${p.id}')">
                            ${p.status === 'paga' ? 'Marcar Pendente' : 'Marcar Paga'}
                        </button>
                        <button class="remove-btn" onclick="removePendency('${p.id}')">❌</button>
                    </td>
                </tr>
            `;
        })
        .join('');

    updatePendencySummary();
}

// -------------------- Alternar status --------------------
function togglePendencyStatus(id) {
    const pendency = pendencies.find(p => p.id === id);
    if (!pendency) return;

    const isPaying = pendency.status === 'pendente';
    pendency.status = isPaying ? 'paga' : 'pendente';

    // Ajusta o saldo em caixa se for pagamento em dinheiro/PIX
    if (pendency.paymentType === 'caixa' || pendency.paymentType.includes('PIX')) {
        const ref = db.ref(`${FIREBASE_PATH}${currentMonthKey}/cardMonthlyData`);
        ref.once('value', snapshot => {
            let cardData = snapshot.val() || { closingCash: 0 };
            if (isPaying) {
                cardData.closingCash -= pendency.value;
            } else {
                cardData.closingCash += pendency.value;
            }
            ref.set(cardData);
        });
    }

    savePendencies();
    renderPendencies();
}

// -------------------- Remover pendência --------------------
function removePendency(id) {
    if (!confirm('Tem certeza que deseja remover esta pendência?')) return;
    const pendency = pendencies.find(p => p.id === id);

    // Caso removida enquanto estava paga, reembolsa o caixa
    if (pendency && pendency.status === 'paga' && pendency.paymentType === 'caixa') {
        const ref = db.ref(`${FIREBASE_PATH}${currentMonthKey}/cardMonthlyData`);
        ref.once('value', snapshot => {
            let cardData = snapshot.val() || { closingCash: 0 };
            cardData.closingCash += pendency.value;
            ref.set(cardData);
        });
    }

    pendencies = pendencies.filter(p => p.id !== id);
    savePendencies();
    renderPendencies();
}

// -------------------- Resumo de pendências --------------------
function updatePendencySummary() {
    const totalPending = pendencies
        .filter(p => p.status === 'pendente')
        .reduce((sum, p) => sum + p.value, 0);

    const display = document.getElementById('total-pendencias');
    if (display) display.textContent = formatBRL(totalPending);
}

// -------------------- Inicialização --------------------
function initPendencies() {
    const form = document.getElementById('pendency-form');
    if (form) form.addEventListener('submit', handlePendencySubmit);
    loadPendencies();
}

document.addEventListener('DOMContentLoaded', initPendencies);

// -------------------- Funções utilitárias --------------------
function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(16).slice(2)}`;
}

function formatBRL(value) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value || 0);
}

function formatDisplayMonth(key) {
    const [year, month] = key.split('-');
    const MESES_PT = [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    return `${MESES_PT[parseInt(month, 10) - 1]} de ${year}`;
}

// Expor globalmente
window.togglePendencyStatus = togglePendencyStatus;
window.removePendency = removePendency;
