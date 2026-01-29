// ============================================
// DATABASE SETUP FOR ELECTRON
// ============================================

const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

let db = null;

// Initialize database
function initDatabase() {
  try {
    // Get database path in user data folder
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'restaurant-crm.db');
    
    console.log('📁 Database path:', dbPath);
    
    // Create/open database
    db = new Database(dbPath, { verbose: console.log });
    
    // Enable foreign keys
    db.pragma('foreign_keys = ON');
    
    // Create tables
    createTables();
    
    console.log('✅ Database initialized successfully');
    
    return db;
    
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  }
}

// Create all tables
function createTables() {
  db.exec(`
    -- Customers table
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      loyalty_points INTEGER DEFAULT 0,
      total_visits INTEGER DEFAULT 0,
      total_spent REAL DEFAULT 0,
      birthday TEXT,
      anniversary TEXT,
      notes TEXT,
      last_visit DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Menu items table
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      type TEXT DEFAULT 'veg',
      price REAL NOT NULL,
      recipe_cost REAL DEFAULT 0,
      description TEXT,
      allergens TEXT,
      nutrition_info TEXT,
      is_available INTEGER DEFAULT 1,
      image_url TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Orders table
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      customer_name TEXT,
      customer_phone TEXT,
      order_type TEXT DEFAULT 'dine-in',
      table_number TEXT,
      subtotal REAL NOT NULL,
      discount REAL DEFAULT 0,
      tax_amount REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      payment_status TEXT DEFAULT 'pending',
      payment_method TEXT,
      transaction_id TEXT,
      order_status TEXT DEFAULT 'pending',
      notes TEXT,
      order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    -- Order items table
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      menu_item_id INTEGER,
      item_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      subtotal REAL NOT NULL,
      notes TEXT,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
    );

    -- Tables table (restaurant tables)
    CREATE TABLE IF NOT EXISTS tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_number TEXT UNIQUE NOT NULL,
      capacity INTEGER DEFAULT 4,
      status TEXT DEFAULT 'available',
      current_order_id INTEGER,
      floor TEXT DEFAULT 'ground',
      FOREIGN KEY (current_order_id) REFERENCES orders(id)
    );

    -- Inventory items table
    CREATE TABLE IF NOT EXISTS inventory_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      current_stock REAL DEFAULT 0,
      min_stock_level REAL DEFAULT 0,
      unit TEXT NOT NULL,
      supplier_name TEXT,
      last_updated DATE DEFAULT CURRENT_DATE
    );

    -- Stock transactions table
    CREATE TABLE IF NOT EXISTS stock_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inventory_item_id INTEGER NOT NULL,
      transaction_type TEXT NOT NULL,
      quantity REAL NOT NULL,
      notes TEXT,
      transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE
    );

    -- Vendors table
CREATE TABLE IF NOT EXISTS vendors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  gstin TEXT,
  payment_terms TEXT,
  products_supplied TEXT,
  status TEXT DEFAULT 'active',
  rating REAL DEFAULT 5.0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


    -- Purchase orders table
    CREATE TABLE IF NOT EXISTS purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_number TEXT UNIQUE NOT NULL,
      vendor_id INTEGER NOT NULL,
      order_date DATE DEFAULT CURRENT_DATE,
      expected_delivery_date DATE,
      total_amount REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vendor_id) REFERENCES vendors(id)
    );

    -- Staff table
    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      role TEXT NOT NULL,
      salary REAL DEFAULT 0,
      shift TEXT,
      joining_date DATE DEFAULT CURRENT_DATE,
      status TEXT DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Attendance table
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER NOT NULL,
      date DATE NOT NULL,
      status TEXT NOT NULL,
      check_in_time TIME,
      check_out_time TIME,
      notes TEXT,
      FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
      UNIQUE(staff_id, date)
    );

    -- Reservations table
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      reservation_date DATE NOT NULL,
      reservation_time TIME NOT NULL,
      guests INTEGER NOT NULL,
      table_number TEXT,
      status TEXT DEFAULT 'confirmed',
      special_requests TEXT,
      whatsapp_sent INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    -- Feedback table
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      order_id INTEGER,
      rating INTEGER NOT NULL,
      food_rating INTEGER,
      service_rating INTEGER,
      ambience_rating INTEGER,
      comments TEXT,
      tags TEXT,
      sentiment TEXT,
      submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );

    -- Settings table
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- Create indexes for better performance
    CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
    CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_reservations_date ON reservations(reservation_date);
    CREATE INDEX IF NOT EXISTS idx_stock_transactions_item ON stock_transactions(inventory_item_id);
  `);

  console.log('✅ All tables created successfully');
}

// Database operations
const dbOperations = {
  // Execute SELECT query (returns array)
  query: (sql, params = []) => {
    try {
      const stmt = db.prepare(sql);
      return stmt.all(...params);
    } catch (error) {
      console.error('Query error:', error);
      throw error;
    }
  },

  // Execute SELECT query (returns single row)
  get: (sql, params = []) => {
    try {
      const stmt = db.prepare(sql);
      return stmt.get(...params);
    } catch (error) {
      console.error('Get error:', error);
      throw error;
    }
  },

  // Execute INSERT/UPDATE/DELETE
  run: (sql, params = []) => {
    try {
      const stmt = db.prepare(sql);
      return stmt.run(...params);
    } catch (error) {
      console.error('Run error:', error);
      throw error;
    }
  },

  // Execute multiple statements (transaction)
  transaction: (callback) => {
    const transaction = db.transaction(callback);
    return transaction();
  },

  // Clear all data (for backup restore)
  clearAllData: () => {
    try {
      db.exec(`
        DELETE FROM order_items;
        DELETE FROM orders;
        DELETE FROM stock_transactions;
        DELETE FROM inventory_items;
        DELETE FROM reservations;
        DELETE FROM feedback;
        DELETE FROM attendance;
        DELETE FROM staff;
        DELETE FROM purchase_orders;
        DELETE FROM vendors;
        DELETE FROM menu_items;
        DELETE FROM customers;
        DELETE FROM tables;
        DELETE FROM settings;
      `);
      console.log('✅ All data cleared');
    } catch (error) {
      console.error('Clear data error:', error);
      throw error;
    }
  }
};

// Query templates
const DB_QUERIES = {
  customers: {
    getAll: 'SELECT * FROM customers ORDER BY name ASC',
    getById: 'SELECT * FROM customers WHERE id = ?',
    getByPhone: 'SELECT * FROM customers WHERE phone = ?',
    search: 'SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ?',
    insert: 'INSERT INTO customers (name, phone, email, address) VALUES (?, ?, ?, ?)',
    update: 'UPDATE customers SET name = ?, phone = ?, email = ?, address = ? WHERE id = ?',
    delete: 'DELETE FROM customers WHERE id = ?'
  },

  menu: {
    getAll: 'SELECT * FROM menu_items WHERE is_available = 1 ORDER BY category, name',
    getAllIncludingInactive: 'SELECT * FROM menu_items ORDER BY category, name',
    getById: 'SELECT * FROM menu_items WHERE id = ?',
    getByCategory: 'SELECT * FROM menu_items WHERE category = ? AND is_available = 1',
    insert: 'INSERT INTO menu_items (name, category, type, price, recipe_cost, description, allergens, nutrition_info) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    update: 'UPDATE menu_items SET name = ?, category = ?, type = ?, price = ?, recipe_cost = ?, description = ?, allergens = ?, nutrition_info = ? WHERE id = ?',
    delete: 'DELETE FROM menu_items WHERE id = ?'
  },

  orders: {
    getAll: 'SELECT * FROM orders ORDER BY order_date DESC',
    getToday: 'SELECT * FROM orders WHERE DATE(order_date) = DATE("now") ORDER BY order_date DESC',
    getPending: 'SELECT * FROM orders WHERE order_status IN ("pending", "preparing") ORDER BY order_date ASC',
    getById: 'SELECT * FROM orders WHERE id = ?',
    insert: `INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, order_type, table_number, subtotal, discount, tax_amount, total_amount, payment_status, payment_method, order_status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    updateStatus: 'UPDATE orders SET order_status = ? WHERE id = ?',
    updatePayment: 'UPDATE orders SET payment_status = ?, payment_method = ?, transaction_id = ? WHERE id = ?'
  },

  orderItems: {
    getByOrderId: 'SELECT * FROM order_items WHERE order_id = ?',
    insert: 'INSERT INTO order_items (order_id, menu_item_id, item_name, quantity, price, subtotal, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  },

  inventory: {
    getAll: 'SELECT * FROM inventory_items ORDER BY name',
    getById: 'SELECT * FROM inventory_items WHERE id = ?',
    getLowStock: 'SELECT * FROM inventory_items WHERE current_stock <= min_stock_level',
    insert: 'INSERT INTO inventory_items (name, category, current_stock, min_stock_level, unit, supplier_name) VALUES (?, ?, ?, ?, ?, ?)',
    update: 'UPDATE inventory_items SET name = ?, category = ?, current_stock = ?, min_stock_level = ?, unit = ?, supplier_name = ? WHERE id = ?',
    delete: 'DELETE FROM inventory_items WHERE id = ?'
  },

  staff: {
    getAll: 'SELECT * FROM staff WHERE status = "active" ORDER BY name',
    getById: 'SELECT * FROM staff WHERE id = ?',
    insert: 'INSERT INTO staff (name, phone, email, role, salary, shift) VALUES (?, ?, ?, ?, ?, ?)',
    update: 'UPDATE staff SET name = ?, phone = ?, email = ?, role = ?, salary = ?, shift = ? WHERE id = ?',
    delete: 'DELETE FROM staff WHERE id = ?'
  },

  vendors: {
    getAll: 'SELECT * FROM vendors ORDER BY name',
    getById: 'SELECT * FROM vendors WHERE id = ?',
    insert: 'INSERT INTO vendors (name, contact_person, phone, email, address, gstin) VALUES (?, ?, ?, ?, ?, ?)',
    update: 'UPDATE vendors SET name = ?, contact_person = ?, phone = ?, email = ?, address = ?, gstin = ? WHERE id = ?',
    delete: 'DELETE FROM vendors WHERE id = ?'
  },

  reservations: {
    getAll: 'SELECT * FROM reservations ORDER BY reservation_date DESC, reservation_time DESC',
    getById: 'SELECT * FROM reservations WHERE id = ?',
    getByDate: 'SELECT * FROM reservations WHERE DATE(reservation_date) = ? ORDER BY reservation_time',
    getUpcoming: 'SELECT * FROM reservations WHERE reservation_date >= DATE("now") AND status = "confirmed" ORDER BY reservation_date, reservation_time',
    insert: 'INSERT INTO reservations (customer_id, customer_name, customer_phone, reservation_date, reservation_time, guests, table_number, special_requests, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    updateStatus: 'UPDATE reservations SET status = ? WHERE id = ?',
    delete: 'DELETE FROM reservations WHERE id = ?'
  }
};

module.exports = {
  initDatabase,
  getDb: () => db,
  ...dbOperations,
  queries: DB_QUERIES
};
