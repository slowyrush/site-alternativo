// ==========================================
// 1. ESTADO DA APLICAÇÃO (DADOS)
// ==========================================
// Tenta carregar os dados do localStorage ou inicia com dados de exemplo
let transactions = JSON.parse(localStorage.getItem('finantrac_transactions')) || [
    { id: 1, description: 'Salário Clientes', amount: 12000, type: 'income', category: 'Salário', date: '2026-07-01' },
    { id: 2, description: 'Aluguel do Apê', amount: -2500, type: 'expense', category: 'Moradia', date: '2026-07-02' },
    { id: 3, description: 'Supermercado', amount: -850, type: 'expense', category: 'Alimentação', date: '2026-07-02' },
    { id: 4, description: 'Projeto Freelance', amount: 6900, type: 'income', category: 'Salário', date: '2026-07-02' },
    { id: 5, description: 'Cinema e Jantar', amount: -1300, type: 'expense', category: 'Lazer', date: '2026-07-02' }
];

let financeChart = null;

// ==========================================
// 2. SELETORES DOM
// ==========================================
const balanceDisplay = document.getElementById('total-balance');
const incomesDisplay = document.getElementById('total-incomes');
const expensesDisplay = document.getElementById('total-expenses');
const transactionList = document.getElementById('transaction-list');
const transactionForm = document.getElementById('transaction-form');

const modalOverlay = document.getElementById('modal-overlay');
const openModalBtn = document.getElementById('open-modal');
const closeModalBtn = document.getElementById('close-modal');
const themeToggleBtn = document.getElementById('theme-toggle');

// ==========================================
// 3. FUNÇÕES DE CÁLCULO E ATUALIZAÇÃO DA UI
// ==========================================

// Formata valores para moeda local (BRL)
function formatCurrency(value) {
    return Math.abs(value).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

// Atualiza os cards de resumo (Saldo, Receitas, Despesas)
function updateSummary() {
    const incomes = transactions
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + t.amount, 0);

    const expenses = transactions
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => acc + Math.abs(t.amount), 0);

    const total = incomes - expenses;

    incomesDisplay.textContent = formatCurrency(incomes);
    expensesDisplay.textContent = formatCurrency(expenses);
    balanceDisplay.textContent = `${total < 0 ? '-' : ''} ${formatCurrency(total)}`;
    
    // Altera a cor do saldo se estiver negativo
    if (total < 0) {
        balanceDisplay.style.color = '#ef4444';
    } else {
        balanceDisplay.style.color = 'var(--text-main, #0f172a)';
    }
}

// Renderiza a lista de transações no HTML
function renderTransactions() {
    transactionList.innerHTML = '';

    if (transactions.length === 0) {
        transactionList.innerHTML = '<p class="empty-list">Nenhuma transação cadastrada.</p>';
        return;
    }

    // Mostra as últimas transações primeiro (ordem inversa)
    [...transactions].reverse().forEach(t => {
        const item = document.createElement('div');
        item.classList.add('transaction-item', t.type);

        item.innerHTML = `
            <div class="transaction-info">
                <div class="transaction-icon-box">
                    <i data-lucide="${t.type === 'income' ? 'arrow-up-circle' : 'arrow-down-circle'}"></i>
                </div>
                <div>
                    <p class="t-desc">${t.description}</p>
                    <span class="t-category">${t.category}</span>
                </div>
            </div>
            <div class="transaction-actions">
                <span class="t-amount">${t.type === 'income' ? '+' : '-'} ${formatCurrency(t.amount)}</span>
                <button class="btn-delete" onclick="deleteTransaction(${t.id})">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
        transactionList.appendChild(item);
    });

    // Recarrega os ícones do Lucide para os novos elementos criados
    lucide.createIcons();
}

// Salva os dados atuais no LocalStorage do navegador
function updateLocalStorage() {
    localStorage.setItem('finantrac_transactions', JSON.stringify(transactions));
}

// Deleta uma transação pelo ID
function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    updateLocalStorage();
    init();
}

// ==========================================
// 4. GRÁFICOS (CHART.JS)
// ==========================================
function updateChart() {
    const ctx = document.getElementById('finance-chart').getContext('2d');
    
    // Agrupa dados simples para o gráfico (Receitas vs Despesas por categoria/total)
    const totalIncomes = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + Math.abs(t.amount), 0);

    // Se o gráfico já existir, destrói para poder recriar com novos dados
    if (financeChart) {
        financeChart.destroy();
    }

    financeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Receitas', 'Despesas'],
            datasets: [{
                label: 'Volume Financeiro (R$)',
                data: [totalIncomes, totalExpenses],
                backgroundColor: ['#10b981', '#ef4444'],
                borderRadius: 8,
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0, 0, 0, 0.05)' }
                },
                x: {
                    grid: { display: false }
                }
            }
        }
    });
}

// ==========================================
// 5. EVENTOS (MODAL & FORMULÁRIO)
// ==========================================

// Abre e fecha Modal
openModalBtn.addEventListener('click', () => modalOverlay.classList.add('active'));
closeModalBtn.addEventListener('click', () => modalOverlay.classList.remove('active'));

// Fecha o modal se clicar fora dele
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.remove('active');
});

// Captura o envio do formulário
transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const description = document.getElementById('description').value;
    let amount = parseFloat(document.getElementById('amount').value);
    const type = document.getElementById('type').value;
    const category = document.getElementById('category').value;

    // Se for despesa, garante que o número guardado é negativo (opcional, para lógica interna)
    if (type === 'expense' && amount > 0) amount = -amount;
    if (type === 'income' && amount < 0) amount = Math.abs(amount);

    const newTransaction = {
        id: Date.now(), // Gera um ID único baseado no timestamp
        description,
        amount,
        type,
        category,
        date: new Date().toISOString().split('T')[0]
    };

    transactions.push(newTransaction);
    
    updateLocalStorage();
    init();

    // Limpa o formulário e fecha o modal
    transactionForm.reset();
    modalOverlay.classList.remove('active');
});

// Alternador de tema escuro (Dark Mode básico na raiz do HTML)
themeToggleBtn.addEventListener('click', () => {
    document.documentElement.classList.toggle('dark-theme');
    const icon = themeToggleBtn.querySelector('i');
    if (document.documentElement.classList.contains('dark-theme')) {
        icon.setAttribute('data-lucide', 'sun');
    } else {
        icon.setAttribute('data-lucide', 'moon');
    }
    lucide.createIcons();
});

// ==========================================
// 6. INICIALIZAÇÃO DA APP
// ==========================================
function init() {
    renderTransactions();
    updateSummary();
    updateChart();
}

// Executa ao carregar a página
init();