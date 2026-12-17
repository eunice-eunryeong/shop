import "dotenv/config";
import { createApp } from "./app.js";

const port = Number(process.env.PORT || 3000);
const app = createApp();
app.listen(port, () => {
  console.log(`바람상점 API 서버가 http://localhost:${port}에서 실행 중입니다.`);
});
