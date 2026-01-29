-- Restaurant CRM Database Schema - IMPROVED VERSION
-- SQLite Database with proper constraints, indexes, and data integrity


-- ============================================================================
-- CORE BUSINESS TABLES
-- ============================================================================

-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    email TEXT,
    address TEXT,
    loyalty_points INTEGER DEFAULT 0 CHECK(loyalty_points >= 0),
    loyalty_tier TEXT DEFAULT 'bronze' CHECK(loyalty_tier IN ('bronze', 'silver', 'gold', 'platinum')),
    total_visits INTEGER DEFAULT 0 CHECK(total_visits >= 0),
    total_spent REAL DEFAULT 0 CHECK(total_spent >= 0),
    preferences TEXT, -- Store as JSON: {"dietary": "veg", "spice_level": "medium"}
    last_visit DATE,
    birthday DATE,
    anniversary DATE,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME  -- Soft delete
);


-- Menu Items Table
CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT CHECK(category IN ('starters', 'main-course', 'desserts', 'beverages', 'sides', 'combos')) NOT NULL,
    cuisine_type TEXT CHECK(cuisine_type IN ('indian', 'chinese', 'continental', 'italian', 'mexican', 'fusion')),
    type TEXT CHECK(type IN ('veg', 'non-veg', 'vegan', 'egg')) NOT NULL,
    price REAL NOT NULL CHECK(price > 0),
    recipe_cost REAL DEFAULT 0 CHECK(recipe_cost >= 0),
    profit_margin REAL GENERATED ALWAYS AS (price - recipe_cost) STORED,
    description TEXT,
    allergens TEXT, -- Store as JSON: ["nuts", "dairy", "gluten"]
    nutrition_info TEXT, -- Store as JSON: {"calories": 250, "protein": 12}
    preparation_time INTEGER DEFAULT 15 CHECK(preparation_time > 0), -- in minutes
    is_available BOOLEAN DEFAULT 1,
    is_featured BOOLEAN DEFAULT 0,
    image_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    UNIQUE(name, category)
);


-- Recipe Ingredients (NEW - Links menu items to inventory)
CREATE TABLE IF NOT EXISTS recipe_ingredients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    menu_item_id INTEGER NOT NULL,
    inventory_item_id INTEGER NOT NULL,
    quantity_required REAL NOT NULL CHECK(quantity_required > 0),
    unit TEXT NOT NULL,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT,
    UNIQUE(menu_item_id, inventory_item_id)
);


-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    customer_id INTEGER,
    customer_name TEXT,
    customer_phone TEXT,
    order_type TEXT CHECK(order_type IN ('dine-in', 'takeaway', 'delivery', 'online')) DEFAULT 'dine-in',
    table_number TEXT,
    subtotal REAL DEFAULT 0 CHECK(subtotal >= 0),
    discount REAL DEFAULT 0 CHECK(discount >= 0),
    cgst_amount REAL DEFAULT 0 CHECK(cgst_amount >= 0),
    sgst_amount REAL DEFAULT 0 CHECK(sgst_amount >= 0),
    service_charge REAL DEFAULT 0 CHECK(service_charge >= 0),
    delivery_charge REAL DEFAULT 0 CHECK(delivery_charge >= 0),
    total_amount REAL NOT NULL CHECK(total_amount >= 0),
    payment_status TEXT CHECK(payment_status IN ('pending', 'paid', 'partial', 'refunded', 'cancelled')) DEFAULT 'pending',
    order_status TEXT CHECK(order_status IN ('pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled')) DEFAULT 'pending',
    delivery_address TEXT,
    delivery_latitude REAL,
    delivery_longitude REAL,
    estimated_delivery_time DATETIME,
    notes TEXT,
    cancellation_reason TEXT,
    order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);


-- Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    menu_item_id INTEGER NOT NULL,
    item_name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    price REAL NOT NULL CHECK(price >= 0),
    subtotal REAL NOT NULL CHECK(subtotal >= 0),
    special_instructions TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE RESTRICT
);


-- Payments Table (NEW - Supports split/partial payments)
CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    payment_method TEXT CHECK(payment_method IN ('cash', 'upi', 'card', 'wallet', 'neft', 'cheque')) NOT NULL,
    amount REAL NOT NULL CHECK(amount > 0),
    transaction_id TEXT UNIQUE,
    payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT CHECK(status IN ('success', 'failed', 'pending', 'refunded')) DEFAULT 'success',
    notes TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);


