let adminState = {
    allTickets: [],
    allUsers: [],
    currentPage: 1,
    pageSize: 10,
    currentTicketId: null,
    userFormMode: 'create'
};

document.addEventListener("DOMContentLoaded", () => {
    checkAdminAuth();

    // Determine which page we are on based on URL or elements
    if (document.getElementById("admin-tickets-table")) {
        initTicketsPage();
    } else if (document.getElementById("admin-users-table")) {
        initUsersPage();
    }
});

/* =========================================
   TICKETS MANAGEMENT LOGIC
   ========================================= */
function initTicketsPage() {
    loadAdminTickets();
    document.getElementById('admin-search').addEventListener('input', () => { adminState.currentPage = 1; loadAdminTickets(); });
    document.getElementById('admin-filter-status').addEventListener('change', () => { adminState.currentPage = 1; loadAdminTickets(); });
    document.getElementById('admin-filter-priority').addEventListener('change', () => { adminState.currentPage = 1; loadAdminTickets(); });
}

function loadAdminTickets() {
    adminState.allTickets = getTickets();
    const users = getUsers();
    
    // Apply filters
    const search = document.getElementById('admin-search').value.toLowerCase();
    const statusF = document.getElementById('admin-filter-status').value;
    const prioF = document.getElementById('admin-filter-priority').value;

    let filtered = adminState.allTickets.filter(t => {
        const matchSearch = t.id.toLowerCase().includes(search) || t.title.toLowerCase().includes(search) || t.department.toLowerCase().includes(search);
        const matchStatus = statusF === "" || t.status === statusF;
        const matchPrio = prioF === "" || t.priority === prioF;
        return matchSearch && matchStatus && matchPrio;
    });

    // Sort by newest first
    filtered.sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    // Pagination
    const totalPages = Math.ceil(filtered.length / adminState.pageSize) || 1;
    if (adminState.currentPage > totalPages) adminState.currentPage = totalPages;
    if (adminState.currentPage < 1) adminState.currentPage = 1;
    
    document.getElementById('page-info').textContent = `Page ${adminState.currentPage} of ${totalPages} (Total: ${filtered.length})`;

    document.getElementById('prev-page').disabled = adminState.currentPage === 1;
    document.getElementById('next-page').disabled = adminState.currentPage === totalPages;

    const start = (adminState.currentPage - 1) * adminState.pageSize;
    const end = start + adminState.pageSize;
    const pageTickets = filtered.slice(start, end);

    const tbody = document.querySelector("#admin-tickets-table tbody");
    tbody.innerHTML = '';

    if (pageTickets.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No tickets match the filters.</td></tr>';
        return;
    }

    pageTickets.forEach(t => {
        const assigneeInfo = users.find(u => u.id === t.assignedTo);
        const assigneeName = assigneeInfo ? assigneeInfo.name : '<span style="color:#999;">Unassigned</span>';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${t.id}</strong></td>
            <td>${t.title}</td>
            <td>${t.department}</td>
            <td>${assigneeName}</td>
            <td class="${getPriorityClass(t.priority)}">${t.priority}</td>
            <td><span class="${getStatusClass(t.status)}">${t.status}</span></td>
            <td>${new Date(t.updatedAt).toLocaleDateString()}</td>
            <td><button class="btn btn-primary btn-small" onclick="openManageTicket('${t.id}')">Manage</button></td>
        `;
        tbody.appendChild(tr);
    });
}

function changePage(delta) {
    adminState.currentPage += delta;
    loadAdminTickets();
}

function getPriorityClass(priority) {
    if(priority === "Low") return "pri-low";
    if(priority === "Medium") return "pri-medium";
    if(priority === "High") return "pri-high";
    return "pri-critical";
}
function getStatusClass(status) {
    return "status-tag st-" + status.toLowerCase().replace(" ", "-");
}

function openManageTicket(id) {
    adminState.currentTicketId = id;
    const ticket = adminState.allTickets.find(t => t.id === id);
    const allUsers = getUsers();
    
    document.getElementById('mt-id').textContent = ticket.id;
    document.getElementById('mt-title').textContent = ticket.title;
    document.getElementById('mt-desc').textContent = ticket.description;
    
    const creator = allUsers.find(u => u.id === ticket.createdBy);
    document.getElementById('mt-createdby').textContent = creator ? creator.name + " (" + creator.department + ")" : "Unknown";
    document.getElementById('mt-dept').textContent = ticket.department;

    document.getElementById('mt-status').value = ticket.status;
    document.getElementById('mt-priority').value = ticket.priority;

    // Populate assignees
    const assigneeSelect = document.getElementById('mt-assignee');
    assigneeSelect.innerHTML = '<option value="">-- Unassigned --</option>';
    allUsers.forEach(u => {
        if(u.role === "Admin" || u.role === "User") { // Allow assigning to anyone for flexibility, but could filter by admin only
            assigneeSelect.innerHTML += `<option value="${u.id}">${u.name} (${u.role})</option>`;
        }
    });
    assigneeSelect.value = ticket.assignedTo || "";

    renderAdminComments(ticket.comments);
    document.getElementById('manageTicketModal').classList.add('active');
}

function closeManageModal() {
    document.getElementById('manageTicketModal').classList.remove('active');
    adminState.currentTicketId = null;
}

function renderAdminComments(comments) {
    const container = document.getElementById('mt-comments');
    container.innerHTML = '';
    
    if(!comments || comments.length === 0) {
        container.innerHTML = '<p style="color:#999; font-size:12px; margin:0;">No updates yet.</p>';
        return;
    }

    comments.forEach(c => {
        const div = document.createElement('div');
        div.style.marginBottom = '10px';
        div.style.paddingBottom = '10px';
        div.style.borderBottom = '1px solid var(--border-color)';
        div.innerHTML = `
            <div style="font-size:12px; margin-bottom:4px;">
                <strong>${c.authorName}</strong> <span style="color:#999;">(${new Date(c.time).toLocaleString()})</span>
            </div>
            <div style="font-size:14px; white-space:pre-wrap;">${c.text}</div>
        `;
        container.appendChild(div);
    });
    container.scrollTop = container.scrollHeight;
}

function addAdminComment() {
    const text = document.getElementById('mt-new-comment').value.trim();
    if (!text) return;

    const tickets = getTickets();
    const idx = tickets.findIndex(t => t.id === adminState.currentTicketId);
    if(idx === -1) return;

    tickets[idx].comments = tickets[idx].comments || [];
    tickets[idx].comments.push({
        authorId: getCurrentUser().id,
        authorName: getCurrentUser().name + " (Admin)",
        text: text,
        time: new Date().toISOString()
    });
    tickets[idx].updatedAt = new Date().toISOString();
    
    saveTickets(tickets);
    document.getElementById('mt-new-comment').value = '';
    renderAdminComments(tickets[idx].comments);
    
    // update local state
    adminState.allTickets = tickets;
    loadAdminTickets();
}

function saveAdminTicketChanges() {
    const tickets = getTickets();
    const idx = tickets.findIndex(t => t.id === adminState.currentTicketId);
    if(idx === -1) return;

    tickets[idx].status = document.getElementById('mt-status').value;
    tickets[idx].priority = document.getElementById('mt-priority').value;
    tickets[idx].assignedTo = document.getElementById('mt-assignee').value;
    tickets[idx].updatedAt = new Date().toISOString();

    saveTickets(tickets);
    alert("Ticket updated successfully.");
    closeManageModal();
    loadAdminTickets();
}

/* =========================================
   USERS MANAGEMENT LOGIC
   ========================================= */
function initUsersPage() {
    loadUsersTable();
}

function loadUsersTable() {
    adminState.allUsers = getUsers();
    const tbody = document.querySelector("#admin-users-table tbody");
    tbody.innerHTML = '';

    adminState.allUsers.forEach(u => {
        const statusColor = u.status === 'Active' ? 'var(--success)' : 'var(--danger)';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${u.id}</strong></td>
            <td>${u.name}</td>
            <td>${u.department}</td>
            <td>${u.email}</td>
            <td>${u.role}</td>
            <td><span style="color:white; background:${statusColor}; padding:4px 8px; border-radius:12px; font-size:12px;">${u.status}</span></td>
            <td>
                <button class="btn btn-secondary btn-small" onclick="openUserModal('edit', '${u.id}')">Edit</button>
                <button class="btn btn-danger btn-small" onclick="deleteUser('${u.id}')" ${u.id === getCurrentUser().id ? 'disabled' : ''}>Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function openUserModal(mode, id = null) {
    adminState.userFormMode = mode;
    const modalTitle = document.getElementById("um-title");
    const form = document.getElementById("userForm");
    
    if (mode === 'create') {
        modalTitle.textContent = "Add New User";
        form.reset();
        document.getElementById("um-id").value = "";
    } else {
        modalTitle.textContent = "Edit User";
        const user = adminState.allUsers.find(u => u.id === id);
        if(!user) return;
        
        document.getElementById("um-id").value = user.id;
        document.getElementById("um-name").value = user.name;
        document.getElementById("um-email").value = user.email;
        document.getElementById("um-phone").value = user.phone;
        document.getElementById("um-dept").value = user.department;
        document.getElementById("um-role").value = user.role;
        document.getElementById("um-status").value = user.status;
        document.getElementById("um-password").value = user.password;
    }
    
    document.getElementById("userModal").classList.add("active");
}

function closeUserModal() {
    document.getElementById("userModal").classList.remove("active");
}

function saveUser() {
    const form = document.getElementById("userForm");
    if(!form.checkValidity()) {
        alert("Please fill all required fields");
        return;
    }

    const idInput = document.getElementById("um-id").value;
    const users = getUsers();

    const userData = {
        name: document.getElementById("um-name").value,
        email: document.getElementById("um-email").value,
        phone: document.getElementById("um-phone").value,
        department: document.getElementById("um-dept").value,
        role: document.getElementById("um-role").value,
        status: document.getElementById("um-status").value,
        password: document.getElementById("um-password").value
    };

    if (adminState.userFormMode === 'create') {
        // email uniqueness
        if (users.find(u => u.email === userData.email)) {
            alert("Email is already in use.");
            return;
        }
        userData.id = generateUserId();
        users.push(userData);
        alert("User Created! ID: " + userData.id);
    } else {
        const idx = users.findIndex(u => u.id === idInput);
        if (idx > -1) {
            // Check email overlap
            const existingEmail = users.find(u => u.email === userData.email && u.id !== idInput);
            if (existingEmail) {
                 alert("Email is already in use by another user.");
                 return;
            }
            userData.id = idInput; // keep origin ID
            users[idx] = userData;
            alert("User updated successfully");
        }
    }

    saveUsers(users);
    closeUserModal();
    loadUsersTable();
}

function deleteUser(id) {
    if(id === getCurrentUser().id) {
        alert("You cannot delete your own account.");
        return;
    }
    if(confirm("Are you sure you want to delete user ID " + id + "?")) {
        const users = getUsers().filter(u => u.id !== id);
        saveUsers(users);
        loadUsersTable();
    }
}
