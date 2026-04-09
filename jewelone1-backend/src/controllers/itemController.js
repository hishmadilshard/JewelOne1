const db   = require('../config/db');
const bwip = require('bwip-js');
const path = require('path');
const fs   = require('fs');

// ── Generate barcode image as base64 ──────────────────────
const generateBarcodeBase64 = (code) => {
  return new Promise((resolve, reject) => {
    bwip.toBuffer({
      bcid:        'code128',
      text:        code,
      scale:       3,
      height:      12,
      includetext: true,
      textxalign:  'center',
      textsize:    10,
    }, (err, png) => {
      if (err) reject(err);
      else resolve(`data:image/png;base64,${png.toString('base64')}`);
    });
  });
};

// ── Auto-generate barcode value for item ──────────────────
const generateBarcodeValue = (item_id) => {
  return `JW${String(item_id).padStart(6, '0')}`;
};

// ── GET /api/items ─────────────────────────────────────────
const getAllItems = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT i.*, c.category_name
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      ORDER BY i.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ── GET /api/items/:id ─────────────────────────────────────
const getItemById = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT i.*, c.category_name
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      WHERE i.item_id = ?
    `, [req.params.id]);

    if (rows.length === 0)
      return res.status(404).json({ message: 'Item not found' });

    const item = rows[0];

    // Attach barcode image
    if (item.barcode) {
      try { item.barcode_img = await generateBarcodeBase64(item.barcode); }
      catch { item.barcode_img = null; }
    }

    res.json(item);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ── GET /api/items/barcode/:barcode ───────────────────────
const getItemByBarcode = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT i.*, c.category_name
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      WHERE i.barcode = ?
    `, [req.params.barcode]);

    if (rows.length === 0)
      return res.status(404).json({ message: 'Item not found' });

    const item = rows[0];
    try { item.barcode_img = await generateBarcodeBase64(item.barcode); }
    catch { item.barcode_img = null; }

    res.json(item);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ── POST /api/items ────────────────────────────────────────
const createItem = async (req, res) => {
  const {
    category_id, item_name, description,
    rental_price, selling_price, quantity, low_stock_alert,
  } = req.body;

  if (!category_id || !item_name)
    return res.status(400).json({ message: 'Category and item name are required' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Get image URL if uploaded
    const image_url = req.file
      ? `/uploads/items/${req.file.filename}`
      : null;

    // Insert item first (no barcode yet)
    const [result] = await conn.query(`
      INSERT INTO items
        (category_id, item_name, description,
         rental_price, selling_price, quantity,
         image_url, low_stock_alert)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      category_id, item_name, description || null,
      rental_price || 0, selling_price || 0,
      quantity || 0, image_url,
      low_stock_alert || 2,
    ]);

    const item_id = result.insertId;

    // Auto-generate barcode using item_id
    const barcode = generateBarcodeValue(item_id);
    await conn.query(
      `UPDATE items SET barcode = ? WHERE item_id = ?`,
      [barcode, item_id]
    );

    // Generate barcode image
    let barcode_img = null;
    try { barcode_img = await generateBarcodeBase64(barcode); }
    catch {}

    await conn.commit();

    res.status(201).json({
      message:     'Item created successfully',
      item_id,
      barcode,
      barcode_img,
      image_url,
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    conn.release();
  }
};

// ── PUT /api/items/:id ─────────────────────────────────────
const updateItem = async (req, res) => {
  const {
    category_id, item_name, description,
    rental_price, selling_price, quantity,
    status, low_stock_alert,
  } = req.body;

  try {
    const [existing] = await db.query(
      'SELECT * FROM items WHERE item_id = ?', [req.params.id]
    );
    if (existing.length === 0)
      return res.status(404).json({ message: 'Item not found' });

    // Use new image if uploaded, else keep old
    const image_url = req.file
      ? `/uploads/items/${req.file.filename}`
      : existing[0].image_url;

    await db.query(`
      UPDATE items SET
        category_id     = COALESCE(?, category_id),
        item_name       = COALESCE(?, item_name),
        description     = COALESCE(?, description),
        rental_price    = COALESCE(?, rental_price),
        selling_price   = COALESCE(?, selling_price),
        quantity        = COALESCE(?, quantity),
        image_url       = ?,
        status          = COALESCE(?, status),
        low_stock_alert = COALESCE(?, low_stock_alert)
      WHERE item_id = ?
    `, [
      category_id, item_name, description,
      rental_price, selling_price, quantity,
      image_url, status, low_stock_alert,
      req.params.id,
    ]);

    res.json({ message: 'Item updated successfully', image_url });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ── DELETE /api/items/:id ──────────────────────────────────
const deleteItem = async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT * FROM items WHERE item_id = ?', [req.params.id]
    );
    if (existing.length === 0)
      return res.status(404).json({ message: 'Item not found' });

    // Delete image file if exists
    if (existing[0].image_url) {
      const filePath = path.join(__dirname, '../../', existing[0].image_url);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await db.query('DELETE FROM items WHERE item_id = ?', [req.params.id]);
    res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ── GET /api/items/:id/barcode-label ──────────────────────
const getBarcodeLabel = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT i.*, c.category_name
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      WHERE i.item_id = ?
    `, [req.params.id]);

    if (rows.length === 0)
      return res.status(404).json({ message: 'Item not found' });

    const item = rows[0];

    // Generate barcode if missing
    if (!item.barcode) {
      item.barcode = generateBarcodeValue(item.item_id);
      await db.query(
        `UPDATE items SET barcode = ? WHERE item_id = ?`,
        [item.barcode, item.item_id]
      );
    }

    try { item.barcode_img = await generateBarcodeBase64(item.barcode); }
    catch { item.barcode_img = null; }

    res.json(item);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ── GET /api/items/low-stock ───────────────────────────────
const getLowStockItems = async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT * FROM view_low_stock`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// ── GET /api/items/categories ─────────────────────────────
const getCategories = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM categories ORDER BY category_name'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = {
  getAllItems, getItemById, getItemByBarcode,
  createItem, updateItem, deleteItem,
  getBarcodeLabel, getLowStockItems, getCategories,
};