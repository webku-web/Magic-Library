/**
 * Default pre-loaded content for Magic Library
 * 5 Levels, 5 Stories, 25 Questions (15 Multiple Choice, 5 True/False, 5 Fill-in-the-Blank)
 */

(function (global) {
  const ML = (global.MagicLibrary = global.MagicLibrary || {});

  const DEFAULT_TEACHER_PIN = '1234';

  const DEFAULT_GAME_DATA = {
  version: 1,
  levels: [
    {
      id: 1,
      title: 'Starlight Tale',
      skillTag: 'Basic Reading',
      bookImage: './assets/images/book-1.png',
      story:
        'Every night at midnight, the Grand Magic Library of Celestia comes alive. The silver lanterns float gently near the ceiling, and the ancient books whisper stories to one another. Leo, a first-year wizard student, loves visiting the library after dinner because the quiet atmosphere helps him study. His favorite companion is Barnaby, a small blue owl who always wears round golden glasses and brings warm tea to late-night readers.',
      questions: [
        {
          id: 'q1',
          type: 'multiple_choice',
          prompt: 'When does the Grand Magic Library of Celestia come alive?',
          options: [
            'Every morning at sunrise',
            'Every afternoon after class',
            'Every night at midnight',
            'Every weekend at noon'
          ],
          answer: 2,
          hint: 'Check the very first sentence of the story for the exact time of day!'
        },
        {
          id: 'q2',
          type: 'multiple_choice',
          prompt: 'Why does Leo enjoy visiting the library after dinner?',
          options: [
            'Because he wants to sleep there',
            'Because the quiet atmosphere helps him study',
            'Because the books give him free gold',
            'Because his friends hold parties there'
          ],
          answer: 1,
          hint: 'Look for the word "because" in the sentence about Leo.'
        },
        {
          id: 'q3',
          type: 'multiple_choice',
          prompt: 'Who is Barnaby?',
          options: [
            "Leo's strict professor",
            'A talking silver lantern',
            'A small blue owl who wears golden glasses',
            'The king of Celestia'
          ],
          answer: 2,
          hint: 'Read the final sentence describing Leo\'s favorite companion!'
        },
        {
          id: 'q4',
          type: 'true_false',
          prompt: 'Barnaby brings cold juice to students who read at night.',
          answer: false,
          hint: 'Look closely at what kind of drink Barnaby brings to late-night readers.'
        },
        {
          id: 'q5',
          type: 'true_false',
          prompt: 'Leo is a first-year wizard student.',
          answer: true,
          hint: 'Check how Leo is introduced in the third sentence.'
        }
      ]
    },
    {
      id: 2,
      title: 'Crystal Compass',
      skillTag: 'Specific Information',
      bookImage: './assets/images/book-2.png',
      story:
        "To find the Hidden Archive, travelers must use the Crystal Compass. The compass needle does not point north; instead, it glows bright cyan whenever it faces enchanted parchment. According to the library's map, the Hidden Archive is located exactly three floors below the Astronomy Tower and behind a waterfall of liquid starlight. Visitors may only stay inside for forty-five minutes before the stone door seals itself until the next full moon.",
      questions: [
        {
          id: 'q6',
          type: 'multiple_choice',
          prompt: 'What color does the Crystal Compass needle glow when facing enchanted parchment?',
          options: ['Emerald green', 'Bright cyan', 'Ruby red', 'Deep purple'],
          answer: 1,
          hint: 'Look at the second sentence describing what the needle does instead of pointing north.'
        },
        {
          id: 'q7',
          type: 'multiple_choice',
          prompt: 'Where is the Hidden Archive located?',
          options: [
            'Two floors above the main hall',
            'Inside the Astronomy Tower',
            'Three floors below the Astronomy Tower',
            'Beneath the wizard dormitory'
          ],
          answer: 2,
          hint: "Check the sentence starting with \"According to the library's map\"."
        },
        {
          id: 'q8',
          type: 'multiple_choice',
          prompt: 'How long can visitors stay inside the Hidden Archive?',
          options: ['Fifteen minutes', 'Thirty minutes', 'Forty-five minutes', 'One full hour'],
          answer: 2,
          hint: 'Find the time limit mentioned in the last sentence.'
        },
        {
          id: 'q9',
          type: 'true_false',
          prompt: 'The Crystal Compass needle always points toward the north.',
          answer: false,
          hint: 'Re-read the second sentence carefully: does it point north?'
        },
        {
          id: 'q10',
          type: 'fill_blank',
          prompt: 'The stone door seals itself until the next __________.',
          answer: 'full moon',
          acceptedAnswers: ['full moon', 'fullmoon'],
          hint: 'Look at the very last two words of the passage.'
        }
      ]
    },
    {
      id: 3,
      title: 'Hourglass Chronicle',
      skillTag: 'Sequence of Events',
      bookImage: './assets/images/book-3.png',
      story:
        'Brewing a Memory Potion requires strict discipline and exact timing. First, you must boil three cups of pure glacier water in a silver cauldron. Second, drop five dried star-petals into the boiling water until it turns light blue. Next, stir the mixture counter-clockwise seven times using a crystal wand. Finally, pour the cooled liquid into a glass bottle and seal it with a cork before the hourglass runs out.',
      questions: [
        {
          id: 'q11',
          type: 'multiple_choice',
          prompt: 'What is the very first step in brewing a Memory Potion?',
          options: [
            'Stir the mixture seven times',
            'Boil three cups of pure glacier water',
            'Drop five dried star-petals',
            'Pour the liquid into a bottle'
          ],
          answer: 1,
          hint: 'Look for the sequence word "First" in the passage.'
        },
        {
          id: 'q12',
          type: 'multiple_choice',
          prompt: 'What should you do right after the water turns light blue?',
          options: [
            'Seal the bottle with a cork',
            'Turn off the fire immediately',
            'Stir the mixture counter-clockwise seven times',
            'Add three more cups of water'
          ],
          answer: 2,
          hint: 'Read the sentence starting with "Next" right after the water turns light blue.'
        },
        {
          id: 'q13',
          type: 'multiple_choice',
          prompt: 'Which tool is used to stir the potion?',
          options: ['A wooden spoon', 'A golden feather', 'A crystal wand', 'An iron rod'],
          answer: 2,
          hint: 'Look at the end of the "Next" step to see what tool stirs the mixture.'
        },
        {
          id: 'q14',
          type: 'true_false',
          prompt: 'You must pour the liquid into a bottle before stirring it with a crystal wand.',
          answer: false,
          hint: 'Check the order of "Next" and "Finally" in the instructions.'
        },
        {
          id: 'q15',
          type: 'fill_blank',
          prompt: 'You must seal the glass bottle with a cork before the __________ runs out.',
          answer: 'hourglass',
          acceptedAnswers: ['hourglass', 'hour glass'],
          hint: 'Check the final sentence for the time-keeping object.'
        }
      ]
    },
    {
      id: 4,
      title: 'Royal Quill',
      skillTag: 'Main Idea & Conclusion',
      bookImage: './assets/images/book-4.png',
      story:
        'Many young apprentices believe that powerful magic comes only from rare wands or expensive spellbooks. However, the greatest sorcerers in history spent decades practicing basic literacy and careful observation. When a student reads thoughtfully and writes clear notes, their mind becomes sharper than any enchanted blade. True wisdom in the Magic Library is earned through patience, curiosity, and daily practice rather than shortcuts.',
      questions: [
        {
          id: 'q16',
          type: 'multiple_choice',
          prompt: 'What is the main idea of the passage?',
          options: [
            'Rare wands are the secret to becoming a great sorcerer',
            'True wisdom comes from patience, reading, and daily practice',
            'Young apprentices should never buy spellbooks',
            'Enchanted blades are stronger than magic spells'
          ],
          answer: 1,
          hint: 'Look at the concluding sentence that summarizes the author\'s core message.'
        },
        {
          id: 'q17',
          type: 'multiple_choice',
          prompt: 'How did the greatest sorcerers in history build their strength?',
          options: [
            'By searching for magical shortcuts',
            'By collecting expensive artifacts',
            'By practicing basic literacy and careful observation',
            'By memorizing spells in one night'
          ],
          answer: 2,
          hint: 'Read the sentence starting with "However" to see what great sorcerers practiced.'
        },
        {
          id: 'q18',
          type: 'multiple_choice',
          prompt: 'What can we conclude about students who read thoughtfully and write clear notes?',
          options: [
            'They no longer need to visit the library',
            'They develop a sharp and disciplined mind',
            'They can forge enchanted blades',
            'They finish their studies without effort'
          ],
          answer: 1,
          hint: 'Notice the metaphor comparing a thoughtful student\'s mind to an enchanted blade.'
        },
        {
          id: 'q19',
          type: 'true_false',
          prompt: 'The author believes that shortcuts are the best way to gain wisdom.',
          answer: false,
          hint: 'Check the final phrase: "rather than shortcuts."'
        },
        {
          id: 'q20',
          type: 'fill_blank',
          prompt: 'True wisdom is earned through patience, curiosity, and __________ rather than shortcuts.',
          answer: 'daily practice',
          acceptedAnswers: ['daily practice'],
          hint: 'Look at the three qualities listed in the last sentence.'
        }
      ]
    },
    {
      id: 5,
      title: 'Mystery Grimoire',
      skillTag: 'Mystery & Clues',
      bookImage: './assets/images/book-5.png',
      story:
        'At 8:00 PM, the Golden Crown of Knowledge vanished from its glass case in the North Wing. Three suspects were near the wing that evening: Professor Vance, Lady Mira, and Guard Toby. The glass case was not broken, meaning the thief used the Master Key. Professor Vance was teaching a class in the East Tower from 7:30 PM to 9:00 PM. Guard Toby left his key ring on the front desk at 7:45 PM while checking the garden. Meanwhile, blue ink footprints led from the front desk straight to the North Wing, and Lady Mira had fresh blue ink stains on her gloves.',
      questions: [
        {
          id: 'q21',
          type: 'multiple_choice',
          prompt: 'How did the thief open the glass case?',
          options: [
            'By smashing the glass with a hammer',
            'By using the Master Key',
            'By casting an explosion spell',
            'By picking the lock with a hairpin'
          ],
          answer: 1,
          hint: 'The glass case was not broken—what does the third sentence deduce from that?'
        },
        {
          id: 'q22',
          type: 'multiple_choice',
          prompt: 'Why is Professor Vance innocent?',
          options: [
            'He does not know where the North Wing is',
            'He was sleeping in his room',
            'He was teaching in the East Tower during the theft',
            'He was guarding the garden gate'
          ],
          answer: 2,
          hint: 'Compare the time of the theft (8:00 PM) with Professor Vance\'s schedule.'
        },
        {
          id: 'q23',
          type: 'multiple_choice',
          prompt: 'Who stole the Golden Crown of Knowledge?',
          options: ['Professor Vance', 'Guard Toby', 'Lady Mira', 'Barnaby the Owl'],
          answer: 2,
          hint: 'Connect the blue ink footprints from the front desk to the suspect with matching stains!'
        },
        {
          id: 'q24',
          type: 'fill_blank',
          prompt: 'Guard Toby accidentally left his __________ on the front desk at 7:45 PM.',
          answer: 'key ring',
          acceptedAnswers: ['key ring', 'keyring'],
          hint: 'Check what Guard Toby left behind while checking the garden.'
        },
        {
          id: 'q25',
          type: 'fill_blank',
          prompt: "The clues that proved Lady Mira's guilt were the blue ink footprints and the stains on her __________.",
          answer: 'gloves',
          acceptedAnswers: ['gloves', 'glove'],
          hint: 'Look at the very last word of the mystery passage!'
        }
      ]
    }
  ]
};

  /**
   * 6 Study Scroll Grammar & Reading Topics
   */
  const STUDY_SCROLL_TOPICS = [
    {
      id: 1,
      shortTitle: '1. Introducing Myself',
      title: '1. Introducing Myself',
      explanation: 'Dipakai untuk memperkenalkan diri: nama, umur, tempat tinggal, hobi.',
      patterns: [
        'My name is …',
        'I am … years old.',
        'I live in …',
        'My hobby is …'
      ],
      examples: [
        'Hello! My name is Rina.',
        'I am twelve years old.',
        'I live in Bandung.',
        'My hobby is drawing.'
      ]
    },
    {
      id: 2,
      shortTitle: '2. My Family',
      title: '2. My Family',
      explanation: 'Menyebut anggota keluarga dan pekerjaannya. Pakai my (milikku), his (miliknya, laki-laki), her (miliknya, perempuan).',
      patterns: [
        'This is my + family',
        'He/She is a + job'
      ],
      examples: [
        'This is my father. He is a teacher.',
        'My mother is a nurse. She is kind.',
        'His name is Dani. Her name is Sari.'
      ]
    },
    {
      id: 3,
      shortTitle: '3. Things Around Me',
      title: '3. Things Around Me',
      explanation: 'this/that untuk satu benda (dekat/jauh). these/those untuk banyak benda (dekat/jauh).',
      patterns: [
        'This is a pen.',
        'That is a bag.',
        'These are books.',
        'Those are cats.'
      ],
      examples: [
        'This is my pet. It is a cat.',
        'Those are my shoes.',
        'These are my pencils.'
      ]
    },
    {
      id: 4,
      shortTitle: '4. My Room / My School',
      title: '4. My Room / My School',
      explanation: 'There is untuk satu benda, there are untuk banyak benda. Letak benda: in (di dalam), on (di atas), under (di bawah), next to (di sebelah).',
      patterns: [
        'There is a + benda + tempat',
        'There are + angka + benda + tempat'
      ],
      examples: [
        'There is a bed in my room.',
        'There is a lamp on the desk.',
        'There are three books under the bed.'
      ]
    },
    {
      id: 5,
      shortTitle: '5. My Daily Routine',
      title: '5. My Daily Routine',
      explanation: 'Kegiatan sehari-hari memakai Simple Present. Jam: at six o’clock (jam 6), at half past six (jam 6.30).',
      patterns: [
        'I + kata kerja + at + jam'
      ],
      examples: [
        'I get up at six o’clock.',
        'I go to school at seven.',
        'I study at four.'
      ]
    },
    {
      id: 6,
      shortTitle: '6. Short Messages',
      title: '6. Short Messages',
      explanation: 'Pesan singkat dan pengumuman: ditulis pendek, jelas, ada siapa, apa, kapan, di mana.',
      patterns: [
        'To / From / Message'
      ],
      examples: [
        'To: Dani. Please bring your book tomorrow. From: Rina.',
        'Announcement: School is closed on Friday.'
      ]
    }
  ];

  /**
   * Pre-seeded Basic Writing Practice (Susun Kalimat) — 7 Scramble Sentences
   */
  const SCRAMBLE_PRACTICE_LEVEL = {
    id: 'practice_scramble',
    title: 'Basic Writing Practice',
    skillTag: 'Susun Kalimat',
    bookImage: './assets/images/book-4.png',
    story:
      'Welcome to the Royal Quill Writing Workshop! Practice building clear, accurate English sentences from our 6 Study Scroll topics.\n\nTips: Start with the subject (My name, I, She, There, These, The cat), follow with the verb (is, live, are, get up), and finish with the time, place, or object!',
    questions: [
      {
        id: 'sp1',
        type: 'scramble',
        prompt: 'Susun kata menjadi kalimat yang benar.',
        answer: 'My name is Rina',
        translationHint: 'Nama saya Rina.',
        hint: 'Mulai dengan "My name is ..." untuk memperkenalkan nama.'
      },
      {
        id: 'sp2',
        type: 'scramble',
        prompt: 'Susun kata menjadi kalimat yang benar.',
        answer: 'I live in Bandung',
        translationHint: 'Saya tinggal di Bandung.',
        hint: 'Gunakan pola: I + live + in + kota.'
      },
      {
        id: 'sp3',
        type: 'scramble',
        prompt: 'Susun kata menjadi kalimat yang benar.',
        answer: 'She is a nurse',
        translationHint: 'Dia (perempuan) adalah perawat.',
        hint: 'Gunakan pola: She + is + a + pekerjaan.'
      },
      {
        id: 'sp4',
        type: 'scramble',
        prompt: 'Susun kata menjadi kalimat yang benar.',
        answer: 'There is a lamp on the desk',
        translationHint: 'Ada lampu di atas meja.',
        hint: 'Gunakan "There is a ..." untuk satu benda dan "on" untuk di atas.'
      },
      {
        id: 'sp5',
        type: 'scramble',
        prompt: 'Susun kata menjadi kalimat yang benar.',
        answer: "I get up at six o'clock",
        translationHint: 'Saya bangun jam enam.',
        hint: 'Gunakan pola kegiatan harian: I + kata kerja + at + jam.'
      },
      {
        id: 'sp6',
        type: 'scramble',
        prompt: 'Susun kata menjadi kalimat yang benar.',
        answer: 'These are my books',
        translationHint: 'Ini adalah buku-bukuku.',
        hint: 'Gunakan "These are" untuk benda banyak yang dekat.'
      },
      {
        id: 'sp7',
        type: 'scramble',
        prompt: 'Susun kata menjadi kalimat yang benar.',
        answer: 'The cat is under the bed',
        translationHint: 'Kucing ada di bawah tempat tidur.',
        hint: 'Ingat: "under" berarti di bawah.'
      }
    ]
  };

  /**
   * Returns a fresh deep copy of the default game data.
   */
  function cloneDefaultGameData() {
    return JSON.parse(JSON.stringify(DEFAULT_GAME_DATA));
  }

  /**
   * Returns a fresh deep copy of the 7 default Quick Practice (Susun Kalimat) questions.
   */
  function cloneDefaultPracticeQuestions() {
    return JSON.parse(JSON.stringify(SCRAMBLE_PRACTICE_LEVEL.questions));
  }

  /**
   * Returns a fresh deep copy of the 6 default Study Scroll (Materi) topics.
   */
  function cloneDefaultStudyMaterials() {
    return JSON.parse(JSON.stringify(STUDY_SCROLL_TOPICS));
  }

  ML.DEFAULT_TEACHER_PIN = DEFAULT_TEACHER_PIN;
  ML.DEFAULT_GAME_DATA = DEFAULT_GAME_DATA;
  ML.STUDY_SCROLL_TOPICS = STUDY_SCROLL_TOPICS;
  ML.SCRAMBLE_PRACTICE_LEVEL = SCRAMBLE_PRACTICE_LEVEL;
  ML.cloneDefaultGameData = cloneDefaultGameData;
  ML.cloneDefaultPracticeQuestions = cloneDefaultPracticeQuestions;
  ML.cloneDefaultStudyMaterials = cloneDefaultStudyMaterials;
})(window);
