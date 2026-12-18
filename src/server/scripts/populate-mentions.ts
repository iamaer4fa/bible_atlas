import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Explicit mentions for core characters with verse references
const explicitMentions: {
  characterSlug: string;
  book: string;
  chapter: number;
  verse: number;
  surfaceForm?: string;
  text?: string;
  type: string;
}[] = [
  // Adam mentions
  { characterSlug: 'adam', book: 'Genesis', chapter: 1, verse: 26, text: 'And God said, Let us make man in our image, after our likeness', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 1, verse: 27, text: 'So God created man in his own image, in the image of God created he him; male and female created he them', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 7, text: 'And the LORD God formed man of the dust of the ground, and breathed into his nostrils the breath of life; and man became a living soul', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 15, text: 'And the LORD God took the man, and put him into the garden of Eden to dress it and to keep it', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 16, text: 'And the LORD God commanded the man, saying, Of every tree of the garden thou mayest freely eat', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 18, text: 'And the LORD God said, It is not good that the man should be alone; I will make him an help meet for him', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 19, text: 'And out of the ground the LORD God formed every beast of the field, and every fowl of the air; and brought them unto Adam to see what he would call them', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 20, text: 'And Adam gave names to all cattle, and to the fowl of the air, and to every beast of the field', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 21, text: 'And the LORD God caused a deep sleep to fall upon Adam, and he slept: and he took one of his ribs', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 22, text: 'And the rib, which the LORD God had taken from man, made he a woman, and brought her unto the man', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 2, verse: 23, text: 'And Adam said, This is now bone of my bones, and flesh of my flesh: she shall be called Woman', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 3, verse: 8, text: 'And they heard the voice of the LORD God walking in the garden in the cool of the day: and Adam and his wife hid themselves', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 3, verse: 9, text: 'And the LORD God called unto Adam, and said unto him, Where art thou?', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 3, verse: 12, text: 'And the man said, The woman whom thou gavest to be with me, she gave me of the tree, and I did eat', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 3, verse: 17, text: 'And unto Adam he said, Because thou hast hearkened unto the voice of thy wife, and hast eaten of the tree', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 3, verse: 20, text: 'And Adam called his wife\'s name Eve; because she was the mother of all living', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 4, verse: 1, text: 'And Adam knew Eve his wife; and she conceived, and bare Cain', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 4, verse: 25, text: 'And Adam knew his wife again; and she bare a son, and called his name Seth', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 5, verse: 1, text: 'This is the book of the generations of Adam. In the day that God created man', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 5, verse: 3, text: 'And Adam lived an hundred and thirty years, and begat a son in his own likeness, after his image; and called his name Seth', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Genesis', chapter: 5, verse: 5, text: 'And all the days that Adam lived were nine hundred and thirty years: and he died', type: 'explicit_name' },
  { characterSlug: 'adam', book: '1 Chronicles', chapter: 1, verse: 1, text: 'Adam, Seth, Enosh', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Luke', chapter: 3, verse: 38, text: 'Which was the son of Enos, which was the son of Seth, which was the son of Adam, which was the son of God', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Romans', chapter: 5, verse: 14, text: 'Nevertheless death reigned from Adam to Moses, even over them that had not sinned after the similitude of Adam\'s transgression', type: 'explicit_name' },
  { characterSlug: 'adam', book: '1 Corinthians', chapter: 15, verse: 22, text: 'For as in Adam all die, even so in Christ shall all be made alive', type: 'explicit_name' },
  { characterSlug: 'adam', book: '1 Corinthians', chapter: 15, verse: 45, text: 'The first man Adam was made a living soul; the last Adam was made a quickening spirit', type: 'explicit_name' },
  { characterSlug: 'adam', book: '1 Corinthians', chapter: 15, verse: 49, text: 'And as we have borne the image of the earthy, we shall also bear the image of the heavenly', type: 'explicit_name' },
  { characterSlug: 'adam', book: '1 Timothy', chapter: 2, verse: 13, text: 'For Adam was first formed, then Eve', type: 'explicit_name' },
  { characterSlug: 'adam', book: '1 Timothy', chapter: 2, verse: 14, text: 'And Adam was not deceived, but the woman being deceived was in the transgression', type: 'explicit_name' },
  { characterSlug: 'adam', book: 'Jude', chapter: 1, verse: 14, text: 'And Enoch also, the seventh from Adam, prophesied of these, saying', type: 'explicit_name' },

  // Eve mentions
  { characterSlug: 'eve', book: 'Genesis', chapter: 2, verse: 22, text: 'And the rib, which the LORD God had taken from man, made he a woman, and brought her unto the man', type: 'explicit_name' },
  { characterSlug: 'eve', book: 'Genesis', chapter: 3, verse: 1, text: 'Now the serpent was more subtil than any beast of the field which the LORD God had made. And he said unto the woman', type: 'explicit_name' },
  { characterSlug: 'eve', book: 'Genesis', chapter: 3, verse: 2, text: 'And the woman said unto the serpent, We may eat of the fruit of the trees of the garden', type: 'explicit_name' },
  { characterSlug: 'eve', book: 'Genesis', chapter: 3, verse: 6, text: 'And when the woman saw that the tree was good for food, and that it was pleasant to the eyes, and a tree to be desired to make one wise, she took of the fruit thereof, and did eat, and gave also unto her husband with her; and he did eat', type: 'explicit_name' },
  { characterSlug: 'eve', book: 'Genesis', chapter: 3, verse: 13, text: 'And the LORD God said unto the woman, What is this that thou hast done? And the woman said, The serpent beguiled me, and I did eat', type: 'explicit_name' },
  { characterSlug: 'eve', book: 'Genesis', chapter: 3, verse: 16, text: 'Unto the woman he said, I will greatly multiply thy sorrow and thy conception; in sorrow thou shalt bring forth children', type: 'explicit_name' },
  { characterSlug: 'eve', book: 'Genesis', chapter: 3, verse: 20, text: 'And Adam called his wife\'s name Eve; because she was the mother of all living', type: 'explicit_name' },
  { characterSlug: 'eve', book: 'Genesis', chapter: 4, verse: 1, text: 'And Adam knew Eve his wife; and she conceived, and bare Cain, and said, I have gotten a man from the LORD', type: 'explicit_name' },
  { characterSlug: 'eve', book: '2 Corinthians', chapter: 11, verse: 3, text: 'But I fear, lest by any means, as the serpent beguiled Eve through his subtilty, so your minds should be corrupted from the simplicity that is in Christ', type: 'explicit_name' },
  { characterSlug: 'eve', book: '1 Timothy', chapter: 2, verse: 13, text: 'For Adam was first formed, then Eve', type: 'explicit_name' },
  { characterSlug: 'eve', book: '1 Timothy', chapter: 2, verse: 14, text: 'And Adam was not deceived, but the woman being deceived was in the transgression', type: 'explicit_name' },

  // Cain mentions
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 1, text: 'And Adam knew Eve his wife; and she conceived, and bare Cain, and said, I have gotten a man from the LORD', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 2, text: 'And she again bare his brother Abel. And Abel was a keeper of sheep, but Cain was a tiller of the ground', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 3, text: 'And in process of time it came to pass, that Cain brought of the fruit of the ground an offering unto the LORD', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 4, text: 'And Abel, he also brought of the firstlings of his flock and of the fat thereof. And the LORD had respect unto Abel and to his offering', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 5, text: 'But unto Cain and to his offering he had not respect. And Cain was very wroth, and his countenance fell', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 6, text: 'And the LORD said unto Cain, Why art thou wroth? and why is thy countenance fallen?', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 8, text: 'And Cain talked with Abel his brother: and it came to pass, when they were in the field, that Cain rose up against Abel his brother, and slew him', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 9, text: 'And the LORD said unto Cain, Where is Abel thy brother? And he said, I know not: Am I my brother\'s keeper?', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 10, text: 'And he said, What hast thou done? the voice of thy brother\'s blood crieth unto me from the ground', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 11, text: 'And now art thou cursed from the earth, which hath opened her mouth to receive thy brother\'s blood from thy hand', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 13, text: 'And Cain said unto the LORD, My punishment is greater than I can bear', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 15, text: 'And the LORD said unto him, Therefore whosoever slayeth Cain, vengeance shall be taken on him sevenfold. And the LORD set a mark upon Cain', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Genesis', chapter: 4, verse: 16, text: 'And Cain went out from the presence of the LORD, and dwelt in the land of Nod, on the east of Eden', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Hebrews', chapter: 11, verse: 4, text: 'By faith Abel offered unto God a more excellent sacrifice than Cain, by which he obtained witness that he was righteous', type: 'explicit_name' },
  { characterSlug: 'cain', book: '1 John', chapter: 3, verse: 12, text: 'Not as Cain, who was of that wicked one, and slew his brother. And wherefore slew he him? Because his own works were evil, and his brother\'s righteous', type: 'explicit_name' },
  { characterSlug: 'cain', book: 'Jude', chapter: 1, verse: 11, text: 'Woe unto them! for they have gone in the way of Cain, and ran greedily after the error of Balaam for reward', type: 'explicit_name' },

  // Abel mentions
  { characterSlug: 'abel', book: 'Genesis', chapter: 4, verse: 2, text: 'And she again bare his brother Abel. And Abel was a keeper of sheep, but Cain was a tiller of the ground', type: 'explicit_name' },
  { characterSlug: 'abel', book: 'Genesis', chapter: 4, verse: 4, text: 'And Abel, he also brought of the firstlings of his flock and of the fat thereof. And the LORD had respect unto Abel and to his offering', type: 'explicit_name' },
  { characterSlug: 'abel', book: 'Genesis', chapter: 4, verse: 8, text: 'And Cain talked with Abel his brother: and it came to pass, when they were in the field, that Cain rose up against Abel his brother, and slew him', type: 'explicit_name' },
  { characterSlug: 'abel', book: 'Genesis', chapter: 4, verse: 9, text: 'And the LORD said unto Cain, Where is Abel thy brother? And he said, I know not: Am I my brother\'s keeper?', type: 'explicit_name' },
  { characterSlug: 'abel', book: 'Genesis', chapter: 4, verse: 10, text: 'And he said, What hast thou done? the voice of thy brother\'s blood crieth unto me from the ground', type: 'explicit_name' },
  { characterSlug: 'abel', book: 'Matthew', chapter: 23, verse: 35, text: 'That upon you may come all the righteous blood shed upon the earth, from the blood of righteous Abel unto the blood of Zacharias', type: 'explicit_name' },
  { characterSlug: 'abel', book: 'Hebrews', chapter: 11, verse: 4, text: 'By faith Abel offered unto God a more excellent sacrifice than Cain, by which he obtained witness that he was righteous', type: 'explicit_name' },
  { characterSlug: 'abel', book: 'Hebrews', chapter: 12, verse: 24, text: 'And to Jesus the mediator of the new covenant, and to the blood of sprinkling, that speaketh better things than that of Abel', type: 'explicit_name' },

  // Seth mentions
  { characterSlug: 'seth', book: 'Genesis', chapter: 4, verse: 25, text: 'And Adam knew his wife again; and she bare a son, and called his name Seth: For God, said she, hath appointed me another seed instead of Abel, whom Cain slew', type: 'explicit_name' },
  { characterSlug: 'seth', book: 'Genesis', chapter: 5, verse: 3, text: 'And Adam lived an hundred and thirty years, and begat a son in his own likeness, after his image; and called his name Seth', type: 'explicit_name' },
  { characterSlug: 'seth', book: 'Genesis', chapter: 5, verse: 6, text: 'And Seth lived an hundred and five years, and begat Enos', type: 'explicit_name' },
  { characterSlug: 'seth', book: 'Genesis', chapter: 5, verse: 8, text: 'And all the days of Seth were nine hundred and twelve years: and he died', type: 'explicit_name' },
  { characterSlug: 'seth', book: '1 Chronicles', chapter: 1, verse: 1, text: 'Adam, Seth, Enosh', type: 'explicit_name' },
  { characterSlug: 'seth', book: 'Luke', chapter: 3, verse: 38, text: 'Which was the son of Enos, which was the son of Seth, which was the son of Adam, which was the son of God', type: 'explicit_name' },

  // Noah mentions
  { characterSlug: 'noah', book: 'Genesis', chapter: 5, verse: 29, text: 'And he called his name Noah, saying, This same shall comfort us concerning our work and toil of our hands, because of the ground which the LORD hath cursed', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Genesis', chapter: 6, verse: 8, text: 'But Noah found grace in the eyes of the LORD', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Genesis', chapter: 6, verse: 9, text: 'These are the generations of Noah: Noah was a just man and perfect in his generations, and Noah walked with God', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Genesis', chapter: 6, verse: 13, text: 'And God said unto Noah, The end of all flesh is come before me; for the earth is filled with violence through them; and, behold, I will destroy them with the earth', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Genesis', chapter: 6, verse: 22, text: 'Thus did Noah; according to all that God commanded him, so did he', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Genesis', chapter: 7, verse: 1, text: 'And the LORD said unto Noah, Come thou and all thy house into the ark; for thee have I seen righteous before me in this generation', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Genesis', chapter: 7, verse: 5, text: 'And Noah did according unto all that the LORD commanded him', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Genesis', chapter: 9, verse: 1, text: 'And God blessed Noah and his sons, and said unto them, Be fruitful, and multiply, and replenish the earth', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Genesis', chapter: 9, verse: 20, text: 'And Noah began to be an husbandman, and he planted a vineyard', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Isaiah', chapter: 54, verse: 9, text: 'For this is as the waters of Noah unto me: for as I have sworn that the waters of Noah should no more go over the earth', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Ezekiel', chapter: 14, verse: 14, text: 'Though these three men, Noah, Daniel, and Job, were in it, they should deliver but their own souls by their righteousness', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Matthew', chapter: 24, verse: 37, text: 'But as the days of Noah were, so shall also the coming of the Son of man be', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Luke', chapter: 17, verse: 26, text: 'And as it was in the days of Noah, so shall it be also in the days of the Son of man', type: 'explicit_name' },
  { characterSlug: 'noah', book: 'Hebrews', chapter: 11, verse: 7, text: 'By faith Noah, being warned of God of things not seen as yet, moved with fear, prepared an ark to the saving of his house', type: 'explicit_name' },
  { characterSlug: 'noah', book: '1 Peter', chapter: 3, verse: 20, text: 'Which sometime were disobedient, when once the longsuffering of God waited in the days of Noah, while the ark was a preparing', type: 'explicit_name' },
  { characterSlug: 'noah', book: '2 Peter', chapter: 2, verse: 5, text: 'And spared not the old world, but saved Noah the eighth person, a preacher of righteousness, bringing in the flood upon the world of the ungodly', type: 'explicit_name' },

  // Abraham mentions
  { characterSlug: 'abraham', book: 'Genesis', chapter: 12, verse: 1, text: 'Now the LORD had said unto Abram, Get thee out of thy country, and from thy kindred, and from thy father\'s house, unto a land that I will show thee', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Genesis', chapter: 12, verse: 2, text: 'And I will make of thee a great nation, and I will bless thee, and make thy name great; and thou shalt be a blessing', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Genesis', chapter: 12, verse: 7, text: 'And the LORD appeared unto Abram, and said, Unto thy seed will I give this land: and there builded he an altar unto the LORD', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Genesis', chapter: 15, verse: 5, text: 'And he brought him forth abroad, and said, Look now toward heaven, and tell the stars, if thou be able to number them: and he said unto him, So shall thy seed be', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Genesis', chapter: 15, verse: 6, text: 'And he believed in the LORD; and he counted it to him for righteousness', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Genesis', chapter: 17, verse: 5, text: 'Neither shall thy name any more be called Abram, but thy name shall be Abraham; for a father of many nations have I made thee', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Genesis', chapter: 17, verse: 19, text: 'And God said, Sarah thy wife shall bear thee a son indeed; and thou shalt call his name Isaac: and I will establish my covenant with him for an everlasting covenant', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Genesis', chapter: 22, verse: 2, text: 'And he said, Take now thy son, thine only son Isaac, whom thou lovest, and get thee into the land of Moriah; and offer him there for a burnt offering', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Genesis', chapter: 22, verse: 12, text: 'And he said, Lay not thine hand upon the lad, neither do thou any thing unto him: for now I know that thou fearest God, seeing thou hast not withheld thy son, thine only son from me', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Romans', chapter: 4, verse: 3, text: 'For what saith the scripture? Abraham believed God, and it was counted unto him for righteousness', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Galatians', chapter: 3, verse: 6, text: 'Even as Abraham believed God, and it was counted to him for righteousness', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'James', chapter: 2, verse: 23, text: 'And the scripture was fulfilled which saith, Abraham believed God, and it was counted unto him for righteousness: and he was called the Friend of God', type: 'explicit_name' },
  { characterSlug: 'abraham', book: 'Hebrews', chapter: 11, verse: 8, text: 'By faith Abraham, when he was called to go out into a place which he should after receive for an inheritance, obeyed; and he went out, not knowing whither he went', type: 'explicit_name' },

  // God mentions (selective - very frequent)
  { characterSlug: 'god', book: 'Genesis', chapter: 1, verse: 1, text: 'In the beginning God created the heaven and the earth', type: 'explicit_name' },
  { characterSlug: 'god', book: 'Genesis', chapter: 1, verse: 26, text: 'And God said, Let us make man in our image, after our likeness', type: 'explicit_name' },
  { characterSlug: 'god', book: 'Exodus', chapter: 3, verse: 14, text: 'And God said unto Moses, I AM THAT I AM: and he said, Thus shalt thou say unto the children of Israel, I AM hath sent me unto you', type: 'explicit_name' },
  { characterSlug: 'god', book: 'Psalms', chapter: 23, verse: 1, text: 'The LORD is my shepherd; I shall not want', type: 'explicit_name' },
  { characterSlug: 'god', book: 'Isaiah', chapter: 40, verse: 28, text: 'Hast thou not known? hast thou not heard, that the everlasting God, the LORD, the Creator of the ends of the earth, fainteth not, neither is weary?', type: 'explicit_name' },
  { characterSlug: 'god', book: 'John', chapter: 3, verse: 16, text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life', type: 'explicit_name' },
  { characterSlug: 'god', book: 'Romans', chapter: 5, verse: 8, text: 'But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us', type: 'explicit_name' },

  // Jesus mentions
  { characterSlug: 'jesus', book: 'Matthew', chapter: 1, verse: 1, text: 'The book of the generation of Jesus Christ, the son of David, the son of Abraham', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'Matthew', chapter: 1, verse: 21, text: 'And she shall bring forth a son, and thou shalt call his name JESUS: for he shall save his people from their sins', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'Matthew', chapter: 3, verse: 17, text: 'And lo a voice from heaven, saying, This is my beloved Son, in whom I am well pleased', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'Matthew', chapter: 16, verse: 16, text: 'And Simon Peter answered and said, Thou art the Christ, the Son of the living God', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'John', chapter: 1, verse: 1, text: 'In the beginning was the Word, and the Word was with God, and the Word was God', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'John', chapter: 3, verse: 16, text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'John', chapter: 14, verse: 6, text: 'Jesus said unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'Acts', chapter: 4, verse: 12, text: 'Neither is there salvation in any other: for there is none other name under heaven given among men, whereby we must be saved', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'Romans', chapter: 5, verse: 8, text: 'But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us', type: 'explicit_name' },
  { characterSlug: 'jesus', book: '1 Corinthians', chapter: 15, verse: 3, text: 'For I delivered unto you first of all that which I also received, how that Christ died for our sins according to the scriptures', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'Philippians', chapter: 2, verse: 10, text: 'That at the name of Jesus every knee should bow, of things in heaven, and things in earth, and things under the earth', type: 'explicit_name' },
  { characterSlug: 'jesus', book: 'Revelation', chapter: 22, verse: 16, text: 'I Jesus have sent mine angel to testify unto you these things in the churches. I am the root and the offspring of David', type: 'explicit_name' },

  // Moses mentions
  { characterSlug: 'moses', book: 'Exodus', chapter: 2, verse: 10, text: 'And the child grew, and she brought him unto Pharaoh\'s daughter, and he became her son. And she called his name Moses', type: 'explicit_name' },
  { characterSlug: 'moses', book: 'Exodus', chapter: 3, verse: 4, text: 'And when the LORD saw that he turned aside to see, God called unto him out of the midst of the bush, and said, Moses, Moses. And he said, Here am I', type: 'explicit_name' },
  { characterSlug: 'moses', book: 'Exodus', chapter: 3, verse: 10, text: 'Come now therefore, and I will send thee unto Pharaoh, that thou mayest bring forth my people the children of Israel out of Egypt', type: 'explicit_name' },
  { characterSlug: 'moses', book: 'Exodus', chapter: 14, verse: 13, text: 'And Moses said unto the people, Fear ye not, stand still, and see the salvation of the LORD, which he will show to you today', type: 'explicit_name' },
  { characterSlug: 'moses', book: 'Exodus', chapter: 20, verse: 2, text: 'I am the LORD thy God, which have brought thee out of the land of Egypt, out of the house of bondage', type: 'explicit_name' },
  { characterSlug: 'moses', book: 'Deuteronomy', chapter: 34, verse: 10, text: 'And there arose not a prophet since in Israel like unto Moses, whom the LORD knew face to face', type: 'explicit_name' },
  { characterSlug: 'moses', book: 'Hebrews', chapter: 11, verse: 24, text: 'By faith Moses, when he was come to years, refused to be called the son of Pharaoh\'s daughter', type: 'explicit_name' },

  // David mentions
  { characterSlug: 'david', book: '1 Samuel', chapter: 16, verse: 13, text: 'Then Samuel took the horn of oil, and anointed him in the midst of his brethren: and the Spirit of the LORD came upon David from that day forward', type: 'explicit_name' },
  { characterSlug: 'david', book: '1 Samuel', chapter: 17, verse: 45, text: 'Then said David to the Philistine, Thou comest to me with a sword, and with a spear, and with a shield: but I come to thee in the name of the LORD of hosts', type: 'explicit_name' },
  { characterSlug: 'david', book: '2 Samuel', chapter: 7, verse: 16, text: 'And thine house and thy kingdom shall be established for ever before thee: thy throne shall be established for ever', type: 'explicit_name' },
  { characterSlug: 'david', book: 'Psalms', chapter: 23, verse: 1, text: 'The LORD is my shepherd; I shall not want', type: 'explicit_name' },
  { characterSlug: 'david', book: 'Psalms', chapter: 51, verse: 1, text: 'Have mercy upon me, O God, according to thy lovingkindness: according unto the multitude of thy tender mercies blot out my transgressions', type: 'explicit_name' },
  { characterSlug: 'david', book: 'Matthew', chapter: 1, verse: 1, text: 'The book of the generation of Jesus Christ, the son of David, the son of Abraham', type: 'explicit_name' },
  { characterSlug: 'david', book: 'Acts', chapter: 13, verse: 22, text: 'And when he had removed him, he raised up David to be king: to whom he gave testimony, and said, I have found David my son, a man after mine own heart', type: 'explicit_name' },

  // Paul mentions
  { characterSlug: 'paul', book: 'Acts', chapter: 9, verse: 4, text: 'And he fell to the earth, and heard a voice saying unto him, Saul, Saul, why persecutest thou me?', type: 'explicit_name' },
  { characterSlug: 'paul', book: 'Acts', chapter: 13, verse: 9, text: 'Then Saul, (who also is called Paul,) filled with the Holy Ghost, set his eyes on him', type: 'explicit_name' },
  { characterSlug: 'paul', book: 'Romans', chapter: 1, verse: 1, text: 'Paul, a servant of Jesus Christ, called to be an apostle, separated unto the gospel of God', type: 'explicit_name' },
  { characterSlug: 'paul', book: '1 Corinthians', chapter: 15, verse: 9, text: 'For I am the least of the apostles, that am not meet to be called an apostle, because I persecuted the church of God', type: 'explicit_name' },
  { characterSlug: 'paul', book: 'Galatians', chapter: 1, verse: 1, text: 'Paul, an apostle, (not of men, neither by man, but by Jesus Christ, and by God the Father,) who raised him from the dead', type: 'explicit_name' },
  { characterSlug: 'paul', book: '2 Timothy', chapter: 4, verse: 7, text: 'I have fought a good fight, I have finished my course, I have kept the faith', type: 'explicit_name' },

  // The 144,000 sealed servants
  { characterSlug: '144000', book: 'Revelation', chapter: 7, verse: 4, surfaceForm: 'one hundred forty-four thousand', type: 'explicit_name' },
  { characterSlug: '144000', book: 'Revelation', chapter: 7, verse: 8, surfaceForm: 'twelve thousand', type: 'contextual_reference' },
  { characterSlug: '144000', book: 'Revelation', chapter: 14, verse: 1, surfaceForm: 'one hundred forty-four thousand', type: 'explicit_name' },
  { characterSlug: '144000', book: 'Revelation', chapter: 14, verse: 3, surfaceForm: 'one hundred forty-four thousand', type: 'explicit_name' },
  { characterSlug: '144000', book: 'Revelation', chapter: 14, verse: 4, surfaceForm: 'These', type: 'contextual_reference' },

  // Gabriel's messages and service
  { characterSlug: 'gabriel', book: 'Daniel', chapter: 8, verse: 16, text: 'And I heard a man’s voice between the banks of Ulai, which called, and said, Gabriel, make this man to understand the vision', type: 'explicit_name' },
  { characterSlug: 'gabriel', book: 'Daniel', chapter: 9, verse: 21, text: 'Yea, whiles I was speaking in prayer, even the man Gabriel, whom I had seen in the vision at the beginning, being caused to fly swiftly, touched me', type: 'explicit_name' },
  { characterSlug: 'gabriel', book: 'Luke', chapter: 1, verse: 19, text: 'And the angel answering said unto him, I am Gabriel, that stand in the presence of God', type: 'explicit_name' },
  { characterSlug: 'gabriel', book: 'Luke', chapter: 1, verse: 26, text: 'And in the sixth month the angel Gabriel was sent from God unto a city of Galilee, named Nazareth', type: 'explicit_name' },

  // Key Isaac and Solomon references
  { characterSlug: 'isaac', book: 'Genesis', chapter: 21, verse: 3, text: 'And Abraham called the name of his son that was born unto him, whom Sarah bare to him, Isaac', type: 'explicit_name' },
  { characterSlug: 'isaac', book: 'Genesis', chapter: 22, verse: 9, text: 'And they came to the place which God had told him of; and Abraham built an altar there, and laid the wood in order, and bound Isaac his son', type: 'explicit_name' },
  { characterSlug: 'isaac', book: 'Genesis', chapter: 25, verse: 26, text: 'And after that came his brother out, and his hand took hold on Esau’s heel; and his name was called Jacob: and Isaac was threescore years old when she bare them', type: 'explicit_name' },
  { characterSlug: 'solomon', book: '2 Samuel', chapter: 12, verse: 24, text: 'And David comforted Bathsheba his wife, and went in unto her, and lay with her: and she bare a son, and he called his name Solomon', type: 'explicit_name' },
  { characterSlug: 'solomon', book: '1 Kings', chapter: 3, verse: 3, text: 'And Solomon loved the LORD, walking in the statutes of David his father', type: 'explicit_name' },
  { characterSlug: 'solomon', book: '1 Kings', chapter: 3, verse: 12, surfaceForm: 'I have given thee', type: 'contextual_reference' },
];

async function populateMentions() {
  console.log('📝 Populating character mentions...');

  // Get translation
  const translation = await prisma.bibleTranslation.findUnique({ where: { abbreviation: 'WEB' } });
  if (!translation) {
    throw new Error('WEB translation not found; import the Bible before populating mentions.');
  }

  // Get all characters
  const characters = await prisma.biblicalCharacter.findMany();
  const characterMap = new Map(characters.map(c => [c.slug, c.id]));

  // Get all verses for WEB
  const verses = await prisma.bibleVerse.findMany({
    where: { translationId: translation.id },
    select: {
      id: true,
      chapterNumber: true,
      verseNumber: true,
      book: { select: { name: true } },
    },
  });

  const verseMap = new Map<string, string>();
  for (const verse of verses) {
    const key = `${verse.book.name}|${verse.chapterNumber}|${verse.verseNumber}`;
    verseMap.set(key, verse.id);
  }

  for (const mention of explicitMentions) {
    const characterId = characterMap.get(mention.characterSlug);
    if (!characterId) throw new Error(`Character not found for mention seed: ${mention.characterSlug}`);

    const verseKey = `${mention.book}|${mention.chapter}|${mention.verse}`;
    const verseId = verseMap.get(verseKey);
    if (!verseId) throw new Error(`Verse not found for mention seed: ${mention.book} ${mention.chapter}:${mention.verse}`);

    const defaultSurfaceForm = mention.characterSlug === '144000'
      ? '144,000'
      : mention.characterSlug.charAt(0).toUpperCase() + mention.characterSlug.slice(1);
    const surfaceForm = mention.surfaceForm || defaultSurfaceForm;
    const existingLegacySurface = surfaceForm !== defaultSurfaceForm
      ? await prisma.characterMention.findUnique({
        where: {
          characterId_verseId_surfaceForm: {
            characterId,
            verseId,
            surfaceForm: defaultSurfaceForm,
          },
        },
      })
      : null;
    if (existingLegacySurface) {
      await prisma.characterMention.update({
        where: { id: existingLegacySurface.id },
        data: { surfaceForm, mentionType: mention.type },
      });
      continue;
    }

    await prisma.characterMention.upsert({
      where: {
        characterId_verseId_surfaceForm: {
          characterId,
          verseId,
          surfaceForm,
        },
      },
      update: { mentionType: mention.type, reviewStatus: 'approved' },
      create: {
        characterId,
        verseId,
        surfaceForm,
        mentionType: mention.type,
        confidence: 1.0,
        extractionMethod: 'manual',
        reviewStatus: 'approved',
      },
    });
  }

  console.log(`✅ Curated character references seeded: ${explicitMentions.length}`);
}

populateMentions()
  .catch((e) => {
    console.error('❌ Population failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });