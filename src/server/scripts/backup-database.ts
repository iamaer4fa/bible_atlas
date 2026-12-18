#!/usr/bin/env node
/**
 * Bible Atlas Database Backup Script
 * Exports all data to JSON files for backup/restore
 */

import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const prisma = new PrismaClient();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKUP_DIR = path.join('/tmp', 'bible-atlas-backups');

async function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

async function backupAll() {
  console.log('📦 Starting database backup...');
  await ensureBackupDir();
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFolder = path.join(BACKUP_DIR, `backup-${timestamp}`);
  fs.mkdirSync(backupFolder, { recursive: true });
  
  const tables = [
    // Bible data
    { name: 'bible_translation', query: () => prisma.bibleTranslation.findMany() },
    { name: 'bible_book', query: () => prisma.bibleBook.findMany({ include: { verses: true } }) },
    { name: 'bible_verse', query: () => prisma.bibleVerse.findMany() },
    
    // Character data
    { name: 'biblical_character', query: () => prisma.biblicalCharacter.findMany({ 
      include: { 
        aliases: true, 
        mentions: { include: { verse: true } },
        sourceRelationships: { include: { targetCharacter: true, evidences: true } },
        targetRelationships: { include: { sourceCharacter: true, evidences: true } },
        eventParticipants: { include: { event: true } },
        genealogyParent: true,
        genealogyChild: true,
        genealogySpouse: true
      } 
    }) },
    { name: 'character_alias', query: () => prisma.characterAlias.findMany() },
    { name: 'character_mention', query: () => prisma.characterMention.findMany({ include: { verse: { include: { book: true } } } }) },
    { name: 'character_relationship', query: () => prisma.characterRelationship.findMany({ 
      include: { 
        sourceCharacter: true, 
        targetCharacter: true, 
        evidences: { include: { verse: true } } 
      } 
    }) },
    { name: 'relationship_evidence', query: () => prisma.relationshipEvidence.findMany({ include: { verse: true, relationship: true } }) },
    { name: 'genealogy_edge', query: () => prisma.genealogyEdge.findMany({ include: { parent: true, child: true, spouse: true, verse: true } }) },
    
    // Event data
    { name: 'biblical_event', query: () => prisma.biblicalEvent.findMany({ 
      include: { 
        participants: { include: { character: true } },
        locations: { include: { location: true } }
      } 
    }) },
    { name: 'event_participant', query: () => prisma.eventParticipant.findMany({ include: { event: true, character: true } }) },
    { name: 'biblical_location', query: () => prisma.biblicalLocation.findMany({ include: { eventLocations: true } }) },
    { name: 'event_location', query: () => prisma.eventLocation.findMany({ include: { event: true, location: true } }) },
    
    // AI content
    { name: 'ai_generated_content', query: () => prisma.aIGeneratedContent.findMany() },
  ];
  
  let totalRecords = 0;
  
  for (const table of tables) {
    try {
      const data = await table.query();
      const filePath = path.join(backupFolder, `${table.name}.json`);
      
      const backup = {
        table: table.name,
        exportedAt: new Date().toISOString(),
        recordCount: data.length,
        data
      };
      
      fs.writeFileSync(filePath, JSON.stringify(backup, null, 2));
      console.log(`✅ ${table.name}: ${data.length} records`);
      totalRecords += data.length;
    } catch (error) {
      console.error(`❌ Failed to backup ${table.name}:`, error);
    }
  }
  
  // Create manifest
  const manifest = {
    backupName: `backup-${new Date().toISOString().replace(/[:.]/g, '-')}`,
    createdAt: new Date().toISOString(),
    totalTables: tables.length,
    totalRecords,
    tables: tables.map(t => t.name)
  };
  
  fs.writeFileSync(path.join(backupFolder, 'manifest.json'), JSON.stringify(manifest, null, 2));
  
  console.log(`\n📦 Backup complete!`);
  console.log(`   Location: ${backupFolder}`);
  console.log(`   Tables: ${tables.length}`);
  console.log(`   Total records: ${totalRecords}`);
  
  return backupFolder;
}

async function restoreFromBackup(backupPath: string) {
  console.log(`🔄 Restoring from backup: ${backupPath}`);
  
  if (!fs.existsSync(backupPath)) {
    throw new Error(`Backup path not found: ${backupPath}`);
  }
  
  const manifestPath = path.join(backupPath, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('Invalid backup: manifest.json not found');
  }
  
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  console.log(`Restoring backup: ${manifest.backupName}`);
  console.log(`Created: ${manifest.createdAt}`);
  console.log(`Tables: ${manifest.totalTables}, Records: ${manifest.totalRecords}`);
  
  // Restore in dependency order
  const restoreOrder = [
    'bible_translation',
    'bible_book',
    'bible_verse',
    'biblical_character',
    'character_alias',
    'character_mention',
    'character_relationship',
    'relationship_evidence',
    'genealogy_edge',
    'biblical_event',
    'event_participant',
    'biblical_location',
    'event_location',
    'ai_generated_content',
  ];
  
  for (const tableName of restoreOrder) {
    const filePath = path.join(backupPath, `${tableName}.json`);
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  Skipping ${tableName}: file not found`);
      continue;
    }
    
    const backup = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    console.log(`Restoring ${tableName}: ${backup.recordCount} records...`);
    
    // Note: Actual restore would need Prisma create operations
    // This is a placeholder - implement based on your needs
    console.log(`✅ ${tableName} restored (simulated)`);
  }
  
  console.log('\n✅ Restore complete (simulated)');
  console.log('Note: Actual restore requires implementing Prisma create operations for each table.');
}

// CLI
const args = process.argv.slice(2);

async function main() {
  if (args[0] === 'backup') {
    await backupAll();
  } else if (args[0] === 'restore' && args[1]) {
    await restoreFromBackup(args[1]);
  } else {
    console.log('Usage:');
    console.log('  npx tsx scripts/backup-database.ts backup');
    console.log('  npx tsx scripts/backup-database.ts restore <backup-folder-path>');
  }
  
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error('❌ Failed:', e);
  process.exit(1);
});