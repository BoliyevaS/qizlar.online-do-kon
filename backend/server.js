const http = require("http");
const { URL } = require("url");

const PORT = 3000;

const products = [
  { id: 1, name: "Ko'ylak", category: "kiyim", price: 180000, stock: 12 },
  { id: 2, name: "Sumka", category: "aksessuar", price: 120000, stock: 8 },
  { id: 3, name: "Krossovka", category: "poyabzal", price: 250000, stock: 5 },
  { id: 4, name: "Rumor sumka", category: "aksessuar", price: 95000, stock: 15 }
];

const orders = [];

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString("utf-8");
    });
    req.on("end", () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Noto'g'ri JSON format"));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    return sendJson(res, 204, {});
  }

  const parsedUrl = new URL(req.url, http://localhost:${PORT});
  const pathname = parsedUrl.pathname;

  // 1. Mahsulotlar ro'yxati + kategoriya bo'yicha filter
  if (req.method === "GET" && pathname === "/api/products") {
    const category = parsedUrl.searchParams.get("category");
    const filtered =
      category && category !== "all"
        ? products.filter((p) => p.category.toLowerCase() === category.toLowerCase())
        : products;

    return sendJson(res, 200, {
      ok: true,
      count: filtered.length,
      products: filtered
    });
  }

  // 2. Bitta mahsulotni ID orqali olish
  if (req.method === "GET" && pathname.startsWith("/api/products/")) {
    const id = Number(pathname.split("/").pop());
    const item = products.find((p) => p.id === id);

    if (!item) {
      return sendJson(res, 404, { ok: false, error: "Mahsulot topilmadi" });
    }
    return sendJson(res, 200, { ok: true, product: item });
  }

  // 3. Buyurtma yaratish (validatsiya + umumiy summa hisoblash)
  if (req.method === "POST" && pathname === "/api/orders") {
    try {
      const { customerName, items } = await parseBody(req);

      if (!customerName  !Array.isArray(items)  items.length === 0) {
        return sendJson(res, 400, {
          ok: false,
          error: "Mijoz ismi va kamida bitta mahsulot kerak"
        });
      }

      let totalPrice = 0;
      const detailedItems = [];

      for (const entry of items) {
        const product = products.find((p) => p.id === Number(entry.productId));
        const qty = Number(entry.quantity || 1);

        if (!product || qty <= 0) {
          return sendJson(res, 400, {
            ok: false,
            error: "Mahsulot ID yoki miqdori noto'g'ri"
          });
        }
        if (product.stock < qty) {
          return sendJson(res, 400, {
            ok: false,
            error: "${product.name}" dan omborda yetarli miqdor yo'q
          });
        }

        product.stock -= qty;
        const subtotal = product.price * qty;
        totalPrice += subtotal;

        detailedItems.push({
          productId: product.id,
          name: product.name,
          quantity: qty,
          subtotal
        });
      }

      const newOrder = {
        id: orders.length + 1,
        customerName: customerName.trim(),
        items: detailedItems,
        totalPrice,
        createdAt: new Date().toISOString()
      };

      orders.push(newOrder);
      return sendJson(res, 201, { ok: true, order: newOrder });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // 4. Buyurtmalar ro'yxati
  if (req.method === "GET" && pathname === "/api/orders") {
    return sendJson(res, 200, { ok: true, count: orders.length, orders });
  }
return sendJson(res, 404, { ok: false, error: "Manzil topilmadi" });
});

server.listen(PORT, () => {
  console.log(qizlar.online-do-kon backend: http://localhost:${PORT});
});
