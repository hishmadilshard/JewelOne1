const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../config/db');
require('dotenv').config();

// POST /api/auth/login
const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ message: 'Username and password required' });

  try {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE username = ? AND is_active = 1', [username]
    );

    if (rows.length === 0)
      return res.status(401).json({ message: 'Invalid username or password' });

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch)
      return res.status(401).json({ message: 'Invalid username or password' });

    // Update last login
    await db.query('UPDATE users SET last_login = NOW() WHERE user_id = ?', [user.user_id]);

    const token = jwt.sign(
      { user_id: user.user_id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        user_id:   user.user_id,
        username:  user.username,
        full_name: user.full_name,
        role:      user.role
      }
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/auth/register (owner only - create new staff)
const register = async (req, res) => {
  const { username, password, full_name, email, phone, role } = req.body;

  if (!username || !password || !full_name)
    return res.status(400).json({ message: 'Username, password and full name required' });

  try {
    const [existing] = await db.query(
      'SELECT user_id FROM users WHERE username = ?', [username]
    );

    if (existing.length > 0)
      return res.status(409).json({ message: 'Username already exists' });

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    await db.query(
      `INSERT INTO users (username, password_hash, full_name, email, phone, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, password_hash, full_name, email || null, phone || null, role || 'staff']
    );

    res.status(201).json({ message: 'User created successfully' });

  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT user_id, username, full_name, email, phone, role, last_login FROM users WHERE user_id = ?',
      [req.user.user_id]
    );
    if (rows.length === 0)
      return res.status(404).json({ message: 'User not found' });

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { login, register, getMe };