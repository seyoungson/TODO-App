document.addEventListener('DOMContentLoaded', () => {
    const todoInput = document.getElementById('todo-input');
    const addBtn = document.getElementById('add-btn');
    const todoList = document.getElementById('todo-list');
    const itemsLeft = document.getElementById('items-left');
    const clearCompletedBtn = document.getElementById('clear-completed');
    const dateDisplay = document.getElementById('date-display');
    const themeToggle = document.getElementById('theme-toggle');
    const soundToggle = document.getElementById('sound-toggle');

    let todos = JSON.parse(localStorage.getItem('todos')) || [];
    let isSoundEnabled = localStorage.getItem('soundEnabled') !== 'false';
    let isDarkMode = localStorage.getItem('theme') !== 'light';

    // Initialize State
    if (!isDarkMode) {
        document.body.classList.add('light-mode');
        toggleThemeIcons(false);
    } else {
        toggleThemeIcons(true);
    }
    updateSoundIcon();

    // Set Date
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    dateDisplay.textContent = new Date().toLocaleDateString('en-US', options);

    // Audio Context (Retaining simple sounds from Phase 2)
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    let audioCtx = new AudioContext();

    function resumeAudio() {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }
    document.body.addEventListener('click', resumeAudio, { once: true });

    function playSound(type) {
        if (!isSoundEnabled) return;
        resumeAudio();
        const now = audioCtx.currentTime;
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        if (type === 'add') {
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(440, now);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            oscillator.start(now);
            oscillator.stop(now + 0.1);
        } else if (type === 'complete') {
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(880, now);
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            oscillator.start(now);
            oscillator.stop(now + 0.1);
        } else if (type === 'delete') {
            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(150, now);
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            oscillator.start(now);
            oscillator.stop(now + 0.1);
        }
    }

    function render() {
        todoList.innerHTML = '';
        todos.forEach((todo, index) => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
            li.draggable = true;
            li.dataset.index = index;

            li.innerHTML = `
                <div class="custom-checkbox" onclick="toggleTodo(${index})"></div>
                <span class="todo-text" ondblclick="editTodo(${index})">${todo.text}</span>
                <button class="delete-btn" onclick="deleteTodo(${index})">×</button>
            `;

            li.addEventListener('dragstart', handleDragStart);
            li.addEventListener('dragover', handleDragOver);
            li.addEventListener('drop', handleDrop);
            li.addEventListener('dragend', handleDragEnd);

            todoList.appendChild(li);
        });
        updateCount();
        save();
    }

    // Drag & Drop
    let dragStartIndex;

    function handleDragStart(e) {
        dragStartIndex = +this.closest('li').dataset.index;
        this.classList.add('dragging');
    }

    function handleDragOver(e) {
        e.preventDefault();
    }

    function handleDrop(e) {
        const dragEndIndex = +this.closest('li').dataset.index;
        swapItems(dragStartIndex, dragEndIndex);
    }

    function handleDragEnd() {
        this.classList.remove('dragging');
    }

    function swapItems(fromIndex, toIndex) {
        const itemToMove = todos[fromIndex];
        todos.splice(fromIndex, 1);
        todos.splice(toIndex, 0, itemToMove);
        render();
    }

    // Handlers
    window.toggleTodo = (index) => {
        todos[index].completed = !todos[index].completed;
        if (todos[index].completed) playSound('complete');
        render();
    };

    window.deleteTodo = (index) => {
        todos.splice(index, 1);
        playSound('delete');
        render();
    };

    window.editTodo = (index) => {
        const span = todoList.children[index].querySelector('.todo-text');
        const currentText = todos[index].text;

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'edit-input';
        input.value = currentText;

        span.replaceWith(input);
        input.focus();

        function saveEdit() {
            const newText = input.value.trim();
            if (newText) {
                todos[index].text = newText;
            }
            render();
        }

        input.addEventListener('blur', saveEdit);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') saveEdit();
        });
    };

    function addTodo() {
        const text = todoInput.value.trim();
        if (text) {
            todos.push({
                text,
                completed: false,
                createdAt: Date.now()
            });
            todoInput.value = '';
            playSound('add');
            render();
        }
    }

    function updateCount() {
        const count = todos.filter(t => !t.completed).length;
        itemsLeft.textContent = `${count} item${count !== 1 ? 's' : ''} left`;
    }

    function save() {
        localStorage.setItem('todos', JSON.stringify(todos));
    }

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('light-mode');
        isDarkMode = !document.body.classList.contains('light-mode');
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
        toggleThemeIcons(isDarkMode);
    });

    function toggleThemeIcons(isDark) {
        const sun = document.querySelector('.sun-icon');
        const moon = document.querySelector('.moon-icon');
        if (isDark) {
            sun.style.display = 'block';
            moon.style.display = 'none';
        } else {
            sun.style.display = 'none';
            moon.style.display = 'block';
        }
    }

    // Sound Toggle
    soundToggle.addEventListener('click', () => {
        isSoundEnabled = !isSoundEnabled;
        localStorage.setItem('soundEnabled', isSoundEnabled);
        updateSoundIcon();
    });

    function updateSoundIcon() {
        const muteLine = document.querySelector('.mute-line');
        if (isSoundEnabled) {
            muteLine.style.display = 'none';
            soundToggle.classList.add('active');
        } else {
            muteLine.style.display = 'block';
            soundToggle.classList.remove('active');
        }
    }

    addBtn.addEventListener('click', addTodo);
    todoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTodo();
    });
    clearCompletedBtn.addEventListener('click', () => {
        todos = todos.filter(t => !t.completed);
        render();
    });

    render();
});