-- Reservations Table
CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    reservation_date DATE NOT NULL,
    reservation_time TEXT NOT NULL, -- Store as 'HH:MM' format
    guests INTEGER NOT NULL CHECK(guests > 0),
    table_number TEXT,
    status TEXT CHECK(status IN ('pending', 'confirmed', 'arrived', 'completed', 'cancelled', 'no-show')) DEFAULT 'pending',
    special_requests TEXT,
    reminder_sent BOOLEAN DEFAULT 0,
    whatsapp_sent BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);


-- ============================================================================
-- INVENTORY & VENDOR MANAGEMENT
-- ============================================================================

-- Vendors Table
CREATE TABLE IF NOT EXISTS vendors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    gst_number TEXT UNIQUE,
    category TEXT,
    payment_terms TEXT DEFAULT 'immediate', -- 'immediate', '15-days', '30-days'
    products_supplied TEXT, -- Store as JSON array
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'blocked')),
    rating REAL DEFAULT 5 CHECK(rating >= 0 AND rating <= 5),
    total_purchases REAL DEFAULT 0 CHECK(total_purchases >= 0),
    outstanding_amount REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME
);

-- Inventory Items Table
CREATE TABLE IF NOT EXISTS inventory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category TEXT CHECK(category IN ('vegetables', 'meat', 'seafood', 'dairy', 'spices', 'dry-goods', 'beverages', 'packaging', 'cleaning')) NOT NULL,
    current_stock REAL NOT NULL DEFAULT 0 CHECK(current_stock >= 0),
    min_stock_level REAL NOT NULL DEFAULT 10 CHECK(min_stock_level >= 0),
    max_stock_level REAL DEFAULT 100 CHECK(max_stock_level >= min_stock_level),
    unit TEXT CHECK(unit IN ('kg', 'g', 'l', 'ml', 'pcs', 'pack', 'box', 'dozen')) NOT NULL,
    cost_per_unit REAL DEFAULT 0 CHECK(cost_per_unit >= 0),
    supplier_name TEXT,
    vendor_id INTEGER,
    expiry_date DATE,
    storage_location TEXT,
    last_restocked DATE,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE SET NULL
);


-- Stock Transactions Table
CREATE TABLE IF NOT EXISTS stock_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    inventory_item_id INTEGER NOT NULL,
    transaction_type TEXT CHECK(transaction_type IN ('purchase', 'usage', 'waste', 'adjustment', 'return')) NOT NULL,
    quantity REAL NOT NULL,
    reference_type TEXT, -- 'purchase_order', 'order', 'manual'
    reference_id INTEGER, -- ID of purchase_order or order
    notes TEXT,
    transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE
);


-- Purchase Orders Table
CREATE TABLE IF NOT EXISTS purchase_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id INTEGER NOT NULL,
    purchase_number TEXT UNIQUE NOT NULL,
    order_date DATE DEFAULT CURRENT_DATE,
    expected_delivery_date DATE,
    subtotal REAL NOT NULL CHECK(subtotal >= 0),
    cgst_amount REAL DEFAULT 0 CHECK(cgst_amount >= 0),
    sgst_amount REAL DEFAULT 0 CHECK(sgst_amount >= 0),
    tds_amount REAL DEFAULT 0 CHECK(tds_amount >= 0),
    total_amount REAL NOT NULL CHECK(total_amount >= 0),
    payment_status TEXT CHECK(payment_status IN ('pending', 'partial', 'paid')) DEFAULT 'pending',
    status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'sent', 'confirmed', 'received', 'cancelled')),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE RESTRICT
);


-- Purchase Items Table
CREATE TABLE IF NOT EXISTS purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_order_id INTEGER NOT NULL,
    inventory_item_id INTEGER NOT NULL,
    quantity REAL NOT NULL CHECK(quantity > 0),
    unit TEXT NOT NULL,
    price_per_unit REAL NOT NULL CHECK(price_per_unit >= 0),
    total_price REAL NOT NULL CHECK(total_price >= 0),
    received_quantity REAL DEFAULT 0 CHECK(received_quantity >= 0),
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT
);


-- ============================================================================
-- STAFF MANAGEMENT
-- ============================================================================

