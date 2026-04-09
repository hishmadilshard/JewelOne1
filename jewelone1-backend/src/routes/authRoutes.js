const express = require('express');
const router  = express.Router();
const { login, register, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/login',    login);
router.post('/register', protect, register);  // only logged-in owner can create staff
router.get('/me',        protect, getMe);

module.exports = router;