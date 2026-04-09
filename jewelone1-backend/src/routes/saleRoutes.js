const express = require('express');
const router  = express.Router();
const {
  getAllSales, getSaleById, createSale,
  getInvoice, getReceipt,
  getDailySalesReport, getMonthlySalesReport,
} = require('../controllers/saleController');
const { protect } = require('../middleware/authMiddleware');

router.get('/report/daily',   protect, getDailySalesReport);
router.get('/report/monthly', protect, getMonthlySalesReport);
router.get('/',               protect, getAllSales);
router.get('/:id',            protect, getSaleById);
router.get('/:id/invoice',    protect, getInvoice);
router.get('/:id/receipt',    protect, getReceipt);
router.post('/',              protect, createSale);

module.exports = router;