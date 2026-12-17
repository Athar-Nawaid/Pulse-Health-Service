import { createServer } from "vite";
import { app } from "./app.ts";
const vite = await createServer({ server: { middlewareMode: true } });
app.use(vite.middlewares);
app.listen(3000, "127.0.0.1", () => console.log("http://localhost:3000"));
