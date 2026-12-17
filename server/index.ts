import express from "express";
import { app } from "./app.ts";
app.use(express.static("dist"));
const port = Number(process.env.PORT ?? 3000);
const host = process.env.RENDER ? "0.0.0.0" : "127.0.0.1";
app.get("/healthz", (_req, res) => res.sendStatus(200));
app.listen(port, host, () =>
  console.log("Dashboard listening on " + host + ":" + port),
);
