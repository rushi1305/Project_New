const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

let mainWindow;
let db;
let SQL;

// Database path - saved in user's AppData folder
const dbPath = path.join(app.getPath('userData'), 'restaurant.db');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    backgroundColor: '#ffffff',
    show: false,
    icon: path.join(__dirname, 'assets/icons/icon.png') // Optional
  });

  mainWindow.loadFile('src/index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Development only - comment out for production
  mainWindow.webContents.openDevTools();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function initDatabase() {
  try {
    console.log('🔄 Initializing database...');
    console.log('📁 Database path:', dbPath);

    SQL = await initSqlJs({
      locateFile: file => path.join(__dirname, 'node_modules/sql.js/dist', file)
    });

    // Load existing database or create new one
    if (fs.existsSync(dbPath)) {
      const buffer = fs.readFileSync(dbPath);
      db = new SQL.Database(buffer);
      console.log('✅ Existing database loaded successfully');
    } else {
      db = new SQL.Database();
      console.log('✅ New database created');
      
      // Create schema only for new database
      const schemaPath = path.join(__dirname, 'database', 'schema.sql');
      console.log('📄 Looking for schema at:', schemaPath);
      
      if (fs.existsSync(schemaPath)) {
        const schema = fs.readFileSync(schemaPath, 'utf-8');
        db.run(schema);
        saveDatabase();
        console.log('✅ Database schema initialized successfully');
      } else {
        console.warn('⚠️ Schema file not found, using inline schema');
        createInlineSchema();
      }
    }

    return true;
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    console.error('Error stack:', error.stack);
    return false;
  }
}
// Fallback inline schema if schema.sql doesn't exist
function createInlineSchema() {
  try {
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

      -- Staff table (✅ FIXED: Changed join_date to hire_date)
      CREATE TABLE IF NOT EXISTS staff (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        role TEXT NOT NULL,
        salary REAL DEFAULT 0,
        shift TEXT,
        hire_date DATE DEFAULT CURRENT_DATE,
        status TEXT DEFAULT 'active',
        address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Attendance table (✅ FIXED: Changed date to attendance_date)
      CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        staff_id INTEGER NOT NULL,
        attendance_date DATE NOT NULL,
        status TEXT NOT NULL,
        check_in_time TIME,
        check_out_time TIME,
        notes TEXT,
        FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
        UNIQUE(staff_id, attendance_date)
      );

      -- Vendors table (✅ FIXED: Removed CHECK constraint)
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

      -- Purchase orders table
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT UNIQUE NOT NULL,
        vendor_id INTEGER NOT NULL,
        order_date DATE DEFAULT CURRENT_DATE,
        expected_delivery_date DATE,
        total_amount REAL NOT NULL,
        status TEXT DEFAULT 'pending',
        payment_status TEXT DEFAULT 'pending',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (vendor_id) REFERENCES vendors(id)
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

      -- Create indexes
      CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
      CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
      CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
      CREATE INDEX IF NOT EXISTS idx_reservations_date ON reservations(reservation_date);
      CREATE INDEX IF NOT EXISTS idx_stock_transactions_item ON stock_transactions(inventory_item_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
    `);
    
    saveDatabase();
    console.log('✅ Inline schema created successfully');
  } catch (error) {
    console.error('❌ Error creating inline schema:', error);
  }
}


// Save database to file
function saveDatabase() {
  try {
    if (db) {
      const data = db.export();
      const buffer = Buffer.from(data);
      
      // Create directory if it doesn't exist
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(dbPath, buffer);
      console.log('💾 Database saved successfully');
    }
  } catch (error) {
    console.error('❌ Error saving database:', error);
  }
}

// ============================================
// IPC HANDLERS FOR DATABASE OPERATIONS
// ============================================

// ============================================
// IPC HANDLERS FOR DATABASE OPERATIONS
// ============================================

// Execute SELECT queries (returns array)
ipcMain.handle('db:query', async (event, sql, params = []) => {
  try {
    console.log('🔍 Query:', sql, params);
    
    if (!db) {
      throw new Error('Database not initialized');
    }

    const stmt = db.prepare(sql);
    
    if (params && params.length > 0) {
      stmt.bind(params);
    }
    
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    
    console.log('✅ Query result:', result.length, 'rows');
    return result; // ✅ Return array directly
    
  } catch (error) {
    console.error('❌ Query error:', error.message);
    console.error('SQL:', sql);
    console.error('Params:', params);
    throw error; // ✅ Throw error instead of returning {success: false}
  }
});

// Execute INSERT/UPDATE/DELETE queries
ipcMain.handle('db:run', async (event, sql, params = []) => {
  try {
    console.log('▶️ Run:', sql, params);
    
    if (!db) {
      throw new Error('Database not initialized');
    }

    const stmt = db.prepare(sql);
    
    if (params && params.length > 0) {
      stmt.bind(params);
    }
    
    stmt.run();
    stmt.free();
    
    saveDatabase(); // ✅ Save immediately
    
    const changes = db.getRowsModified();
    const lastId = db.exec("SELECT last_insert_rowid() as id")[0]?.values[0]?.[0];
    
    console.log('✅ Run complete, changes:', changes, 'lastId:', lastId);
    
    return { changes, lastId }; // ✅ Return both changes and lastId
    
  } catch (error) {
    console.error('❌ Run error:', error.message);
    console.error('SQL:', sql);
    console.error('Params:', params);
    throw error; // ✅ Throw error instead of returning {success: false}
  }
});


// Get single row
ipcMain.handle('db:get', async (event, sql, params = []) => {
  try {
    console.log('🔎 Get:', sql, params);
    
    if (!db) {
      throw new Error('Database not initialized');
    }

    const stmt = db.prepare(sql);
    
    if (params && params.length > 0) {
      stmt.bind(params);
    }
    
    let result = null;
    if (stmt.step()) {
      result = stmt.getAsObject();
    }
    stmt.free();
    
    console.log('✅ Get result:', result);
    return result; // ✅ Return single object or null
    
  } catch (error) {
    console.error('❌ Get error:', error.message);
    console.error('SQL:', sql);
    console.error('Params:', params);
    throw error;
  }
});

// Clear all data (for backup restore)
ipcMain.handle('db:clearAllData', async (event) => {
  try {
    console.log('🗑️ Clearing all data...');
    
    if (!db) {
      throw new Error('Database not initialized');
    }

    // Delete all data from tables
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
      DELETE FROM settings;
    `);
    
    saveDatabase();
    
    console.log('✅ All data cleared successfully');
    return { success: true };
    
  } catch (error) {
    console.error('❌ Clear data error:', error.message);
    throw error;
  }
});


