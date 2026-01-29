// ============================================
// RESTAURANT CRM - APP ROUTER & INITIALIZATION
// ============================================

const App = {
  currentPage: null,
  currentScript: null,

  // Initialize app
 async init() {
  console.log('🚀 Initializing Restaurant CRM...');
  
  // Check if running in Electron
 if (!window.api) {
    alert('⚠️ Run with Electron: npm start');
    document.getElementById('page-content').innerHTML = `
      <div style="padding: 60px; text-align: center;">
        <h1 style="color: #EF4444;">⚠️ Database Not Available</h1>
        <p style="margin: 20px 0;">Run the app with: <code style="background: #000; color: #0f0; padding: 8px 16px; border-radius: 4px;">npm start</code></p>
      </div>
    `;
    return;
  }
  
  // Setup navigation
  this.setupNavigation();
  
  // Load dashboard by default
  await this.loadPage('dashboard');
  
  // Setup global search
  this.setupGlobalSearch();
  
  console.log('✅ App initialized successfully');
},
  // Setup sidebar navigation
  setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
      item.addEventListener('click', async (e) => {
        e.preventDefault();
        const page = item.getAttribute('data-route');
        
        // Update active state
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        // Load page
        await this.loadPage(page);
      });
    });
  },

  // Load page dynamically
  // Load page dynamically
// Load page dynamically - FIXED VERSION
// Load page dynamically - FIXED VERSION
async loadPage(pageName) {
  try {
    console.log(`📄 Loading page: ${pageName}`);
    
    const contentArea = document.getElementById('page-content');
    
    // Show loading state
    contentArea.innerHTML = `
      <div class="loading">
        <div class="loader"></div>
        <p>Loading ${pageName}...</p>
      </div>
    `;

    // ✅ FIX: Remove ALL previous page scripts
    const oldScripts = document.querySelectorAll('script[data-page-script]');
    oldScripts.forEach(script => script.remove());

    // Remove old page style if exists
    const oldStyle = document.getElementById('page-style');
    if (oldStyle) oldStyle.remove();

    // Fetch page HTML
    const response = await fetch(`pages/${pageName}.html`);
    
    if (!response.ok) {
      throw new Error(`Page ${pageName}.html not found`);
    }
    
    const pageContent = await response.text();
    
    // Parse HTML to extract style and script
    const parser = new DOMParser();
    const doc = parser.parseFromString(pageContent, 'text/html');
    
    // Extract and inject styles
    const styleTag = doc.querySelector('style');
    if (styleTag) {
      const newStyle = document.createElement('style');
      newStyle.id = 'page-style';
      newStyle.textContent = styleTag.textContent;
      document.head.appendChild(newStyle);
    }
    
    // Extract and inject HTML content
    const contentDiv = doc.querySelector('.page-content');
    if (contentDiv) {
      contentArea.innerHTML = contentDiv.innerHTML;
    } else {
      contentArea.innerHTML = doc.body.innerHTML;
    }
    
    // ✅ FIX: Execute script with unique marking
    const scriptTags = doc.querySelectorAll('script');
    scriptTags.forEach(scriptTag => {
      // Skip external scripts (with src attribute)
      if (scriptTag.src) return;
      
      const scriptContent = scriptTag.textContent.trim();
      if (!scriptContent) return;
      
      try {
        // Create new script element
        const newScript = document.createElement('script');
        newScript.setAttribute('data-page-script', pageName); // ✅ Mark for cleanup
        newScript.textContent = scriptContent;
        
        // Append to body to execute
        document.body.appendChild(newScript);
        
        console.log(`✅ Script executed for ${pageName}`);
      } catch (scriptError) {
        console.error('❌ Script execution error:', scriptError);
      }
    });
    
    this.currentPage = pageName;
    console.log(`✅ Page ${pageName} loaded successfully`);
    
  } catch (error) {
    console.error('❌ Error loading page:', error);
    
    document.getElementById('page-content').innerHTML = `
      <div class="card">
        <h2>⚠️ Page Not Found</h2>
        <p>The page "${pageName}" could not be loaded.</p>
        <p class="text-muted">Error: ${error.message}</p>
        <button class="btn btn-primary" onclick="App.loadPage('dashboard')">
          Go to Dashboard
        </button>
      </div>
    `;
  }
},
  // Setup global search
  setupGlobalSearch() {
    const searchInput = document.getElementById('global-search');
    let searchTimeout;
    
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      
      searchTimeout = setTimeout(() => {
        const query = e.target.value.trim();
        if (query.length > 2) {
          this.performGlobalSearch(query);
        }
      }, 300);
    });
  },

  // Perform global search across all data
  async performGlobalSearch(query) {
    console.log('🔍 Searching for:', query);
    
    try {
      // Search in customers
     // Search in customers
const customers = await window.api.query(
  'SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ? LIMIT 5',
  [`%${query}%`, `%${query}%`]
);

// Search in menu items
const menuItems = await window.api.query(
  'SELECT * FROM menu_items WHERE name LIKE ? LIMIT 5',
  [`%${query}%`]
);

// Search in orders
const orders = await window.api.query(
  'SELECT * FROM orders WHERE order_number LIKE ? OR customer_name LIKE ? LIMIT 5',
  [`%${query}%`, `%${query}%`]
);
 
      // Show search results (you can create a dropdown here)
      console.log('Search results:', { customers, menuItems, orders });
      
    } catch (error) {
      console.error('Search error:', error);
    }
  }
};

