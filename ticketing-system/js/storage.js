function initStorage() {
    if (!localStorage.getItem('bts_users')) {
        const initialUsers = [
            { id: "U1001", name: "System Admin", department: "IT", email: "admin@bank.com", phone: "03000000000", role: "Admin", status: "Active", password: "admin" },
            { id: "U1002", name: "Ahmed Khan", department: "Operations", email: "ahmed@bank.com", phone: "03001111111", role: "User", status: "Active", password: "user" },
            { id: "U1003", name: "Fatima Ali", department: "Card Services", email: "fatima@bank.com", phone: "03002222222", role: "User", status: "Active", password: "user" },
            { id: "U1004", name: "Bilal Tariq", department: "Fraud", email: "bilal@bank.com", phone: "03003333333", role: "User", status: "Active", password: "user" },
            { id: "U1005", name: "Sana Malik", department: "Retail Banking", email: "sana@bank.com", phone: "03004444444", role: "User", status: "Active", password: "user" }
        ];
        localStorage.setItem('bts_users', JSON.stringify(initialUsers));
    }

    if (!localStorage.getItem('bts_tickets')) {
        const categories = ["ATM Issue", "Card Transaction Issue", "Internet Banking", "Mobile Banking", "System Access Request", "Network Issue", "Hardware Issue", "Fraud Alert", "Other"];
        const statuses = ["Open", "In Progress", "Pending", "Resolved", "Closed"];
        const priorities = ["Low", "Medium", "High", "Critical"];
        const creators = ["U1002", "U1003", "U1004", "U1005"];

        let tickets = [];
        for (let i = 1; i <= 20; i++) {
            tickets.push({
                id: "TKT-" + (1000 + i),
                title: "Simulated Issue " + i,
                category: categories[i % categories.length],
                description: "This is an auto-generated issue description for ticket " + i,
                department: i % 2 === 0 ? "IT" : "Operations",
                priority: priorities[i % priorities.length],
                status: statuses[i % statuses.length],
                createdBy: creators[i % creators.length],
                assignedTo: i % 3 === 0 ? "U1001" : "",
                createdAt: new Date(Date.now() - (i * 3600000 * 24)).toISOString(),
                updatedAt: new Date().toISOString(),
                comments: []
            });
        }
        localStorage.setItem('bts_tickets', JSON.stringify(tickets));
    }
}

function getUsers() {
    return JSON.parse(localStorage.getItem('bts_users')) || [];
}

function saveUsers(users) {
    localStorage.setItem('bts_users', JSON.stringify(users));
}

function getTickets() {
    return JSON.parse(localStorage.getItem('bts_tickets')) || [];
}

function saveTickets(tickets) {
    localStorage.setItem('bts_tickets', JSON.stringify(tickets));
}

function getLatestTicketId() {
    const tickets = getTickets();
    if (tickets.length === 0) return 1000;
    const ids = tickets.map(t => parseInt(t.id.split('-')[1]));
    return Math.max(...ids);
}

function generateTicketId() {
    return "TKT-" + (getLatestTicketId() + 1);
}

function getLatestUserId() {
    const users = getUsers();
    if (users.length === 0) return 1000;
    const ids = users.map(u => parseInt(u.id.substring(1)));
    return Math.max(...ids);
}

function generateUserId() {
    return "U" + (getLatestUserId() + 1);
}

function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString();
}

window.addEventListener('DOMContentLoaded', initStorage);
