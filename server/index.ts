import express from "express";
import { app } from "./app.ts";
app.use(express.static("dist"));
app.listen(3000, "127.0.0.1", () =>
  console.log("Dashboard at http://localhost:3000"),
);
