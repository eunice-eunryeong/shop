import { isValidQuantity } from './cart.js';

export const STORAGE_KEY = 'baram-cart';
export const WISHLIST_STORAGE_KEY = 'baram-wishlist';

export function saveCart(storage, cart) {
  storage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

export function loadCart(storage, products) {
  let cart;

  try {
    cart = JSON.parse(storage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return { cart: [], warning: '저장된 장바구니를 읽지 못해 비웠습니다.' };
  }

  if (!Array.isArray(cart)) {
    return { cart: [], warning: '저장된 장바구니 형식이 달라 비웠습니다.' };
  }

  const validProductIds = new Set(products.map((product) => product.id));
  const filteredCart = cart.filter(
    (item) =>
      validProductIds.has(item?.productId) && isValidQuantity(item?.quantity)
  );

  return {
    cart: filteredCart,
    warning:
      filteredCart.length < cart.length
        ? '일부 항목이 올바르지 않아 제외했습니다.'
        : null,
  };
}

export function saveWishlist(storage, wishlist) {
  storage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
}

export function loadWishlist(storage, products) {
  let wishlist;

  try {
    wishlist = JSON.parse(storage.getItem(WISHLIST_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }

  if (!Array.isArray(wishlist)) {
    return [];
  }

  const validProductIds = new Set(products.map((product) => product.id));
  return [...new Set(wishlist.filter((productId) => validProductIds.has(productId)))];
}
