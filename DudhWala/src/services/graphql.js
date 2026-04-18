export async function graphqlRequest(query, variables = {}) {
  const res = await fetch(import.meta.env.VITE_HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": import.meta.env.VITE_HASURA_ADMIN_SECRET
    },
    body: JSON.stringify({ query, variables })
  });
  
  const json = await res.json();
  
  if (json.errors) {
    throw new Error(json.errors[0].message);
  }
  
  return json.data;
}

export function graphqlSubscription(query, variables = {}, onData, onError) {
  const url = import.meta.env.VITE_HASURA_URL.replace('http', 'ws');
  const ws = new WebSocket(url, 'graphql-ws');
  
  let isReady = false;
  
  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'connection_init', payload: {
      headers: {
        'x-hasura-admin-secret': import.meta.env.VITE_HASURA_ADMIN_SECRET
      }
    }}));
  };
  
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    
    if (data.type === 'connection_ack') {
      isReady = true;
      ws.send(JSON.stringify({
        id: '1',
        type: 'start',
        payload: {
          query,
          variables
        }
      }));
    } else if (data.type === 'data' && data.payload?.data) {
      onData(data.payload.data);
    } else if (data.type === 'error') {
      onError?.(data.payload);
    }
  };
  
  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
    onError?.(error);
  };
  
  return () => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ id: '1', type: 'stop' }));
      ws.close();
    } else {
      ws.close();
    }
  };
}
