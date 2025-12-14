import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  CheckCircle, 
  Clock, 
  XCircle, 
  Truck,
  Package,
  ShoppingBag,
  MapPin,
  CreditCard,
  RefreshCw
} from 'lucide-react';
import { orderAPI } from '../services/orderAPI';
import '../styles/Marketplace.css';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [stats, setStats] = useState({
    total_orders: 0,
    total_spent: 0,
    pending_orders: 0,
    delivered_orders: 0
  });
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Load orders from Django backend
  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try to get orders from backend
      const ordersData = await orderAPI.getOrders();
      setOrders(ordersData);
      
      // Load order statistics
      try {
        const statsData = await orderAPI.getOrderStats();
        setStats(statsData);
      } catch (statsError) {
        console.warn('Could not load stats:', statsError);
        // Calculate stats from orders if API fails
        calculateStatsFromOrders(ordersData);
      }
      
      // Also save to localStorage as backup
      localStorage.setItem('tempOrders', JSON.stringify(ordersData));
      
    } catch (error) {
      console.error('Error loading orders from backend:', error);
      setError('Failed to load orders from server');
      
      // Fallback to localStorage
      loadOrdersFromLocalStorage();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadOrdersFromLocalStorage = () => {
    try {
      const storedOrders = JSON.parse(localStorage.getItem('tempOrders') || '[]');
      if (storedOrders.length > 0) {
        setOrders(storedOrders);
        calculateStatsFromOrders(storedOrders);
      } else {
        // Show demo orders if nothing in localStorage
        const demoOrders = getDemoOrders();
        setOrders(demoOrders);
        calculateStatsFromOrders(demoOrders);
      }
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      const demoOrders = getDemoOrders();
      setOrders(demoOrders);
      calculateStatsFromOrders(demoOrders);
    }
  };

  const calculateStatsFromOrders = (ordersList) => {
    const stats = {
      total_orders: ordersList.length,
      total_spent: ordersList.reduce((sum, order) => sum + (order.total_amount || order.total || 0), 0),
      pending_orders: ordersList.filter(o => 
        ['pending', 'processing', 'confirmed'].includes(o.status)
      ).length,
      delivered_orders: ordersList.filter(o => o.status === 'delivered').length
    };
    setStats(stats);
  };

  const getDemoOrders = () => [
    {
      id: 'ORD-001',
      order_id: 'ORD-001',
      created_at: '2024-01-15T10:30:00Z',
      items: [
        { id: 1, name: 'Premium Wheat', quantity: 2, price: 120, image: '🌾' },
        { id: 2, name: 'Fresh Tomato', quantity: 3, price: 50, image: '🍅' }
      ],
      total_amount: 390,
      total: 390,
      status: 'delivered',
      payment_method: 'Online',
      payment_status: 'completed',
      shipping_address: {
        full_name: 'John Smith',
        fullName: 'John Smith',
        phone: '+91 9876543210',
        street: '123 Main Street',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411001'
      },
      discount_amount: 60,
      savedAmount: 60,
      delivery_date: '2024-01-18T10:30:00Z',
      deliveryDate: '2024-01-18T10:30:00Z'
    },
    {
      id: 'ORD-002',
      order_id: 'ORD-002',
      created_at: '2024-01-14T14:45:00Z',
      items: [
        { id: 3, name: 'Organic Rice', quantity: 5, price: 80, image: '🌾' }
      ],
      total_amount: 400,
      total: 400,
      status: 'shipped',
      payment_method: 'COD',
      payment_status: 'pending',
      shipping_address: {
        full_name: 'Emma Wilson',
        fullName: 'Emma Wilson',
        phone: '+91 9876543211',
        street: '456 Oak Avenue',
        city: 'Nashik',
        state: 'Maharashtra',
        pincode: '422001'
      },
      discount_amount: 25,
      savedAmount: 25,
      delivery_date: '2024-01-17T14:45:00Z',
      deliveryDate: '2024-01-17T14:45:00Z'
    }
  ];

  // Status badge component
  const StatusBadge = ({ status }) => {
    const statusConfig = {
      pending: { 
        color: 'badge-warning', 
        icon: <Clock size={14} />,
        text: 'Pending'
      },
      confirmed: { 
        color: 'badge-info', 
        icon: <CheckCircle size={14} />,
        text: 'Confirmed'
      },
      processing: { 
        color: 'badge-processing', 
        icon: <RefreshCw size={14} />,
        text: 'Processing'
      },
      shipped: { 
        color: 'badge-shipped', 
        icon: <Truck size={14} />,
        text: 'Shipped'
      },
      delivered: { 
        color: 'badge-delivered', 
        icon: <CheckCircle size={14} />,
        text: 'Delivered'
      },
      cancelled: { 
        color: 'badge-cancelled', 
        icon: <XCircle size={14} />,
        text: 'Cancelled'
      },
      refunded: { 
        color: 'badge-secondary', 
        icon: <CreditCard size={14} />,
        text: 'Refunded'
      },
    };

    const config = statusConfig[status] || statusConfig.pending;

    return (
      <span className={`status-badge ${config.color}`}>
        {config.icon}
        <span className="ms-1">{config.text}</span>
      </span>
    );
  };

  // Filter and sort orders
  const getFilteredOrders = () => {
    let filtered = orders.filter(order => {
      const orderId = order.order_id || order.id;
      const customerName = order.shipping_address?.full_name || 
                          order.shipping_address?.fullName || 
                          '';
      
      const matchesSearch = 
        orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customerName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesFilter = filterStatus === 'all' || order.status === filterStatus;
      
      return matchesSearch && matchesFilter;
    });

    // Sorting
    if (sortBy === 'date') {
      filtered.sort((a, b) => {
        const dateA = new Date(a.created_at || a.date);
        const dateB = new Date(b.created_at || b.date);
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
    } else if (sortBy === 'total') {
      filtered.sort((a, b) => {
        const totalA = a.total_amount || a.total || 0;
        const totalB = b.total_amount || b.total || 0;
        return sortOrder === 'desc' ? totalB - totalA : totalA - totalB;
      });
    }

    return filtered;
  };

  const filteredOrders = getFilteredOrders();

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  // Handle cancel order
  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return;
    }

    try {
      await orderAPI.cancelOrder(orderId);
      alert('Order cancelled successfully');
      loadOrders(); // Refresh the list
      if (selectedOrder && (selectedOrder.id === orderId || selectedOrder.order_id === orderId)) {
        setSelectedOrder(null);
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      alert('Failed to cancel order. Please try again.');
    }
  };

  // Handle download invoice
  const handleDownloadInvoice = async (orderId) => {
    try {
      // In a real app, this would be an API call
      alert('Invoice download feature will be implemented with backend');
      // const response = await orderAPI.downloadInvoice(orderId);
      // Then trigger download...
    } catch (error) {
      console.error('Error downloading invoice:', error);
      alert('Failed to download invoice');
    }
  };

  // Order details modal
  const OrderDetailsModal = ({ order, onClose }) => {
    if (!order) return null;

    const orderId = order.order_id || order.id;
    const orderDate = order.created_at || order.date;
    const totalAmount = order.total_amount || order.total || 0;
    const discountAmount = order.discount_amount || order.savedAmount || 0;
    const shippingAddress = order.shipping_address || {};
    const items = order.items || [];
    const paymentMethod = order.payment_method || 'Online';
    const deliveryDate = order.delivery_date || order.deliveryDate;

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={e => e.stopPropagation()}>
          <div className="modal-header border-bottom">
            <h5 className="modal-title fw-bold">Order Details</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          
          <div className="modal-body">
            <div className="row mb-4">
              <div className="col-md-6 mb-3">
                <div className="p-3 bg-light rounded">
                  <h6 className="fw-bold text-muted mb-3">Order Information</h6>
                  <div className="d-flex justify-content-between mb-2">
                    <span>Order ID:</span>
                    <span className="fw-bold">{orderId}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span>Order Date:</span>
                    <span>{new Date(orderDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}</span>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span>Payment Method:</span>
                    <span className="fw-bold">{paymentMethod}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>Status:</span>
                    <StatusBadge status={order.status} />
                  </div>
                </div>
              </div>
              
              <div className="col-md-6 mb-3">
                <div className="p-3 bg-light rounded">
                  <h6 className="fw-bold text-muted mb-3">Delivery Information</h6>
                  <div className="mb-2">
                    <small className="text-muted d-block">Expected Delivery</small>
                    <div className="fw-bold">
                      {deliveryDate 
                        ? new Date(deliveryDate).toLocaleDateString('en-IN', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long'
                          })
                        : '3-4 business days'}
                    </div>
                  </div>
                  <div className="d-flex align-items-start">
                    <MapPin size={16} className="text-danger me-2 mt-1" />
                    <div>
                      <div className="fw-bold">{shippingAddress.full_name || shippingAddress.fullName}</div>
                      <small>{shippingAddress.street || shippingAddress.address}</small><br />
                      <small>
                        {shippingAddress.city}, {shippingAddress.state || 'Maharashtra'} - {shippingAddress.pincode}
                      </small><br />
                      <small>Phone: {shippingAddress.phone || shippingAddress.contact_number}</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <h6 className="fw-bold text-muted mb-3">Order Items ({items.length})</h6>
              <div className="items-list">
                {items.map((item, index) => (
                  <div key={index} className="card border mb-2">
                    <div className="card-body">
                      <div className="d-flex align-items-center gap-3">
                        <div className="item-image">
                          {item.image && item.image.startsWith('http') ? (
                            <img 
                              src={item.image} 
                              alt={item.name} 
                              className="rounded" 
                              style={{width: '48px', height: '48px', objectFit: 'cover'}} 
                            />
                          ) : (
                            <span className="item-emoji">{item.image || '🌾'}</span>
                          )}
                        </div>
                        <div className="flex-grow-1">
                          <h6 className="fw-bold mb-1">{item.name}</h6>
                          <div className="d-flex align-items-center gap-3">
                            <small className="text-muted">Qty: {item.quantity}</small>
                            <small className="text-muted">Price: ₹{item.price}/kg</small>
                            {item.discount > 0 && (
                              <small className="text-success fw-bold">{item.discount}% off</small>
                            )}
                          </div>
                        </div>
                        <div className="text-end">
                          <div className="fw-bold">₹{item.price * item.quantity}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="order-summary">
              <h6 className="fw-bold text-muted mb-3">Order Summary</h6>
              <div className="p-3 bg-light rounded">
                <div className="d-flex justify-content-between mb-2">
                  <span>Subtotal:</span>
                  <span>₹{totalAmount + discountAmount}</span>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span>Delivery:</span>
                  <span className="text-success">FREE</span>
                </div>
                {discountAmount > 0 && (
                  <div className="d-flex justify-content-between mb-2">
                    <span>You Saved:</span>
                    <span className="text-success">-₹{discountAmount}</span>
                  </div>
                )}
                <div className="d-flex justify-content-between border-top pt-3">
                  <h5 className="fw-bold mb-0">Total Amount:</h5>
                  <h5 className="fw-bold text-success mb-0">₹{totalAmount}</h5>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer border-top">
            <button className="btn btn-outline-secondary" onClick={onClose}>
              Close
            </button>
            <button 
              className="btn btn-custom-primary"
              onClick={() => handleDownloadInvoice(orderId)}
            >
              <Download size={16} className="me-2" />
              Download Invoice
            </button>
            {['pending', 'confirmed'].includes(order.status) && (
              <button 
                className="btn btn-danger"
                onClick={() => handleCancelOrder(orderId)}
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="marketplace-theme" style={{ backgroundColor: "#f1f3f6", minHeight: "100vh" }}>
      {/* External CDN links */}
      <link
        href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
        rel="stylesheet"
      />
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css"
      />

      {/* Navbar matching marketplace */}
      <nav className="navbar navbar-expand-lg navbar-dark navbar-custom mb-4">
        <div className="container-fluid">
          <a className="navbar-brand fw-bold fs-3" href="/">🌾 AgriBuy</a>
          <div className="d-flex align-items-center gap-3">
            <button
              className="btn btn-light position-relative d-flex align-items-center gap-2"
              onClick={() => window.location.href = '/marketplace'}
            >
              <i className="bi bi-shop fs-5"></i>
              Marketplace
            </button>
            <button
              className="btn btn-light position-relative d-flex align-items-center gap-2 active"
            >
              <ShoppingBag size={20} />
              My Orders
            </button>
            <button
              className="btn btn-light d-flex align-items-center gap-2"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw size={18} className={refreshing ? 'spin' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
      </nav>

      <div className="container">
        {/* Header */}
        <div className="mb-5">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h1 className="fw-bold mb-1">My Orders</h1>
              <p className="text-muted mb-0">Track and manage all your purchases</p>
            </div>
            {error && (
              <div className="alert alert-warning alert-dismissible fade show" role="alert">
                <i className="bi bi-exclamation-triangle me-2"></i>
                {error} - Showing cached data
                <button type="button" className="btn-close" onClick={() => setError(null)}></button>
              </div>
            )}
          </div>
          
          {/* Stats Cards */}
          <div className="row g-3 mb-4">
            <div className="col-6 col-md-3">
              <div className="stats-card bg-white p-3 rounded shadow-sm">
                <small className="text-muted d-block">Total Orders</small>
                <h3 className="fw-bold mb-0">{stats.total_orders}</h3>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="stats-card bg-white p-3 rounded shadow-sm">
                <small className="text-muted d-block">Total Spent</small>
                <h3 className="fw-bold mb-0">₹{stats.total_spent}</h3>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="stats-card bg-white p-3 rounded shadow-sm">
                <small className="text-muted d-block">Active Orders</small>
                <h3 className="fw-bold mb-0">{stats.pending_orders}</h3>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="stats-card bg-white p-3 rounded shadow-sm">
                <small className="text-muted d-block">Delivered</small>
                <h3 className="fw-bold mb-0">{stats.delivered_orders}</h3>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white rounded shadow-sm p-4 mb-4">
          <div className="row g-3 align-items-center">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-transparent border-end-0">
                  <Search size={18} />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search orders by ID or customer name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="date">Sort by Date</option>
                <option value="total">Sort by Amount</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-2">Loading your orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-5 bg-white rounded shadow-sm">
            <i className="bi bi-inbox display-1 text-muted mb-3"></i>
            <h4 className="text-muted">No orders found</h4>
            <p className="text-muted mb-4">Try adjusting your filters or place a new order</p>
            <button 
              className="btn btn-custom-primary"
              onClick={() => window.location.href = '/marketplace'}
            >
              <i className="bi bi-shop me-2"></i>
              Go to Marketplace
            </button>
          </div>
        ) : (
          <div className="orders-list">
            {filteredOrders.map((order) => {
              const orderId = order.order_id || order.id;
              const orderDate = order.created_at || order.date;
              const totalAmount = order.total_amount || order.total || 0;
              const items = order.items || [];
              const customerName = order.shipping_address?.full_name || 
                                 order.shipping_address?.fullName || 
                                 'Customer';

              return (
                <div key={orderId} className="order-card bg-white rounded shadow-sm mb-4">
                  <div className="p-4">
                    <div className="row align-items-center">
                      <div className="col-md-2">
                        <div className="order-id">
                          <small className="text-muted d-block">Order ID</small>
                          <h6 className="fw-bold mb-0">{orderId}</h6>
                        </div>
                      </div>
                      <div className="col-md-2">
                        <div className="order-date">
                          <small className="text-muted d-block">Order Date</small>
                          <div>{new Date(orderDate).toLocaleDateString('en-IN')}</div>
                        </div>
                      </div>
                      <div className="col-md-2">
                        <div className="order-total">
                          <small className="text-muted d-block">Total Amount</small>
                          <h6 className="fw-bold mb-0 text-success">₹{totalAmount}</h6>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="order-status">
                          <small className="text-muted d-block">Status</small>
                          <StatusBadge status={order.status} />
                        </div>
                      </div>
                      <div className="col-md-3 text-end">
                        <div className="d-flex gap-2 justify-content-end">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => setSelectedOrder(order)}
                          >
                            <Eye size={16} className="me-1" />
                            View Details
                          </button>
                          {order.status === 'delivered' && (
                            <button className="btn btn-sm btn-success">
                              Reorder
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Order items preview */}
                    <div className="mt-3 pt-3 border-top">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <Package size={16} className="text-muted" />
                        <small className="text-muted">Items: {items.length}</small>
                        <small className="text-muted ms-3">
                          Customer: {customerName}
                        </small>
                      </div>
                      <div className="d-flex gap-2 flex-wrap">
                        {items.slice(0, 3).map((item, index) => (
                          <div key={index} className="item-preview">
                            {item.image && item.image.startsWith('http') ? (
                              <img src={item.image} alt={item.name} className="preview-image" />
                            ) : (
                              <span className="preview-emoji">{item.image || '🌾'}</span>
                            )}
                            <small className="ms-1">{item.name} ×{item.quantity}</small>
                          </div>
                        ))}
                        {items.length > 3 && (
                          <small className="text-muted">+{items.length - 3} more</small>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Order Details Modal */}
        <OrderDetailsModal 
          order={selectedOrder} 
          onClose={() => setSelectedOrder(null)} 
        />
      </div>

      {/* Add CSS for matching marketplace theme */}
      <style>{`
        .marketplace-theme {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        
        .navbar-custom {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        
        .btn-custom-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          color: white;
          font-weight: 600;
        }
        
        .btn-custom-primary:hover {
          background: linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%);
          color: white;
        }
        
        .order-card:hover {
          transform: translateY(-2px);
          transition: transform 0.2s ease;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
        }
        
        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.25rem 0.75rem;
          border-radius: 50px;
          font-size: 0.875rem;
          font-weight: 500;
        }
        
        .badge-warning {
          background-color: #fff3cd;
          color: #856404;
          border: 1px solid #ffeaa7;
        }
        
        .badge-info {
          background-color: #d1ecf1;
          color: #0c5460;
          border: 1px solid #bee5eb;
        }
        
        .badge-processing {
          background-color: #e3f2fd;
          color: #1976d2;
          border: 1px solid #bbdefb;
        }
        
        .badge-shipped {
          background-color: #f3e5f5;
          color: #7b1fa2;
          border: 1px solid #e1bee7;
        }
        
        .badge-delivered {
          background-color: #e8f5e9;
          color: #2e7d32;
          border: 1px solid #c8e6c9;
        }
        
        .badge-cancelled {
          background-color: #ffebee;
          color: #c62828;
          border: 1px solid #ffcdd2;
        }
        
        .badge-secondary {
          background-color: #f8f9fa;
          color: #6c757d;
          border: 1px solid #e9ecef;
        }
        
        .item-preview {
          display: inline-flex;
          align-items: center;
          padding: 0.25rem 0.5rem;
          background: #f8f9fa;
          border-radius: 4px;
          margin-right: 0.5rem;
          margin-bottom: 0.5rem;
        }
        
        .preview-image {
          width: 24px;
          height: 24px;
          border-radius: 4px;
          object-fit: cover;
        }
        
        .preview-emoji {
          font-size: 1.25rem;
          margin-right: 0.25rem;
        }
        
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1050;
          padding: 1rem;
        }
        
        .modal-content {
          background: white;
          border-radius: 12px;
          width: 100%;
          max-width: 800px;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }
        
        .modal-header {
          padding: 1.5rem;
          border-bottom: 1px solid #dee2e6;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .modal-body {
          padding: 1.5rem;
        }
        
        .info-card {
          background: #f8f9fa;
          padding: 1.25rem;
          border-radius: 8px;
          height: 100%;
        }
        
        .order-item-card {
          padding: 1rem;
          border: 1px solid #dee2e6;
          border-radius: 8px;
          margin-bottom: 0.75rem;
        }
        
        .item-image {
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f8f9fa;
          border-radius: 6px;
        }
        
        .item-emoji {
          font-size: 1.5rem;
        }
        
        .summary-card {
          background: #f8f9fa;
          padding: 1.25rem;
          border-radius: 8px;
        }
        
        .modal-footer {
          padding: 1rem 1.5rem;
          border-top: 1px solid #dee2e6;
          display: flex;
          justify-content: flex-end;
          gap: 1rem;
        }
        
        .spin {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        
        @media (max-width: 768px) {
          .order-card .row > div {
            margin-bottom: 1rem;
          }
          
          .order-card .text-end {
            text-align: left !important;
          }
          
          .modal-content {
            width: 95%;
            margin: 1rem;
          }
        }
      `}</style>
    </div>
  );
};

export default Orders;