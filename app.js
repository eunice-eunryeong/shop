import { filterProducts as selectProducts } from "./search.js";
import { addItem } from "./cart.js";
import { loadCart, loadWishlist, saveCart, saveWishlist } from "./storage.js";

const productList = document.querySelector("#products");
const count = document.querySelector("#count");
const searchInput = document.querySelector("#search");
const searchForm = document.querySelector(".product-search");
const state = { cart: [], wishlist: [] };

function getOrCreateMessageElement() {
  let messageEl = document.querySelector("#message");
  if (!messageEl) {
    messageEl = document.createElement("p");
    messageEl.id = "message";
    messageEl.className = "status-message";
    messageEl.setAttribute("role", "status");
    const targetParent = productList?.closest(".products-section") || document.querySelector("main") || document.body;
    targetParent.appendChild(messageEl);
  }
  return messageEl;
}

const message = getOrCreateMessageElement();
let originalProducts;

function updateCartBadge() {
  const badge = document.querySelector(".cart-count-badge");
  if (!badge) {
    return;
  }

  const kindCount = state.cart.length;
  badge.textContent = String(kindCount);
  badge.hidden = kindCount === 0;
  badge.setAttribute("aria-label", `장바구니 상품 종류 ${kindCount}개`);
}

function setupStickyHeader() {
  const header = document.querySelector(".site-header");

  if (!header) {
    return;
  }

  function updateHeaderBackground() {
    header.classList.toggle("is-scrolled", window.scrollY > 0);
  }

  window.addEventListener("scroll", updateHeaderBackground, { passive: true });
  updateHeaderBackground();
}

function setupNavigation() {
  const navToggle = document.querySelector("#nav-toggle");
  const navigation = document.querySelector("#primary-navigation");

  if (!navToggle || !navigation) {
    return;
  }

  function setMenuOpen(isOpen) {
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "메뉴 닫기" : "메뉴 열기");
    navigation.classList.toggle("is-open", isOpen);
  }

  navToggle.addEventListener("click", () => {
    const isOpen = navToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      navToggle.focus();
    }
  });
}

function createHeartIcon() {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "wish-heart");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute(
    "d",
    "M12 20.35l-1.45-1.32C5.4 14.36 2 11.28 2 7.5 2 4.42 4.42 2 7.5 2c1.74 0 3.41.81 4.5 2.09C13.09 2.81 14.76 2 16.5 2 19.58 2 22 4.42 22 7.5c0 3.78-3.4 6.86-8.55 11.54L12 20.35z"
  );

  svg.appendChild(path);
  return svg;
}

function createProductCard(product) {
  const card = document.createElement("li");
  card.className = "product-card";
  const productName = String(product.name ?? "");
  card.dataset.productName = productName;
  card.dataset.productId = product.id;

  const art = document.createElement("div");
  art.className = "product-art";
  art.setAttribute("aria-hidden", "true");

  const details = document.createElement("div");
  details.className = "product-details";

  const id = document.createElement("p");
  id.className = "product-id";
  id.textContent = product.id;

  const name = document.createElement("h3");
  name.className = "product-name";
  name.textContent = productName;

  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = `${product.price.toLocaleString("ko-KR")}원`;

  const actions = document.createElement("div");
  actions.className = "product-actions";

  const addButton = document.createElement("button");
  addButton.className = "product-add-button";
  addButton.type = "button";
  addButton.textContent = "장바구니에 담기";

  const wishButton = document.createElement("button");
  wishButton.className = "wish-button";
  wishButton.type = "button";
  wishButton.setAttribute("aria-label", `${productName} 찜`);
  const isLiked = state.wishlist.includes(product.id);
  wishButton.classList.toggle("is-liked", isLiked);
  wishButton.setAttribute("aria-pressed", String(isLiked));
  wishButton.appendChild(createHeartIcon());

  actions.append(addButton, wishButton);
  details.append(id, name, price, actions);
  card.append(art, details);
  return card;
}

function showMessage(text) {
  message.textContent = text;
}

function renderProducts(products) {
  count.textContent = `상품 ${products.length}개`;
  productList.replaceChildren(...products.map(createProductCard));
}

function update(change) {
  try {
    state.cart = change();
  } catch (error) {
    console.error("장바구니를 변경하지 못했습니다.", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    showMessage(error instanceof RangeError
      ? `${errorMessage} (1~99 사이의 정수만 입력할 수 있습니다)`
      : errorMessage);
    return;
  }

  try {
    saveCart(localStorage, state.cart);
  } catch (error) {
    console.error("장바구니를 저장하지 못했습니다.", error);
    showMessage("장바구니를 저장하지 못했습니다.");
    return;
  }

  showMessage("");
  updateCartBadge();
}

function updateSearchResults() {
  const matches = selectProducts(originalProducts, searchInput.value);
  showMessage(matches.length === 0
    ? "검색 결과가 없습니다. 검색어를 지우면 전체 상품을 볼 수 있습니다."
    : "");
  renderProducts(matches);
}

async function showProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      showMessage(`상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`);
      productList.replaceChildren();
      return;
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      showMessage("상품 데이터 형식이 올바르지 않습니다.");
      productList.replaceChildren();
      return;
    }

    originalProducts = products.filter((product) =>
      product !== null
      && typeof product === "object"
      && Number.isInteger(product.price)
      && product.price >= 0
    );
    if (originalProducts.length === 0) {
      showMessage("등록된 상품이 없습니다.");
      productList.replaceChildren();
      return;
    }

    updateSearchResults();

    const restoredCart = loadCart(localStorage, originalProducts);
    state.cart = restoredCart.cart;
    state.wishlist = loadWishlist(localStorage, originalProducts);
    updateCartBadge();
    renderProducts(selectProducts(originalProducts, searchInput.value));
    if (restoredCart.warning) {
      showMessage(restoredCart.warning);
    }
  } catch (error) {
    console.error("상품 목록을 표시하지 못했습니다.", error);
    showMessage("상품 데이터를 불러오지 못했습니다.");
    productList.replaceChildren();
  }
}

productList.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const wishButton = event.target.closest(".wish-button");
  if (wishButton) {
    const productCard = wishButton.closest(".product-card");
    const productId = productCard?.dataset.productId;
    if (!productId) {
      return;
    }

    const isLiked = wishButton.classList.toggle("is-liked");
    wishButton.setAttribute("aria-pressed", String(isLiked));
    state.wishlist = isLiked
      ? [...new Set([...state.wishlist, productId])]
      : state.wishlist.filter((id) => id !== productId);
    saveWishlist(localStorage, state.wishlist);
    return;
  }

  const addButton = event.target.closest(".product-add-button");
  const productCard = addButton?.closest(".product-card");
  if (productCard) {
    update(() => addItem(state.cart, productCard.dataset.productId));
  }
});

searchInput.addEventListener("input", () => {
  if (originalProducts) {
    updateSearchResults();
  }
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (originalProducts) {
    updateSearchResults();
  }
});

setupStickyHeader();
setupNavigation();
showProducts();
