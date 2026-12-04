const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Uses Railway's MYSQL_URL in production, or falls back to local XAMPP/MySQL
const pool = process.env.MYSQL_URL
  ? mysql.createPool(process.env.MYSQL_URL)
  : mysql.createPool({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'inventory_db',
    });

// Automatically create the table on Railway if it doesn't exist yet
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      sku VARCHAR(50) NOT NULL UNIQUE,
      price DECIMAL(10, 2) NOT NULL,
      quantity INT NOT NULL DEFAULT 0,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('Database table ready.');
}

initDb().catch((err) => console.error('DB init error:', err));

// GET all products
app.get('/api/products', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create product
app.post('/api/products', async (req, res) => {
  const { name, sku, price, quantity, description } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO products (name, sku, price, quantity, description) VALUES (?, ?, ?, ?, ?)',
      [name, sku, price, quantity, description || '']
    );
    res.status(201).json({
      id: result.insertId,
      name,
      sku,
      price,
      quantity,
      description: description || '',
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update product
app.put('/api/products/:id', async (req, res) => {
  const { name, sku, price, quantity, description } = req.body;
  try {
    const [result] = await pool.query(
      'UPDATE products SET name = ?, sku = ?, price = ?, quantity = ?, description = ? WHERE id = ?',
      [name, sku, price, quantity, description || '', req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product updated' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE product
app.delete('/api/products/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`REST API running on port ${PORT}`);
});