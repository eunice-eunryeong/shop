import express from "express";
import cors from "cors";
import { JsonRepository } from "./repositories/JsonRepository.js";
import { ShopService } from "./services/ShopService.js";
import { hashPassword, verifyPassword, signToken, verifyToken } from "./auth.js";

export function createApp({ repository, secret = process.env.JWT_SECRET || "development-secret" } = {}) {
  const repo = repository ?? new JsonRepository(new URL("./data/store.json", import.meta.url));
  const service = new ShopService(repo);
  const app = express();
  app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
  app.use(express.json());

  const ok = (res, data, status = 200) => res.status(status).json({ ok: true, data, error: null });
  const fail = (res, status, code, message) => res.status(status).json({ ok: false, data: null, error: { code, message } });

  function authenticate(req, res, next) {
    const header = req.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    try {
      if (!token) throw new Error("로그인이 필요합니다.");
      req.user = verifyToken(token, secret);
      next();
    } catch (error) {
      fail(res, 401, "UNAUTHORIZED", error.message);
    }
  }

  app.get("/api/health", (req, res) => ok(res, { status: "ok" }));
  app.get("/api/products", (req, res) => ok(res, service.listProducts(String(req.query.q || ""))));
  app.get("/api/products/:id", (req, res) => {
    const product = service.getProduct(req.params.id);
    if (!product) return fail(res, 404, "PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다.");
    ok(res, product);
  });

  app.post("/api/auth/register", (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password || password.length < 8) return fail(res, 400, "INVALID_INPUT", "이메일과 8자 이상 비밀번호가 필요합니다.");
    if (repo.findUserByEmail(email)) return fail(res, 409, "EMAIL_EXISTS", "이미 가입된 이메일입니다.");
    const user = { id: crypto.randomUUID(), email, name: name || email, passwordHash: hashPassword(password), address: null };
    repo.saveUser(user);
    ok(res, { token: signToken({ sub: user.id, email: user.email }, secret), user: publicUser(user) }, 201);
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const user = repo.findUserByEmail(email);
    if (!user || !verifyPassword(password || "", user.passwordHash)) return fail(res, 401, "INVALID_CREDENTIALS", "이메일 또는 비밀번호가 올바르지 않습니다.");
    ok(res, { token: signToken({ sub: user.id, email: user.email }, secret), user: publicUser(user) });
  });

  app.get("/api/users/me", authenticate, (req, res) => ok(res, publicUser(repo.findUserById(req.user.sub))));
  app.put("/api/users/me/address", authenticate, (req, res) => {
    const user = repo.findUserById(req.user.sub);
    if (!req.body || !req.body.recipient || !req.body.phone || !req.body.address) return fail(res, 400, "INVALID_INPUT", "배송지 필수 정보를 입력해 주세요.");
    repo.saveUser({ ...user, address: req.body });
    ok(res, publicUser(repo.findUserById(req.user.sub)));
  });

  app.get("/api/cart", authenticate, (req, res) => ok(res, service.getCart(req.user.sub)));
  app.post("/api/cart/items", authenticate, (req, res) => {
    try { ok(res, service.addToCart(req.user.sub, req.body.productId, req.body.quantity ?? 1), 201); }
    catch (error) { fail(res, error.status || 400, error.code || "BAD_REQUEST", error.message); }
  });
  app.put("/api/cart/items/:productId", authenticate, (req, res) => {
    try { ok(res, service.setQuantity(req.user.sub, req.params.productId, req.body.quantity)); }
    catch (error) { fail(res, error.status || 400, error.code || "BAD_REQUEST", error.message); }
  });
  app.delete("/api/cart/items/:productId", authenticate, (req, res) => ok(res, service.removeFromCart(req.user.sub, req.params.productId)));

  app.get("/api/wishlist", authenticate, (req, res) => ok(res, service.getWishlist(req.user.sub)));
  app.put("/api/wishlist/:productId", authenticate, (req, res) => {
    try { ok(res, service.toggleWishlist(req.user.sub, req.params.productId)); }
    catch (error) { fail(res, error.status || 400, error.code || "BAD_REQUEST", error.message); }
  });

  app.post("/api/orders", authenticate, (req, res) => {
    try { ok(res, service.createOrder(req.user.sub), 201); }
    catch (error) { fail(res, error.status || 400, error.code || "BAD_REQUEST", error.message); }
  });
  app.get("/api/orders", authenticate, (req, res) => ok(res, repo.getOrders(req.user.sub)));
  app.get("/api/orders/:id", authenticate, (req, res) => {
    const order = repo.getOrder(req.user.sub, req.params.id);
    if (!order) return fail(res, 404, "ORDER_NOT_FOUND", "주문을 찾을 수 없습니다.");
    ok(res, order);
  });

  app.use((error, req, res, next) => {
    console.error(error);
    fail(res, error.status || 500, error.code || "INTERNAL_ERROR", error.message || "서버 오류가 발생했습니다.");
  });
  return app;
}

function publicUser(user) {
  if (!user) return null;
  return { id: user.id, email: user.email, name: user.name, address: user.address };
}
