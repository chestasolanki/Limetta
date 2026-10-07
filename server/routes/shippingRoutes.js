import express from 'express';
import { 
  checkServiceability, 
  calculateRate, 
  createShipment, 
  trackShipment, 
  schedulePickup, 
  getShippingLabel,
  updateNDR 
} from '../controllers/shippingController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes for checkout estimation and package tracking
router.post('/check-serviceability', checkServiceability);
router.post('/calculate-rate', calculateRate);
router.get('/track/:awb', trackShipment);
router.get('/label/:awb', getShippingLabel);

// Protected routes for shipment creation & pickup request
router.post('/create-shipment', createShipment);
router.post('/pickup', protect, schedulePickup);
router.post('/ndr', protect, admin, updateNDR);

export default router;
