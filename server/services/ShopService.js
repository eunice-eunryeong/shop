export const FREE_SHIPPING_MIN = 30000;
export const SHIPPING_FEE = 3000;

export function assertValidQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    const error = new Error("수량은 1~99 사이의 정수여야 합니다.");
    error.status = 400;
    error.code = "INVALID_QUANTITY";
    throw error;
  }
}

export function addCartItem(cart, productId, quantity = 1) {
  assertValidQuantity(quantity);
  const existing = cart.find((item) => item.productId === productId);
  if (!existing) return [...cart, { productId, quantity }];
  assertValidQuantity(existing.quantity + quantity);
  return cart.map((item) => item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item);
}

export function setCartQuantity(cart, productId, quantity) {
  assertValidQuantity(quantity);
  return cart.map((item) => item.productId === productId ? { ...item, quantity } : item);
}

export function removeCartItem(cart, productId) {
  return cart.filter((item) => item.productId !== productId);
}

export function shippingFee(subtotal) {
  return subtotal === 0 || subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
}

export function summarizeCart(cart, products) {
  const lines = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    if (!product) throw new Error(`상품을 찾을 수 없습니다: ${item.productId}`);
    assertValidQuantity(item.quantity);
    return { ...item, name: product.name, price: product.price, lineTotal: product.price * item.quantity };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const shipping = shippingFee(subtotal);
  return { lines, subtotal, shipping, payable: subtotal + shipping };
}

export class ShopService {
  constructor(repository) { this.repository = repository; }
  listProducts(query = "") {
    const normalized = query.trim();
    return this.repository.products().filter((product) => !normalized || product.name.toLowerCase().includes(normalized.toLowerCase()));
  }
  getProduct(productId) { return this.repository.findProduct(productId); }
  getCart(userId) { return summarizeCart(this.repository.getCart(userId), this.repository.products()); }
  addToCart(userId, productId, quantity) {
    const product = this.repository.findProduct(productId);
    if (!product) throw Object.assign(new Error("상품을 찾을 수 없습니다."), { status: 404, code: "PRODUCT_NOT_FOUND" });
    assertValidQuantity(quantity);
    const cart = addCartItem(this.repository.getCart(userId), productId, quantity);
    if (cart.find((entry) => entry.productId === productId).quantity > product.stock) {
      throw Object.assign(new Error("재고보다 많은 수량을 담을 수 없습니다."), { status: 409, code: "INSUFFICIENT_STOCK" });
    }
    this.repository.setCart(userId, cart);
    return this.getCart(userId);
  }
  setQuantity(userId, productId, quantity) {
    assertValidQuantity(quantity);
    const product = this.repository.findProduct(productId);
    if (!product) throw Object.assign(new Error("상품을 찾을 수 없습니다."), { status: 404, code: "PRODUCT_NOT_FOUND" });
    if (quantity > product.stock) throw Object.assign(new Error("재고보다 많은 수량을 설정할 수 없습니다."), { status: 409, code: "INSUFFICIENT_STOCK" });
    this.repository.setCart(userId, setCartQuantity(this.repository.getCart(userId), productId, quantity));
    return this.getCart(userId);
  }
  removeFromCart(userId, productId) {
    this.repository.setCart(userId, removeCartItem(this.repository.getCart(userId), productId));
    return this.getCart(userId);
  }
  toggleWishlist(userId, productId) {
    if (!this.repository.findProduct(productId)) throw Object.assign(new Error("상품을 찾을 수 없습니다."), { status: 404, code: "PRODUCT_NOT_FOUND" });
    const wishlist = this.repository.getWishlist(userId);
    const exists = wishlist.includes(productId);
    this.repository.setWishlist(userId, exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId]);
    return { productId, wished: !exists };
  }
  getWishlist(userId) {
    const ids = this.repository.getWishlist(userId);
    return this.repository.products().filter((product) => ids.includes(product.id));
  }
  createOrder(userId) {
    const order = this.repository.createOrder(userId);
    if (!order) throw Object.assign(new Error("장바구니가 비어 있습니다."), { status: 400, code: "EMPTY_CART" });
    if (order.insufficient) throw Object.assign(new Error("재고가 부족한 상품이 있습니다."), { status: 409, code: "INSUFFICIENT_STOCK" });
    return order;
  }
}
