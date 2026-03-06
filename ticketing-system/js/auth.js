function login(email, password) {
    initStorage(); // Ensure DB is loaded
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        if (user.status !== "Active") {
            alert("Account is inactive. Please contact administrator.");
            return false;
        }
        delete user.password; // Don't store password in session
        sessionStorage.setItem('bts_session', JSON.stringify(user));
        return true;
    }
    return false;
}

function logout() {
    sessionStorage.removeItem('bts_session');
    window.location.href = "login.html";
}

function getCurrentUser() {
    const session = sessionStorage.getItem('bts_session');
    return session ? JSON.parse(session) : null;
}

function checkAuth() {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = "login.html";
    }
    return user;
}

function checkAdminAuth() {
    const user = checkAuth();
    if (user && user.role !== "Admin") {
        alert("Unauthorized access");
        window.location.href = "dashboard.html";
    }
    return user;
}

document.addEventListener("DOMContentLoaded", () => {
    // Populate user info in header
    const user = getCurrentUser();
    if (user) {
        const userNameSpan = document.getElementById("logged-in-user-name");
        const userRoleSpan = document.getElementById("logged-in-user-role");
        if (userNameSpan) userNameSpan.textContent = user.name;
        if (userRoleSpan) userRoleSpan.textContent = user.role;
        
        // Hide Admin links if not Admin
        if (user.role !== "Admin") {
            const adminLinks = document.querySelectorAll('.admin-only');
            adminLinks.forEach(link => link.style.display = 'none');
        }
    }
});
