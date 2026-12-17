import { apiRequest, clearAuth, getAuth, setAuth } from "./api.js";

const authSection = document.querySelector("#auth-section");
const accountSection = document.querySelector("#account-section");
const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const addressForm = document.querySelector("#address-form");
const messageElement = document.querySelector("#user-message");
const loginTab = document.querySelector("#login-tab");
const registerTab = document.querySelector("#register-tab");

function showMessage(message, isError = false) {
  messageElement.textContent = message;
  messageElement.classList.toggle("is-error", isError);
}

function setActiveTab(tab) {
  const isLogin = tab === "login";
  loginTab.setAttribute("aria-selected", String(isLogin));
  registerTab.setAttribute("aria-selected", String(!isLogin));
  loginForm.hidden = !isLogin;
  registerForm.hidden = isLogin;
}

function fillAddress(address) {
  if (!address) return;
  addressForm.elements.recipient.value = address.recipient || "";
  addressForm.elements.phone.value = address.phone || "";
  addressForm.elements.address.value = address.address || "";
}

async function showAccount(user) {
  authSection.hidden = true;
  accountSection.hidden = false;
  document.querySelector("#account-name").textContent =
    `${user.name || user.email}님 (${user.email})`;
  fillAddress(user.address);
}

async function restoreSession() {
  const auth = getAuth();
  if (!auth?.token) return;
  try {
    const user = await apiRequest("/api/users/me");
    await showAccount(user);
  } catch (error) {
    clearAuth();
    showMessage(error.message, true);
  }
}

loginTab.addEventListener("click", () => setActiveTab("login"));
registerTab.addEventListener("click", () => setActiveTab("register"));

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(loginForm);
  try {
    showMessage("로그인 중입니다.");
    const data = await apiRequest("/api/auth/login", {
      method: "POST",
      auth: false,
      body: { email: String(form.get("email")), password: String(form.get("password")) },
    });
    setAuth(data);
    await showAccount(data.user);
    showMessage("로그인했습니다.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(registerForm);
  try {
    showMessage("회원가입 중입니다.");
    const data = await apiRequest("/api/auth/register", {
      method: "POST",
      auth: false,
      body: {
        name: String(form.get("name")),
        email: String(form.get("email")),
        password: String(form.get("password")),
      },
    });
    setAuth(data);
    await showAccount(data.user);
    showMessage("회원가입이 완료되었습니다.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

addressForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(addressForm);
  try {
    showMessage("배송지를 저장 중입니다.");
    const user = await apiRequest("/api/users/me/address", {
      method: "PUT",
      body: {
        recipient: String(form.get("recipient")),
        phone: String(form.get("phone")),
        address: String(form.get("address")),
      },
    });
    fillAddress(user.address);
    showMessage("배송지를 저장했습니다.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.querySelector("#logout-button").addEventListener("click", () => {
  clearAuth();
  accountSection.hidden = true;
  authSection.hidden = false;
  loginForm.reset();
  registerForm.reset();
  setActiveTab("login");
  showMessage("로그아웃했습니다.");
});

restoreSession();
