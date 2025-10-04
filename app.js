// Global Variables
let userData = {
    cycles: [],
    settings: {
        cycleLength: 28,
        periodLength: 5,
        notifications: true,
        notificationDays: 3,
        essentials: [
            { name: "Sanitary Pads", checked: true },
            { name: "Tampons", checked: false },
            { name: "Menstrual Cup", checked: false },
            { name: "Pain Medication", checked: true },
            { name: "Hot Water Bag", checked: true },
            { name: "Wet Wipes", checked: false }
        ],
        customItems: []
    }
};

let currentDate = new Date();
let currentMonth = currentDate.getMonth();
let currentYear = currentDate.getFullYear();

// DOM Elements
const navLinks = document.querySelectorAll('nav a');
const pages = document.querySelectorAll('.page');
const periodModal = document.getElementById('period-modal');
const notificationModal = document.getElementById('notification-modal');
const logPeriodBtn = document.getElementById('log-period');
const viewRemindersBtn = document.getElementById('view-reminders');
const saveSettingsBtn = document.getElementById('save-settings');
const savePeriodBtn = document.getElementById('save-period');
const addCustomItemBtn = document.getElementById('add-custom-item');
const closeButtons = document.querySelectorAll('.close');
const dismissNotificationBtn = document.getElementById('dismiss-notification');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');

// Initialize the app
function init() {
    loadUserData();
    updateUI();
    setupEventListeners();
    checkForNotifications();
}

// Load user data from localStorage
function loadUserData() {
    const savedData = localStorage.getItem('cyclecare-data');
    if (savedData) {
        userData = JSON.parse(savedData);
    }
}

// Save user data to localStorage
function saveUserData() {
    localStorage.setItem('cyclecare-data', JSON.stringify(userData));
}

// Update UI elements with user data
function updateUI() {
    updateDashboard();
    updateCalendar();
    updateSettings();
}

// Update dashboard with user data
function updateDashboard() {
    const currentPhaseEl = document.getElementById('current-phase');
    const nextPeriodEl = document.getElementById('next-period');
    const avgCycleEl = document.getElementById('avg-cycle');
    const avgPeriodEl = document.getElementById('avg-period');

    // Calculate current phase and next period
    const { phase, nextPeriod } = calculateCyclePhase();
    currentPhaseEl.textContent = phase;
    
    if (nextPeriod) {
        const daysUntil = Math.ceil((nextPeriod - new Date()) / (1000 * 60 * 60 * 24));
        nextPeriodEl.textContent = `In ${daysUntil} days (${formatDate(nextPeriod)})`;
    } else {
        nextPeriodEl.textContent = 'Log your first period to predict';
    }

    // Calculate average cycle and period length
    if (userData.cycles.length > 1) {
        let totalCycleLength = 0;
        for (let i = 1; i < userData.cycles.length; i++) {
            const current = new Date(userData.cycles[i].startDate);
            const previous = new Date(userData.cycles[i-1].startDate);
            totalCycleLength += Math.round((current - previous) / (1000 * 60 * 60 * 24));
        }
        avgCycleEl.textContent = Math.round(totalCycleLength / (userData.cycles.length - 1)) + ' days';
    } else {
        avgCycleEl.textContent = userData.settings.cycleLength + ' days (default)';
    }

    avgPeriodEl.textContent = userData.settings.periodLength + ' days';
}

// Calculate current cycle phase and next period date
function calculateCyclePhase() {
    if (userData.cycles.length === 0) {
        return { phase: 'Not enough data', nextPeriod: null };
    }

    // Sort cycles by date (newest first)
    const sortedCycles = [...userData.cycles].sort((a, b) => 
        new Date(b.startDate) - new Date(a.startDate)
    );

    const lastPeriod = new Date(sortedCycles[0].startDate);
    const today = new Date();
    
    // Calculate days since last period started
    const daysSinceLastPeriod = Math.floor((today - lastPeriod) / (1000 * 60 * 60 * 24));
    
    // Calculate next period date
    const nextPeriod = new Date(lastPeriod);
    nextPeriod.setDate(nextPeriod.getDate() + userData.settings.cycleLength);
    
    // Determine current phase
    if (daysSinceLastPeriod < userData.settings.periodLength) {
        return { phase: 'Menstruation', nextPeriod };
    } else if (daysSinceLastPeriod < 14) {
        return { phase: 'Follicular', nextPeriod };
    } else if (daysSinceLastPeriod < 17) {
        return { phase: 'Ovulation', nextPeriod };
    } else {
        return { phase: 'Luteal', nextPeriod };
    }
}

