const tasks = [];
let activeFilter = "all";
let selectedColumn = "todo";

const taskCounter = document.getElementById("taskCounter");
const priorityFilter = document.getElementById("priorityFilter");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");
const taskIdInput = document.getElementById("taskId");
const taskColumnInput = document.getElementById("taskColumn");
const taskTitleInput = document.getElementById("taskTitle");
const taskDescriptionInput = document.getElementById("taskDescription");
const taskPriorityInput = document.getElementById("taskPriority");
const taskDueDateInput = document.getElementById("taskDueDate");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const clearDoneBtn = document.getElementById("clearDoneBtn");

const columnLists = {
  todo: document.querySelector('ul[data-column-list="todo"]'),
  inprogress: document.querySelector('ul[data-column-list="inprogress"]'),
  done: document.querySelector('ul[data-column-list="done"]')
};

/**
 * Creates a stable task object id without external storage.
 * The id is unique enough for in-memory task management.
 */
function createTaskId() {
  return "task-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
}

/**
 * Keeps the counter badge in sync with the current task array.
 */
function updateCounter() {
  const total = tasks.length;
  const label = total === 1 ? " Task" : " Tasks";
  taskCounter.textContent = String(total) + label;
}

/**
 * Applies the selected priority filter by toggling a utility class.
 * Cards stay in the DOM but are visually hidden when they do not match.
 */
function applyPriorityFilter() {
  const cards = document.querySelectorAll(".task-card");

  cards.forEach(function(card) {
    const matches = activeFilter === "all" || card.getAttribute("data-priority") === activeFilter;
    card.classList.toggle("is-hidden", !matches);
  });
}

/**
 * Formats a raw date string into a readable label for the card.
 * Empty dates fall back to a neutral placeholder.
 */
