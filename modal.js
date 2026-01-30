
            // Handle Terms and Conditions Modal for Signup
            function initializeSignupTerms() {
                const modal = document.getElementById('termsModal');
                const declineModal = document.getElementById('declineModal');
                const signupContainer = document.getElementById('signupContainer');
                const acceptBtn = document.getElementById('acceptBtn');
                const declineBtn = document.getElementById('declineBtn');
                const declineOkBtn = document.getElementById('declineOkBtn');

                // Show modal on signup page
                modal.style.display = 'flex';
                signupContainer.classList.add('signup-hidden');

                // Handle Accept
                acceptBtn.addEventListener('click', function() {
                    localStorage.setItem('termsAccepted', 'true');
                    modal.style.display = 'none';
                    signupContainer.classList.remove('signup-hidden');
                });

                // Handle Decline
                declineBtn.addEventListener('click', function() {
                    modal.style.display = 'none';
                    declineModal.style.display = 'flex';
                });

                // Handle Decline OK button
                declineOkBtn.addEventListener('click', function() {
                    window.location.href = 'login.html';
                });
            }

            // Initialize when DOM is ready
            window.addEventListener('DOMContentLoaded', initializeSignupTerms);
        