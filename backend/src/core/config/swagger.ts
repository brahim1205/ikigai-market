import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

 
const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'IKIGAÏ Market Backend API',
      version: '1.0.0',
      description: 'API documentation for IKIGAÏ Market Backend',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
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
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/api/v1/routes/*.ts', './src/api/v1/controllers/*.ts'],
};

 
const specs = swaggerJSDoc(options);

export { swaggerUi, specs };
