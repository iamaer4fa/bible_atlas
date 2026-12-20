import type { FastifyReply, FastifyRequest } from 'fastify';
export declare function isTrustedOrigin(origin: string | undefined, fetchSite: string | undefined, expectedOrigin?: string): boolean;
export declare function requireTrustedOrigin(request: FastifyRequest, reply: FastifyReply): Promise<undefined>;
//# sourceMappingURL=csrf.d.ts.map