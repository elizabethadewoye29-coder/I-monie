// Google OAuth Configuration
// Note: Replace these with your actual Google OAuth credentials
const GOOGLE_CLIENT_ID = '679411665253-avqt1u2r8togsdij9q58bsav1mfcjsbv.apps.googleusercontent.com';
const GOOGLE_REDIRECT_URI = 'http://localhost:5500'; // Just the base URL, no path

// Handle Google Sign In
function handleGoogleSignIn() {
    // Google OAuth 2.0 authorization endpoint
    const authEndpoint = 'https://accounts.google.com/o/oauth2/v2/auth';

    // OAuth scopes
    const scope = 'openid email profile';

    // Get the current origin (base URL)
    const redirectUri = window.location.origin + '/dashboard.html';

    // Build the authorization URL
    const authUrl = new URL(authEndpoint);
    authUrl.searchParams.append('client_id', GOOGLE_CLIENT_ID);
    authUrl.searchParams.append('redirect_uri', redirectUri);
    authUrl.searchParams.append('response_type', 'code');
    authUrl.searchParams.append('scope', scope);
    authUrl.searchParams.append('prompt', 'consent');
    authUrl.searchParams.append('access_type', 'offline');

    console.log('Redirecting to:', redirectUri); // Debug info

    // Redirect to Google OAuth login page
    window.location.href = authUrl.toString();
}

// Handle OAuth callback (if implementing full OAuth flow)
function handleOAuthCallback() {
    // Extract the access token from the URL
    const params = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = params.get('access_token');

    if (accessToken) {
        // Store the token
        localStorage.setItem('googleAccessToken', accessToken);

        // Fetch user info from Google
        fetch('https://www.googleapis.com/oauth2/v1/userinfo?alt=json', {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        })
            .then(response => response.json())
            .then(data => {
                // Store user info
                localStorage.setItem('currentUser', JSON.stringify({
                    firstname: data.given_name || '',
                    lastname: data.family_name || '',
                    email: data.email,
                    picture: data.picture,
                    provider: 'google'
                }));

                // Mark as authenticated
                localStorage.setItem('authenticated', 'true');

                // Redirect to main app
                window.location.href = 'dashboard.html';
            })
            .catch(error => {
                console.error('Error fetching user info:', error);
                alert('Error during Google sign in. Please try again.');
            });
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
    // Handle OAuth callback if coming from Google redirect
    if (window.location.hash.includes('access_token')) {
        handleOAuthCallback();
    }

    // Attach click handler to Google Sign In button
    const googleSignInBtn = document.querySelector('.google-signin button');
    if (googleSignInBtn) {
        googleSignInBtn.addEventListener('click', function (e) {
            e.preventDefault();
            handleGoogleSignIn();
        });
    }
});
