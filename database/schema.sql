-- =====================================================================
--  Qizlar Online Do'kon — PostgreSQL 16 sxemasi
--  Mas'ul: Sevara (ma'lumotlar bazasi)
--
--  Fayl idempotent: qayta-qayta ishga tushirilsa ham xato bermaydi
--  (CREATE ... IF NOT EXISTS, CREATE OR REPLACE).
-- =====================================================================

-- ---------------------------------------------------------------------
-- updated_at ustunini avtomatik yangilovchi umumiy funksiya
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- 1. users — admin panelga kiruvchi foydalanuvchilar
--    Parol ochiq holda saqlanmaydi, faqat bcrypt xeshi saqlanadi.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'admin',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT users_email_lower_chk  CHECK (email = lower(email)),
  CONSTRAINT users_email_format_chk CHECK (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  CONSTRAINT users_role_chk         CHECK (role IN ('admin'))
);

-- ---------------------------------------------------------------------
-- 2. categories — mahsulot turkumlari
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        VARCHAR(80)  NOT NULL UNIQUE,
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  image_url   TEXT,
  sort_order  INTEGER      NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT categories_slug_chk CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

-- ---------------------------------------------------------------------
-- 3. products — mahsulotlar. Narxlar so'mda, butun son.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id BIGINT       NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  slug        VARCHAR(120) NOT NULL UNIQUE,
  name        VARCHAR(150) NOT NULL,
  description TEXT         NOT NULL DEFAULT '',
  image_url   TEXT,
  price       INTEGER      NOT NULL,
  old_price   INTEGER,
  stock       INTEGER      NOT NULL DEFAULT 0,
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT products_slug_chk      CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT products_price_chk     CHECK (price >= 0),
  CONSTRAINT products_old_price_chk CHECK (old_price IS NULL OR old_price > price),
  CONSTRAINT products_stock_chk     CHECK (stock >= 0)
);

CREATE INDEX IF NOT EXISTS products_category_idx      ON products (category_id);
CREATE INDEX IF NOT EXISTS products_active_created_idx ON products (is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS products_price_idx         ON products (price);

-- ---------------------------------------------------------------------
-- 4. orders — buyurtmalar (mijoz ro'yxatdan o'tmasdan buyurtma beradi)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_name VARCHAR(100) NOT NULL,
  phone         VARCHAR(13)  NOT NULL,
  address       VARCHAR(300) NOT NULL,
  note          VARCHAR(500),
  status        VARCHAR(20)  NOT NULL DEFAULT 'new',
  total         BIGINT       NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT orders_phone_chk  CHECK (phone ~ '^\+998[0-9]{9}$'),
  CONSTRAINT orders_status_chk CHECK (status IN ('new', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  CONSTRAINT orders_total_chk  CHECK (total >= 0)
);

CREATE INDEX IF NOT EXISTS orders_status_created_idx ON orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_created_idx        ON orders (created_at DESC);

-- ---------------------------------------------------------------------
-- 5. order_items — buyurtma tarkibi.
--    product_name va unit_price buyurtma paytidagi qiymat sifatida
--    saqlanadi: mahsulot keyin o'zgarsa ham buyurtma tarixi buzilmaydi.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id     BIGINT       NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   BIGINT       REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(150) NOT NULL,
  unit_price   INTEGER      NOT NULL,
  quantity     INTEGER      NOT NULL,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT order_items_unit_price_chk CHECK (unit_price >= 0),
  CONSTRAINT order_items_quantity_chk   CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS order_items_order_idx   ON order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_product_idx ON order_items (product_id);

-- ---------------------------------------------------------------------
-- updated_at triggerlari
-- ---------------------------------------------------------------------
CREATE OR REPLACE TRIGGER users_set_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER categories_set_updated_at
  BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER products_set_updated_at
  BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER orders_set_updated_at
  BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();
