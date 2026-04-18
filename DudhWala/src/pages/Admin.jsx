import { useState, useEffect } from 'react';
import React from 'react';
import { graphqlRequest, graphqlSubscription } from '../services/graphql';

const ADMIN_PASSWORD = '12354';

const GET_ADMIN_DATA = `
  query GetAdminData {
    customers {
      id
      name
      phone
      flat_number
      society_id
    }
    societies {
      id
      name
      area
      city
    }
    subscriptions {
      id
      quantity
      start_date
      is_active
      customer_id
      product_id
    }
    products {
      id
      name
      description
      price_per_unit
      unit
      is_active
    }
    orders(order_by: {created_at: desc}) {
      id
      delivery_date
      total_amount
      delivery_charge
      status
      customer_id
      items
      created_at
    }
  }
`;

const SUBSCRIBE_NEW_ORDERS = `
  subscription SubscribeNewOrders {
    orders(order_by: {created_at: desc}, limit: 1) {
      id
      delivery_date
      total_amount
      delivery_charge
      status
      customer_id
      items
      created_at
    }
  }
`;

const INSERT_SOCIETY = `
  mutation InsertSociety($name: String!, $area: String!, $city: String!) {
    insert_societies_one(object: {name: $name, area: $area, city: $city}) {
      id
      name
      area
      city
    }
  }
`;

const INSERT_PRODUCT = `
  mutation InsertProduct($name: String!, $description: String, $price_per_unit: numeric!, $unit: String!) {
    insert_products_one(object: {
      name: $name, 
      description: $description, 
      price_per_unit: $price_per_unit, 
      unit: $unit,
      is_active: true
    }) {
      id
      name
      description
      price_per_unit
      unit
      is_active
    }
  }
`;

const UPDATE_PRODUCT = `
  mutation UpdateProduct($id: uuid!, $is_active: Boolean!) {
    update_products_by_pk(pk_columns: {id: $id}, _set: {is_active: $is_active}) {
      id
      is_active
    }
  }
`;

