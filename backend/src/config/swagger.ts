import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Family Expense Manager API',
      version: '1.0.0',
      description:
        'Private Household Financial Management System REST API with PostgreSQL, Prisma, JWT Rotation, RBAC, Assisted Access, and Immutable Audit Logging.',
    },
    servers: [
      {
        url: '/api',
        description: 'Primary API base path',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
