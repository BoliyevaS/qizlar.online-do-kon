-- Online do'kon ma'lumotlar bazasi (Database)
-- Jamoa: Qizlar | Loyiha: Online do'kon

-- 1. Foydalanuvchilar jadvali
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    phone VARCHAR(30),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Kategoriyalar jadvali
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT
);

-- 3. Mahsulotlar jadvali
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(12, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 4. Buyurtmalar jadvali
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL,
    status VARCHAR(30) DEFAULT 'pending',
    shipping_address TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 5. Buyurtma tarkibi (qaysi mahsulotdan necha dona olingani)
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Sinov uchun boshlang'ich ma'lumotlar
INSERT INTO categories (name, description) VALUES
('Kiyim-kechak', 'Ayollar va erkaklar kiyimlari'),
('Elektronika', 'Gadjetlar va aksessuarlar'),
('Uy-roʻzgʻor', 'Uy uchun foydali buyumlar');

INSERT INTO users (full_name, email, phone, password_hash, role) VALUES
('Madina Karimova', 'madina@example.com', '+998901112233', 'hash_123', 'customer'),
('Aziza Rustamova', 'aziza@example.com', '+998904445566', 'hash_456', 'customer');

INSERT INTO products (category_id, name, description, price, stock, image_url) VALUES
(1, 'Klassik koʻylak', 'Paxta matosidan tikilgan qulay koʻylak', 220000.00, 15, 'dress.jpg'),
(2, 'Simsiz quloqchin', 'Kun davomida quvvat saqlovchi quloqchin', 185000.00, 25, 'earbuds.jpg'),
(3, 'Shisha choynak', 'Issiqqa chidamli choynak', 95000.00, 30, 'teapot.jpg');

INSERT INTO orders (user_id, total_amount, status, shipping_address) VALUES
(1, 405000.00, 'confirmed', 'Toshkent sh., Yakkasaroy tumani');

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
(1, 1, 1, 220000.00),
(1, 2, 1, 185000.00);
