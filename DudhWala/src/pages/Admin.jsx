import { useState, useEffect } from 'react';
import { graphqlRequest } from '../services/graphql';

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
    }
    orders {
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

export default function Admin() {
  const [customers, setCustomers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [societiesList, setSocietiesList] = useState([]);
  const [societies, setSocieties] = useState({});
  const [products, setProducts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddSociety, setShowAddSociety] = useState(false);
  const [selectedSociety, setSelectedSociety] = useState('all');

  const [newSociety, setNewSociety] = useState({
    name: '',
    area: '',
    city: ''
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
    fetchData();
  }, []);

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
      <h1>Admin Dashboard</h1>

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
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map(order => {
                const customer = customers.find(c => c.id === order.customer_id);
                return (
                  <tr key={order.id}>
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
                  </tr>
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
