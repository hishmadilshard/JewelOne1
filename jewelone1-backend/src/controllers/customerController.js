const db = require('../config/db');

// GET /api/customers - Get all customers
const getAllCustomers = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        c.*,
        COUNT(r.rental_id) AS total_rentals,
        SUM(CASE WHEN r.status = 'active' THEN 1 ELSE 0 END) AS active_rentals
      FROM customers c
      LEFT JOIN rentals r ON c.customer_id = r.customer_id
      GROUP BY c.customer_id
      ORDER BY c.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/customers/:id - Get single customer
const getCustomerById = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM customers WHERE customer_id = ?',
      [req.params.id]
    );

    if (rows.length === 0)
      return res.status(404).json({ message: 'Customer not found' });

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/customers/search?q= - Search customers
const searchCustomers = async (req, res) => {
  const { q } = req.query;

  if (!q)
    return res.status(400).json({ message: 'Search query required' });

  try {
    const [rows] = await db.query(`
      SELECT * FROM customers
      WHERE full_name LIKE ?
        OR phone      LIKE ?
        OR nic        LIKE ?
      ORDER BY full_name ASC
    `, [`%${q}%`, `%${q}%`, `%${q}%`]);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/customers/:id/history - Get customer rental history
const getCustomerHistory = async (req, res) => {
  try {
    const [customer] = await db.query(
      'SELECT * FROM customers WHERE customer_id = ?',
      [req.params.id]
    );

    if (customer.length === 0)
      return res.status(404).json({ message: 'Customer not found' });

    const [rentals] = await db.query(`
      SELECT 
        r.rental_id,
        r.rental_no,
        r.rent_date,
        r.due_date,
        r.return_date,
        r.rental_fee,
        r.deposit_amount,
        r.late_fee,
        r.total_amount,
        r.status,
        GROUP_CONCAT(i.item_name SEPARATOR ', ') AS items_rented
      FROM rentals r
      LEFT JOIN rental_items ri ON r.rental_id = ri.rental_id
      LEFT JOIN items i ON ri.item_id = i.item_id
      WHERE r.customer_id = ?
      GROUP BY r.rental_id
      ORDER BY r.rent_date DESC
    `, [req.params.id]);

    const [sales] = await db.query(`
      SELECT 
        s.sale_id,
        s.invoice_no,
        s.sale_date,
        s.total_amount,
        s.discount,
        s.payment_method,
        GROUP_CONCAT(i.item_name SEPARATOR ', ') AS items_bought
      FROM sales s
      LEFT JOIN sale_items si ON s.sale_id = si.sale_id
      LEFT JOIN items i ON si.item_id = i.item_id
      WHERE s.customer_id = ?
      GROUP BY s.sale_id
      ORDER BY s.sale_date DESC
    `, [req.params.id]);

    res.json({
      customer: customer[0],
      rentals,
      sales
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/customers - Add new customer
const createCustomer = async (req, res) => {
  const { full_name, phone, address, nic, email, notes } = req.body;

  if (!full_name || !phone)
    return res.status(400).json({ message: 'Full name and phone are required' });

  try {
    // Check duplicate phone
    const [existing] = await db.query(
      'SELECT customer_id FROM customers WHERE phone = ?', [phone]
    );
    if (existing.length > 0)
      return res.status(409).json({ message: 'Customer with this phone already exists' });

    const [result] = await db.query(`
      INSERT INTO customers (full_name, phone, address, nic, email, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      full_name,
      phone,
      address || null,
      nic     || null,
      email   || null,
      notes   || null
    ]);

    res.status(201).json({
      message:     'Customer created successfully',
      customer_id: result.insertId
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/customers/:id - Update customer
const updateCustomer = async (req, res) => {
  const { full_name, phone, address, nic, email, notes } = req.body;

  try {
    const [existing] = await db.query(
      'SELECT customer_id FROM customers WHERE customer_id = ?',
      [req.params.id]
    );
    if (existing.length === 0)
      return res.status(404).json({ message: 'Customer not found' });

    await db.query(`
      UPDATE customers SET
        full_name = COALESCE(?, full_name),
        phone     = COALESCE(?, phone),
        address   = COALESCE(?, address),
        nic       = COALESCE(?, nic),
        email     = COALESCE(?, email),
        notes     = COALESCE(?, notes)
      WHERE customer_id = ?
    `, [
      full_name, phone, address,
      nic, email, notes,
      req.params.id
    ]);

    res.json({ message: 'Customer updated successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// DELETE /api/customers/:id - Delete customer
const deleteCustomer = async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT customer_id FROM customers WHERE customer_id = ?',
      [req.params.id]
    );
    if (existing.length === 0)
      return res.status(404).json({ message: 'Customer not found' });

    // Check if customer has active rentals
    const [activeRentals] = await db.query(
      `SELECT rental_id FROM rentals 
       WHERE customer_id = ? AND status = 'active'`,
      [req.params.id]
    );
    if (activeRentals.length > 0)
      return res.status(400).json({
        message: 'Cannot delete customer with active rentals'
      });

    await db.query(
      'DELETE FROM customers WHERE customer_id = ?',
      [req.params.id]
    );
    res.json({ message: 'Customer deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = {
  getAllCustomers,
  getCustomerById,
  searchCustomers,
  getCustomerHistory,
  createCustomer,
  updateCustomer,
  deleteCustomer
};