import test from "node:test";
import assert from "node:assert/strict";
import { addCartItem, assertValidQuantity, shippingFee, summarizeCart } from "../../server/services/ShopService.js";

test("장바구니 기존 품목 수량을 합산한다", () => {
  assert.deepEqual(addCartItem([{ productId: "P01", quantity: 2 }], "P01", 3), [{ productId: "P01", quantity: 5 }]);
});

test("수량은 1~99 정수만 허용한다", () => {
  assert.doesNotThrow(() => assertValidQuantity(1));
  assert.throws(() => assertValidQuantity(0));
  assert.throws(() => assertValidQuantity(100));
  assert.throws(() => assertValidQuantity(1.5));
});

test("3만원 미만 배송비는 3000원이고 경계는 무료배송이다", () => {
  assert.equal(shippingFee(29999), 3000);
  assert.equal(shippingFee(30000), 0);
});

test("장바구니 소계와 최종 결제금액을 계산한다", () => {
  const result = summarizeCart(
    [{ productId: "P01", quantity: 2 }],
    [{ id: "P01", name: "머그컵", price: 12000 }]
  );
  assert.equal(result.subtotal, 24000);
  assert.equal(result.shipping, 3000);
  assert.equal(result.payable, 27000);
});
