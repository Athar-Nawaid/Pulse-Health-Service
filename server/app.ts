import express from "express";
import { usage } from "./controller.ts";
export const app = express();
app.get("/api/usage", usage);
