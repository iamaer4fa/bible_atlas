/**
 * Bible Atlas — Theographic Import Pipeline (Phase 3)
 *
 * Reads Theographic Bible Metadata and maps it to Bible Atlas internal identifiers.
 * Can run in ANALYSIS mode (no database required) or IMPORT mode (with DATABASE_URL).
 * Does NOT directly import relationships into verified production records.
 * Produces an import report with recommendations.
 *
 * License: Theographic data CC BY-SA 4.0 — see CC_BY_SA_4.0_ATTRIBUTION.md
 * Source: https://github.com/robertrouse/theographic-bible-metadata
 * Commit: 4886c5adb73e2237463cc35d3e97cb4a8614fabd
 */

import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

// ============================================
// Configuration
// ============================================
const REQUIRES_DATABASE = process.env.REQUIRES_DATABASE !== 'false';

interface TheographicPerson {
  id: string;
  createdTime: string;
  fields: {
    personLookup: string;
    personID: number;
    displayTitle: string;
    slug: string;
    name: string;
    isProperName: boolean;
    gender: string;
    birthYear: string;
    deathYear: string;
    birthPlace: string[];
    deathPlace: string[];
    memberOf: string[];
    dictionaryLink: string;
    dictionaryText: string;
    verseCount: number;
    verses: string[];
    [key: string]: any;
  };
}

interface TheographicDefinition {
  id: string;
  createdTime: string;
  fields: {
    slug: string;
    person: string[];
    text: string;
    citations: string[];
    status: string;
    confidence: string;
    model: string;
    generatedAt: string;
    batchId: string;
    sources: string[];
    [key: string]: any;
  };
}

// Report structure — generated purely from JSON analysis
interface ImportReport {
  totalTheographicPeople: number;
  totalTheographicDefinitions: number;
  baCharacterCount: number;
  baNameCollisionCount: number;
  matchedBySlug: number;
  matchedByName: number;
  newCharacters: number;
  alreadyExists: number;
  skippedDuplicate: number;
  conflicts: Array<{
    theographicSlug: string;
    theographicName: string;
    baSlugs: string[];
    reason: string;
  }>;
  aliasMatches: Array<{
    theographicSlug: string;
    baSlug: string;
    aliasType: string;
  }>;
  relationshipCandidates: Array<{
    sourceTheographic: string;
    targetTheographicName: string;
    relationshipType: string;
    evidence: string;
    action: 'investigate' | 'skip' | 'create_alias';
  }>;
  analysisMode: boolean;
  reportGeneratedAt: string;
}

// ============================================
// Main Pipeline
// ============================================

