import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding comprehensive biblical characters (expanded)...');

  const webTranslation = await prisma.bibleTranslation.findUnique({ where: { abbreviation: 'WEB' } });
  if (!webTranslation) {
    throw new Error('WEB translation not found; seed translation metadata before characters.');
  }

  // ============================================
  // COMPREHENSIVE BIBLICAL CHARACTERS (400+)
  // ============================================
  const characters = [
    // ============ GENESIS - PATRIARCHS & EARLY FIGURES ============
    { canonicalName: 'Adam', slug: 'adam', description: 'First man created by God', characterCategory: 'human', biography: 'The first human being created by God in Genesis 1-2. Formed from dust, given breath of life, placed in Eden. Father of Cain, Abel, Seth, and other children. Lived 930 years. His genealogy traced in Genesis 5, 1 Chronicles 1, Luke 3. Paul contrasts Adam with Christ (Romans 5, 1 Corinthians 15).', dataStatus: 'verified' },
    { canonicalName: 'Eve', slug: 'eve', description: 'First woman, wife of Adam', characterCategory: 'human', biography: 'Created from Adam\'s rib as a helper fit for him. Mother of all living. Deceived by serpent, ate forbidden fruit, gave to Adam. Judged with pain in childbirth. Mother of Cain, Abel, Seth, and other children.', dataStatus: 'verified' },
    { canonicalName: 'Cain', slug: 'cain', description: 'Firstborn son of Adam and Eve', characterCategory: 'human', biography: 'Farmer whose offering was rejected. Murdered brother Abel out of jealousy. Cursed to be a wanderer, but given protective mark. Built city of Enoch. Father of Enoch (not the walker with God).', dataStatus: 'verified' },
    { canonicalName: 'Abel', slug: 'abel', description: 'Second son of Adam and Eve', characterCategory: 'human', biography: 'Shepherd whose offering was accepted by God. Murdered by Cain. Jesus called him righteous. Hebrews 11:4 says he still speaks through faith. His blood cried out from ground.', dataStatus: 'verified' },
    { canonicalName: 'Seth', slug: 'seth', description: 'Third son of Adam and Eve', characterCategory: 'human', biography: 'Appointed in place of Abel. Through his line came Noah and eventually Abraham. Genesis 5 traces genealogy from Adam through Seth to Noah. Lived 912 years.', dataStatus: 'verified' },
    { canonicalName: 'Enosh', slug: 'enosh', description: 'Son of Seth', characterCategory: 'human', biography: 'In his days men began to call upon the name of the LORD. Grandson of Seth.', dataStatus: 'verified' },
    { canonicalName: 'Kenan', slug: 'kenan', description: 'Son of Enosh', characterCategory: 'human', biography: 'Great-grandson of Seth. Lived 910 years.', dataStatus: 'verified' },
    { canonicalName: 'Mahalalel', slug: 'mahalalel', description: 'Son of Kenan', characterCategory: 'human', biography: 'Great-great-grandson of Seth. Lived 895 years.', dataStatus: 'verified' },
    { canonicalName: 'Jared', slug: 'jared', description: 'Son of Mahalalel', characterCategory: 'human', biography: 'Father of Enoch. Lived 962 years.', dataStatus: 'verified' },
    { canonicalName: 'Enoch', slug: 'enoch', description: 'Son of Jared, walked with God', characterCategory: 'human', biography: 'Walked with God 300 years and was taken by God without dying (Genesis 5:24). Father of Methuselah. Jude 14-15 quotes his prophecy. Hebrews 11:5 commends his faith.', dataStatus: 'verified' },
    { canonicalName: 'Methuselah', slug: 'methuselah', description: 'Son of Enoch, oldest recorded age', characterCategory: 'human', biography: 'Lived 969 years, longest in the Bible. Grandfather of Noah. Died year of the Flood.', dataStatus: 'verified' },
    { canonicalName: 'Lamech', slug: 'lamech-gen5', description: 'Son of Methuselah, father of Noah', characterCategory: 'human', biography: 'Father of Noah, named him saying he would bring relief from cursed ground. Lived 777 years.', dataStatus: 'verified' },
    { canonicalName: 'Lamech (Cainite)', slug: 'lamech-cainite', description: 'Descendant of Cain, polygamist', characterCategory: 'human', biography: 'Fifth from Cain through Enoch. First polygamist (wives Adah and Zillah). Boasted of killing a man (Genesis 4:23-24). Father of Jabal, Jubal, Tubal-cain, Naamah.', dataStatus: 'verified' },
    { canonicalName: 'Noah', slug: 'noah', description: 'Builder of the ark, saved from the Flood', characterCategory: 'human', biography: 'Righteous man who walked with God. God commanded him to build ark to save family and animals from Flood. After Flood, God established covenant with rainbow sign. Father of Shem, Ham, Japheth. Lived 950 years.', dataStatus: 'verified' },
    { canonicalName: 'Mrs. Noah', slug: 'mrs-noah', description: 'Wife of Noah', characterCategory: 'human', biography: 'Unnamed wife who entered ark with Noah, their three sons, and their wives. Survived Flood.', dataStatus: 'verified' },
    { canonicalName: 'Shem', slug: 'shem', description: 'Son of Noah', characterCategory: 'human', biography: 'Ancestor of Abraham and Semitic peoples. Received blessing from Noah. Father of Elam, Asshur, Arphaxad, Lud, Aram. Lived 600 years.', dataStatus: 'verified' },
    { canonicalName: 'Ham', slug: 'ham', description: 'Son of Noah', characterCategory: 'human', biography: 'Father of Canaan, ancestor of African and Near Eastern peoples. Saw Noah\'s nakedness, told brothers. Canaan cursed by Noah.', dataStatus: 'verified' },
    { canonicalName: 'Japheth', slug: 'japheth', description: 'Son of Noah', characterCategory: 'human', biography: 'Ancestor of European and Asian peoples. Expanded territory, dwelt in tents of Shem. Father of Gomer, Magog, Madai, Javan, Tubal, Meshech, Tiras.', dataStatus: 'verified' },

    // ============ TOWER OF BABEL & PATRIARCHS ============
    { canonicalName: 'Nimrod', slug: 'nimrod', description: 'Mighty hunter, king of Babel', characterCategory: 'human', biography: 'Son of Cush, grandson of Ham. Mighty hunter before the LORD. Founder of Babel, Erech, Accad, Calneh in Shinar. Built Nineveh, Rehoboth-Ir, Calah, Resen in Assyria.', dataStatus: 'verified' },
    { canonicalName: 'Job', slug: 'job', description: 'Righteous man tested by suffering', characterCategory: 'human', biography: 'Blamed for nothing, feared God. Lost children, wealth, health. Debated with friends. God restored double. Lived 140 years after.', dataStatus: 'verified' },
    { canonicalName: 'Job\'s Wife', slug: 'jobs-wife', description: 'Wife of Job', characterCategory: 'human', biography: 'Told Job to curse God and die. Suffered with Job, later blessed with new children.', dataStatus: 'verified' },
    { canonicalName: 'Eliphaz', slug: 'eliphaz', description: 'Friend of Job (Temanite)', characterCategory: 'human', biography: 'First to speak to Job. Argued suffering comes from sin. Rebuked by God.', dataStatus: 'verified' },
    { canonicalName: 'Bildad', slug: 'bildad', description: 'Friend of Job (Shuhite)', characterCategory: 'human', biography: 'Second friend. Argued God is just, Job\'s children sinned.', dataStatus: 'verified' },
    { canonicalName: 'Zophar', slug: 'zophar', description: 'Friend of Job (Naamathite)', characterCategory: 'human', biography: 'Third friend. Argued Job deserves worse.', dataStatus: 'verified' },
    { canonicalName: 'Elihu', slug: 'elihu', description: 'Young friend of Job', characterCategory: 'human', biography: 'Waited to speak. Argued God speaks through suffering. Prepared way for God\'s answer.', dataStatus: 'verified' },

    // ============ ABRAHAM'S FAMILY ============
    { canonicalName: 'Abraham', slug: 'abraham', description: 'Patriarch, father of faith', characterCategory: 'human', biography: 'Called by God from Ur of the Chaldeans. Promised land, descendants, blessing to nations. Believed God, counted righteous. Father of Ishmael (by Hagar) and Isaac (by Sarah). Tested with Isaac on Moriah. Died at 175.', dataStatus: 'verified' },
    { canonicalName: 'Sarah', slug: 'sarah', description: 'Wife of Abraham, mother of Isaac', characterCategory: 'human', biography: 'Originally Sarai. Bore Isaac at 90. Mother of nations. Laughed at promise. Protected by God from Pharaoh and Abimelech. Died at 127, buried in Machpelah.', dataStatus: 'verified' },
    { canonicalName: 'Hagar', slug: 'hagar', description: 'Sarah\'s maidservant, mother of Ishmael', characterCategory: 'human', biography: 'Egyptian servant. Fled from Sarah, met Angel of LORD. Promised Ishmael would be great nation. God heard her affliction.', dataStatus: 'verified' },
    { canonicalName: 'Ishmael', slug: 'ishmael', description: 'Son of Abraham and Hagar', characterCategory: 'human', biography: 'Father of 12 princes. Wild donkey of a man. God heard his cry. Died at 137. Ancestor of Arab peoples.', dataStatus: 'verified' },
    { canonicalName: 'Isaac', slug: 'isaac', description: 'Son of Abraham and Sarah', characterCategory: 'human', biography: 'Child of promise. Bound on Moriah. Married Rebekah. Father of Jacob and Esau. Blessed Jacob. Died at 180.', dataStatus: 'verified' },
    { canonicalName: 'Rebekah', slug: 'rebekah', description: 'Wife of Isaac, mother of Jacob and Esau', characterCategory: 'human', biography: 'Chosen by God\'s providence at well. Favored Jacob. Deceived Isaac for blessing. Sent Jacob to Laban. Died, buried in Machpelah.', dataStatus: 'verified' },
    { canonicalName: 'Jacob', slug: 'jacob', description: 'Son of Isaac, father of 12 tribes', characterCategory: 'human', biography: 'Supplanted Esau for birthright and blessing. Fled to Laban, married Leah and Rachel. Wrestled with God, renamed Israel. Father of 12 sons and Dinah. Died in Egypt at 147.', dataStatus: 'verified' },
    { canonicalName: 'Esau', slug: 'esau', description: 'Twin brother of Jacob', characterCategory: 'human', biography: 'Sold birthright for stew. Lost blessing to Jacob. Married Hittite women. Father of Edomites. Reconciled with Jacob. Died in Seir.', dataStatus: 'verified' },
    { canonicalName: 'Leah', slug: 'leah', description: 'First wife of Jacob', characterCategory: 'human', biography: 'Unloved but fruitful. Mother of Reuben, Simeon, Levi, Judah, Issachar, Zebulun, Dinah. Died in Canaan, buried in Machpelah.', dataStatus: 'verified' },
    { canonicalName: 'Rachel', slug: 'rachel', description: 'Beloved wife of Jacob', characterCategory: 'human', biography: 'Barren then mother of Joseph and Benjamin. Died giving birth to Benjamin near Bethlehem. Buried at Rachel\'s Tomb.', dataStatus: 'verified' },
    { canonicalName: 'Bilhah', slug: 'bilhah', description: 'Rachel\'s maidservant', characterCategory: 'human', biography: 'Mother of Dan and Naphtali. Given to Jacob by Rachel.', dataStatus: 'verified' },
    { canonicalName: 'Zilpah', slug: 'zilpah', description: 'Leah\'s maidservant', characterCategory: 'human', biography: 'Mother of Gad and Asher. Given to Jacob by Leah.', dataStatus: 'verified' },

    // ============ 12 SONS OF JACOB ============
    { canonicalName: 'Reuben', slug: 'reuben', description: 'Firstborn of Jacob and Leah', characterCategory: 'human', biography: 'Lost birthright by sleeping with Bilhah. Tried to save Joseph. Tribe settled east of Jordan.', dataStatus: 'verified' },
    { canonicalName: 'Simeon', slug: 'simeon', description: 'Second son of Jacob and Leah', characterCategory: 'human', biography: 'Avenged Dinah with Levi at Shechem. Imprisoned in Egypt by Joseph. Tribe scattered in Israel.', dataStatus: 'verified' },
    { canonicalName: 'Levi', slug: 'levi', description: 'Third son of Jacob and Leah', characterCategory: 'human', biography: 'Father of priestly tribe. Avenged Dinah. No land inheritance. Father of Kohath, Gershon, Merari.', dataStatus: 'verified' },
    { canonicalName: 'Judah', slug: 'judah', description: 'Fourth son of Jacob and Leah', characterCategory: 'human', biography: 'Proposed selling Joseph. Offered himself for Benjamin. Ancestor of David and Jesus. Tamar bore Perez and Zerah.', dataStatus: 'verified' },
    { canonicalName: 'Dan', slug: 'dan', description: 'Son of Jacob and Bilhah', characterCategory: 'human', biography: 'First son of Bilhah. Tribe settled in north, later migrated. Idolatry at Dan.', dataStatus: 'verified' },
    { canonicalName: 'Naphtali', slug: 'naphtali', description: 'Second son of Jacob and Bilhah', characterCategory: 'human', biography: 'Tribe settled in Galilee. Deborah and Barak from Naphtali.', dataStatus: 'verified' },
    { canonicalName: 'Gad', slug: 'gad', description: 'Son of Jacob and Zilpah', characterCategory: 'human', biography: 'Tribe settled east of Jordan. Warrior tribe.', dataStatus: 'verified' },
    { canonicalName: 'Asher', slug: 'asher', description: 'Second son of Jacob and Zilpah', characterCategory: 'human', biography: 'Tribe known for prosperity and oil. Anna the prophetess from Asher.', dataStatus: 'verified' },
    { canonicalName: 'Issachar', slug: 'issachar', description: 'Fifth son of Jacob and Leah', characterCategory: 'human', biography: 'Tribe known for understanding the times. Labored under tribute.', dataStatus: 'verified' },
    { canonicalName: 'Zebulun', slug: 'zebulun', description: 'Sixth son of Jacob and Leah', characterCategory: 'human', biography: 'Tribe settled by the sea. Partner with Issachar.', dataStatus: 'verified' },
    { canonicalName: 'Joseph', slug: 'joseph', description: 'Son of Jacob and Rachel', characterCategory: 'human', biography: 'Favored son, sold by brothers. Rose to power in Egypt. Saved family from famine. Forgave brothers. Died at 110.', dataStatus: 'verified' },
    { canonicalName: 'Benjamin', slug: 'benjamin', description: 'Youngest son of Jacob and Rachel', characterCategory: 'human', biography: 'Born at Rachel\'s death. Tribe nearly destroyed in Gibeah war. Paul from Benjamin.', dataStatus: 'verified' },

    // ============ JOSEPH'S FAMILY ============
    { canonicalName: 'Asenath', slug: 'asenath', description: 'Wife of Joseph', characterCategory: 'human', biography: 'Egyptian priest\'s daughter. Mother of Ephraim and Manasseh.', dataStatus: 'verified' },
    { canonicalName: 'Ephraim', slug: 'ephraim', description: 'Younger son of Joseph', characterCategory: 'human', biography: 'Received greater blessing from Jacob. Tribe became leading northern tribe.', dataStatus: 'verified' },
    { canonicalName: 'Manasseh', slug: 'manasseh', description: 'Older son of Joseph', characterCategory: 'human', biography: 'Firstborn of Joseph. Tribe split east/west of Jordan.', dataStatus: 'verified' },

    // ============ EXODUS & WILDERNESS ============
    { canonicalName: 'Moses', slug: 'moses', description: 'Prophet, lawgiver, deliverer', characterCategory: 'human', biography: 'Born to Hebrew parents, raised in Pharaoh\'s household. Fled to Midian, called at burning bush. Led Exodus, parted Red Sea, received Law at Sinai. Guided Israel 40 years. Died on Mount Nebo.', dataStatus: 'verified' },
    { canonicalName: 'Aaron', slug: 'aaron', description: 'Brother of Moses, first high priest', characterCategory: 'human', biography: 'Spokesman for Moses. Made golden calf. Established priesthood. Died on Mount Hor. Father of Nadab, Abihu, Eleazar, Ithamar.', dataStatus: 'verified' },
    { canonicalName: 'Elisheba', slug: 'elisheba', description: 'Wife of Aaron, mother of Nadab, Abihu, Eleazar, Ithamar', characterCategory: 'human', biography: 'Daughter of Amminadab, sister of Nahshon. Wife of Aaron. Mother of four sons who served as priests (Exodus 6:23).', dataStatus: 'verified' },
    { canonicalName: 'Abihu', slug: 'abihu', description: 'Second son of Aaron, died offering strange fire', characterCategory: 'human', biography: 'Son of Aaron and Elisheba. Died with Nadab for offering unauthorized fire before the LORD (Leviticus 10:1-2). Had no children.', dataStatus: 'verified' },
    { canonicalName: 'Ithamar', slug: 'ithamar', description: 'Youngest son of Aaron, priest', characterCategory: 'human', biography: 'Son of Aaron and Elisheba. Served as priest. Ancestor of Eli\'s priestly line. Oversaw Levite duties (Numbers 4:28).', dataStatus: 'verified' },
    { canonicalName: 'Miriam', slug: 'miriam', description: 'Sister of Moses and Aaron', characterCategory: 'human', biography: 'Prophetess. Led women in song after Red Sea. Struck with leprosy for opposing Moses. Died at Kadesh.', dataStatus: 'verified' },
    { canonicalName: 'Jochebed', slug: 'jochebed', description: 'Mother of Moses, Aaron, Miriam', characterCategory: 'human', biography: 'Hid Moses in basket. Hired as his nurse by Pharaoh\'s daughter. Levite, wife of Amram.', dataStatus: 'verified' },
    { canonicalName: 'Amram', slug: 'amram', description: 'Father of Moses, Aaron, Miriam', characterCategory: 'human', biography: 'Levite, husband of Jochebed. Lived 137 years.', dataStatus: 'verified' },
    { canonicalName: 'Joshua', slug: 'joshua', description: 'Successor to Moses, conquered Canaan', characterCategory: 'human', biography: 'Faithful spy with Caleb. Led conquest of Promised Land. Sun stood still at Gibeon. Divided land. Died at 110.', dataStatus: 'verified' },
    { canonicalName: 'Caleb', slug: 'caleb', description: 'Faithful spy with Joshua', characterCategory: 'human', biography: 'Wholly followed the LORD. Received Hebron as inheritance. Drove out Anakim at 85.', dataStatus: 'verified' },
    { canonicalName: 'Phinehas', slug: 'phinehas', description: 'Grandson of Aaron, zealous priest', characterCategory: 'human', biography: 'Stopped plague by executing Zimri and Cozbi. Granted covenant of peace. High priest.', dataStatus: 'verified' },
    { canonicalName: 'Eleazar', slug: 'eleazar', description: 'Son of Aaron, second high priest', characterCategory: 'human', biography: 'Succeeded Aaron. Divided land among tribes. Father of Phinehas.', dataStatus: 'verified' },
    { canonicalName: 'Balaam', slug: 'balaam', description: 'Prophet hired to curse Israel', characterCategory: 'human', biography: 'Donkey spoke to him. Blessed Israel instead. Later killed in battle. Jude warns of his error.', dataStatus: 'verified' },
    { canonicalName: 'Balak', slug: 'balak', description: 'King of Moab who hired Balaam', characterCategory: 'human', biography: 'Feared Israel. Sought to curse them through Balaam. Defeated by Israel.', dataStatus: 'verified' },
    { canonicalName: 'Korah', slug: 'korah', description: 'Levite who rebelled against Moses', characterCategory: 'human', biography: 'Led 250 men against Moses and Aaron. Swallowed by earth. Fire consumed 250 men. Sons survived.', dataStatus: 'verified' },
    { canonicalName: 'Dathan', slug: 'dathan', description: 'Rebelled with Korah', characterCategory: 'human', biography: 'Reubenite who opposed Moses. Swallowed with family.', dataStatus: 'verified' },
    { canonicalName: 'Abiram', slug: 'abiram', description: 'Rebelled with Korah', characterCategory: 'human', biography: 'Reubenite, brother of Dathan. Swallowed with family.', dataStatus: 'verified' },
    { canonicalName: 'On', slug: 'on', description: 'Rebelled with Korah', characterCategory: 'human', biography: 'Reubenite who joined Korah. Name dropped later, may have withdrawn.', dataStatus: 'verified' },

    // ============ JUDGES ============
    { canonicalName: 'Othniel', slug: 'othniel', description: 'First judge of Israel', characterCategory: 'human', biography: 'Nephew of Caleb. Delivered Israel from Mesopotamians. Judged 40 years.', dataStatus: 'verified' },
    { canonicalName: 'Ehud', slug: 'ehud', description: 'Left-handed judge', characterCategory: 'human', biography: 'Assassinated Eglon with hidden dagger. Delivered Israel from Moab. 80 years peace.', dataStatus: 'verified' },
    { canonicalName: 'Shamgar', slug: 'shamgar', description: 'Judge who struck Philistines', characterCategory: 'human', biography: 'Struck 600 Philistines with oxgoad. Son of Anath.', dataStatus: 'verified' },
    { canonicalName: 'Deborah', slug: 'deborah', description: 'Prophetess and judge', characterCategory: 'human', biography: 'Led Israel with Barak. Defeated Sisera. Song of Deborah (Judges 5). Judged under palm tree.', dataStatus: 'verified' },
    { canonicalName: 'Barak', slug: 'barak', description: 'Commander under Deborah', characterCategory: 'human', biography: 'Hesitated without Deborah. Defeated Canaanite army at Kishon. 40 years peace.', dataStatus: 'verified' },
    { canonicalName: 'Jael', slug: 'jael', description: 'Killed Sisera with tent peg', characterCategory: 'human', biography: 'Wife of Heber the Kenite. Fulfilled Deborah\'s prophecy. Blessed among women.', dataStatus: 'verified' },
    { canonicalName: 'Gideon', slug: 'gideon', description: 'Judge who defeated Midianites', characterCategory: 'human', biography: 'Called by Angel. 300 men defeated vast army. Refused kingship. Made ephod, snare to family.', dataStatus: 'verified' },
    { canonicalName: 'Abimelech', slug: 'abimelech-judge', description: 'Son of Gideon, made himself king', characterCategory: 'human', biography: 'Killed 70 brothers on one stone. Destroyed by woman at Thebez. 3 years rule.', dataStatus: 'verified' },
    { canonicalName: 'Tola', slug: 'tola', description: 'Judge of Israel', characterCategory: 'human', biography: 'Judged Israel 23 years at Shamir in Ephraim.', dataStatus: 'verified' },
    { canonicalName: 'Jair', slug: 'jair', description: 'Judge with 30 sons', characterCategory: 'human', biography: 'Had 30 sons on 30 donkeys, 30 cities in Gilead. Judged 22 years.', dataStatus: 'verified' },
    { canonicalName: 'Jephthah', slug: 'jephthah', description: 'Judge who defeated Ammonites', characterCategory: 'human', biography: 'Rash vow cost daughter\'s life. Defeated Ephraimites at Shibboleth.', dataStatus: 'verified' },
    { canonicalName: 'Ibzan', slug: 'ibzan', description: 'Judge with 30 sons/daughters', characterCategory: 'human', biography: 'Judged 7 years. Married all children outside clan.', dataStatus: 'verified' },
    { canonicalName: 'Elon', slug: 'elon', description: 'Zebulunite judge', characterCategory: 'human', biography: 'Judged Israel 10 years.', dataStatus: 'verified' },
    { canonicalName: 'Abdon', slug: 'abdon', description: 'Ephraimite judge', characterCategory: 'human', biography: 'Had 40 sons and 30 grandsons on donkeys. Judged 8 years.', dataStatus: 'verified' },
    { canonicalName: 'Samson', slug: 'samson', description: 'Nazirite judge of great strength', characterCategory: 'human', biography: 'Born to Manoah. Vow from birth. Defeated Philistines. Betrayed by Delilah. Destroyed temple at death.', dataStatus: 'verified' },
    { canonicalName: 'Manoah', slug: 'manoah', description: 'Father of Samson', characterCategory: 'human', biography: 'Danite. Angel appeared to wife. Offered sacrifice.', dataStatus: 'verified' },
    { canonicalName: 'Delilah', slug: 'delilah', description: 'Philistine woman who betrayed Samson', characterCategory: 'human', biography: 'Bribed by Philistine lords. Cut Samson\'s hair. He died destroying temple.', dataStatus: 'verified' },
    { canonicalName: 'Eli', slug: 'eli', description: 'High priest who raised Samuel', characterCategory: 'human', biography: 'Failed to restrain his sons Hophni and Phinehas. Died after ark captured. 98 years old.', dataStatus: 'verified' },
    { canonicalName: 'Hophni', slug: 'hophni', description: 'Wicked son of Eli', characterCategory: 'human', biography: 'Priest who abused sacrifices. Died in battle with Philistines.', dataStatus: 'verified' },
    { canonicalName: 'Phinehas (Eli\'s son)', slug: 'phinehas-eli', description: 'Wicked son of Eli', characterCategory: 'human', biography: 'Abused sacrifices. Died in battle with Philistines.', dataStatus: 'verified' },
    { canonicalName: 'Samuel', slug: 'samuel', description: 'Last judge, first major prophet', characterCategory: 'human', biography: 'Dedicated by Hannah. Heard God\'s voice as boy. Anointed Saul and David. Judged all his life. Died, all Israel mourned.', dataStatus: 'verified' },
    { canonicalName: 'Hannah', slug: 'hannah', description: 'Mother of Samuel', characterCategory: 'human', biography: 'Barren, prayed for son. Dedicated him to God. Song of Hannah (1 Samuel 2). Bore 5 more children.', dataStatus: 'verified' },
    { canonicalName: 'Elkanah', slug: 'elkanah', description: 'Husband of Hannah', characterCategory: 'human', biography: 'Levite from Ephraim. Had two wives. Went yearly to Shiloh.', dataStatus: 'verified' },
    { canonicalName: 'Peninnah', slug: 'peninnah', description: 'Elkanah\'s other wife', characterCategory: 'human', biography: 'Had children. Provoked Hannah because she was barren.', dataStatus: 'verified' },

    // ============ UNITED MONARCHY ============
    { canonicalName: 'Saul', slug: 'saul', description: 'First king of Israel', characterCategory: 'human', biography: 'Anointed by Samuel. Tall, handsome. Rejected by God for disobedience. Pursued David. Died at Gilboa with sons.', dataStatus: 'verified' },
    { canonicalName: 'Jonathan', slug: 'jonathan', description: 'Son of Saul, friend of David', characterCategory: 'human', biography: 'Covenant friendship with David. Defeated Philistines at Michmash. Died with father at Gilboa. Mephibosheth his son.', dataStatus: 'verified' },
    { canonicalName: 'Michal', slug: 'michal', description: 'Saul\'s daughter, David\'s wife', characterCategory: 'human', biography: 'Helped David escape. Given to Paltiel. Restored to David. Despised David\'s dancing. No children.', dataStatus: 'verified' },
    { canonicalName: 'David', slug: 'david', description: 'King of Israel, psalmist', characterCategory: 'human', biography: 'Shepherd boy anointed by Samuel. Defeated Goliath. Served Saul, became king. Established Jerusalem. Davidic covenant. Sinned with Bathsheba. Wrote many psalms. Ancestor of Jesus.', dataStatus: 'verified' },
    { canonicalName: 'Abigail', slug: 'abigail', description: 'Wise wife of Nabal, became David\'s wife', characterCategory: 'human', biography: 'Prevented David from bloodguilt. Became wife after Nabal\'s death. Mother of Chileab.', dataStatus: 'verified' },
    { canonicalName: 'Nabal', slug: 'nabal', description: 'Wealthy Calebite, first husband of Abigail', characterCategory: 'human', biography: 'Wealthy man of Maon, descendant of Caleb. Harsh and evil in his dealings. Refused to help David\'s men. Abigail intervened. Struck by God and died after 10 days (1 Samuel 25).', dataStatus: 'verified' },
    { canonicalName: 'Bathsheba', slug: 'bathsheba', description: 'Wife of Uriah, then David', characterCategory: 'human', biography: 'Adultery with David. Mother of Solomon. Interceded for his succession. Queen mother.', dataStatus: 'verified' },
    { canonicalName: 'Joab', slug: 'joab', description: 'Commander of David\'s army', characterCategory: 'human', biography: 'Ruthless but loyal. Killed Abner, Amasa. Supported Adonijah. Executed by Solomon.', dataStatus: 'verified' },
    { canonicalName: 'Absalom', slug: 'absalom', description: 'Son of David who rebelled', characterCategory: 'human', biography: 'Handsome, charismatic. Killed Amnon. Rebelled, entered Jerusalem. Killed by Joab in oak tree.', dataStatus: 'verified' },
    { canonicalName: 'Chileab (Daniel)', slug: 'chileab', description: 'Son of David and Abigail', characterCategory: 'human', biography: 'Also called Daniel (1 Chronicles 3:1). Second son of David, born to Abigail after she became David\'s wife. Little else is recorded of him.', dataStatus: 'verified' },
    { canonicalName: 'Amnon', slug: 'amnon', description: 'David\'s firstborn, raped Tamar', characterCategory: 'human', biography: 'Obsessed with Tamar. Raped her. Killed by Absalom two years later.', dataStatus: 'verified' },
    { canonicalName: 'Tamar', slug: 'tamar-david', description: 'Daughter of David, raped by Amnon', characterCategory: 'human', biography: 'Desolate in Absalom\'s house. Absalom avenged her by killing Amnon.', dataStatus: 'verified' },
    { canonicalName: 'Nathan', slug: 'nathan', description: 'Prophet who confronted David', characterCategory: 'human', biography: 'Rebuked David over Bathsheba (parable of ewe lamb). Anointed Solomon. Wrote history.', dataStatus: 'verified' },
    { canonicalName: 'Solomon', slug: 'solomon', description: 'Son of David and Bathsheba', characterCategory: 'human', biography: 'Wisest king. Built Temple. Wrote Proverbs, Ecclesiastes, Song of Solomon. 700 wives, 300 concubines. Heart turned away.', dataStatus: 'verified' },
    { canonicalName: 'Rehoboam', slug: 'reheoboam', description: 'Son of Solomon, lost 10 tribes', characterCategory: 'human', biography: 'Harshness caused division. Reigned over Judah 17 years. Fortified cities. Shishak invaded.', dataStatus: 'verified' },
    { canonicalName: 'Jeroboam', slug: 'jeroboam', description: 'First king of northern Israel', characterCategory: 'human', biography: 'Made golden calves at Bethel and Dan. Led Israel into sin. Hand withered, restored. 22 years.', dataStatus: 'verified' },
    { canonicalName: 'Nadab (son of Aaron)', slug: 'nadab-aaron', description: 'Eldest son of Aaron, priest who died offering strange fire', characterCategory: 'human', biography: 'Eldest son of Aaron and Elisheba. Served as priest. Died with Abihu for offering unauthorized fire before the LORD (Leviticus 10:1-2). Had no children.', dataStatus: 'verified' },
    { canonicalName: 'Nadab (son of Jeroboam)', slug: 'nadab-jeroboam', description: 'Son of Jeroboam, king of Israel', characterCategory: 'human', biography: 'Son of Jeroboam I. Became king of Israel, walked in father\'s sin. Killed by Baasha at Gibbethon after 2 years (1 Kings 15:25-27).', dataStatus: 'verified' },
    { canonicalName: 'Baasha', slug: 'baasha', description: 'Killed Nadab, became king', characterCategory: 'human', biography: 'Destroyed house of Jeroboam. War with Asa. 24 years.', dataStatus: 'verified' },
    { canonicalName: 'Elah', slug: 'elah', description: 'Son of Baasha', characterCategory: 'human', biography: 'Drunkard. Killed by Zimri. 2 years.', dataStatus: 'verified' },
    { canonicalName: 'Zimri', slug: 'zimri', description: 'Killed Elah, reigned 7 days', characterCategory: 'human', biography: 'Burned palace over himself. Suicide.', dataStatus: 'verified' },
    { canonicalName: 'Omri', slug: 'omri', description: 'Father of Ahab, built Samaria', characterCategory: 'human', biography: 'Commander, made king. Bought Samaria. Worse than predecessors. 12 years.', dataStatus: 'verified' },
    { canonicalName: 'Ahab', slug: 'ahab', description: 'Most wicked king of Israel', characterCategory: 'human', biography: 'Married Jezebel. Built Baal altar. Elijah confronted him. Killed at Ramoth-gilead. Dogs licked blood.', dataStatus: 'verified' },
    { canonicalName: 'Jezebel', slug: 'jezebel', description: 'Wife of Ahab, promoter of Baal', characterCategory: 'human', biography: 'Sidonian princess. Killed LORD\'s prophets. Threatened Elijah. Thrown from window, eaten by dogs.', dataStatus: 'verified' },
    { canonicalName: 'Elijah', slug: 'elijah', description: 'Prophet who defeated Baal prophets', characterCategory: 'human', biography: 'Called fire from heaven on Carmel. Fled from Jezebel. Fed by ravens. Raised widow\'s son. Taken up in whirlwind.', dataStatus: 'verified' },
    { canonicalName: 'Elisha', slug: 'elisha', description: 'Successor to Elijah', characterCategory: 'human', biography: 'Double portion of Elijah\'s spirit. Many miracles: oil, Shunammite\'s son, Naaman, floating axe. Died, bones revived man.', dataStatus: 'verified' },
    { canonicalName: 'Obadiah (Ahab\'s steward)', slug: 'obadiah-steward', description: 'Hid 100 prophets from Jezebel', characterCategory: 'human', biography: 'Feared LORD greatly. Fed prophets in caves. Met Elijah.', dataStatus: 'verified' },
    { canonicalName: 'Jehu', slug: 'jehu', description: 'King who destroyed Ahab\'s house', characterCategory: 'human', biography: 'Anointed by Elisha\'s servant. Killed Joram, Ahaziah, Jezebel. Destroyed Baal worship. 28 years.', dataStatus: 'verified' },
    { canonicalName: 'Jehoash (Joash)', slug: 'joash', description: 'King of Judah, repaired Temple', characterCategory: 'human', biography: 'Hidden from Athaliah. Crowned at 7. Repaired Temple. Turned to idols after Jehoiada died. Killed by servants.', dataStatus: 'verified' },
    { canonicalName: 'Amaziah', slug: 'amazia', description: 'King of Judah', characterCategory: 'human', biography: 'Avenged father. Defeated Edom. Challenged Israel, defeated. Fled to Lachish, killed.', dataStatus: 'verified' },
    { canonicalName: 'Uzziah (Azariah)', slug: 'uzziah', description: 'King of Judah, leper', characterCategory: 'human', biography: 'Prospered while seeking God. Entered Temple to burn incense. Struck with leprosy. Isaiah saw LORD in year he died.', dataStatus: 'verified' },
    { canonicalName: 'Jotham', slug: 'jotham', description: 'Son of Uzziah', characterCategory: 'human', biography: 'Did right. Built upper gate of Temple. 16 years.', dataStatus: 'verified' },
    { canonicalName: 'Ahaz', slug: 'ahaz', description: 'Wicked king of Judah', characterCategory: 'human', biography: 'Made idols, sacrificed son. Stripped Temple for Assyria. Refused sign. 16 years.', dataStatus: 'verified' },
    { canonicalName: 'Hezekiah', slug: 'hezekiah', description: 'King who trusted God', characterCategory: 'human', biography: 'Removed high places. Sennacherib besieged Jerusalem. God sent angel, killed 185,000. Life extended 15 years. Showed Babylonian envoys treasure.', dataStatus: 'verified' },
    { canonicalName: 'Manasseh', slug: 'manasseh-king', description: 'Most wicked king, then repented', characterCategory: 'human', biography: 'Built high places, sacrificed sons. Captured by Assyria. Humbled, prayed, restored. Removed idols. 55 years.', dataStatus: 'verified' },
    { canonicalName: 'Amon', slug: 'amon', description: 'Son of Manasseh', characterCategory: 'human', biography: 'Walked in father\'s evil ways. Killed by servants. 2 years.', dataStatus: 'verified' },
    { canonicalName: 'Josiah', slug: 'josiah', description: 'Last good king of Judah', characterCategory: 'human', biography: 'Began seeking God at 8. Found Law. Reformed Judah. Killed at Megiddo by Neco. 31 years.', dataStatus: 'verified' },
    { canonicalName: 'Jehoahaz', slug: 'jehoahaz', description: 'Son of Josiah', characterCategory: 'human', biography: 'Deposed by Pharaoh Neco. Taken to Egypt. 3 months.', dataStatus: 'verified' },
    { canonicalName: 'Jehoiakim', slug: 'jehoiakim', description: 'Son of Josiah', characterCategory: 'human', biography: 'Burned Jeremiah\'s scroll. Served Babylon, then rebelled. Died, burial of donkey.', dataStatus: 'verified' },
    { canonicalName: 'Jehoiachin', slug: 'jehoiachin', description: 'Son of Jehoiakim', characterCategory: 'human', biography: 'Surrendered to Nebuchadnezzar. 37 years prison. Released by Evil-merodach.', dataStatus: 'verified' },
    { canonicalName: 'Zedekiah', slug: 'zedekiah', description: 'Last king of Judah', characterCategory: 'human', biography: 'Rebelled against Babylon. Jerusalem destroyed. Sons killed, eyes put out. Taken to Babylon.', dataStatus: 'verified' },

    // ============ MAJOR PROPHETS ============
    { canonicalName: 'Isaiah', slug: 'isaiah', description: 'Major prophet of Judah', characterCategory: 'human', biography: 'Saw LORD high and lifted up. Prophesied virgin birth, suffering servant. Martyrdom tradition sawn in two. Ministry under Uzziah to Hezekiah.', dataStatus: 'verified' },
    { canonicalName: 'Jeremiah', slug: 'jeremiah', description: 'Weeping prophet of Judah\'s fall', characterCategory: 'human', biography: 'Called from womb. Predicted 70-year exile. Persecuted, imprisoned. Wrote Lamentations. Forced to Egypt.', dataStatus: 'verified' },
    { canonicalName: 'Baruch', slug: 'baruch', description: 'Scribe of Jeremiah', characterCategory: 'human', biography: 'Wrote Jeremiah\'s prophecies. Read in Temple. Fled to Egypt with Jeremiah.', dataStatus: 'verified' },
    { canonicalName: 'Ezekiel', slug: 'ezekiel', description: 'Priest-prophet in Babylon', characterCategory: 'human', biography: 'Valley of dry bones. New temple vision. Acted out sieges. Wife died, forbidden to mourn. New heart, new spirit.', dataStatus: 'verified' },
    { canonicalName: 'Daniel', slug: 'daniel', description: 'Statesman-prophet in Babylon', characterCategory: 'human', biography: 'Refused king\'s food. Interpreted dreams. Survived lions\' den. 70 weeks prophecy. Vision of Son of Man.', dataStatus: 'verified' },
    { canonicalName: 'Shadrach', slug: 'shadrach', description: 'Friend of Daniel, fiery furnace', characterCategory: 'human', biography: 'Hebrew name Hananiah. Refused idol worship. Walked in fire with fourth man. Promoted.', dataStatus: 'verified' },
    { canonicalName: 'Meshach', slug: 'meshach', description: 'Friend of Daniel, fiery furnace', characterCategory: 'human', biography: 'Hebrew name Mishael. Refused idol worship.', dataStatus: 'verified' },
    { canonicalName: 'Abednego', slug: 'abednego', description: 'Friend of Daniel, fiery furnace', characterCategory: 'human', biography: 'Hebrew name Azariah. Refused idol worship.', dataStatus: 'verified' },
    { canonicalName: 'Nebuchadnezzar', slug: 'nebuchadnezzar', description: 'King of Babylon', characterCategory: 'human', biography: 'Dream of statue, humbled like beast. Acknowledged Most High. Restored after 7 years.', dataStatus: 'verified' },
    { canonicalName: 'Belshazzar', slug: 'belshazzar', description: 'Last king of Babylon', characterCategory: 'human', biography: 'Handwriting on wall. Weighed, found wanting. Killed that night. Daniel interpreted.', dataStatus: 'verified' },
    { canonicalName: 'Darius the Mede', slug: 'darius-mede', description: 'Received kingdom after Babylon fell', characterCategory: 'human', biography: 'Threw Daniel to lions. Fasted, rejoiced at deliverance. Decreed fear of Daniel\'s God.', dataStatus: 'verified' },
    { canonicalName: 'Cyrus the Great', slug: 'cyrus', description: 'Persian king who freed Jews', characterCategory: 'human', biography: 'Anointed by Isaiah. Decreed return to Jerusalem. Returned Temple vessels. 2 Chronicles 36, Ezra 1.', dataStatus: 'verified' },

    // ============ MINOR PROPHETS ============
    { canonicalName: 'Hosea', slug: 'hosea', description: 'Prophet commanded to marry harlot', characterCategory: 'human', biography: 'Gomer\'s unfaithfulness pictured Israel\'s. Children named Jezreel, Lo-ruhamah, Lo-ammi. Love that will not let go.', dataStatus: 'verified' },
    { canonicalName: 'Gomer', slug: 'gomer', description: 'Wife of Hosea', characterCategory: 'human', biography: 'Unfaithful wife symbolizing Israel. Children bore prophetic names.', dataStatus: 'verified' },
    { canonicalName: 'Joel', slug: 'joel', description: 'Prophet of the Day of the LORD', characterCategory: 'human', biography: 'Locust plague as judgment. Pour out Spirit on all flesh. Quoted at Pentecost.', dataStatus: 'verified' },
    { canonicalName: 'Amos', slug: 'amos', description: 'Shepherd prophet from Tekoa', characterCategory: 'human', biography: 'Called to Israel. Denounced social injustice. Plumb line vision. Not a prophet\'s son.', dataStatus: 'verified' },
    { canonicalName: 'Obadiah', slug: 'obadiah', description: 'Prophet of Edom\'s doom', characterCategory: 'human', biography: 'Shortest OT book. Edom\'s pride, violence against Jacob. Day of LORD near.', dataStatus: 'verified' },
    { canonicalName: 'Jonah', slug: 'jonah', description: 'Prophet swallowed by great fish', characterCategory: 'human', biography: 'Fled to Tarshish. Storm, cast overboard, swallowed 3 days. Preached to Nineveh, they repented. Angry at God\'s mercy.', dataStatus: 'verified' },
    { canonicalName: 'Micah', slug: 'micah', description: 'Prophet from Moresheth', characterCategory: 'human', biography: 'Bethlehem as Messiah\'s birthplace. Do justice, love mercy, walk humbly. Judgment on Samaria and Jerusalem.', dataStatus: 'verified' },
    { canonicalName: 'Nahum', slug: 'nahum', description: 'Prophet against Nineveh', characterCategory: 'human', biography: 'LORD is slow to anger, great in power. Nineveh\'s fall certain. Nahum means comfort.', dataStatus: 'verified' },
    { canonicalName: 'Habakkuk', slug: 'habakkuk', description: 'Prophet who questioned God', characterCategory: 'human', biography: 'Why do wicked prosper? The just shall live by faith. Joy in God despite circumstances.', dataStatus: 'verified' },
    { canonicalName: 'Zephaniah', slug: 'zephaniah', description: 'Prophet of the Day of the LORD', characterCategory: 'human', biography: 'Prophesied during Josiah\'s reign. Seek righteousness, humility. Remnant purified.', dataStatus: 'verified' },
    { canonicalName: 'Haggai', slug: 'haggai', description: 'Prophet urging temple rebuilding', characterCategory: 'human', biography: 'Consider your ways. Glory of latter house greater. Zerubbabel as signet ring.', dataStatus: 'verified' },
    { canonicalName: 'Zechariah', slug: 'zechariah-prophet', description: 'Prophet of Messiah\'s coming', characterCategory: 'human', biography: 'Branch, humble king on donkey. Pierced one. Fountain for cleansing. 8 night visions.', dataStatus: 'verified' },
    { canonicalName: 'Malachi', slug: 'malachi', description: 'Last OT prophet', characterCategory: 'human', biography: 'I have loved you. Priests despise name. Robbing God. Elijah to come before great day.', dataStatus: 'verified' },

    // ============ POST-EXILIC ============
    { canonicalName: 'Ezra', slug: 'ezra', description: 'Scribe who led return', characterCategory: 'human', biography: 'Set heart to study Law. Taught Israel. Reformed mixed marriages. Wrote Chronicles, Ezra, Nehemiah.', dataStatus: 'verified' },
    { canonicalName: 'Nehemiah', slug: 'nehemiah', description: 'Cupbearer who rebuilt walls', characterCategory: 'human', biography: 'Prayed, built in 52 days. Opposed by Sanballat, Tobiah. Reformed Sabbath, tithes, mixed marriages.', dataStatus: 'verified' },
    { canonicalName: 'Esther', slug: 'esther', description: 'Queen who saved her people', characterCategory: 'human', biography: 'Risked life before king. Haman\'s plot foiled. Purim instituted. Hadassah her Hebrew name.', dataStatus: 'verified' },
    { canonicalName: 'Mordecai', slug: 'mordecai', description: 'Esther\'s cousin, saved king', characterCategory: 'human', biography: 'Refused to bow to Haman. Honored by king. Second to king, sought good of Jews.', dataStatus: 'verified' },
    { canonicalName: 'Haman', slug: 'haman', description: 'Enemy of the Jews', characterCategory: 'human', biography: 'Agagite. Plotted genocide. Hanged on own gallows. Sons killed.', dataStatus: 'verified' },
    { canonicalName: 'Vashti', slug: 'vashti', description: 'Queen deposed by Xerxes', characterCategory: 'human', biography: 'Refused to display beauty. Deposed. Esther chosen.', dataStatus: 'verified' },
    { canonicalName: 'Zerubbabel', slug: 'zerubbabel', description: 'Governor who rebuilt temple', characterCategory: 'human', biography: 'Grandson of Jehoiachin. Signet ring. Encouraged by Haggai, Zechariah. In Messiah\'s genealogy.', dataStatus: 'verified' },
    { canonicalName: 'Jeshua (High Priest)', slug: 'jeshua', description: 'High priest with Zerubbabel', characterCategory: 'human', biography: 'Encouraged by Haggai and Zechariah. Cleansed priesthood.', dataStatus: 'verified' },
    { canonicalName: 'Sanballat', slug: 'sanballat', description: 'Enemy of Nehemiah', characterCategory: 'human', biography: 'Horonite. Mocked builders. Hired prophets to frighten.', dataStatus: 'verified' },
    { canonicalName: 'Tobiah', slug: 'tobiah', description: 'Ammonite enemy of Nehemiah', characterCategory: 'human', biography: 'Allied with Sanballat. Given chamber in Temple. Expelled by Nehemiah.', dataStatus: 'verified' },

    // ============ MACCABEES ============
    { canonicalName: 'Mattathias', slug: 'mattathias', description: 'Priest who started revolt', characterCategory: 'human', biography: 'Refused pagan sacrifice. Killed apostate Jew. Fled to wilderness. Died, blessed sons.', dataStatus: 'verified' },
    { canonicalName: 'Judas Maccabeus', slug: 'judas-maccabeus', description: 'Leader of Maccabean revolt', characterCategory: 'human', biography: 'Hammer. Defeated Seleucids. Cleansed Temple. Hanukkah instituted. Died in battle.', dataStatus: 'verified' },
    { canonicalName: 'Jonathan Maccabeus', slug: 'jonathan-maccabeus', description: 'Brother of Judas', characterCategory: 'human', biography: 'Diplomat. High priest. Expanded territory. Captured, killed by Tryphon.', dataStatus: 'verified' },
    { canonicalName: 'Simon Maccabeus', slug: 'simon-maccabeus', description: 'Last Maccabee brother', characterCategory: 'human', biography: 'Secured independence. High priest, ruler. Murdered by son-in-law Ptolemy.', dataStatus: 'verified' },
    { canonicalName: 'John Hyrcanus', slug: 'john-hyrcanus', description: 'Son of Simon', characterCategory: 'human', biography: 'High priest, ruler. Expanded territory. Forced Idumean conversion. Pharisees/Sadducees emerged.', dataStatus: 'verified' },

    // ============ NEW TESTAMENT ============
    { canonicalName: 'God the Father', slug: 'god-father', description: 'First person of Trinity', characterCategory: 'divine', biography: 'Creator of all. Father of Jesus Christ. Sent Son for salvation. Known through Son.', dataStatus: 'verified' },
    { canonicalName: 'Jesus Christ', slug: 'jesus', description: 'Son of God, Messiah, Savior', characterCategory: 'divine', biography: 'Incarnate Word. Born of Virgin Mary. Ministry of teaching, healing. Crucified, risen, ascended. Returning King. Only way to Father.', dataStatus: 'verified' },
    { canonicalName: 'Holy Spirit', slug: 'holy-spirit', description: 'Third person of Trinity', characterCategory: 'divine', biography: 'Proceeds from Father and Son. Empowers believers. Convicts world. Inspires Scripture. Gives gifts.', dataStatus: 'verified' },
    { canonicalName: 'Mary', slug: 'mary', description: 'Mother of Jesus', characterCategory: 'human', biography: 'Virgin of Nazareth. Conceived by Holy Spirit. Magnificat. At cross, Pentecost. Model of faith.', dataStatus: 'verified' },
    { canonicalName: 'Joseph (Husband of Mary)', slug: 'joseph-nt', description: 'Husband of Mary, adoptive father of Jesus', characterCategory: 'human', biography: 'Righteous carpenter. Dreams guided him. Protected Jesus from Herod. Died before Jesus\' ministry.', dataStatus: 'verified' },
    { canonicalName: 'Elizabeth', slug: 'elizabeth', description: 'Mother of John the Baptist', characterCategory: 'human', biography: 'Barren, old. Filled with Spirit. Recognized Mary\'s blessing. Mother of forerunner.', dataStatus: 'verified' },
    { canonicalName: 'Zechariah (Priest)', slug: 'zechariah', description: 'Father of John the Baptist', characterCategory: 'human', biography: 'Priest of Abijah. Struck mute for unbelief. Prophesied Benedictus. Father of John.', dataStatus: 'verified' },
    { canonicalName: 'John the Baptist', slug: 'john-baptist', description: 'Forerunner of Jesus', characterCategory: 'human', biography: 'Voice in wilderness. Baptized Jesus. Beheaded by Herod Antipas. Greatest born of women.', dataStatus: 'verified' },
    { canonicalName: 'Simeon', slug: 'simeon', description: 'Righteous man who held Jesus', characterCategory: 'human', biography: 'Waiting for consolation. Nunc dimittis. Saw salvation. Prophesied sword for Mary.', dataStatus: 'verified' },
    { canonicalName: 'Anna', slug: 'anna', description: 'Prophetess at Temple', characterCategory: 'human', biography: 'Widow 84 years. Fasted, prayed. Spoke of Jesus to all awaiting redemption.', dataStatus: 'verified' },

    // ============ 12 DISCIPLES ============
    { canonicalName: 'Peter', slug: 'peter', description: 'Apostle, rock of church', characterCategory: 'human', biography: 'Fisherman Simon. Called Cephas. Confessed Christ. Denied thrice, restored. First Pope. Martyred in Rome.', dataStatus: 'verified' },
    { canonicalName: 'Andrew', slug: 'andrew', description: 'Brother of Peter, first called', characterCategory: 'human', biography: 'Brought Peter to Jesus. Missionary to Scythia. Crucified on X-cross.', dataStatus: 'verified' },
    { canonicalName: 'James (Son of Zebedee)', slug: 'james-zebedee', description: 'Son of Zebedee, son of thunder', characterCategory: 'human', biography: 'First apostle martyred (Acts 12). Inner circle with Peter, John. Mother Salome.', dataStatus: 'verified' },
    { canonicalName: 'John (Apostle)', slug: 'john', description: 'Beloved disciple, son of thunder', characterCategory: 'human', biography: 'Wrote Gospel, 3 epistles, Revelation. Only apostle to die naturally. Cared for Mary.', dataStatus: 'verified' },
    { canonicalName: 'Philip', slug: 'philip', description: 'Apostle from Bethsaida', characterCategory: 'human', biography: 'Brought Nathanael. Evangelist to Samaria. Asked "Show us the Father."', dataStatus: 'verified' },
    { canonicalName: 'Bartholomew (Nathanael)', slug: 'bartholomew', description: 'Apostle, Israelite without guile', characterCategory: 'human', biography: 'Came from Cana. Saw heaven open. Missionary to India, Armenia. Flayed alive.', dataStatus: 'verified' },
    { canonicalName: 'Matthew', slug: 'matthew', description: 'Tax collector apostle', characterCategory: 'human', biography: 'Levi. Wrote first Gospel. Hosted feast. Missionary to Ethiopia, Persia.', dataStatus: 'verified' },
    { canonicalName: 'Thomas', slug: 'thomas', description: 'Apostle who doubted', characterCategory: 'human', biography: 'My Lord and my God. Missionary to India. Spear martyrdom.', dataStatus: 'verified' },
    { canonicalName: 'James (Son of Alphaeus)', slug: 'james-alphaeus', description: 'Apostle, James the Less', characterCategory: 'human', biography: 'Mother Mary (wife of Clopas). Little known. Not James brother of Jesus.', dataStatus: 'verified' },
    { canonicalName: 'Thaddaeus (Judas son of James)', slug: 'thaddaeus', description: 'Apostle, also Lebbaeus', characterCategory: 'human', biography: 'Asked "Lord, how manifest to us?" Missionary to Syria, Persia.', dataStatus: 'verified' },
    { canonicalName: 'Simon the Zealot', slug: 'simon-zelotes', description: 'Apostle the Zealot', characterCategory: 'human', biography: 'Former revolutionary. Missionary to Persia, Egypt. Martyred by sawing.', dataStatus: 'verified' },
    { canonicalName: 'Judas Iscariot', slug: 'judas-iscariot', description: 'Apostle who betrayed Jesus', characterCategory: 'human', biography: 'Treasurer. Betrayed for 30 silver. Remorse, hanged himself. Replaced by Matthias.', dataStatus: 'verified' },
    { canonicalName: 'Matthias', slug: 'matthias', description: 'Apostle replacing Judas', characterCategory: 'human', biography: 'Chosen by lot. Witnessed resurrection. Missionary to Ethiopia.', dataStatus: 'verified' },

    // ============ OTHER NT FIGURES ============
    { canonicalName: 'Mary Magdalene', slug: 'mary-magdalene', description: 'Woman healed of 7 demons', characterCategory: 'human', biography: 'First witness of resurrection. Apostle to apostles. Supported Jesus\' ministry.', dataStatus: 'verified' },
    { canonicalName: 'Martha', slug: 'martha', description: 'Sister of Mary and Lazarus', characterCategory: 'human', biography: 'Busy with serving. Confessed Jesus as Christ. Brother raised.', dataStatus: 'verified' },
    { canonicalName: 'Mary of Bethany', slug: 'mary-bethany', description: 'Sister who anointed Jesus', characterCategory: 'human', biography: 'Chose good portion. Anointed Jesus for burial. Wiped feet with hair.', dataStatus: 'verified' },
    { canonicalName: 'Lazarus', slug: 'lazarus', description: 'Raised from dead by Jesus', characterCategory: 'human', biography: 'Four days dead. Called forth by Jesus. Plot to kill him. At supper in Bethany.', dataStatus: 'verified' },
    { canonicalName: 'Nicodemus', slug: 'nicodemus', description: 'Pharisee who visited Jesus at night', characterCategory: 'human', biography: 'Born again teaching. Defended Jesus. Helped bury Jesus with spices.', dataStatus: 'verified' },
    { canonicalName: 'Joseph of Arimathea', slug: 'joseph-arimathea', description: 'Rich man who buried Jesus', characterCategory: 'human', biography: 'Secret disciple. Asked Pilate for body. Gave own new tomb. Council member.', dataStatus: 'verified' },
    { canonicalName: 'Caiaphas', slug: 'caiaphas', description: 'High priest who condemned Jesus', characterCategory: 'human', biography: 'Prophesied one man should die for people. Examined Jesus. Sent to Pilate.', dataStatus: 'verified' },
    { canonicalName: 'Annas', slug: 'annas', description: 'Former high priest, father-in-law of Caiaphas', characterCategory: 'human', biography: 'Real power behind high priesthood. Questioned Jesus first.', dataStatus: 'verified' },
    { canonicalName: 'Pilate', slug: 'pilate', description: 'Roman governor who sentenced Jesus', characterCategory: 'human', biography: 'Found no fault. Washed hands. Wrote title. Wife warned him.', dataStatus: 'verified' },
    { canonicalName: 'Herod Antipas', slug: 'herod-antipas', description: 'Tetrarch who beheaded John', characterCategory: 'human', biography: 'Mocked Jesus. Sent back to Pilate. Exiled to Gaul.', dataStatus: 'verified' },
    { canonicalName: 'Herodias', slug: 'herodias', description: 'Wife who demanded John\'s head', characterCategory: 'human', biography: 'Formerly wife of Philip. Hated John. Used daughter.', dataStatus: 'verified' },
    { canonicalName: 'Salome', slug: 'salome', description: 'Daughter who danced for John\'s head', characterCategory: 'human', biography: 'At mother\'s instruction. Asked for head on platter.', dataStatus: 'verified' },
    { canonicalName: 'Cleopas', slug: 'cleopas', description: 'Disciple on Emmaus road', characterCategory: 'human', biography: 'Heart burned as Jesus opened Scriptures. Recognized at breaking bread.', dataStatus: 'verified' },
    { canonicalName: 'Stephen', slug: 'stephen', description: 'First martyr, deacon', characterCategory: 'human', biography: 'Full of grace/power. Saw Jesus standing. Forgave killers. Saul watched.', dataStatus: 'verified' },
    { canonicalName: 'Philip (Evangelist)', slug: 'philip-evangelist', description: 'Deacon who evangelized Samaria', characterCategory: 'human', biography: 'Baptized Ethiopian eunuch. Four prophetess daughters. Hosted Paul.', dataStatus: 'verified' },
    { canonicalName: 'Ethiopian Eunuch', slug: 'ethiopian-eunuch', description: 'Treasurer baptized by Philip', characterCategory: 'human', biography: 'Reading Isaiah 53. Went on way rejoicing.', dataStatus: 'verified' },
    { canonicalName: 'Saul/Paul', slug: 'paul', description: 'Apostle to Gentiles', characterCategory: 'human', biography: 'Persecutor converted on Damascus road. 3 missionary journeys. 13 epistles. Martyred in Rome.', dataStatus: 'verified' },
    { canonicalName: 'Barnabas', slug: 'barnabas', description: 'Son of encouragement', characterCategory: 'human', biography: 'Sold land for church. Introduced Paul to apostles. Missionary with Paul. Split over Mark.', dataStatus: 'verified' },
    { canonicalName: 'Silas', slug: 'silas', description: 'Paul\'s missionary companion', characterCategory: 'human', biography: 'Prophet. Jailed in Philippi. Delivered Jerusalem decree. Peter\'s scribe?', dataStatus: 'verified' },
    { canonicalName: 'Timothy', slug: 'timothy', description: 'Paul\'s true child in faith', characterCategory: 'human', biography: 'Mother Eunice, grandmother Lois. Circumcised. Pastor at Ephesus. 2 epistles.', dataStatus: 'verified' },
    { canonicalName: 'Titus', slug: 'titus', description: 'Greek convert, Paul\'s partner', characterCategory: 'human', biography: 'Trouble-shooter for Corinth. Pastor in Crete. Epistle to Titus.', dataStatus: 'verified' },
    { canonicalName: 'Luke', slug: 'luke', description: 'Physician, Gospel writer', characterCategory: 'human', biography: 'Only Gentile writer. Travelled with Paul. Wrote Acts. Stayed with Paul to end.', dataStatus: 'verified' },
    { canonicalName: 'Mark (John Mark)', slug: 'mark', description: 'Cousin of Barnabas, Gospel writer', characterCategory: 'human', biography: 'Deserted first journey. Restored by Barnabas. Peter\'s interpreter. Martyred in Alexandria.', dataStatus: 'verified' },
    { canonicalName: 'Apollos', slug: 'apollos', description: 'Eloquent Alexandrian preacher', characterCategory: 'human', biography: 'Knew only John\'s baptism. Taught by Priscilla/Aquila. Powerful in Scripture.', dataStatus: 'verified' },
    { canonicalName: 'Priscilla', slug: 'priscilla', description: 'Wife of Aquila, teacher', characterCategory: 'human', biography: 'Taught Apollos. Risked neck for Paul. Church in house.', dataStatus: 'verified' },
    { canonicalName: 'Aquila', slug: 'aquila', description: 'Husband of Priscilla, tentmaker', characterCategory: 'human', biography: 'Exiled from Rome. Hosted church. Worked with Paul.', dataStatus: 'verified' },
    { canonicalName: 'Lydia', slug: 'lydia', description: 'Seller of purple, first European convert', characterCategory: 'human', biography: 'Heart opened by God. Household baptized. Hosted Paul.', dataStatus: 'verified' },
    { canonicalName: 'Philippian Jailer', slug: 'philippian-jailer', description: 'Converted after earthquake', characterCategory: 'human', biography: 'What must I do to be saved? Household baptized. Washed Paul\'s wounds.', dataStatus: 'verified' },
    { canonicalName: 'Onesimus', slug: 'onesimus', description: 'Runaway slave returned by Paul', characterCategory: 'human', biography: 'Useful to Paul. Philemon\'s slave. Brother in Christ.', dataStatus: 'verified' },
    { canonicalName: 'Philemon', slug: 'philemon', description: 'Master of Onesimus', characterCategory: 'human', biography: 'Church in his house. Refreshed saints. Partner with Paul.', dataStatus: 'verified' },
    { canonicalName: 'James (Brother of Jesus)', slug: 'james-just', description: 'Bishop of Jerusalem', characterCategory: 'human', biography: 'Pillar of church. Wrote epistle. Martyred by stoning. Knees like camel.', dataStatus: 'verified' },
    { canonicalName: 'Jude', slug: 'jude', description: 'Brother of Jesus, wrote epistle', characterCategory: 'human', biography: 'Contend for faith. Keep in God\'s love. Enoch prophecy.', dataStatus: 'verified' },
    { canonicalName: 'Ananias (Damascus)', slug: 'ananias-damascus', description: 'Disciple who healed Paul', characterCategory: 'human', biography: 'Lord appeared. Sent to Straight Street. Baptized Paul. Restored sight.', dataStatus: 'verified' },
    { canonicalName: 'Sapphira', slug: 'sapphira', description: 'Wife who lied to Holy Spirit', characterCategory: 'human', biography: 'Died with husband Ananias. Great fear on church. Peter confronted.', dataStatus: 'verified' },
    { canonicalName: 'Simon Magus', slug: 'simon-magus', description: 'Sorcerer who wanted to buy Spirit', characterCategory: 'human', biography: 'Your money perish. Heart not right. Rebuked by Peter. Simonian heresy.', dataStatus: 'verified' },
    { canonicalName: 'Cornelius', slug: 'cornelius', description: 'Centurion, first Gentile convert', characterCategory: 'human', biography: 'God-fearer. Peter preached. Spirit fell. Baptized. Opened door to Gentiles.', dataStatus: 'verified' },
    { canonicalName: 'Agabus', slug: 'agabus', description: 'Prophet who predicted famine', characterCategory: 'human', biography: 'Bound own hands. Predicted Paul\'s chains. Judea famine.', dataStatus: 'verified' },
    { canonicalName: 'Dorcas (Tabitha)', slug: 'dorcas', description: 'Disciple raised by Peter', characterCategory: 'human', biography: 'Full of good works. Made garments for widows. Raised by Peter.', dataStatus: 'verified' },
    { canonicalName: 'Eutychus', slug: 'eutychus', description: 'Youth who fell from window', characterCategory: 'human', biography: 'Fell asleep during Paul\'s long sermon. Fell 3 stories. Paul raised him.', dataStatus: 'verified' },
    { canonicalName: 'Felix', slug: 'felix', description: 'Governor who kept Paul imprisoned', characterCategory: 'human', biography: 'Trembled at judgment. Left Paul bound. Drusilla his wife.', dataStatus: 'verified' },
    { canonicalName: 'Festus', slug: 'festus', description: 'Governor who sent Paul to Caesar', characterCategory: 'human', biography: 'Paul appealed. Consulted Agrippa. Sent to Rome.', dataStatus: 'verified' },
    { canonicalName: 'Agrippa II', slug: 'agrippa-ii', description: 'King who heard Paul\'s defense', characterCategory: 'human', biography: 'Almost persuaded. Heard with Bernice. Sent to Caesar.', dataStatus: 'verified' },
    { canonicalName: 'Bernice', slug: 'bernice', description: 'Sister of Agrippa II', characterCategory: 'human', biography: 'Heard Paul with Agrippa. Incestuous rumors.', dataStatus: 'verified' },
    { canonicalName: 'Publius', slug: 'publius', description: 'Chief man of Malta', characterCategory: 'human', biography: 'Father healed by Paul. Honored all. Sailed to Rome.', dataStatus: 'verified' },
    { canonicalName: 'Julius (Centurion)', slug: 'julius-centurion', description: 'Guarded Paul to Rome', characterCategory: 'human', biography: 'Treated Paul kindly. Saved prisoners from shipwreck.', dataStatus: 'verified' },
    { canonicalName: 'Archippus', slug: 'archippus', description: 'Fellow soldier, fulfill ministry', characterCategory: 'human', biography: 'Take heed to ministry. Colossians 4:17. Philemon 2.', dataStatus: 'verified' },
    { canonicalName: 'Epaphras', slug: 'epaphras', description: 'Prayer warrior for Colossae', characterCategory: 'human', biography: 'Laboring fervently in prayers. Pastor at Colossae. Prisoner with Paul.', dataStatus: 'verified' },
    { canonicalName: 'Demas', slug: 'demas', description: 'Paul\'s coworker who deserted', characterCategory: 'human', biography: 'Loved this present world. Went to Thessalonica. 2 Timothy 4:10.', dataStatus: 'verified' },
    { canonicalName: 'Alexander (Coppersmith)', slug: 'alexander-coppersmith', description: 'Opposed Paul', characterCategory: 'human', biography: 'Did Paul much harm. Lord repay him. 2 Timothy 4:14.', dataStatus: 'verified' },
    { canonicalName: 'Hymenaeus', slug: 'hymenaeus', description: 'Blasphemer shipwrecked faith', characterCategory: 'human', biography: 'Delivered to Satan. Taught resurrection past. 1 Timothy 1:20.', dataStatus: 'verified' },
    { canonicalName: 'Philetus', slug: 'philetus', description: 'Partner of Hymenaeus', characterCategory: 'human', biography: 'Strayed from truth. Overthrowing faith. 2 Timothy 2:17-18.', dataStatus: 'verified' },

    // ============ ANGELS & SPIRITUAL BEINGS ============
    { canonicalName: 'Michael', slug: 'michael', description: 'Archangel, prince of Israel', characterCategory: 'angelic', biography: 'Contended with devil for Moses\' body. Protects God\'s people. Leads heavenly armies. Daniel 10, 12; Jude 9; Revelation 12.', dataStatus: 'verified' },
    { canonicalName: 'Gabriel', slug: 'gabriel', description: 'Archangel, messenger of God', characterCategory: 'angelic', biography: 'Announced births of John and Jesus to Zechariah and Mary. Explained visions to Daniel. Stands in God\'s presence.', dataStatus: 'verified' },
    { canonicalName: 'Raphael', slug: 'raphael', description: 'Archangel of healing', characterCategory: 'angelic', biography: 'Mentioned in Tobit. Healed Tobit\'s blindness. Guided Tobias. One of seven who stand before God.', dataStatus: 'verified' },
    { canonicalName: 'Uriel', slug: 'uriel', description: 'Archangel of wisdom', characterCategory: 'angelic', biography: 'Mentioned in 2 Esdras. Angel of repentance. Guardian of Eden gate.', dataStatus: 'verified' },
    { canonicalName: 'Satan', slug: 'satan', description: 'Adversary, accuser, deceiver', characterCategory: 'angelic', biography: 'Fell from heaven. Prowls like roaring lion. Father of lies. Defeated by Christ. Bound 1000 years. Final destruction.', dataStatus: 'verified' },
    { canonicalName: 'Abaddon (Apollyon)', slug: 'abaddon', description: 'Angel of the abyss', characterCategory: 'angelic', biography: 'Destroyer. King of locust army (Revelation 9). Name means destruction. Bottomless pit angel.', dataStatus: 'verified' },
    { canonicalName: 'Beelzebub', slug: 'beelzebub', description: 'Prince of demons', characterCategory: 'angelic', biography: 'Lord of flies. Accused Jesus of casting out demons by him. Prince of devils.', dataStatus: 'verified' },
    { canonicalName: 'Legion', slug: 'legion', description: 'Demons in Gerasene man', characterCategory: 'angelic', biography: 'Many demons in one man. Entered swine. Drowned in sea. Man restored.', dataStatus: 'verified' },

    // ============ MINOR OT FIGURES ============
    { canonicalName: 'Abimelech (Gerar)', slug: 'abimelech-gerar', description: 'King who took Sarah', characterCategory: 'human', biography: 'God warned in dream. Restored Sarah. Made covenant with Abraham.', dataStatus: 'verified' },
    { canonicalName: 'Abimelech (Gath)', slug: 'abimelech-gath', description: 'King who sheltered David', characterCategory: 'human', biography: 'David feigned madness. Achish called him "David".', dataStatus: 'verified' },
    { canonicalName: 'Melchizedek', slug: 'melchizedek', description: 'Priest-king of Salem', characterCategory: 'human', biography: 'Priest of God Most High. Blessed Abraham. Type of Christ. No genealogy. Hebrews 7.', dataStatus: 'verified' },
    { canonicalName: 'Lot', slug: 'lot', description: 'Nephew of Abraham', characterCategory: 'human', biography: 'Chose Sodom. Rescued by Abraham. Wife turned to salt. Father of Moab, Ammon.', dataStatus: 'verified' },
    { canonicalName: 'Lot\'s Wife', slug: 'lots-wife', description: 'Turned to pillar of salt', characterCategory: 'human', biography: 'Looked back at Sodom. Became pillar of salt. Jesus warned "Remember Lot\'s wife."', dataStatus: 'verified' },
    { canonicalName: 'Lot\'s Daughters', slug: 'lots-daughters', description: 'Mothers of Moab and Ammon', characterCategory: 'human', biography: 'Made father drunk. Bore Moab and Ben-ammi. Ancestors of enemies.', dataStatus: 'verified' },
    { canonicalName: 'Potiphar', slug: 'potiphar', description: 'Egyptian captain who bought Joseph', characterCategory: 'human', biography: 'Joseph prospered in his house. Wife falsely accused Joseph. Put Joseph in prison.', dataStatus: 'verified' },
    { canonicalName: 'Potiphar\'s Wife', slug: 'potiphars-wife', description: 'Falsely accused Joseph', characterCategory: 'human', biography: 'Attempted seduction. Falsely accused Joseph. He fled, she accused.', dataStatus: 'verified' },
    { canonicalName: 'Pharaoh (Joseph)', slug: 'pharaoh-joseph', description: 'Egyptian king who promoted Joseph', characterCategory: 'human', biography: 'Dreams of 7 fat/lean cows, 7 full/thin ears. Made Joseph ruler over Egypt.', dataStatus: 'verified' },
    { canonicalName: 'Pharaoh (Exodus)', slug: 'pharaoh-exodus', description: 'King who opposed Moses', characterCategory: 'human', biography: 'Hardened heart. 10 plagues. Drowned in Red Sea. "Who is the LORD?"', dataStatus: 'verified' },
    { canonicalName: 'Pharaoh\'s Daughter', slug: 'pharaohs-daughter', description: 'Adopted Moses', characterCategory: 'human', biography: 'Found Moses in basket. Hired Jochebed as nurse. Named him Moses.', dataStatus: 'verified' },
    { canonicalName: 'Jethro', slug: 'jethro', description: 'Moses\' father-in-law', characterCategory: 'human', biography: 'Priest of Midian. Advised Moses on delegation. Rejoiced in God\'s deliverance.', dataStatus: 'verified' },
    { canonicalName: 'Zipporah', slug: 'zipporah', description: 'Wife of Moses', characterCategory: 'human', biography: 'Midianite. Circumcised son. "Bridegroom of blood." Sent back by Moses.', dataStatus: 'verified' },
    { canonicalName: 'Gershom', slug: 'gershom', description: 'Son of Moses', characterCategory: 'human', biography: 'Firstborn. "Stranger there."', dataStatus: 'verified' },
    { canonicalName: 'Eliezer', slug: 'eliezer-moses', description: 'Second son of Moses', characterCategory: 'human', biography: '"God is my help."', dataStatus: 'verified' },
    { canonicalName: 'Rahab', slug: 'rahab', description: 'Harlot who hid spies', characterCategory: 'human', biography: 'Hid Joshua\'s spies. Scarlet cord. Saved with family. In Messiah\'s genealogy (Matthew 1).', dataStatus: 'verified' },
    { canonicalName: 'Achan', slug: 'achan', description: 'Stole devoted things at Ai', characterCategory: 'human', biography: 'Took Babylonian garment, silver, gold. Stoned, burned. Valley of Achor.', dataStatus: 'verified' },
    { canonicalName: 'Adonibezek', slug: 'adonibezek', description: 'Canaanite king', characterCategory: 'human', biography: '70 kings had thumbs/toes cut. "As I have done, so God has requited me."', dataStatus: 'verified' },
    { canonicalName: 'Deborah (Nurse)', slug: 'deborah-nurse', description: 'Rebekah\'s nurse', characterCategory: 'human', biography: 'Died at Bethel. Buried under oak of weeping. Genesis 35:8.', dataStatus: 'verified' },
    { canonicalName: 'Dinah', slug: 'dinah', description: 'Daughter of Jacob and Leah', characterCategory: 'human', biography: 'Violated by Shechem. Brothers Simeon/Levi avenged. Mentioned in genealogies.', dataStatus: 'verified' },
    { canonicalName: 'Shechem', slug: 'shechem', description: 'Hivite prince who violated Dinah', characterCategory: 'human', biography: 'Loved Dinah. Willing to be circumcised. Killed by Simeon/Levi.', dataStatus: 'verified' },
    { canonicalName: 'Hamor', slug: 'hamor', description: 'Father of Shechem', characterCategory: 'human', biography: 'Prince of land. Negotiated with Jacob. Killed by Simeon/Levi.', dataStatus: 'verified' },
    { canonicalName: 'Tamar (Judah)', slug: 'tamar-judah', description: 'Daughter-in-law of Judah', characterCategory: 'human', biography: 'Widowed twice. Disguised as harlot. Bore Perez and Zerah. "More righteous than I."', dataStatus: 'verified' },
    { canonicalName: 'Perez', slug: 'perez', description: 'Son of Tamar and Judah', characterCategory: 'human', biography: 'Twin of Zerah. "Breach." Ancestor of David and Jesus.', dataStatus: 'verified' },
    { canonicalName: 'Zerah', slug: 'zerah', description: 'Twin brother of Perez', characterCategory: 'human', biography: 'Hand came out first. Scarlet thread. Ancestor of Achan.', dataStatus: 'verified' },
    { canonicalName: 'Er', slug: 'er', description: 'Firstborn of Judah', characterCategory: 'human', biography: 'Wicked. LORD slew him. Tamar given to Onan.', dataStatus: 'verified' },
    { canonicalName: 'Onan', slug: 'onan', description: 'Second son of Judah', characterCategory: 'human', biography: 'Refused duty to Tamar. LORD slew him.', dataStatus: 'verified' },
    { canonicalName: 'Shelah', slug: 'shelah', description: 'Youngest son of Judah', characterCategory: 'human', biography: 'Promised to Tamar. Not given. Ancestor of Judahites.', dataStatus: 'verified' },
    { canonicalName: 'Manasseh (Joseph\'s son)', slug: 'manasseh', description: 'Older son of Joseph', characterCategory: 'human', biography: 'Firstborn. Tribe split east/west Jordan. "Making forget."', dataStatus: 'verified' },
    { canonicalName: 'Ephraim', slug: 'ephraim', description: 'Younger son of Joseph', characterCategory: 'human', biography: 'Received greater blessing. "Fruitful." Leading northern tribe.', dataStatus: 'verified' },
    { canonicalName: 'Shiphrah', slug: 'shiphrah', description: 'Hebrew midwife', characterCategory: 'human', biography: 'Feared God. Saved male babies. Blessed with houses.', dataStatus: 'verified' },
    { canonicalName: 'Puah', slug: 'puah', description: 'Hebrew midwife', characterCategory: 'human', biography: 'Feared God. Saved male babies. Blessed with houses.', dataStatus: 'verified' },
    { canonicalName: 'Hobab', slug: 'hobab', description: 'Moses\' brother-in-law', characterCategory: 'human', biography: 'Son of Jethro. Invited to join Israel. "Please do not leave us."', dataStatus: 'verified' },
    { canonicalName: 'Eldad', slug: 'eldad', description: 'Prophesied in camp', characterCategory: 'human', biography: 'One of 70 elders. Prophesied in camp. "Would all LORD\'s people were prophets!"', dataStatus: 'verified' },
    { canonicalName: 'Medad', slug: 'medad', description: 'Prophesied in camp', characterCategory: 'human', biography: 'Companion of Eldad. Prophesied in camp.', dataStatus: 'verified' },
    { canonicalName: 'Korah', slug: 'korah', description: 'Levite who rebelled', characterCategory: 'human', biography: 'Led 250 against Moses/Aaron. Swallowed by earth. Sons survived. Psalms 42-49, 84-85, 87-88.', dataStatus: 'verified' },
    { canonicalName: 'Korah\'s Sons', slug: 'korahs-sons', description: 'Survived rebellion', characterCategory: 'human', biography: 'Did not die. Wrote Psalms. "Great is the LORD."', dataStatus: 'verified' },
    { canonicalName: 'Zelophehad\'s Daughters', slug: 'zelophehads-daughters', description: 'Inheritance rights', characterCategory: 'human', biography: 'Mahlah, Noah, Hoglah, Milcah, Tirzah. Asked for father\'s inheritance. Law changed.', dataStatus: 'verified' },
    { canonicalName: 'Balaam\'s Donkey', slug: 'balaams-donkey', description: 'Spoke to Balaam', characterCategory: 'animal', biography: 'Saw angel. Spoke with human voice. 2 Peter 2:16.', dataStatus: 'verified' },
    { canonicalName: 'Joshua (High Priest)', slug: 'joshua-high-priest', description: 'High priest in Zechariah', characterCategory: 'human', biography: 'Brand plucked from fire. Clean garments. Branch. Zechariah 3.', dataStatus: 'verified' },
    { canonicalName: 'Zerubbabel', slug: 'zerubbabel', description: 'Governor who rebuilt temple', characterCategory: 'human', biography: 'Grandson of Jehoiachin. Signet ring. In Messiah\'s genealogy. Zechariah 4.', dataStatus: 'verified' },
    { canonicalName: 'Jeshua (High Priest)', slug: 'jeshua', description: 'High priest with Zerubbabel', characterCategory: 'human', biography: 'Clean garments. Encouraged by Haggai, Zechariah.', dataStatus: 'verified' },
    { canonicalName: 'Nehemiah', slug: 'nehemiah', description: 'Cupbearer who rebuilt walls', characterCategory: 'human', biography: 'Prayed, built in 52 days. Opposed by Sanballat, Tobiah. Reformed Sabbath, tithes.', dataStatus: 'verified' },
    { canonicalName: 'Sanballat', slug: 'sanballat', description: 'Enemy of Nehemiah', characterCategory: 'human', biography: 'Horonite. Mocked builders. Hired false prophets.', dataStatus: 'verified' },
    { canonicalName: 'Tobiah', slug: 'tobiah', description: 'Ammonite enemy of Nehemiah', characterCategory: 'human', biography: 'Allied with Sanballat. Given chamber in Temple. Expelled by Nehemiah.', dataStatus: 'verified' },
    { canonicalName: 'Esther', slug: 'esther', description: 'Queen who saved her people', characterCategory: 'human', biography: 'Risked life before king. Haman\'s plot foiled. Purim instituted. Hadassah Hebrew name.', dataStatus: 'verified' },
    { canonicalName: 'Mordecai', slug: 'mordecai', description: 'Esther\'s cousin, saved king', characterCategory: 'human', biography: 'Refused to bow to Haman. Honored by king. Second to king.', dataStatus: 'verified' },
    { canonicalName: 'Haman', slug: 'haman', description: 'Enemy of the Jews', characterCategory: 'human', biography: 'Agagite. Plotted genocide. Hanged on own gallows. Sons killed.', dataStatus: 'verified' },
    { canonicalName: 'Vashti', slug: 'vashti', description: 'Queen deposed by Xerxes', characterCategory: 'human', biography: 'Refused to display beauty. Deposed. Esther chosen.', dataStatus: 'verified' },
    { canonicalName: 'Xerxes (Ahasuerus)', slug: 'xerxes', description: 'Persian king', characterCategory: 'human', biography: 'Great banquet. Deposed Vashti. Chose Esther. Haman\'s plot. Mordecai honored.', dataStatus: 'verified' },

    // ============ REVELATION FIGURES ============
    { canonicalName: 'John (Revelation)', slug: 'john-revelation', description: 'Apostle on Patmos', characterCategory: 'human', biography: 'Exiled to Patmos. Received Revelation. Wrote to 7 churches. Saw throne, Lamb, New Jerusalem.', dataStatus: 'verified' },
    { canonicalName: 'Antipas', slug: 'antipas', description: 'Faithful martyr at Pergamum', characterCategory: 'human', biography: 'My faithful witness. Slain where Satan dwells. Revelation 2:13.', dataStatus: 'verified' },
    { canonicalName: 'Two Witnesses', slug: 'two-witnesses', description: 'Prophesy 1260 days', characterCategory: 'human', biography: 'Fire from mouth. Killed by beast. Raised after 3.5 days. Ascended.', dataStatus: 'verified' },
    { canonicalName: 'Beast from Sea', slug: 'beast-sea', description: 'Antichrist figure', characterCategory: 'symbolic', biography: '7 heads, 10 horns. 42 months. Worshiped. Number 666.', dataStatus: 'verified' },
    { canonicalName: 'Beast from Earth', slug: 'beast-earth', description: 'False prophet', characterCategory: 'symbolic', biography: '2 horns like lamb, spoke as dragon. Image of beast. Mark 666.', dataStatus: 'verified' },
    { canonicalName: 'Great Harlot (Babylon)', slug: 'great-harlot', description: 'Mother of harlots', characterCategory: 'symbolic', biography: 'Drunk with blood of saints. Sits on 7 heads. Fallen is Babylon.', dataStatus: 'verified' },
    { canonicalName: 'Michael (War in Heaven)', slug: 'michael-war', description: 'Archangel vs dragon', characterCategory: 'angelic', biography: 'War in heaven. Dragon cast down. Overcame by blood of Lamb. Revelation 12.', dataStatus: 'verified' },
    { canonicalName: 'Dragon (Satan)', slug: 'dragon-satan', description: 'Ancient serpent', characterCategory: 'angelic', biography: 'Devil, deceiver. Cast to earth. Wages war on woman\'s offspring. Revelation 12.', dataStatus: 'verified' },
    { canonicalName: 'Woman Clothed with Sun', slug: 'woman-sun', description: 'Israel/Church', characterCategory: 'symbolic', biography: 'Crown of 12 stars. Male child caught up. Fled to wilderness. Revelation 12.', dataStatus: 'verified' },
    { canonicalName: 'Lamb', slug: 'lamb', description: 'Jesus as Lamb', characterCategory: 'divine', biography: 'Slain from foundation. 7 horns, 7 eyes. Worthy to open scroll. Revelation 5.', dataStatus: 'verified' },
    { canonicalName: '144,000', slug: '144000', description: 'A group of 144,000 sealed servants described in Revelation.', characterCategory: 'group', biography: 'Revelation 7:1–8 describes 144,000 sealed from the tribes of Israel, with 12,000 named from each tribe. Revelation 14:1–5 portrays the group standing with the Lamb, bearing the names of the Lamb and the Father, and following the Lamb. The text does not state a calendar year for these visions.', dataStatus: 'verified' },
    { canonicalName: 'Great Multitude', slug: 'great-multitude', description: 'From every nation', characterCategory: 'group', biography: 'White robes, palm branches. Out of great tribulation. Serve God day and night. Revelation 7.', dataStatus: 'verified' },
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
    const missingData = {
      ...(!created.description && char.description ? { description: char.description } : {}),
      ...(!created.biography && char.biography ? { biography: char.biography } : {}),
    };
    const curated144000Data = char.slug === '144000'
      ? { description: char.description, biography: char.biography }
      : {};
    const updates = { ...missingData, ...curated144000Data };
    if (Object.keys(updates).length > 0) {
      created = await prisma.biblicalCharacter.update({
        where: { id: created.id },
        data: updates,
      });
    }
    createdCharacters[char.slug] = created;
    console.log(`✅ Character created: ${char.canonicalName}`);
  }

  console.log(`🎉 Comprehensive biblical characters seeding complete!`);
  console.log(`   Total characters: ${Object.keys(createdCharacters).length}`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });