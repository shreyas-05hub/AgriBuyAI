import React, { useState, useEffect } from "react";
import "../styles/Marketplace.css";
import { orderAPI, paymentAPI } from "../services/orderAPI";
import {
  loadRazorpayScript,
  initializeRazorpay,
  formatAmount,
} from "../utils/razorpay";

const Marketplace = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Cart and checkout states
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [priceRange, setPriceRange] = useState(2000);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [currentSlide, setCurrentSlide] = useState(0);

  // Checkout states
  const [checkoutStep, setCheckoutStep] = useState("cart"); // cart, address, payment, success
  const [userAddress, setUserAddress] = useState({
    full_name: "",
    phone: "",
    street: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("Online");
  const [processingPayment, setProcessingPayment] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [user, setUser] = useState(null);

  // Load products from localStorage (fallback to API if needed)
  useEffect(() => {
    const loadProducts = () => {
      try {
        setLoading(true);

        // First try to get from localStorage (products added via MarketManagement)
        const storedProducts =
          JSON.parse(localStorage.getItem("marketplaceProducts")) || [];

        if (storedProducts.length > 0) {
          // Filter only active products and map to expected format
          const activeProducts = storedProducts
            .filter((product) => product.isActive !== false)
            .map((product) => ({
              id: product.id,
              name: product.name,
              price: product.price,
              originalPrice: product.originalPrice || product.price,
              location: product.location,
              category: product.category,
              rating: product.rating || 4.0,
              reviews: product.reviews || 0,
              stock: product.stock,
              organic: product.organic || false,
              discount: product.discount || 0,
              image: product.image || "🌾",
              image_url: product.image_url || "",
              images: product.images || [], // Add images array
              description: product.description || "",
            }));

          setProducts(activeProducts);
          setLoading(false);
          console.log("Loaded products from localStorage:", activeProducts);
          return;
        }
        // Fallback to API if no localStorage products
        fetchProductsFromAPI();
      } catch (err) {
        console.error("Error loading products:", err);
        setError("Failed to load products");
        setLoading(false);
      }
    };

    // Load user from localStorage - check all possible locations
    try {
      // Check detailed user profile storage (from UserProfile)
      const loggedInUser = JSON.parse(localStorage.getItem("loggedInUser"));

      // Check regular user storage
      const userData = JSON.parse(localStorage.getItem("user"));

      // Priority: loggedInUser has more data
      if (loggedInUser && loggedInUser.id) {
        setUser({
          id: loggedInUser.id,
          username: loggedInUser.username || loggedInUser.first_name || "",
          email: loggedInUser.email || "",
          role: loggedInUser.role || "enduser",
        });
        console.log("User loaded from loggedInUser:", loggedInUser);
      } else if (userData && userData.id) {
        setUser(userData);
        console.log("User loaded from user:", userData);
      } else {
        // Fallback to other possible locations
        const authData = JSON.parse(localStorage.getItem("auth"));
        if (authData && authData.user && authData.user.id) {
          setUser(authData.user);
        } else {
          const userId = localStorage.getItem("user_id");
          if (userId) {
            setUser({
              id: parseInt(userId),
              username: "",
              email: "",
              role: "enduser",
            });
          }
        }
      }
    } catch (e) {
      console.error("Error loading user:", e);
      setUser(null);
    }

    loadProducts();
  }, []);

  // Add debug effect to see what's happening
  useEffect(() => {
    console.log("=== DEBUG: User Storage Locations ===");
    console.log("1. loggedInUser:", JSON.parse(localStorage.getItem("loggedInUser")));
    console.log("2. user:", JSON.parse(localStorage.getItem("user")));
    console.log("3. auth:", JSON.parse(localStorage.getItem("auth")));
    console.log("4. user_id:", localStorage.getItem("user_id"));
    console.log("React user state:", user);
    console.log("==================================");
  }, [user]);

  // API fallback function
  const fetchProductsFromAPI = async () => {
    try {
      const apiBaseUrl =
        import.meta.env.VITE_API_BASE_URL || `http://127.0.0.1:8000`;
      const res = await fetch(`${apiBaseUrl}/api/marketplace/crops`, {
        mode: "cors",
      });
      if (!res.ok) throw new Error("API request failed");
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error("API Error:", err);
      setError("Could not load products from server");
      // You can set some default products here as final fallback
      setProducts(getDefaultProducts());
    } finally {
      setLoading(false);
    }
  };

  // Final fallback - default products
  const getDefaultProducts = () => [
    {
      id: 1,
      name: "Premium Wheat",
      price: 120,
      originalPrice: 150,
      location: "Pune",
      category: "Grains",
      rating: 4.5,
      reviews: 128,
      stock: 50,
      organic: true,
      discount: 20,
      image: "🌾",
      images: [],
    },
    {
      id: 2,
      name: "Fresh Tomato",
      price: 50,
      originalPrice: 70,
      location: "Nashik",
      category: "Vegetables",
      rating: 4.8,
      reviews: 95,
      stock: 100,
      organic: true,
      discount: 16,
      image: "🍅",
      images: [],
    },
  ];

  const categories = [
    "All",
    "Grains",
    "Vegetables",
    "Fruits",
    "Dairy",
    "Spices",
    "Organic",
    "Discounted",
  ];

  // Deployment-ready banners with fallback colors
  const banners = [
    {
      title: "Mega Harvest Sale",
      subtitle: "Up to 30% OFF on Premium Grains",
      bg: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      bgImage: "/assets/megaharvestsale.jpg",
    },
    {
      title: "Fresh Farm Produce",
      subtitle: "Direct from Farmers to You",
      bg: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
      bgImage: "/assets/freshfarmproduce.jpg",
    },
    {
      title: "Organic Collection",
      subtitle: "100% Chemical Free Products",
      bg: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
      bgImage: "/assets/organicproducts.jpg",
    },
  ];

  // Auto-slide banner
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  // Cart functionality
  const addToCart = (product) => {
    if (product.stock <= 0) {
      alert("Sorry, this product is out of stock!");
      return;
    }
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        alert(`Only ${product.stock} items available in stock!`);
        return;
      }
      setCart(
        cart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const updateQuantity = (id, quantity) => {
    if (quantity < 1) {
      removeFromCart(id);
    } else {
      const product = products.find((p) => p.id === id);
      if (product && quantity > product.stock) {
        alert(`Only ${product.stock} items available in stock!`);
        return;
      }
      setCart(
        cart.map((item) => (item.id === id ? { ...item, quantity } : item))
      );
    }
  };

  const removeFromCart = (id) => setCart(cart.filter((item) => item.id !== id));
  const toggleWishlist = (product) => {
    if (wishlist.find((item) => item.id === product.id)) {
      setWishlist(wishlist.filter((item) => item.id !== product.id));
    } else {
      setWishlist([...wishlist, product]);
    }
  };

  // Product filtering and sorting
  const getFilteredProducts = () => {
    let filtered = products.filter((p) => {
      const matchSearch = p.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchPrice = p.price <= priceRange;
      let matchCategory = true;
      if (selectedCategory === "Organic") matchCategory = p.organic;
      else if (selectedCategory === "Discounted")
        matchCategory = p.discount > 0;
      else if (selectedCategory !== "All")
        matchCategory = p.category === selectedCategory;
      return matchSearch && matchPrice && matchCategory;
    });

    // Sorting
    switch (sortBy) {
      case "priceLow":
        filtered.sort((a, b) => a.price - b.price);
        break;
      case "priceHigh":
        filtered.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      case "discount":
        filtered.sort((a, b) => b.discount - a.discount);
        break;
      case "featured":
      default:
        filtered.sort((a, b) => b.id - a.id);
        break;
    }
    return filtered;
  };

  const filteredProducts = getFilteredProducts();
  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const savedAmount = cart.reduce(
    (sum, item) => sum + (item.originalPrice - item.price) * item.quantity,
    0
  );

  // Handle checkout start (guest checkout allowed)
  const handleCheckout = () => {
    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    setCheckoutStep("address");
    setShowCart(true);
  };

  // Create order in backend (include user_id if available)
  const createBackendOrder = async () => {
    try {
      // Get user ID from multiple possible sources
      let userId = null;
      
      // First try from user state
      if (user?.id) {
        userId = user.id;
      }
      
      // If not found, check localStorage directly
      if (!userId) {
        try {
          // Check loggedInUser first (from UserProfile)
          const loggedInUser = JSON.parse(localStorage.getItem("loggedInUser"));
          if (loggedInUser?.id) {
            userId = loggedInUser.id;
            console.log("Found user ID from loggedInUser:", userId);
          }
          
          // Then check regular user storage
          if (!userId) {
            const userData = JSON.parse(localStorage.getItem("user"));
            if (userData?.id) {
              userId = userData.id;
              console.log("Found user ID from user:", userId);
            }
          }
          
          // Then check auth storage
          if (!userId) {
            const authData = JSON.parse(localStorage.getItem("auth"));
            if (authData?.user?.id) {
              userId = authData.user.id;
            }
          }
          
          // Finally check user_id
          if (!userId) {
            const storedUserId = localStorage.getItem("user_id");
            if (storedUserId) {
              userId = parseInt(storedUserId);
            }
          }
        } catch (e) {
          console.error("Error getting user ID from localStorage:", e);
        }
      }
      
      // If still no user ID, throw error
      if (!userId) {
        throw new Error("User ID not found. Please login to place an order.");
      }

      // Prepare items payload - include both 'name' and 'product_name' keys
      const items = cart.map((item) => ({
        product_id: item.id,
        // product_name: item.name,
        name: item.name,
        quantity: item.quantity,
        unit_price: item.price,
        discount: item.discount || 0,
        total_price: Number((item.price * item.quantity).toFixed(2)),
        image_url:
          item.image_url || item.image || (item.images && item.images[0]) || "",
      }));

      const orderData = {
        user_id: userId, // This is now guaranteed to have a value
        payment_method: paymentMethod,
        shipping_address: userAddress,
        subtotal: cartTotal,
        tax_amount: 0,
        shipping_charge: 0,
        discount_amount: savedAmount,
        total_amount: cartTotal,
        items: cart.map((item) => ({
          product_id: item.id,
        //   product_name: item.name,
          name: item.name,
          quantity: item.quantity,
        //   unit_price: item.price,
          price: item.price,
          discount: item.discount,
          total_price: item.price * item.quantity,
          image: item.image_url,
        })),
      };

      console.log("Sending order to backend with user_id:", userId);
      console.log("Order data:", orderData);

      // call backend API
      const response = await orderAPI.createOrder(orderData);
      // response should contain order_id or id
      return response.data || response;
    } catch (error) {
      console.error("Error creating order:", error);
      throw error;
    }
  };

  // Process Razorpay payment
  // In your Marketplace.jsx, update the processRazorpayPayment function:

const processRazorpayPayment = async (orderId) => {
  try {
    setProcessingPayment(true);

    // Load Razorpay script
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      throw new Error("Failed to load payment gateway");
    }

    // Create Razorpay order on backend
    const razorpayOrderResp = await paymentAPI.createRazorpayOrder(
      cartTotal,
      orderId
    );
    const razorpayOrderId = razorpayOrderResp.data?.id || razorpayOrderResp.id;

    // Initialize Razorpay payment with proper error handling
    return new Promise((resolve, reject) => {
      initializeRazorpay(
        {
          amount: formatAmount(cartTotal), // This is in paise
          currency: "INR",
          razorpay_order_id: razorpayOrderId,
          description: `Order #${orderId}`,
          customer_name: userAddress.full_name,
          customer_email: user?.email || "",
          customer_phone: userAddress.phone,
          notes: {
            order_id: orderId,
          },
        },
        {
          onSuccess: async (response) => {
            try {
              // Verify payment with backend
              const verificationData = {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                order_id: orderId,
              };

              const verification = await paymentAPI.verifyPayment(verificationData);

              if (verification.data?.success || verification.success) {
                resolve({
                  success: true,
                  orderId: orderId,
                  paymentId: response.razorpay_payment_id,
                });
              } else {
                reject(new Error("Payment verification failed"));
              }
            } catch (error) {
              reject(error);
            }
          },
          onClose: () => {
            reject(new Error("Payment window closed by user"));
          },
          onFailure: (response) => {
            reject(new Error(response.error?.description || "Payment failed"));
          },
        }
      );
    });
  } catch (error) {
    console.error("Payment processing error:", error);
    throw error;
  } finally {
    setProcessingPayment(false);
  }
};

  // Complete order (COD)
  const completeCODOrder = async (orderId) => {
    try {
      // Update order status to pending for COD via orderAPI if available
      if (orderAPI.updateOrderStatus) {
        await orderAPI.updateOrderStatus(orderId, "pending");
      }
      return { success: true, orderId };
    } catch (error) {
      throw error;
    }
  };

  // Main checkout handler
  const handleCompleteCheckout = async () => {
    // 1. Check if user is logged in
    let userId = null;
    
    // Check user state first
    if (user?.id) {
      userId = user.id;
    }
    
    // If not found, check localStorage directly
    if (!userId) {
      try {
        // Check all possible storage locations
        const loggedInUser = JSON.parse(localStorage.getItem("loggedInUser"));
        if (loggedInUser?.id) {
          userId = loggedInUser.id;
        }
        
        if (!userId) {
          const userData = JSON.parse(localStorage.getItem("user"));
          if (userData?.id) {
            userId = userData.id;
          }
        }
        
        if (!userId) {
          const authData = JSON.parse(localStorage.getItem("auth"));
          if (authData?.user?.id) {
            userId = authData.user.id;
          }
        }
        
        if (!userId) {
          userId = localStorage.getItem("user_id");
        }
      } catch (e) {
        console.error("Error reading user from localStorage:", e);
      }
    }
    
    // Final check - if still no user id, redirect to login
    if (!userId) {
      alert("Please login before placing an order.");
      window.location.href = "/login";
      return;
    }
    
    console.log("User proceeding to checkout - ID:", userId);

    // 2. Validate address
    if (
      !userAddress.full_name ||
      !userAddress.phone ||
      !userAddress.street ||
      !userAddress.city ||
      !userAddress.pincode
    ) {
      alert("Please fill all address details");
      return;
    }

    try {
      setProcessingPayment(true);

      // 3. Create order in backend
      const orderResponse = await createBackendOrder();

      // Extract order ID from backend response
      const orderId =
        orderResponse?.order_id ||
        orderResponse?.id ||
        orderResponse?.orderId ||
        orderResponse;

      if (!orderId) {
        throw new Error("Invalid order response from server");
      }

      // 4. Process payment
      if (paymentMethod === "Online") {
        const paymentResult = await processRazorpayPayment(orderId);

        if (paymentResult.success) {
          updateLocalStock();

          setOrderSuccess({
            id: orderId,
            total: cartTotal,
            paymentMethod: "Online",
            paymentId: paymentResult.paymentId,
          });

          setCheckoutStep("success");
          setCart([]);
        }
      } else {
        // COD case
        const codResult = await completeCODOrder(orderId);

        if (codResult.success) {
          updateLocalStock();

          setOrderSuccess({
            id: orderId,
            total: cartTotal,
            paymentMethod: "COD",
          });

          setCheckoutStep("success");
          setCart([]);
        }
      }
    } catch (error) {
      console.error("Checkout error:", error);
      console.log("BACKEND ERROR →", error.response?.data);

      const backendError =
        error?.response?.data?.message ||
        JSON.stringify(error?.response?.data) ||
        error?.message ||
        "Checkout failed";

      alert(`Checkout failed: ${backendError}`);
    } finally {
      setProcessingPayment(false);
    }
  };

  // Update local stock after successful order
  const updateLocalStock = () => {
    const updatedProducts = products.map((product) => {
      const cartItem = cart.find((item) => item.id === product.id);
      if (cartItem) {
        return {
          ...product,
          stock: Math.max(0, product.stock - cartItem.quantity),
        };
      }
      return product;
    });
    setProducts(updatedProducts);

    // Update localStorage if products are stored there
    const storedProducts =
      JSON.parse(localStorage.getItem("marketplaceProducts")) || [];
    if (storedProducts.length > 0) {
      const updatedStoredProducts = storedProducts.map((product) => {
        const cartItem = cart.find((item) => item.id === product.id);
        if (cartItem) {
          return {
            ...product,
            stock: Math.max(0, product.stock - cartItem.quantity),
          };
        }
        return product;
      });
      localStorage.setItem(
        "marketplaceProducts",
        JSON.stringify(updatedStoredProducts)
      );
    }
  };

  // Continue shopping
  const continueShopping = () => {
    setCheckoutStep("cart");
    setOrderSuccess(null);
    setShowCart(false);
  };

  // View orders
  const viewOrders = () => {
    window.location.href = "/orders";
  };

  // 1. IMPROVED renderProductImage
  const renderProductImage = (
    product,
    className = "product-image",
    showFallback = true
  ) => {
    const hasImages = product.images && product.images.length > 0;
    const hasImageUrl = product.image_url && product.image_url.trim() !== "";

    if (hasImages || hasImageUrl) {
      const src = hasImages ? product.images[0] : product.image_url;

      return (
        <img
          src={src}
          alt={product.name}
          className={className}
          loading="lazy"
          onError={(e) => {
            const target = e.target;
            const imgSrc = target.src;

            // Try next image in array
            if (hasImages) {
              const currentIndex = product.images.indexOf(imgSrc);
              const nextIndex = currentIndex + 1;
              if (nextIndex < product.images.length) {
                target.src = product.images[nextIndex];
                return;
              }
            }

            // Final fallback: hide image and show emoji
            target.style.display = "none";
            const fallback = target.nextElementSibling;
            if (
              fallback &&
              fallback.classList.contains("product-emoji-fallback")
            ) {
              fallback.style.display = "block";
            }
          }}
        />
      );
    }

    // Default emoji if no image
    return showFallback ? (
      <span className="product-emoji">{product.image || "🌾"}</span>
    ) : null;
  };

  // Render checkout steps
  const renderCheckoutStep = () => {
    switch (checkoutStep) {
      case "address":
        return renderAddressStep();
      case "payment":
        return renderPaymentStep();
      case "success":
        return renderSuccessStep();
      default:
        return renderCartStep();
    }
  };

  const renderAddressStep = () => (
    <>
      <div className="p-4 border-bottom d-flex justify-content-between align-items-center bg-light sticky-top">
        <div>
          <button
            className="btn btn-sm btn-link text-dark p-0 me-3"
            onClick={() => setCheckoutStep("cart")}
          >
            <i className="bi bi-arrow-left"></i>
          </button>
          <h4 className="mb-0 fw-bold d-inline">Delivery Address</h4>
        </div>
        <button
          className="btn-close"
          onClick={() => {
            setCheckoutStep("cart");
            setShowCart(false);
          }}
        ></button>
      </div>

      <div className="p-4">
        <div className="mb-4">
          <h6 className="fw-bold mb-3">Shipping Details</h6>
          <div className="row g-3">
            <div className="col-md-6">
              <input
                type="text"
                className="form-control"
                placeholder="Full Name"
                value={userAddress.full_name}
                onChange={(e) =>
                  setUserAddress({ ...userAddress, full_name: e.target.value })
                }
                required
              />
            </div>
            <div className="col-md-6">
              <input
                type="tel"
                className="form-control"
                placeholder="Phone Number"
                value={userAddress.phone}
                onChange={(e) =>
                  setUserAddress({ ...userAddress, phone: e.target.value })
                }
                required
              />
            </div>
            <div className="col-12">
              <textarea
                className="form-control"
                rows="2"
                placeholder="Street Address"
                value={userAddress.street}
                onChange={(e) =>
                  setUserAddress({ ...userAddress, street: e.target.value })
                }
                required
              />
            </div>
            <div className="col-md-4">
              <input
                type="text"
                className="form-control"
                placeholder="City"
                value={userAddress.city}
                onChange={(e) =>
                  setUserAddress({ ...userAddress, city: e.target.value })
                }
                required
              />
            </div>
            <div className="col-md-4">
              <select
                className="form-select"
                value={userAddress.state}
                onChange={(e) =>
                  setUserAddress({ ...userAddress, state: e.target.value })
                }
                required
              >
                <option value="">Select State</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Delhi">Delhi</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Gujarat">Gujarat</option>
              </select>
            </div>
            <div className="col-md-4">
              <input
                type="text"
                className="form-control"
                placeholder="Pincode"
                value={userAddress.pincode}
                onChange={(e) =>
                  setUserAddress({ ...userAddress, pincode: e.target.value })
                }
                required
              />
            </div>
          </div>
        </div>

        <div className="border-top pt-3 mb-4">
          <div className="d-flex justify-content-between mb-2">
            <span className="text-muted">Total Amount</span>
            <span className="fw-bold">₹{cartTotal}</span>
          </div>
          <div className="d-flex justify-content-between">
            <span className="text-muted">Delivery</span>
            <span className="text-success fw-bold">FREE</span>
          </div>
        </div>

        <button
          className="btn btn-custom-primary w-100 py-3 fs-5"
          onClick={() => setCheckoutStep("payment")}
          disabled={processingPayment}
        >
          <i className="bi bi-arrow-right me-2"></i>
          Continue to Payment
        </button>
      </div>
    </>
  );

  const renderPaymentStep = () => (
    <>
      <div className="p-4 border-bottom d-flex justify-content-between align-items-center bg-light sticky-top">
        <div>
          <button
            className="btn btn-sm btn-link text-dark p-0 me-3"
            onClick={() => setCheckoutStep("address")}
          >
            <i className="bi bi-arrow-left"></i>
          </button>
          <h4 className="mb-0 fw-bold d-inline">Payment Method</h4>
        </div>
        <button
          className="btn-close"
          onClick={() => {
            setCheckoutStep("cart");
            setShowCart(false);
          }}
        ></button>
      </div>

      <div className="p-4">
        <div className="mb-4">
          <h6 className="fw-bold mb-3">Select Payment Method</h6>
          <div className="payment-options">
            <div
              className={`payment-option ${
                paymentMethod === "Online" ? "selected" : ""
              }`}
              onClick={() => setPaymentMethod("Online")}
            >
              <i className="bi bi-credit-card fs-4 me-3"></i>
              <div>
                <h6 className="mb-1">Online Payment</h6>
                <small className="text-muted">
                  Credit/Debit Card, UPI, NetBanking
                </small>
              </div>
              {paymentMethod === "Online" && (
                <i className="bi bi-check-circle-fill text-success ms-auto"></i>
              )}
            </div>

            <div
              className={`payment-option ${
                paymentMethod === "COD" ? "selected" : ""
              }`}
              onClick={() => setPaymentMethod("COD")}
            >
              <i className="bi bi-cash fs-4 me-3"></i>
              <div>
                <h6 className="mb-1">Cash on Delivery</h6>
                <small className="text-muted">
                  Pay when you receive your order
                </small>
              </div>
              {paymentMethod === "COD" && (
                <i className="bi bi-check-circle-fill text-success ms-auto"></i>
              )}
            </div>
          </div>
        </div>

        <div className="order-summary bg-light p-3 rounded mb-4">
          <h6 className="fw-bold mb-3">Order Summary</h6>
          <div className="d-flex justify-content-between mb-2">
            <span>Items ({cartCount})</span>
            <span>₹{cartTotal}</span>
          </div>
          <div className="d-flex justify-content-between mb-2">
            <span>Delivery</span>
            <span className="text-success">FREE</span>
          </div>
          {savedAmount > 0 && (
            <div className="d-flex justify-content-between mb-2">
              <span>You Save</span>
              <span className="text-success">₹{savedAmount}</span>
            </div>
          )}
          <div className="d-flex justify-content-between border-top pt-2">
            <h6 className="fw-bold mb-0">Total Amount</h6>
            <h6 className="fw-bold text-success mb-0">₹{cartTotal}</h6>
          </div>
        </div>

        <button
          className="btn btn-custom-primary w-100 py-3 fs-5"
          onClick={handleCompleteCheckout}
          disabled={processingPayment}
        >
          {processingPayment ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                role="status"
              ></span>
              Processing...
            </>
          ) : (
            <>
              <i className="bi bi-check-circle-fill me-2"></i>
              {paymentMethod === "COD" ? "Place Order" : "Pay & Place Order"}
            </>
          )}
        </button>
      </div>
    </>
  );

  const renderSuccessStep = () => (
    <>
      <div className="p-4 border-bottom d-flex justify-content-between align-items-center bg-light sticky-top">
        <h4 className="mb-0 fw-bold">Order Confirmation</h4>
        <button
          className="btn-close"
          onClick={() => {
            setCheckoutStep("cart");
            setShowCart(false);
          }}
        ></button>
      </div>

      <div className="p-4 text-center">
        <div className="success-icon mb-4">
          <i
            className="bi bi-check-circle-fill text-success"
            style={{ fontSize: "4rem" }}
          ></i>
        </div>
        <h3 className="fw-bold mb-3">Order Placed Successfully!</h3>
        <p className="text-muted mb-4">
          Your order{" "}
          <span className="fw-bold text-dark">{orderSuccess?.id}</span> has been
          placed.
        </p>

        <div className="order-details bg-light p-4 rounded mb-4">
          <div className="d-flex justify-content-between mb-2">
            <span>Order ID:</span>
            <span className="fw-bold">{orderSuccess?.id}</span>
          </div>
          <div className="d-flex justify-content-between mb-2">
            <span>Total Amount:</span>
            <span className="fw-bold text-success">₹{orderSuccess?.total}</span>
          </div>
          <div className="d-flex justify-content-between mb-2">
            <span>Payment Method:</span>
            <span className="fw-bold">{orderSuccess?.paymentMethod}</span>
          </div>
          {orderSuccess?.paymentId && (
            <div className="d-flex justify-content-between">
              <span>Payment ID:</span>
              <span className="text-muted small">{orderSuccess.paymentId}</span>
            </div>
          )}
          <div className="d-flex justify-content-between mt-3 pt-3 border-top">
            <span>Expected Delivery:</span>
            <span className="fw-bold">
              {new Date(
                Date.now() + 3 * 24 * 60 * 60 * 1000
              ).toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </span>
          </div>
        </div>

        <div className="d-flex gap-3">
          <button
            className="btn btn-outline-secondary flex-fill"
            onClick={continueShopping}
          >
            Continue Shopping
          </button>
          <button
            className="btn btn-custom-primary flex-fill"
            onClick={viewOrders}
          >
            View My Orders
          </button>
        </div>
      </div>
    </>
  );

  const renderCartStep = () => (
    <>
      <div className="p-4 border-bottom d-flex justify-content-between align-items-center bg-light sticky-top">
        <h4 className="mb-0 fw-bold">My Cart ({cartCount})</h4>
        <button
          className="btn-close"
          onClick={() => setShowCart(false)}
        ></button>
      </div>
      <div className="p-4">
        {cart.length === 0 ? (
          <div className="text-center py-5">
            <i className="bi bi-cart-x display-1 text-muted mb-3"></i>
            <h5 className="text-muted">Your cart is empty</h5>
            <p className="text-muted">Add items to get started!</p>
            <button
              className="btn btn-custom-primary mt-3"
              onClick={() => setShowCart(false)}
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <>
            {cart.map((item) => (
              <div key={item.id} className="card mb-3 border">
                <div className="card-body">
                  <div className="d-flex gap-3">
                    <div className="cart-item-image">
                      {item.images && item.images.length > 0 ? (
                        <img src={item.images[0]} alt={item.name} />
                      ) : item.image_url ? (
                        <img src={item.image_url} alt={item.name} />
                      ) : (
                        <span>{item.image}</span>
                      )}
                    </div>
                    <div className="flex-grow-1">
                      <h6 className="fw-bold mb-1">{item.name}</h6>
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <span className="fw-bold text-dark">₹{item.price}</span>
                        {item.originalPrice > item.price && (
                          <>
                            <span className="text-muted text-decoration-line-through small">
                              ₹{item.originalPrice}
                            </span>
                            <span className="text-success small fw-bold">
                              {item.discount}% off
                            </span>
                          </>
                        )}
                      </div>
                      <div className="d-flex align-items-center justify-content-between">
                        <div className="quantity-control">
                          <button
                            className="quantity-btn"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                          >
                            <i className="bi bi-dash"></i>
                          </button>
                          <div className="quantity-value">{item.quantity}</div>
                          <button
                            className="quantity-btn"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                          >
                            <i className="bi bi-plus"></i>
                          </button>
                        </div>
                        <button
                          className="btn btn-sm btn-link text-danger"
                          onClick={() => removeFromCart(item.id)}
                        >
                          <i className="bi bi-trash"></i> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            <div className="border-top pt-4 mt-4">
              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Subtotal</span>
                <span className="fw-bold">₹{cartTotal}</span>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Delivery</span>
                <span className="text-success fw-bold">FREE</span>
              </div>
              {savedAmount > 0 && (
                <div className="d-flex justify-content-between mb-3">
                  <span className="text-muted">You Saved</span>
                  <span className="text-success fw-bold">₹{savedAmount}</span>
                </div>
              )}
              <div className="d-flex justify-content-between border-top pt-3 mb-4">
                <h5 className="mb-0 fw-bold">Total Amount</h5>
                <h5 className="mb-0 fw-bold text-success">₹{cartTotal}</h5>
              </div>
              <button
                className="btn btn-custom-primary w-100 py-3 fs-5"
                onClick={handleCheckout}
              >
                <i className="bi bi-lightning-fill me-2"></i>
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );

  return (
    <div style={{ backgroundColor: "#f1f3f6", minHeight: "100vh" }}>
      {/* External CDN links */}
      <link
        href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
        rel="stylesheet"
      />
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css"
      />

      {/* Navbar (no user info displayed — navbar elsewhere handles login/profile) */}
      <nav className="navbar navbar-expand-lg navbar-dark navbar-custom">
        <div className="container-fluid">
          <a className="navbar-brand fw-bold fs-3">🌾 AgriBuy</a>
          <div className="d-flex align-items-center gap-3 order-lg-2">
            <button
              className="btn btn-light position-relative d-flex align-items-center gap-2"
              onClick={() => {
                setShowCart(true);
                setCheckoutStep("cart");
              }}
            >
              <i className="bi bi-cart3 fs-5"></i>
              {cartCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              className="btn btn-light position-relative d-flex align-items-center gap-2"
              onClick={() => alert("Wishlist feature coming soon!")}
            >
              <i className="bi bi-heart fs-5"></i>
              {wishlist.length > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {wishlist.length}
                </span>
              )}
            </button>
            <button
              className="btn btn-light d-flex align-items-center gap-2"
              onClick={() => {
                // Check if user exists in any storage location
                const checkUserExists = () => {
                  try {
                    const loggedInUser = JSON.parse(localStorage.getItem("loggedInUser"));
                    if (loggedInUser?.id) return true;
                    
                    const userData = JSON.parse(localStorage.getItem("user"));
                    if (userData?.id) return true;
                    
                    const authData = JSON.parse(localStorage.getItem("auth"));
                    if (authData?.user?.id) return true;
                    
                    if (localStorage.getItem("user_id")) return true;
                    
                    return false;
                  } catch (e) {
                    return false;
                  }
                };
                
                if (checkUserExists()) {
                  window.location.href = "/profile";
                } else {
                  window.location.href = "/login";
                }
              }}
            >
              <i className="bi bi-person-circle fs-5"></i>
              {(() => {
                try {
                  const loggedInUser = JSON.parse(localStorage.getItem("loggedInUser"));
                  if (loggedInUser?.id) return "Profile";
                  
                  const userData = JSON.parse(localStorage.getItem("user"));
                  if (userData?.id) return "Profile";
                  
                  if (localStorage.getItem("user_id")) return "Profile";
                  
                  return "Login";
                } catch (e) {
                  return "Login";
                }
              })()}
            </button>
          </div>
          <div className="collapse navbar-collapse order-lg-1" id="navbarNav">
            <div
              className="input-group mx-lg-4 my-3 my-lg-0"
              style={{ maxWidth: "600px" }}
            >
              <input
                type="text"
                className="form-control"
                placeholder="Search for products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="btn btn-light">
                <i className="bi bi-search"></i>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Loading State */}
      {loading && (
        <div className="container text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading fresh products...</p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="container text-center py-5">
          <div className="alert alert-warning" role="alert">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
          </div>
          <button
            className="btn btn-primary mt-2"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
        </div>
      )}

      {/* Main Content */}
      {!loading && !error && (
        <>
          {/* Banner */}
          <div className="container my-4">
            <div className="banner-carousel custom-shadow">
              {banners.map((banner, index) => (
                <div
                  key={index}
                  className={`banner-slide ${
                    index === currentSlide ? "active" : ""
                  }`}
                  style={{
                    background: banner.bg,
                    backgroundImage: `url(${banner.bgImage})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    backgroundRepeat: "no-repeat",
                  }}
                >
                  <div className="banner-content">
                    <h1 className="display-4 fw-bold mb-3">{banner.title}</h1>
                    <p className="fs-4">{banner.subtitle}</p>
                    <button className="btn btn-light btn-lg mt-3 fw-bold">
                      Shop Now
                    </button>
                  </div>
                </div>
              ))}
              <div className="banner-indicators">
                {banners.map((_, index) => (
                  <div
                    key={index}
                    className={`banner-dot ${
                      index === currentSlide ? "active" : ""
                    }`}
                    onClick={() => setCurrentSlide(index)}
                  ></div>
                ))}
              </div>
            </div>
          </div>
          {/* Trust badges */}
          <div className="container my-4">
            <div className="row g-3">
              {[
                {
                  icon: "bi-shield-check",
                  color: "primary",
                  title: "100% Authentic",
                  desc: "Verified Farmers",
                },
                {
                  icon: "bi-truck",
                  color: "success",
                  title: "Fast Delivery",
                  desc: "24-48 Hours",
                },
                {
                  icon: "bi-award",
                  color: "warning",
                  title: "Best Quality",
                  desc: "Premium Selection",
                },
                {
                  icon: "bi-cash-coin",
                  color: "danger",
                  title: "Fair Prices",
                  desc: "Direct Trade",
                },
              ].map((badge, index) => (
                <div key={index} className="col-6 col-md-3">
                  <div className="trust-badge">
                    <i
                      className={`bi ${badge.icon} text-${badge.color} fs-1 mb-2`}
                    ></i>
                    <h6 className="fw-bold mb-1">{badge.title}</h6>
                    <small className="text-muted">{badge.desc}</small>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* FILTER BUTTON (MOBILE) */}
          <div className="container my-4 d-lg-none">
            <button
              className="btn btn-custom-primary w-100"
              onClick={() => setShowSidebar(true)}
            >
              <i className="bi bi-filter me-2"></i> Filters
            </button>
          </div>
          {/* OVERLAY when sidebar is open */}
          <div
            className={`sidebar-overlay ${showSidebar ? "show" : ""}`}
            onClick={() => setShowSidebar(false)}
          ></div>
          {/* MOBILE SIDEBAR */}
          <div
            className={`category-sidebar-mobile ${showSidebar ? "show" : ""}`}
          >
            <div className="sidebar-header d-flex justify-content-between align-items-center p-3 border-bottom">
              <h5 className="fw-bold mb-0">Filters</h5>
              <button
                className="btn btn-sm btn-light"
                onClick={() => setShowSidebar(false)}
              >
                <i className="bi bi-x-lg fs-5"></i>
              </button>
            </div>
            <div className="p-3">
              <h6 className="fw-bold mb-2">Categories</h6>
              <div className="d-flex flex-column gap-2 mb-3">
                {categories.map((cat) => (
                  <div
                    key={cat}
                    className={`category-chip-sidebar ${
                      selectedCategory === cat ? "active" : ""
                    }`}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setShowSidebar(false);
                    }}
                  >
                    {cat}
                  </div>
                ))}
              </div>
              <hr />
              <h6 className="fw-bold mb-2">Price Range</h6>
              <label className="text-muted small">₹0 - ₹{priceRange}</label>
              <input
                type="range"
                className="form-range"
                min="0"
                max="2000"
                step="100"
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
              />
              <hr />
              <h6 className="fw-bold mb-2">Sort By</h6>
              <select
                className="form-select mb-3"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="priceLow">Price: Low to High</option>
                <option value="priceHigh">Price: High to Low</option>
                <option value="rating">Rating</option>
                <option value="discount">Discount</option>
              </select>
              <hr />
              <button
                className="btn btn-outline-secondary w-100"
                onClick={() => {
                  setSelectedCategory("All");
                  setPriceRange(2000);
                  setSortBy("featured");
                  setSearchQuery("");
                  setShowSidebar(false);
                }}
              >
                <i className="bi bi-arrow-clockwise me-2"></i>
                Reset Filters
              </button>
            </div>
          </div>
          {/* DESKTOP SIDEBAR + PRODUCT GRID */}
          <div className="container mb-5">
            <div className="row">
              {/* DESKTOP SIDEBAR */}
              <div className="col-lg-3 d-none d-lg-block">
                <div className="category-sidebar-desktop custom-shadow">
                  <h5 className="fw-bold p-3 border-bottom">Filters</h5>
                  <div className="p-3">
                    <h6 className="fw-bold mb-2">Categories</h6>
                    {categories.map((cat) => (
                      <div
                        key={cat}
                        className={`category-chip-sidebar ${
                          selectedCategory === cat ? "active" : ""
                        }`}
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </div>
                    ))}
                    <hr />
                    <h6 className="fw-bold mt-3 mb-2">Price Range</h6>
                    <label className="text-muted small">
                      ₹0 - ₹{priceRange}
                    </label>
                    <input
                      type="range"
                      className="form-range"
                      min="0"
                      max="2000"
                      step="100"
                      value={priceRange}
                      onChange={(e) => setPriceRange(e.target.value)}
                    />
                    <hr />
                    <h6 className="fw-bold mt-3 mb-2">Sort By</h6>
                    <select
                      className="form-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                    >
                      <option value="featured">Featured</option>
                      <option value="priceLow">Price: Low to High</option>
                      <option value="priceHigh">Price: High to Low</option>
                      <option value="rating">Rating</option>
                      <option value="discount">Discount</option>
                    </select>
                    <hr />
                    <button
                      className="btn btn-outline-secondary w-100 mt-2"
                      onClick={() => {
                        setSelectedCategory("All");
                        setPriceRange(2000);
                        setSortBy("featured");
                        setSearchQuery("");
                      }}
                    >
                      <i className="bi bi-arrow-clockwise me-2"></i>
                      Reset Filters
                    </button>
                  </div>
                </div>
              </div>
              {/* PRODUCTS GRID */}
              <div className="col-lg-9">
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <h2 className="fw-bold mb-0">
                    {selectedCategory === "All"
                      ? "All Products"
                      : selectedCategory}
                    <small className="text-muted fs-6 ms-2">
                      ({filteredProducts.length} items)
                    </small>
                  </h2>
                  <div className="d-none d-md-block">
                    <small className="text-muted">
                      Showing {filteredProducts.length} of {products.length}{" "}
                      products
                    </small>
                  </div>
                </div>
                {/* PRODUCT CARDS */}
                {filteredProducts.length === 0 ? (
                  <div className="text-center py-5">
                    <i className="bi bi-search display-1 text-muted mb-3"></i>
                    <h4 className="text-muted">No products found</h4>
                    <p className="text-muted">
                      Try adjusting your filters or search terms
                    </p>
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setSelectedCategory("All");
                        setPriceRange(2000);
                        setSortBy("featured");
                        setSearchQuery("");
                      }}
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="row g-4">
                    {filteredProducts.map((product) => (
                      <div key={product.id} className="col-6 col-md-4 col-lg-4">
                        <div className="card h-100 border-0 custom-shadow custom-shadow-hover">
                          <div className="position-relative">
                            <div className="product-img-wrapper">
                              {renderProductImage(product)}
                              {/* Hidden fallback emoji */}
                              <span
                                className="product-emoji-fallback"
                                style={{ display: "none", fontSize: "3rem" }}
                              >
                                {product.image || "🌾"}
                              </span>
                              {product.organic && (
                                <div className="organic-badge">ORGANIC</div>
                              )}
                            </div>
                            <button
                              className={`wishlist-btn ${
                                wishlist.find((item) => item.id === product.id)
                                  ? "wishlist-active"
                                  : ""
                              }`}
                              onClick={() => toggleWishlist(product)}
                            >
                              <i
                                className={`bi ${
                                  wishlist.find(
                                    (item) => item.id === product.id
                                  )
                                    ? "bi-heart-fill"
                                    : "bi-heart"
                                } fs-5`}
                              ></i>
                            </button>
                            {product.discount > 0 && (
                              <div className="badge-corner">
                                <div className="discount-badge">
                                  {product.discount}% OFF
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="card-body d-flex flex-column">
                            <h6 className="card-title fw-bold mb-2 text-truncate">
                              {product.name}
                            </h6>
                            <div className="d-flex align-items-center gap-2 mb-2">
                              <span className="rating-badge">
                                {product.rating}{" "}
                                <i className="bi bi-star-fill"></i>
                              </span>
                              <small className="text-muted">
                                ({product.reviews})
                              </small>
                            </div>
                            <div className="mb-2">
                              <div className="d-flex align-items-center gap-2 flex-wrap">
                                <span className="price-current">
                                  ₹{product.price}
                                </span>
                                {product.originalPrice > product.price && (
                                  <>
                                    <span className="price-original">
                                      ₹{product.originalPrice}
                                    </span>
                                    <span className="price-discount">
                                      {product.discount}% off
                                    </span>
                                  </>
                                )}
                              </div>
                              <small className="text-muted">per kg</small>
                            </div>
                            <div className="mb-3">
                              <small className="text-muted">
                                <i className="bi bi-geo-alt-fill text-danger"></i>{" "}
                                {product.location}
                              </small>
                              <br />
                              <small
                                className={`stock-badge ${
                                  product.stock > 50
                                    ? "text-success"
                                    : product.stock > 20
                                    ? "text-warning"
                                    : "text-danger"
                                }`}
                              >
                                {product.stock > 50
                                  ? "✓ In Stock"
                                  : product.stock > 20
                                  ? "⚠ Limited Stock"
                                  : product.stock > 0
                                  ? "⚡ Only Few Left"
                                  : "❌ Out of Stock"}
                              </small>
                            </div>
                            <button
                              className="btn btn-custom-primary w-100 mt-auto"
                              onClick={() => addToCart(product)}
                              disabled={product.stock <= 0}
                            >
                              <i className="bi bi-cart-plus me-2"></i>
                              {product.stock <= 0
                                ? "Out of Stock"
                                : "Add to Cart"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
      {/* CART SIDEBAR */}
      {showCart && (
        <div
          className="cart-overlay"
          onClick={() => {
            if (checkoutStep === "cart") {
              setShowCart(false);
            } else if (checkoutStep === "success") {
              setShowCart(false);
              setCheckoutStep("cart");
              setOrderSuccess(null);
            } else {
              setCheckoutStep("cart");
            }
          }}
        ></div>
      )}
      <div className={`cart-sidebar ${showCart ? "show" : ""}`}>
        {renderCheckoutStep()}
      </div>

      {/* Add CSS for payment options */}
      <style>{`
        .payment-options {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          margin-bottom: 1.5rem;
        }
        
        .payment-option {
          display: flex;
          align-items: center;
          padding: 1rem;
          border: 2px solid #dee2e6;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        
        .payment-option:hover {
          border-color: #667eea;
          background-color: #f8f9fa;
        }
        
        .payment-option.selected {
          border-color: #667eea;
          background-color: rgba(102, 126, 234, 0.1);
        }
        
        .success-icon {
          animation: scaleIn 0.5s ease;
        }
        
        @keyframes scaleIn {
          0% {
            transform: scale(0);
          }
          70% {
            transform: scale(1.2);
          }
          100% {
            transform: scale(1);
          }
        }
        
        @media (max-width: 768px) {
          .payment-option {
            padding: 0.75rem;
          }
        }
      `}</style>
    </div>
  );
};

export default Marketplace;