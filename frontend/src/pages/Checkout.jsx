import React, { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { motion } from 'framer-motion';
import { CreditCard, Truck, ShieldCheck, ShoppingBag, Smartphone, Banknote } from 'lucide-react';

const Checkout = () => {
  const { 
    cart, 
    user, 
    createPendingOrder, 
    payPendingOrder, 
    processRazorpayPayment, 
    setRoute, 
    deliveryCharge,
    checkPincodeServiceability,
    calculateShippingRate,
    createDelhiveryShipment
  } = useContext(AppContext);

  // Address state (Defaults to user address details)
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [fullName, setFullName] = useState(user?.name || 'Chesta Solanki');
  const [address, setAddress] = useState(user?.address || 'B31, Green velly, HAPUR, UTTAR PRADESH, 245101, India');
  const [city, setCity] = useState('Hapur');
  const [state, setState] = useState('UTTAR PRADESH');
  const [postalCode, setPostalCode] = useState('245101');
  const [country] = useState('India');
  
  // Payment state: 'upi' | 'card' | 'cod'
  const [paymentMethod, setPaymentMethod] = useState('upi');

  // Delhivery Logistics Shipping Method: 'Delhivery Express' | 'Delhivery Surface'
  const [shippingMethod, setShippingMethod] = useState('Delhivery Express');

  // Delhivery Serviceability & Rate state
  const [serviceabilityInfo, setServiceabilityInfo] = useState({
    checked: true,
    deliverable: true,
    expectedDays: '2–4 days',
    city: 'Hapur',
    remarks: '✓ Delhivery Express Direct Delivery'
  });
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);

  // Auto-trigger Delhivery Pincode check & Rate Calculation
  React.useEffect(() => {
    if (postalCode && postalCode.trim().length === 6) {
      let isMounted = true;
      setIsCalculatingShipping(true);
      
      Promise.all([
        checkPincodeServiceability(postalCode.trim()),
        calculateShippingRate(
          postalCode.trim(), 
          1.5, 
          paymentMethod === 'cod' ? 'COD' : 'Prepaid', 
          shippingMethod
        )
      ]).then(([servRes, rateRes]) => {
        if (isMounted) {
          if (servRes) {
            setServiceabilityInfo({
              checked: true,
              deliverable: servRes.deliverable !== false,
              expectedDays: servRes.expectedDays || (shippingMethod === 'Delhivery Surface' ? '4–5 days' : '2–4 days'),
              city: servRes.city || city,
              remarks: servRes.remarks || (servRes.deliverable ? '✓ Delhivery Express Direct Delivery' : 'Pincode not deliverable')
            });
          }
          setIsCalculatingShipping(false);
        }
      }).catch(() => {
        if (isMounted) setIsCalculatingShipping(false);
      });

      return () => { isMounted = false; };
    }
  }, [postalCode, paymentMethod, shippingMethod]);

  // Calculate Delhivery Expected Delivery Date (EDD)
  const getExpectedDeliveryDate = (method) => {
    const days = method === 'Delhivery Surface' ? 5 : 3;
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  };

  const expectedEDDStr = getExpectedDeliveryDate(shippingMethod);

  // Submit states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Cart calculations
  const subtotal = cart.reduce((acc, item) => acc + (item.product?.price || 0) * (item.quantity || 1), 0);
  const shippingFee = Number(deliveryCharge || 80);
  const total = subtotal + shippingFee;

  // Unified Checkout submit handler with Delhivery AWB Shipment Creation
  const handlePlaceOrderSubmit = async (e) => {
    e?.preventDefault();
    setErrorMsg('');

    if (!fullName || !address) {
      setErrorMsg('Please verify your delivery address.');
      return;
    }

    if (serviceabilityInfo.checked && !serviceabilityInfo.deliverable) {
      setErrorMsg('Selected delivery pincode is not deliverable via Delhivery.');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Create order in database (Status = Pending) with Delhivery Logistics info
      const createdOrder = await createPendingOrder({
        fullName,
        address,
        city,
        state,
        postalCode,
        country,
        shippingCarrier: 'Delhivery Logistics',
        shippingMethod,
        expectedDeliveryDate: expectedEDDStr,
        shippingFee
      });

      const orderId = createdOrder?._id || createdOrder?.id;

      // 2. Create Delhivery Shipment and generate AWB in MongoDB
      if (orderId) {
        await createDelhiveryShipment(orderId).catch(err => {
          console.error('Non-blocking shipment creation warning:', err.message);
        });
      }

      // 3. Process Payment based on selection
      if (paymentMethod === 'cod') {
        await payPendingOrder(orderId, 'cod', total);
        setIsSubmitting(false);
      } else {
        const paymentResult = await processRazorpayPayment(
          orderId,
          total,
          paymentMethod,
          { fullName, address, city, state, postalCode, country }
        );

        if (paymentResult === false) {
          setErrorMsg('Payment was not completed. Your order is saved as pending with Delhivery shipment reserved, so you can retry from your profile.');
        }

        setIsSubmitting(false);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error executing checkout.');
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="container" style={{ padding: '8rem 0', textAlign: 'center', minHeight: '75vh' }}>
        <ShoppingBag size={48} strokeWidth={1} style={{ color: 'var(--accent-gold)', marginBottom: '1.5rem' }} />
        <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Your Cart is Empty</h2>
        <p style={{ color: 'var(--text-body)', marginBottom: '2.5rem' }}>
          Please add items to your cart before proceeding to checkout.
        </p>
        <button className="btn-primary" onClick={() => setRoute('catalog')}>
          Explore Shop
        </button>
      </div>
    );
  }

  return (
    <motion.div 
      className="container checkout-layout"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ minHeight: '80vh', padding: '2rem 0' }}
    >
      {/* Left Column: Address, Shipping & Payment Methods */}
      <div className="checkout-forms" style={{ flexGrow: 1 }}>
        
        {/* 1. Delivery Address Header Card */}
        <section style={{ backgroundColor: 'var(--bg-pure)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--text-heading)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>Delivering to {fullName}</span>
              </h3>
              <p style={{ margin: '0.4rem 0 0.2rem 0', fontSize: '0.85rem', color: 'var(--text-body)', lineHeight: '1.5' }}>
                {address}
              </p>
              <button 
                type="button" 
                style={{ background: 'none', border: 'none', color: '#0066c0', fontSize: '0.8rem', padding: 0, cursor: 'pointer', textDecoration: 'none' }}
                onClick={() => alert('Delivery instructions saved.')}
              >
                + Add delivery instructions
              </button>
            </div>

            <button 
              type="button"
              style={{ background: 'none', border: 'none', color: '#0066c0', fontSize: '0.85rem', fontWeight: '500', cursor: 'pointer', padding: '0.2rem 0.5rem' }}
              onClick={() => setIsEditingAddress(!isEditingAddress)}
            >
              {isEditingAddress ? 'Done' : 'Change delivery address'}
            </button>
          </div>

          {/* Inline Edit Delivery Address Form */}
          {isEditingAddress && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px dashed var(--border-color)', animation: 'fadeIn 0.3s ease' }}>
              <h4 style={{ fontSize: '0.9rem', marginBottom: '1rem', fontWeight: '600' }}>Edit Delivery Address</h4>
              <div className="form-group">
                <label style={{ fontSize: '0.75rem' }}>Full Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label style={{ fontSize: '0.75rem' }}>Street Address</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label style={{ fontSize: '0.75rem' }}>City</label>
                  <input type="text" className="form-control" value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.75rem' }}>State</label>
                  <input type="text" className="form-control" value={state} onChange={(e) => setState(e.target.value)} />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.75rem' }}>Postal Code</label>
                  <input type="text" className="form-control" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
                </div>
              </div>
              <button 
                type="button" 
                className="btn-secondary" 
                style={{ padding: '0.4rem 1rem', fontSize: '0.75rem' }}
                onClick={() => setIsEditingAddress(false)}
              >
                Save Delivery Address
              </button>
            </div>
          )}
        </section>

        {/* 2. Delhivery Logistics & Shipping Selection Section */}
        <section style={{ backgroundColor: 'var(--bg-pure)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--text-heading)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={20} style={{ color: 'var(--accent-gold-dark)' }} />
              <span>Delhivery Logistics Shipping Options</span>
            </h3>
            <span style={{ fontSize: '0.65rem', padding: '0.2rem 0.6rem', backgroundColor: '#E0E7FF', color: '#3730A3', fontWeight: 'bold', borderRadius: '3px' }}>
              DELHIVERY PARTNER
            </span>
          </div>

          {/* Expected Delivery Date Highlight Badge */}
          <div style={{ 
            backgroundColor: serviceabilityInfo.deliverable ? 'rgba(184, 151, 89, 0.08)' : '#FFF5F5', 
            border: serviceabilityInfo.deliverable ? '1px solid var(--accent-gold)' : '1px solid #FEB2B2', 
            padding: '1rem 1.2rem', 
            borderRadius: '6px', 
            marginBottom: '1.2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <ShieldCheck size={22} style={{ color: serviceabilityInfo.deliverable ? '#2e7d32' : '#C53030' }} />
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', display: 'block', fontWeight: '600' }}>
                  Expected Delivery ({serviceabilityInfo.expectedDays})
                </span>
                <strong style={{ fontSize: '1rem', color: serviceabilityInfo.deliverable ? 'var(--text-heading)' : '#C53030' }}>
                  {serviceabilityInfo.deliverable ? expectedEDDStr : 'Pincode Not Deliverable'}
                </strong>
              </div>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--accent-gold-dark)', fontWeight: '700' }}>
              {isCalculatingShipping ? 'Calculating rate...' : `₹${shippingFee}`}
            </span>
          </div>

          {/* Shipping Options Selector */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {/* Option A: Delhivery Express */}
            <div
              onClick={() => setShippingMethod('Delhivery Express')}
              style={{
                padding: '1rem',
                border: shippingMethod === 'Delhivery Express' ? '2px solid var(--accent-gold)' : '1px solid var(--border-color)',
                borderRadius: '6px',
                cursor: 'pointer',
                backgroundColor: shippingMethod === 'Delhivery Express' ? 'rgba(184, 151, 89, 0.04)' : 'transparent',
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <input type="radio" checked={shippingMethod === 'Delhivery Express'} readOnly style={{ accentColor: 'var(--accent-gold)' }} />
                  <strong style={{ fontSize: '0.9rem', color: 'var(--text-heading)' }}>✓ Delhivery Express</strong>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-heading)' }}>₹{paymentMethod === 'cod' ? 120 : 80}</span>
              </div>
              <p style={{ margin: '0 0 0 1.6rem', fontSize: '0.75rem', color: 'var(--text-body)', lineHeight: '1.4' }}>
                Air Priority • Expected delivery: 2–4 days
              </p>
            </div>

            {/* Option B: Delhivery Surface */}
            <div
              onClick={() => setShippingMethod('Delhivery Surface')}
              style={{
                padding: '1rem',
                border: shippingMethod === 'Delhivery Surface' ? '2px solid var(--accent-gold)' : '1px solid var(--border-color)',
                borderRadius: '6px',
                cursor: 'pointer',
                backgroundColor: shippingMethod === 'Delhivery Surface' ? 'rgba(184, 151, 89, 0.04)' : 'transparent',
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <input type="radio" checked={shippingMethod === 'Delhivery Surface'} readOnly style={{ accentColor: 'var(--accent-gold)' }} />
                  <strong style={{ fontSize: '0.9rem', color: 'var(--text-heading)' }}>Delhivery Surface</strong>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-heading)' }}>₹{paymentMethod === 'cod' ? 100 : 60}</span>
              </div>
              <p style={{ margin: '0 0 0 1.6rem', fontSize: '0.75rem', color: 'var(--text-body)', lineHeight: '1.4' }}>
                Ground Cargo • Expected delivery: 4–5 days
              </p>
            </div>
          </div>
        </section>

        {/* 2. Payment Method Selection Section */}
        <section style={{ backgroundColor: 'var(--bg-pure)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '1.8rem' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: '600', marginBottom: '0.4rem', color: 'var(--text-heading)' }}>
            Select Payment Method
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Choose your preferred secure payment method below:
          </p>

          {/* Payment Options Stack */}
          <div style={{ border: '1px solid var(--border-color)', borderRadius: '6px', overflow: 'hidden' }}>

            {/* Option 1: UPI Payment (Razorpay) */}
            <div 
              onClick={() => setPaymentMethod('upi')}
              style={{
                padding: '1.2rem 1.5rem',
                borderBottom: '1px solid var(--border-color)',
                cursor: 'pointer',
                backgroundColor: paymentMethod === 'upi' ? 'rgba(184, 151, 89, 0.06)' : 'transparent',
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <input type="radio" checked={paymentMethod === 'upi'} readOnly style={{ accentColor: 'var(--accent-gold)' }} />
                  <Smartphone size={20} style={{ color: 'var(--accent-gold-dark)' }} />
                  <div>
                    <strong style={{ fontSize: '0.95rem', color: 'var(--text-heading)', display: 'block' }}>
                      UPI Payment (GPay / PhonePe / Paytm / BHIM)
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Instant & Zero Fee • Unified Payments Interface via Razorpay
                    </span>
                  </div>
                </div>
                <span style={{ fontSize: '0.65rem', padding: '0.2rem 0.6rem', backgroundColor: 'var(--accent-gold-dark)', color: '#FFF', fontWeight: 'bold', borderRadius: '3px', letterSpacing: '0.05em' }}>
                  RAZORPAY
                </span>
              </div>
            </div>

            {/* Option 2: Credit or Debit Card (Razorpay) */}
            <div 
              onClick={() => setPaymentMethod('card')}
              style={{
                padding: '1.2rem 1.5rem',
                borderBottom: '1px solid var(--border-color)',
                cursor: 'pointer',
                backgroundColor: paymentMethod === 'card' ? 'rgba(184, 151, 89, 0.06)' : 'transparent',
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <input type="radio" checked={paymentMethod === 'card'} readOnly style={{ accentColor: 'var(--accent-gold)' }} />
                  <CreditCard size={20} style={{ color: 'var(--accent-gold-dark)' }} />
                  <div>
                    <strong style={{ fontSize: '0.95rem', color: 'var(--text-heading)', display: 'block' }}>
                      Credit or Debit Card
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Visa, Mastercard, RuPay, Maestro & American Express via Razorpay
                    </span>
                  </div>
                </div>
                <span style={{ fontSize: '0.65rem', padding: '0.2rem 0.6rem', backgroundColor: 'var(--accent-gold-dark)', color: '#FFF', fontWeight: 'bold', borderRadius: '3px', letterSpacing: '0.05em' }}>
                  RAZORPAY
                </span>
              </div>
            </div>

            {/* Option 3: Cash on Delivery / Pay on Delivery */}
            <div 
              onClick={() => setPaymentMethod('cod')}
              style={{
                padding: '1.2rem 1.5rem',
                cursor: 'pointer',
                backgroundColor: paymentMethod === 'cod' ? 'rgba(184, 151, 89, 0.06)' : 'transparent',
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <input type="radio" checked={paymentMethod === 'cod'} readOnly style={{ accentColor: 'var(--accent-gold)' }} />
                  <Banknote size={20} style={{ color: 'var(--accent-gold-dark)' }} />
                  <div>
                    <strong style={{ fontSize: '0.95rem', color: 'var(--text-heading)', display: 'block' }}>
                      Cash on Delivery (COD)
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Pay cash or scan UPI QR upon doorstep delivery
                    </span>
                  </div>
                </div>
                <span style={{ fontSize: '0.65rem', padding: '0.2rem 0.6rem', border: '1px solid var(--border-color)', color: 'var(--text-body)', fontWeight: '500', borderRadius: '3px' }}>
                  DOORSTEP
                </span>
              </div>
            </div>

          </div>

          {/* Secure Payment Footer Note */}
          <div style={{ marginTop: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <ShieldCheck size={16} style={{ color: '#2e7d32' }} />
            <span>256-Bit Bank Grade SSL Encrypted & PCI-DSS Compliant Payment System</span>
          </div>
        </section>

        {errorMsg && (
          <p style={{ color: '#B83B3B', fontSize: '0.85rem', marginTop: '1.5rem' }}>{errorMsg}</p>
        )}
      </div>

      {/* Right Column: Order Summary Sidebar */}
      <div className="checkout-summary-pane" style={{ width: '320px', flexShrink: 0 }}>
        <button 
          type="button" 
          className="btn-primary"
          style={{ 
            width: '100%', 
            padding: '1rem', 
            fontSize: '0.9rem', 
            marginBottom: '1.5rem', 
            backgroundColor: paymentMethod === 'cod' ? '#FFD814' : 'var(--accent-gold)', 
            color: paymentMethod === 'cod' ? '#0F1111' : '#FFFFFF', 
            border: paymentMethod === 'cod' ? '1px solid #FCD200' : 'none', 
            fontWeight: '600',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
          onClick={handlePlaceOrderSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting 
            ? "Processing Order..." 
            : paymentMethod === 'cod' 
            ? "PLACE COD ORDER"
            : paymentMethod === 'card'
            ? "PAY VIA RAZORPAY CARD"
            : "PAY VIA RAZORPAY UPI"
          }
        </button>


        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.2rem', fontSize: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
            <span>Items:</span>
            <span>₹{subtotal.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
            <span>Delivery:</span>
            <span>₹{shippingFee.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: '700', color: '#B12704', borderTop: '1px solid var(--border-color)', paddingTop: '0.8rem', marginTop: '0.8rem' }}>
            <span>Order Total:</span>
            <span>₹{total.toLocaleString()}</span>
          </div>
        </div>

        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: '1.4', marginTop: '1.5rem' }}>
          By placing your order, you agree to Limetta's privacy notice and conditions of use.
        </p>
      </div>

    </motion.div>
  );
};

export default Checkout;
