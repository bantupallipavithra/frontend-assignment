
const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const PRIORITY_ORDER = {
  urgent: 4,
  high: 3,
  normal: 2,
  low: 1,
};

let allItems = [];
let people = [];
let today = "";
let clients = [];

const elements = {
  subtitle: document.getElementById("subtitle"),
  todayDate: document.getElementById("today-date"),
  clientLinks: document.getElementById("client-links"),
  rows: document.getElementById("rows"),
  attentionList: document.getElementById("attention-list"),
  overdueCount: document.getElementById("overdue-count"),
  blockedCount: document.getElementById("blocked-count"),
  todayCount: document.getElementById("today-count"),
  completedCount: document.getElementById("completed-count"),
  workCount: document.getElementById("work-count"),
  search: document.getElementById("search-input"),
  clientFilter: document.getElementById("client-filter"),
  statusFilter: document.getElementById("status-filter"),
  priorityFilter: document.getElementById("priority-filter"),
  sortFilter: document.getElementById("sort-filter"),
  emptyState: document.getElementById("empty-state"),
};

// Safely display text inside HTML.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

// Format dates using the assignment's date.
function formatDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

// Find a person's full name using their initials.
function getOwnerNames(initials) {
  return initials.map((initial) => {
    const person = people.find((p) => p.initials === initial);
    return person ? person.name : initial;
  });
}

// Determine whether a job is overdue.
function isOverdue(item) {
  return item.status !== "done" && item.due < today;
}

// Determine whether a job is due today.
function isDueToday(item) {
  return item.status !== "done" && item.due === today;
}

// Update dashboard summary cards.
function renderSummary() {
  const overdue = allItems.filter(isOverdue).length;

  const blocked = allItems.filter(
    (item) => item.status === "blocked"
  ).length;

  const dueToday = allItems.filter(isDueToday).length;

  const completed = allItems.filter(
    (item) => item.status === "done"
  ).length;

  elements.overdueCount.textContent = overdue;
  elements.blockedCount.textContent = blocked;
  elements.todayCount.textContent = dueToday;
  elements.completedCount.textContent = completed;

  elements.subtitle.textContent =
    `${allItems.length} items across ${clients.length} clients`;

  elements.todayDate.textContent = new Date(
    `${today}T00:00:00`
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Create client navigation and filter options.
function renderClients() {
  elements.clientLinks.innerHTML = clients
    .map((client) => `
      <a href="#work-list"
         class="nav-link client-link"
         data-client="${escapeHtml(client)}">
        <span>◦</span>
        ${escapeHtml(client)}
      </a>
    `)
    .join("");

  elements.clientFilter.innerHTML =
    `<option value="">All clients</option>` +
    clients.map((client) => `
      <option value="${escapeHtml(client)}">
        ${escapeHtml(client)}
      </option>
    `).join("");

  elements.clientLinks.querySelectorAll(".client-link")
    .forEach((link) => {
      link.addEventListener("click", () => {
        elements.clientFilter.value = link.dataset.client;
        renderJobs();
      });
    });
}

// Create a job's status badge.
function renderStatus(status) {
  return `
    <span class="status-badge status-${escapeHtml(status)}">
      ${escapeHtml(STATUS_LABELS[status] || status)}
    </span>
  `;
}

// Create a job's priority badge.
function renderPriority(priority) {
  return `
    <span class="priority-badge priority-${escapeHtml(priority)}">
      ${escapeHtml(priority)}
    </span>
  `;
}

// Display the correct deadline indicator.
function renderDue(item) {
  let dueClass = "due-normal";
  let label = formatDate(item.due);

  if (isOverdue(item)) {
    dueClass = "due-overdue";
    label = `Overdue · ${label}`;
  } else if (isDueToday(item)) {
    dueClass = "due-today";
    label = "Today";
  }

  return `
    <span class="due-badge ${dueClass}">
      ${escapeHtml(label)}
    </span>
  `;
}

// Render one job row.
function renderRow(item) {
  const ownerNames = getOwnerNames(item.owners);
  const doneClass = item.status === "done" ? "is-done-row" : "";

  return `
    <tr class="${doneClass}">
      <td>
        <div class="job-title">${escapeHtml(item.title)}</div>
        <span class="job-id">
  ${escapeHtml(item.id)} · ${escapeHtml(item.type)}
</span>
      </td>

      <td>
        <div class="client-name">${escapeHtml(item.client)}</div>
        <span class="brand-name">${escapeHtml(item.brand)}</span>
      </td>

      <td>
        <div class="owner-name">
          ${ownerNames.map(escapeHtml).join(", ")}
        </div>
      </td>

      <td>${renderStatus(item.status)}</td>

      <td>${renderPriority(item.priority)}</td>

      <td>${renderDue(item)}</td>
    </tr>
  `;
}

// Render overdue and blocked work.

function renderAttention() {
  const overdueItems = allItems
    .filter(isOverdue)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 3);

  const overdueIds = overdueItems.map((item) => item.id);

  const blockedItems = allItems
    .filter((item) =>
      item.status === "blocked" && !overdueIds.includes(item.id)
    )
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 3);

  const attentionItems = [...overdueItems, ...blockedItems];

  if (attentionItems.length === 0) {
    elements.attentionList.innerHTML = `
      <div class="attention-item">
        <div class="attention-marker blocked"></div>
        <div class="attention-info">
          <strong>All clear!</strong>
          <span>No overdue or blocked jobs right now.</span>
        </div>
      </div>
    `;
    return;
  }

  elements.attentionList.innerHTML = attentionItems.map((item) => {
    const overdue = isOverdue(item);
    const blocked = item.status === "blocked";

    const labels = [
      overdue ? "Overdue" : "",
      blocked ? "Blocked" : "",
    ].filter(Boolean).join(" · ");

    return `
      <article class="attention-item">
        <div class="attention-marker ${blocked ? "blocked" : ""}"></div>
        <div class="attention-info">
          <strong>${escapeHtml(item.title)}</strong>
          <span>
            ${escapeHtml(item.client)} ·
            ${escapeHtml(item.id)} ·
            ${labels}
          </span>
        </div>
        ${renderDue(item)}
      </article>
    `;
  }).join("");
}


