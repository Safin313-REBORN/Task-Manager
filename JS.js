(() => {
  const STORAGE_KEY = "task-manager-v2-tasks";
  const THEME_KEY = "task-manager-theme";

  const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };

  const taskForm = document.getElementById("taskForm");
  const taskInput = document.getElementById("taskInput");
  const priorityInput = document.getElementById("priorityInput");
  const categoryInput = document.getElementById("categoryInput");
  const dueDateInput = document.getElementById("dueDateInput");
  const formError = document.getElementById("formError");

  const taskList = document.getElementById("taskList");
  const emptyState = document.getElementById("emptyState");
  const searchInput = document.getElementById("searchInput");
  const sortSelect = document.getElementById("sortSelect");
  const filterTabs = Array.from(document.querySelectorAll(".tab"));

  const statTotal = document.getElementById("statTotal");
  const statActive = document.getElementById("statActive");
  const statCompleted = document.getElementById("statCompleted");
  const statOverdue = document.getElementById("statOverdue");
  const progressPercent = document.getElementById("progressPercent");
  const progressBar = document.getElementById("progressBar");
  const progressFill = document.getElementById("progressFill");

  const clearCompletedBtn = document.getElementById("clearCompletedBtn");
  const exportBtn = document.getElementById("exportBtn");
  const importInput = document.getElementById("importInput");
  const statusFeedback = document.getElementById("statusFeedback");

  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const themeLabel = document.getElementById("themeLabel");

  let tasks = loadTasks();
  let activeFilter = "all";
  let editingId = null;
  let feedbackTimer = null;

  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function isOverdue(task) {
    return Boolean(!task.completed && task.dueDate && task.dueDate < todayIso());
  }

  function createId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `task-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  }

  function normalizeTask(raw) {
    if (!raw || typeof raw !== "object") return null;
    const title = typeof raw.title === "string" ? raw.title.trim().slice(0, 180) : "";
    if (!title) return null;
    const priority = ["low", "medium", "high"].includes(raw.priority) ? raw.priority : "medium";
    const category = typeof raw.category === "string" && raw.category.trim()
      ? raw.category.trim().slice(0, 32)
      : "General";
    const dueDate = typeof raw.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate)
      ? raw.dueDate
      : "";
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : createId(),
      title,
      priority,
      category,
      dueDate,
      completed: Boolean(raw.completed),
      createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
    };
  }

  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeTask).filter(Boolean);
    } catch {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      showFeedback("Could not save to localStorage (storage may be full or disabled).");
    }
  }

  function showError(message) {
    if (!message) {
      formError.hidden = true;
      formError.textContent = "";
      return;
    }
    formError.hidden = false;
    formError.textContent = message;
  }

  function showFeedback(message) {
    statusFeedback.textContent = message;
    if (feedbackTimer) clearTimeout(feedbackTimer);
    if (message) {
      feedbackTimer = setTimeout(() => {
        statusFeedback.textContent = "";
      }, 3500);
    }
  }

  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    themeIcon.textContent = next === "dark" ? "☀" : "☾";
    themeLabel.textContent = next === "dark" ? "Light" : "Dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors for theme preference
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {
      saved = null;
    }
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
      return;
    }
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }

  function formatDueDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function getVisibleTasks() {
    const query = searchInput.value.trim().toLowerCase();
    const sortMode = sortSelect.value;

    const filtered = tasks.filter((task) => {
      if (activeFilter === "active" && task.completed) return false;
      if (activeFilter === "completed" && !task.completed) return false;
      if (activeFilter === "overdue" && !isOverdue(task)) return false;

      if (query) {
        const hay = `${task.title} ${task.category} ${task.priority}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (sortMode === "priority") {
        return (PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]) || (b.createdAt - a.createdAt);
      }
      if (sortMode === "due") {
        const aDue = a.dueDate || "9999-12-31";
        const bDue = b.dueDate || "9999-12-31";
        return aDue.localeCompare(bDue) || (PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
      }
      if (sortMode === "title") {
        return a.title.localeCompare(b.title);
      }
      return b.createdAt - a.createdAt;
    });

    return filtered;
  }

  function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const active = total - completed;
    const overdue = tasks.filter(isOverdue).length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

    statTotal.textContent = String(total);
    statActive.textContent = String(active);
    statCompleted.textContent = String(completed);
    statOverdue.textContent = String(overdue);
    progressPercent.textContent = `${pct}% complete`;
    progressBar.setAttribute("aria-valuenow", String(pct));
    progressFill.style.width = `${pct}%`;

    clearCompletedBtn.disabled = completed === 0;
  }

  function renderEditForm(task) {
    const form = document.createElement("form");
    form.className = "edit-form";

    const topRow = document.createElement("div");
    topRow.className = "edit-row";

    const titleField = document.createElement("input");
    titleField.type = "text";
    titleField.value = task.title;
    titleField.maxLength = 180;
    titleField.setAttribute("aria-label", "Edit task title");
    topRow.appendChild(titleField);

    const metaRow = document.createElement("div");
    metaRow.className = "edit-row";

    const prioField = document.createElement("select");
    prioField.setAttribute("aria-label", "Edit priority");
    ["low", "medium", "high"].forEach((level) => {
      const opt = document.createElement("option");
      opt.value = level;
      opt.textContent = level[0].toUpperCase() + level.slice(1);
      if (task.priority === level) opt.selected = true;
      prioField.appendChild(opt);
    });

    const catField = document.createElement("select");
    catField.setAttribute("aria-label", "Edit category");
    ["General", "Work", "Study", "Personal", "Errands"].forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      if (task.category === cat) opt.selected = true;
      catField.appendChild(opt);
    });

    const dateField = document.createElement("input");
    dateField.type = "date";
    dateField.value = task.dueDate;
    dateField.setAttribute("aria-label", "Edit due date");

    const saveBtn = document.createElement("button");
    saveBtn.type = "submit";
    saveBtn.className = "btn btn-primary btn-sm";
    saveBtn.textContent = "Save";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-secondary btn-sm";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      editingId = null;
      render();
    });

    metaRow.append(prioField, catField, dateField, saveBtn, cancelBtn);
    form.append(topRow, metaRow);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nextTitle = titleField.value.trim();
      if (!nextTitle) {
        titleField.focus();
        showFeedback("Task title cannot be empty.");
        return;
      }
      tasks = tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              title: nextTitle,
              priority: prioField.value,
              category: catField.value,
              dueDate: dateField.value,
            }
          : t
      );
      editingId = null;
      saveTasks();
      render();
      showFeedback("Task updated.");
    });

    form.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        editingId = null;
        render();
      }
    });

    requestAnimationFrame(() => titleField.focus());
    return form;
  }

  function render() {
    updateStats();
    const visible = getVisibleTasks();
    taskList.innerHTML = "";

    emptyState.hidden = visible.length > 0;

    visible.forEach((task) => {
      const li = document.createElement("li");
      li.className = `task-item${task.completed ? " completed" : ""}`;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "task-check";
      checkbox.checked = task.completed;
      checkbox.setAttribute("aria-label", `Mark "${task.title}" as ${task.completed ? "active" : "completed"}`);
      checkbox.addEventListener("change", () => {
        tasks = tasks.map((t) => (t.id === task.id ? { ...t, completed: checkbox.checked } : t));
        saveTasks();
        render();
      });

      const body = document.createElement("div");
      body.className = "task-body";

      if (editingId === task.id) {
        body.appendChild(renderEditForm(task));
        li.append(checkbox, body);
        taskList.appendChild(li);
        return;
      }

      const title = document.createElement("div");
      title.className = "task-title";
      title.textContent = task.title;
      body.appendChild(title);

      const badges = document.createElement("div");
      badges.className = "task-badges";

      const prioBadge = document.createElement("span");
      prioBadge.className = `badge badge-${task.priority}`;
      prioBadge.textContent = task.priority[0].toUpperCase() + task.priority.slice(1);
      badges.appendChild(prioBadge);

      const catBadge = document.createElement("span");
      catBadge.className = "badge badge-category";
      catBadge.textContent = task.category;
      badges.appendChild(catBadge);

      if (task.dueDate) {
        const dueBadge = document.createElement("span");
        const overdue = isOverdue(task);
        dueBadge.className = `badge ${overdue ? "badge-overdue" : "badge-due"}`;
        dueBadge.textContent = overdue
          ? `Overdue · ${formatDueDate(task.dueDate)}`
          : `Due ${formatDueDate(task.dueDate)}`;
        badges.appendChild(dueBadge);
      }

      body.appendChild(badges);

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-secondary btn-sm";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => {
        editingId = task.id;
        render();
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-danger btn-sm";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => {
        tasks = tasks.filter((t) => t.id !== task.id);
        saveTasks();
        render();
        showFeedback("Task deleted.");
      });

      actions.append(editBtn, deleteBtn);
      li.append(checkbox, body, actions);
      taskList.appendChild(li);
    });
  }

  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = taskInput.value.trim();
    if (!title) {
      showError("Please enter a task description before adding.");
      taskInput.focus();
      return;
    }
    showError("");

    const task = {
      id: createId(),
      title,
      priority: priorityInput.value,
      category: categoryInput.value,
      dueDate: dueDateInput.value,
      completed: false,
      createdAt: Date.now(),
    };

    tasks.unshift(task);
    saveTasks();
    taskInput.value = "";
    dueDateInput.value = "";
    taskInput.focus();
    render();
    showFeedback("Task added.");
  });

  taskInput.addEventListener("input", () => {
    if (!formError.hidden && taskInput.value.trim()) {
      showError("");
    }
  });

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeFilter = tab.dataset.filter;
      filterTabs.forEach((btn) => {
        const isCurrent = btn === tab;
        btn.classList.toggle("active", isCurrent);
        btn.setAttribute("aria-selected", String(isCurrent));
      });
      render();
    });
  });

  searchInput.addEventListener("input", render);
  sortSelect.addEventListener("change", render);

  clearCompletedBtn.addEventListener("click", () => {
    const before = tasks.length;
    tasks = tasks.filter((t) => !t.completed);
    const removed = before - tasks.length;
    if (removed > 0) {
      saveTasks();
      render();
      showFeedback(`Cleared ${removed} completed task${removed === 1 ? "" : "s"}.`);
    }
  });

  exportBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tasks-${todayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showFeedback(`Exported ${tasks.length} task${tasks.length === 1 ? "" : "s"}.`);
  });

  importInput.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        showFeedback("Import failed: expected a JSON array of tasks.");
        return;
      }
      const imported = parsed.map(normalizeTask).filter(Boolean);
      const existingIds = new Set(tasks.map((t) => t.id));
      let added = 0;
      imported.forEach((item) => {
        if (!existingIds.has(item.id)) {
          tasks.push(item);
          existingIds.add(item.id);
          added++;
        }
      });
      saveTasks();
      render();
      showFeedback(`Imported ${added} new task${added === 1 ? "" : "s"}.`);
    } catch {
      showFeedback("Import failed: invalid JSON file.");
    } finally {
      importInput.value = "";
    }
  });

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  initTheme();
  render();
})();
