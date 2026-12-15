const productList = document.querySelector("#products");
const searchInput = document.querySelector("#product-search");
const searchForm = document.querySelector(".product-search");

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
let allProducts = [];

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

function filterProducts(searchTerm) {
  const normalizedTerm = searchTerm.trim().toLocaleLowerCase("ko-KR");
  const matches = [];
  const seenProductIds = new Set();

  for (const product of allProducts) {
    const productName = String(product.name ?? "");
    if (!productName.toLocaleLowerCase("ko-KR").includes(normalizedTerm)) {
      continue;
    }

    if (product.id !== undefined && seenProductIds.has(product.id)) {
      continue;
    }

    if (product.id !== undefined) {
      seenProductIds.add(product.id);
    }
    matches.push(product);
  }

  showMessage(matches.length === 0 ? "검색 결과가 없습니다." : "");
  productList.replaceChildren(...matches.map(createProductCard));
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

    allProducts = products.filter((product) =>
      product !== null
      && typeof product === "object"
      && Number.isInteger(product.price)
      && product.price >= 0
    );
    if (allProducts.length === 0) {
      showMessage("등록된 상품이 없습니다.");
      productList.replaceChildren();
      return;
    }

    filterProducts(searchInput.value);
  } catch (error) {
    console.error("상품 목록을 표시하지 못했습니다.", error);
    showMessage("상품 데이터를 불러오지 못했습니다.");
    productList.replaceChildren();
  }
}

searchInput.addEventListener("input", () => {
  if (allProducts.length > 0) {
    filterProducts(searchInput.value);
  }
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

setupStickyHeader();
setupNavigation();
showProducts();
