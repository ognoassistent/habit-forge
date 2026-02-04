/**
 * Habit Forge - Habit Tracker mit Streaks
 * Verwendet LocalStorage für Datenpersistenz
 */

// State
let habits = JSON.parse(localStorage.getItem('habitForge_habits')) || [];
let checkIns = JSON.parse(localStorage.getItem('habitForge_checkIns')) || {};
let currentView = 'today';
let currentMonth = new Date();

// DOM Elements
const habitForm = document.getElementById('habit-form');
const habitsList = document.getElementById('habits-list');
const viewBtns = document.querySelectorAll('.view-btn');
const calendarView = document.getElementById('calendar-view');
const statsView = document.getElementById('stats-view');

// Category Colors
const categoryColors = {
    health: '#ef4444',
    fitness: '#f97316',
    learning: '#8b5cf6',
    productivity: '#06b6d4',
    mindfulness: '#10b981',
    social: '#ec4899',
    creative: '#f59e0b',
    finance: '#22c55e'
};

// Initialize
function init() {
    renderHabits();
    updateStats();
    setupEventListeners();
}

// Event Listeners
function setupEventListeners() {
    habitForm.addEventListener('submit', addHabit);
    
    viewBtns.forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('prev-month').addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        renderCalendar();
    });

    document.getElementById('next-month').addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        renderCalendar();
    });
}

// Add Habit
function addHabit(e) {
    e.preventDefault();
    
    const name = document.getElementById('habit-name').value.trim();
    const category = document.getElementById('habit-category').value;
    
    if (!name) return;
    
    const habit = {
        id: Date.now().toString(),
        name,
        category,
        createdAt: new Date().toISOString()
    };
    
    habits.push(habit);
    saveData();
    
    habitForm.reset();
    renderHabits();
    updateStats();
}

// Delete Habit
function deleteHabit(id) {
    if (!confirm('Diese Gewohnheit wirklich löschen?')) return;
    
    habits = habits.filter(h => h.id !== id);
    delete checkIns[id];
    saveData();
    renderHabits();
    updateStats();
}

// Toggle Check-in
function toggleCheckIn(habitId, dateStr = getTodayString()) {
    if (!checkIns[habitId]) {
        checkIns[habitId] = {};
    }
    
    if (checkIns[habitId][dateStr]) {
        delete checkIns[habitId][dateStr];
    } else {
        checkIns[habitId][dateStr] = true;
    }
    
    saveData();
    renderHabits();
    updateStats();
}

// Calculate Streak
function calculateStreak(habitId) {
    const dates = Object.keys(checkIns[habitId] || {}).sort().reverse();
    if (dates.length === 0) return 0;
    
    const today = getTodayString();
    let streak = 0;
    let currentDate = new Date();
    
    // Check if checked in today or yesterday to maintain streak
    const lastCheckIn = dates[0];
    const lastDate = new Date(lastCheckIn);
    const diffDays = Math.floor((currentDate - lastDate) / (1000 * 60 * 60 * 24));
    
    if (diffDays > 1) return 0;
    
    streak = 1;
    
    for (let i = 1; i < dates.length; i++) {
        const date1 = new Date(dates[i - 1]);
        const date2 = new Date(dates[i]);
        const diff = Math.floor((date1 - date2) / (1000 * 60 * 60 * 24));
        
        if (diff === 1) {
            streak++;
        } else {
            break;
        }
    }
    
    return streak;
}

// Calculate Best Streak
function calculateBestStreak(habitId) {
    const dates = Object.keys(checkIns[habitId] || {}).sort();
    if (dates.length === 0) return 0;
    
    let maxStreak = 1;
    let currentStreak = 1;
    
    for (let i = 1; i < dates.length; i++) {
        const date1 = new Date(dates[i - 1]);
        const date2 = new Date(dates[i]);
        const diff = Math.floor((date2 - date1) / (1000 * 60 * 60 * 24));
        
        if (diff === 1) {
            currentStreak++;
            maxStreak = Math.max(maxStreak, currentStreak);
        } else {
            currentStreak = 1;
        }
    }
    
    return maxStreak;
}

