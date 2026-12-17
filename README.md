# 바람상점

일상에 바람을 더하는 작은 물건을 소개하는 웹 상점 프로젝트입니다.

## 주요 기능

- 상품 목록 조회 및 상품명 검색
- 장바구니에 상품 추가, 수량 변경, 상품 삭제
- 주문 금액 및 배송비 계산
- 장바구니를 브라우저 저장소에 저장하고 복원

상품 정보는 `products.json`에서 관리합니다.

## 실행

Node.js 22 환경에서 프로젝트 디렉터리에서 실행합니다.

```sh
npm start
```

개발 서버는 `https://eunice-eunryeong.github.io/shop/`에서 확인할 수 있습니다.

## 테스트

```sh
npm test
```

## 백엔드 API

Node.js 22 이상에서 백엔드 의존성을 설치하고 실행합니다.

```sh
npm install
cp .env.example .env
npm run dev
```

기본 API 주소는 `http://localhost:3000`입니다. 프론트엔드 정적 서버는 별도 터미널에서 `npm run frontend`로 실행할 수 있습니다.

백엔드는 `server/data/store.json`을 사용하는 JSON 저장소로 실행되며, Repository와 Service 계층으로 분리되어 있습니다. 추후 데이터베이스로 교체할 때 Repository 구현을 교체하면 됩니다.

주요 엔드포인트:

- `GET /api/products?q=키워드`
- `GET /api/products/:id`
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET/PUT /api/users/me`, `PUT /api/users/me/address`
- `GET /api/cart`, `POST /api/cart/items`, `PUT/DELETE /api/cart/items/:productId`
- `GET /api/wishlist`, `PUT /api/wishlist/:productId`
- `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`

인증 API는 `Authorization: Bearer <token>` 헤더를 사용합니다. 모든 응답은 `{ ok, data, error }` 형식을 따릅니다.

프론트엔드 회원 기능은 `user.html`에서 사용할 수 있습니다. 백엔드가 `http://localhost:3000`에서 실행 중일 때 회원가입, 로그인, 배송지 저장을 연동하며 JWT는 브라우저 저장소에 보관합니다.
