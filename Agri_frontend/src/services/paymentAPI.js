import api from './api';

export const paymentAPI = {
  // Create Razorpay order
  createRazorpayOrder: async (amount, orderId) => {
    try {
      const response = await api.post('/payment/create-order/', {
        amount: Math.round(amount * 100), // Convert to paise
        order_id: orderId,
        currency: 'INR'
      });
      return response.data;
    } catch (error) {
      console.error('Error creating Razorpay order:', error);
      throw error;
    }
  },

  // Verify payment with backend
  verifyPayment: async (paymentData) => {
    try {
      const response = await api.post('/payment/verify/', paymentData);
      return response.data;
    } catch (error) {
      console.error('Error verifying payment:', error);
      throw error;
    }
  },

  // Get payment status
  getPaymentStatus: async (orderId) => {
    try {
      const response = await api.get(`/payment/status/${orderId}/`);
      return response.data;
    } catch (error) {
      console.error('Error fetching payment status:', error);
      throw error;
    }
  },
};