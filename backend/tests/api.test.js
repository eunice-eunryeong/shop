import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JsonRepository } from "../../server/repositories/JsonRepository.js";
import { createApp } from "../../server/app.js";

test("상품 조회와 회원 기반 장바구니 주문 통합 흐름", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "baram-"));
  const file = path.join(dir, "store.json");
  fs.writeFileSync(file, JSON.stringify({
    users: [], carts: {}, wishlists: {}, orders: [], nextOrderNumber: 1,
    products: [
      { id: "P01", name: "머그컵", price: 12000, stock: 50 },
      { id: "P02", name: "에코백", price: 18000, stock: 30 }
    ]
  }));
  const app = createApp({ repository: new JsonRepository(file), secret: "test-secret" });
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const products = await fetch(`${base}/api/products?q=머그`).then((r) => r.json());
    assert.equal(products.ok, true);
    assert.equal(products.data[0].id, "P01");

    const register = await fetch(`${base}/api/auth/register`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "one@example.com", password: "password123", name: "1인 가구" })
    }).then((r) => r.json());
    assert.equal(register.ok, true);
    const headers = { "content-type": "application/json", authorization: `Bearer ${register.data.token}` };

    await fetch(`${base}/api/cart/items`, { method: "POST", headers, body: JSON.stringify({ productId: "P01", quantity: 2 }) });
    const cart = await fetch(`${base}/api/cart`, { headers }).then((r) => r.json());
    assert.equal(cart.data.subtotal, 24000);

    const order = await fetch(`${base}/api/orders`, { method: "POST", headers }).then((r) => r.json());
    assert.equal(order.ok, true);
    assert.equal(order.data.payable, 27000);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
