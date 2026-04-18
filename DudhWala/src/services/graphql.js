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
