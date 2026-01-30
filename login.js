// Login handler: using Supabase Auth (Account Number + Password)
(() => {
    const accountEl = document.getElementById('accountNumber');
    const passEl = document.getElementById('password');
    const form = document.getElementById('contact-details');
    const msgEl = document.getElementById('login-msg');

    function showMessage(text, type = 'error') {
        if (!msgEl) return;
        msgEl.textContent = text;
        msgEl.className = 'login-msg ' + (type === 'success' ? 'ok' : 'error');
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const accountNumber = accountEl ? accountEl.value.trim() : '';
            const password = passEl ? passEl.value : '';

            if (!accountNumber || !password) {
                showMessage('Please enter account number and password.', 'error');
                return;
            }

            // Special case for local demo account
            if (accountNumber === '9012345678' && password === 'demo123') {
                localStorage.setItem('authenticated', 'true');
                localStorage.setItem('currentUser', JSON.stringify({
                    firstname: 'Demo',
                    lastname: 'User',
                    email: 'demo@demo.com',
                    accountNumber: '9012345678'
                }));
                showMessage('Signed in — redirecting...', 'success');
                setTimeout(() => { window.location.href = 'dashboard.html'; }, 700);
                return;
            }

            showMessage('Logging in...', 'success');

            try {
                // 1. Look up email associated with this account number
                const { data: profile, error: profileLookupError } = await supabaseClient
                    .from('profiles')
                    .select('email, firstname, lastname, account_number, id')
                    .eq('account_number', accountNumber)
                    .single();

                if (profileLookupError || !profile) {
                    throw new Error('Account number not found.');
                }

                // 2. Supabase Auth Sign In using the retrieved email
                const { data: authData, error: authError } = await supabaseClient.auth.signInWithPassword({
                    email: profile.email,
                    password: password,
                });

                if (authError) throw authError;

                // 3. Cache in localStorage for existing UI logic
                localStorage.setItem('authenticated', 'true');
                localStorage.setItem('currentUser', JSON.stringify({
                    id: authData.user.id,
                    firstname: profile.firstname,
                    lastname: profile.lastname,
                    email: profile.email,
                    accountNumber: profile.account_number
                }));

                showMessage('Success! Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 700);

            } catch (error) {
                console.error('Login Error:', error);
                showMessage(error.message || 'Invalid account number or password.', 'error');
            }
        });
    }
})();
