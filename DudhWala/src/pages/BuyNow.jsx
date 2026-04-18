import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { graphqlRequest } from '../services/graphql';

const GET_PRODUCTS = `
  query GetProducts {
    products(where: {is_active: {_eq: true}}) {
      id
      name
      price_per_unit
      unit
    }
  }
`;

const GET_SOCIETIES = `
  query GetSocieties {
    societies(order_by: {name: asc}) {
      id
      name
      area
      city
    }
  }
`;

const INSERT_CUSTOMER = `
  mutation InsertCustomer($name: String!, $phone: String!, $society_id: uuid!, $flat_number: String!) {
    insert_customers_one(
      object: {name: $name, phone: $phone, society_id: $society_id, flat_number: $flat_number}
      on_conflict: {constraint: customers_phone_key, update_columns: [name, society_id, flat_number]}
    ) {
      id
    }
  }
`;

const INSERT_ORDER = `
  mutation InsertOrder($customer_id: uuid!, $items: jsonb!, $total_amount: numeric!, $delivery_charge: numeric!, $delivery_date: date!) {
    insert_orders_one(object: {
      customer_id: $customer_id,
      items: $items,
      total_amount: $total_amount,
      delivery_charge: $delivery_charge,
      delivery_date: $delivery_date,
      quantity: 1,
      status: "pending"
    }) {
      id
    }
  }
`;

export default function BuyNow() {
  const [products, setProducts] = useState([]);
  const [societies, setSocieties] = useState([]);
  const [cart, setCart] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    societyId: '',
    flatNumber: '',
    deliveryDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    async function fetchData() {
      try {
        const [productsData, societiesData] = await Promise.all([
          graphqlRequest(GET_PRODUCTS),
          graphqlRequest(GET_SOCIETIES)
        ]);
        setProducts(productsData.products);
        setSocieties(societiesData.societies);
        if (societiesData.societies.length > 0) {
          setFormData(prev => ({ ...prev, societyId: societiesData.societies[0].id }));
        }
      } catch (err) {
        setError(err.message);
      }
    }
    fetchData();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const updateCart = (productId, quantity) => {
    setCart(prev => {
      const newCart = { ...prev };
      if (quantity <= 0) {
        delete newCart[productId];
      } else {
        newCart[productId] = quantity;
      }
      return newCart;
    });
  };

  const calculateTotal = () => {
    return Object.entries(cart).reduce((total, [productId, quantity]) => {
      const product = products.find(p => p.id === productId);
      return total + (product ? product.price_per_unit * quantity : 0);
    }, 0);
  };

  const getDeliveryCharge = (subtotal) => {
    return subtotal >= 100 ? 0 : 10;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const subtotal = calculateTotal();
    if (subtotal === 0) {
      setError('Please add items to cart');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const deliveryCharge = getDeliveryCharge(subtotal);
      const total = subtotal + deliveryCharge;

      // Insert/update customer
      const customerResult = await graphqlRequest(INSERT_CUSTOMER, {
        name: formData.name,
        phone: formData.phone,
        society_id: formData.societyId,
        flat_number: formData.flatNumber
      });

      // Prepare order items
      const items = Object.entries(cart).map(([productId, quantity]) => {
        const product = products.find(p => p.id === productId);
        return {
          product_id: productId,
          product_name: product.name,
          quantity,
          price: product.price_per_unit
        };
      });

      // Insert order
      await graphqlRequest(INSERT_ORDER, {
        customer_id: customerResult.insert_customers_one.id,
        items: items,
        total_amount: total,
        delivery_charge: deliveryCharge,
        delivery_date: formData.deliveryDate
      });

      setSuccess(true);
      setTimeout(() => navigate('/'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="container">
        <div className="success-message">
          <h2>✓ Order Placed Successfully!</h2>
          <p>Redirecting to home...</p>
        </div>
      </div>
    );
  }

  const subtotal = calculateTotal();
  const deliveryCharge = getDeliveryCharge(subtotal);
  const total = subtotal + deliveryCharge;

  return (
    <div className="container">
      <h1>Buy Now</h1>
      
      {error && <p className="error">{error}</p>}
      
      <div className="buy-now-layout">
        <div className="products-section">
          <h2>Select Products</h2>
          <div className="products-list">
            {products.map(product => (
              <div key={product.id} className="product-item">
                <div className="product-info">
                  <h3>{product.name}</h3>
                  <p className="price">₹{product.price_per_unit}/{product.unit}</p>
                </div>
                <div className="quantity-control">
                  <button 
                    onClick={() => updateCart(product.id, (cart[product.id] || 0) - 0.5)}
                    className="btn-qty"
                  >
                    -
                  </button>
                  <span className="quantity">{cart[product.id] || 0}</span>
                  <button 
                    onClick={() => updateCart(product.id, (cart[product.id] || 0) + 0.5)}
                    className="btn-qty"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h3>Order Summary</h3>
            <div className="summary-row">
              <span>Subtotal:</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Charge:</span>
              <span className={deliveryCharge === 0 ? 'free' : ''}>
                {deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge}`}
              </span>
            </div>
            {subtotal < 100 && subtotal > 0 && (
              <p className="delivery-note">Add ₹{(100 - subtotal).toFixed(2)} more for free delivery</p>
            )}
            <div className="summary-row total">
              <span>Total:</span>
              <span>₹{total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Delivery Details</h2>
          <form onSubmit={handleSubmit} className="buy-now-form">
            <div className="form-group">
              <label>Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Phone *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Society *</label>
              <select
                name="societyId"
                value={formData.societyId}
                onChange={handleChange}
                required
              >
                <option value="">Select Society</option>
                {societies.map(society => (
                  <option key={society.id} value={society.id}>
                    {society.name} - {society.area}, {society.city}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Flat Number *</label>
              <input
                type="text"
                name="flatNumber"
                value={formData.flatNumber}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Delivery Date *</label>
              <input
                type="date"
                name="deliveryDate"
                value={formData.deliveryDate}
                onChange={handleChange}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading || subtotal === 0}>
              {loading ? 'Placing Order...' : `Place Order - ₹${total.toFixed(2)}`}
            </button>
            
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={() => navigate('/')}
            >
              Cancel
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