async function main() {
  console.log('🔄 Starting Phase 3: Data Normalization and Reconciliation Pipeline');
  const analysisMode = !REQUIRES_DATABASE;
  console.log(`   Mode: ${analysisMode ? 'ANALYSIS (no DB required)' : 'IMPORT (DATABASE_URL required)'}`);

  // ============================================
  // Step 1: Load Theographic Data (always works)
  // ============================================
  console.log('   📊 Loading Theographic Bible Metadata...');

  const peoplePath = path.resolve('./data/sources/theographic/json/people.json');
  const definitionsPath = path.resolve('./data/sources/theographic/json/definitions.json');

  if (!fs.existsSync(peoplePath)) {
    throw new Error(`Theographic people data not found at ${peoplePath}`);
  }
  if (!fs.existsSync(definitionsPath)) {
    throw new Error(`Theographic definitions data not found at ${definitionsPath}`);
  }

  const peopleData = JSON.parse(fs.readFileSync(peoplePath, 'utf8'));
  const definitionsData = JSON.parse(fs.readFileSync(definitionsPath, 'utf8'));

  const theographicPeople: TheographicPeople[] = peopleData;
  const theographicDefinitions: TheographicDefinition[] = definitionsData;

  console.log(`   📊 Theographic people: ${theographicPeople.length}`);
  console.log(`   📊 Theographic definitions: ${theographicDefinitions.length}`);

  // ============================================
  // Step 2: Load Bible Atlas Current State
  // ============================================
  let baCharacters: any[] = [];
  let baCharMap: Record<string, any> = {};
  let baNameMap: Record<string, string[]> = {};

  if (analysisMode) {
    // Analysis mode: load from backup files only
    console.log('   📊 Analysis mode: loading Bible Atlas state from backup files...');

    // Load from the most recent backup
    const backupDir = './backups';
    const backupFiles = fs.readdirSync(backupDir).filter(f => f.endsWith('.json')).sort().reverse();
    
    if (backupFiles.length > 0) {
      const backupPath = path.join(backupDir, backupFiles[0]);
      console.log(`     Using backup: ${backupFiles[0]}`);

      const charBackup = JSON.parse(fs.readFileSync(path.join(backupDir, 'backup-2026-12-18T05-44-55-165Z/biblical_character.json'), 'utf8'));
      baCharacters = charBackup.data;

      // Build character map from backup
      baCharMap = {};
      baNameMap = {};
      for (const c of baCharacters) {
        baCharMap[c.slug] = c;
        if (!baNameMap[c.canonicalName]) {
          baNameMap[c.canonicalName] = [];
        }
        baNameMap[c.canonicalName].push(c.slug);
      }
    } else {
      console.log('   ⚠️  No backup files found; proceeding with empty BA state');
    }
  } else {
    // Import mode: connect to database
    console.log('   📊 Import mode: connecting to database...');
    const prisma = new PrismaClient();
    baCharacters = await prisma.biblicalCharacter.findMany({
      select: { id: true, canonicalName: true, slug: true },
    });
    baCharMap = {};
    baNameMap = {};
    for (const c of baCharacters) {
      baCharMap[c.slug] = { slug: c.slug, canonicalName: c.canonicalName };
      if (!baNameMap[c.canonicalName]) {
        baNameMap[c.canonicalName] = [];
      }
      baNameMap[c.canonicalName].push(c.slug);
    }
    await prisma.$disconnect();
  }

  console.log(`   📊 Bible Atlas characters: ${baCharacters.length}`);

  // Check for name collisions in BA
  const nameCollisionMap: Record<string, string[]> = {};
  for (const [name, slugs] of Object.entries(baNameMap)) {
    if (slugs.length > 1) {
      nameCollisionMap[name] = slugs;
    }
  }
  console.log(`   ⚠️  Name collisions in BA (same canonicalName, different slugs): ${Object.keys(nameCollisionMap).length}`);
  // Show a few examples
  let collisionCount = 0;
  for (const [name, slugs] of Object.entries(nameCollisionMap)) {
    if (collisionCount < 5) {
      console.log(`      ${name}: ${slugs.join(', ')}`);
      collisionCount++;
    }
  }

  // ============================================
  // Step 3: Build Mapping — Theographic → Bible Atlas
  // ============================================
  console.log('   🔄 Building Theographic → BA identifier mapping...');

  let matchedBySlug = 0;
  let matchedByName = 0;
  let newCharacters = 0;
  let alreadyExists = 0;
  let skippedDuplicate = 0;
  const conflicts: Array<{
    theographicSlug: string;
    theographicName: string;
    baSlugs: string[];
    reason: string;
  }> = [];

  const aliasMatches: Array<{
    theographicSlug: string;
    baSlug: string;
    aliasType: string;
  }> = [];

  const relationshipCandidates: Array<{
    sourceTheographic: string;
    targetTheographicName: string;
    relationshipType: string;
    evidence: string;
    action: 'investigate' | 'skip' | 'create_alias';
  }> = [];

  // Process each Theographic person
  for (const person of theographicPeople) {
    const tgSlug = person.fields.slug;
    const tgName = person.fields.name;
    const tgGender = person.fields.gender.toLowerCase();
    const tgBirth = person.fields.birthYear;
    const tgDeath = person.fields.deathYear;

    let baChar: any = null;
    let matchType: 'slug' | 'name' | 'fuzzy' | 'none' = 'none';

    // 1. Exact slug match
    if (baCharMap[tgSlug]) {
      baChar = baCharMap[tgSlug];
      matchType = 'slug';
      matchedBySlug++;
    }
    // 2. Name-based match (handle collisions)
    else if (baNameMap[tgName]) {
      const possibleSlugs = baNameMap[tgName];
      if (possibleSlugs.length === 1) {
        baChar = { slug: possibleSlugs[0] };
        matchType = 'name';
        matchedByName++;
      } else {
        // Conflict: multiple BA characters share this name
        conflicts.push({
          theographicSlug: tgSlug,
          theographicName: tgName,
          baSlugs: possibleSlugs,
          reason: `Multiple Bible Atlas characters share name "${tgName}": ${possibleSlugs.join(', ')}. ` +
                   `Theographic slug "${tgSlug}" cannot be automatically matched. ` +
                   `Manual review required to determine which BA character this is. ` +
                   `These may be different individuals with the same name, ` +
                   `or the same individual known by different names/translations.`,
        });
        skippedDuplicate++;
        continue;
      }
    }
    // 3. No match found — new character
    else {
      newCharacters++;
      matchType = 'new';
    }

    // ==========================================
    // Step 4: Check for alias relationships
    // ==========================================
    if (baChar && baChar.slug) {
      // Check definition for person references
      const def = theographicDefinitions.find(d => d.fields.slug === tgSlug);
      if (def && def.fields.person) {
        for (const personRef of def.fields.person) {
          // personRef is a theographic person ID like "recv0dAY2ULzJ687g"
          const personWithId = theographicPeople.find(p => p.id === personRef);
          if (personWithId) {
            const personSlug = personWithId.fields.slug;
            // If this person is already mapped to a different BA slug, record as alias
            if (baCharMap[personSlug] && baCharMap[personSlug].slug !== baChar.slug) {
              aliasMatches.push({
                theographicSlug: tgSlug,
                baSlug: baChar.slug,
                aliasType: 'alternate_representation',
              });
            }
          }
        }
      }
    }

    // ==========================================
    // Step 5: Collect Relationship Candidates
    // ==========================================
    // Look at definition text for relationship evidence
    const def = theographicDefinitions.find(d => d.fields.slug === tgSlug);
    if (def && def.fields.text) {
      const text = def.fields.text;

      // Relationship pattern keywords
      const relationshipPatterns = [
        { pattern: /(?:father of|son of|daughter of|child of)\s+([A-Z][a-z](?:[\s-][A-Z][a-z]+)*)/gi, type: 'parent' },
        { pattern: /(?:mother of|wife of|husband of|spouse of)\s+([A-Z][a-z](?:[\s-][A-Z][a-z]+)*)/gi, type: 'spouse' },
        { pattern: /(?:brother of|sister of|sibling of)\s+([A-Z][a-z](?:[\s-][A-Z][a-z]+)*)/gi, type: 'sibling' },
        { pattern: /(?: uncle of| aunt of)\s+([A-Z][a-z](?:[\s-][A-Z][a-z]+)*)/gi, type: 'uncle_aunt' },
        { pattern: /(?: cousin of)\s+([A-Z][a-z](?:[\s-][A-Z][a-z]+)*)/gi, type: 'cousin' },
      ];

      for (const { pattern, type } of relationshipPatterns) {
        const matches = text.match(pattern);
        if (matches) {
          for (const match of matches) {
            const nameMatch = match.match(/of\s+([A-Z][a-z](?:[\s-][A-Z][a-z]+)*)/i);
            if (nameMatch) {
              const relatedName = nameMatch[1];
              relationshipCandidates.push({
                sourceTheographic: tgSlug,
                targetTheographicName: relatedName,
                relationshipType: type,
                evidence: `Theographic definition for ${tgName} mentions: "${match}"`,
                action: 'investigate', // Must verify against BA data before importing
              });
            }
          }
        }
      }
    }
  }

  // ============================================
  // Step 6: Generate Import Report
  // ============================================
  const totalTheographicPeople = theographicPeople.length;
  const totalBaCharacters = baCharacters.length;

  // Count relationship types
  const typeCounts: Record<string, number> = {};
  for (const rc of relationshipCandidates) {
    typeCounts[rc.relationshipType] = (typeCounts[rc.relationshipType] || 0) + 1;
  }

  const report: ImportReport = {
    totalTheographicPeople,
    totalTheographicDefinitions: theographicDefinitions.length,
    baCharacterCount: totalBaCharacters,
    baNameCollisionCount: Object.keys(nameCollisionMap).length,
    matchedBySlug,
    matchedByName,
    newCharacters: newCharacters - alreadyExists - skippedDuplicate,
    alreadyExists,
    skippedDuplicate,
    conflicts,
    aliasMatches,
    relationshipCandidates,
    analysisMode,
    reportGeneratedAt: new Date().toISOString(),
  };

  // ============================================
  // Output Report
  // ============================================
  console.log('\n' + '='.repeat(70));
  console.log('   PHASE 3: DATA NORMALIZATION & RECONCILIATION REPORT');
  console.log('='.repeat(70));

  console.log('\n📊 ANALYSIS SUMMARY');
  console.log(`   Theographic people processed:  ${totalTheographicPeople}`);
  console.log(`   Theographic definitions:       ${theographicDefinitions.length}`);
  console.log(`   Bible Atlas characters:        ${totalBaCharacters}`);
  console.log(`   BA name collisions:            ${Object.keys(nameCollisionMap).length}`);

  console.log('\n🔍 MATCHING RESULTS');
  console.log(`   Matched by exact slug:         ${matchedBySlug}`);
  console.log(`   Matched by name:               ${matchedByName}`);
  console.log(`   New characters (not in BA):    ${newCharacters}`);
  console.log(`   Already exist in BA:           ${alreadyExists}`);
  console.log(`   Skipped (duplicate/conflict):  ${skippedDuplicate}`);

  if (conflicts.length > 0) {
    console.log('\n⚠️  CONFLICTS REQUIRING MANUAL REVIEW ('.concat(conflicts.length.toString()).concat('):'));
    for (const conflict of conflicts) {
      console.log('\n   • Theographic: '.concat(conflict.theographicName).concat(' (').concat(conflict.theographicSlug).concat(')'));
      console.log('     Bible Atlas slugs: '.concat(conflict.baSlugs.join(', ')));
      console.log('     '.concat(conflict.reason));
    }
  }

  if (aliasMatches.length > 0) {
    console.log('\n🔗 ALIAS MATCHES ('.concat(aliasMatches.length.toString()).concat('):'));
    for (const am of aliasMatches) {
      console.log('   • '.concat(am.theographicSlug).concat(' → BA slug '.concat(am.baSlug).concat(' (').concat(am.aliasType).concat(')')));
    }
  }

  if (relationshipCandidates.length > 0) {
    console.log('\n👥 RELATIONSHIP CANDIDATES ('.concat(relationshipCandidates.length.toString()).concat(')'));
    console.log('   ⚠️  CRITICAL: Do NOT auto-import these into production relationships');
    console.log('   Each candidate must be manually verified against biblical sources.');
    console.log('   Relationship type distribution:');
    for (const [type, count] of Object.entries(typeCounts)) {
      console.log("     • ".concat(type).concat(': '.concat(count.toString())));
    }
  }

  console.log('\n✅ RECOMMENDATIONS');
  console.log('   1. Review all '.concat(conflicts.length.toString()).concat(' conflicts before any database modifications'));
  console.log('   2. Review all '.concat(relationshipCandidates.length.toString()).concat(' relationship candidates — do NOT auto-import into production relationships'));
  console.log('   3. Use '.concat(aliasMatches.length.toString()).concat(' alias matches to refine character identity'));
  console.log('   4. Phase 4: Review PostgreSQL schema for column drift (external_links, era)');
  console.log('   5. Consider creating Prisma migrations instead of using `db push`');

  console.log('\n' + '='.repeat(70));
  console.log('   Pipeline complete.');
  console.log('   Theographic source files are PRESERVED (read-only).');
  console.log('   Original upstream commit: 4886c5adb73e2237463cc35d3e97cb4a8614fabd');
  console.log('='.repeat(70));
}

// Run main
main().catch((e) => {
  console.error('❌ Pipeline failed:', e);
  process.exit(1);
});