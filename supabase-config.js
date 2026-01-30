// Supabase Configuration for i-Monie
const SUPABASE_URL = "https://ppirheptnilhhcvyvxqr.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBwaXJoZXB0bmlsaGhjdnl2eHFyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2ODY2MzMsImV4cCI6MjA4NTI2MjYzM30.s1fs8cDpv82O359F4u746ldZf0Lzy8uuozd1YUkA3cs";

// Initialize the Supabase client but use a unique variable name to avoid CDN global name conflicts
// window.supabase is the library itself. We create an instance and call it supabaseClient.
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Helper to get current session
async function getCurrentUser() {
    try {
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (error || !session) return null;

        // Get profile data
        const { data: profile, error: profileError } = await supabaseClient
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

        if (profileError) return null;
        return { ...session.user, ...profile };
    } catch (e) {
        console.error("Error in getCurrentUser:", e);
        return null;
    }
}
