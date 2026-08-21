import express from 'express';
import { createPaymentOrder, verifyPaymentSignature, getRazorpayKey } from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/key', getRazorpayKey);
router.post('/order', createPaymentOrder);
router.post('/verify', verifyPaymentSignature);

export default router;

