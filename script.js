let isBalanceVisible = localStorage.getItem("isBalanceVisible") !== "false";
let currentCurrency = localStorage.getItem("currentCurrency") || "USD";
const EXCHANGE_RATES = {
    USD: 1,
    NGN: 1550,
    GBP: 0.78,
    EUR: 0.92,
    JPY: 156.45,
    CAD: 1.36
};
const CURRENCY_SYMBOLS = {
    USD: '$',
    NGN: '₦',
    GBP: '£',
    EUR: '€',
    JPY: '¥',
    CAD: 'C$'
};
let myChart = null;

async function refreshGlobalData() {
    const rawUser = localStorage.getItem('currentUser');
    currentUser = rawUser ? JSON.parse(rawUser) : {};

    // Check if we have a valid Supabase session if localStorage is empty or stale
    if (!currentUser.id || !currentUser.accountNumber) {
        const sessionUser = await getCurrentUser(); // from supabase-config.js
        if (sessionUser) {
            currentUser = {
                id: sessionUser.id,
                firstname: sessionUser.firstname,
                lastname: sessionUser.lastname,
                email: sessionUser.email,
                accountNumber: sessionUser.account_number
            };
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
    }

    if (currentUser.accountNumber === '9012345678') {
        transactions = checkAndSeedDemo();
    } else if (currentUser.id) {
        // Fetch real transactions from Supabase
        const { data, error } = await supabaseClient
            .from('transactions')
            .select('*')
            .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Fetch error:', error);
            transactions = [];
        } else {
            transactions = data.map(t => ({
                id: new Date(t.created_at).getTime(), // Use timestamp as ID
                description: t.description,
                amount: t.receiver_id === currentUser.id ? parseFloat(t.amount) : -parseFloat(t.amount),
                type: t.receiver_id === currentUser.id ? 'transfer_received' : 'transfer_sent'
            }));
        }
    } else {
        transactions = [];
    }
}

function checkAndSeedDemo() {
    const key = `transactions_9012345678`;
    const stored = localStorage.getItem(key);
    let parsed = [];
    try {
        if (stored && stored !== 'undefined') parsed = JSON.parse(stored);
    } catch (e) { parsed = []; }

    const currentTotal = parsed.reduce((sum, t) => sum + (t.amount || 0), 0);

    // Upgrade to Billionaire status if current balance is low or empty
    if (parsed.length === 0 || currentTotal < 500000000) {
        const seedData = [
            { id: Date.now() - 6000, description: "Received from Central Treasury: Sovereign Wealth Fund", amount: 500000000, type: 'transfer_received' },
            { id: Date.now() - 5000, description: "Received from i-Monie Ventures: Tech Unicorn Exit", amount: 450000000, type: 'transfer_received' },
            { id: Date.now() - 4000, description: "Received from Global Reserve: Strategic Reserve Transfer", amount: 35000000, type: 'transfer_received' },
            { id: Date.now() - 3000, description: "Received from Sarah: Global Portfolio Liquidation", amount: 10000000, type: 'transfer_received' },
            { id: Date.now() - 2000, description: "Received from John: Private Island Portfolio Sale", amount: 5000000, type: 'transfer_received' }
        ];
        localStorage.setItem(key, JSON.stringify(seedData));
        return seedData;
    }
    return parsed;
}


async function init() {
    selectElements();
    await refreshGlobalData();
    setupEventListeners();
    updateSummary();
    updateTransactionList();
    updateGreeting();
    updateBadge();
    initChart();
}

let balanceEl, incomeAmountEl, expenseAmountEl, transactionListEl, transactionFormEl,
    descriptionEl, amountEl, greetingNameEl, userBadgeEl, filterEl,
    filterStartDateEl, filterEndDateEl, clearFiltersBtn, visibilityToggleBtn,
    currencySwitcherEl;

function selectElements() {
    balanceEl = document.getElementById("balance");
    incomeAmountEl = document.getElementById("income-amount");
    expenseAmountEl = document.getElementById("expense-amount");
    transactionListEl = document.getElementById("transaction-list");
    transactionFormEl = document.getElementById("transaction-form");
    descriptionEl = document.getElementById("description");
    amountEl = document.getElementById("amount");
    greetingNameEl = document.getElementById("greeting-name");
    userBadgeEl = document.getElementById("user-badge");
    filterEl = document.getElementById("transaction-filter");
    filterStartDateEl = document.getElementById("filter-start-date");
    filterEndDateEl = document.getElementById("filter-end-date");
    clearFiltersBtn = document.getElementById("clear-filters");
    visibilityToggleBtn = document.getElementById("visibility-toggle");
    currencySwitcherEl = document.getElementById("currency-switcher");
}

