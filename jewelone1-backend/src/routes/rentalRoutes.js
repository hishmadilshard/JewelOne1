const express = require('express');
const router  = express.Router();
const {
  getAllRentals,
  getActiveRentals,
  getOverdueRentals,
  getRentalById,
  createRental,
  returnRental,
  getRentalReport
} = require('../controllers/rentalController');
const { protect } = require('../middleware/authMiddleware');

router.get('/active',       protect, getActiveRentals);
router.get('/overdue',      protect, getOverdueRentals);
router.get('/report',       protect, getRentalReport);
router.get('/',             protect, getAllRentals);
router.get('/:id',          protect, getRentalById);
router.post('/',            protect, createRental);
router.put('/:id/return',   protect, returnRental);

module.exports = router;