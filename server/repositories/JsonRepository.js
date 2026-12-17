import fs from "node:fs";

export class JsonRepository {
  constructor(filePath) {
    this.filePath = filePath;
  }

  read() {
    return JSON.parse(fs.readFileSync(this.filePath, "utf8"));
  }

  write(data) {
    fs.writeFileSync(this.filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  }

  products() {
    return this.read().products;
  }

  findProduct(productId) {
    return this.products().find((product) => product.id === productId);
  }

  findUserByEmail(email) {
    return this.read().users.find((user) => user.email === email);
  }

  findUserById(userId) {
    return this.read().users.find((user) => user.id === userId);
  }

  saveUser(user) {
    const data = this.read();
    const index = data.users.findIndex((entry) => entry.id === user.id);
    if (index === -1) data.users.push(user);
    else data.users[index] = user;
    this.write(data);
  }

  getCart(userId) {
    return this.read().carts[userId] ?? [];
  }

  setCart(userId, cart) {
    const data = this.read();
    data.carts[userId] = cart;
    this.write(data);
  }

  getWishlist(userId) {
    return this.read().wishlists[userId] ?? [];
  }

  setWishlist(userId, wishlist) {
    const data = this.read();
    data.wishlists[userId] = wishlist;
    this.write(data);
  }

  addOrder(order) {
    const data = this.read();
    data.orders.push(order);
    data.nextOrderNumber += 1;
    this.write(data);
  }

  getOrders(userId) {
    return this.read().orders.filter((order) => order.userId === userId);
  }

  getOrder(userId, orderId) {
    return this.read().orders.find((order) => order.id === orderId && order.userId === userId);
  }

  createOrder(userId) {
    const data = this.read();
    const cart = data.carts[userId] ?? [];
    if (cart.length === 0) return null;

    for (const item of cart) {
      const product = data.products.find((entry) => entry.id === item.productId);
      if (!product || product.stock < item.quantity) return { insufficient: product?.id ?? item.productId };
    }

    for (const item of cart) {
      const product = data.products.find((entry) => entry.id === item.productId);
      product.stock -= item.quantity;
    }

    const lines = cart.map((item) => {
      const product = data.products.find((entry) => entry.id === item.productId);
      return { productId: item.productId, name: product.name, price: product.price, quantity: item.quantity };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const shipping = subtotal >= 30000 ? 0 : 3000;
    const order = {
      id: `B${String(data.nextOrderNumber).padStart(6, "0")}`,
      userId,
      lines,
      subtotal,
      shipping,
      payable: subtotal + shipping,
      status: "ordered",
      createdAt: new Date().toISOString(),
    };
    data.orders.push(order);
    data.nextOrderNumber += 1;
    data.carts[userId] = [];
    this.write(data);
    return order;
  }
}