// ============================================
// DATABASE HELPER
// ============================================
// ============================================
// DATABASE HELPER
// ============================================
const DB = {
  // Check database availability
  checkDB() {
    if (!window.api) {
      throw new Error('Database not available - Run with: npm start');
    }
  },

  // Execute SELECT query (returns array)
  async query(sql, params = []) {
    this.checkDB();
    try {
      const result = await window.api.query(sql, params);
      return result || [];
    } catch (error) {
      console.error('Query error:', error);
      throw error;
    }
  },

  // Execute INSERT/UPDATE/DELETE
  async run(sql, params = []) {
    this.checkDB();
    try {
      const result = await window.api.run(sql, params);
      return result;
    } catch (error) {
      console.error('Run error:', error);
      throw error;
    }
  },

  // Get single row
  async get(sql, params = []) {
    this.checkDB();
    try {
      const result = await window.api.get(sql, params);
      return result || null;
    } catch (error) {
      console.error('Get error:', error);
      throw error;
    }
  },

  // Clear all data
  async clearAllData() {
    this.checkDB();
    try {
      const result = await window.api.clearAllData();
      return result;
    } catch (error) {
      console.error('Clear data error:', error);
      throw error;
    }
  }
};


// ============================================
// UTILITY FUNCTIONS
// ============================================

const Utils = {
  // Format currency
  formatCurrency(amount) {
    return `₹${parseFloat(amount).toFixed(2)}`;
  },

  // Format date
  formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  },

  // Format time
  formatTime(timeString) {
    if (!timeString) return '-';
    return timeString.substring(0, 5); // HH:MM
  },

  // Format datetime
  formatDateTime(dateTimeString) {
    if (!dateTimeString) return '-';
    const date = new Date(dateTimeString);
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  },

  // Generate unique order number
  generateOrderNumber() {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2);
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `ORD${year}${month}${day}${random}`;
  },

  // Generate unique purchase number
  generatePurchaseNumber() {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2);
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `PUR${year}${month}${day}${random}`;
  },

  // Validate phone number (Indian format)
  validatePhone(phone) {
    const cleaned = phone.replace(/\D/g, '');
    return /^[6-9]\d{9}$/.test(cleaned);
  },

  // Validate email
  validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

