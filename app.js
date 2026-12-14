const productList = document.querySelector("#product-list");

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
  const card = document.createElement("article");
  card.className = "product-card";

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

    productList.replaceChildren(...products.map(createProductCard));
  } catch (error) {
    console.error("상품 목록을 표시하지 못했습니다.", error);
    const message = document.createElement("p");
    message.className = "status-message";
    message.setAttribute("role", "alert");
    message.textContent = "상품을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
    productList.replaceChildren(message);
  }
}

setupNavigation();
showProducts();
