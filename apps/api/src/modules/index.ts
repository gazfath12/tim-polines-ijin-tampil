import { Router } from "express";
import { authRouter } from "./auth.routes.js";
import { homescreenRouter } from "./homescreen.routes.js";
import { disastersRouter } from "./disasters.routes.js";
import { locationsRouter } from "./locations.routes.js";
import { evacuationRouter } from "./evacuation.routes.js";
import { mapRouter } from "./map.routes.js";
import { statsRouter } from "./stats.routes.js";
import { volunteerRouter } from "./volunteer.routes.js";
import { demoRouter } from "./demo.routes.js";
import { notificationsRouter } from "./notifications.routes.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/homescreen", homescreenRouter);
apiRouter.use("/disasters", disastersRouter);
apiRouter.use("/locations", locationsRouter);
apiRouter.use("/evacuation", evacuationRouter);
apiRouter.use("/map", mapRouter);
apiRouter.use("/stats", statsRouter);
apiRouter.use("/volunteer", volunteerRouter);
apiRouter.use("/demo", demoRouter);
apiRouter.use("/notifications", notificationsRouter);
