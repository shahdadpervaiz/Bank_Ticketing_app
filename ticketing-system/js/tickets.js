let state = {
    tickets: [],
    currentViewId: null
};

document.addEventListener("DOMContentLoaded", () => {
    const user = checkAuth();
    if (!user) return;

    loadTickets();
    setupFilters();

    // Check if auto-open create modal via url param
    const urlParams = new URLSearchParams(window.location.search);
    if(urlParams.get('action') === 'create') {
        openCreateModal();
    }
});

function loadTickets() {
    const user = getCurrentUser();
    const allTickets = getTickets();
    
    // Normal users see what they created or is assigned to them
    if (user.role !== "Admin") {
        state.tickets = allTickets.filter(t => t.createdBy === user.id || t.assignedTo === user.id);
    } else {
        state.tickets = allTickets; // Fallback if admin goes here, but admin usually uses admin_tickets.html
    }
    
    renderTicketsTable();
}

function renderTicketsTable() {
    const tableBody = document.querySelector("#tickets-table tbody");
    tableBody.innerHTML = '';
    
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const statusFilter = document.getElementById('status-filter').value;

    let displayTickets = state.tickets.filter(t => {
        const matchesSearch = t.id.toLowerCase().includes(searchTerm) || t.title.toLowerCase().includes(searchTerm);
        const matchesStatus = statusFilter === "" || t.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    displayTickets.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    if (displayTickets.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No tickets found</td></tr>';
        return;
    }

    displayTickets.forEach(t => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${t.id}</strong></td>
            <td>${t.title}</td>
            <td>${t.category}</td>
            <td class="${getPriorityClass(t.priority)}">${t.priority}</td>
            <td><span class="${getStatusClass(t.status)}">${t.status}</span></td>
            <td>${new Date(t.updatedAt).toLocaleDateString()}</td>
            <td><button class="btn btn-secondary btn-small" onclick="viewTicket('${t.id}')">View</button></td>
        `;
        tableBody.appendChild(tr);
    });
}

function setupFilters() {
    document.getElementById('search-input').addEventListener('input', renderTicketsTable);
    document.getElementById('status-filter').addEventListener('change', renderTicketsTable);
}

// Helpers for UI
function getPriorityClass(priority) {
    if(priority === "Low") return "pri-low";
    if(priority === "Medium") return "pri-medium";
    if(priority === "High") return "pri-high";
    return "pri-critical";
}
function getStatusClass(status) {
    return "status-tag st-" + status.toLowerCase().replace(" ", "-");
}

/* Modals */
function openCreateModal() { document.getElementById("createTicketModal").classList.add("active"); }
function closeCreateModal() { 
    document.getElementById("createTicketModal").classList.remove("active"); 
    document.getElementById("createTicketForm").reset();
}

function submitTicket() {
    const form = document.getElementById("createTicketForm");
    if(!form.checkValidity()) {
        alert("Please fill in all required fields.");
        return;
    }

    const user = getCurrentUser();
    const newTicket = {
        id: generateTicketId(),
        title: document.getElementById('t-title').value,
        category: document.getElementById('t-category').value,
        description: document.getElementById('t-desc').value,
        department: user.department,
        priority: document.getElementById('t-priority').value,
        status: "Open",
        createdBy: user.id,
        assignedTo: "", // Unassigned initially
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        comments: []
    };

    const allTickets = getTickets();
    allTickets.push(newTicket);
    saveTickets(allTickets);

    closeCreateModal();
    loadTickets();
    alert("Ticket created successfully! ID: " + newTicket.id);
}

function viewTicket(id) {
    state.currentViewId = id;
    const ticket = getTickets().find(t => t.id === id);
    if(!ticket) return;

    document.getElementById('v-id').textContent = ticket.id;
    document.getElementById('v-title').textContent = ticket.title;
    document.getElementById('v-status').innerHTML = `<span class="${getStatusClass(ticket.status)}">${ticket.status}</span>`;
    document.getElementById('v-priority').textContent = ticket.priority;
    document.getElementById('v-priority').className = getPriorityClass(ticket.priority);
    document.getElementById('v-desc').textContent = ticket.description;

    renderComments(ticket.comments);
    
    // Disable adding comments if ticket is closed
    const commentSec = document.getElementById('add-comment-section');
    if (ticket.status === "Closed") {
        commentSec.style.display = 'none';
    } else {
        commentSec.style.display = 'block';
    }

    document.getElementById("viewTicketModal").classList.add("active");
}

function closeViewModal() {
    document.getElementById("viewTicketModal").classList.remove("active");
    state.currentViewId = null;
}

function renderComments(comments) {
    const container = document.getElementById('v-comments');
    container.innerHTML = '';
    
    if(!comments || comments.length === 0) {
        container.innerHTML = '<p style="color:#999; font-size:12px; margin:0;">No comments yet.</p>';
        return;
    }

    comments.forEach(c => {
        const div = document.createElement('div');
        div.style.marginBottom = '10px';
        div.style.paddingBottom = '10px';
        div.style.borderBottom = '1px solid #eee';
        
        div.innerHTML = `
            <div style="font-size:12px; margin-bottom:4px;">
                <strong>${c.authorName}</strong> <span style="color:#999;">(${new Date(c.time).toLocaleString()})</span>
            </div>
            <div style="font-size:14px;">${c.text}</div>
        `;
        container.appendChild(div);
    });
    // scroll to bottom
    container.scrollTop = container.scrollHeight;
}

function addComment() {
    const textarea = document.getElementById('new-comment');
    const text = textarea.value.trim();
    if (!text) return;

    const allTickets = getTickets();
    const ticketIndex = allTickets.findIndex(t => t.id === state.currentViewId);
    if(ticketIndex === -1) return;

    const user = getCurrentUser();
    const newComment = {
        authorId: user.id,
        authorName: user.name,
        text: text,
        time: new Date().toISOString()
    };

    allTickets[ticketIndex].comments = allTickets[ticketIndex].comments || [];
    allTickets[ticketIndex].comments.push(newComment);
    allTickets[ticketIndex].updatedAt = new Date().toISOString();
    
    saveTickets(allTickets);
    textarea.value = '';
    
    // Refresh modal and list
    renderComments(allTickets[ticketIndex].comments);
    loadTickets();
}
