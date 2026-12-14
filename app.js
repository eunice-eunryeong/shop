const productList = document.querySelector("#product-list");
const productViewport = document.querySelector("#product-viewport");
const searchInput = document.querySelector("#product-search");
const searchForm = document.querySelector(".product-search");
const previousButton = document.querySelector("#previous-product");
const nextButton = document.querySelector("#next-product");
const emptyState = document.querySelector("#product-empty-state");
let allProducts = [];
let visibleProducts = [];
let currentIndex = 0;
let isAnimating = false;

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

function renderCarousel(products) {
  visibleProducts = products;
  currentIndex = products.length;
  isAnimating = false;
  previousButton.disabled = products.length === 0;
  nextButton.disabled = products.length === 0;
  emptyState.textContent = products.length === 0 ? "검색 결과가 없습니다." : "";
  emptyState.hidden = products.length > 0;
  productList.classList.add("is-resetting");

  const slides = [];
  for (let copyIndex = 0; copyIndex < 3; copyIndex += 1) {
    for (const product of products) {
      const card = createProductCard(product);
      card.setAttribute("aria-hidden", String(copyIndex !== 1));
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
  if (visibleProducts.length === 0 || isAnimating) {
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
  const matches = allProducts.filter((product) =>
    product.name.toLocaleLowerCase("ko-KR").includes(normalizedTerm)
  );
  renderCarousel(matches);
}

function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card product-slide";
  card.dataset.productName = product.name;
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
  name.textContent = product.name;

  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = `${product.price.toLocaleString("ko-KR")}원`;

  details.append(id, name, price);
  card.append(art, details);
  return card;
}

async function showProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      throw new Error(`상품 정보를 불러오지 못했습니다. (${response.status})`);
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      throw new Error("상품 정보 형식이 올바르지 않습니다.");
    }

    allProducts = products;
    filterProducts(searchInput.value);
  } catch (error) {
    console.error("상품 목록을 표시하지 못했습니다.", error);
    const message = document.createElement("p");
    message.className = "status-message";
    message.setAttribute("role", "alert");
    message.textContent = "상품을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
    productList.replaceChildren(message);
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
  filterProducts(searchInput.value);
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

setupStickyHeader();
setupNavigation();
showProducts();
