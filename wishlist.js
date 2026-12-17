import { loadWishlist, saveWishlist } from "./storage.js";

const listElement = document.querySelector("#wishlist-list");
const emptyElement = document.querySelector("#wishlist-empty");

function updateCartBadge() {
  const badge = document.querySelector(".cart-count-badge");
  if (!badge) {
    return;
  }

  let cart = [];
  try {
    cart = JSON.parse(localStorage.getItem("baram-cart") || "[]");
  } catch {
    cart = [];
  }
  const kindCount = Array.isArray(cart) ? cart.length : 0;
  badge.textContent = String(kindCount);
  badge.hidden = kindCount === 0;
  badge.setAttribute("aria-label", `장바구니 상품 종류 ${kindCount}개`);
}

async function initialize() {
  const response = await fetch("./products.json");
  const products = await response.json();
  let wishlist = loadWishlist(localStorage, products);

  function render() {
    const wishedProducts = products.filter((product) => wishlist.includes(product.id));
    emptyElement.hidden = wishedProducts.length !== 0;
    listElement.replaceChildren();

    wishedProducts.forEach((product) => {
      const card = document.createElement("li");
      card.className = "wishlist-card";

      const art = document.createElement("div");
      art.className = "product-art";
      art.setAttribute("aria-hidden", "true");
      card.dataset.productId = product.id;

      const details = document.createElement("div");
      details.className = "wishlist-card-details";
      const name = document.createElement("h2");
      name.textContent = product.name;
      const price = document.createElement("p");
      price.textContent = `${product.price.toLocaleString("ko-KR")}원`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "wishlist-remove";
      remove.textContent = "찜 해제";

      remove.addEventListener("click", () => {
        wishlist = wishlist.filter((id) => id !== product.id);
        saveWishlist(localStorage, wishlist);
        render();
      });

      details.append(name, price, remove);
      card.append(art, details);
      listElement.append(card);
    });
  }

  updateCartBadge();
  render();
}

initialize().catch((error) => {
  console.error("찜 목록을 불러오지 못했습니다.", error);
  emptyElement.hidden = false;
  emptyElement.textContent = "찜 목록을 불러오지 못했습니다.";
});
