document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const taskInput = document.getElementById('taskInput');
    const dateInput = document.getElementById('dateInput');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const taskList = document.getElementById('taskList');
    const taskStats = document.getElementById('taskStats');
    const progressBar = document.getElementById('progressBar');
    const themeToggle = document.getElementById('themeToggle');
    const toastContainer = document.getElementById('toastContainer');
    
    // Custom Dropdown Elements
    const selectTrigger = document.getElementById('selectTrigger');
    const selectOptions = document.getElementById('selectOptions');
    const options = document.querySelectorAll('#priorityDropdown .option');
    const selectedValueText = document.getElementById('selectedValue');

    // Sort Elements
    const sortTrigger = document.getElementById('sortTrigger');
    const sortMenu = document.getElementById('sortMenu');
    const sortOptions = document.querySelectorAll('#sortMenu .option');
    const currentSortText = document.getElementById('currentSort');

    // State
    let tasks = JSON.parse(localStorage.getItem('premium_tasks')) || [];
    let selectedPriority = 'medium';
    let currentFilter = 'all';
    let currentSort = 'newest';
    let currentTheme = localStorage.getItem('theme') || 'light';

    // Initialize
    document.body.setAttribute('data-theme', currentTheme);
    updateThemeIcon();
    render();

    // --- Custom Dropdown Logic ---
    selectTrigger.addEventListener('click', () => {
        selectOptions.classList.toggle('show');
        sortMenu.classList.remove('show');
    });

    options.forEach(opt => {
        opt.addEventListener('click', () => {
            selectedPriority = opt.dataset.value;
            selectedValueText.innerHTML = opt.innerHTML;
            selectOptions.classList.remove('show');
        });
    });

    // --- Sort Menu Logic ---
    sortTrigger.addEventListener('click', () => {
        sortMenu.classList.toggle('show');
        selectOptions.classList.remove('show');
    });

    sortOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            currentSort = opt.dataset.sort;
            currentSortText.textContent = opt.textContent;
            sortMenu.classList.remove('show');
            render();
        });
    });

    window.addEventListener('click', (e) => {
        if (!e.target.closest('#priorityDropdown') && !e.target.closest('#sortGroup')) {
            selectOptions.classList.remove('show');
            sortMenu.classList.remove('show');
        }
    });

    // --- Drag and Drop Logic ---
    let dragSrcEl = null;

    function handleDragStart(e) {
        this.style.opacity = '0.4';
        dragSrcEl = this;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', this.innerHTML);
    }

    function handleDragOver(e) {
        if (e.preventDefault) e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        return false;
    }

    function handleDrop(e) {
        if (e.stopPropagation) e.stopPropagation();
        if (dragSrcEl !== this) {
            const dragId = parseInt(dragSrcEl.dataset.id);
            const dropId = parseInt(this.dataset.id);
            
            const fromIndex = tasks.findIndex(t => t.id === dragId);
            const toIndex = tasks.findIndex(t => t.id === dropId);
            
            const [movedTask] = tasks.splice(fromIndex, 1);
            tasks.splice(toIndex, 0, movedTask);
            
            saveTasks();
            render();
            showToast('Task reordered.', 'info');
        }
        return false;
    }

    function handleDragEnd(e) {
        this.style.opacity = '1';
    }

    // --- Core Functions ---
    function addTask() {
        const name = taskInput.value.trim();
        const deadline = dateInput.value;

        if (!name) {
            showToast('Please enter a task name.', 'warning');
            return;
        }

        const newTask = {
            id: Date.now(),
            name,
            priority: selectedPriority,
            deadline,
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasks.unshift(newTask);
        saveTasks();
        render();
        
        taskInput.value = '';
        dateInput.value = '';
        showToast('Task added successfully!', 'success');
    }

    function deleteTask(id, element) {
        element.style.animation = 'taskExit 0.3s ease-out forwards';
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== id);
            saveTasks();
            render();
            showToast('Task deleted.', 'info');
        }, 300);
    }

    function toggleTask(id) {
        tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
        saveTasks();
        render();
        const task = tasks.find(t => t.id === id);
        if (task.completed) showToast('Task completed!', 'success');
    }

    function saveTasks() {
        localStorage.setItem('premium_tasks', JSON.stringify(tasks));
    }

    function isOverdue(deadline) {
        if (!deadline) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return new Date(deadline) < today;
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icons = { success: 'check-circle', warning: 'exclamation-triangle', info: 'info-circle' };
        toast.innerHTML = `<i class="fas fa-${icons[type] || 'info-circle'}"></i> ${message}`;
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 400);
        }, 3000);
    }

    function toggleTheme() {
        currentTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.body.setAttribute('data-theme', currentTheme);
        localStorage.setItem('theme', currentTheme);
        updateThemeIcon();
    }

    function updateThemeIcon() {
        const icon = themeToggle.querySelector('i');
        icon.className = currentTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
    }

    function render() {
        // Filter logic
        // Sort logic
        if (currentSort === 'priority') {
            const pMap = { high: 1, medium: 2, low: 3 };
            filtered.sort((a, b) => pMap[a.priority] - pMap[b.priority]);
        } else if (currentSort === 'deadline') {
            filtered.sort((a, b) => {
                if (!a.deadline) return 1;
                if (!b.deadline) return -1;
                return new Date(a.deadline) - new Date(b.deadline);
            });
        } else { // newest
            filtered.sort((a, b) => b.id - a.id);
        }

        // Update Stats & Progress
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const remaining = total - completed;
        taskStats.textContent = `${remaining} tasks remaining`;
        
        const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
        progressBar.style.width = `${percent}%`;

        // Render List
        taskList.innerHTML = '';
        if (filtered.length === 0) {
            taskList.innerHTML = '<li style="text-align:center; padding:2rem; opacity:0.5;">No tasks found. Add some!</li>';
            return;
        }

        filtered.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-card ${task.priority} ${task.completed ? 'completed' : ''} ${!task.completed && isOverdue(task.deadline) ? 'overdue' : ''}`;
            li.setAttribute('draggable', 'true');
            li.dataset.id = task.id;

            // Securely create content to prevent XSS
            const contentWrapper = document.createElement('div');
            contentWrapper.className = 'task-info';
            
            const titleEl = document.createElement('div');
            titleEl.className = 'task-title';
            titleEl.textContent = task.name;

            const subEl = document.createElement('div');
            subEl.className = 'task-sub';
            subEl.innerHTML = `
                <span><i class="fas fa-flag"></i> ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
                ${task.deadline ? `<span><i class="fas fa-calendar-alt"></i> ${task.deadline}</span>` : ''}
            `;
            
            contentWrapper.appendChild(titleEl);
            contentWrapper.appendChild(subEl);

            li.innerHTML = `
                <div class="check-btn ${task.completed ? 'checked' : ''}" title="Mark as ${task.completed ? 'pending' : 'complete'}">
                    <i class="fas fa-check"></i>
                </div>
            `;
            li.appendChild(contentWrapper);
            li.innerHTML += `
                <button class="btn-delete" title="Delete Task">
                    <i class="fas fa-trash"></i>
                </button>
            `;

            // Event Listeners
            li.querySelector('.check-btn').addEventListener('click', () => toggleTask(task.id));
            li.querySelector('.btn-delete').addEventListener('click', () => deleteTask(task.id, li));

            // Drag Events
            li.addEventListener('dragstart', handleDragStart);
            li.addEventListener('dragover', handleDragOver);
            li.addEventListener('drop', handleDrop);
            li.addEventListener('dragend', handleDragEnd);

            taskList.appendChild(li);
        });
    }

    // --- Global Listeners ---
    addTaskBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addTask(); });
    themeToggle.addEventListener('click', toggleTheme);

    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            render();
        });
    });
});
