// ===== State Management =====
const state = {
    notes: [],
    currentNote: null,
    isLocked: true,
    password: '1234',
    isDarkMode: localStorage.getItem('darkMode') === 'true',
    filteredCategory: 'all',
    sortOption: 'date-desc',
    searchQuery: '',
};

// ===== DOM Elements =====
const lockScreen = document.getElementById('lockScreen');
const appContainer = document.getElementById('appContainer');
const lockPasswordInput = document.getElementById('lockPassword');
const unlockBtn = document.getElementById('unlockBtn');
const notesContainer = document.getElementById('notesContainer');
const addNoteBtn = document.getElementById('addNoteBtn');
const editModal = document.getElementById('editModal');
const settingsModal = document.getElementById('settingsModal');
const confirmDialog = document.getElementById('confirmDialog');
const themeToggle = document.getElementById('themeToggle');
const settingsBtn = document.getElementById('settingsBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const noteForm = document.getElementById('noteForm');
const cancelBtn = document.getElementById('cancelBtn');
const searchInput = document.getElementById('searchInput');
const filterButtons = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('sortSelect');
const modalTitle = document.getElementById('modalTitle');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const changePasswordBtn = document.getElementById('changePasswordBtn');
const clearAllBtn = document.getElementById('clearAllBtn');

// ===== Form Inputs =====
const noteTitle = document.getElementById('noteTitle');
const noteContent = document.getElementById('noteContent');
const noteCategory = document.getElementById('noteCategory');
const noteColor = document.getElementById('noteColor');
const noteImportance = document.getElementById('noteImportance');
const noteReminder = document.getElementById('noteReminder');
const noteTask = document.getElementById('noteTask');

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', () => {
    loadNotes();
    applyTheme();
    setupEventListeners();
    
    if (!state.isLocked) {
        unlockApp();
    }
});

// ===== Event Listeners =====
function setupEventListeners() {
    // Lock Screen
    unlockBtn.addEventListener('click', handleUnlock);
    lockPasswordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleUnlock();
    });

    // Theme
    themeToggle.addEventListener('click', toggleTheme);

    // Settings
    settingsBtn.addEventListener('click', () => editModal.classList.add('active') === undefined && settingsModal.classList.add('active'));
    closeSettingsBtn.addEventListener('click', () => settingsModal.classList.remove('active'));

    // Notes
    addNoteBtn.addEventListener('click', () => openNoteModal());
    closeModalBtn.addEventListener('click', () => editModal.classList.remove('active'));
    cancelBtn.addEventListener('click', () => editModal.classList.remove('active'));
    noteForm.addEventListener('submit', handleSaveNote);

    // Search and Filter
    searchInput.addEventListener('input', handleSearch);
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => handleFilter(btn.dataset.filter));
    });
    sortSelect.addEventListener('change', (e) => {
        state.sortOption = e.target.value;
        renderNotes();
    });

    // Settings
    exportBtn.addEventListener('click', handleExport);
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', handleImport);
    changePasswordBtn.addEventListener('click', handleChangePassword);
    clearAllBtn.addEventListener('click', handleClearAll);

    // Modal overlay click
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) editModal.classList.remove('active');
    });
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) settingsModal.classList.remove('active');
    });
}

// ===== Lock/Unlock =====
function handleUnlock() {
    if (lockPasswordInput.value === state.password) {
        state.isLocked = false;
        localStorage.setItem('appLocked', 'false');
        unlockApp();
    } else {
        lockPasswordInput.classList.add('shake');
        lockPasswordInput.value = '';
        setTimeout(() => lockPasswordInput.classList.remove('shake'), 300);
    }
}

function unlockApp() {
    lockScreen.classList.add('hidden');
    setTimeout(() => {
        lockScreen.style.display = 'none';
        appContainer.style.display = 'flex';
    }, 500);
}

// ===== Theme =====
function toggleTheme() {
    state.isDarkMode = !state.isDarkMode;
    applyTheme();
    localStorage.setItem('darkMode', state.isDarkMode);
}

