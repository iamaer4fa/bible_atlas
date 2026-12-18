import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create Bible Translation (WEB)
  const webTranslation = await prisma.bibleTranslation.upsert({
    where: { abbreviation: 'WEB' },
    update: {},
    create: {
      name: 'World English Bible',
      abbreviation: 'WEB',
      language: 'en',
      license: 'Public Domain',
      copyrightNotice: 'The World English Bible is Public Domain. You may copy, publish, distribute, redistribute, sell, give away, quote, memorize, read publicly, broadcast, or use the World English Bible in any way you see fit.',
      sourceUri: 'https://ebible.org/Scriptures/web.zip',
      importVersion: '2026.12',
    },
  });

  console.log('✅ Bible translation created:', webTranslation.name);

  // Create Bible Books for Protestant Canon
  const books = [
    // Old Testament
    { name: 'Genesis', testament: 'OT', chapters: 50, order: 1, abbr: 'Gen' },
    { name: 'Exodus', testament: 'OT', chapters: 40, order: 2, abbr: 'Exod' },
    { name: 'Leviticus', testament: 'OT', chapters: 27, order: 3, abbr: 'Lev' },
    { name: 'Numbers', testament: 'OT', chapters: 36, order: 4, abbr: 'Num' },
    { name: 'Deuteronomy', testament: 'OT', chapters: 34, order: 5, abbr: 'Deut' },
    { name: 'Joshua', testament: 'OT', chapters: 24, order: 6, abbr: 'Josh' },
    { name: 'Judges', testament: 'OT', chapters: 21, order: 7, abbr: 'Judg' },
    { name: 'Ruth', testament: 'OT', chapters: 4, order: 8, abbr: 'Ruth' },
    { name: '1 Samuel', testament: 'OT', chapters: 31, order: 9, abbr: '1 Sam' },
    { name: '2 Samuel', testament: 'OT', chapters: 24, order: 10, abbr: '2 Sam' },
    { name: '1 Kings', testament: 'OT', chapters: 22, order: 11, abbr: '1 Kgs' },
    { name: '2 Kings', testament: 'OT', chapters: 25, order: 12, abbr: '2 Kgs' },
    { name: '1 Chronicles', testament: 'OT', chapters: 29, order: 13, abbr: '1 Chr' },
    { name: '2 Chronicles', testament: 'OT', chapters: 36, order: 14, abbr: '2 Chr' },
    { name: 'Ezra', testament: 'OT', chapters: 10, order: 15, abbr: 'Ezra' },
    { name: 'Nehemiah', testament: 'OT', chapters: 13, order: 16, abbr: 'Neh' },
    { name: 'Esther', testament: 'OT', chapters: 10, order: 17, abbr: 'Esth' },
    { name: 'Job', testament: 'OT', chapters: 42, order: 18, abbr: 'Job' },
    { name: 'Psalms', testament: 'OT', chapters: 150, order: 19, abbr: 'Ps' },
    { name: 'Proverbs', testament: 'OT', chapters: 31, order: 20, abbr: 'Prov' },
    { name: 'Ecclesiastes', testament: 'OT', chapters: 12, order: 21, abbr: 'Eccl' },
    { name: 'Song of Solomon', testament: 'OT', chapters: 8, order: 22, abbr: 'Song' },
    { name: 'Isaiah', testament: 'OT', chapters: 66, order: 23, abbr: 'Isa' },
    { name: 'Jeremiah', testament: 'OT', chapters: 52, order: 24, abbr: 'Jer' },
    { name: 'Lamentations', testament: 'OT', chapters: 5, order: 25, abbr: 'Lam' },
    { name: 'Ezekiel', testament: 'OT', chapters: 48, order: 26, abbr: 'Ezek' },
    { name: 'Daniel', testament: 'OT', chapters: 12, order: 27, abbr: 'Dan' },
    { name: 'Hosea', testament: 'OT', chapters: 14, order: 28, abbr: 'Hos' },
    { name: 'Joel', testament: 'OT', chapters: 3, order: 29, abbr: 'Joel' },
    { name: 'Amos', testament: 'OT', chapters: 9, order: 30, abbr: 'Amos' },
    { name: 'Obadiah', testament: 'OT', chapters: 1, order: 31, abbr: 'Obad' },
    { name: 'Jonah', testament: 'OT', chapters: 4, order: 32, abbr: 'Jonah' },
    { name: 'Micah', testament: 'OT', chapters: 7, order: 33, abbr: 'Mic' },
    { name: 'Nahum', testament: 'OT', chapters: 3, order: 34, abbr: 'Nah' },
    { name: 'Habakkuk', testament: 'OT', chapters: 3, order: 35, abbr: 'Hab' },
    { name: 'Zephaniah', testament: 'OT', chapters: 3, order: 36, abbr: 'Zeph' },
    { name: 'Haggai', testament: 'OT', chapters: 2, order: 37, abbr: 'Hag' },
    { name: 'Zechariah', testament: 'OT', chapters: 14, order: 38, abbr: 'Zech' },
    { name: 'Malachi', testament: 'OT', chapters: 4, order: 39, abbr: 'Mal' },
    // New Testament
    { name: 'Matthew', testament: 'NT', chapters: 28, order: 40, abbr: 'Matt' },
    { name: 'Mark', testament: 'NT', chapters: 16, order: 41, abbr: 'Mark' },
    { name: 'Luke', testament: 'NT', chapters: 24, order: 42, abbr: 'Luke' },
    { name: 'John', testament: 'NT', chapters: 21, order: 43, abbr: 'John' },
    { name: 'Acts', testament: 'NT', chapters: 28, order: 44, abbr: 'Acts' },
    { name: 'Romans', testament: 'NT', chapters: 16, order: 45, abbr: 'Rom' },
    { name: '1 Corinthians', testament: 'NT', chapters: 16, order: 46, abbr: '1 Cor' },
    { name: '2 Corinthians', testament: 'NT', chapters: 13, order: 47, abbr: '2 Cor' },
    { name: 'Galatians', testament: 'NT', chapters: 6, order: 48, abbr: 'Gal' },
    { name: 'Ephesians', testament: 'NT', chapters: 6, order: 49, abbr: 'Eph' },
    { name: 'Philippians', testament: 'NT', chapters: 4, order: 50, abbr: 'Phil' },
    { name: 'Colossians', testament: 'NT', chapters: 4, order: 51, abbr: 'Col' },
    { name: '1 Thessalonians', testament: 'NT', chapters: 5, order: 52, abbr: '1 Thess' },
    { name: '2 Thessalonians', testament: 'NT', chapters: 3, order: 53, abbr: '2 Thess' },
    { name: '1 Timothy', testament: 'NT', chapters: 6, order: 54, abbr: '1 Tim' },
    { name: '2 Timothy', testament: 'NT', chapters: 4, order: 55, abbr: '2 Tim' },
    { name: 'Titus', testament: 'NT', chapters: 3, order: 56, abbr: 'Titus' },
    { name: 'Philemon', testament: 'NT', chapters: 1, order: 57, abbr: 'Phlm' },
    { name: 'Hebrews', testament: 'NT', chapters: 13, order: 58, abbr: 'Heb' },
    { name: 'James', testament: 'NT', chapters: 5, order: 59, abbr: 'Jas' },
    { name: '1 Peter', testament: 'NT', chapters: 5, order: 60, abbr: '1 Pet' },
    { name: '2 Peter', testament: 'NT', chapters: 3, order: 61, abbr: '2 Pet' },
    { name: '1 John', testament: 'NT', chapters: 5, order: 62, abbr: '1 John' },
    { name: '2 John', testament: 'NT', chapters: 1, order: 63, abbr: '2 John' },
    { name: '3 John', testament: 'NT', chapters: 1, order: 64, abbr: '3 John' },
    { name: 'Jude', testament: 'NT', chapters: 1, order: 65, abbr: 'Jude' },
    { name: 'Revelation', testament: 'NT', chapters: 22, order: 66, abbr: 'Rev' },
  ];

  for (const book of books) {
    await prisma.bibleBook.upsert({
      where: {
        translationId_name: {
          translationId: webTranslation.id,
          name: book.name,
        },
      },
      update: {},
      create: {
        translationId: webTranslation.id,
        canonicalOrder: book.order,
        name: book.name,
        testament: book.testament,
        chapterCount: book.chapters,
        canonProfile: 'protestant',
        abbreviation: book.abbr,
      },
    });
  }

  console.log('✅ Bible books created:', books.length);

  if (process.argv.includes('--metadata-only')) {
    console.log('✅ Metadata seed complete');
    return;
  }

  async function findVerseId(reference: string): Promise<string> {
    const match = reference.match(/^(.+?)\s+(\d+):(\d+)/);
    if (!match) {
      throw new Error(`Scripture reference must include a chapter and verse: ${reference}`);
    }

    const [, bookName, chapterNumber, verseNumber] = match;
    const book = await prisma.bibleBook.findFirst({
      where: {
        translationId: webTranslation.id,
        name: { equals: bookName, mode: 'insensitive' },
      },
    });
    if (!book) throw new Error(`Bible book not found for reference: ${reference}`);

    const verse = await prisma.bibleVerse.findUnique({
      where: {
        translationId_bookId_chapterNumber_verseNumber: {
          translationId: webTranslation.id,
          bookId: book.id,
          chapterNumber: Number(chapterNumber),
          verseNumber: Number(verseNumber),
        },
      },
      select: { id: true },
    });
    if (!verse) throw new Error(`Bible verse not found for reference: ${reference}`);
    return verse.id;
  }

  // Create Core Characters
  const characters = [
    // Adam and immediate family
    {
      canonicalName: 'Adam',
      slug: 'adam',
      description: 'The first man created by God according to the Genesis creation account.',
      characterCategory: 'human',
      biography: 'Adam (Hebrew: אָדָם, \'āḏām) is the first human being in the Bible\'s creation narrative. According to Genesis 1:26–27, God created humanity in His image, male and female. Genesis 2 provides a more detailed account: God formed Adam from the dust of the ground (Hebrew: אֲדָמָה, \'ăḏāmāh) and breathed into his nostrils the breath of life (Genesis 2:7). God placed Adam in the Garden of Eden to work and keep it (Genesis 2:15), giving him freedom to eat from any tree except the tree of the knowledge of good and evil (Genesis 2:16–17). Recognizing that "it is not good that the man should be alone" (Genesis 2:18), God created Eve from Adam\'s rib as a helper fit for him (Genesis 2:21–22). The serpent tempted Eve, who ate the forbidden fruit and gave some to Adam (Genesis 3:6). Their eyes were opened, they realized their nakedness, and they hid from God (Genesis 3:7–8). God pronounced judgments on the serpent, Eve, and Adam (Genesis 3:14–19), and expelled them from Eden (Genesis 3:22–24). Adam and Eve had Cain (Genesis 4:1), Abel (Genesis 4:2), and Seth (Genesis 4:25), plus other sons and daughters (Genesis 5:4). Adam lived 930 years (Genesis 5:5). His genealogy is traced in Genesis 5, 1 Chronicles 1:1, and Luke 3:38. Paul contrasts Adam with Christ in Romans 5:12–21 and 1 Corinthians 15:21–22, 45–49.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Eve',
      slug: 'eve',
      description: 'The first woman, wife of Adam, created from his rib.',
      characterCategory: 'human',
      biography: 'Eve (Hebrew: חַוָּה, Ḥawwāh, "living" or "life-giver") is the first woman in the Bible. God created her from Adam\'s rib while he slept (Genesis 2:21–22). Adam named her "Woman" (Hebrew: אִשָּׁה, \'iššāh) because she was taken from "Man" (אִישׁ, \'îš) (Genesis 2:23). She was deceived by the serpent and ate from the tree of knowledge of good and evil, then gave the fruit to Adam (Genesis 3:1–6). God judged her with pain in childbirth and a desire for her husband who would rule over her (Genesis 3:16). She became the mother of Cain, Abel, Seth, and other children (Genesis 4:1–2, 25; 5:4).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Cain',
      slug: 'cain',
      description: 'Firstborn son of Adam and Eve, murderer of his brother Abel.',
      characterCategory: 'human',
      biography: 'Cain (Hebrew: קַיִן, Qayin, "acquired") was the firstborn son of Adam and Eve (Genesis 4:1). He was a farmer, while his brother Abel was a shepherd. When God accepted Abel\'s offering but not Cain\'s, Cain became angry and murdered Abel in the field (Genesis 4:3–8). God cursed Cain to be a wanderer, but placed a protective mark on him so no one would kill him (Genesis 4:11–15). Cain went to the land of Nod, east of Eden, where he built a city and named it after his son Enoch (Genesis 4:16–17).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Abel',
      slug: 'abel',
      description: 'Second son of Adam and Eve, murdered by his brother Cain.',
      characterCategory: 'human',
      biography: 'Abel (Hebrew: הֶבֶל, Heḇel, "breath" or "vanity") was the second son of Adam and Eve (Genesis 4:2). He was a shepherd who brought the firstborn of his flock as an offering to God, which God accepted (Genesis 4:4). His brother Cain murdered him out of jealousy (Genesis 4:8). Jesus referred to Abel as "righteous" (Matthew 23:35) and Hebrews 11:4 says he "still speaks" through his faith. His blood cried out to God from the ground (Genesis 4:10).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Seth',
      slug: 'seth',
      description: 'Third son of Adam and Eve, appointed in place of Abel.',
      characterCategory: 'human',
      biography: 'Seth (Hebrew: שֵׁת, Šēṯ, "appointed" or "placed") was born to Adam and Eve after Abel\'s death, as a replacement (Genesis 4:25). Through Seth\'s line came Noah and eventually Abraham. Genesis 5 traces the genealogy from Adam through Seth to Noah. Seth lived 912 years (Genesis 5:8).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Noah',
      slug: 'noah',
      description: 'Builder of the ark, saved from the Flood with his family.',
      characterCategory: 'human',
      biography: 'Noah (Hebrew: נֹחַ, Nōaḥ, "rest" or "comfort") was a righteous man who "walked with God" (Genesis 6:9). God commanded him to build an ark to save his family and pairs of animals from the Flood (Genesis 6:13–22). After the Flood, God established a covenant with Noah, promising never to destroy the earth by flood again, with the rainbow as a sign (Genesis 9:8–17). Noah became a farmer and planted a vineyard (Genesis 9:20). His three sons—Shem, Ham, and Japheth—repopulated the earth (Genesis 9:18–19).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Abraham',
      slug: 'abraham',
      description: 'Patriarch, father of faith, recipient of God\'s covenant promises.',
      characterCategory: 'human',
      biography: 'Abraham (originally Abram, Hebrew: אַבְרָהָם, \'Aḇrāhām, "father of many nations") was called by God to leave Ur of the Chaldeans for Canaan (Genesis 12:1–3). God made a covenant with him, promising land, descendants, and blessing to all nations (Genesis 15, 17). He believed God and it was counted to him as righteousness (Genesis 15:6). His wife Sarah bore Isaac in their old age (Genesis 21:1–3). He was willing to sacrifice Isaac at God\'s command (Genesis 22). He is a key figure in the genealogies of Jesus (Matthew 1:1–17; Luke 3:23–38).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Isaac',
      slug: 'isaac',
      description: 'Son of Abraham and Sarah, heir of the covenant promise.',
      characterCategory: 'human',
      biography: 'Isaac was the son promised to Abraham and Sarah in their old age (Genesis 17:19; 21:1–3). God tested Abraham by asking him to offer Isaac, then provided a ram in his place (Genesis 22:1–14). Isaac married Rebekah and became the father of Esau and Jacob (Genesis 24; 25:19–26).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Solomon',
      slug: 'solomon',
      description: 'King of Israel, son of David, known for wisdom.',
      characterCategory: 'human',
      biography: 'Solomon was the son of David and Bathsheba (2 Samuel 12:24). He succeeded David as king, asked God for wisdom, and built the temple in Jerusalem (1 Kings 3:5–14; 6:1).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Gabriel',
      slug: 'gabriel',
      description: 'Angel who delivered messages from God and said he stands in God’s presence.',
      characterCategory: 'angelic',
      biography: 'Gabriel interpreted visions to Daniel (Daniel 8:16; 9:21–23), announced John the Baptist’s birth to Zechariah (Luke 1:11–20), and announced Jesus’ birth to Mary (Luke 1:26–38). He described himself as one who stands in the presence of God (Luke 1:19).',
      dataStatus: 'verified',
    },
    {
      canonicalName: '144,000',
      slug: '144000',
      description: 'A group of 144,000 sealed servants described in Revelation.',
      characterCategory: 'group',
      biography: 'Revelation 7:1–8 describes 144,000 sealed from the tribes of Israel, with 12,000 named from each tribe. Revelation 14:1–5 portrays the group standing with the Lamb, bearing the names of the Lamb and the Father, and following the Lamb.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Lamb',
      slug: 'lamb',
      description: 'The Lamb in Revelation, associated with the 144,000.',
      characterCategory: 'divine',
      biography: 'Revelation portrays the Lamb as standing with the 144,000 on Mount Zion (Revelation 14:1) and as the one they follow (Revelation 14:4).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'God',
      slug: 'god',
      description: 'The Creator, Father of Jesus Christ, the one true God.',
      characterCategory: 'divine',
      biography: 'God (Hebrew: אֱלֹהִים, \'Ĕlōhîm; YHWH) is the Creator of all things (Genesis 1:1). He revealed Himself to the patriarchs, delivered Israel from Egypt, gave the Law at Sinai, and sent His Son Jesus Christ for the salvation of the world. He is triune: Father, Son, and Holy Spirit. The Bible consistently presents Him as holy, just, merciful, faithful, and sovereign over all creation.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Jesus',
      slug: 'jesus',
      description: 'The Son of God, Messiah, Savior of the world.',
      characterCategory: 'divine',
      biography: 'Jesus (Hebrew: יֵשׁוּעַ, Yēšūaʿ, "YHWH saves"; Greek: Ἰησοῦς, Iēsous) is the central figure of the New Testament. Born of the Virgin Mary in Bethlehem (Matthew 1:18–25; Luke 2:1–7), He began His ministry around age 30, preaching the Kingdom of God, performing miracles, and calling disciples. He was crucified under Pontius Pilate, died, was buried, and rose on the third day (1 Corinthians 15:3–4). He ascended to heaven and will return to judge the living and the dead. He is the fulfillment of Old Testament prophecy and the mediator of the New Covenant.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Moses',
      slug: 'moses',
      description: 'Prophet, lawgiver, deliverer of Israel from Egypt.',
      characterCategory: 'human',
      biography: 'Moses (Hebrew: מֹשֶׁה, Mōšeh, "drawn out") was born to Hebrew parents in Egypt and raised in Pharaoh\'s household (Exodus 2). He fled to Midian after killing an Egyptian, where God called him from a burning bush to deliver Israel (Exodus 3–4). He led the Exodus, parted the Red Sea, received the Ten Commandments at Sinai (Exodus 19–20), and guided Israel through the wilderness for 40 years. He died on Mount Nebo, viewing the Promised Land (Deuteronomy 34).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'David',
      slug: 'david',
      description: 'King of Israel, psalmist, man after God\'s own heart.',
      characterCategory: 'human',
      biography: 'David (Hebrew: דָּוִד, Dāwîḏ, "beloved") was the youngest son of Jesse, anointed by Samuel as king (1 Samuel 16). He defeated Goliath (1 Samuel 17), served under King Saul, became king of Judah then all Israel (2 Samuel 2–5). He established Jerusalem as capital, brought the Ark there, and received the Davidic covenant (2 Samuel 7). He committed adultery with Bathsheba and arranged Uriah\'s death (2 Samuel 11), but repented (Psalm 51). He wrote many psalms and is an ancestor of Jesus (Matthew 1:1; Luke 3:31).',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Paul',
      slug: 'paul',
      description: 'Apostle to the Gentiles, author of many New Testament epistles.',
      characterCategory: 'human',
      biography: 'Paul (originally Saul of Tarsus, Hebrew: שָׁאוּל, Šāʾûl; Greek: Παῦλος, Paulos) was a Pharisee who persecuted Christians until his conversion on the road to Damascus (Acts 9). He undertook three missionary journeys, planting churches throughout Asia Minor and Greece. He wrote 13 epistles in the New Testament (Romans–Philemon). He was imprisoned in Rome and martyred under Nero. His theology emphasizes justification by faith, grace, and the unity of Jew and Gentile in Christ.',
      dataStatus: 'verified',
    },
  ];

  const createdCharacters: Record<string, any> = {};

  for (const char of characters) {
    let created = await prisma.biblicalCharacter.upsert({
      where: { slug: char.slug },
      update: {},
      create: {
        ...char,
        primaryTranslationId: webTranslation.id,
      },
    });
    if (char.slug === 'gabriel') {
      created = await prisma.biblicalCharacter.update({
        where: { id: created.id },
        data: { description: char.description, biography: char.biography },
      });
    }
    createdCharacters[char.slug] = created;
    console.log(`✅ Character created: ${char.canonicalName}`);
  }

  // Create Aliases
  const aliases = [
    { character: 'abraham', alias: 'Abram', type: 'birth_name', ref: 'Genesis 17:5' },
    { character: 'paul', alias: 'Saul', type: 'birth_name', ref: 'Acts 13:9' },
    { character: 'peter', alias: 'Simon', type: 'birth_name', ref: 'Matthew 16:17' },
    { character: 'peter', alias: 'Cephas', type: 'transliteration', ref: 'John 1:42' },
    { character: 'god', alias: 'YHWH', type: 'transliteration', ref: 'Exodus 3:15' },
    { character: 'god', alias: 'LORD', type: 'title', ref: 'Genesis 2:4' },
    { character: 'jesus', alias: 'Christ', type: 'title', ref: 'Matthew 1:16' },
    { character: 'jesus', alias: 'Yeshua', type: 'transliteration', ref: 'Matthew 1:21' },
  ];

  for (const a of aliases) {
    const char = createdCharacters[a.character];
    if (char) {
      await prisma.characterAlias.upsert({
        where: {
          characterId_alias_language: {
            characterId: char.id,
            alias: a.alias,
            language: 'en',
          },
        },
        update: {},
        create: {
          characterId: char.id,
          alias: a.alias,
          language: 'en',
          aliasType: a.type,
          sourceReference: a.ref,
        },
      });
    }
  }

  console.log('✅ Aliases created');

  // Create Relationships
  const relationships = [
    { source: 'adam', target: 'eve', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: 'Genesis 2:21–24' },
    { source: 'adam', target: 'cain', type: 'parent', dir: 'unidirectional', desc: 'Father of Cain', ev: 'Genesis 4:1' },
    { source: 'adam', target: 'abel', type: 'parent', dir: 'unidirectional', desc: 'Father of Abel', ev: 'Genesis 4:2' },
    { source: 'adam', target: 'seth', type: 'parent', dir: 'unidirectional', desc: 'Father of Seth', ev: 'Genesis 4:25' },
    { source: 'god', target: 'adam', type: 'creator', dir: 'unidirectional', desc: 'Creator of Adam', ev: 'Genesis 1:26–27; 2:7' },
    { source: 'adam', target: 'god', type: 'created', dir: 'unidirectional', desc: 'Created by God', ev: 'Genesis 1:26–27; 2:7' },
    { source: 'eve', target: 'cain', type: 'parent', dir: 'unidirectional', desc: 'Mother of Cain', ev: 'Genesis 4:1' },
    { source: 'eve', target: 'abel', type: 'parent', dir: 'unidirectional', desc: 'Mother of Abel', ev: 'Genesis 4:2' },
    { source: 'eve', target: 'seth', type: 'parent', dir: 'unidirectional', desc: 'Mother of Seth', ev: 'Genesis 4:25' },
    { source: 'cain', target: 'abel', type: 'sibling', dir: 'bidirectional', desc: 'Brothers', ev: 'Genesis 4:8' },
    { source: 'abraham', target: 'isaac', type: 'parent', dir: 'unidirectional', desc: 'Father of Isaac', ev: 'Genesis 21:3' },
    { source: 'david', target: 'solomon', type: 'parent', dir: 'unidirectional', desc: 'Father of Solomon', ev: '2 Samuel 12:24' },
    { source: 'god', target: 'jesus', type: 'parent', dir: 'unidirectional', desc: 'Father of Jesus', ev: 'Matthew 3:17' },
    { source: 'jesus', target: 'god', type: 'child', dir: 'unidirectional', desc: 'Son of God', ev: 'John 3:16' },
    { source: 'gabriel', target: 'god', type: 'reports_to', dir: 'unidirectional', desc: 'Gabriel says he stands in God’s presence and is sent with messages; this is heavenly service, not biological ancestry.', ev: 'Luke 1:19' },
  ];

  for (const rel of relationships) {
    const sourceChar = createdCharacters[rel.source];
    const targetChar = createdCharacters[rel.target];
    
    if (!sourceChar || !targetChar) {
      throw new Error(`Missing seeded character for relationship ${rel.source} -> ${rel.target}`);
    }

    const relationship = await prisma.characterRelationship.upsert({
        where: {
          sourceCharacterId_targetCharacterId_relationshipType: {
            sourceCharacterId: sourceChar.id,
            targetCharacterId: targetChar.id,
            relationshipType: rel.type,
          },
        },
        update: {},
        create: {
          sourceCharacterId: sourceChar.id,
          targetCharacterId: targetChar.id,
          relationshipType: rel.type,
          relationshipDirection: rel.dir,
          evidenceStatus: 'verified',
          description: rel.desc,
          confidence: 0.95,
        },
      });

    const verseId = await findVerseId(rel.ev);
    const existingEvidence = await prisma.relationshipEvidence.findFirst({
      where: {
        relationshipId: relationship.id,
        verseId,
        supportingNote: rel.ev,
      },
    });
    if (existingEvidence) {
      await prisma.relationshipEvidence.update({
        where: { id: existingEvidence.id },
        data: { reviewStatus: 'approved', evidenceType: 'explicit_statement' },
      });
    } else {
      await prisma.relationshipEvidence.create({
        data: {
          relationshipId: relationship.id,
          verseId,
          evidenceType: 'explicit_statement',
          supportingNote: rel.ev,
          extractionMethod: 'manual',
          reviewStatus: 'approved',
        },
      });
    }
  }

  console.log('✅ Relationships created');

  // Create Genealogy Edges (Genesis 5 line)
  const genesis5Line = [
    { parent: 'adam', child: 'seth', ref: 'Genesis 5:3', gen: 1 },
    { parent: 'seth', child: 'enosh', ref: 'Genesis 5:6', gen: 2 },
    { parent: 'enosh', child: 'kenan', ref: 'Genesis 5:9', gen: 3 },
    { parent: 'kenan', child: 'mahalalel', ref: 'Genesis 5:12', gen: 4 },
    { parent: 'mahalalel', child: 'jared', ref: 'Genesis 5:15', gen: 5 },
    { parent: 'jared', child: 'enoch', ref: 'Genesis 5:18', gen: 6 },
    { parent: 'enoch', child: 'methuselah', ref: 'Genesis 5:21', gen: 7 },
    { parent: 'methuselah', child: 'lamech-gen5', ref: 'Genesis 5:25', gen: 8 },
    { parent: 'lamech-gen5', child: 'noah', ref: 'Genesis 5:28', gen: 9 },
  ];

  // First create missing characters for the genealogy
  const genealogyChars = [
    { name: 'Enosh', slug: 'enosh', desc: 'Son of Seth', cat: 'human' },
    { name: 'Kenan', slug: 'kenan', desc: 'Son of Enosh', cat: 'human' },
    { name: 'Mahalalel', slug: 'mahalalel', desc: 'Son of Kenan', cat: 'human' },
    { name: 'Jared', slug: 'jared', desc: 'Son of Mahalalel', cat: 'human' },
    { name: 'Enoch', slug: 'enoch', desc: 'Son of Jared, walked with God', cat: 'human' },
    { name: 'Methuselah', slug: 'methuselah', desc: 'Son of Enoch, oldest recorded age', cat: 'human' },
    { name: 'Lamech', slug: 'lamech-gen5', desc: 'Son of Methuselah, father of Noah', cat: 'human' },
  ];

  for (const gc of genealogyChars) {
    const created = await prisma.biblicalCharacter.upsert({
      where: { slug: gc.slug },
      update: {},
      create: {
        canonicalName: gc.name,
        slug: gc.slug,
        description: gc.desc,
        characterCategory: gc.cat,
        dataStatus: 'verified',
        primaryTranslationId: webTranslation.id,
      },
    });
    createdCharacters[gc.slug] = created;
  }

  // Now create genealogy edges
  for (const edge of genesis5Line) {
    const parent = createdCharacters[edge.parent];
    const child = createdCharacters[edge.child];
    
    if (!parent || !child) {
      throw new Error(`Missing seeded character for genealogy edge ${edge.parent} -> ${edge.child}`);
    }

    const verseId = await findVerseId(edge.ref);
    await prisma.genealogyEdge.upsert({
        where: {
          parentId_childId_sourceType: {
            parentId: parent.id,
            childId: child.id,
            sourceType: 'genesis_5',
          },
        },
        update: { verseId, generationNumber: edge.gen, notes: edge.ref },
        create: {
          parentId: parent.id,
          childId: child.id,
          sourceType: 'genesis_5',
          verseId,
          generationNumber: edge.gen,
          confidence: 0.95,
          notes: edge.ref,
        },
      });
  }

  console.log('✅ Genealogy edges created (Genesis 5)');

  // Create Events
  const events: {
    name: string;
    desc: string;
    refs: string[];
    chars: string[];
    chronologyStart?: number;
    chronologyEnd?: number;
    chronologyType?: string;
    notes?: string;
  }[] = [
    {
      name: 'Creation',
      desc: 'God creates the heavens and the earth in six days.',
      refs: ['Genesis 1:1–2:3'],
      chars: ['god'],
    },
    {
      name: 'The Fall',
      desc: 'Adam and Eve disobey God and are expelled from Eden.',
      refs: ['Genesis 3'],
      chars: ['adam', 'eve', 'god'],
    },
    {
      name: 'The Flood',
      desc: 'God sends a global flood; Noah and family saved in the ark.',
      refs: ['Genesis 6–9'],
      chars: ['noah', 'god'],
    },
    {
      name: 'Call of Abraham',
      desc: 'God calls Abram to leave Ur and promises blessing.',
      refs: ['Genesis 12:1–9'],
      chars: ['abraham', 'god'],
    },
    {
      name: 'Exodus',
      desc: 'God delivers Israel from Egypt through Moses.',
      refs: ['Exodus 1–15'],
      chars: ['moses', 'god'],
    },
    {
      name: 'Birth of Jesus',
      desc: 'Jesus born in Bethlehem to Mary and Joseph.',
      refs: ['Matthew 1:18–25', 'Luke 2:1–20'],
      chars: ['jesus'],
      chronologyStart: -6,
      chronologyEnd: -4,
      chronologyType: 'approximate',
      notes: 'Common historical estimate; the biblical text does not state a calendar year.',
    },
    {
      name: 'Crucifixion and Resurrection',
      desc: 'Jesus crucified, buried, and raised on the third day.',
      refs: ['Matthew 27–28', 'Mark 15–16', 'Luke 23–24', 'John 19–20'],
      chars: ['jesus', 'god'],
      chronologyStart: 30,
      chronologyEnd: 33,
      chronologyType: 'approximate',
      notes: 'Common historical estimate; the biblical text does not state a calendar year.',
    },
    {
      name: 'Gabriel Announces John’s Birth',
      desc: 'Gabriel announces to Zechariah that Elizabeth will bear John.',
      refs: ['Luke 1:11–20'],
      chars: ['gabriel'],
    },
    {
      name: 'Gabriel Announces Jesus’ Birth',
      desc: 'Gabriel tells Mary that she will bear Jesus.',
      refs: ['Luke 1:26–38'],
      chars: ['gabriel', 'jesus'],
    },
    {
      name: 'Sealing of the 144,000',
      desc: 'Revelation describes 144,000 sealed from the tribes of Israel and later portrays them with the Lamb.',
      refs: ['Revelation 7:1–8', 'Revelation 14:1–5'],
      chars: ['144000', 'lamb'],
      chronologyType: 'biblical_relative',
    },
  ];

  for (const evt of events) {
    const eventData = {
      name: evt.name,
      description: evt.desc,
      confidence: 0.9,
      chronologyStart: evt.chronologyStart ?? null,
      chronologyEnd: evt.chronologyEnd ?? null,
      chronologyType: evt.chronologyType ?? 'biblical_relative',
      notes: evt.notes ?? null,
    };
    const existingEvent = await prisma.biblicalEvent.findFirst({
      where: { name: evt.name },
      orderBy: { createdAt: 'asc' },
    });
    const event = existingEvent
      ? await prisma.biblicalEvent.update({ where: { id: existingEvent.id }, data: eventData })
      : await prisma.biblicalEvent.create({ data: eventData });

    for (const charSlug of evt.chars) {
      const char = createdCharacters[charSlug];
      if (!char) throw new Error(`Missing seeded character for event ${evt.name}: ${charSlug}`);
      await prisma.eventParticipant.upsert({
        where: {
          eventId_characterId_role: {
            eventId: event.id,
            characterId: char.id,
            role: 'primary',
          },
        },
        update: { evidenceReference: evt.refs.join('; ') },
        create: {
          eventId: event.id,
          characterId: char.id,
          role: 'primary',
          evidenceReference: evt.refs.join('; '),
        },
      });
    }
  }

  console.log('✅ Events created');

  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });