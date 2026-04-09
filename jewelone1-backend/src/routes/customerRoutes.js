const express = require('express');
const router  = express.Router();
const {
  getAllCustomers,
  getCustomerById,
  searchCustomers,
  getCustomerHistory,
  createCustomer,
  updateCustomer,
  deleteCustomer
} = require('../controllers/customerController');
const { protect } = require('../middleware/authMiddleware');

router.get('/search',       protect, searchCustomers);
router.get('/:id/history',  protect, getCustomerHistory);
router.get('/',             protect, getAllCustomers);
router.get('/:id',          protect, getCustomerById);
router.post('/',            protect, createCustomer);
router.put('/:id',          protect, updateCustomer);
router.delete('/:id',       protect, deleteCustomer);

module.exports = router;