const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '', // Add your MySQL password here
  database: 'inventory_db',
});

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

app.listen(3000, () => {
  console.log('REST API running on http://localhost:3000');
});