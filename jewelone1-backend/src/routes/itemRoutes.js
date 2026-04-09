const express  = require('express');
const router   = express.Router();
const upload   = require('../config/upload');
const {
  getAllItems, getItemById, getItemByBarcode,
  createItem, updateItem, deleteItem,
  getBarcodeLabel, getLowStockItems, getCategories,
} = require('../controllers/itemController');
const { protect } = require('../middleware/authMiddleware');

router.get('/low-stock',              protect, getLowStockItems);
router.get('/categories',             protect, getCategories);
router.get('/barcode/:barcode',       protect, getItemByBarcode);
router.get('/:id/barcode-label',      protect, getBarcodeLabel);
router.get('/',                       protect, getAllItems);
router.get('/:id',                    protect, getItemById);
router.post('/',    protect, upload.single('image'), createItem);
router.put('/:id',  protect, upload.single('image'), updateItem);
router.delete('/:id',                 protect, deleteItem);

module.exports = router;