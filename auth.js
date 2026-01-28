// Initial User Database (used if none exists in localStorage)
const DEFAULT_USERS = [
    {
        username: "admin",
        password: "admin_password",
        expiry: "2099-12-31",
        isAdmin: true
    },
    {
        username: "friend1",
        password: "password123",
        expiry: "2026-06-01",
        isAdmin: false
    }
];

// Load users from localStorage or use defaults
let USERS = JSON.parse(localStorage.getItem('portal_users')) || DEFAULT_USERS;

// Helper to save users
const saveUsers = () => {
    localStorage.setItem('portal_users', JSON.stringify(USERS));
};

// Ensure users are saved initially
if (!localStorage.getItem('portal_users')) {
    saveUsers();
}

// Auth Service
const AuthService = {
    login: (username, password) => {
        const user = USERS.find(u => u.username === username && u.password === password);

        if (!user) {
            return { success: false, message: "Invalid username or password" };
        }

        const now = new Date();
        const expiryDate = new Date(user.expiry);

        if (now > expiryDate) {
            return { success: false, message: "Subscription expired. Please contact the administrator." };
        }

        // Store session
        const sessionData = {
            username: user.username,
            expiry: user.expiry,
            isAdmin: user.isAdmin,
            loginTime: now.getTime()
        };
        localStorage.setItem('portal_session', JSON.stringify(sessionData));

        return { success: true, isAdmin: user.isAdmin };
    },

    logout: () => {
        localStorage.removeItem('portal_session');
        window.location.href = '../tool-portal/index.html';
    },

    isLoggedIn: () => {
        const session = localStorage.getItem('portal_session');
        if (!session) return false;

        const data = JSON.parse(session);
        const now = new Date();
        const expiryDate = new Date(data.expiry);

        // Check if subscription is still valid
        if (now > expiryDate) {
            AuthService.logout();
            return false;
        }

        return true;
    },

    requireAuth: () => {
        if (!AuthService.isLoggedIn()) {
            console.log("🔒 Auth redirect: No valid session found.");
            window.location.href = '../tool-portal/index.html';
        }
    },

    requireAdmin: () => {
        const session = JSON.parse(localStorage.getItem('portal_session'));
        if (!session || !session.isAdmin) {
            window.location.href = 'dashboard.html';
        }
    },

    // Admin Tools
    addUser: (username, password, expiry) => {
        if (USERS.find(u => u.username === username)) {
            return { success: false, message: "User already exists" };
        }
        USERS.push({ username, password, expiry, isAdmin: false });
        saveUsers();
        return { success: true };
    },

    extendSubscription: (username, days) => {
        const user = USERS.find(u => u.username === username);
        if (user) {
            const currentExpiry = new Date(user.expiry);
            const newExpiry = new Date(currentExpiry.getTime() + (days * 24 * 60 * 60 * 1000));
            user.expiry = newExpiry.toISOString().split('T')[0];
            saveUsers();
            return true;
        }
        return false;
    },

    deleteUser: (username) => {
        USERS = USERS.filter(u => u.username !== username || u.isAdmin); // Don't delete admin
        saveUsers();
    }
};

// Check auth on non-login pages
if (window.location.pathname.includes('dashboard.html')) {
    AuthService.requireAuth();
}
if (window.location.pathname.includes('admin.html')) {
    AuthService.requireAdmin();
}
