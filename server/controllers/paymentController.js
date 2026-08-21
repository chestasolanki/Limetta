import Razorpay from 'razorpay';
import crypto from 'crypto';

// Helper to get active Razorpay SDK instance
const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID?.trim();
  const key_secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!key_id || !key_secret || key_id.startsWith('rzp_test_mock')) {
    return null;
  }
  try {
    return new Razorpay({ key_id, key_secret });
  } catch (err) {
    console.error('Razorpay SDK initialization error:', err.message);
    return null;
  }
};

// @desc    Create Razorpay order
// @route   POST /api/payment/order
// @access  Private
const createPaymentOrder = async (req, res) => {
  const { amount } = req.body;

  const amountInRupees = Number(amount);
  if (!amountInRupees || amountInRupees <= 0) {
    return res.status(400).json({ message: 'A valid payment amount is required' });
  }

  const options = {
    amount: Math.round(amountInRupees * 100), // convert to paise
    currency: 'INR',
    receipt: `receipt_${Date.now()}`
  };

  const razorpay = getRazorpayInstance();
  
  if (!razorpay) {
    return res.status(500).json({ message: 'Razorpay is not configured properly in server .env (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET required).' });
  }

  try {
    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (error) {
    console.error('Razorpay API order creation error details:', error?.error?.description || error?.message || error);
    res.status(502).json({ message: error?.error?.description || 'Unable to create Razorpay order' });
  }
};

// @desc    Verify payment signature
// @route   POST /api/payment/verify
// @access  Private
const verifyPaymentSignature = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ message: 'Missing payment signature details' });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    return res.status(500).json({ message: 'Razorpay secret is not configured in server .env' });
  }

  try {
    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const generated_signature = crypto
      .createHmac('sha256', keySecret)
      .update(text)
      .digest('hex');

    if (generated_signature === razorpay_signature) {
      res.json({ status: 'success', message: 'Payment verified successfully' });
    } else {
      res.status(400).json({ status: 'failure', message: 'Invalid payment signature' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Razorpay Public Key ID
// @route   GET /api/payment/key
// @access  Private
const getRazorpayKey = async (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  if (!keyId) {
    return res.status(500).json({ message: 'Razorpay key ID is not configured' });
  }

  res.json({ keyId });
};

export { createPaymentOrder, verifyPaymentSignature, getRazorpayKey };
