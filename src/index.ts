import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middlewares/error.middleware";
import { notFound } from "./middlewares/notFound.middleware";
import routes from "./routes";

const app = express();

const allowedOrigins = [
  ...env.CLIENT_URL.split(",").map((url) => url.trim()),
  "https://cerulean-faloodeh-ce80c6.netlify.app",
];

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (Postman, mobile app)
      // dan semua port localhost (Flutter web port-nya acak)
      if (!origin || /^http:\/\/localhost:\d+$/.test(origin)) {
        return callback(null, true);
      }

      // Izinkan origin yang terdaftar di CLIENT_URL (.env)
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      callback(new Error("Not allowed by CORS"));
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

app.listen(env.PORT, () => {
  console.log(`Server jalan di http://localhost:${env.PORT}`);
});

export default app;