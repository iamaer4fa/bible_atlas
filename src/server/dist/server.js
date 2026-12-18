import Fastify from 'fastify';
import { app } from './app.js';
const start = async () => {
    const server = Fastify({
        logger: {
            level: process.env.LOG_LEVEL || 'info',
            transport: process.env.NODE_ENV !== 'production' ? {
                target: 'pino-pretty',
                options: { colorize: true }
            } : undefined
        }
    });
    // Register the main app
    await server.register(app);
    const port = parseInt(process.env.PORT || '4001', 10);
    const host = process.env.HOST || '0.0.0.0';
    try {
        await server.listen({ port, host });
        console.log(`🚀 Server running at http://${host}:${port}`);
    }
    catch (err) {
        server.log.error(err);
        process.exit(1);
    }
};
start();
//# sourceMappingURL=server.js.map