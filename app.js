const STORAGE_KEY = "savesmart_budget_app";

const state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  transactions: [],
  goal: { name: "", amount: 0 }
};

const $ = (id) => document.getElementById(id);

function money(value) {
  return Number(value || 0).toLocaleString("en-US", {
    style: "currency",
    currency: "USD"
  });
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function totals() {
  const income = state.transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const expenses = state.transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const savings = state.transactions
    .filter(t => t.category === "Savings")
    .reduce((sum, t) => sum + t.amount, 0);

  return { income, expenses, remaining: income - expenses, savings };
}

function renderSummary() {
  const t = totals();
  $("incomeTotal").textContent = money(t.income);
  $("expenseTotal").textContent = money(t.expenses);
  $("remainingTotal").textContent = money(t.remaining);
  $("savingsProgress").textContent = `${money(t.savings)} / ${money(state.goal.amount)}`;

  const percent = state.goal.amount > 0 ? Math.min((t.savings / state.goal.amount) * 100, 100) : 0;
  $("progressBar").style.width = `${percent}%`;

  $("goalText").textContent = state.goal.amount
    ? `${state.goal.name || "Savings Goal"}: ${Math.round(percent)}% complete`
    : "No goal set yet.";
}

function renderTransactions() {
  const list = $("transactionList");
  list.innerHTML = "";

  if (!state.transactions.length) {
    list.innerHTML = `<p class="muted">No transactions yet.</p>`;
    return;
  }

  state.transactions.slice().reverse().forEach((t) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div>
        <strong>${t.description}</strong>
        <small>${t.category} • ${new Date(t.date).toLocaleDateString()}</small>
      </div>
      <div>
        <strong class="amount ${t.type}">${t.type === "income" ? "+" : "-"}${money(t.amount)}</strong>
        <button class="delete" data-id="${t.id}">Delete</button>
      </div>
    `;
    list.appendChild(div);
  });

  document.querySelectorAll(".delete").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      state.transactions = state.transactions.filter(t => t.id !== id);
      save();
      render();
    });
  });
}

function renderCategories() {
  const expenses = state.transactions.filter(t => t.type === "expense");
  const grouped = {};

  expenses.forEach(t => {
    grouped[t.category] = (grouped[t.category] || 0) + t.amount;
  });

  const list = $("categoryList");
  list.innerHTML = "";

  const entries = Object.entries(grouped).sort((a, b) => b[1] - a[1]);

  if (!entries.length) {
    list.innerHTML = `<p class="muted">No expenses categorized yet.</p>`;
    return;
  }

  entries.forEach(([category, amount]) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `<strong>${category}</strong><strong>${money(amount)}</strong>`;
    list.appendChild(div);
  });
}

function render() {
  renderSummary();
  renderTransactions();
  renderCategories();
}

$("addBtn").addEventListener("click", () => {
  const description = $("description").value.trim();
  const amount = Number($("amount").value);
  const type = $("type").value;
  const category = $("category").value;

  if (!description || !amount || amount <= 0) {
    alert("Add a description and a valid amount.");
    return;
  }

  state.transactions.push({
    id: crypto.randomUUID(),
    description,
    amount,
    type,
    category,
    date: new Date().toISOString()
  });

  $("description").value = "";
  $("amount").value = "";

  save();
  render();
});

$("saveGoalBtn").addEventListener("click", () => {
  state.goal.name = $("goalName").value.trim();
  state.goal.amount = Number($("goalAmount").value) || 0;
  save();
  render();
});

$("resetBtn").addEventListener("click", () => {
  if (confirm("Reset all budgeting data?")) {
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  }
});

$("goalName").value = state.goal.name;
$("goalAmount").value = state.goal.amount || "";

render();
