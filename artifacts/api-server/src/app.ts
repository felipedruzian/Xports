import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import fs from "node:fs";
import path from "node:path";
import router from "./routes";

const app: Express = express();

app.disable("x-powered-by");
app.use(cookieParser());
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

app.use("/api", router);

const webDistCandidates = [
  path.resolve(process.cwd(), "../twitter-bookmarks/dist/public"),
  path.resolve(process.cwd(), "artifacts/twitter-bookmarks/dist/public"),
];
const webDistDir = webDistCandidates.find((candidate) =>
  fs.existsSync(path.join(candidate, "index.html")),
);

if (webDistDir) {
  app.use(express.static(webDistDir));
  app.get("/{*path}", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }

    res.sendFile(path.join(webDistDir, "index.html"));
  });
}

export default app;
