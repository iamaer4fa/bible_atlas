import autoload from '@fastify/autoload';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import sensible from '@fastify/sensible';
import swagger from '@fastify/swagger';
import swaggerUI from '@fastify/swagger-ui';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
export async function app(fastify) {
    // Core plugins
    await fastify.register(sensible);
    fastify.decorateRequest('authUser', null);
    // Security
    await fastify.register(helmet, {
        contentSecurityPolicy: false, // We'll configure this per route if needed
    });
    // CORS
    await fastify.register(cors, {
        origin: process.env.FRONTEND_URL || 'http://localhost:4000',
        credentials: true,
    });
    // Rate limiting
    await fastify.register(rateLimit, {
        max: 100,
        timeWindow: '1 minute',
    });
    // Swagger/OpenAPI
    await fastify.register(swagger, {
        openapi: {
            info: {
                title: 'Bible Atlas API',
                description: 'Interactive Bible knowledge and exploration API',
                version: '0.1.0',
            },
            servers: [
                { url: `http://localhost:4001`, description: 'Development server' },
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
        },
    });
    await fastify.register(swaggerUI, {
        routePrefix: '/docs',
        uiConfig: {
            docExpansion: 'list',
            deepLinking: true,
        },
    });
    // Health check
    fastify.get('/health', async () => {
        return { status: 'ok', timestamp: new Date().toISOString() };
    });
    // API routes (auto-loaded from routes directory)
    await fastify.register(autoload, {
        dir: join(__dirname, 'routes'),
        options: { prefix: '/api' },
    });
    // 404 handler
    fastify.setNotFoundHandler(async (request, reply) => {
        return reply.code(404).send({
            error: 'Not Found',
            message: `Route ${request.method}:${request.url} not found`,
            statusCode: 404,
        });
    });
    // Error handler
    fastify.setErrorHandler(async (error, request, reply) => {
        fastify.log.error(error);
        if (error.validation) {
            return reply.code(400).send({
                error: 'Bad Request',
                message: 'Validation failed',
                details: error.validation,
                statusCode: 400,
            });
        }
        const statusCode = error.statusCode || 500;
        return reply.code(statusCode).send({
            error: statusCode === 500 ? 'Internal Server Error' : error.message,
            message: statusCode === 500 ? 'An unexpected error occurred' : error.message,
            statusCode,
        });
    });
}
//# sourceMappingURL=app.js.map