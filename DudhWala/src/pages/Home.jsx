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
      <h1>DudhWala - Fresh Milk Delivery</h1>
      <p className="subtitle">Subscribe to daily fresh milk delivery</p>
      
      <div className="products-grid">
        {products.map(product => (
          <div key={product.id} className="product-card">
            <h3>{product.name}</h3>
            <p className="price">₹{product.price_per_unit} / {product.unit}</p>
          </div>
        ))}
      </div>

      <div className="action-buttons">
        <button 
          className="btn btn-primary" 
          onClick={() => navigate('/buy-now')}
        >
          Buy Now
        </button>
        <button 
          className="btn btn-secondary" 
          onClick={() => navigate('/subscribe')}
        >
          Subscribe
        </button>
      </div>
    </div>
  );
}
