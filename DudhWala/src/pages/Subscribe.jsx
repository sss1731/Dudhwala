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

const CHECK_SOCIETY = `
  query CheckSociety($name: String!) {
    societies(where: {name: {_eq: $name}}) {
      id
    }
  }
`;

const INSERT_SOCIETY = `
  mutation InsertSociety($name: String!, $area: String!, $city: String!) {
    insert_societies_one(object: {name: $name, area: $area, city: $city}) {
      id
    }
  }
`;

const INSERT_CUSTOMER = `
  mutation InsertCustomer($name: String!, $phone: String!, $society_id: uuid!, $flat_number: String!) {
    insert_customers_one(object: {name: $name, phone: $phone, society_id: $society_id, flat_number: $flat_number}) {
      id
    }
  }
`;

const INSERT_SUBSCRIPTION = `
  mutation InsertSubscription($customer_id: uuid!, $product_id: uuid!, $quantity: numeric!, $start_date: date!) {
    insert_subscriptions_one(object: {
      customer_id: $customer_id, 
      product_id: $product_id, 
      quantity: $quantity, 
      start_date: $start_date,
      is_active: true,
      delivery_time: "morning"
    }) {
      id
    }
  }
`;

export default function Subscribe() {
  const [products, setProducts] = useState([]);
  const [societies, setSocieties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    societyId: '',
    flatNumber: '',
    productId: '',
    quantity: 1,
    startDate: new Date().toISOString().split('T')[0]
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
        if (productsData.products.length > 0) {
          setFormData(prev => ({ ...prev, productId: productsData.products[0].id }));
        }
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Insert customer
      const newCustomer = await graphqlRequest(INSERT_CUSTOMER, {
        name: formData.name,
        phone: formData.phone,
        society_id: formData.societyId,
        flat_number: formData.flatNumber
      });

      // Insert subscription
      await graphqlRequest(INSERT_SUBSCRIPTION, {
        customer_id: newCustomer.insert_customers_one.id,
        product_id: formData.productId,
        quantity: parseFloat(formData.quantity),
        start_date: formData.startDate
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
          <h2>✓ Subscription Created!</h2>
          <p>Redirecting to home...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Subscribe to Milk Delivery</h1>
      
      {error && <p className="error">{error}</p>}
      
      <form onSubmit={handleSubmit} className="subscribe-form">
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
          <label>Product *</label>
          <select
            name="productId"
            value={formData.productId}
            onChange={handleChange}
            required
          >
            {products.map(product => (
              <option key={product.id} value={product.id}>
                {product.name} - ₹{product.price_per_unit}/{product.unit}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Quantity *</label>
          <input
            type="number"
            name="quantity"
            value={formData.quantity}
            onChange={handleChange}
            min="1"
            step="0.5"
            required
          />
        </div>

        <div className="form-group">
          <label>Start Date *</label>
          <input
            type="date"
            name="startDate"
            value={formData.startDate}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Creating Subscription...' : 'Subscribe'}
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
  );
}