// Escape HTML to prevent XSS
escapeHTML(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
},
  // Capitalize first letter
  capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  },

  // Truncate text
  truncate(str, length = 50) {
    if (!str) return '';
    if (str.length <= length) return str;
    return str.substring(0, length) + '...';
  },

  // Format number with commas
  formatNumber(num) {
    if (!num && num !== 0) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  },

  // Get initials from name
  getInitials(name) {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  },

  // Calculate percentage
  calculatePercentage(value, total) {
    if (!total || total === 0) return 0;
    return ((value / total) * 100).toFixed(1);
  },

  // Get time ago (e.g., "2 hours ago")
  timeAgo(dateString) {
    if (!dateString) return 'Never';
    
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    const intervals = {
      year: 31536000,
      month: 2592000,
      week: 604800,
      day: 86400,
      hour: 3600,
      minute: 60
    };
    
    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
      const interval = Math.floor(seconds / secondsInUnit);
      if (interval >= 1) {
        return interval === 1 ? `1 ${unit} ago` : `${interval} ${unit}s ago`;
      }
    }
    
    return 'Just now';
  },

  // Deep clone object
  clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  },

  // Debounce function
  debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // Generate random color
  randomColor() {
    const colors = [
      '#10B981', '#3B82F6', '#8B5CF6', '#EF4444', 
      '#F59E0B', '#EC4899', '#14B8A6', '#F97316'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  },

  // Format phone number (Indian format)
  formatPhoneNumber(phone) {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
      return `+91 ${cleaned.substring(0, 5)} ${cleaned.substring(5)}`;
    }
    return phone;
  },

  // Calculate discount percentage
  calculateDiscountPercent(original, discounted) {
    if (!original || original === 0) return 0;
    return (((original - discounted) / original) * 100).toFixed(1);
  },

  // Sort array by key
  sortBy(array, key, order = 'asc') {
    return array.sort((a, b) => {
      const valueA = a[key];
      const valueB = b[key];
      
      if (order === 'asc') {
        return valueA > valueB ? 1 : valueA < valueB ? -1 : 0;
      } else {
        return valueA < valueB ? 1 : valueA > valueB ? -1 : 0;
      }
    });
  },

  // Group array by key
  groupBy(array, key) {
    return array.reduce((result, item) => {
      const group = item[key];
      if (!result[group]) {
        result[group] = [];
      }
      result[group].push(item);
      return result;
    }, {});
  },

  // Sum array values by key
  sumBy(array, key) {
    return array.reduce((sum, item) => sum + (parseFloat(item[key]) || 0), 0);
  },

  // Average array values by key
  averageBy(array, key) {
    if (!array || array.length === 0) return 0;
    return this.sumBy(array, key) / array.length;
  },

  // Check if date is today
  isToday(dateString) {
    if (!dateString) return false;
    const date = new Date(dateString);
    const today = new Date();
    return date.toDateString() === today.toDateString();
  },

  // Check if date is this week
  isThisWeek(dateString) {
    if (!dateString) return false;
    const date = new Date(dateString);
    const today = new Date();
    const weekStart = new Date(today.setDate(today.getDate() - today.getDay()));
    const weekEnd = new Date(today.setDate(today.getDate() - today.getDay() + 6));
    return date >= weekStart && date <= weekEnd;
  },

  // Check if date is this month
  isThisMonth(dateString) {
    if (!dateString) return false;
    const date = new Date(dateString);
    const today = new Date();
    return date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear();
  },

  // Get date range for filter
  getDateRange(period) {
    const today = new Date();
    const start = new Date();
    
    switch(period) {
      case 'today':
        start.setHours(0, 0, 0, 0);
        break;
      case 'week':
        start.setDate(today.getDate() - 7);
        break;
      case 'month':
        start.setMonth(today.getMonth() - 1);
        break;
      case 'year':
        start.setFullYear(today.getFullYear() - 1);
        break;
      default:
        start.setDate(today.getDate() - 7);
    }
    
    return {
      start: start.toISOString().split('T')[0],
      end: today.toISOString().split('T')[0]
    };
  },
  // Show notification toast
  showNotification(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <div style="display: flex; align-items: center; gap: 12px;">
        <div style="font-weight: 500;">${message}</div>
        <button onclick="this.parentElement.parentElement.remove()" 
                style="background: none; border: none; cursor: pointer; font-size: 20px; padding: 0;">
          ×
        </button>
      </div>
    `;
    
    document.body.appendChild(toast);
    
    // Auto remove after duration
    setTimeout(() => {
      if (toast.parentElement) {
        toast.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }
    }, duration);
  },

  // Show confirmation dialog
  showConfirm(message, onConfirm, onCancel) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal" style="max-width: 400px;">
        <div class="modal-header">
          <h3 class="modal-title">Confirm Action</h3>
        </div>
        <div class="modal-body">
          <p>${message}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="cancel-btn">Cancel</button>
          <button class="btn btn-danger" id="confirm-btn">Confirm</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    document.getElementById('confirm-btn').addEventListener('click', () => {
      overlay.remove();
      if (onConfirm) onConfirm();
    });
    
    document.getElementById('cancel-btn').addEventListener('click', () => {
      overlay.remove();
      if (onCancel) onCancel();
    });
    
    // Close on overlay click
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.remove();
        if (onCancel) onCancel();
      }
    });
  },

  // Calculate GST
  calculateGST(amount, gstPercent = 5) {
    const gstAmount = (amount * gstPercent) / 100;
    return {
      subtotal: amount,
      gstAmount: gstAmount,
      total: amount + gstAmount
    };
  },

  // Export to CSV
  exportToCSV(data, filename) {
    if (!data || data.length === 0) {
      Utils.showNotification('No data to export', 'warning');
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => {
        const value = row[header];
        // Escape commas and quotes
        return typeof value === 'string' && (value.includes(',') || value.includes('"'))
          ? `"${value.replace(/"/g, '""')}"`
          : value;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }
};

// ============================================
// INITIALIZE APP WHEN DOM IS READY
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// Make utilities globally available
window.App = App;
window.DB = DB;
window.Utils = Utils;

console.log('✅ App.js loaded');
