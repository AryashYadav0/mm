import { Router } from "express";
import { adminRouter } from "./admin/index.js";
import { authRouter } from "./auth/index.js";
import { studentRoutes } from "./student/index.js";
import { teacherRouter } from "./teacher/index.js";

const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/student", studentRoutes);
apiRouter.use("/teacher", teacherRouter);
apiRouter.use("/admin", adminRouter);

export { apiRouter };
export { adminRouter, authRouter, studentRoutes, teacherRouter };
