// One helper for every request to our Express API (the server folder).
const API_URL = 'http://localhost:5000/api';

// Examples:
//   api('/services')                                  GET
//   api('/auth/login', 'POST', { phone, password })   POST with a JSON body
export async function api(path, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };

  // If the user is logged in, send the token so the server knows who is asking
  const token = localStorage.getItem('token');
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Please try again in a moment.');
  }

  const data = await res.json();
  if (!res.ok) {
    // The server sends { message: '...' } when something is wrong
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}