-- Staff Table (SIMPLIFIED for your app)
CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    role TEXT NOT NULL,
    salary REAL DEFAULT 0,
    hire_date DATE DEFAULT CURRENT_DATE,
    shift TEXT DEFAULT 'Full Time',
    status TEXT DEFAULT 'active',
    address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);


-- Attendance Table
CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_id INTEGER NOT NULL,
    attendance_date DATE NOT NULL,
    check_in TEXT, -- Store as 'HH:MM:SS'
    check_out TEXT, -- Store as 'HH:MM:SS'
    status TEXT CHECK(status IN ('present', 'absent', 'half-day', 'leave', 'holiday', 'week-off')) DEFAULT 'present',
    working_hours REAL CHECK(working_hours >= 0),
    overtime_hours REAL DEFAULT 0 CHECK(overtime_hours >= 0),
    notes TEXT,
    checked_in_by TEXT DEFAULT 'qr-scan', -- 'qr-scan', 'manual', 'biometric'
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    UNIQUE(staff_id, attendance_date)
);


-- Staff Shifts Table
CREATE TABLE IF NOT EXISTS shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_id INTEGER NOT NULL,
    shift_date DATE NOT NULL,
    shift_type TEXT CHECK(shift_type IN ('morning', 'afternoon', 'evening', 'night', 'full-day')) NOT NULL,
    start_time TEXT NOT NULL, -- 'HH:MM'
    end_time TEXT NOT NULL, -- 'HH:MM'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
);


-- Salary Payments (NEW)
CREATE TABLE IF NOT EXISTS salary_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_id INTEGER NOT NULL,
    payment_month TEXT NOT NULL, -- 'YYYY-MM'
    basic_salary REAL NOT NULL CHECK(basic_salary >= 0),
    overtime_pay REAL DEFAULT 0 CHECK(overtime_pay >= 0),
    bonus REAL DEFAULT 0 CHECK(bonus >= 0),
    deductions REAL DEFAULT 0 CHECK(deductions >= 0),
    net_salary REAL NOT NULL CHECK(net_salary >= 0),
    payment_date DATE,
    payment_method TEXT CHECK(payment_method IN ('cash', 'bank-transfer', 'cheque')),
    transaction_id TEXT,
    status TEXT CHECK(status IN ('pending', 'paid', 'cancelled')) DEFAULT 'pending',
    notes TEXT,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT,
    UNIQUE(staff_id, payment_month)
);


-- ============================================================================
-- MARKETING & FEEDBACK
-- ============================================================================

-- Marketing Campaigns Table
CREATE TABLE IF NOT EXISTS campaigns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_name TEXT NOT NULL,
    campaign_type TEXT CHECK(campaign_type IN ('promotion', 'discount', 'loyalty', 'festive', 'birthday', 'anniversary', 'win-back')) NOT NULL,
    message_template TEXT NOT NULL,
    target_audience TEXT CHECK(target_audience IN ('all', 'loyal-customers', 'new-customers', 'inactive', 'high-spenders', 'birthday', 'anniversary')) NOT NULL,
    discount_percentage REAL DEFAULT 0 CHECK(discount_percentage >= 0 AND discount_percentage <= 100),
    discount_amount REAL DEFAULT 0 CHECK(discount_amount >= 0),
    min_order_value REAL DEFAULT 0,
    valid_from DATE,
    valid_till DATE,
    max_uses INTEGER,
    uses_count INTEGER DEFAULT 0,
    sent_count INTEGER DEFAULT 0,
    opened_count INTEGER DEFAULT 0,
    clicked_count INTEGER DEFAULT 0,
    status TEXT CHECK(status IN ('draft', 'scheduled', 'active', 'completed', 'cancelled')) DEFAULT 'draft',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);


-- Campaign Messages (NEW - Track individual messages)
CREATE TABLE IF NOT EXISTS campaign_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id INTEGER NOT NULL,
    customer_id INTEGER NOT NULL,
    phone TEXT NOT NULL,
    status TEXT CHECK(status IN ('pending', 'sent', 'delivered', 'failed', 'opened', 'clicked')) DEFAULT 'pending',
    sent_at DATETIME,
    delivered_at DATETIME,
    opened_at DATETIME,
    error_message TEXT,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);


