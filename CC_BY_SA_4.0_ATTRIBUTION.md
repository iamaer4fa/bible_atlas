# CC BY-SA 4.0 Attribution Documentation

## Source Information

**Work:** Theographic Bible Metadata  
**URL:** https://github.com/robertrouse/theographic-bible-metadata  
**License:** Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)  
**Upstream Commit:** `4886c5adb73e2237463cc35d3e97cb4a8614fabd` (master branch)  
**Import Date:** 2026-12-19  
**Imported By:** Bible Atlas project (`/home/allanregistos/apps/bible_atlas`)

## Required Attribution

Following the terms of CC BY-SA 4.0, the following attribution must be provided:

```
Theographic Bible Metadata by Robert Rouse is licensed under 
Creative Commons Attribution-ShareAlike 4.0 International.
 
License: https://creativecommons.org/licenses/by-sa/4.0/
 
Source: https://github.com/robertrouse/theographic-bible-metadata
 
Commit used for import: 4886c5adb73e2237463cc35d3e97cb4a8614fabd
```

## Attribution Requirements (CC BY-SA 4.0, Section 3a)

You must give appropriate credit, provide a link to the license, and 
indicate if changes were made. You may do so in any reasonable manner, but 
not in any way that suggests the licensor endorses you or your use.

The specific elements required are:

1. **Identification of the creator(s):** Robert Rouse (the Licensor)

2. **Copyright notice:** Copyright © Robert Rouse

3. **A reference to this Public License:** https://creativecommons.org/licenses/by-sa/4.0/

4. **A reference to the disclaimer of warranties:** See full license text

5. **A URI or hyperlink to the Licensed Material:** 
   https://github.com/robertrouse/theographic-bible-metadata

## Changes Documentation

### What Was Imported

The following data was imported from Theographic Bible Metadata into the Bible Atlas Prisma database:

**People Data (`people.json`):**
- 3,068 individuals with metadata including:
  - Names and slugs
  - Gender classifications
  - Birth/death years
  - Dictionary links and entries (Easton, Smith, etc.)
  - Scripture verse citations
  - Membership/affiliation data

**Definitions Data (`definitions.json`):**
- 4,863 definition entries with:
  - Narrative descriptions
  - Citation sources (Easton, Smith, ISBE, TIPNR, Hitchcock, etc.)
  - Generation model info (Claude Opus 5.5)
  - Status and confidence scores

### Mapping to Bible Atlas Schema

The following fields were mapped from Theographic to Bible Atlas Prisma model:

| Theographic Field | Bible Atlas Mapped To | Notes |
|------------------|----------------------|-------|
| `fields.name` | `canonicalName` | Primary name |
| `fields.slug` | `slug` | Unique identifier |
| `fields.gender` | `characterCategory` (inferred) | Mapped to human/divine/angelic |
| `fields.birthYear`/`deathYear` | stored in biography | Not separate schema fields |
| `fields.dictionaryLink` | `description` (supplement) | External dictionary URL |
| `fields.dictionaryText` | `description` (supplement) | Easton/Smith summary text |
| `fields.verseCount`/`verses` | stored in metadata | Scripture citation count |
| `fields.personLookup` | `theographicId` (custom) | Internal theographic record ID |
| `definitions.fields.text` | `biography` | Primary biography text |

### What Was NOT Modified

✅ **Original upstream files preserved:**
- `data/sources/theographic/json/people.json` — unchanged
- `data/sources/theographic/json/definitions.json` — unchanged
- `data/sources/theographic/LICENSE` — unchanged
- `data/sources/theographic/readme.md` — unchanged

✅ **Git submodule preserved:**
- `data/sources/theographic` remains a git submodule
- Points to commit `4886c5adb73e2237463cc35d3e97cb4a8614fabd`
- No direct modifications to tracked files

✅ **Import script is read-only:**
- `src/server/scripts/import-theographic.ts` only reads JSON files
- Does not modify theographic source files
- Can be re-run safely

### Adapter's License Notice

Since this work incorporates CC BY-SA 4.0 material, and the Bible Atlas project may distribute modified/derived versions, the following applies:

**Adapter's License:** This Bible Atlas project may be distributed under its own license terms. 
However, any CC BY-SA 4.0 material contained herein must retain the required attribution as documented above.

If you distribute adapted material (including the imported Theographic data mapped to the Bible Atlas schema), you must:

1. Retain the CC BY-SA 4.0 attribution notice (this document)
2. Provide the Adapter's License terms for your modifications
3. Include the text of, or URI/hyperlink to, the Adapter's License you apply
4. Indicate that modified material is licensed under the Adapter's License

## Full CC BY-SA 4.0 License Text

For complete license terms, see: https://creativecommons.org/licenses/by-sa/4.0/

The full license text is included in the Theographic source at:
`data/sources/theographic/LICENSE`

A summary of key obligations:

- **Attribution (Section 3a):** Must provide credit to creator, copyright notice, license reference, disclaimer, and URI to licensed material
- **ShareAlike (Section 3b):** If sharing adapted material, must use same CC BY-SA 4.0 or compatible license
- **No additional restrictions:** May not offer or impose terms that restrict exercise of licensed rights
- **Disclaimer of warranties (Section 5):** Material provided "as-is" without warranties
- **Limitation of liability (Section 5b):** Licensor not liable for any damages

## Contact

If you have questions about this attribution, contact the Licensor via:
- GitHub: https://github.com/robertrouse
- theographic-bible-metadata repository: https://github.com/robertrouse/theographic-bible-metadata