// Bulk insert operations
ipcMain.handle('db:insertMany', async (event, table, columns, values) => {
  try {
    console.log('📦 Bulk insert into', table);
    
    if (!db) {
      throw new Error('Database not initialized');
    }

    const placeholders = columns.map(() => '?').join(',');
    const sql = `INSERT INTO ${table} (${columns.join(',')}) VALUES (${placeholders})`;
    
    let successCount = 0;
    for (const row of values) {
      try {
        db.run(sql, row);
        successCount++;
      } catch (rowError) {
        console.error('Row insert error:', rowError.message, row);
      }
    }
    
    saveDatabase();
    
    console.log('✅ Bulk insert complete:', successCount, 'of', values.length);
    return { inserted: successCount, total: values.length };
    
  } catch (error) {
    console.error('❌ Bulk insert error:', error.message);
    throw error;
  }
});

// ============================================
// APP LIFECYCLE
// ============================================

app.whenReady().then(async () => {
  console.log('🚀 App starting...');
  console.log('📁 App path:', app.getAppPath());
  console.log('📁 User data path:', app.getPath('userData'));
  console.log('📁 Database path:', dbPath);
  
  const dbInitialized = await initDatabase();
  
  if (!dbInitialized) {
    console.error('❌ Failed to initialize database');
  }
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  console.log('👋 Closing app...');
  saveDatabase();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  console.log('💾 Saving database before quit...');
  saveDatabase();
});

// Auto-save database every 30 seconds
setInterval(() => {
  if (db) {
    saveDatabase();
  }
}, 30000);

// Handle errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled rejection:', error);
});

console.log('✅ Main.js loaded');
