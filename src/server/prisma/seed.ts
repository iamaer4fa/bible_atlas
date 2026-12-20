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

  // -- 1. Create Core Characters --
  const coreCharacters = [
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
      description: 'Angel who delivered messages from God and said he stands in God\'s presence.',
      characterCategory: 'angelic',
      biography: 'Gabriel interpreted visions to Daniel (Daniel 8:16; 9:21–23), announced John the Baptist\'s birth to Zechariah (Luke 1:11–20), and announced Jesus\' birth to Mary (Luke 1:26–38). He described himself as one who stands in the presence of God (Luke 1:19).',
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
    // Genesis 11 post-Flood patriarchs (linking Noah to Abraham)
    {
      canonicalName: 'Arphaxad',
      slug: 'arphaxad',
      description: 'Son of Shem, born two years after the Flood',
      characterCategory: 'human',
      biography: 'Arphaxad was born to Shem two years after the Flood. From his line came Eber and the Hebrews. He lived many years and was an ancestor of Abraham.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Salah',
      slug: 'salah',
      description: 'Son of Arphaxad, father of Eber',
      characterCategory: 'human',
      biography: 'Salah was the son of Arphaxad and the father of Eber. His name is associated with the division of the earth (Peleg means "division").',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Eber',
      slug: 'eber',
      description: 'Son of Salah, ancestor of the Hebrews',
      characterCategory: 'human',
      biography: 'Eber was the son of Salah and father of Peleg. From his line came the Hebrews. He lived 464 years.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Peleg',
      slug: 'peleg',
      description: 'Son of Eber, in whose days the earth was divided',
      characterCategory: 'human',
      biography: 'Peleg was the son of Eber, in whose days the earth was divided. His name means "division". He was an ancestor of Abraham.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Reu',
      slug: 'reu',
      description: 'Son of Peleg, father of Serug',
      characterCategory: 'human',
      biography: 'Reu was the son of Peleg and father of Serug. A lesser-known patriarch in the post-Flood genealogy.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Serug',
      slug: 'serug',
      description: 'Son of Reu, father of Nahor',
      characterCategory: 'human',
      biography: 'Serug was the son of Reu and father of Nahor. Terah, the father of Abraham, was his son.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Nahor',
      slug: 'nahor',
      description: 'Son of Serug, grandfather of Abraham',
      characterCategory: 'human',
      biography: 'Nahor was the son of Serug and brother of Terah. He is the grandfather of Abraham through Terah.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Terah',
      slug: 'terah',
      description: 'Father of Abraham, grandfather of Jacob',
      characterCategory: 'human',
      biography: 'Terah was the father of Abraham, Nahor, and Haran. He led his family from Ur of the Chaldeans toward Canaan, but settled in Haran.',
      dataStatus: 'verified',
    },
    // Luke 3 genealogy intermediate figures (Abraham to David)
    {
      canonicalName: 'Pharez',
      slug: 'phares',
      description: 'Son of Judah, twin of Zarah',
      characterCategory: 'human',
      biography: 'Pharez (also spelled Phares) was the son of Judah and Tamar. He was the twin brother of Zarah and an ancestor of David and Jesus.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Esrom',
      slug: 'esron',
      description: 'Son of Pharez, father of Ram',
      characterCategory: 'human',
      biography: 'Esrom (also called Hezron) was the son of Pharez and the father of Ram. He is listed in the genealogy of Jesus.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Ram',
      slug: 'ram',
      description: 'Son of Esron, father of Amminadab',
      characterCategory: 'human',
      biography: 'Ram was the son of Esron and father of Amminadab. He is part of the messianic lineage.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Amminadab',
      slug: 'amminadab',
      description: 'Son of Ram, father of Naashon',
      characterCategory: 'human',
      biography: 'Amminadab was the son of Ram and father of Naashon. Naashon was the leader of Israel at the Exodus.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Naashon',
      slug: 'naashon',
      description: 'Son of Amminadab, leader at the Exodus',
      characterCategory: 'human',
      biography: 'Naashon was the son of Amminadab and brother of Elisheba. He brought Israel out of Egypt and was the father-in-law of Aaron.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Salmon',
      slug: 'salmon',
      description: 'Son of Naashon, husband of Rahab',
      characterCategory: 'human',
      biography: 'Salmon was the son of Naashon and husband of Rahab of Jericho. He is an ancestor of David and Jesus.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Boaz',
      slug: 'boaz',
      description: 'Son of Salmon and Rahab, husband of Ruth',
      characterCategory: 'human',
      biography: 'Boaz was a prominent wealthy landowner who married Ruth. Their son Obed was the grandfather of King David.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Obed',
      slug: 'obed',
      description: 'Son of Boaz and Ruth, father of Jesse',
      characterCategory: 'human',
      biography: 'Obed was the son of Boaz and Ruth. He was the father of Jesse, the father of King David.',
      dataStatus: 'verified',
    },
    {
      canonicalName: 'Jesse',
      slug: 'jesse',
      description: 'Father of King David',
      characterCategory: 'human',
      biography: 'Jesse was the father of King David, the youngest of eight sons. He was a Bethlehemite and a descendant of Ruth and Boaz.',
      dataStatus: 'verified',
    },
  ];

  const createdCharacters: Record<string, any> = {};

  for (const char of coreCharacters) {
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

  // ---------------------------------------------------------------------------
  // SEED COMPREHENSIVE DATA FOR ALL CHARACTERS
  // ---------------------------------------------------------------------------
  // After the core 23 characters are seeded, we now create relationships, genealogy,
  // and events for ALL characters in the database (not just the hardcoded 23).
  // This ensures no character data is lost on new installations.

  // -- 1. Read ALL characters from the database --
  const allChars = await prisma.biblicalCharacter.findMany({
    select: { id: true, canonicalName: true, slug: true },
    orderBy: { canonicalName: 'asc' },
  });
  const charMap: Record<string, any> = {};
  for (const c of allChars) {
    charMap[c.slug] = c;
    createdCharacters[c.slug] = c;
  }

  console.log(`📊 Found ${allChars.length} total characters in database`);

  // -- 2. Create Relationships for ALL characters --
  // Comprehensive relationships based on biblical data, covering all characters
  const allRelationships = [
    // Adam & Eve family
    { source: 'adam', target: 'eve', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: 'Genesis 2:21–24' },
    { source: 'adam', target: 'cain', type: 'parent', dir: 'unidirectional', desc: 'Father of Cain', ev: 'Genesis 4:1' },
    { source: 'adam', target: 'abel', type: 'parent', dir: 'unidirectional', desc: 'Father of Abel', ev: 'Genesis 4:2' },
    { source: 'adam', target: 'seth', type: 'parent', dir: 'unidirectional', desc: 'Father of Seth', ev: 'Genesis 4:25' },
    { source: 'eve', target: 'cain', type: 'parent', dir: 'unidirectional', desc: 'Mother of Cain', ev: 'Genesis 4:1' },
    { source: 'eve', target: 'abel', type: 'parent', dir: 'unidirectional', desc: 'Mother of Abel', ev: 'Genesis 4:2' },
    { source: 'eve', target: 'seth', type: 'parent', dir: 'unidirectional', desc: 'Mother of Seth', ev: 'Genesis 4:25' },
    { source: 'cain', target: 'abel', type: 'sibling', dir: 'bidirectional', desc: 'Brothers', ev: 'Genesis 4:8' },

    // Seth line genealogy
    { source: 'seth', target: 'enosh', type: 'parent', dir: 'unidirectional', desc: 'Father of Enosh', ev: 'Genesis 5:6' },
    { source: 'enosh', target: 'kenan', type: 'parent', dir: 'unidirectional', desc: 'Father of Kenan', ev: 'Genesis 5:9' },
    { source: 'kenan', target: 'mahalalel', type: 'parent', dir: 'unidirectional', desc: 'Father of Mahalalel', ev: 'Genesis 5:12' },
    { source: 'mahalalel', target: 'jared', type: 'parent', dir: 'unidirectional', desc: 'Father of Jared', ev: 'Genesis 5:15' },
    { source: 'jared', target: 'enoch', type: 'parent', dir: 'unidirectional', desc: 'Father of Enoch', ev: 'Genesis 5:18' },
    { source: 'enoch', target: 'methuselah', type: 'parent', dir: 'unidirectional', desc: 'Father of Methuselah', ev: 'Genesis 5:21' },
    { source: 'methuselah', target: 'lamech-gen5', type: 'parent', dir: 'unidirectional', desc: 'Father of Lamech', ev: 'Genesis 5:25' },
    { source: 'lamech-gen5', target: 'noah', type: 'parent', dir: 'unidirectional', desc: 'Father of Noah', ev: 'Genesis 5:28' },

    // Noah's family
    { source: 'noah', target: 'shem', type: 'parent', dir: 'unidirectional', desc: 'Father of Shem', ev: 'Genesis 5:32' },
    { source: 'noah', target: 'ham', type: 'parent', dir: 'unidirectional', desc: 'Father of Ham', ev: 'Genesis 5:32' },
    { source: 'noah', target: 'japheth', type: 'parent', dir: 'unidirectional', desc: 'Father of Japheth', ev: 'Genesis 5:32' },

    // Abraham's family
    { source: 'abraham', target: 'sarah', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: 'Genesis 11:29; 17:15' },
    { source: 'abraham', target: 'isaac', type: 'parent', dir: 'unidirectional', desc: 'Father of Isaac', ev: 'Genesis 21:3' },
    { source: 'sarah', target: 'isaac', type: 'parent', dir: 'unidirectional', desc: 'Mother of Isaac', ev: 'Genesis 21:2' },

    // Isaac's family
    { source: 'isaac', target: 'rebekah', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: 'Genesis 24:67' },
    { source: 'isaac', target: 'jacob', type: 'parent', dir: 'unidirectional', desc: 'Father of Jacob', ev: 'Genesis 25:26' },
    { source: 'isaac', target: 'esau', type: 'parent', dir: 'unidirectional', desc: 'Father of Esau', ev: 'Genesis 25:25' },
    { source: 'rebekah', target: 'jacob', type: 'parent', dir: 'unidirectional', desc: 'Mother of Jacob', ev: 'Genesis 25:26' },
    { source: 'rebekah', target: 'esau', type: 'parent', dir: 'unidirectional', desc: 'Mother of Esau', ev: 'Genesis 25:25' },

    // Jacob's family (12 sons)
    { source: 'jacob', target: 'leah', type: 'spouse', dir: 'bidirectional', desc: 'First wife', ev: 'Genesis 29:23' },
    { source: 'jacob', target: 'rachel', type: 'spouse', dir: 'bidirectional', desc: 'Beloved wife', ev: 'Genesis 29:28' },
    { source: 'jacob', target: 'reuben', type: 'parent', dir: 'unidirectional', desc: 'Father of Reuben', ev: 'Genesis 29:32' },
    { source: 'leah', target: 'reuben', type: 'parent', dir: 'unidirectional', desc: 'Mother of Reuben', ev: 'Genesis 29:32' },
    { source: 'jacob', target: 'simeon', type: 'parent', dir: 'unidirectional', desc: 'Father of Simeon', ev: 'Genesis 29:33' },
    { source: 'leah', target: 'simeon', type: 'parent', dir: 'unidirectional', desc: 'Mother of Simeon', ev: 'Genesis 29:33' },
    { source: 'jacob', target: 'levi', type: 'parent', dir: 'unidirectional', desc: 'Father of Levi', ev: 'Genesis 29:34' },
    { source: 'leah', target: 'levi', type: 'parent', dir: 'unidirectional', desc: 'Mother of Levi', ev: 'Genesis 29:34' },
    { source: 'jacob', target: 'judah', type: 'parent', dir: 'unidirectional', desc: 'Father of Judah', ev: 'Genesis 29:35' },
    { source: 'leah', target: 'judah', type: 'parent', dir: 'unidirectional', desc: 'Mother of Judah', ev: 'Genesis 29:35' },
    { source: 'jacob', target: 'dan', type: 'parent', dir: 'unidirectional', desc: 'Father of Dan', ev: 'Genesis 30:6' },
    { source: 'bilhah', target: 'dan', type: 'parent', dir: 'unidirectional', desc: 'Mother of Dan', ev: 'Genesis 30:6' },
    { source: 'jacob', target: 'naphtali', type: 'parent', dir: 'unidirectional', desc: 'Father of Naphtali', ev: 'Genesis 30:8' },
    { source: 'bilhah', target: 'naphtali', type: 'parent', dir: 'unidirectional', desc: 'Mother of Naphtali', ev: 'Genesis 30:8' },
    { source: 'jacob', target: 'gad', type: 'parent', dir: 'unidirectional', desc: 'Father of Gad', ev: 'Genesis 30:11' },
    { source: 'zilpah', target: 'gad', type: 'parent', dir: 'unidirectional', desc: 'Mother of Gad', ev: 'Genesis 30:11' },
    { source: 'jacob', target: 'asher', type: 'parent', dir: 'unidirectional', desc: 'Father of Asher', ev: 'Genesis 30:13' },
    { source: 'zilpah', target: 'asher', type: 'parent', dir: 'unidirectional', desc: 'Mother of Asher', ev: 'Genesis 30:13' },
    { source: 'jacob', target: 'issachar', type: 'parent', dir: 'unidirectional', desc: 'Father of Issachar', ev: 'Genesis 30:18' },
    { source: 'leah', target: 'issachar', type: 'parent', dir: 'unidirectional', desc: 'Mother of Issachar', ev: 'Genesis 30:18' },
    { source: 'jacob', target: 'zebulun', type: 'parent', dir: 'unidirectional', desc: 'Father of Zebulun', ev: 'Genesis 30:20' },
    { source: 'leah', target: 'zebulun', type: 'parent', dir: 'unidirectional', desc: 'Mother of Zebulun', ev: 'Genesis 30:20' },
    { source: 'jacob', target: 'joseph', type: 'parent', dir: 'unidirectional', desc: 'Father of Joseph', ev: 'Genesis 30:24' },
    { source: 'rachel', target: 'joseph', type: 'parent', dir: 'unidirectional', desc: 'Mother of Joseph', ev: 'Genesis 30:24' },
    { source: 'jacob', target: 'benjamin', type: 'parent', dir: 'unidirectional', desc: 'Father of Benjamin', ev: 'Genesis 35:18' },
    { source: 'rachel', target: 'benjamin', type: 'parent', dir: 'unidirectional', desc: 'Mother of Benjamin', ev: 'Genesis 35:18' },

    // Joseph's family
    { source: 'joseph', target: 'asenath', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: 'Genesis 41:45' },
    { source: 'joseph', target: 'ephraim', type: 'parent', dir: 'unidirectional', desc: 'Father of Ephraim', ev: 'Genesis 41:52' },
    { source: 'joseph', target: 'manasseh', type: 'parent', dir: 'unidirectional', desc: 'Father of Manasseh', ev: 'Genesis 41:51' },
    { source: 'asenath', target: 'ephraim', type: 'parent', dir: 'unidirectional', desc: 'Mother of Ephraim', ev: 'Genesis 41:52' },
    { source: 'asenath', target: 'manasseh', type: 'parent', dir: 'unidirectional', desc: 'Mother of Manasseh', ev: 'Genesis 41:51' },

    // Moses' family
    { source: 'amram', target: 'jochebed', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: 'Exodus 6:20' },
    { source: 'amram', target: 'moses', type: 'parent', dir: 'unidirectional', desc: 'Father of Moses', ev: 'Exodus 6:20' },
    { source: 'amram', target: 'aaron', type: 'parent', dir: 'unidirectional', desc: 'Father of Aaron', ev: 'Exodus 6:20' },
    { source: 'amram', target: 'miriam', type: 'parent', dir: 'unidirectional', desc: 'Father of Miriam', ev: 'Numbers 26:59' },
    { source: 'jochebed', target: 'moses', type: 'parent', dir: 'unidirectional', desc: 'Mother of Moses', ev: 'Exodus 6:20' },
    { source: 'jochebed', target: 'aaron', type: 'parent', dir: 'unidirectional', desc: 'Mother of Aaron', ev: 'Exodus 6:20' },
    { source: 'jochebed', target: 'miriam', type: 'parent', dir: 'unidirectional', desc: 'Mother of Miriam', ev: 'Numbers 26:59' },
    { source: 'levi', target: 'jochebed', type: 'parent', dir: 'unidirectional', desc: 'Father of Jochebed', ev: 'Numbers 26:59' },
    { source: 'aaron', target: 'miriam', type: 'sibling', dir: 'bidirectional', desc: 'Siblings', ev: 'Numbers 26:59' },
    { source: 'aaron', target: 'moses', type: 'sibling', dir: 'bidirectional', desc: 'Siblings', ev: 'Numbers 26:59' },
    { source: 'moses', target: 'miriam', type: 'sibling', dir: 'bidirectional', desc: 'Siblings', ev: 'Numbers 26:59' },
    { source: 'moses', target: 'zipporah', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: 'Exodus 2:21' },
    { source: 'moses', target: 'gershom', type: 'parent', dir: 'unidirectional', desc: 'Father of Gershom', ev: 'Exodus 2:22' },
    { source: 'moses', target: 'eliezer-moses', type: 'parent', dir: 'unidirectional', desc: 'Father of Eliezer', ev: 'Exodus 18:4' },

    // Aaron's sons
    { source: 'aaron', target: 'nadab-aaron', type: 'parent', dir: 'unidirectional', desc: 'Father of Nadab (eldest son)', ev: 'Exodus 6:23' },
    { source: 'aaron', target: 'abihu', type: 'parent', dir: 'unidirectional', desc: 'Father of Abihu', ev: 'Exodus 6:23' },
    { source: 'aaron', target: 'eleazar', type: 'parent', dir: 'unidirectional', desc: 'Father of Eleazar', ev: 'Exodus 6:23' },
    { source: 'aaron', target: 'ithamar', type: 'parent', dir: 'unidirectional', desc: 'Father of Ithamar', ev: 'Exodus 6:23' },
    { source: 'elisheba', target: 'nadab-aaron', type: 'parent', dir: 'unidirectional', desc: 'Mother of Nadab', ev: 'Exodus 6:23' },
    { source: 'elisheba', target: 'abihu', type: 'parent', dir: 'unidirectional', desc: 'Mother of Abihu', ev: 'Exodus 6:23' },
    { source: 'elisheba', target: 'eleazar', type: 'parent', dir: 'unidirectional', desc: 'Mother of Eleazar', ev: 'Exodus 6:23' },
    { source: 'elisheba', target: 'ithamar', type: 'parent', dir: 'unidirectional', desc: 'Mother of Ithamar', ev: 'Exodus 6:23' },

    // Jeroboam's family
    { source: 'jeroboam', target: 'nadab-jeroboam', type: 'parent', dir: 'unidirectional', desc: 'Father of Nadab', ev: '1 Kings 14:20' },
    { source: 'nadab-jeroboam', target: 'baasha', type: 'enemy', dir: 'unidirectional', desc: 'Killed by Baasha', ev: '1 Kings 15:27' },

    // David's family
    { source: 'david', target: 'bathsheba', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: '2 Samuel 11:27' },
    { source: 'david', target: 'abigail', type: 'spouse', dir: 'bidirectional', desc: 'Wife after Nabal\'s death', ev: '1 Samuel 25:42' },
    { source: 'nabal', target: 'abigail', type: 'spouse', dir: 'bidirectional', desc: 'Husband and wife', ev: '1 Samuel 25:3' },
    { source: 'david', target: 'chileab', type: 'parent', dir: 'unidirectional', desc: 'Father of Chileab (also called Daniel)', ev: '1 Chronicles 3:1' },
    { source: 'abigail', target: 'chileab', type: 'parent', dir: 'unidirectional', desc: 'Mother of Chileab (also called Daniel)', ev: '1 Chronicles 3:1' },
    { source: 'david', target: 'absalom', type: 'parent', dir: 'unidirectional', desc: 'Father of Absalom', ev: '1 Chronicles 3:2' },
    { source: 'david', target: 'amnon', type: 'parent', dir: 'unidirectional', desc: 'Father of Amnon', ev: '1 Chronicles 3:1' },
    { source: 'david', target: 'tamar-david', type: 'parent', dir: 'unidirectional', desc: 'Father of Tamar', ev: '2 Samuel 13:1' },
    { source: 'david', target: 'solomon', type: 'parent', dir: 'unidirectional', desc: 'Father of Solomon', ev: '2 Samuel 12:24' },
    { source: 'bathsheba', target: 'solomon', type: 'parent', dir: 'unidirectional', desc: 'Mother of Solomon', ev: '2 Samuel 12:24' },

    // Jesus' family
    { source: 'god', target: 'jesus', type: 'begotten_son', dir: 'unidirectional', desc: 'Begotten Son of God', ev: 'John 3:16' },
    { source: 'mary', target: 'jesus', type: 'mother', dir: 'unidirectional', desc: 'Mother of Jesus', ev: 'Matthew 1:18–25' },
    { source: 'joseph-nt', target: 'jesus', type: 'adoptive_father', dir: 'unidirectional', desc: 'Adoptive father of Jesus', ev: 'Matthew 1:18–25' },
    { source: 'david', target: 'jesus', type: 'ancestor', dir: 'unidirectional', desc: 'Davidic ancestor of Jesus; not an immediate parent', ev: 'Matthew 1:1' },
    { source: 'abraham', target: 'jesus', type: 'ancestor', dir: 'unidirectional', desc: 'Abrahamic ancestor of Jesus; not an immediate parent', ev: 'Matthew 1:1' },

    // Paul's companions
    { source: 'paul', target: 'barnabas', type: 'companion', dir: 'bidirectional', desc: 'Missionary partners', ev: 'Acts 11:25–30' },
    { source: 'paul', target: 'silas', type: 'companion', dir: 'bidirectional', desc: 'Missionary companions', ev: 'Acts 15:40' },
    { source: 'paul', target: 'timothy', type: 'protege', dir: 'unidirectional', desc: 'Disciple and companion', ev: '1 Timothy 1:2' },
    { source: 'paul', target: 'titus', type: 'delegate', dir: 'unidirectional', desc: 'Trusted colleague', ev: 'Titus 1:4' },

    // Disciples
    { source: 'peter', target: 'andrew', type: ' sibling', dir: 'bidirectional', desc: 'Brother', ev: 'John 1:40–42' },
    { source: 'peter', target: 'james-zebedee', type: 'companion', dir: 'bidirectional', desc: 'Disciples together', ev: 'Matthew 17:1' },
    { source: 'peter', target: 'john', type: 'companion', dir: 'bidirectional', desc: 'Disciples together', ev: 'John 21:20' },
    { source: 'andrew', target: 'john', type: 'companion', dir: 'bidirectional', desc: 'Disciples together', ev: 'John 1:35–42' },
    { source: 'james-zebedee', target: 'john', type: 'companion', dir: 'bidirectional', desc: 'Disciples together', ev: 'Matthew 26:37' },

    // Events relationships
    { source: 'god', target: 'adam', type: 'creator', dir: 'unidirectional', desc: 'Creator of Adam', ev: 'Genesis 1:26–27; 2:7' },
    { source: 'god', target: 'eve', type: 'creator', dir: 'unidirectional', desc: 'Creator of Eve', ev: 'Genesis 2:22' },
    { source: 'noah', target: 'god', type: 'covenant_partner', dir: 'bidirectional', desc: 'Covenant with Noah', ev: 'Genesis 9:8–17' },
    { source: 'abraham', target: 'god', type: 'covenant_partner', dir: 'bidirectional', desc: 'Covenant with Abraham', ev: 'Genesis 12:1–3; 15; 17' },
  ];

  // Create/Update all relationships
  let relationshipsCreated = 0;
  for (const rel of allRelationships) {
    const sourceChar = charMap[rel.source];
    const targetChar = charMap[rel.target];

    if (!sourceChar || !targetChar) {
      console.log(`⚠️  Skipping relationship ${rel.source} -> ${rel.target}: character not found`);
      continue;
    }

    // Avoid self-relationships
    if (sourceChar.id === targetChar.id) {
      continue;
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
        reviewStatus: 'VERIFIED',
        reviewedBy: 'curated-seed',
        reviewNote: 'Hand-curated relationship with Scripture evidence recorded below.',
        description: rel.desc,
        confidence: 0.95,
      },
    });

    // Add evidence
    try {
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
      relationshipsCreated++;
    } catch (e) {
      console.log(`⚠️  Could not add evidence for ${rel.source} -> ${rel.target}: ${(e as Error).message}`);
    }
  }
  console.log(`✅ Relationships created/updated: ${relationshipsCreated}`);

  // -- 3. Create Genealogy Edges for ALL characters --
  // Genesis 5 line (Antediluvian patriarchs)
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

  // Genesis 10 connects Noah to Shem; Genesis 11 continues the post-Flood line.
  const genesis11Line: { parent: string; child: string; source?: string; ref: string; gen: number }[] = [
    { parent: 'noah', child: 'shem', source: 'genesis_10', ref: 'Genesis 10:1', gen: 1 },
    { parent: 'shem', child: 'arphaxad', ref: 'Genesis 11:10', gen: 2 },
    { parent: 'arphaxad', child: 'salah', ref: 'Genesis 11:12', gen: 3 },
    { parent: 'salah', child: 'eber', ref: 'Genesis 11:14', gen: 4 },
    { parent: 'eber', child: 'peleg', ref: 'Genesis 11:16', gen: 5 },
    { parent: 'peleg', child: 'reu', ref: 'Genesis 11:18', gen: 6 },
    { parent: 'reu', child: 'serug', ref: 'Genesis 11:20', gen: 7 },
    { parent: 'serug', child: 'nahor', ref: 'Genesis 11:22', gen: 8 },
    { parent: 'nahor', child: 'terah', ref: 'Genesis 11:24', gen: 9 },
    { parent: 'terah', child: 'abraham', ref: 'Genesis 11:26', gen: 10 },
  ];

  // Luke 3 genealogy (Jesus' lineage key links)
  const luke3Line = [
    { parent: 'abraham', child: 'isaac', ref: 'Luke 3:34', gen: 1 },
    { parent: 'isaac', child: 'jacob', ref: 'Luke 3:34', gen: 2 },
    { parent: 'jacob', child: 'judah', ref: 'Luke 3:33', gen: 3 },
    { parent: 'judah', child: 'phares', ref: 'Luke 3:33', gen: 4 },
    { parent: 'phares', child: 'esron', ref: 'Luke 3:33', gen: 5 },
    { parent: 'esron', child: 'ram', ref: 'Luke 3:33', gen: 6 },
    { parent: 'ram', child: 'amminadab', ref: 'Luke 3:33', gen: 7 },
    { parent: 'amminadab', child: 'naashon', ref: 'Luke 3:33', gen: 8 },
    { parent: 'naashon', child: 'salmon', ref: 'Luke 3:32', gen: 9 },
    { parent: 'salmon', child: 'boaz', ref: 'Luke 3:32', gen: 10 },
    { parent: 'boaz', child: 'obed', ref: 'Luke 3:32', gen: 11 },
    { parent: 'obed', child: 'jesse', ref: 'Luke 3:32', gen: 12 },
    { parent: 'jesse', child: 'david', ref: 'Luke 3:32', gen: 13 },
  ];

  const mosesFamilyLine = [
    { parent: 'levi', child: 'jochebed', source: 'numbers_26', ref: 'Numbers 26:59', gen: 1 },
    { parent: 'amram', child: 'moses', source: 'exodus_6', spouse: 'jochebed', ref: 'Exodus 6:20', gen: 1 },
    { parent: 'jochebed', child: 'moses', source: 'exodus_6', spouse: 'amram', ref: 'Exodus 6:20', gen: 1 },
    { parent: 'amram', child: 'aaron', source: 'exodus_6', spouse: 'jochebed', ref: 'Exodus 6:20', gen: 1 },
    { parent: 'jochebed', child: 'aaron', source: 'exodus_6', spouse: 'amram', ref: 'Exodus 6:20', gen: 1 },
    { parent: 'amram', child: 'miriam', source: 'numbers_26', spouse: 'jochebed', ref: 'Numbers 26:59', gen: 1 },
    { parent: 'jochebed', child: 'miriam', source: 'numbers_26', spouse: 'amram', ref: 'Numbers 26:59', gen: 1 },
    { parent: 'moses', child: 'gershom', source: 'exodus_2', spouse: 'zipporah', ref: 'Exodus 2:22', gen: 1 },
    { parent: 'moses', child: 'eliezer-moses', source: 'exodus_18', spouse: 'zipporah', ref: 'Exodus 18:4', gen: 1 },
  ];

  // Create Genesis 5 genealogy edges
  let genesis5Created = 0;
  for (const edge of genesis5Line) {
    const parent = charMap[edge.parent];
    const child = charMap[edge.child];

    if (!parent || !child) {
      console.log(`⚠️  Skipping Genesis 5 genealogy edge ${edge.parent} -> ${edge.child}: character not found`);
      continue;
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
        reviewStatus: 'VERIFIED',
        reviewedBy: 'curated-seed',
        reviewNote: 'Hand-curated genealogy edge with a direct Scripture citation.',
        verseId,
        generationNumber: edge.gen,
        confidence: 0.95,
      },
    });
    genesis5Created++;
  }
  console.log(`✅ Genesis 5 genealogy edges created: ${genesis5Created}`);

  // Create Genesis 11 genealogy edges
  let genesis11Created = 0;
  for (const edge of genesis11Line) {
    const sourceType = edge.source ?? 'genesis_11';
    const parent = charMap[edge.parent];
    const child = charMap[edge.child];

    if (!parent || !child) {
      console.log(`⚠️  Skipping Genesis 11 genealogy edge ${edge.parent} -> ${edge.child}: character not found`);
      continue;
    }

    const verseId = await findVerseId(edge.ref);
    await prisma.genealogyEdge.upsert({
      where: {
        parentId_childId_sourceType: {
          parentId: parent.id,
          childId: child.id,
          sourceType,
        },
      },
      update: { verseId, generationNumber: edge.gen, notes: edge.ref },
      create: {
        parentId: parent.id,
        childId: child.id,
        sourceType,
        reviewStatus: 'VERIFIED',
        reviewedBy: 'curated-seed',
        reviewNote: 'Hand-curated genealogy edge with a direct Scripture citation.',
        verseId,
        generationNumber: edge.gen,
        confidence: 0.90,
      },
    });
    genesis11Created++;
  }
  console.log(`✅ Genesis 11 genealogy edges created: ${genesis11Created}`);

  // Create Luke 3 genealogy edges (from Abraham to David)
  let luke3Created = 0;
  for (const edge of luke3Line) {
    const parent = charMap[edge.parent];
    const child = charMap[edge.child];

    if (!parent || !child) {
      console.log(`⚠️  Skipping Luke 3 genealogy edge ${edge.parent} -> ${edge.child}: character not found`);
      continue;
    }

    const verseId = await findVerseId(edge.ref);
    await prisma.genealogyEdge.upsert({
      where: {
        parentId_childId_sourceType: {
          parentId: parent.id,
          childId: child.id,
          sourceType: 'luke_3',
        },
      },
      update: { verseId, generationNumber: edge.gen, notes: edge.ref },
      create: {
        parentId: parent.id,
        childId: child.id,
        sourceType: 'luke_3',
        reviewStatus: 'VERIFIED',
        reviewedBy: 'curated-seed',
        reviewNote: 'Hand-curated genealogy edge with a direct Scripture citation.',
        verseId,
        generationNumber: edge.gen,
        confidence: 0.90,
      },
    });
    luke3Created++;
  }
  console.log(`✅ Luke 3 genealogy edges created: ${luke3Created}`);

  let mosesFamilyEdgesCreated = 0;
  for (const edge of mosesFamilyLine) {
    const parent = charMap[edge.parent];
    const child = charMap[edge.child];
    const spouse = edge.spouse ? charMap[edge.spouse] : undefined;

    if (!parent || !child || (edge.spouse && !spouse)) {
      throw new Error(`Missing character for Moses family genealogy edge ${edge.parent} -> ${edge.child}`);
    }

    const verseId = await findVerseId(edge.ref);
    await prisma.genealogyEdge.upsert({
      where: {
        parentId_childId_sourceType: {
          parentId: parent.id,
          childId: child.id,
          sourceType: edge.source,
        },
      },
      update: {
        spouseId: spouse?.id ?? null,
        verseId,
        generationNumber: edge.gen,
        notes: edge.ref,
      },
      create: {
        parentId: parent.id,
        childId: child.id,
        spouseId: spouse?.id,
        sourceType: edge.source,
        reviewStatus: 'VERIFIED',
        reviewedBy: 'curated-seed',
        reviewNote: 'Hand-curated genealogy edge with a direct Scripture citation.',
        verseId,
        generationNumber: edge.gen,
        confidence: 0.95,
      },
    });
    mosesFamilyEdgesCreated++;
  }
  console.log(`✅ Moses family genealogy edges created: ${mosesFamilyEdgesCreated}`);

  // -- 4. Create Events with ALL participating characters --
  const allEvents = [
    {
      name: 'Creation',
      desc: 'God creates the heavens and the earth in six days.',
      refs: ['Genesis 1:1–2:3'],
      chars: ['god'],
      chronologyType: 'unknown',
    },
    {
      name: 'The Fall',
      desc: 'Adam and Eve disobey God and are expelled from Eden.',
      refs: ['Genesis 3'],
      chars: ['adam', 'eve', 'god'],
      chronologyType: 'unknown',
    },
    {
      name: 'The Flood',
      desc: 'God sends a global flood; Noah and family saved in the ark.',
      refs: ['Genesis 6–9'],
      chars: ['noah', 'shem', 'ham', 'japheth', 'god'],
      chronologyType: 'unknown',
    },
    {
      name: 'Call of Abraham',
      desc: 'God calls Abram to leave Ur and promises blessing.',
      refs: ['Genesis 12:1–9'],
      chars: ['abraham', 'sarah', 'god'],
      chronologyType: 'unknown',
    },
    {
      name: 'Exodus',
      desc: 'God delivers Israel from Egypt through Moses.',
      refs: ['Exodus 1–15'],
      chars: ['moses', 'aaron', 'miriam', 'god'],
      chronologyType: 'unknown',
    },
    {
      name: 'Birth of Jesus',
      desc: 'Jesus born in Bethlehem to Mary and Joseph.',
      refs: ['Matthew 1:18–25', 'Luke 2:1–20'],
      chars: ['jesus', 'mary', 'joseph-nt', 'god'],
      chronologyStart: -6,
      chronologyEnd: -4,
      chronologyType: 'approximate',
      notes: 'Common historical estimate; the biblical text does not state a calendar year.',
    },
    {
      name: 'Crucifixion and Resurrection',
      desc: 'Jesus crucified, buried, and raised on the third day.',
      refs: ['Matthew 27–28', 'Mark 15–16', 'Luke 23–24', 'John 19–20'],
      chars: ['jesus', 'god', 'mary', 'joseph-nt', 'caiaphas', 'pilate', 'herod-antipas'],
      chronologyStart: 30,
      chronologyEnd: 33,
      chronologyType: 'approximate',
      notes: 'Common historical estimate; the biblical text does not state a calendar year.',
    },
    {
      name: 'Gabriel Announces John’s Birth',
      desc: 'Gabriel announces to Zechariah that Elizabeth will bear John.',
      refs: ['Luke 1:11–20'],
      chars: ['gabriel', 'zechariah', 'elizabeth'],
      chronologyType: 'biblical_relative',
    },
    {
      name: 'Gabriel Announces Jesus’ Birth',
      desc: 'Gabriel tells Mary that she will bear Jesus.',
      refs: ['Luke 1:26–38'],
      chars: ['gabriel', 'mary', 'jesus'],
      chronologyType: 'biblical_relative',
    },
    {
      name: 'Sealing of the 144,000',
      desc: 'Revelation describes 144,000 sealed from the tribes of Israel and later portrays them with the Lamb.',
      refs: ['Revelation 7:1–8', 'Revelation 14:1–5'],
      chars: ['144000', 'lamb'],
      chronologyType: 'biblical_relative',
    },
  ];

  let eventsCreated = 0;
  for (const evt of allEvents) {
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
      const char = charMap[charSlug];
      if (!char) {
        console.log(`⚠️  Skipping event participant ${charSlug} for ${evt.name}: character not found`);
        continue;
      }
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
    eventsCreated++;
  }
  console.log(`✅ Events created/updated: ${eventsCreated} events`);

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