const productList = document.querySelector("#products");
const productViewport = document.querySelector("#product-viewport");
const searchInput = document.querySelector("#product-search");
const searchForm = document.querySelector(".product-search");
const previousButton = document.querySelector("#previous-product");
const nextButton = document.querySelector("#next-product");

function getOrCreateMessageElement() {
  let messageEl = document.querySelector("#message");
  if (!messageEl) {
    messageEl = document.createElement("p");
    messageEl.id = "message";
    messageEl.className = "status-message carousel-empty";
    messageEl.setAttribute("role", "status");
    const targetParent = productList?.closest(".products-section") || document.querySelector("main") || document.body;
    targetParent.appendChild(messageEl);
  }
  return messageEl;
}

const message = getOrCreateMessageElement();
let allProducts = [];
let visibleProducts = [];
let currentIndex = 0;
let isAnimating = false;
let isLooping = true;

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

function setTrackPosition() {
  const firstSlide = productList.firstElementChild;
  if (!firstSlide || visibleProducts.length === 0) {
    productList.style.transform = "translateX(0)";
    return;
  }

  const trackGap = Number.parseFloat(window.getComputedStyle(productList).gap) || 0;
  const step = firstSlide.getBoundingClientRect().width + trackGap;
  const offset = Math.round(currentIndex * step);
  productList.style.transform = `translateX(-${offset}px)`;
}

function renderCarousel(products, loop = true) {
  visibleProducts = products;
  isLooping = loop;
  currentIndex = loop ? products.length : 0;
  isAnimating = false;
  previousButton.disabled = products.length === 0 || !loop;
  nextButton.disabled = products.length === 0 || !loop;
  productList.classList.toggle("is-search-results", !loop);
  productList.dataset.resultCount = String(products.length);
  productList.classList.add("is-resetting");

  const slides = [];
  const copyCount = loop ? 3 : 1;
  for (let copyIndex = 0; copyIndex < copyCount; copyIndex += 1) {
    for (const product of products) {
      const isClone = loop && copyIndex !== 1;
      const card = createProductCard(product, isClone);
      card.setAttribute("aria-hidden", String(isClone));
      slides.push(card);
    }
  }

  productList.replaceChildren(...slides);
  requestAnimationFrame(() => {
    setTrackPosition();
    requestAnimationFrame(() => {
      productList.classList.remove("is-resetting");
    });
  });
}

function moveCarousel(direction) {
  if (!isLooping || visibleProducts.length === 0 || isAnimating) {
    return;
  }

  isAnimating = true;
  previousButton.disabled = true;
  nextButton.disabled = true;
  currentIndex += direction;
  setTrackPosition();
}

function handleCarouselTransition(event) {
  if (event.target !== productList || event.propertyName !== "transform" || !isAnimating) {
    return;
  }

  const productCount = visibleProducts.length;
  if (currentIndex < productCount || currentIndex >= productCount * 2) {
    currentIndex = productCount + (((currentIndex - productCount) % productCount) + productCount) % productCount;
    productList.classList.add("is-resetting");
    setTrackPosition();
    requestAnimationFrame(() => {
      productList.classList.remove("is-resetting");
      isAnimating = false;
      previousButton.disabled = false;
      nextButton.disabled = false;
    });
    return;
  }

  isAnimating = false;
  previousButton.disabled = false;
  nextButton.disabled = false;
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
  renderCarousel(matches, normalizedTerm.length === 0);
}

function createProductCard(product, isClone = false) {
  const card = document.createElement("li");
  card.className = "product-card product-slide";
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
  if (isClone) {
    addButton.tabIndex = -1;
  }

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
      renderCarousel([]);
      return;
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      showMessage("상품 데이터 형식이 올바르지 않습니다.");
      renderCarousel([]);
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
      renderCarousel([]);
      return;
    }

    filterProducts(searchInput.value);
  } catch (error) {
    console.error("상품 목록을 표시하지 못했습니다.", error);
    showMessage("상품 데이터를 불러오지 못했습니다.");
    renderCarousel([]);
  }
}

previousButton.addEventListener("click", () => {
  moveCarousel(-1);
});

nextButton.addEventListener("click", () => {
  moveCarousel(1);
});

productList.addEventListener("transitionend", handleCarouselTransition);

let pointerStartX = null;
productViewport.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button !== 0) {
    return;
  }

  pointerStartX = event.clientX;
  productViewport.setPointerCapture(event.pointerId);
});

productViewport.addEventListener("pointerup", (event) => {
  if (pointerStartX === null) {
    return;
  }

  const swipeDistance = event.clientX - pointerStartX;
  pointerStartX = null;
  if (Math.abs(swipeDistance) >= 40) {
    moveCarousel(swipeDistance < 0 ? 1 : -1);
  }
});

productViewport.addEventListener("pointercancel", () => {
  pointerStartX = null;
});

window.addEventListener("resize", setTrackPosition);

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
