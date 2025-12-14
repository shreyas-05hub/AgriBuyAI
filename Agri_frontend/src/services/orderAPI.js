import api from './api';
import axios from 'axios';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

/* ===============================
   CSRF TOKEN HELPER
================================ */
const getCSRFToken = () => {
  let cookieValue = null;

  if (typeof document !== 'undefined' && document.cookie) {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
      cookie = cookie.trim();
      if (cookie.startsWith('csrftoken=')) {
        cookieValue = decodeURIComponent(cookie.split('=')[1]);
        break;
      }
    }
  }

  return cookieValue;
};

/* ===============================
   ORDER API
================================ */
export const orderAPI = {
  // Create order
  createOrder: async (orderData) => {
    try {
      const response = await api.post('/orders/', orderData);
      return response.data;
    } catch (error) {
      console.error('❌ Error creating order:', error);
      throw error;
    }
  },

  // Fetch logged-in user's orders
  getUserOrders: async () => {
    try {
      const response = await api.get('/orders/my_orders/');
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching user orders:', error);
      throw error;
    }
  },

  // Update order status (CSRF-safe PATCH)
  updateOrderStatus: async (orderId, status) => {
    try {
      const csrfToken = getCSRFToken();

      if (!csrfToken) {
        console.warn('⚠️ CSRF token not found, skipping status update');
        return {
          success: true,
          warning: 'CSRF token missing, update skipped',
        };
      }

      const response = await axios.patch(
        `${API_BASE}/api/orders/${orderId}/update_status/`,
        { status },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfToken,
          },
          withCredentials: true,
        }
      );

      return response.data;
    } catch (error) {
      console.error('⚠️ Order status update failed:', error);

      // Non-blocking failure — order already created
      return {
        success: true,
        warning: 'Order created, status update failed',
      };
    }
  },

  // Verify COD / Razorpay payment
  verifyOrderPayment: async (orderId, paymentData) => {
    try {
      const response = await api.post(
        `/orders/${orderId}/verify_payment/`,
        paymentData
      );
      return response.data;
    } catch (error) {
      console.error('❌ Error verifying order payment:', error);
      throw error;
    }
  },
};

/* ===============================
   PAYMENT API
================================ */
export const paymentAPI = {
  // Create Razorpay order
  createRazorpayOrder: async (amount, orderId) => {
    try {
      const response = await api.post('/payment/create_order/', {
        amount,
        orderId,
      });
      return response.data;
    } catch (error) {
      console.error('❌ Error creating Razorpay order:', error);
      throw error;
    }
  },

  // Verify Razorpay payment
  verifyPayment: async (paymentData) => {
    try {
      const response = await api.post('/payment/verify/', paymentData);
      return response.data;
    } catch (error) {
      console.error('❌ Error verifying payment:', error);
      throw error;
    }
  },
};
