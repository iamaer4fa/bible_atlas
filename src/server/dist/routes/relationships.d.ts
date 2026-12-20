import { FastifyInstance } from 'fastify';
import { z } from 'zod';
export declare const relationshipGraphQuerySchema: z.ZodObject<{
    center: z.ZodString;
    depth: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    types: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare function relationshipRoutes(fastify: FastifyInstance): Promise<void>;
//# sourceMappingURL=relationships.d.ts.map