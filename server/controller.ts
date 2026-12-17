import type { Request, Response } from "express";
import { z } from "zod";
import { dataset } from "./repository.ts";
import { report } from "./analytics.ts";
const filters = z
  .strictObject({
    from: z.iso.date(),
    to: z.iso.date(),
    service: z.string().min(1),
    search: z.string(),
  })
  .partial();
export function usage(req: Request, res: Response) {
  const input = filters.safeParse(req.query);
  const result = input.success && report(dataset, input.data);
  if (!result)
    res
      .status(400)
      .json({
        error:
          "Check the service and select an ordered date range within the report.",
      });
  else res.json(result);
}
