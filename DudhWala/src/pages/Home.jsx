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

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchProducts() {
      try {
        const data = await graphqlRequest(GET_PRODUCTS);
        setProducts(data.products);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, []);

  if (loading) return <div className="container"><p>Loading products...</p></div>;
  if (error) return <div className="container"><p className="error">Error: {error}</p></div>;

  return (
    <div className="container">
      <div className="hero-section">
        <h1>DudhWala - Fresh Milk Delivery</h1>
        <p className="subtitle">Pure, farm-fresh milk delivered to your doorstep every morning</p>
      </div>

      <div className="features-section">
        <div className="feature-card">
          <div className="feature-icon">🥛</div>
          <h3>100% Pure</h3>
          <p>Directly from verified dairy farms</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">🚚</div>
          <h3>Daily Delivery</h3>
          <p>Fresh milk at your doorstep every morning</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">💯</div>
          <h3>Quality Assured</h3>
          <p>Tested for purity and freshness</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">🔒</div>
          <h3>Secure Payment</h3>
          <p>Safe and encrypted transactions</p>
        </div>
      </div>

      <h2 className="section-title">Our Products</h2>
      <div className="products-grid">
        {products.map(product => (
          <div key={product.id} className="product-card">
            <div className="product-icon">🥛</div>
            <h3>{product.name}</h3>
            <p className="price">₹{product.price_per_unit} / {product.unit}</p>
          </div>
        ))}
      </div>

      <div className="action-buttons">
        <button 
          className="btn btn-primary btn-large" 
          onClick={() => navigate('/buy-now')}
        >
          Buy Now
        </button>
        <button 
          className="btn btn-secondary btn-large" 
          onClick={() => navigate('/subscribe')}
        >
          Subscribe & Save
        </button>
      </div>

      <div className="testimonials-section">
        <h2 className="section-title">What Our Customers Say</h2>
        <div className="testimonials-grid">
          <div className="testimonial-card">
            <div className="stars">⭐⭐⭐⭐⭐</div>
            <p>"Best quality milk in the area. Never missed a delivery!"</p>
            <p className="customer-name">- Priya Sharma</p>
          </div>
          <div className="testimonial-card">
            <div className="stars">⭐⭐⭐⭐⭐</div>
            <p>"Fresh and pure milk every morning. Highly recommended!"</p>
            <p className="customer-name">- Rajesh Kumar</p>
          </div>
          <div className="testimonial-card">
            <div className="stars">⭐⭐⭐⭐⭐</div>
            <p>"Excellent service and quality. My family loves it!"</p>
            <p className="customer-name">- Anjali Patel</p>
          </div>
        </div>
      </div>

      <div className="stats-section">
        <div className="stat-item">
          <div className="stat-number">5000+</div>
          <div className="stat-label">Happy Customers</div>
        </div>
        <div className="stat-item">
          <div className="stat-number">50+</div>
          <div className="stat-label">Societies Served</div>
        </div>
        <div className="stat-item">
          <div className="stat-number">10000+</div>
          <div className="stat-label">Daily Deliveries</div>
        </div>
        <div className="stat-item">
          <div className="stat-number">100%</div>
          <div className="stat-label">Pure & Fresh</div>
        </div>
      </div>
    </div>
  );
}