function setupEventListeners() {
    if (transactionFormEl) transactionFormEl.addEventListener("submit", addTransaction);
    if (filterEl) filterEl.addEventListener("change", updateTransactionList);
    if (filterStartDateEl) filterStartDateEl.addEventListener("change", updateTransactionList);
    if (filterEndDateEl) filterEndDateEl.addEventListener("change", updateTransactionList);
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener("click", () => {
            if (filterEl) filterEl.value = 'all';
            if (filterStartDateEl) filterStartDateEl.value = '';
            if (filterEndDateEl) filterEndDateEl.value = '';
            updateTransactionList();
        });
    }
    if (visibilityToggleBtn) {
        visibilityToggleBtn.addEventListener("click", () => {
            isBalanceVisible = !isBalanceVisible;
            localStorage.setItem("isBalanceVisible", isBalanceVisible);
            updateSummary();
        });
    }
    if (currencySwitcherEl) {
        currencySwitcherEl.value = currentCurrency;
        currencySwitcherEl.addEventListener("change", (e) => {
            currentCurrency = e.target.value;
            localStorage.setItem("currentCurrency", currentCurrency);
            updateSummary();
        });
    }
}

function updateGreeting() {
    if (!greetingNameEl) return;
    const name = currentUser.firstname || 'User';
    greetingNameEl.textContent = `Welcome back, ${name}!`;
}

function updateBadge() {
    if (!userBadgeEl) return;
    const balanceTransactions = transactions.filter(t =>
        t.type === 'transfer_received' ||
        (t.description && t.description.startsWith('Received from'))
    );
    const balance = balanceTransactions.reduce((acc, t) => acc + t.amount, 0);

    let badgeHtml = '';
    if (balance >= 10000) {
        badgeHtml = `<span style="background: linear-gradient(135deg, #FFD700, #FFA500); color: white; padding: 10px 20px; border-radius: 50px; font-weight: 700; font-size: 0.9rem; box-shadow: 0 4px 15px rgba(255, 215, 0, 0.4); display: inline-flex; align-items: center; gap: 8px;">👑 SAVER ELITE</span>`;
    } else if (balance >= 5000) {
        badgeHtml = `<span style="background: linear-gradient(135deg, #C0C0C0, #808080); color: white; padding: 10px 20px; border-radius: 50px; font-weight: 700; font-size: 0.9rem; box-shadow: 0 4px 15px rgba(192, 192, 192, 0.4); display: inline-flex; align-items: center; gap: 8px;">🥈 SILVER MASTER</span>`;
    } else if (balance >= 1000) {
        badgeHtml = `<span style="background: linear-gradient(135deg, #CD7F32, #8B4513); color: white; padding: 10px 20px; border-radius: 50px; font-weight: 700; font-size: 0.9rem; box-shadow: 0 4px 15px rgba(205, 127, 50, 0.4); display: inline-flex; align-items: center; gap: 8px;">🥉 SAVVY BUDGETER</span>`;
    } else if (balance < 0) {
        badgeHtml = `<span style="background: linear-gradient(135deg, #FF4B2B, #FF416C); color: white; padding: 10px 20px; border-radius: 50px; font-weight: 700; font-size: 0.9rem; box-shadow: 0 4px 15px rgba(255, 75, 43, 0.4); display: inline-flex; align-items: center; gap: 8px;">⚠️ DEBT PATROL</span>`;
    } else {
        badgeHtml = `<span style="background: linear-gradient(135deg, #2e8b57, #3cb371); color: white; padding: 10px 20px; border-radius: 50px; font-weight: 700; font-size: 0.9rem; box-shadow: 0 4px 15px rgba(46, 139, 87, 0.4); display: inline-flex; align-items: center; gap: 8px;">🌱 STARTER</span>`;
    }
    userBadgeEl.innerHTML = badgeHtml;
}

function initChart() {
    const ctx = document.getElementById('analyticsChart');
    if (!ctx) return;

    Chart.defaults.color = '#848e9c';
    Chart.defaults.borderColor = '#2b2f36';

    myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'BUY (Income)',
                    data: [],
                    borderColor: '#00ff00',
                    backgroundColor: 'rgba(0, 255, 0, 0.05)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0,
                    pointRadius: 2,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#00ff00'
                },
                {
                    label: 'SELL (Expenses)',
                    data: [],
                    borderColor: '#ff0033',
                    backgroundColor: 'rgba(255, 0, 51, 0.05)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0,
                    pointRadius: 2,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#ff0033'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(132, 142, 156, 0.1)' },
                    ticks: { callback: (value) => '$' + value }
                },
                x: { grid: { display: true, color: 'rgba(132, 142, 156, 0.05)' } }
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: { usePointStyle: true, color: '#f0b90b' }
                },
                tooltip: {
                    backgroundColor: '#1e2329',
                    titleColor: '#f0b90b',
                    bodyColor: '#e9eaeb',
                    borderColor: '#474d57',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: true,
                    callbacks: {
                        label: function (context) {
                            return context.dataset.label + ': $' + context.parsed.y;
                        }
                    }
                }
            }
        }
    });
    updateChart();
}