export default function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  
  const [customers, setCustomers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [societiesList, setSocietiesList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [societies, setSocieties] = useState({});
  const [products, setProducts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddSociety, setShowAddSociety] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [selectedSociety, setSelectedSociety] = useState('all');
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [expandedOrder, setExpandedOrder] = useState(null);

  const [newSociety, setNewSociety] = useState({
    name: '',
    area: '',
    city: ''
  });

  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price_per_unit: '',
    unit: 'litre'
  });

  const fetchData = async () => {
    try {
      const data = await graphqlRequest(GET_ADMIN_DATA);
      
      // Create lookup maps
      const societyMap = {};
      data.societies.forEach(s => societyMap[s.id] = s.name);
      
      const productMap = {};
      data.products.forEach(p => productMap[p.id] = p.name);
      
      setSocieties(societyMap);
      setSocietiesList(data.societies);
      setProducts(productMap);
      setProductsList(data.products);
      setCustomers(data.customers);
      setSubscriptions(data.subscriptions);
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || customers.length === 0) return;
    
    // Setup subscription for new orders
    const unsubscribe = graphqlSubscription(
      SUBSCRIBE_NEW_ORDERS,
      {},
      (data) => {
        const newOrder = data.orders[0];
        if (newOrder && !orders.find(o => o.id === newOrder.id)) {
          setOrders(prev => [newOrder, ...prev]);
          
          // Add notification
          const customer = customers.find(c => c.id === newOrder.customer_id);
          setNotifications(prev => [{
            id: newOrder.id,
            message: `New order from ${customer?.name || 'Customer'}`,
            amount: newOrder.total_amount,
            time: new Date(newOrder.created_at).toLocaleTimeString(),
            read: false
          }, ...prev]);
          
          // Play notification sound (optional)
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('New Order!', {
              body: `Order of ₹${newOrder.total_amount} received`,
              icon: '🥛'
            });
          }
        }
      },
      (error) => {
        console.error('Subscription error:', error);
      }
    );
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    
    return () => unsubscribe();
  }, [isAuthenticated, customers]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('Invalid password');
    }
  };

  const handleAddSociety = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await graphqlRequest(INSERT_SOCIETY, newSociety);
      setNewSociety({ name: '', area: '', city: '' });
      setShowAddSociety(false);
      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await graphqlRequest(INSERT_PRODUCT, {
        ...newProduct,
        price_per_unit: parseFloat(newProduct.price_per_unit)
      });
      setNewProduct({ name: '', description: '', price_per_unit: '', unit: 'litre' });
      setShowAddProduct(false);
      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleProductStatus = async (productId, currentStatus) => {
    setError(null);
    try {
      await graphqlRequest(UPDATE_PRODUCT, {
        id: productId,
        is_active: !currentStatus
      });
      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container">
        <div className="login-container">
          <h1>Admin Login</h1>
          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
              />
            </div>
            {authError && <p className="error">{authError}</p>}
            <button type="submit" className="btn btn-primary">Login</button>
          </form>
        </div>
      </div>
    );
  }

  if (loading) return <div className="container"><p>Loading admin data...</p></div>;
  if (error) return <div className="container"><p className="error">Error: {error}</p></div>;

  // Filter data by selected society
  const filteredCustomers = selectedSociety === 'all' 
    ? customers 
    : customers.filter(c => c.society_id === selectedSociety);
  
  const filteredSubscriptions = selectedSociety === 'all'
    ? subscriptions
    : subscriptions.filter(sub => {
        const customer = customers.find(c => c.id === sub.customer_id);
        return customer?.society_id === selectedSociety;
      });

  const filteredOrders = selectedSociety === 'all'
    ? orders
    : orders.filter(order => {
        const customer = customers.find(c => c.id === order.customer_id);
        return customer?.society_id === selectedSociety;
      });

  return (
    <div className="container">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <div className="header-actions">
          <button 
            className="btn-notification"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            🔔 Notifications
            {notifications.filter(n => !n.read).length > 0 && (
              <span className="notification-badge">
                {notifications.filter(n => !n.read).length}
              </span>
            )}
          </button>
          <button 
            className="btn btn-secondary"
            onClick={() => setIsAuthenticated(false)}
          >
            Logout
          </button>
        </div>
      </div>

      {showNotifications && (
        <div className="notifications-panel">
          <div className="notifications-header">
            <h3>Recent Notifications</h3>
            <button 
              className="btn-clear"
              onClick={() => setNotifications(prev => prev.map(n => ({...n, read: true})))}
            >
              Mark all as read
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="no-notifications">No new notifications</p>
          ) : (
            <div className="notifications-list">
              {notifications.map(notif => (
                <div 
                  key={notif.id} 
                  className={`notification-item ${notif.read ? 'read' : 'unread'}`}
                >
                  <div className="notification-content">
                    <p className="notification-message">{notif.message}</p>
                    <p className="notification-amount">Amount: ₹{notif.amount}</p>
                  </div>
                  <span className="notification-time">{notif.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <section className="admin-section">
        <div className="section-header">
          <h2>Products ({productsList.length})</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setShowAddProduct(!showAddProduct)}
          >
            {showAddProduct ? 'Cancel' : 'Add Product'}
          </button>
        </div>

        {showAddProduct && (
          <form onSubmit={handleAddProduct} className="add-society-form">
            <div className="form-row">
              <input
                type="text"
                placeholder="Product Name"
                value={newProduct.name}
                onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="Description"
                value={newProduct.description}
                onChange={(e) => setNewProduct({...newProduct, description: e.target.value})}
              />
              <input
                type="number"
                step="0.01"
                placeholder="Price per unit"
                value={newProduct.price_per_unit}
                onChange={(e) => setNewProduct({...newProduct, price_per_unit: e.target.value})}
                required
              />
              <select
                value={newProduct.unit}
                onChange={(e) => setNewProduct({...newProduct, unit: e.target.value})}
              >
                <option value="litre">Litre</option>
                <option value="kg">Kg</option>
                <option value="piece">Piece</option>
                <option value="packet">Packet</option>
              </select>
              <button type="submit" className="btn btn-primary">Add</button>
            </div>
          </form>
        )}

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Price</th>
                <th>Unit</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {productsList.map(product => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.description || '-'}</td>
                  <td>₹{product.price_per_unit}</td>
                  <td>{product.unit}</td>
                  <td>
                    <span className={`status ${product.is_active ? 'active' : 'inactive'}`}>
                      {product.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button 
                      className="btn-toggle"
                      onClick={() => toggleProductStatus(product.id, product.is_active)}
                    >
                      {product.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-section">
        <div className="section-header">
          <h2>Societies ({societiesList.length})</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setShowAddSociety(!showAddSociety)}
          >
            {showAddSociety ? 'Cancel' : 'Add Society'}
          </button>
        </div>

        {showAddSociety && (
          <form onSubmit={handleAddSociety} className="add-society-form">
            <div className="form-row">
              <input
                type="text"
                placeholder="Society Name"
                value={newSociety.name}
                onChange={(e) => setNewSociety({...newSociety, name: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="Area"
                value={newSociety.area}
                onChange={(e) => setNewSociety({...newSociety, area: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="City"
                value={newSociety.city}
                onChange={(e) => setNewSociety({...newSociety, city: e.target.value})}
                required
              />
              <button type="submit" className="btn btn-primary">Add</button>
            </div>
          </form>
        )}

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Area</th>
                <th>City</th>
              </tr>
            </thead>
            <tbody>
              {societiesList.map(society => (
                <tr key={society.id}>
                  <td>{society.name}</td>
                  <td>{society.area}</td>
                  <td>{society.city}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="filter-section">
        <label>Filter by Society:</label>
        <select 
          value={selectedSociety} 
          onChange={(e) => setSelectedSociety(e.target.value)}
          className="society-filter"
        >
          <option value="all">All Societies</option>
          {societiesList.map(society => (
            <option key={society.id} value={society.id}>
              {society.name}
            </option>
          ))}
        </select>
      </div>

      <section className="admin-section">
        <h2>Customers ({filteredCustomers.length})</h2>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Society</th>
                <th>Flat</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map(customer => (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.phone}</td>
                  <td>{societies[customer.society_id] || 'N/A'}</td>
                  <td>{customer.flat_number || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-section">
        <h2>Orders ({filteredOrders.length})</h2>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Delivery</th>
                <th>Date</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map(order => {
                const customer = customers.find(c => c.id === order.customer_id);
                const isExpanded = expandedOrder === order.id;
                return (
                  <React.Fragment key={order.id}>
                    <tr>
                      <td>{customer?.name || 'N/A'}</td>
                      <td>{order.items?.length || 0} items</td>
                      <td>₹{order.total_amount}</td>
                      <td className={order.delivery_charge === 0 ? 'free' : ''}>
                        {order.delivery_charge === 0 ? 'FREE' : `₹${order.delivery_charge}`}
                      </td>
                      <td>{new Date(order.delivery_date).toLocaleDateString()}</td>
                      <td>
                        <span className={`status ${order.status === 'delivered' ? 'active' : 'inactive'}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <button 
                          className="btn-toggle"
                          onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                        >
                          {isExpanded ? 'Hide' : 'View'}
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="order-details-row">
                        <td colSpan="7">
                          <div className="order-details">
                            <h4>Order Items:</h4>
                            <div className="order-items-grid">
                              {order.items?.map((item, idx) => (
                                <div key={`${order.id}-item-${idx}`} className="order-item-card">
                                  <div className="item-name">{item.product_name}</div>
                                  <div className="item-details">
                                    <span>Qty: {item.quantity}</span>
                                    <span>Price: ₹{item.price}</span>
                                    <span className="item-total">Total: ₹{item.quantity * item.price}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="order-summary-details">
                              <p><strong>Customer:</strong> {customer?.name}</p>
                              <p><strong>Phone:</strong> {customer?.phone}</p>
                              <p><strong>Address:</strong> {societies[customer?.society_id]}, Flat {customer?.flat_number}</p>
                              <p><strong>Order Time:</strong> {new Date(order.created_at).toLocaleString()}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-section">
        <h2>Subscriptions ({filteredSubscriptions.length})</h2>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Product</th>
                <th>Quantity</th>
                <th>Start Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubscriptions.map(sub => {
                const customer = customers.find(c => c.id === sub.customer_id);
                return (
                  <tr key={sub.id}>
                    <td>{customer?.name || 'N/A'}</td>
                    <td>{products[sub.product_id] || 'N/A'}</td>
                    <td>{sub.quantity}</td>
                    <td>{new Date(sub.start_date).toLocaleDateString()}</td>
                    <td>
                      <span className={`status ${sub.is_active ? 'active' : 'inactive'}`}>
                        {sub.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
