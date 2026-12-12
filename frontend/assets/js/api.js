// API bilan ishlash uchun yagona modul.
// Barcha ma'lumotlar (mahsulotlar, kategoriyalar, buyurtmalar) shu yerdan olinadi —
// frontendda hech qanday "qattiq yozilgan" mahsulot yo'q.

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function buildUrl(path, params) {
  const url = new URL('/api' + path, window.location.origin);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
    }
  }
  return url;
}

export async function request(method, path, { params, body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Server bilan aloqa yo'q. Internet aloqangizni tekshirib, qayta urinib ko'ring.");
  }

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message =
      data?.error ||
      (res.status >= 500 ? "Serverda vaqtinchalik nosozlik. Birozdan so'ng urinib ko'ring." : "So'rov bajarilmadi");
    throw new ApiError(res.status, message, data?.details);
  }
  return data;
}

export const api = {
  categories: () => request('GET', '/categories'),
  products: (params) => request('GET', '/products', { params }),
  product: (slug) => request('GET', `/products/${encodeURIComponent(slug)}`),
  createOrder: (order) => request('POST', '/orders', { body: order }),
  order: (id) => request('GET', `/orders/${encodeURIComponent(id)}`),
};