// Render Habits
function renderHabits() {
    if (habits.length === 0) {
        habitsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-seedling"></i>
                <h3>Starte deine erste Gewohnheit</h3>
                <p>Füge oben eine neue Gewohnheit hinzu und beginne deine Reise.</p>
            </div>
        `;
        return;
    }
    
    const today = getTodayString();
    
    habitsList.innerHTML = habits.map(habit => {
        const isCheckedIn = checkIns[habit.id]?.[today];
        const streak = calculateStreak(habit.id);
        
        return `
            <div class="habit-card ${habit.category}">
                <div class="habit-checkbox ${isCheckedIn ? 'checked' : ''}" 
                     onclick="toggleCheckIn('${habit.id}')">
                    <i class="fas fa-check"></i>
                </div>
                <div class="habit-info">
                    <div class="habit-name">${escapeHtml(habit.name)}</div>
                    <div class="habit-category">${getCategoryName(habit.category)}</div>
                </div>
                <div class="habit-streak">
                    <span class="streak-value">${streak} 🔥</span>
                    <span class="streak-label">Tage Streak</span>
                </div>
                <div class="habit-actions">
                    <button class="btn-icon delete" onclick="deleteHabit('${habit.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Render Calendar
function renderCalendar() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    document.getElementById('calendar-month-year').textContent = 
        new Date(year, month).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = firstDay === 0 ? 6 : firstDay - 1;
    
    const dayNames = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
    
    let html = dayNames.map(day => `<div class="calendar-day-header">${day}</div>`).join('');
    
    // Empty cells
    for (let i = 0; i < startOffset; i++) {
        html += `<div class="calendar-day" style="opacity: 0.3;"></div>`;
    }
    
    // Days
    const today = getTodayString();
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isToday = dateStr === today;
        
        // Count check-ins for this day
        let checkInCount = 0;
        habits.forEach(habit => {
            if (checkIns[habit.id]?.[dateStr]) checkInCount++;
        });
        
        const dots = checkInCount > 0 
            ? `<div class="calendar-day-dots">
                 ${Array(Math.min(checkInCount, 4)).fill(0).map(() => 
                     `<span class="dot" style="background: var(--accent-success);"></span>`
                 ).join('')}
               </div>` 
            : '';
        
        html += `
            <div class="calendar-day ${isToday ? 'today' : ''}">
                <span class="calendar-day-number">${day}</span>
                ${dots}
            </div>
        `;
    }
    
    document.getElementById('calendar-grid').innerHTML = html;
}

// Switch View
function switchView(view) {
    currentView = view;
    
    viewBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });
    
    habitsList.classList.toggle('hidden', view !== 'today');
    calendarView.classList.toggle('hidden', view !== 'calendar');
    statsView.classList.toggle('hidden', view !== 'stats');
    
    if (view === 'calendar') {
        renderCalendar();
    } else if (view === 'stats') {
        renderStatsView();
    }
}

// Render Stats View
function renderStatsView() {
    // Calculate stats
    let totalCheckIns = 0;
    let bestStreak = 0;
    let currentStreakSum = 0;
    
    habits.forEach(habit => {
        totalCheckIns += Object.keys(checkIns[habit.id] || {}).length;
        bestStreak = Math.max(bestStreak, calculateBestStreak(habit.id));
        currentStreakSum += calculateStreak(habit.id);
    });
    
    const totalPossibleDays = habits.length * 30; // Last 30 days
    const completionRate = totalPossibleDays > 0 
        ? Math.round((totalCheckIns / totalPossibleDays) * 100) 
        : 0;
    
    document.getElementById('stat-current-streak').textContent = currentStreakSum;
    document.getElementById('stat-best-streak').textContent = bestStreak;
    document.getElementById('stat-completion-rate').textContent = completionRate + '%';
    document.getElementById('stat-total-days').textContent = Object.values(checkIns).reduce((sum, habitCheckIns) => 
        sum + Object.keys(habitCheckIns).length, 0
    );
    
    // Weekly progress
    const weeklyProgress = document.getElementById('weekly-progress');
    const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
    
    // Get last 7 days
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push(d.toISOString().split('T')[0]);
    }
    
    weeklyProgress.innerHTML = days.map((day, i) => {
        const dateStr = last7Days[i];
        let completed = 0;
        
        habits.forEach(habit => {
            if (checkIns[habit.id]?.[dateStr]) completed++;
        });
        
        const percentage = habits.length > 0 ? (completed / habits.length) * 100 : 0;
        
        return `
            <div class="day-bar">
                <div class="bar" style="height: ${percentage}%"></div>
                <span class="day-label">${day}</span>
            </div>
        `;
    }).join('');
}

// Update Header Stats
function updateStats() {
    document.getElementById('total-habits').textContent = habits.length;
    
    const totalCheckIns = Object.values(checkIns).reduce((sum, habitCheckIns) => 
        sum + Object.keys(habitCheckIns).length, 0
    );
    document.getElementById('total-checkins').textContent = totalCheckIns;
    
    let bestStreak = 0;
    habits.forEach(habit => {
        bestStreak = Math.max(bestStreak, calculateBestStreak(habit.id));
    });
    document.getElementById('best-streak').textContent = bestStreak;
}

// Helper Functions
function getTodayString() {
    return new Date().toISOString().split('T')[0];
}

function getCategoryName(category) {
    const names = {
        health: '🏥 Gesundheit',
        fitness: '💪 Fitness',
        learning: '📚 Lernen',
        productivity: '⚡ Produktivität',
        mindfulness: '🧘 Achtsamkeit',
        social: '👥 Sozial',
        creative: '🎨 Kreativität',
        finance: '💰 Finanzen'
    };
    return names[category] || category;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function saveData() {
    localStorage.setItem('habitForge_habits', JSON.stringify(habits));
    localStorage.setItem('habitForge_checkIns', JSON.stringify(checkIns));
}

// Expose functions to global scope for onclick handlers
window.toggleCheckIn = toggleCheckIn;
window.deleteHabit = deleteHabit;

// Start
init();
