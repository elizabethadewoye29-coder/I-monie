document.addEventListener('DOMContentLoaded', () => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (currentUser.firstname) {
        document.getElementById('firstname').value = currentUser.firstname || '';
        document.getElementById('lastname').value = currentUser.lastname || '';
        document.getElementById('email').value = currentUser.email || '';
        document.getElementById('telephone').value = currentUser.phone || '';
        document.getElementById('display-name').textContent = `${currentUser.firstname} ${currentUser.lastname}`;
        document.getElementById('display-email').textContent = currentUser.email;
        document.getElementById('display-account').textContent = currentUser.accountNumber || 'N/A';
        document.getElementById('profileImage').src = `https://ui-avatars.com/api/?name=${currentUser.firstname}&background=2e8b57&color=fff`;
    }

    // Demo Reset Section Handling
    const demoResetSection = document.getElementById('demo-reset-section');
    const resetDemoBtn = document.getElementById('resetDemoBtn');

    if (currentUser.accountNumber === '9012345678') {
        if (demoResetSection) demoResetSection.style.display = 'block';
    }

    if (resetDemoBtn) {
        resetDemoBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to reset your billionaire portfolio? This will clear all spending history and return you to $1,000,000,000.00.')) {
                localStorage.removeItem('transactions_9012345678');
                alert('Portfolio successfully restored to Billionaire status!');
                window.location.href = 'dashboard.html';
            }
        });
    }

    const form = document.getElementById('information-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const updatedUser = {
            ...currentUser,
            firstname: document.getElementById('firstname').value,
            lastname: document.getElementById('lastname').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('telephone').value
        };

        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        alert('Profile updated successfully!');
        window.location.reload();
    });
});
