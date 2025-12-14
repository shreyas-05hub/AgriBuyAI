// src/utils/razorpay.js
// Updated with proper error handling and debugging

// Load Razorpay script
export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    // Check if already loaded
    if (window.Razorpay) {
      console.log('Razorpay script already loaded');
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    
    script.onload = () => {
      console.log('✅ Razorpay script loaded successfully');
      console.log('window.Razorpay:', typeof window.Razorpay);
      resolve(true);
    };
    
    script.onerror = (error) => {
      console.error('❌ Failed to load Razorpay script:', error);
      resolve(false);
    };
    
    document.body.appendChild(script);
  });
};

// Get Razorpay key with fallbacks
const getRazorpayKey = () => {
  // Try environment variable first
  const envKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
  
  // Debug logging
  console.log('=== RAZORPAY KEY DEBUG ===');
  console.log('Environment variable (VITE_RAZORPAY_KEY_ID):', envKey ? 'Set' : 'Not set');
  console.log('Key value:', envKey ? `${envKey.substring(0, 12)}...` : 'None');
  console.log('Key starts with rzp_test_:', envKey?.startsWith('rzp_test_'));
  console.log('==========================');
  
  if (envKey && envKey.startsWith('rzp_test_')) {
    return envKey;
  }
  
  // Fallback to direct key (REPLACE WITH YOUR ACTUAL TEST KEY)
  const fallbackKey = 'rzp_test_YOUR_ACTUAL_TEST_KEY_ID_HERE';
  
  console.warn('⚠️ Using fallback key. Please set VITE_RAZORPAY_KEY_ID in .env file');
  console.log('Fallback key:', fallbackKey.substring(0, 12) + '...');
  
  return fallbackKey;
};

// Initialize Razorpay payment
export const initializeRazorpay = (orderData, callbacks = {}) => {
  try {
    // 1. Get the Razorpay key
    const razorpayKey = getRazorpayKey();
    
    if (!razorpayKey) {
      throw new Error('Razorpay key is missing. Please configure payment settings.');
    }
    
    if (!razorpayKey.startsWith('rzp_test_')) {
      console.warn('⚠️ Warning: Key does not start with "rzp_test_". Are you using test mode?');
    }
    
    // 2. Check if Razorpay is available
    if (!window.Razorpay) {
      throw new Error('Razorpay checkout.js not loaded. Please call loadRazorpayScript() first.');
    }
    
    // 3. Validate required parameters
    if (!orderData.razorpay_order_id) {
      throw new Error('Razorpay order ID is required');
    }
    
    if (!orderData.amount || orderData.amount <= 0) {
      throw new Error('Valid payment amount is required');
    }
    
    // 4. Create Razorpay options
    const options = {
      key: razorpayKey,
      amount: orderData.amount, // Should already be in paise
      currency: orderData.currency || 'INR',
      name: orderData.name || 'AgriBuy Marketplace',
      description: orderData.description || 'Payment for your order',
      order_id: orderData.razorpay_order_id,
      handler: function(response) {
        console.log('✅ Payment successful:', response);
        if (callbacks.onSuccess) {
          callbacks.onSuccess(response);
        }
      },
      prefill: {
        name: orderData.customer_name || '',
        email: orderData.customer_email || '',
        contact: orderData.customer_phone || '',
      },
      notes: orderData.notes || {},
      theme: {
        color: '#667eea'
      },
      modal: {
        ondismiss: function() {
          console.log('Payment modal closed by user');
          if (callbacks.onClose) {
            callbacks.onClose();
          }
        },
        escape: true,
        backdropclose: true
      }
    };
    
    // Debug log
    console.log('🎯 Razorpay Options:', {
      key: options.key.substring(0, 12) + '...',
      amount: options.amount,
      currency: options.currency,
      order_id: options.order_id,
      name: options.name
    });
    
    // 5. Initialize Razorpay
    const rzp = new window.Razorpay(options);
    
    // Handle payment failure
    rzp.on('payment.failed', function(response) {
      console.error('❌ Payment failed:', response.error);
      const errorMessage = response.error?.description || 'Payment failed due to technical issue';
      
      if (callbacks.onFailure) {
        callbacks.onFailure(response);
      } else {
        // Default failure handler
        alert(`Payment failed: ${errorMessage}`);
      }
    });
    
    // Open payment modal
    rzp.open();
    
    return rzp;
    
  } catch (error) {
    console.error('🔥 Razorpay initialization error:', error);
    
    // Show user-friendly error
    let userMessage = 'Payment initialization failed. ';
    
    if (error.message.includes('key is missing')) {
      userMessage += 'Payment configuration error. Please contact support.';
    } else if (error.message.includes('not loaded')) {
      userMessage += 'Please wait while we load payment gateway...';
    } else {
      userMessage += error.message;
    }
    
    alert(userMessage);
    
    if (callbacks.onFailure) {
      callbacks.onFailure({ error: { description: error.message } });
    }
    
    return null;
  }
};

// Format amount for Razorpay (convert rupees to paise)
export const formatAmount = (amountInRupees) => {
  const amount = Number(amountInRupees);
  
  if (isNaN(amount) || amount <= 0) {
    console.error('Invalid amount for formatting:', amountInRupees);
    throw new Error('Invalid payment amount');
  }
  
  // Convert to paise (smallest currency unit)
  const amountInPaise = Math.round(amount * 100);
  
  console.log(`💰 Amount conversion: ₹${amount} → ${amountInPaise} paise`);
  
  return amountInPaise;
};

// Helper to create test payment (for debugging)
export const testRazorpaySetup = () => {
  console.log('🧪 Testing Razorpay Setup...');
  
  const key = getRazorpayKey();
  console.log('1. Key check:', key ? '✓ Present' : '✗ Missing');
  console.log('2. Key format:', key?.startsWith('rzp_test_') ? '✓ Test key' : '✗ Not test key');
  console.log('3. Razorpay available:', window.Razorpay ? '✓ Loaded' : '✗ Not loaded');
  
  if (key && window.Razorpay) {
    console.log('✅ Razorpay setup looks good!');
    return true;
  } else {
    console.log('❌ Razorpay setup issues detected');
    return false;
  }
};