import { removeItem, setQuantity, summarize } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const cartElement = document.querySelector("#purchase-cart");
const summaryElement = document.querySelector("#purchase-summary");
let products = [];
let cart = [];

function updateBadge() {
  const badge = document.querySelector(".cart-count-badge");
  if (!badge) {
    return;
  }

  const kindCount = cart.length;
  badge.textContent = String(kindCount);
  badge.hidden = kindCount === 0;
  badge.setAttribute("aria-label", `장바구니 상품 종류 ${kindCount}개`);
}

function render() {
  updateBadge();
  const { subtotal, shipping, payable } = summarize(cart, products);
  summaryElement.textContent = `소계 ${subtotal.toLocaleString("ko-KR")}원 · 배송비 ${shipping.toLocaleString("ko-KR")}원 · 합계 ${payable.toLocaleString("ko-KR")}원`;

  if (cart.length === 0) {
    cartElement.textContent = "장바구니가 비어 있습니다.";
    return;
  }

  cartElement.replaceChildren();
  cart.forEach((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    const row = document.createElement("div");
    row.className = "subpage-cart-row";

    const name = document.createElement("strong");
    name.textContent = product.name;

    const price = document.createElement("span");
    price.textContent = `${product.price.toLocaleString("ko-KR")}원`;

    const quantity = document.createElement("input");
    quantity.type = "number";
    quantity.min = "1";
    quantity.max = "99";
    quantity.step = "1";
    quantity.value = String(item.quantity);
    quantity.setAttribute("aria-label", `${product.name} 수량`);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "subpage-remove";
    remove.textContent = "삭제";

    quantity.addEventListener("change", () => {
      try {
        cart = setQuantity(cart, item.productId, Number(quantity.value));
        saveCart(localStorage, cart);
        render();
      } catch (error) {
        console.error("장바구니 수량을 변경하지 못했습니다.", error);
        quantity.value = String(item.quantity);
      }
    });

    remove.addEventListener("click", () => {
      cart = removeItem(cart, item.productId);
      saveCart(localStorage, cart);
      render();
    });

    row.append(name, price, quantity, remove);
    cartElement.append(row);
  });
}

async function initialize() {
  const response = await fetch("./products.json");
  products = await response.json();
  cart = loadCart(localStorage, products).cart;
  render();
}

initialize().catch((error) => {
  console.error("장바구니 페이지를 불러오지 못했습니다.", error);
  cartElement.textContent = "장바구니를 불러오지 못했습니다.";
});