// Apply search, filters and sorting.
function getFilteredItems() {
  const searchText = elements.search.value.trim().toLowerCase();
  const selectedClient = elements.clientFilter.value;
  const selectedStatus = elements.statusFilter.value;
  const selectedPriority = elements.priorityFilter.value;

  const filtered = allItems.filter((item) => {
    const ownerNames = getOwnerNames(item.owners).join(" ");

    const searchableText = [
      item.id,
      item.title,
      item.client,
      item.brand,
      item.type,
      ownerNames,
      ...item.owners,
    ].join(" ").toLowerCase();

    return (
      searchableText.includes(searchText) &&
      (!selectedClient || item.client === selectedClient) &&
      (!selectedStatus || item.status === selectedStatus) &&
      (!selectedPriority || item.priority === selectedPriority)
    );
  });

  const sortBy = elements.sortFilter.value;

  filtered.sort((a, b) => {
    if (sortBy === "priority") {
      return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority]
        || a.due.localeCompare(b.due);
    }

    if (sortBy === "client") {
      return a.client.localeCompare(b.client)
        || a.due.localeCompare(b.due);
    }

    return a.due.localeCompare(b.due);
  });

  return filtered;
}

// Render the filtered job list.
function renderJobs() {
  const filteredItems = getFilteredItems();

  elements.rows.innerHTML = filteredItems
    .map(renderRow)
    .join("");

  elements.workCount.textContent =
    `Showing ${filteredItems.length} of ${allItems.length} jobs`;

  elements.emptyState.hidden = filteredItems.length !== 0;
}

// Enable working filters.
function setupFilters() {
  [
    elements.search,
    elements.clientFilter,
    elements.statusFilter,
    elements.priorityFilter,
    elements.sortFilter,
  ].forEach((element) => {
    element.addEventListener("input", renderJobs);
    element.addEventListener("change", renderJobs);
  });
}

// Enable light and dark themes.
function setupTheme() {
  const toggle = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");

  const savedTheme = localStorage.getItem("workpulse-theme") || "light";

  document.documentElement.dataset.theme = savedTheme;
  themeLabel.textContent =
    savedTheme === "dark" ? "Light mode" : "Dark mode";

  toggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme;
    const nextTheme = currentTheme === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("workpulse-theme", nextTheme);

    themeLabel.textContent =
      nextTheme === "dark" ? "Light mode" : "Dark mode";
  });
}

// Load the supplied JSON files.
async function main() {
  try {
    const [workResponse, peopleResponse] = await Promise.all([
      fetch("data/work-items.json"),
      fetch("data/people-and-clients.json"),
    ]);

    if (!workResponse.ok || !peopleResponse.ok) {
      throw new Error("Unable to load dashboard data.");
    }

    const workData = await workResponse.json();
    const peopleData = await peopleResponse.json();

    today = workData.today;
    allItems = workData.items;
    people = peopleData.people;
    clients = peopleData.clients.map((client) => client.name);

    renderSummary();
    renderClients();
    renderAttention();
    setupFilters();
    setupTheme();
    renderJobs();

  } catch (error) {
    console.error("WorkPulse loading error:", error);

    elements.subtitle.textContent =
      "Unable to load dashboard data. Please refresh the page.";

    elements.rows.innerHTML = `
      <tr>
        <td colspan="6">Could not load the work items.</td>
      </tr>
    `;
  }
}

main();