function formatDueDate(dateValue) {
  if (!dateValue) {
    return "No due date";
  }

  const parsedDate = new Date(dateValue + "T00:00:00");

  if (Number.isNaN(parsedDate.getTime())) {
    return "No due date";
  }

  return parsedDate.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

/**
 * Rebuilds the DOM content inside an existing task card.
 * This lets updateTask refresh the UI without replacing the list item.
 */
function populateTaskCard(card, taskObj) {
  while (card.firstChild) {
    card.removeChild(card.firstChild);
  }

  card.setAttribute("data-id", taskObj.id);
  card.setAttribute("data-priority", taskObj.priority);
  card.classList.add("task-card");

  const header = document.createElement("div");
  header.classList.add("task-card-header");

  const title = document.createElement("h3");
  title.classList.add("task-title");
  title.setAttribute("data-role", "task-title");
  title.setAttribute("data-id", taskObj.id);
  title.textContent = taskObj.title;

  const actions = document.createElement("div");
  actions.classList.add("task-actions");

  const editButton = document.createElement("button");
  editButton.setAttribute("type", "button");
  editButton.setAttribute("data-action", "edit");
  editButton.setAttribute("data-id", taskObj.id);
  editButton.textContent = "Edit";

  const deleteButton = document.createElement("button");
  deleteButton.setAttribute("type", "button");
  deleteButton.setAttribute("data-action", "delete");
  deleteButton.setAttribute("data-id", taskObj.id);
  deleteButton.textContent = "Delete";

  actions.appendChild(editButton);
  actions.appendChild(deleteButton);
  header.appendChild(title);
  header.appendChild(actions);

  const description = document.createElement("p");
  description.classList.add("task-description");
  description.textContent = taskObj.description || "No description provided.";

  const meta = document.createElement("div");
  meta.classList.add("task-meta");

  const priorityBadge = document.createElement("span");
  priorityBadge.classList.add("priority-badge");
  priorityBadge.classList.add("priority-" + taskObj.priority);
  priorityBadge.textContent = taskObj.priority;

  const dueDate = document.createElement("span");
  dueDate.classList.add("due-date");
  dueDate.textContent = formatDueDate(taskObj.dueDate);

  meta.appendChild(priorityBadge);
  meta.appendChild(dueDate);

  card.appendChild(header);
  card.appendChild(description);
  card.appendChild(meta);
}

/**
 * Builds and returns a task card list item using only DOM APIs.
 * The function does not insert the card by itself.
 */
function createTaskCard(taskObj) {
  const listItem = document.createElement("li");
  populateTaskCard(listItem, taskObj);
  return listItem;
}

/**
 * Appends a new task card to the requested column and updates board state.
 */
function addTask(columnId, taskObj) {
  const targetList = columnLists[columnId];

  if (!targetList) {
    return;
  }

  tasks.push(taskObj);
  targetList.appendChild(createTaskCard(taskObj));
  updateCounter();
  applyPriorityFilter();
}

/**
 * Removes a task card with a fade-out animation, then removes its data entry.
 */
function deleteTask(taskId) {
  const card = document.querySelector('.task-card[data-id="' + taskId + '"]');

  if (!card || card.classList.contains("is-fading-out")) {
    return;
  }

  card.classList.add("is-fading-out");

  card.addEventListener("animationend", function handleDelete() {
    const taskIndex = tasks.findIndex(function(task) {
      return task.id === taskId;
    });

    if (taskIndex !== -1) {
      tasks.splice(taskIndex, 1);
    }

    card.remove();
    updateCounter();
    card.removeEventListener("animationend", handleDelete);
  });
}

/**
 * Opens the shared modal and pre-fills it with the selected task values.
 */
function editTask(taskId) {
  const task = tasks.find(function(item) {
    return item.id === taskId;
  });

  if (!task) {
    return;
  }

  taskIdInput.value = task.id;
  taskColumnInput.value = task.column;
  taskTitleInput.value = task.title;
  taskDescriptionInput.value = task.description;
  taskPriorityInput.value = task.priority;
  taskDueDateInput.value = task.dueDate;
  openModal(task.column);
}

/**
 * Updates the task array, moves the card if needed, and refreshes its DOM.
 */
function updateTask(taskId, updatedData) {
  const task = tasks.find(function(item) {
    return item.id === taskId;
  });

  if (!task) {
    return;
  }

  const previousColumn = task.column;

  task.title = updatedData.title;
  task.description = updatedData.description;
  task.priority = updatedData.priority;
  task.dueDate = updatedData.dueDate;
  task.column = updatedData.column;

  let card = document.querySelector('.task-card[data-id="' + taskId + '"]');

  if (!card) {
    return;
  }

  if (previousColumn !== updatedData.column) {
    columnLists[updatedData.column].appendChild(card);
  }

  populateTaskCard(card, task);
  applyPriorityFilter();
}

/**
 * Opens the modal for either a new task or an edit flow.
 * The selected column is stored so Save knows where to place new tasks.
 */
function openModal(columnId) {
  selectedColumn = columnId;

  if (!taskColumnInput.value) {
    taskColumnInput.value = columnId;
  }

  taskModal.classList.remove("is-hidden");
  taskModal.setAttribute("aria-hidden", "false");
  taskTitleInput.focus();
}

/**
 * Closes the modal and clears all form fields back to default values.
 */
function closeModal() {
  taskForm.reset();
  taskIdInput.value = "";
  taskColumnInput.value = "";
  selectedColumn = "todo";
  taskModal.classList.add("is-hidden");
  taskModal.setAttribute("aria-hidden", "true");
}

/**
 * Starts inline editing when the user double-clicks a card title.
 * The original heading is temporarily replaced with an input field.
 */
function startInlineEdit(titleElement) {
  const taskId = titleElement.getAttribute("data-id");
  const task = tasks.find(function(item) {
    return item.id === taskId;
  });

  if (!task) {
    return;
  }

  const input = document.createElement("input");
  input.setAttribute("type", "text");
  input.setAttribute("maxlength", "80");
  input.classList.add("inline-title-input");
  input.value = task.title;

  const parent = titleElement.parentNode;
  parent.replaceChild(input, titleElement);
  input.focus();
  input.select();
  let hasCommitted = false;

  /**
   * Commits the inline title edit back to the shared update flow.
   */
  function commitInlineEdit() {
    if (hasCommitted) {
      return;
    }

    hasCommitted = true;
    const nextTitle = input.value.trim();
    const replacementTitle = document.createElement("h3");
    replacementTitle.classList.add("task-title");
    replacementTitle.setAttribute("data-role", "task-title");
    replacementTitle.setAttribute("data-id", task.id);
    replacementTitle.textContent = nextTitle || task.title;

    parent.replaceChild(replacementTitle, input);

    if (nextTitle && nextTitle !== task.title) {
      updateTask(task.id, {
        title: nextTitle,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate,
        column: task.column
      });
    }
  }

  input.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitInlineEdit();
    }
  });

  input.addEventListener("blur", commitInlineEdit);
}

