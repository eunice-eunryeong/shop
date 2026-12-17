import { filterProducts as selectProducts } from "./search.js";
import { addItem, removeItem, summarize } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const productList = document.querySelector("#products");
const cartList = document.querySelector("#cart");
const summary = document.querySelector("#summary");
const count = document.querySelector("#count");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");
const searchForm = document.querySelector(".product-search");
const state = { cart: [] };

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

  const addButton = document.createElement("button");
  addButton.className = "product-add-button";
  addButton.type = "button";
  addButton.textContent = `${productName} 담기`;

  details.append(id, name, price, addButton);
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

function renderCart() {
  const { subtotal, shipping, payable } = summarize(state.cart, originalProducts ?? []);
  summary.textContent = `소계 ${subtotal.toLocaleString("ko-KR")}원 · 배송비 ${shipping.toLocaleString("ko-KR")}원 · 합계 ${payable.toLocaleString("ko-KR")}원`;

  if (state.cart.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.textContent = "장바구니가 비어 있습니다.";
    cartList.replaceChildren(emptyItem);
    return;
  }

  const rows = state.cart.map((item) => {
    const product = originalProducts.find((entry) => entry.id === item.productId);
    const productName = String(product.name ?? "");
    const row = document.createElement("li");
    row.className = "cart-row";

    const details = document.createElement("div");
    details.className = "cart-item-details";

    const name = document.createElement("span");
    name.className = "cart-item-name";
    name.textContent = productName;

    const price = document.createElement("span");
    price.className = "cart-item-price";
    price.textContent = `${product.price.toLocaleString("ko-KR")}원`;

    const quantityLabel = document.createElement("label");
    const quantityInputId = `cart-quantity-${product.id}`;
    quantityLabel.htmlFor = quantityInputId;
    quantityLabel.textContent = `${productName} 수량`;

    const quantityInput = document.createElement("input");
    quantityInput.className = "cart-quantity-input";
    quantityInput.id = quantityInputId;
    quantityInput.type = "number";
    quantityInput.min = "1";
    quantityInput.max = "99";
    quantityInput.step = "1";
    quantityInput.value = String(item.quantity);
    quantityInput.dataset.productId = item.productId;

    const removeButton = document.createElement("button");
    removeButton.className = "cart-remove-button";
    removeButton.type = "button";
    removeButton.dataset.productId = item.productId;
    removeButton.textContent = `${productName} 삭제`;

    details.append(name, price);
    row.append(details, quantityLabel, quantityInput, removeButton);
    return row;
  });

  cartList.replaceChildren(...rows);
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
    renderCart();
    return;
  }

  try {
    saveCart(localStorage, state.cart);
  } catch (error) {
    console.error("장바구니를 저장하지 못했습니다.", error);
    showMessage("장바구니를 저장하지 못했습니다.");
    renderCart();
    return;
  }

  showMessage("");
  renderCart();
}

function updateSearchResults() {
  const matches = selectProducts(originalProducts, searchInput.value);
  showMessage(matches.length === 0
    ? "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요."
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
    renderCart();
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

  const addButton = event.target.closest(".product-add-button");
  const productCard = addButton?.closest(".product-card");
  if (productCard) {
    update(() => addItem(state.cart, productCard.dataset.productId));
  }
});

cartList.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLInputElement)
    || !event.target.matches(".cart-quantity-input")) {
    return;
  }

  const productId = event.target.dataset.productId;
  update(() => state.cart.map((item) =>
    item.productId === productId
      ? { ...item, quantity: parseInt(event.target.value, 10) }
      : item
  ));
});

cartList.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const removeButton = event.target.closest(".cart-remove-button");
  if (removeButton) {
    update(() => removeItem(state.cart, removeButton.dataset.productId));
  }
});

searchInput.addEventListener("input", () => {
  if (originalProducts) {
    updateSearchResults();
  }
});

resetButton.addEventListener("click", () => {
  searchInput.value = "";
  if (originalProducts) {
    showMessage("");
    renderProducts(originalProducts);
  }
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

setupStickyHeader();
setupNavigation();
renderCart();
showProducts();
