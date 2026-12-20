import { FastifyInstance } from 'fastify';
import { z } from 'zod';
export declare const relationshipGraphQuerySchema: z.ZodObject<{
    center: z.ZodString;
    depth: z.ZodDefault<z.ZodNumber>;
    types: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    limit: number;
    depth: number;
    center: string;
    types?: string | undefined;
}, {
    center: string;
    limit?: number | undefined;
    depth?: number | undefined;
    types?: string | undefined;
}>;
export declare function relationshipRoutes(fastify: FastifyInstance): Promise<void>;
//# sourceMappingURL=relationships.d.ts.map