/**
 * Fades out every card in the Done column with a 100ms stagger.
 * Each card is deleted through the same deleteTask path used elsewhere.
 */
function clearDoneTasks() {
  const doneTasks = tasks.filter(function(task) {
    return task.column === "done";
  });

  doneTasks.forEach(function(task, index) {
    window.setTimeout(function() {
      deleteTask(task.id);
    }, index * 100);
  });
}

/**
 * Handles clicks for the Add Task buttons in all columns.
 */
document.querySelectorAll(".add-task-btn").forEach(function(button) {
  button.addEventListener("click", function() {
    taskForm.reset();
    taskIdInput.value = "";
    taskColumnInput.value = button.getAttribute("data-column");
    openModal(button.getAttribute("data-column"));
  });
});

/**
 * Handles Cancel and overlay-close behavior for the modal.
 */
cancelModalBtn.addEventListener("click", closeModal);
taskModal.addEventListener("click", function(event) {
  if (event.target === taskModal) {
    closeModal();
  }
});

/**
 * Saves either a brand-new task or an update to an existing task.
 */
taskForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const taskData = {
    title: taskTitleInput.value.trim(),
    description: taskDescriptionInput.value.trim(),
    priority: taskPriorityInput.value,
    dueDate: taskDueDateInput.value,
    column: taskColumnInput.value || selectedColumn || "todo"
  };

  if (!taskData.title) {
    taskTitleInput.focus();
    return;
  }

  if (taskIdInput.value) {
    updateTask(taskIdInput.value, taskData);
  } else {
    addTask(taskData.column, {
      id: createTaskId(),
      title: taskData.title,
      description: taskData.description,
      priority: taskData.priority,
      dueDate: taskData.dueDate,
      column: taskData.column
    });
  }

  closeModal();
});

/**
 * One delegated click listener per column list handles edit/delete buttons.
 */
Object.keys(columnLists).forEach(function(columnId) {
  const list = columnLists[columnId];

  list.addEventListener("click", function(event) {
    const actionButton = event.target.closest("button[data-action]");

    if (!actionButton) {
      return;
    }

    const action = actionButton.getAttribute("data-action");
    const taskId = actionButton.getAttribute("data-id");

    if (action === "edit") {
      editTask(taskId);
    }

    if (action === "delete") {
      deleteTask(taskId);
    }
  });

  /**
   * Double-clicking a title in any list switches that card into inline edit mode.
   */
  list.addEventListener("dblclick", function(event) {
    const title = event.target.closest('[data-role="task-title"]');

    if (!title) {
      return;
    }

    startInlineEdit(title);
  });
});

/**
 * Applies the active priority filter without touching inline styles.
 */
priorityFilter.addEventListener("change", function(event) {
  activeFilter = event.target.value;
  applyPriorityFilter();
});

/**
 * Clears all tasks in the Done column using staggered deletion.
 */
clearDoneBtn.addEventListener("click", clearDoneTasks);

/**
 * Seed the board with a few tasks so all behaviors are visible immediately.
 */
addTask("todo", {
  id: createTaskId(),
  title: "Draft release notes",
  description: "Outline the key updates before the end-of-week demo.",
  priority: "high",
  dueDate: "2026-04-16",
  column: "todo"
});

addTask("inprogress", {
  id: createTaskId(),
  title: "Refine onboarding flow",
  description: "Review empty states and tighten the first-run checklist copy.",
  priority: "medium",
  dueDate: "2026-04-18",
  column: "inprogress"
});

addTask("done", {
  id: createTaskId(),
  title: "Set sprint goal",
  description: "Align the board with the team priorities for this sprint.",
  priority: "low",
  dueDate: "2026-04-14",
  column: "done"
});
