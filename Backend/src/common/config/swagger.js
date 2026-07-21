import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const getSwaggerSpec = () =>
  swaggerJsdoc({
    definition: {
      openapi: "3.0.0",
      info: {
        title: "Music Masters API",
        version: "1.0.0",
        description:
          "Backend API for Student, Teacher, and Admin workflows in Music Masters.",
      },
      servers: [{ url: "http://localhost:4000" }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
    apis: ["./src/modules/**/*.js"],
  });

const setupSwagger = (app) => {
  const spec = getSwaggerSpec();
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
  app.get("/openapi.json", (_, res) => {
    res.json(spec);
  });
};

export { setupSwagger };