-- Feedback Table
CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    customer_id INTEGER,
    customer_name TEXT,
    phone TEXT,
    rating INTEGER CHECK(rating >= 1 AND rating <= 5),
    food_rating INTEGER CHECK(food_rating >= 1 AND food_rating <= 5),
    service_rating INTEGER CHECK(service_rating >= 1 AND service_rating <= 5),
    ambience_rating INTEGER CHECK(ambience_rating >= 1 AND ambience_rating <= 5),
    cleanliness_rating INTEGER CHECK(cleanliness_rating >= 1 AND cleanliness_rating <= 5),
    value_rating INTEGER CHECK(value_rating >= 1 AND value_rating <= 5),
    comment TEXT,
    sentiment TEXT CHECK(sentiment IN ('positive', 'neutral', 'negative')),
    is_public BOOLEAN DEFAULT 1, -- Can be displayed publicly
    response TEXT, -- Management response
    responded_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);


-- ============================================================================
-- RESTAURANT OPERATIONS
-- ============================================================================

-- Tables Management
CREATE TABLE IF NOT EXISTS tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_number TEXT UNIQUE NOT NULL,
    capacity INTEGER NOT NULL CHECK(capacity > 0),
    status TEXT CHECK(status IN ('available', 'occupied', 'reserved', 'cleaning', 'maintenance')) DEFAULT 'available',
    location TEXT CHECK(location IN ('indoor', 'outdoor', 'vip', 'terrace', 'garden', 'private-room')),
    current_order_id INTEGER,
    is_active BOOLEAN DEFAULT 1,
    qr_code_url TEXT, -- For digital menu scanning
    FOREIGN KEY (current_order_id) REFERENCES orders(id) ON DELETE SET NULL
);


-- Expenses (NEW - Track daily expenses)
CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT CHECK(category IN ('rent', 'electricity', 'water', 'gas', 'maintenance', 'marketing', 'salaries', 'transportation', 'miscellaneous')) NOT NULL,
    amount REAL NOT NULL CHECK(amount > 0),
    description TEXT NOT NULL,
    expense_date DATE DEFAULT CURRENT_DATE,
    payment_method TEXT CHECK(payment_method IN ('cash', 'bank-transfer', 'card', 'cheque')),
    bill_number TEXT,
    vendor_id INTEGER,
    approved_by INTEGER, -- staff_id
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE SET NULL,
    FOREIGN KEY (approved_by) REFERENCES staff(id) ON DELETE SET NULL
);


-- Wastage Tracking (NEW)
CREATE TABLE IF NOT EXISTS wastage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_type TEXT CHECK(item_type IN ('inventory', 'prepared-food')) NOT NULL,
    inventory_item_id INTEGER,
    menu_item_id INTEGER,
    quantity REAL NOT NULL CHECK(quantity > 0),
    unit TEXT NOT NULL,
    reason TEXT CHECK(reason IN ('expired', 'spoiled', 'damaged', 'over-preparation', 'customer-return')) NOT NULL,
    estimated_cost REAL DEFAULT 0 CHECK(estimated_cost >= 0),
    reported_by INTEGER, -- staff_id
    wastage_date DATE DEFAULT CURRENT_DATE,
    notes TEXT,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE SET NULL,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE SET NULL,
    FOREIGN KEY (reported_by) REFERENCES staff(id) ON DELETE SET NULL
);


-- ============================================================================
-- SYSTEM TABLES
-- ============================================================================

-- Settings Table
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    description TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);


-- Activity Log (NEW - Audit trail)
CREATE TABLE IF NOT EXISTS activity_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER, -- staff_id
    action TEXT NOT NULL, -- 'create', 'update', 'delete', 'login', 'logout'
    table_name TEXT, -- Which table was affected
    record_id INTEGER, -- Which record was affected
    old_values TEXT, -- JSON of old values
    new_values TEXT, -- JSON of new values
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES staff(id) ON DELETE SET NULL
);


-- ============================================================================
-- DEFAULT SETTINGS
-- ============================================================================

