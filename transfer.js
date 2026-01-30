document.addEventListener('DOMContentLoaded', async () => {
    const transferForm = document.getElementById('transfer-form');
    const bankSelect = document.getElementById('bank-select');
    const recipientInput = document.getElementById('recipient-account');
    const recipientPreview = document.getElementById('recipient-preview');
    const amountInput = document.getElementById('transfer-amount');
    const balanceDisplay = document.getElementById('current-balance');
    const maxBtn = document.getElementById('max-btn');
    const msgEl = document.getElementById('transfer-msg');
    const currencySelect = document.getElementById('currency-select');
    const conversionPreview = document.getElementById('conversion-preview');
    const convertedAmountEl = document.getElementById('converted-amount');

    const EXCHANGE_RATES = {
        USD: 1,
        NGN: 1550.00,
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

    // Auth Check
    const userData = localStorage.getItem('currentUser');
    if (!localStorage.getItem('authenticated') || !userData) {
        window.location.href = 'login.html';
        return;
    }
    const currentUser = JSON.parse(userData);

    // Initial state
    let transactions = [];
    let currentSpendableBalance = 0;

    async function loadBalance() {
        if (currentUser.accountNumber === '9012345678') {
            const key = `transactions_9012345678`;
            const stored = localStorage.getItem(key);
            transactions = stored ? JSON.parse(stored) : [];
        } else {
            const { data, error } = await supabaseClient
                .from('transactions')
                .select('*')
                .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`);

            if (error) {
                console.error(error);
                transactions = [];
            } else {
                transactions = data.map(t => ({
                    amount: t.receiver_id === currentUser.id ? parseFloat(t.amount) : -parseFloat(t.amount)
                }));
            }
        }

        // Calculate Spendable (Liquid) Balance
        currentSpendableBalance = transactions.reduce((acc, t) => acc + t.amount, 0);

        // We show "Available" as the liquid balance for the user to know what they can actually send
        balanceDisplay.textContent = `Available: $${currentSpendableBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    }

    await loadBalance();

    // Recipient Real-time Validation
    recipientInput.addEventListener('input', async () => {
        const val = recipientInput.value.trim();
        const bank = bankSelect ? bankSelect.value : 'apex';

        if (bank !== 'apex') {
            if (val.length === 10) {
                recipientPreview.textContent = "External account detected. Ready for transfer.";
                recipientPreview.style.color = "#2e8b57";
            } else {
                recipientPreview.textContent = "Please enter a 10-digit NUBAN number.";
                recipientPreview.style.color = "#718096";
            }
            return;
        }

        if (val === currentUser.accountNumber) {
            recipientPreview.textContent = "You can't send money to yourself.";
            recipientPreview.style.color = "#dc2626";
            return;
        }

        if (val.length === 10) {
            // Check Supabase for recipient
            const { data, error } = await supabaseClient
                .from('profiles')
                .select('firstname, lastname, id')
                .eq('account_number', val)
                .single();

            if (data) {
                recipientPreview.textContent = `Pay to: ${data.firstname} ${data.lastname}`;
                recipientPreview.style.color = "#2e8b57";
                recipientPreview.dataset.recipientId = data.id;
                recipientPreview.dataset.recipientName = data.firstname;
            } else {
                recipientPreview.textContent = "User not found in i-Monie.";
                recipientPreview.style.color = "#dc2626";
            }
        } else {
            recipientPreview.textContent = "";
        }
    });

    bankSelect.addEventListener('change', () => {
        recipientPreview.textContent = "";
        recipientInput.value = "";
    });

    function updateConversion() {
        const amount = parseFloat(amountInput.value);
        const targetCurrency = currencySelect.value;
        const rate = EXCHANGE_RATES[targetCurrency];
        const symbol = CURRENCY_SYMBOLS[targetCurrency];

        if (isNaN(amount) || amount <= 0 || targetCurrency === 'USD') {
            conversionPreview.style.display = 'none';
            return;
        }

        const converted = amount * rate;
        convertedAmountEl.textContent = `${symbol}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        conversionPreview.style.display = 'block';
    }

    amountInput.addEventListener('input', updateConversion);
    currencySelect.addEventListener('change', updateConversion);

    maxBtn.addEventListener('click', () => {
        amountInput.value = Math.max(0, currentSpendableBalance).toFixed(2);
    });

    function showMessage(text, type = 'error') {
        msgEl.textContent = text;
        msgEl.style.display = 'block';
        msgEl.className = 'signup-msg ' + (type === 'success' ? 'ok' : 'error');
        msgEl.style.textAlign = 'center';
    }

    transferForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const bankVal = bankSelect.value;
        const bankName = bankSelect.options[bankSelect.selectedIndex].text;
        const recipientAccount = recipientInput.value.trim();
        const amount = parseFloat(amountInput.value);
        const note = document.getElementById('transfer-note').value.trim() || 'Money Transfer';
        const targetCurrency = currencySelect.value;
        const rate = EXCHANGE_RATES[targetCurrency];
        const symbol = CURRENCY_SYMBOLS[targetCurrency];
        const convertedAmount = amount * rate;
        const conversionText = targetCurrency !== 'USD' ? ` (Converted: ${symbol}${convertedAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })})` : '';

        if (isNaN(amount) || amount <= 0) {
            showMessage("Please enter a valid amount.");
            return;
        }

        if (amount > currentSpendableBalance) {
            showMessage("Insufficient funds.");
            return;
        }

        const modal = document.getElementById('processing-modal');
        const loader = document.getElementById('loader');
        const title = document.getElementById('process-title');
        const pmsg = document.getElementById('process-msg');
        const doneBtn = document.getElementById('close-success-btn');

        modal.classList.remove('hidden');
        loader.style.display = 'block';
        doneBtn.style.display = 'none';

        try {
            const isDemo = currentUser.accountNumber === '9012345678';
            const senderId = currentUser.id || 'demo-sender-id';

            if (bankVal === 'apex') {
                const recipientId = recipientPreview.dataset.recipientId;
                const recipientName = recipientPreview.dataset.recipientName;

                if (!recipientId) throw new Error("Please verify recipient account number.");

                if (isDemo) {
                    // 1. Local Debit for Demo User
                    const key = `transactions_9012345678`;
                    let localTx = [];
                    try {
                        const stored = localStorage.getItem(key);
                        if (stored) localTx = JSON.parse(stored);
                    } catch (e) { }

                    const newTx = {
                        id: Date.now(),
                        sender_id: senderId,
                        receiver_id: recipientId,
                        amount: -amount, // Debit
                        description: `Transfer to ${recipientName}: ${note}${conversionText}`,
                        type: 'transfer_sent'
                    };
                    localTx.push(newTx);
                    localStorage.setItem(key, JSON.stringify(localTx));

                    // 2. Cloud Credit for REAL Receiver
                    // Note: Since 'demo-sender-id' is NOT a valid UUID, we must send NULL for sender_id
                    // Supabase requires UUID format. 'null' represents an anonymous/system sender.
                    const { error: cloudError } = await supabaseClient
                        .from('transactions')
                        .insert([
                            {
                                sender_id: null, // Bypasses UUID error
                                receiver_id: recipientId,
                                amount: amount,
                                description: `Billionaire Demo Gift: ${note}${conversionText}`,
                                type: 'transfer_received'
                            }
                        ]);

                    if (cloudError) console.warn("Could not credit real recipient in cloud:", cloudError);
                } else {
                    // REGULAR MODE: Cloud Supabase - Two-sided transaction
                    const transactionsToInsert = [
                        {
                            sender_id: senderId,
                            receiver_id: recipientId,
                            amount: amount,
                            description: `Transfer to ${recipientName}: ${note}${conversionText}`,
                            type: 'transfer_sent'
                        },
                        {
                            sender_id: senderId,
                            receiver_id: recipientId,
                            amount: amount,
                            description: `Transfer from ${currentUser.firstname}: ${note}${conversionText}`,
                            type: 'transfer_received'
                        }
                    ];

                    const { error } = await supabaseClient
                        .from('transactions')
                        .insert(transactionsToInsert);

                    if (error) throw error;
                }

                title.textContent = "Transfer Successful!";
                pmsg.textContent = `You've sent $${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} to ${recipientName}.`;
            } else {
                // External Transfer
                if (isDemo) {
                    const key = `transactions_9012345678`;
                    let localTx = [];
                    try {
                        const stored = localStorage.getItem(key);
                        if (stored) localTx = JSON.parse(stored);
                    } catch (e) { }

                    const newTx = {
                        id: Date.now(),
                        sender_id: senderId,
                        receiver_id: null,
                        amount: -amount, // Debit
                        description: `External Transfer to ${recipientAccount} (${bankName}): ${note}${conversionText}`,
                        type: 'transfer_sent'
                    };
                    localTx.push(newTx);
                    localStorage.setItem(key, JSON.stringify(localTx));
                } else {
                    const { error } = await supabaseClient
                        .from('transactions')
                        .insert([
                            {
                                sender_id: senderId,
                                receiver_id: null,
                                amount: -amount, // Debit for sender
                                description: `External Transfer to ${recipientAccount} (${bankName}): ${note}${conversionText}`,
                                type: 'transfer_sent'
                            }
                        ]);
                    if (error) throw error;
                }

                title.textContent = "Transfer Initiated!";
                pmsg.textContent = `External transfer of $${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} to ${bankName} is being processed.`;
            }

            loader.style.display = 'none';
            doneBtn.style.display = 'block';
            doneBtn.addEventListener('click', () => {
                window.location.href = 'dashboard.html';
            });

        } catch (error) {
            console.error(error);
            modal.classList.add('hidden');
            showMessage(error.message || "An error occurred during transfer.", 'error');
        }
    });
});