function applyTheme() {
    if (state.isDarkMode) {
        document.body.classList.add('dark-mode');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        document.body.classList.remove('dark-mode');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
}

// ===== Note Operations =====
function openNoteModal(noteId = null) {
    if (noteId) {
        state.currentNote = state.notes.find(n => n.id === noteId);
        modalTitle.textContent = 'تعديل الملاحظة';
        noteTitle.value = state.currentNote.title;
        noteContent.value = state.currentNote.content;
        noteCategory.value = state.currentNote.category;
        noteColor.value = state.currentNote.color;
        noteImportance.value = state.currentNote.importance;
        noteReminder.value = state.currentNote.reminder || '';
        noteTask.checked = state.currentNote.isTask || false;
    } else {
        state.currentNote = null;
        modalTitle.textContent = 'ملاحظة جديدة';
        noteForm.reset();
        noteColor.value = '#FFE5B4';
    }
    editModal.classList.add('active');
}

function handleSaveNote(e) {
    e.preventDefault();

    if (!noteTitle.value.trim() || !noteContent.value.trim()) {
        alert('الرجاء إدخال العنوان والمحتوى');
        return;
    }

    const noteData = {
        id: state.currentNote?.id || Date.now(),
        title: noteTitle.value,
        content: noteContent.value,
        category: noteCategory.value,
        color: noteColor.value,
        importance: noteImportance.value,
        reminder: noteReminder.value,
        isTask: noteTask.checked,
        isPinned: state.currentNote?.isPinned || false,
        isCompleted: state.currentNote?.isCompleted || false,
        createdAt: state.currentNote?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    if (state.currentNote) {
        const index = state.notes.findIndex(n => n.id === state.currentNote.id);
        state.notes[index] = noteData;
    } else {
        state.notes.unshift(noteData);
    }

    saveNotes();
    renderNotes();
    editModal.classList.remove('active');
    showNotification('تم حفظ الملاحظة بنجاح ✅');
}

function deleteNote(noteId) {
    showConfirm('حذف الملاحظة', 'هل تريد حذف هذه الملاحظة؟', () => {
        state.notes = state.notes.filter(n => n.id !== noteId);
        saveNotes();
        renderNotes();
        showNotification('تم حذف الملاحظة ✅');
    });
}

function togglePin(noteId) {
    const note = state.notes.find(n => n.id === noteId);
    if (note) {
        note.isPinned = !note.isPinned;
        saveNotes();
        renderNotes();
    }
}

function toggleComplete(noteId) {
    const note = state.notes.find(n => n.id === noteId);
    if (note) {
        note.isCompleted = !note.isCompleted;
        saveNotes();
        renderNotes();
        updateStats();
    }
}

function duplicateNote(noteId) {
    const note = state.notes.find(n => n.id === noteId);
    if (note) {
        const newNote = {
            ...note,
            id: Date.now(),
            title: note.title + ' (ن��خة)',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        state.notes.unshift(newNote);
        saveNotes();
        renderNotes();
        showNotification('تم نسخ الملاحظة ✅');
    }
}

// ===== Render Notes =====
function renderNotes() {
    let filtered = state.notes;

    // Filter by category
    if (state.filteredCategory !== 'all') {
        filtered = filtered.filter(n => n.category === state.filteredCategory);
    }

    // Search
    if (state.searchQuery) {
        const query = state.searchQuery.toLowerCase();
        filtered = filtered.filter(n => 
            n.title.toLowerCase().includes(query) || 
            n.content.toLowerCase().includes(query)
        );
    }

    // Sort
    filtered.sort((a, b) => {
        switch (state.sortOption) {
            case 'date-desc':
                return new Date(b.updatedAt) - new Date(a.updatedAt);
            case 'date-asc':
                return new Date(a.updatedAt) - new Date(b.updatedAt);
            case 'title':
                return a.title.localeCompare(b.title);
            case 'importance':
                const importanceOrder = { high: 0, medium: 1, low: 2 };
                return importanceOrder[a.importance] - importanceOrder[b.importance];
            default:
                return 0;
        }
    });

    // Pin important notes at top
    const pinned = filtered.filter(n => n.isPinned);
    const unpinned = filtered.filter(n => !n.isPinned);
    filtered = [...pinned, ...unpinned];

    if (filtered.length === 0) {
        notesContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <h3>لا توجد ملاحظات</h3>
                <p>جرب تغيير الفلتر أو البحث</p>
            </div>
        `;
        return;
    }

    notesContainer.innerHTML = filtered.map(note => {
        const createdDate = new Date(note.createdAt).toLocaleDateString('ar-SA');
        const isCompleted = note.isTask && note.isCompleted;
        
        return `
            <div class="note-card ${note.isPinned ? 'pinned' : ''} ${isCompleted ? 'task-completed' : ''}" 
                 style="background-color: ${note.color}">
                <div class="note-header">
                    <span class="note-category">${getCategoryName(note.category)}</span>
                    <div class="note-actions">
                        ${note.isTask ? `
                            <button class="note-action-btn" onclick="toggleComplete(${note.id})" title="تحديد كمكتملة">
                                <i class="fas fa-check-circle"></i>
                            </button>
                        ` : ''}
                        <button class="note-action-btn" onclick="togglePin(${note.id})" title="تثبيت">
                            <i class="fas fa-thumbtack ${note.isPinned ? 'active' : ''}"></i>
                        </button>
                        <button class="note-action-btn" onclick="openNoteModal(${note.id})" title="تعديل">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="note-action-btn" onclick="duplicateNote(${note.id})" title="نسخ">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button class="note-action-btn" onclick="deleteNote(${note.id})" title="حذف">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>

                <h3 class="note-title">${escapeHtml(note.title)}</h3>
                <p class="note-content">${escapeHtml(note.content)}</p>

                <div class="note-meta">
                    <span class="note-importance ${note.importance}">${getImportanceName(note.importance)}</span>
                    <span>${createdDate}</span>
                </div>

                ${note.reminder ? `
                    <div style="margin-top: var(--spacing-md); padding-top: var(--spacing-md); border-top: 1px solid rgba(0,0,0,0.1); font-size: 12px;">
                        <i class="fas fa-bell"></i> تذكير: ${new Date(note.reminder).toLocaleString('ar-SA')}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');

    updateStats();
}

// ===== Search and Filter =====
function handleSearch(e) {
    state.searchQuery = e.target.value;
    renderNotes();
}

function handleFilter(category) {
    state.filteredCategory = category;
    filterButtons.forEach(btn => btn.classList.remove('active'));
    event.target.closest('.filter-btn')?.classList.add('active');
    renderNotes();
}

// ===== Storage =====
function saveNotes() {
    localStorage.setItem('smartNotes', JSON.stringify(state.notes));
}

function loadNotes() {
    const stored = localStorage.getItem('smartNotes');
    state.notes = stored ? JSON.parse(stored) : [];
    renderNotes();
}

// ===== Statistics =====
function updateStats() {
    const totalNotes = state.notes.length;
    const completedTasks = state.notes.filter(n => n.isTask && n.isCompleted).length;
    const today = new Date().toDateString();
    const lastVisit = localStorage.getItem('lastVisit');
    let streak = parseInt(localStorage.getItem('streak')) || 0;

    if (lastVisit !== today) {
        if (lastVisit) streak++;
        else streak = 1;
        localStorage.setItem('lastVisit', today);
        localStorage.setItem('streak', streak);
    }

    document.getElementById('totalNotes').textContent = totalNotes;
    document.getElementById('completedTasks').textContent = completedTasks;
    document.getElementById('streakDays').textContent = streak;
}

// ===== Export and Import =====
function handleExport() {
    const dataStr = JSON.stringify(state.notes, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ملاحظاتي_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    showNotification('تم تصدير الملاحظات ✅');
}

function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const imported = JSON.parse(event.target.result);
            if (Array.isArray(imported)) {
                state.notes = [...state.notes, ...imported];
                saveNotes();
                renderNotes();
                showNotification('تم استيراد الملاحظات ✅');
                importFile.value = '';
            }
        } catch (error) {
            alert('خطأ في استيراد الملاحظات');
        }
    };
    reader.readAsText(file);
}

// ===== Settings =====
function handleChangePassword() {
    const newPassword = document.getElementById('settingsPassword').value;
    if (newPassword.length < 4) {
        alert('كلمة المرور يجب أن تكون 4 أحرف على الأقل');
        return;
    }
    state.password = newPassword;
    localStorage.setItem('appPassword', newPassword);
    document.getElementById('settingsPassword').value = '';
    showNotification('تم تغيير كلمة المرور ✅');
}

function handleClearAll() {
    showConfirm('حذف جميع البيانات', 'هل أنت متأكد؟ هذا لا يمكن التراجع عنه!', () => {
        state.notes = [];
        saveNotes();
        renderNotes();
        showNotification('تم حذف جميع البيانات ✅');
    });
}

// ===== Utilities =====
function getCategoryName(category) {
    const names = {
        personal: 'شخصي',
        work: 'عمل',
        study: 'دراسة',
        ideas: 'أفكار',
    };
    return names[category] || category;
}

function getImportanceName(importance) {
    const names = {
        high: '🔴 عالية',
        medium: '🟡 متوسطة',
        low: '🟢 منخفضة',
    };
    return names[importance] || importance;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--success);
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 2000;
        animation: slideDown 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

function showConfirm(title, message, onConfirm) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    confirmDialog.classList.add('active');

    document.getElementById('confirmYesBtn').onclick = () => {
        onConfirm();
        confirmDialog.classList.remove('active');
    };

    document.getElementById('confirmNoBtn').onclick = () => {
        confirmDialog.classList.remove('active');
    };

    confirmDialog.onclick = (e) => {
        if (e.target === confirmDialog) confirmDialog.classList.remove('active');
    };
}

// Load password from storage
window.addEventListener('load', () => {
    const savedPassword = localStorage.getItem('appPassword');
    if (savedPassword) state.password = savedPassword;
});