INSERT OR IGNORE INTO settings (key, value, description) VALUES 
    ('restaurant_name', 'My Restaurant', 'Restaurant name'),
    ('address', '', 'Restaurant address'),
    ('phone', '', 'Contact phone'),
    ('email', '', 'Contact email'),
    ('website', '', 'Restaurant website'),
    ('gst_number', '', 'GST registration number'),
    ('fssai_number', '', 'FSSAI license number'),
    ('currency_symbol', '₹', 'Currency symbol'),
    ('cgst_percentage', '2.5', 'CGST tax percentage'),
    ('sgst_percentage', '2.5', 'SGST tax percentage'),
    ('service_charge_percentage', '0', 'Service charge percentage'),
    ('delivery_charge', '0', 'Default delivery charge'),
    ('min_order_value_delivery', '0', 'Minimum order value for delivery'),
    ('loyalty_points_per_100', '1', 'Loyalty points earned per ₹100 spent'),
    ('bronze_tier_min', '0', 'Minimum points for Bronze tier'),
    ('silver_tier_min', '500', 'Minimum points for Silver tier'),
    ('gold_tier_min', '2000', 'Minimum points for Gold tier'),
    ('platinum_tier_min', '5000', 'Minimum points for Platinum tier'),
    ('low_stock_alert', '1', 'Enable low stock alerts'),
    ('reservation_reminder_hours', '2', 'Hours before reservation to send reminder'),
    ('business_hours_start', '09:00', 'Opening time'),
    ('business_hours_end', '23:00', 'Closing time'),
    ('table_reservation_duration', '90', 'Default table reservation duration in minutes');


-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Customer indexes
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_loyalty_tier ON customers(loyalty_tier);
CREATE INDEX IF NOT EXISTS idx_customers_active ON customers(is_active) WHERE deleted_at IS NULL;

-- Order indexes
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);

-- Order items indexes
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_menu ON order_items(menu_item_id);

-- Payment indexes
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_transaction ON payments(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);

-- Reservation indexes
CREATE INDEX IF NOT EXISTS idx_reservations_date ON reservations(reservation_date);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);
CREATE INDEX IF NOT EXISTS idx_reservations_customer ON reservations(customer_id);
CREATE INDEX IF NOT EXISTS idx_reservations_phone ON reservations(customer_phone);

-- Inventory indexes
CREATE INDEX IF NOT EXISTS idx_inventory_reorder ON inventory_items(current_stock, min_stock_level);
CREATE INDEX IF NOT EXISTS idx_inventory_category ON inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_inventory_expiry ON inventory_items(expiry_date);

-- Stock transaction indexes
CREATE INDEX IF NOT EXISTS idx_stock_trans_item ON stock_transactions(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_trans_date ON stock_transactions(transaction_date);

-- Purchase order indexes
CREATE INDEX IF NOT EXISTS idx_purchase_vendor ON purchase_orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_purchase_status ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_date ON purchase_orders(order_date);
CREATE INDEX IF NOT EXISTS idx_purchase_number ON purchase_orders(purchase_number);

-- Staff indexes
CREATE INDEX IF NOT EXISTS idx_staff_role ON staff(role);
CREATE INDEX IF NOT EXISTS idx_staff_active ON staff(is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_staff_username ON staff(username);
CREATE INDEX IF NOT EXISTS idx_staff_qr ON staff(qr_code);

-- Attendance indexes
CREATE INDEX IF NOT EXISTS idx_attendance_staff ON attendance(staff_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);

-- Menu items indexes
CREATE INDEX IF NOT EXISTS idx_menu_category ON menu_items(category);
CREATE INDEX IF NOT EXISTS idx_menu_type ON menu_items(type);
CREATE INDEX IF NOT EXISTS idx_menu_available ON menu_items(is_available) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_menu_featured ON menu_items(is_featured);

-- Feedback indexes
CREATE INDEX IF NOT EXISTS idx_feedback_order ON feedback(order_id);
CREATE INDEX IF NOT EXISTS idx_feedback_customer ON feedback(customer_id);
CREATE INDEX IF NOT EXISTS idx_feedback_rating ON feedback(rating);
CREATE INDEX IF NOT EXISTS idx_feedback_date ON feedback(created_at);

-- Campaign indexes
CREATE INDEX IF NOT EXISTS idx_campaign_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaign_dates ON campaigns(valid_from, valid_till);

-- Table indexes
CREATE INDEX IF NOT EXISTS idx_tables_status ON tables(status);
CREATE INDEX IF NOT EXISTS idx_tables_active ON tables(is_active);

-- Activity log indexes
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_date ON activity_log(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_table ON activity_log(table_name, record_id);