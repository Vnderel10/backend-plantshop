import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middlewares/error.middleware";
import { notFound } from "./middlewares/notFound.middleware";
import routes from "./routes";

const app = express();

const allowedOrigins = [
  ...env.CLIENT_URL.split(",").map((url) => url.trim().replace(/\/$/, "")),
  "https://cerulean-faloodeh-ce80c6.netlify.app",
].filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Request tanpa origin (Postman, server-ke-server)
      if (!origin) return callback(null, true);
      // Semua port localhost (Flutter web saat development)
      if (/^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
      // Alamat Netlify dan isi CLIENT_URL
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Plantshop API", docs: "/api/health" });
});

app.use("/api", routes);

// Urutan penting: notFound dan errorHandler harus paling akhir
app.use(notFound);
app.use(errorHandler);

// Di Vercel server tidak perlu listen, cukup mengekspor app
if (!process.env.VERCEL) {
  app.listen(env.PORT, () => {
    console.log(`Server jalan di http://localhost:${env.PORT}`);
  });
}

export default app;