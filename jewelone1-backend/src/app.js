const express        = require('express');
const cors           = require('cors');
require('dotenv').config();

const authRoutes      = require('./routes/authRoutes');
const itemRoutes      = require('./routes/itemRoutes');
const customerRoutes  = require('./routes/customerRoutes');
const saleRoutes      = require('./routes/saleRoutes');
const rentalRoutes    = require('./routes/rentalRoutes');
const smsRoutes       = require('./routes/smsRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();

app.use(cors());
app.use(express.json());

const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/auth',      authRoutes);
app.use('/api/items',     itemRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/sales',     saleRoutes);
app.use('/api/rentals',   rentalRoutes);
app.use('/api/sms',       smsRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/', (req, res) => {
  res.json({ message: '💎 JewelOne1 API is running!' });
});

module.exports = app;