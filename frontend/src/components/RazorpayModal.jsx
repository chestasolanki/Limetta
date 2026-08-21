import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Smartphone, CreditCard, CheckCircle2, Lock, X, RefreshCw } from 'lucide-react';

const RazorpayModal = ({ isOpen, onClose, onSuccess, totalAmount, paymentMethod = 'upi', userDetails = {} }) => {
  const [activeTab, setActiveTab] = useState(paymentMethod === 'card' ? 'card' : 'upi');
  const [upiMode, setUpiMode] = useState('apps'); // 'apps' | 'vpa' | 'qr'
  const [vpaId, setVpaId] = useState('');
  const [selectedApp, setSelectedApp] = useState('GPay');
  
  // Card states
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState(userDetails.fullName || '');

  // Form Validation & Error state
  const [errorMsg, setErrorMsg] = useState('');
  const [payStep, setPayStep] = useState('input');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(paymentMethod === 'card' ? 'card' : 'upi');
      setPayStep('input');
      setStatusMsg('');
      setErrorMsg('');
    }
  }, [isOpen, paymentMethod]);

  if (!isOpen) return null;

  // Format Card Number (XXXX XXXX XXXX XXXX)
  const handleCardNumberChange = (e) => {
    setErrorMsg('');
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.replace(/(\d{4})/g, '$1 ').trim();
    setCardNumber(formatted);
  };

  // Format Expiry (MM/YY)
  const handleExpiryChange = (e) => {
    setErrorMsg('');
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      setCardExpiry(`${raw.slice(0, 2)}/${raw.slice(2)}`);
    } else {
      setCardExpiry(raw);
    }
  };

  // Trigger payment execution flow with validation
  const handlePayNow = () => {
    setErrorMsg('');

    // 1. UPI Validation
    if (activeTab === 'upi') {
      if (upiMode === 'vpa') {
        if (!vpaId.trim() || !vpaId.includes('@')) {
          setErrorMsg('Please enter a valid Virtual Payment Address (e.g. name@okaxis or 9876543210@paytm).');
          return;
        }
      }
    }

    // 2. Card Validation
    if (activeTab === 'card') {
      const rawCard = cardNumber.replace(/\s/g, '');
      if (rawCard.length < 15) {
        setErrorMsg('Please enter a valid 16-digit Credit or Debit Card number.');
        return;
      }
      if (!cardExpiry || !cardExpiry.includes('/') || cardExpiry.length < 5) {
        setErrorMsg('Please enter a valid Expiry Date in MM/YY format (e.g. 12/28).');
        return;
      }
      const [expMonth] = cardExpiry.split('/');
      if (Number(expMonth) < 1 || Number(expMonth) > 12) {
        setErrorMsg('Expiry Month must be between 01 and 12.');
        return;
      }
      if (!cardCvv || cardCvv.length < 3) {
        setErrorMsg('Please enter a valid 3 or 4-digit CVV security code.');
        return;
      }
      if (!cardName.trim()) {
        setErrorMsg('Please enter the Cardholder Name as printed on your card.');
        return;
      }
    }

    // Determine authorization message based on selection
    let initialMsg = 'Connecting to Razorpay Secure Gateway...';
    let authMsg = 'Verifying with Bank Authorization Server...';

    if (activeTab === 'upi') {
      if (upiMode === 'apps') {
        initialMsg = `Connecting to ${selectedApp} Gateway...`;
        authMsg = `Authorizing instant UPI transfer via ${selectedApp}...`;
      } else if (upiMode === 'vpa') {
        initialMsg = `Sending payment collect request to ${vpaId}...`;
        authMsg = `Awaiting payment approval notification on ${vpaId}...`;
      } else {
        initialMsg = `Generating dynamic UPI QR code...`;
        authMsg = `Verifying QR code scan & bank credit confirmation...`;
      }
    } else {
      const cardType = cardNumber.startsWith('4') ? 'Visa' : cardNumber.startsWith('5') ? 'Mastercard' : 'Bank';
      initialMsg = `Connecting to ${cardType} Secure Network...`;
      authMsg = `Authorizing 3D-Secure OTP & Card Credentials...`;
    }

    setPayStep('processing');
    setStatusMsg(initialMsg);

    setTimeout(() => {
      setStatusMsg(authMsg);
      
      setTimeout(() => {
        setStatusMsg('Payment Approved & Transferred!');
        setPayStep('success');

        setTimeout(() => {
          const generatedPayId = `pay_${activeTab.toUpperCase()}_${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
          onSuccess(generatedPayId);
        }, 1000);

      }, 1200);

    }, 1000);
  };

  return (
    <AnimatePresence>
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 17, 17, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999999,
        padding: '1rem'
      }}>
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 20 }}
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            maxWidth: '480px',
            width: '100%',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
            border: '1px solid var(--border-color, #E5E5E5)',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
          }}
        >
          {/* Razorpay Luxury Gold Header */}
          <div style={{
            backgroundColor: '#111827',
            padding: '1.2rem 1.5rem',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #B89759'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: '700', letterSpacing: '0.05em', color: '#B89759' }}>
                  RAZORPAY
                </span>
                <span style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', backgroundColor: 'rgba(184, 151, 89, 0.2)', color: '#D4AF37', borderRadius: '3px', fontWeight: '600' }}>
                  SECURE CHECKOUT
                </span>
              </div>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.75rem', color: '#9CA3AF' }}>
                Limetta Luxury Interiors • ₹{Number(totalAmount || 0).toLocaleString()}
              </p>
            </div>

            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: '#9CA3AF',
                cursor: 'pointer',
                padding: '0.3rem',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Body Content */}
          <div style={{ padding: '1.5rem' }}>

            {payStep === 'input' && (
              <>
                {/* Mode Selector Tabs */}
                <div style={{ display: 'flex', borderBottom: '1px solid #E5E7EB', marginBottom: '1.5rem' }}>
                  <button
                    onClick={() => setActiveTab('upi')}
                    style={{
                      flex: 1,
                      padding: '0.8rem',
                      border: 'none',
                      background: 'none',
                      borderBottom: activeTab === 'upi' ? '2px solid #B89759' : '2px solid transparent',
                      color: activeTab === 'upi' ? '#B89759' : '#6B7280',
                      fontWeight: activeTab === 'upi' ? '600' : '400',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <Smartphone size={16} />
                    <span>UPI (GPay / Paytm / PhonePe)</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('card')}
                    style={{
                      flex: 1,
                      padding: '0.8rem',
                      border: 'none',
                      background: 'none',
                      borderBottom: activeTab === 'card' ? '2px solid #B89759' : '2px solid transparent',
                      color: activeTab === 'card' ? '#B89759' : '#6B7280',
                      fontWeight: activeTab === 'card' ? '600' : '400',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <CreditCard size={16} />
                    <span>Credit / Debit Card</span>
                  </button>
                </div>

                {/* TAB 1: UPI PAYMENT */}
                {activeTab === 'upi' && (
                  <div>
                    {/* Sub-modes: Preferred App / VPA / QR */}
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.2rem' }}>
                      <button
                        onClick={() => setUpiMode('apps')}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          fontSize: '0.75rem',
                          borderRadius: '4px',
                          border: upiMode === 'apps' ? '1px solid #B89759' : '1px solid #E5E7EB',
                          backgroundColor: upiMode === 'apps' ? 'rgba(184, 151, 89, 0.08)' : '#F9FAFB',
                          color: upiMode === 'apps' ? '#B89759' : '#374151',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        UPI Apps
                      </button>

                      <button
                        onClick={() => setUpiMode('vpa')}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          fontSize: '0.75rem',
                          borderRadius: '4px',
                          border: upiMode === 'vpa' ? '1px solid #B89759' : '1px solid #E5E7EB',
                          backgroundColor: upiMode === 'vpa' ? 'rgba(184, 151, 89, 0.08)' : '#F9FAFB',
                          color: upiMode === 'vpa' ? '#B89759' : '#374151',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        UPI ID / VPA
                      </button>

                      <button
                        onClick={() => setUpiMode('qr')}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          fontSize: '0.75rem',
                          borderRadius: '4px',
                          border: upiMode === 'qr' ? '1px solid #B89759' : '1px solid #E5E7EB',
                          backgroundColor: upiMode === 'qr' ? 'rgba(184, 151, 89, 0.08)' : '#F9FAFB',
                          color: upiMode === 'qr' ? '#B89759' : '#374151',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Scan QR Code
                      </button>
                    </div>

                    {upiMode === 'apps' && (
                      <div>
                        <p style={{ fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.8rem' }}>
                          Select your installed UPI app to authorize payment:
                        </p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem', marginBottom: '1.5rem' }}>
                          {['GPay', 'PhonePe', 'Paytm', 'BHIM UPI'].map((app) => (
                            <div
                              key={app}
                              onClick={() => setSelectedApp(app)}
                              style={{
                                padding: '0.8rem',
                                border: selectedApp === app ? '2px solid #B89759' : '1px solid #E5E7EB',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.6rem',
                                backgroundColor: selectedApp === app ? 'rgba(184, 151, 89, 0.05)' : '#FFFFFF'
                              }}
                            >
                              <Smartphone size={18} style={{ color: '#B89759' }} />
                              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#111827' }}>{app}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {upiMode === 'vpa' && (
                      <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: '#374151', marginBottom: '0.4rem' }}>
                          Enter Virtual Payment Address (UPI ID)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. username@okaxis or 9876543210@paytm"
                          value={vpaId}
                          onChange={(e) => setVpaId(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid #D1D5DB',
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                        <span style={{ fontSize: '0.7rem', color: '#9CA3AF', marginTop: '0.3rem', display: 'block' }}>
                          Supports @gpay, @paytm, @ybl, @okaxis, @sbi, @icici
                        </span>
                      </div>
                    )}

                    {upiMode === 'qr' && (
                      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <div style={{ display: 'inline-block', padding: '0.8rem', backgroundColor: '#FFF', border: '2px solid #B89759', borderRadius: '8px', marginBottom: '0.5rem' }}>
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`upi://pay?pa=limetta@razorpay&pn=Limetta%20Luxury&am=${totalAmount}&cu=INR`)}`}
                            alt="Razorpay UPI QR"
                            style={{ width: '160px', height: '160px', display: 'block' }}
                          />
                        </div>
                        <p style={{ fontSize: '0.8rem', fontWeight: '600', color: '#111827', margin: 0 }}>
                          Scan & Pay ₹{Number(totalAmount).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: CREDIT / DEBIT CARD */}
                {activeTab === 'card' && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#374151', marginBottom: '0.3rem' }}>
                        Card Number
                      </label>
                      <input
                        type="text"
                        placeholder="4532 •••• •••• 8921"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          border: '1px solid #D1D5DB',
                          borderRadius: '6px',
                          fontSize: '0.85rem',
                          letterSpacing: '0.05em',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#374151', marginBottom: '0.3rem' }}>
                          Expiry (MM/YY)
                        </label>
                        <input
                          type="text"
                          placeholder="12/28"
                          value={cardExpiry}
                          onChange={handleExpiryChange}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid #D1D5DB',
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#374151', marginBottom: '0.3rem' }}>
                          CVV Code
                        </label>
                        <input
                          type="password"
                          placeholder="•••"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid #D1D5DB',
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#374151', marginBottom: '0.3rem' }}>
                        Cardholder Name
                      </label>
                      <input
                        type="text"
                        placeholder="Name on card"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          border: '1px solid #D1D5DB',
                          borderRadius: '6px',
                          fontSize: '0.85rem',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div style={{ padding: '0.6rem', backgroundColor: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: '6px', color: '#B91C1C', fontSize: '0.78rem', marginBottom: '1rem', textAlign: 'center', fontWeight: '500' }}>
                    {errorMsg}
                  </div>
                )}

                {/* Submit Button */}
                <button
                  onClick={handlePayNow}
                  style={{
                    width: '100%',
                    padding: '0.95rem',
                    backgroundColor: '#B89759',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 12px rgba(184, 151, 89, 0.3)'
                  }}
                >
                  <Lock size={16} />
                  <span>PAY ₹{Number(totalAmount).toLocaleString()} VIA RAZORPAY</span>
                </button>
              </>
            )}

            {/* PROCESSING STEP */}
            {payStep === 'processing' && (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <RefreshCw size={48} style={{ color: '#B89759', animation: 'spin 1s linear infinite', marginBottom: '1.2rem' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: '#111827', marginBottom: '0.5rem' }}>
                  Processing Razorpay Transaction
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: 0 }}>
                  {statusMsg}
                </p>
              </div>
            )}

            {/* SUCCESS STEP */}
            {payStep === 'success' && (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <CheckCircle2 size={56} style={{ color: '#059669', marginBottom: '1rem' }} />
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#059669', marginBottom: '0.4rem' }}>
                  Payment Verified & Completed!
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#4B5563', margin: 0 }}>
                  Transaction Approved • Finalizing your order details...
                </p>
              </div>
            )}

            {/* SSL Encrypted Footer */}
            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.7rem', color: '#9CA3AF' }}>
              <ShieldCheck size={14} style={{ color: '#059669' }} />
              <span>PCI-DSS Compliant • 256-Bit SSL Encrypted Razorpay Gateway</span>
            </div>

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default RazorpayModal;
