import { PrismaClient, type RelationshipReviewStatus } from '@prisma/client';

const prisma = new PrismaClient();
const reviewStatuses: Record<string, RelationshipReviewStatus> = {
  pending: 'PENDING',
  verified: 'VERIFIED',
  rejected: 'REJECTED',
  disputed: 'DISPUTED',
};

async function main() {
  const [target, id, statusText, reviewedBy, ...reasonParts] = process.argv.slice(2);
  const status = reviewStatuses[statusText];
  const reason = reasonParts.join(' ').trim();

  if (
    !['relationship', 'genealogy', 'theographic'].includes(target)
    || !id
    || !status
    || !reviewedBy
    || !reason
  ) {
    throw new Error(
      'Usage: npm run review:relationship -- <relationship|genealogy|theographic> <id> <pending|verified|rejected|disputed> <reviewer> <reason>',
    );
  }

  const reviewedAt = new Date();
  await prisma.$transaction(async (transaction) => {
    if (target === 'relationship') {
      await transaction.characterRelationship.update({
        where: { id },
        data: { reviewStatus: status, reviewedBy, reviewedAt, reviewNote: reason },
      });
      await transaction.relationshipReviewDecision.create({
        data: { relationshipId: id, status, reviewedBy, reviewedAt, reason },
      });
    } else if (target === 'genealogy') {
      await transaction.genealogyEdge.update({
        where: { id },
        data: { reviewStatus: status, reviewedBy, reviewedAt, reviewNote: reason },
      });
      await transaction.relationshipReviewDecision.create({
        data: { genealogyEdgeId: id, status, reviewedBy, reviewedAt, reason },
      });
    } else {
      await transaction.theographicRelationshipAssertion.update({
        where: { id },
        data: { reviewStatus: status, reviewedBy, reviewedAt, reviewNote: reason },
      });
      await transaction.relationshipReviewDecision.create({
        data: { sourceAssertionId: id, status, reviewedBy, reviewedAt, reason },
      });
    }
  });

  console.log(`Recorded ${statusText} review for ${target} ${id}.`);
}

main()
  .catch((error: unknown) => {
    console.error('Relationship review failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