// Update calendar with period data
function updateCalendar() {
    const monthYearEl = document.getElementById('current-month');
    const calendarDaysEl = document.getElementById('calendar-days');
    
    // Set current month and year
    monthYearEl.textContent = `${getMonthName(currentMonth)} ${currentYear}`;
    
    // Clear previous calendar days
    calendarDaysEl.innerHTML = '';
    
    // Get first day of month and number of days in month
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    // Add empty cells for days before first day of month
    for (let i = 0; i < firstDay; i++) {
        const emptyDay = document.createElement('div');
        emptyDay.classList.add('day', 'empty');
        calendarDaysEl.appendChild(emptyDay);
    }
    
    // Add cells for each day of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dayEl = document.createElement('div');
        dayEl.classList.add('day');
        dayEl.textContent = day;
        
        // Check if this day is today
        const currentDateCheck = new Date();
        if (day === currentDateCheck.getDate() && 
            currentMonth === currentDateCheck.getMonth() && 
            currentYear === currentDateCheck.getFullYear()) {
            dayEl.classList.add('today');
        }
        
        // Check if this day is a period day (actual or predicted)
        const thisDate = new Date(currentYear, currentMonth, day);
        if (isPeriodDay(thisDate)) {
            dayEl.classList.add('period');
        } else if (isPredictedPeriodDay(thisDate)) {
            dayEl.classList.add('predicted');
        }
        
        // Add click event to log period
        dayEl.addEventListener('click', () => {
            document.getElementById('period-start').valueAsDate = thisDate;
            openModal(periodModal);
        });
        
        calendarDaysEl.appendChild(dayEl);
    }
}

// Check if a date is a logged period day
function isPeriodDay(date) {
    return userData.cycles.some(cycle => {
        const cycleStart = new Date(cycle.startDate);
        const cycleEnd = new Date(cycleStart);
        cycleEnd.setDate(cycleEnd.getDate() + userData.settings.periodLength - 1);
        
        return date >= cycleStart && date <= cycleEnd;
    });
}

// Check if a date is a predicted period day
function isPredictedPeriodDay(date) {
    if (userData.cycles.length === 0) return false;
    
    // Sort cycles by date (newest first)
    const sortedCycles = [...userData.cycles].sort((a, b) => 
        new Date(b.startDate) - new Date(a.startDate)
    );
    
    const lastPeriod = new Date(sortedCycles[0].startDate);
    
    // Calculate future periods based on cycle length
    let nextPeriod = new Date(lastPeriod);
    while (nextPeriod <= date) {
        nextPeriod.setDate(nextPeriod.getDate() + userData.settings.cycleLength);
        
        const periodEnd = new Date(nextPeriod);
        periodEnd.setDate(periodEnd.getDate() + userData.settings.periodLength - 1);
        
        if (date >= nextPeriod && date <= periodEnd) {
            return true;
        }
    }
    
    return false;
}

// Update settings UI with user data
function updateSettings() {
    document.getElementById('cycle-length').value = userData.settings.cycleLength;
    document.getElementById('period-length').value = userData.settings.periodLength;
    document.getElementById('enable-notifications').checked = userData.settings.notifications;
    document.getElementById('notification-days').value = userData.settings.notificationDays;
    
    // Update essentials checklist
    userData.settings.essentials.forEach(item => {
        const checkbox = document.getElementById(`item-${item.name.toLowerCase().replace(/\s+/g, '-')}`);
        if (checkbox) {
            checkbox.checked = item.checked;
        }
    });
}

// Set up event listeners
function setupEventListeners() {
    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetPage = link.getAttribute('data-page');
            
            // Update active link
            navLinks.forEach(navLink => navLink.classList.remove('active'));
            link.classList.add('active');
            
            // Show target page
            pages.forEach(page => page.classList.remove('active'));
            document.getElementById(targetPage).classList.add('active');
        });
    });
    
    // Log period button
    logPeriodBtn.addEventListener('click', () => {
        document.getElementById('period-start').valueAsDate = new Date();
        openModal(periodModal);
    });
    
    // View reminders button
    viewRemindersBtn.addEventListener('click', () => {
        updateNotificationModal();
        openModal(notificationModal);
    });
    
    // Save settings button
    saveSettingsBtn.addEventListener('click', saveSettings);
    
    // Save period button
    savePeriodBtn.addEventListener('click', savePeriod);
    
    // Add custom item button
    addCustomItemBtn.addEventListener('click', addCustomItem);
    
    // Close buttons for modals
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            periodModal.style.display = 'none';
            notificationModal.style.display = 'none';
        });
    });
    
    // Dismiss notification button
    dismissNotificationBtn.addEventListener('click', () => {
        notificationModal.style.display = 'none';
    });
    
    // Calendar navigation
    prevMonthBtn.addEventListener('click', () => {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        updateCalendar();
    });
    
    nextMonthBtn.addEventListener('click', () => {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        updateCalendar();
    });
    
    // Window click to close modals
    window.addEventListener('click', (e) => {
        if (e.target === periodModal) {
            periodModal.style.display = 'none';
        }
        if (e.target === notificationModal) {
            notificationModal.style.display = 'none';
        }
    });
}

