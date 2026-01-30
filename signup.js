// Signup form handler: using Supabase Auth & Database
(() => {
    const form = document.getElementById('signup-details');
    const msgEl = document.getElementById('signup-msg');

    if (!form) return;

    function showMessage(text, type = 'error') {
        if (!msgEl) return;
        msgEl.textContent = text;
        msgEl.className = 'signup-msg ' + (type === 'success' ? 'ok' : 'error');
        msgEl.style.display = 'block';
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // collect form values
        const firstname = document.getElementById('firstname')?.value.trim() || '';
        const lastname = document.getElementById('lastname')?.value.trim() || '';
        const email = document.getElementById('email')?.value.trim() || '';
        const phone = document.getElementById('phone')?.value.trim() || '';
        const password = document.getElementById('password')?.value || '';
        const confirmPassword = document.getElementById('confirm-password')?.value || '';

        // Check terms
        const termsAccepted = localStorage.getItem('termsAccepted') === 'true';

        // validate
        if (!firstname || !lastname || !email || !phone || !password || !confirmPassword) {
            showMessage('Please fill in all fields.', 'error');
            return;
        }

        if (password !== confirmPassword) {
            showMessage('Passwords do not match.', 'error');
            return;
        }

        if (password.length < 8) {
            showMessage('Password must be at least 8 characters.', 'error');
            return;
        }

        if (!termsAccepted) {
            showMessage('You must accept the Terms and Conditions.', 'error');
            return;
        }

        // generate account number
        const numericPhone = phone.replace(/\D/g, '');
        const accountNumber = numericPhone.slice(-10); // Ensure exactly 10 digits

        showMessage('Creating account...', 'success');

        try {
            console.log('Step 1: Attempting Supabase Auth Sign Up...');
            const { data: authData, error: authError } = await supabaseClient.auth.signUp({
                email,
                password,
            });

            if (authError) {
                console.error('Auth Error Details:', authError);
                throw authError;
            }
            console.log('Step 1 Success: Auth user created.', authData.user?.id);

            // 2. Create Profile in 'profiles' table
            console.log('Step 2: Attempting to insert profile record...');
            const { error: profileError } = await supabaseClient
                .from('profiles')
                .insert([
                    {
                        id: authData.user.id,
                        firstname,
                        lastname,
                        email,
                        account_number: accountNumber
                    }
                ]);

            if (profileError) {
                console.error('Profile Insert Error Details:', profileError);
                throw profileError;
            }
            console.log('Step 2 Success: Profile created.');

            // 3. Show congratulatory modal
            const successModal = document.getElementById('successModal');
            const startBtn = document.getElementById('startBtn');

            if (successModal && startBtn) {
                successModal.style.display = 'flex';
                startBtn.addEventListener('click', () => {
                    window.location.href = 'login.html';
                });
            } else {
                showMessage('Account created! Verification email sent (if enabled). Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            }

        } catch (error) {
            console.error('Signup Error Overview:', error);

            let userFriendlyMsg = 'An error occurred during signup.';

            if (error.message && error.message.includes('already registered')) {
                userFriendlyMsg = 'This email is already registered with i-Monie.';
            } else if (error.code === '42501' || (error.status === 403)) {
                userFriendlyMsg = 'Permission denied by database (Check RLS Policies).';
            } else {
                userFriendlyMsg = error.message || userFriendlyMsg;
            }

            showMessage(userFriendlyMsg, 'error');
        }
    });
})();