function updateChart() {
    if (!myChart) return;
    const sorted = [...transactions].sort((a, b) => a.id - b.id);
    const incomeData = [];
    const expenseData = [];
    const labels = [];

    sorted.forEach(t => {
        const date = new Date(t.id);
        const formattedDate = date.toLocaleDateString(undefined, {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        labels.push(formattedDate);
        if (t.amount > 0) {
            incomeData.push(t.amount);
            expenseData.push(0);
        } else {
            incomeData.push(0);
            expenseData.push(Math.abs(t.amount));
        }
    });

    myChart.data.labels = labels;
    myChart.data.datasets[0].data = incomeData;
    myChart.data.datasets[1].data = expenseData;

    myChart.options.plugins.tooltip.callbacks.title = function (context) {
        const index = context[0].dataIndex;
        return sorted[index] ? sorted[index].description + ' (' + labels[index] + ')' : labels[index];
    };

    myChart.update();
}

function addTransaction(e) { e.preventDefault(); /* manual adding disabled */ }

function updateTransactionList() {
    if (!transactionListEl) return;
    transactionListEl.innerHTML = "";

    let filteredTransactions = [...transactions];
    const filterValue = filterEl ? filterEl.value : 'all';
    if (filterValue === 'income') {
        filteredTransactions = filteredTransactions.filter(t => t.amount > 0);
    } else if (filterValue === 'expenses') {
        filteredTransactions = filteredTransactions.filter(t => t.amount < 0);
    }

    const startDateVal = filterStartDateEl ? filterStartDateEl.value : '';
    const endDateVal = filterEndDateEl ? filterEndDateEl.value : '';

    if (startDateVal) {
        const start = new Date(startDateVal).getTime();
        filteredTransactions = filteredTransactions.filter(t => t.id >= start);
    }
    if (endDateVal) {
        const end = new Date(endDateVal).getTime() + (24 * 60 * 60 * 1000) - 1;
        filteredTransactions = filteredTransactions.filter(t => t.id <= end);
    }

    if (filteredTransactions.length === 0) {
        transactionListEl.innerHTML = `<p style="text-align: center; color: #999; margin: 40px 0;">No transactions found.</p>`;
        return;
    }

    filteredTransactions.sort((a, b) => b.id - a.id).forEach((transaction) => {
        const li = document.createElement("li");
        li.className = `transaction ${transaction.amount > 0 ? "income" : "expenses"}`;
        const sign = transaction.amount > 0 ? "+" : "-";
        li.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: flex-start;">
                <span style="font-weight: 500;">${escapeHtml(transaction.description)}</span>
                <small style="color: #999;">${new Date(transaction.id).toLocaleDateString()}</small>
            </div>
            <div style="display: flex; align-items: center; gap: 15px;">
                <span class="transaction-amount" style="font-weight: 600;">${sign}$${Math.abs(transaction.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
        `;
        transactionListEl.appendChild(li);
    });
}

function updateSummary() {
    const balance = transactions.reduce((acc, t) => acc + t.amount, 0);

    const income = transactions.filter(t => t.amount > 0).reduce((acc, t) => acc + t.amount, 0);
    const expense = transactions.filter(t => t.amount < 0).reduce((acc, t) => acc + t.amount, 0);

    const format = (val) => {
        const rate = EXCHANGE_RATES[currentCurrency] || 1;
        const symbol = CURRENCY_SYMBOLS[currentCurrency] || '$';
        const converted = val * rate;
        return `${symbol}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };
    const mask = "****";

    if (balanceEl) balanceEl.textContent = isBalanceVisible ? format(balance) : mask;
    if (incomeAmountEl) incomeAmountEl.textContent = isBalanceVisible ? format(income) : mask;
    if (expenseAmountEl) expenseAmountEl.textContent = isBalanceVisible ? format(Math.abs(expense)) : mask;

    if (visibilityToggleBtn) {
        const eyeIcon = visibilityToggleBtn.querySelector('img');
        if (eyeIcon) eyeIcon.src = isBalanceVisible ? 'eye-open.svg' : 'eye-closed.svg';
    }
    updateChart();
}

function escapeHtml(unsafe) {
    return String(unsafe).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

if (document.readyState === 'complete' || document.readyState === 'interactive') {
    init();
} else {
    document.addEventListener('DOMContentLoaded', init);
}