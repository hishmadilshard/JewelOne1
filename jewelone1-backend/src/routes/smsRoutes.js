const express = require('express');
const router  = express.Router();
const {
  sendManualSMS,
  sendOverdueAlerts,
  getSMSLogs
} = require('../controllers/smsController');
const { protect } = require('../middleware/authMiddleware');

router.post('/send',    protect, sendManualSMS);
router.post('/overdue', protect, sendOverdueAlerts);
router.get('/logs',     protect, getSMSLogs);

module.exports = router;