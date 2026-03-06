document.addEventListener("DOMContentLoaded", () => {
    const currentUser = checkAuth();
    if (!currentUser) return; // checkAuth redirects if null

    renderDashboard();
});

function renderDashboard() {
    const user = getCurrentUser();
    const allTickets = getTickets();
    
    // Filter tickets if not admin
    let userTickets = allTickets;
    if (user.role !== "Admin") {
        userTickets = allTickets.filter(t => t.createdBy === user.id || t.assignedTo === user.id);
    }

    // Calculate stats
    const total = userTickets.length;
    const open = userTickets.filter(t => t.status === "Open" || t.status === "Pending").length;
    const inProgress = userTickets.filter(t => t.status === "In Progress").length;
    const resolved = userTickets.filter(t => t.status === "Resolved" || t.status === "Closed").length;

    // Render Stats
    const statsContainer = document.getElementById("stats-container");
    statsContainer.innerHTML = `
        <div class="stat-card">
            <p>Total Tickets</p>
            <h3>${total}</h3>
        </div>
        <div class="stat-card" style="border-left: 4px solid var(--accent-color);">
            <p>Open / Pending</p>
            <h3>${open}</h3>
        </div>
        <div class="stat-card" style="border-left: 4px solid var(--warning);">
            <p>In Progress</p>
            <h3>${inProgress}</h3>
        </div>
        <div class="stat-card" style="border-left: 4px solid var(--success);">
            <p>Resolved / Closed</p>
            <h3>${resolved}</h3>
        </div>
    `;

    // Render Department Chart (simple CSS bars)
    renderDepartmentChart(userTickets);

    // Render Recent Tickets
    renderRecentTickets(userTickets);
}

function renderDepartmentChart(tickets) {
    const deptCounts = {};
    tickets.forEach(t => {
        deptCounts[t.department] = (deptCounts[t.department] || 0) + 1;
    });

    const chartContainer = document.getElementById("dept-chart");
    chartContainer.innerHTML = '';
    
    if (Object.keys(deptCounts).length === 0) {
        chartContainer.innerHTML = '<p style="color:#999;">No ticket data available.</p>';
        return;
    }

    const maxCount = Math.max(...Object.values(deptCounts));

    for (const [dept, count] of Object.entries(deptCounts)) {
        const heightPct = Math.max((count / maxCount) * 100, 10);
        
        const barWrap = document.createElement("div");
        barWrap.className = "bar-wrap";
        
        barWrap.innerHTML = `
            <div style="font-size:12px; font-weight:bold; margin-bottom:5px; color:var(--text-muted);">${count}</div>
            <div class="bar" style="height: ${heightPct}%; background-color: var(--accent-color);"></div>
            <div class="bar-label">${dept}</div>
        `;
        chartContainer.appendChild(barWrap);
    }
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

function renderRecentTickets(tickets) {
    const tableBody = document.querySelector("#recent-tickets-table tbody");
    tableBody.innerHTML = '';

    // Sort by date desc and take top 5
    const recent = [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

    if (recent.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No recent tickets</td></tr>';
        return;
    }

    recent.forEach(t => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${t.id}</strong></td>
            <td>${t.title}</td>
            <td>${t.category}</td>
            <td class="${getPriorityClass(t.priority)}">${t.priority}</td>
            <td><span class="${getStatusClass(t.status)}">${t.status}</span></td>
            <td>${new Date(t.createdAt).toLocaleDateString()}</td>
        `;
        tableBody.appendChild(tr);
    });
}
