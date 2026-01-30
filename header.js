document.addEventListener('DOMContentLoaded', () => {
    const isHeaderNeeded = !document.querySelector('.navbar');
    if (isHeaderNeeded) {
        renderHeader();
    }
    initDropdown();

    const isFooterNeeded = !document.querySelector('footer');
    if (isFooterNeeded) {
        renderFooter();
    }
});

function renderHeader() {
    const isAuthenticated = localStorage.getItem('authenticated') === 'true';
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const userName = currentUser.firstname || 'User';
    const header = document.createElement('header');
    header.className = 'navbar';

    const navLinks = isAuthenticated ? `
        <div class="nav-main-links">
            <a href="transactions.html" class="nav-link">History</a>
        </div>
        <div class="profile-dropdown">
            <button class="profile-btn" id="profileBtn">
                <img src="https://ui-avatars.com/api/?name=${userName}&background=2e8b57&color=fff" alt="Profile" class="profile-avatar">
                <span class="profile-name">Hi, ${userName}</span>
                <span class="chevron-down">▼</span>
            </button>
            <button class="hamburger-btn" id="hamburgerBtn" style="display: none;">
                <div class="hamburger-icon">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </button>
            <div class="dropdown-menu" id="dropdownMenu">
                <div class="mobile-only-user" style="display: none; padding: 15px 20px; background: #f8f9fa; border-bottom: 1px solid #eee; margin-bottom: 5px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <img src="https://ui-avatars.com/api/?name=${userName}&background=2e8b57&color=fff" alt="Profile" style="width: 32px; border-radius: 50%;">
                        <span style="font-weight: 600; color: #2d3748;">Hi, ${userName}</span>
                    </div>
                </div>
                <a href="index.html" class="dropdown-item">Home</a>
                <a href="dashboard.html" class="dropdown-item">My Overview</a>
                <a href="transfer.html" class="dropdown-item" style="color: #2e8b57; font-weight: 600;">Send Money</a>
                <a href="profilec.html" class="dropdown-item">Settings</a>
                <a href="preferences.html" class="dropdown-item">Preference</a>
                <hr>
                <a href="#" class="dropdown-item logout" id="logoutBtn">Log out</a>
            </div>
        </div>
    ` : `
        <a href="login.html" class="nav-link">Login</a>
        <a href="signup.html" class="nav-btn">Sign Up</a>
    `;

    header.innerHTML = `
        <div class="navbar-container">
            <a href="index.html" class="navbar-logo">
                i-Monie
            </a>
            <nav class="navbar-links">
                ${navLinks}
            </nav>
        </div>
    `;

    document.body.prepend(header);
}

function renderFooter() {
    const footer = document.createElement('footer');
    footer.style.padding = '60px 20px';
    footer.style.textAlign = 'center';
    footer.style.background = '#f8f9fa';
    footer.style.borderTop = '1px solid #e2e8f0';
    footer.style.marginTop = 'auto';
    footer.style.width = '100%';
    footer.style.boxSizing = 'border-box';

    footer.innerHTML = `
        <div class="navbar-logo" style="justify-content: center; margin-bottom: 24px;">
            i-Monie
        </div>
        <div style="display: flex; justify-content: center; gap: 30px; margin-bottom: 30px;">
            <a href="#" class="nav-link">About</a>
            <a href="#" class="nav-link">Privacy</a>
            <a href="#" class="nav-link">Terms</a>
            <a href="#" class="nav-link">Contact</a>
        </div>
        <p style="color: #718096; font-size: 0.9rem;">&copy; 2026 i-Monie Inc. All rights reserved.</p>
    `;

    document.body.appendChild(footer);
}

function initDropdown() {
    const profileBtn = document.getElementById('profileBtn');
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const dropdownMenu = document.getElementById('dropdownMenu');
    const logoutBtn = document.getElementById('logoutBtn');

    if (dropdownMenu) {
        if (profileBtn) {
            profileBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdownMenu.classList.toggle('show');
            });
        }

        if (hamburgerBtn) {
            hamburgerBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdownMenu.classList.toggle('show');
                hamburgerBtn.classList.toggle('active');
            });
        }

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const isClickInsideMenu = dropdownMenu.contains(e.target);
            const isClickOnProfile = profileBtn && profileBtn.contains(e.target);
            const isClickOnHamburger = hamburgerBtn && hamburgerBtn.contains(e.target);

            if (!isClickInsideMenu && !isClickOnProfile && !isClickOnHamburger) {
                dropdownMenu.classList.remove('show');
                if (hamburgerBtn) hamburgerBtn.classList.remove('active');
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            if (typeof supabaseClient !== 'undefined') {
                await supabaseClient.auth.signOut();
            }
            localStorage.removeItem('authenticated');
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    }
}