// Save settings
function saveSettings() {
    userData.settings.cycleLength = parseInt(document.getElementById('cycle-length').value);
    userData.settings.periodLength = parseInt(document.getElementById('period-length').value);
    userData.settings.notifications = document.getElementById('enable-notifications').checked;
    userData.settings.notificationDays = parseInt(document.getElementById('notification-days').value);
    
    // Update essentials checklist
    userData.settings.essentials.forEach(item => {
        const checkbox = document.getElementById(`item-${item.name.toLowerCase().replace(/\s+/g, '-')}`);
        if (checkbox) {
            item.checked = checkbox.checked;
        }
    });
    
    saveUserData();
    updateUI();
    
    // Show confirmation
    alert('Settings saved successfully!');
}

// Save period data
function savePeriod() {
    const startDate = document.getElementById('period-start').value;
    const flow = document.getElementById('period-flow').value;
    
    // Get symptoms
    const symptoms = [];
    document.querySelectorAll('.symptom-item input:checked').forEach(checkbox => {
        symptoms.push(checkbox.id.replace('symptom-', ''));
    });
    
    // Add new cycle
    userData.cycles.push({
        startDate,
        flow,
        symptoms
    });
    
    saveUserData();
    updateUI();
    periodModal.style.display = 'none';
    
    // Show confirmation
    alert('Period logged successfully!');
}

// Add custom item to essentials
function addCustomItem() {
    const customItemInput = document.getElementById('custom-item');
    const itemName = customItemInput.value.trim();
    
    if (itemName) {
        // Add to settings
        userData.settings.essentials.push({
            name: itemName,
            checked: true
        });
        
        // Add to UI
        const checklistItems = document.querySelector('.checklist-items');
        const newItem = document.createElement('div');
        newItem.classList.add('checklist-item');
        newItem.innerHTML = `
            <input type="checkbox" id="item-${itemName.toLowerCase().replace(/\s+/g, '-')}" checked>
            <label for="item-${itemName.toLowerCase().replace(/\s+/g, '-')}">${itemName}</label>
        `;
        checklistItems.appendChild(newItem);
        
        // Clear input
        customItemInput.value = '';
        
        saveUserData();
    }
}

// Check for notifications
function checkForNotifications() {
    if (!userData.settings.notifications || userData.cycles.length === 0) return;
    
    const { nextPeriod } = calculateCyclePhase();
    if (!nextPeriod) return;
    
    const today = new Date();
    const daysUntil = Math.ceil((nextPeriod - today) / (1000 * 60 * 60 * 24));
    
    if (daysUntil === userData.settings.notificationDays) {
        updateNotificationModal();
        openModal(notificationModal);
    }
}

// Update notification modal content
function updateNotificationModal() {
    const daysUntilEl = document.getElementById('days-until');
    const essentialsListEl = document.getElementById('essentials-list');
    
    // Calculate days until next period
    const { nextPeriod } = calculateCyclePhase();
    if (nextPeriod) {
        const daysUntil = Math.ceil((nextPeriod - new Date()) / (1000 * 60 * 60 * 24));
        daysUntilEl.textContent = daysUntil;
    } else {
        daysUntilEl.textContent = '?';
    }
    
    // Update essentials list
    essentialsListEl.innerHTML = '';
    userData.settings.essentials.forEach(item => {
        if (item.checked) {
            const li = document.createElement('li');
            li.textContent = item.name;
            essentialsListEl.appendChild(li);
        }
    });
}

// Open modal
function openModal(modal) {
    modal.style.display = 'block';
}

// Helper function to format date
function formatDate(date) {
    return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
    });
}

// Helper function to get month name
function getMonthName(month) {
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[month];
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);