import type { FastifyInstance } from 'fastify';
import { type AuthenticatedUser } from '../lib/authorization.js';
declare const entityTypes: readonly ["character", "alias", "relationship", "genealogy", "event", "location", "eventParticipant", "eventLocation"];
declare const operations: readonly ["CREATE", "UPDATE", "ARCHIVE", "RESTORE"];
export type EntityType = (typeof entityTypes)[number];
export type Operation = (typeof operations)[number];
export type CurrentEntity = {
    values: Record<string, unknown>;
    archived: boolean;
    scriptureReferences?: Record<string, string>;
    scriptureReference?: string | null;
} | null;
export declare function stableJson(value: unknown): string;
export declare function makeNextValues(entityType: EntityType, operation: Operation, submitted: Record<string, unknown>, current: CurrentEntity, role: AuthenticatedUser['role']): Record<string, unknown>;
export declare function adminRoutes(fastify: FastifyInstance): Promise<void>;
export {};
//# sourceMappingURL=admin.d.ts.map