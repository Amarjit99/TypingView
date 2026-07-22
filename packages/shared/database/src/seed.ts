import { PrismaClient, UserRole, Difficulty, LessonType, KeyboardLayout, AuthProvider, BadgeRarity, AchievementCategory, SubscriptionTier, SubscriptionStatus, CertificateLevel } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const saltRounds = 10;

  // ============================================================
  // USERS (10)
  // ============================================================
  const adminPassword = await bcrypt.hash('Admin123!', saltRounds);
  const teacherPassword = await bcrypt.hash('Teacher123!', saltRounds);
  const userPassword = await bcrypt.hash('Password123!', saltRounds);

  const usersData = [
    { email: 'admin@typingmaster.ai', username: 'admin', displayName: 'Admin', passwordHash: adminPassword, role: UserRole.SUPER_ADMIN, isEmailVerified: true, xp: 999999, coins: 999999, level: 100, bio: 'Platform administrator and typing enthusiast.' },
    { email: 'teacher@typingmaster.ai', username: 'teacher', displayName: 'Teacher', passwordHash: teacherPassword, role: UserRole.TEACHER, isEmailVerified: true, xp: 5000, coins: 2000, level: 15, bio: 'Experienced typing instructor helping students master the keyboard.' },
    { email: 'john.doe@typingmaster.ai', username: 'john.doe', displayName: 'John Doe', passwordHash: userPassword, role: UserRole.STUDENT, isEmailVerified: true, xp: 2500, coins: 800, level: 8, streak: 12, longestStreak: 20, totalLessons: 85, totalTimeTyped: 7200, averageWpm: 52, averageAccuracy: 93.5, bestWpm: 78, bestAccuracy: 97, bio: 'Software developer looking to improve coding speed.' },
    { email: 'jane.smith@typingmaster.ai', username: 'jane.smith', displayName: 'Jane Smith', passwordHash: userPassword, role: UserRole.STUDENT, isEmailVerified: true, xp: 1800, coins: 600, level: 6, streak: 5, longestStreak: 10, totalLessons: 55, totalTimeTyped: 4500, averageWpm: 48, averageAccuracy: 94.2, bestWpm: 72, bestAccuracy: 99, bio: 'Writer and content creator. Speed typing is my superpower.' },
    { email: 'bob.wilson@typingmaster.ai', username: 'bob.wilson', displayName: 'Bob Wilson', passwordHash: userPassword, role: UserRole.STUDENT, isEmailVerified: true, xp: 900, coins: 300, level: 4, streak: 3, longestStreak: 7, totalLessons: 30, totalTimeTyped: 2400, averageWpm: 38, averageAccuracy: 89.5, bestWpm: 55, bestAccuracy: 94, bio: 'College student learning touch typing from scratch.' },
    { email: 'alice.johnson@typingmaster.ai', username: 'alice.johnson', displayName: 'Alice Johnson', passwordHash: userPassword, role: UserRole.STUDENT, isEmailVerified: true, xp: 4200, coins: 1500, level: 12, streak: 25, longestStreak: 45, totalLessons: 140, totalTimeTyped: 10800, averageWpm: 65, averageAccuracy: 96.8, bestWpm: 92, bestAccuracy: 100, bio: 'Competitive typist. Aiming for 100+ WPM!' },
    { email: 'charlie.brown@typingmaster.ai', username: 'charlie.brown', displayName: 'Charlie Brown', passwordHash: userPassword, role: UserRole.STUDENT, isEmailVerified: true, xp: 300, coins: 100, level: 2, streak: 1, longestStreak: 3, totalLessons: 10, totalTimeTyped: 800, averageWpm: 28, averageAccuracy: 85.0, bestWpm: 40, bestAccuracy: 91, bio: 'Just starting my typing journey!' },
    { email: 'diana.ross@typingmaster.ai', username: 'diana.ross', displayName: 'Diana Ross', passwordHash: userPassword, role: UserRole.STUDENT, isEmailVerified: true, xp: 6800, coins: 2500, level: 18, streak: 42, longestStreak: 60, totalLessons: 200, totalTimeTyped: 18000, averageWpm: 72, averageAccuracy: 97.3, bestWpm: 105, bestAccuracy: 100, bio: 'Transcriptionist by day, typing gamer by night.' },
    { email: 'eve.davis@typingmaster.ai', username: 'eve.davis', displayName: 'Eve Davis', passwordHash: userPassword, role: UserRole.STUDENT, isEmailVerified: true, xp: 1500, coins: 500, level: 5, streak: 8, longestStreak: 14, totalLessons: 45, totalTimeTyped: 3600, averageWpm: 42, averageAccuracy: 91.0, bestWpm: 63, bestAccuracy: 96, bio: 'Data entry specialist polishing my skills.' },
    { email: 'frank.miller@typingmaster.ai', username: 'frank.miller', displayName: 'Frank Miller', passwordHash: userPassword, role: UserRole.STUDENT, isEmailVerified: true, xp: 3200, coins: 1100, level: 10, streak: 18, longestStreak: 30, totalLessons: 100, totalTimeTyped: 9000, averageWpm: 58, averageAccuracy: 95.0, bestWpm: 85, bestAccuracy: 99, bio: 'Programmer who believes keyboard shortcuts save lives.' },
  ];

  const createdUsers: Record<string, any> = {};
  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: u,
    });
    createdUsers[u.username] = user;

    await prisma.userSettings.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
  }

  console.log(`  Created ${usersData.length} users`);

  // ============================================================
  // COURSES (3) & LESSONS (15)
  // ============================================================

  const beginnerCourse = await prisma.course.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      title: 'Touch Typing Fundamentals',
      description: 'Master the basics of touch typing. Learn proper finger placement, home row keys, and build a strong foundation for fast and accurate typing.',
      difficulty: Difficulty.BEGINNER,
      category: 'Fundamentals',
      estimatedHours: 5,
      totalLessons: 5,
      order: 1,
      isPublished: true,
      tags: ['beginner', 'fundamentals', 'touch-typing', 'home-row'],
      learningObjectives: ['Learn proper finger placement on home row', 'Master top and bottom row keys', 'Type without looking at the keyboard', 'Achieve 30+ WPM with 90%+ accuracy'],
    },
  });

  const intermediateCourse = await prisma.course.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      title: 'Speed Building Mastery',
      description: 'Increase your typing speed with advanced drills, common word patterns, timed exercises, and endurance-building sessions.',
      difficulty: Difficulty.MEDIUM,
      category: 'Speed',
      estimatedHours: 8,
      totalLessons: 5,
      order: 2,
      isPublished: true,
      tags: ['speed', 'intermediate', 'drills', 'endurance'],
      prerequisites: ['Touch Typing Fundamentals'],
      learningObjectives: ['Type at 60+ WPM consistently', 'Improve finger dexterity and muscle memory', 'Master common word and letter patterns', 'Reduce error rate below 3%'],
    },
  });

  const advancedCourse = await prisma.course.upsert({
    where: { id: '00000000-0000-0000-0000-000000000003' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000003',
      title: 'Code & Keyboard',
      description: 'Type code like a pro. Practice programming syntax, special characters, and rapid code entry for developers.',
      difficulty: Difficulty.HARD,
      category: 'Programming',
      estimatedHours: 10,
      totalLessons: 5,
      order: 3,
      isPublished: true,
      tags: ['code', 'advanced', 'programming', 'syntax', 'special-characters'],
      prerequisites: ['Speed Building Mastery'],
      learningObjectives: ['Type special characters and brackets fluently', 'Write code snippets without looking at keys', 'Achieve 50+ WPM on code typing', 'Master programming language syntax patterns'],
    },
  });

  const courseLessons = [
    // Touch Typing Fundamentals (5 lessons)
    {
      courseId: beginnerCourse.id, order: 1,
      title: 'Home Row Basics',
      description: 'Learn the home row keys (ASDF JKL;) and proper finger placement. Build muscle memory for the foundation of touch typing.',
      difficulty: Difficulty.BEGINNER,
      content: {
        instruction: 'Place your left fingers on A, S, D, F and right fingers on J, K, L, ;. Type each key without looking.',
        text: 'aaa sss ddd fff jjj kkk lll ;;; asdf jkl; asdf jkl; fdsa ;lkj fdsa ;lkj a s d f j k l ; asdf jkl; fdsa ;lkj aaa sss ddd fff jjj kkk lll ;;;',
        warmupText: 'aaaa ssss dddd ffff jjjj kkkk llll ;;;;',
        tips: ['Feel the bumps on F and J to position your index fingers', 'Keep your wrists straight and fingers curved', 'Return fingers to home row after each keystroke'],
        practiceWords: ['as', 'ad', 'sad', 'fad', 'jak', 'lad', 'jade', 'lake', 'flask', 'lads'],
      },
      xpReward: 30, coinReward: 5, requiredAccuracy: 70, requiredWpm: 10,
    },
    {
      courseId: beginnerCourse.id, order: 2,
      title: 'Upper Row Reach',
      description: 'Extend your fingers to the upper row (QWERT YUIOP). Practice reaching up and returning to home row.',
      difficulty: Difficulty.BEGINNER,
      content: {
        instruction: 'From the home row, reach up to type QWERT YUIOP. Keep your other fingers on home row for reference.',
        text: 'qqq www eee rrr ttt yyy uuu iii ooo ppp qwert yuiop qwert yuiop qw er ty ui op qw er ty ui op',
        warmupText: 'qqqq wwww eeee rrrr tttt yyyy uuuu iiii oooo pppp',
        tips: ['Move only the finger needed for each key', 'Your left little finger handles Q, ring handles W, middle handles E, index handles R and T'],
        practiceWords: ['we', 'quit', 'wire', 'type', 'write', 'quite', 'quote', 'purpose', 'required', 'tour'],
      },
      xpReward: 35, coinReward: 8, requiredAccuracy: 75, requiredWpm: 12,
    },
    {
      courseId: beginnerCourse.id, order: 3,
      title: 'Lower Row Stretch',
      description: 'Reach down to the lower row (ZXCVB NM,./). Build dexterity for the least-used keys.',
      difficulty: Difficulty.BEGINNER,
      content: {
        instruction: 'From home row, stretch your fingers down to reach ZXCVB NM,./. Focus on accuracy over speed.',
        text: 'zzz xxx ccc vvv bbb nnn mmm ,,, ... /// zxcvb nm,./ zxcvb nm,./ zx cv bn m, .z xc vb nm ,.',
        warmupText: 'zzzz xxxx cccc vvvv bbbb nnnn mmmm ,,,, .... ////',
        tips: ['Your left index finger handles V and B', 'Right index handles N and M', 'Keep your thumbs on the space bar at all times'],
        practiceWords: ['box', 'van', 'man', 'zebra', 'mix', 'buzz', 'xray', 'zombie', 'vibe', 'cave'],
      },
      xpReward: 35, coinReward: 8, requiredAccuracy: 75, requiredWpm: 12,
    },
    {
      courseId: beginnerCourse.id, order: 4,
      title: 'Number Row',
      description: 'Master the number row (1234567890). Essential for data entry and coding.',
      difficulty: Difficulty.EASY,
      content: {
        instruction: 'Reach up and slightly left/right from home row to type numbers. Practice shifting between letters and numbers.',
        text: '111 222 333 444 555 666 777 888 999 000 123 456 7890 13579 24680 1234567890 0987654321',
        warmupText: '1111 2222 3333 4444 5555 6666 7777 8888 9999 0000',
        tips: ['Top row keys need a bigger reach than upper row letters', 'Practice the shift-key combination for symbols above numbers'],
        practiceWords: ['test123', 'code42', 'room101', 'agent007', 'page99', 'space42', 'level5'],
      },
      xpReward: 40, coinReward: 10, requiredAccuracy: 78, requiredWpm: 14,
    },
    {
      courseId: beginnerCourse.id, order: 5,
      title: 'Full Keyboard Warmup',
      description: 'Combine all rows into a comprehensive typing warmup. Use all fingers and build confidence.',
      difficulty: Difficulty.EASY,
      content: {
        instruction: 'Type the following paragraphs using proper finger placement on all rows. Focus on maintaining rhythm.',
        text: 'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. The five boxing wizards jump quickly. How vexingly quick daft zebras jump. Sphinx of black quartz, judge my vow. Waltz, bad nymph, for quick jigs vex. Glib jocks quiz nymph to vex dwarf.',
        warmupText: 'the quick brown fox jumps over the lazy dog the quick brown fox jumps over the lazy dog',
        tips: ['Maintain a steady rhythm', 'Look at the text, not your hands', 'Breathe evenly and relax your shoulders'],
        practiceWords: ['brown', 'quick', 'jumps', 'lazy', 'zebra', 'waltz', 'sphinx', 'jigsaw', 'vortex', 'crypt'],
      },
      xpReward: 50, coinReward: 15, requiredAccuracy: 80, requiredWpm: 16,
    },
    // Speed Building Mastery (5 lessons)
    {
      courseId: intermediateCourse.id, order: 1,
      title: 'Speed Foundation',
      description: 'Build your speed foundation with high-frequency word drills and common letter combinations.',
      difficulty: Difficulty.MEDIUM,
      content: {
        instruction: 'Type each word as quickly as possible while maintaining accuracy. Focus on common letter pairs.',
        text: 'the and for are not you all can had her one two three four five six seven eight nine ten this that with from have they what when where which their there',
        warmupText: 'the and for are not you all can had her the and for are not you',
        tips: ['Look ahead at upcoming words', 'Type in phrases, not individual letters', 'Minimize finger travel distance'],
        practiceWords: ['the', 'and', 'for', 'are', 'not', 'you', 'all', 'can', 'had', 'her', 'this', 'that', 'with', 'from', 'have'],
      },
      xpReward: 60, coinReward: 15, requiredAccuracy: 82, requiredWpm: 25,
    },
    {
      courseId: intermediateCourse.id, order: 2,
      title: 'Endurance Builder',
      description: 'Build typing endurance with longer passages. Maintain speed and accuracy over extended periods.',
      difficulty: Difficulty.MEDIUM,
      content: {
        instruction: 'Type the full passage without stopping. Focus on maintaining consistent speed throughout.',
        text: 'Typing is a skill that improves with regular practice. The key to success is consistency and proper technique. Set aside time each day to practice, and you will see steady improvement in both speed and accuracy. Remember to maintain good posture and take breaks when needed.',
        warmupText: 'The key to success is consistency and proper technique. Consistency and proper technique.',
        tips: ['Pace yourself for the long passage', 'Take micro-breaks between sentences', 'Keep a steady breathing pattern'],
        practiceWords: ['practice', 'consistency', 'technique', 'improvement', 'posture', 'regular', 'steady', 'accuracy', 'maintain', 'passage'],
      },
      xpReward: 70, coinReward: 20, requiredAccuracy: 85, requiredWpm: 30,
    },
    {
      courseId: intermediateCourse.id, order: 3,
      title: 'Rhythm & Flow',
      description: 'Develop typing rhythm and flow with poetic and rhythmic passages.',
      difficulty: Difficulty.MEDIUM,
      content: {
        instruction: 'Type these rhythmic passages. Focus on finding a comfortable cadence and maintaining it.',
        text: 'The winds of change are blowing strong across the open plain. Every moment brings a new beginning, a fresh start, a chance to grow. Like the river flowing to the sea, keep moving forward endlessly. Each keystroke tells a story of determination and grace.',
        warmupText: 'The winds of change are blowing strong the winds of change are blowing strong',
        tips: ['Find the rhythm in the words', 'Type in sync with the beat of the sentence', 'Relax your grip on the keyboard'],
        practiceWords: ['blowing', 'across', 'plain', 'moment', 'beginning', 'flowing', 'moving', 'forward', 'endlessly', 'determination'],
      },
      xpReward: 75, coinReward: 20, requiredAccuracy: 85, requiredWpm: 32,
    },
    {
      courseId: intermediateCourse.id, order: 4,
      title: 'Combo Drills',
      description: 'Challenge yourself with mixed-case, punctuation-rich passages combining all your skills.',
      difficulty: Difficulty.MEDIUM,
      content: {
        instruction: 'Type carefully through these challenging passages with punctuation, capitals, and varied sentence structures.',
        text: 'Dr. Smith said, "The experiment was a success!" However, the results weren\'t what we expected. Meanwhile, the team\'s progress was impressive: 85% accuracy on the first try! Could this be the breakthrough we\'ve been waiting for?',
        warmupText: 'Dr. Smith said, "The experiment was a success!" Dr. Smith said...',
        tips: ['Use the shift key with the correct opposite hand', 'Anticipate punctuation and prepare finger positions'],
        practiceWords: ['however', 'meanwhile', 'impressive', 'breakthrough', 'experiment', "wasn't", "we've", 'progress', 'results', 'accuracy'],
      },
      xpReward: 80, coinReward: 25, requiredAccuracy: 85, requiredWpm: 30,
    },
    {
      courseId: intermediateCourse.id, order: 5,
      title: 'Speed Test Prep',
      description: 'Prepare for speed tests with timed sprint passages. Push your limits.',
      difficulty: Difficulty.HARD,
      content: {
        instruction: 'Type as fast and accurately as you can. This timed sprint will help you prepare for speed tests.',
        text: 'Speed comes from practice and proper technique. Focus on accuracy first; speed will follow naturally. Keep your eyes on the text and your fingers on the home row. Breathe steadily and trust your muscle memory. Every great typist started where you are now. Keep practicing and you will achieve your goals.',
        warmupText: 'Speed comes from practice and proper technique. Speed comes from practice.',
        tips: ['Don\'t sacrifice accuracy for speed', 'Trust your muscle memory', 'Stay relaxed and focused'],
        practiceWords: ['practice', 'technique', 'naturally', 'achieve', 'muscle', 'memory', 'steadily', 'focused', 'relaxed', 'goals'],
      },
      xpReward: 100, coinReward: 30, requiredAccuracy: 80, requiredWpm: 35,
    },
    // Code & Keyboard (5 lessons)
    {
      courseId: advancedCourse.id, order: 1,
      title: 'Syntax Sprint',
      description: 'Type programming syntax rapidly. Master semicolons, parentheses, braces, and common keywords.',
      difficulty: Difficulty.HARD,
      content: {
        instruction: 'Type the code snippets exactly as shown. Pay close attention to brackets, semicolons, and indentation.',
        text: 'function hello() {\n  console.log("Hello, World!");\n  return true;\n}\n\nif (x > 0 && y < 10) {\n  for (let i = 0; i < n; i++) {\n    total += arr[i];\n  }\n}',
        warmupText: 'function hello() { console.log("Hello"); return true; }',
        tips: ['Use your left little finger for Shift and Ctrl', 'Right little finger handles Enter and Shift', 'Practice bracket pairs together: () {} [] <>'],
        practiceWords: ['function', 'console', 'return', 'if else', 'for loop', 'while', 'typeof', 'instanceof', 'prototype', 'callback'],
      },
      xpReward: 90, coinReward: 25, requiredAccuracy: 85, requiredWpm: 20,
    },
    {
      courseId: advancedCourse.id, order: 2,
      title: 'Bracket Burst',
      description: 'Master all bracket types: parentheses, curly braces, square brackets, angle brackets, and their combinations.',
      difficulty: Difficulty.HARD,
      content: {
        instruction: 'Type these bracket-heavy code patterns. Accuracy with brackets is critical for compiling code.',
        text: 'const result = arr.map((x) => x * 2).filter((x) => x > 10);\n\nconst config = {\n  theme: {\n    colors: ["red", "blue", "green"],\n    fonts: [{ name: "Arial", size: 14 }],\n  },\n};\n\nif (a && (b || c) && !(d === e)) {}',
        warmupText: '((())) {{{}}} [[[]]] <<<>>> () {} [] <> () {} [] <>',
        tips: ['Type opening bracket with the finger for that key, then immediately reach for closing bracket', 'Curly braces: shift with left pinky, press [ or ] with right'],
        practiceWords: ['()', '{}', '[]', '<>', '=>', '() =>', '{} =>', '({[]})', 'array[1]', 'object.key'],
      },
      xpReward: 95, coinReward: 25, requiredAccuracy: 88, requiredWpm: 18,
    },
    {
      courseId: advancedCourse.id, order: 3,
      title: 'Operator Overload',
      description: 'Type all programming operators rapidly: arithmetic, comparison, logical, and assignment operators.',
      difficulty: Difficulty.EXPERT,
      content: {
        instruction: 'Type these operator-heavy expressions. Accuracy is essential for correct logic.',
        text: 'const sum = a + b * c / d - e % f;\nconst isEqual = (x === y) && (z !== w);\nconst bitwise = (n >> 2) | (m << 1) & 0xFF;\nconst ternary = age >= 18 ? "adult" : "minor";\nconst increment = counter += 1;',
        warmupText: '= + - * / % ++ -- === !== && || << >> & | ^ ~ !',
        tips: ['= is right pinky, + = shift + = (left pinky shift)', '- is right pinky, * = shift + 8', 'For && prepare both fingers: left shift + 7 and then repeat'],
        practiceWords: ['>=', '<=', '===', '!==', '&&', '||', '=>', '++', '--', '<<'],
      },
      xpReward: 100, coinReward: 30, requiredAccuracy: 88, requiredWpm: 18,
    },
    {
      courseId: advancedCourse.id, order: 4,
      title: 'Code Blocks',
      description: 'Type full code blocks with proper indentation. Practice class, method, and control flow structures.',
      difficulty: Difficulty.EXPERT,
      content: {
        instruction: 'Type these multi-line code blocks. Maintain proper indentation and line breaks.',
        text: 'class UserManager {\n  constructor(database) {\n    this.db = database;\n    this.cache = new Map();\n  }\n\n  async getUser(id) {\n    if (this.cache.has(id)) {\n      return this.cache.get(id);\n    }\n    const user = await this.db.findUnique({\n      where: { id },\n      select: { name: true, email: true },\n    });\n    this.cache.set(id, user);\n    return user;\n  }\n}',
        warmupText: 'class MyClass { constructor() { this.value = 0; } }',
        tips: ['Use Tab for indentation, not multiple spaces', 'Type closing brace immediately after opening brace, then go back between them'],
        practiceWords: ['class', 'constructor', 'async', 'await', 'extends', 'implements', 'interface', 'private', 'public', 'static'],
      },
      xpReward: 110, coinReward: 35, requiredAccuracy: 88, requiredWpm: 20,
    },
    {
      courseId: advancedCourse.id, order: 5,
      title: 'Final Challenge',
      description: 'The ultimate coding typing challenge. Combine everything: syntax, operators, brackets, and code structure.',
      difficulty: Difficulty.EXPERT,
      content: {
        instruction: 'Type this complete React component. This is the final challenge combining all your coding typing skills.',
        text: 'import React, { useState, useEffect } from "react";\n\ninterface Props {\n  initial: number;\n  onChange: (val: number) => void;\n}\n\nconst Counter: React.FC<Props> = ({ initial, onChange }) => {\n  const [count, setCount] = useState<number>(initial);\n\n  useEffect(() => {\n    const timer = setInterval(() => {\n      setCount((prev) => prev + 1);\n    }, 1000);\n    return () => clearInterval(timer);\n  }, []);\n\n  return (\n    <div className="counter">\n      <h2>Count: {count}</h2>\n      <button onClick={() => onChange(count)}>Update</button>\n    </div>\n  );\n};\n\nexport default Counter;',
        warmupText: 'import React from "react"; import { useState } from "react";',
        tips: ['JSX combines HTML-like syntax with JavaScript expressions', 'Type closing tags immediately after opening tags', 'Remember that <> and </> need opposite shift patterns'],
        practiceWords: ['import', 'export', 'default', 'interface', 'useState', 'useEffect', 'component', 'return', 'onClick', 'className'],
      },
      xpReward: 150, coinReward: 50, requiredAccuracy: 85, requiredWpm: 22,
    },
  ];

  for (const lesson of courseLessons) {
    await prisma.courseLesson.create({ data: lesson });
  }

  console.log('  Created 3 courses with 15 lessons');

  // ============================================================
  // SUBSCRIPTION PLANS (4)
  // ============================================================

  const plans = [
    {
      tier: SubscriptionTier.FREE, name: 'Free', description: 'Get started with basic typing practice. Perfect for casual learners.',
      price: 0, currency: 'USD', interval: 'monthly', isPopular: false,
      features: [
        { key: 'lessons_per_day', name: 'Daily Lessons', value: 10, isEnabled: true },
        { key: 'basic_stats', name: 'Basic Statistics', value: true, isEnabled: true },
        { key: 'ai_coach', name: 'AI Coach', value: false, isEnabled: false },
        { key: 'multiplayer', name: 'Multiplayer', value: false, isEnabled: false },
        { key: 'certificates', name: 'Certificates', value: false, isEnabled: false },
        { key: 'story_mode', name: 'Story Mode', value: false, isEnabled: false },
      ],
    },
    {
      tier: SubscriptionTier.BASIC, name: 'Basic', description: 'Unlock unlimited lessons and detailed analytics.',
      price: 9.99, currency: 'USD', interval: 'monthly', isPopular: false,
      features: [
        { key: 'lessons_per_day', name: 'Daily Lessons', value: -1, isEnabled: true },
        { key: 'detailed_analytics', name: 'Detailed Analytics', value: true, isEnabled: true },
        { key: 'ai_coach', name: 'AI Coach', value: true, isEnabled: true },
        { key: 'multiplayer', name: 'Multiplayer', value: false, isEnabled: false },
        { key: 'certificates', name: 'Certificates', value: false, isEnabled: false },
        { key: 'story_mode', name: 'Story Mode', value: false, isEnabled: false },
      ],
    },
    {
      tier: SubscriptionTier.PRO, name: 'Pro', description: 'The full TypingMaster AI experience. AI coach, multiplayer, certificates, and more.',
      price: 19.99, currency: 'USD', interval: 'monthly', isPopular: true,
      features: [
        { key: 'lessons_per_day', name: 'Daily Lessons', value: -1, isEnabled: true },
        { key: 'ai_coach', name: 'AI Coach', value: true, isEnabled: true },
        { key: 'multiplayer', name: 'Multiplayer', value: true, isEnabled: true },
        { key: 'certificates', name: 'Certificates', value: true, isEnabled: true },
        { key: 'story_mode', name: 'Story Mode', value: true, isEnabled: true },
        { key: 'advanced_analytics', name: 'Advanced Analytics', value: true, isEnabled: true },
        { key: 'custom_lessons', name: 'Custom Lessons', value: true, isEnabled: true },
      ],
    },
    {
      tier: SubscriptionTier.ENTERPRISE, name: 'Enterprise', description: 'Complete solution for schools, teams, and organizations.',
      price: 49.99, currency: 'USD', interval: 'monthly', isPopular: false,
      maxUsers: 500, maxStudents: 250, maxCourses: 50,
      features: [
        { key: 'lessons_per_day', name: 'Daily Lessons', value: -1, isEnabled: true },
        { key: 'ai_coach', name: 'AI Coach', value: true, isEnabled: true },
        { key: 'multiplayer', name: 'Multiplayer', value: true, isEnabled: true },
        { key: 'certificates', name: 'Certificates', value: true, isEnabled: true },
        { key: 'story_mode', name: 'Story Mode', value: true, isEnabled: true },
        { key: 'team_management', name: 'Team Management', value: true, isEnabled: true },
        { key: 'custom_content', name: 'Custom Content', value: true, isEnabled: true },
        { key: 'priority_support', name: 'Priority Support', value: true, isEnabled: true },
      ],
    },
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { tier_interval: { tier: plan.tier, interval: plan.interval } },
      update: plan,
      create: plan,
    });
  }

  console.log('  Created 4 subscription plans');

  // ============================================================
  // SUBSCRIPTION FOR ADMIN
  // ============================================================

  const freePlan = await prisma.subscriptionPlan.findFirst({ where: { tier: SubscriptionTier.FREE } });
  if (freePlan) {
    await prisma.subscription.upsert({
      where: { userId: createdUsers['admin'].id },
      update: {},
      create: {
        userId: createdUsers['admin'].id,
        tier: SubscriptionTier.FREE,
        status: SubscriptionStatus.ACTIVE,
        startDate: new Date(),
        planId: freePlan.id,
        features: freePlan.features as any[],
      },
    });
  }

  console.log('  Created subscription for admin');

  // ============================================================
  // ACHIEVEMENTS (10)
  // ============================================================

  const achievements = [
    { name: 'First Steps', description: 'Complete your first typing lesson', icon: 'rocket', category: AchievementCategory.LESSONS, xpReward: 50, coinReward: 25, criteria: { type: 'lessons_completed', condition: 'gte', value: 1 }, rarity: BadgeRarity.COMMON, order: 1 },
    { name: 'Speed Demon', description: 'Reach 60 WPM on any lesson', icon: 'zap', category: AchievementCategory.SPEED, xpReward: 200, coinReward: 100, criteria: { type: 'wpm', condition: 'gte', value: 60 }, rarity: BadgeRarity.UNCOMMON, order: 2 },
    { name: 'Accuracy King', description: 'Achieve 98% accuracy in a single lesson', icon: 'bullseye', category: AchievementCategory.ACCURACY, xpReward: 150, coinReward: 75, criteria: { type: 'accuracy', condition: 'gte', value: 98 }, rarity: BadgeRarity.UNCOMMON, order: 3 },
    { name: 'Marathon', description: 'Complete 50 lessons total', icon: 'award', category: AchievementCategory.LESSONS, xpReward: 300, coinReward: 150, criteria: { type: 'lessons_completed', condition: 'gte', value: 50 }, rarity: BadgeRarity.RARE, order: 4 },
    { name: 'Streak Master', description: 'Maintain a 7-day practice streak', icon: 'flame', category: AchievementCategory.STREAK, xpReward: 100, coinReward: 50, criteria: { type: 'streak', condition: 'gte', value: 7 }, rarity: BadgeRarity.UNCOMMON, order: 5 },
    { name: 'Social Butterfly', description: 'Complete 10 multiplayer matches', icon: 'users', category: AchievementCategory.MULTIPLAYER, xpReward: 250, coinReward: 125, criteria: { type: 'multiplayer_matches', condition: 'gte', value: 10 }, rarity: BadgeRarity.UNCOMMON, order: 6 },
    { name: 'Course Champion', description: 'Complete all lessons in a course', icon: 'graduation-hat', category: AchievementCategory.LESSONS, xpReward: 400, coinReward: 200, criteria: { type: 'course_completed', condition: 'gte', value: 1 }, rarity: BadgeRarity.RARE, order: 7 },
    { name: 'Perfectionist', description: 'Achieve 100% accuracy on any lesson', icon: 'star', category: AchievementCategory.ACCURACY, xpReward: 500, coinReward: 250, criteria: { type: 'accuracy', condition: 'gte', value: 100 }, rarity: BadgeRarity.EPIC, hidden: true, order: 8 },
    { name: 'Night Owl', description: 'Practice typing after midnight', icon: 'moon', category: AchievementCategory.SPECIAL, xpReward: 75, coinReward: 35, criteria: { type: 'late_session', condition: 'gte', value: 1 }, rarity: BadgeRarity.COMMON, order: 9 },
    { name: 'Linguist', description: 'Complete lessons in 2 or more languages', icon: 'globe', category: AchievementCategory.SPECIAL, xpReward: 200, coinReward: 100, criteria: { type: 'languages', condition: 'gte', value: 2 }, rarity: BadgeRarity.UNCOMMON, order: 10 },
  ];

  for (const achievement of achievements) {
    await prisma.achievement.upsert({
      where: { name: achievement.name },
      update: achievement,
      create: achievement,
    });
  }

  console.log('  Created 10 achievements');

  // ============================================================
  // SAMPLE TYPING RESULTS
  // ============================================================

  const lessonIds = await prisma.lesson.findMany({ select: { id: true }, take: 3 });
  const sampleResults = [
    { username: 'john.doe', wpm: 52, rawWpm: 56, accuracy: 94.5, correctChars: 215, incorrectChars: 12, missedChars: 3, totalChars: 230, timeSeconds: 60, wordsTyped: 52, difficulty: Difficulty.EASY, lessonType: LessonType.PARAGRAPH, keyboardLayout: KeyboardLayout.QWERTY, textLength: 230, consistency: 91.2, xpEarned: 30, coinsEarned: 10 },
    { username: 'john.doe', wpm: 45, rawWpm: 50, accuracy: 92.0, correctChars: 180, incorrectChars: 15, missedChars: 5, totalChars: 200, timeSeconds: 60, wordsTyped: 45, difficulty: Difficulty.MEDIUM, lessonType: LessonType.TIMED, keyboardLayout: KeyboardLayout.QWERTY, textLength: 200, consistency: 88.5, xpEarned: 25, coinsEarned: 8 },
    { username: 'john.doe', wpm: 58, rawWpm: 62, accuracy: 96.3, correctChars: 240, incorrectChars: 9, missedChars: 2, totalChars: 251, timeSeconds: 60, wordsTyped: 58, difficulty: Difficulty.EASY, lessonType: LessonType.QUOTE, keyboardLayout: KeyboardLayout.QWERTY, textLength: 251, consistency: 94.0, xpEarned: 35, coinsEarned: 12 },
    { username: 'john.doe', wpm: 65, rawWpm: 70, accuracy: 93.8, correctChars: 280, incorrectChars: 18, missedChars: 4, totalChars: 302, timeSeconds: 60, wordsTyped: 65, difficulty: Difficulty.MEDIUM, lessonType: LessonType.TIMED, keyboardLayout: KeyboardLayout.QWERTY, textLength: 302, consistency: 90.1, xpEarned: 40, coinsEarned: 15 },
    { username: 'john.doe', wpm: 50, rawWpm: 54, accuracy: 95.0, correctChars: 200, incorrectChars: 10, missedChars: 2, totalChars: 212, timeSeconds: 60, wordsTyped: 50, difficulty: Difficulty.EASY, lessonType: LessonType.PARAGRAPH, keyboardLayout: KeyboardLayout.QWERTY, textLength: 212, consistency: 92.8, xpEarned: 30, coinsEarned: 10 },
    { username: 'jane.smith', wpm: 48, rawWpm: 52, accuracy: 96.0, correctChars: 195, incorrectChars: 8, missedChars: 2, totalChars: 205, timeSeconds: 60, wordsTyped: 48, difficulty: Difficulty.EASY, lessonType: LessonType.QUOTE, keyboardLayout: KeyboardLayout.QWERTY, textLength: 205, consistency: 93.5, xpEarned: 30, coinsEarned: 10 },
    { username: 'jane.smith', wpm: 55, rawWpm: 59, accuracy: 94.2, correctChars: 220, incorrectChars: 13, missedChars: 3, totalChars: 236, timeSeconds: 60, wordsTyped: 55, difficulty: Difficulty.MEDIUM, lessonType: LessonType.PARAGRAPH, keyboardLayout: KeyboardLayout.QWERTY, textLength: 236, consistency: 91.0, xpEarned: 35, coinsEarned: 12 },
    { username: 'jane.smith', wpm: 62, rawWpm: 67, accuracy: 97.5, correctChars: 260, incorrectChars: 6, missedChars: 1, totalChars: 267, timeSeconds: 60, wordsTyped: 62, difficulty: Difficulty.MEDIUM, lessonType: LessonType.TIMED, keyboardLayout: KeyboardLayout.QWERTY, textLength: 267, consistency: 95.2, xpEarned: 45, coinsEarned: 18 },
  ];

  for (const r of sampleResults) {
    const user = createdUsers[r.username];
    if (!user) continue;
    await prisma.typingResult.create({
      data: {
        userId: user.id,
        lessonId: lessonIds[Math.floor(Math.random() * lessonIds.length)]?.id ?? undefined,
        wpm: r.wpm,
        rawWpm: r.rawWpm,
        accuracy: r.accuracy,
        correctChars: r.correctChars,
        incorrectChars: r.incorrectChars,
        missedChars: r.missedChars,
        totalChars: r.totalChars,
        timeSeconds: r.timeSeconds,
        wordsTyped: r.wordsTyped,
        difficulty: r.difficulty,
        lessonType: r.lessonType,
        keyboardLayout: r.keyboardLayout,
        textLength: r.textLength,
        consistency: r.consistency,
        xpEarned: r.xpEarned,
        coinsEarned: r.coinsEarned,
      },
    });
  }

  console.log('  Created 8 sample typing results');

  // ============================================================
  // MISSIONS, QUESTS, SPIN WHEEL REWARDS, TREASURE BOXES
  // ============================================================

  const missions = [
    { title: 'The Awakening', description: 'Complete your first 3 typing lessons to awaken your typing potential.', chapter: 1, stage: 1, objectives: [{ type: 'lessons_completed', target: 3, description: 'Complete 3 lessons' }], rewards: { xp: 100, coins: 50 }, xpReward: 100, coinReward: 50, story: 'You wake up in the world of Typana. The ancient keyboard awaits your touch. Complete your first lessons to begin your journey.', order: 1 },
    { title: 'Speed Rising', description: 'Achieve 40 WPM on any lesson.', chapter: 1, stage: 2, objectives: [{ type: 'wpm', target: 40, description: 'Reach 40 WPM' }], rewards: { xp: 150, coins: 75 }, xpReward: 150, coinReward: 75, story: 'Your fingers begin to move faster. The keys respond to your growing confidence. Push harder!', order: 2 },
    { title: 'The Accuracy Trial', description: 'Complete a lesson with 95% or higher accuracy.', chapter: 2, stage: 1, objectives: [{ type: 'accuracy', target: 95, description: 'Reach 95% accuracy' }], rewards: { xp: 200, coins: 100 }, xpReward: 200, coinReward: 100, story: 'Speed without accuracy is chaos. The ancient masters demand precision. Prove your control.', order: 3 },
    { title: 'Marathon Runner', description: 'Complete 20 lessons in total.', chapter: 2, stage: 2, objectives: [{ type: 'lessons_completed', target: 20, description: 'Complete 20 lessons' }], rewards: { xp: 300, coins: 150 }, xpReward: 300, coinReward: 150, story: 'The path is long, but your determination is unwavering. Keep typing, keep growing.', order: 4 },
    { title: 'The Social Network', description: 'Send a friend request and complete a multiplayer match.', chapter: 3, stage: 1, objectives: [{ type: 'friend_request', target: 1, description: 'Send a friend request' }, { type: 'multiplayer_match', target: 1, description: 'Complete a multiplayer match' }], rewards: { xp: 250, coins: 125 }, xpReward: 250, coinReward: 125, story: 'No typist is an island. Connect with others and prove your skills in the arena.', order: 5 },
  ];

  for (const m of missions) {
    await prisma.mission.create({ data: m });
  }

  console.log('  Created 5 missions');

  const quests = [
    { title: 'Daily Drills', description: 'Complete 3 lessons today.', objectives: [{ type: 'lessons_completed', target: 3 }], rewards: { xp: 75, coins: 30 }, xpReward: 75, coinReward: 30, isDaily: true, isWeekly: false, timeLimit: 86400 },
    { title: 'Accuracy Focus', description: 'Complete a lesson with at least 97% accuracy.', objectives: [{ type: 'accuracy', target: 97 }], rewards: { xp: 100, coins: 40 }, xpReward: 100, coinReward: 40, isDaily: true, isWeekly: false, timeLimit: 86400 },
    { title: 'Speed Runner', description: 'Type at 50+ WPM in any lesson.', objectives: [{ type: 'wpm', target: 50 }], rewards: { xp: 120, coins: 50 }, xpReward: 120, coinReward: 50, isDaily: false, isWeekly: true, timeLimit: 604800 },
    { title: 'Weekly Warrior', description: 'Complete 15 lessons this week.', objectives: [{ type: 'lessons_completed', target: 15 }], rewards: { xp: 300, coins: 120 }, xpReward: 300, coinReward: 120, isDaily: false, isWeekly: true, timeLimit: 604800 },
  ];

  for (const q of quests) {
    await prisma.quest.create({ data: q });
  }

  console.log('  Created 4 quests');

  const spinRewards = [
    { type: 'xp', value: '50', label: '50 XP', weight: 25, minLevel: 1 },
    { type: 'xp', value: '100', label: '100 XP', weight: 20, minLevel: 1 },
    { type: 'xp', value: '200', label: '200 XP', weight: 10, minLevel: 5 },
    { type: 'coins', value: '25', label: '25 Coins', weight: 25, minLevel: 1 },
    { type: 'coins', value: '50', label: '50 Coins', weight: 15, minLevel: 1 },
    { type: 'coins', value: '100', label: '100 Coins', weight: 5, minLevel: 10 },
    { type: 'badge', value: 'spin_master', label: 'Spin Master Badge', weight: 1, minLevel: 15 },
    { type: 'item', value: 'xp_boost', label: '2x XP Boost (1 hour)', weight: 5, minLevel: 5 },
    { type: 'item', value: 'coin_multiplier', label: '3x Coin Multiplier (30 min)', weight: 3, minLevel: 8 },
  ];

  for (const sr of spinRewards) {
    await prisma.spinWheelReward.create({ data: sr });
  }

  console.log('  Created 5 spin wheel rewards');

  const treasureBoxes = [
    { name: 'Wooden Crate', description: 'A simple wooden crate with basic supplies.', type: 'common', rarity: 'COMMON', minLevel: 1, rewards: [{ type: 'xp', amount: 25, probability: 0.8 }, { type: 'coins', amount: 10, probability: 0.6 }], costCoins: 0 },
    { name: 'Silver Chest', description: 'A shiny silver chest with valuable items.', type: 'rare', rarity: 'RARE', minLevel: 5, rewards: [{ type: 'xp', amount: 100, probability: 0.7 }, { type: 'coins', amount: 50, probability: 0.6 }, { type: 'badge', id: 'silver_chest', probability: 0.1 }], costCoins: 100 },
    { name: 'Golden Vault', description: 'A legendary golden vault overflowing with riches.', type: 'legendary', rarity: 'LEGENDARY', minLevel: 15, rewards: [{ type: 'xp', amount: 500, probability: 0.9 }, { type: 'coins', amount: 250, probability: 0.8 }, { type: 'badge', id: 'golden_vault', probability: 0.3 }, { type: 'title', id: 'treasure_hunter', probability: 0.1 }], costCoins: 500 },
  ];

  for (const tb of treasureBoxes) {
    await prisma.treasureBox.create({ data: tb });
  }

  console.log('  Created 3 treasure boxes');

  // ============================================================
  // EVENTS (2)
  // ============================================================

  const now = new Date();
  const oneWeekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const oneWeekStart = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000 - 86400000);
  const twoWeeksLater = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const twoWeeksStart = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000 - 86400000);

  await prisma.event.create({
    data: {
      title: 'Summer Typing Championship',
      description: 'Compete against the best typists in the world! Race through challenging passages and climb the leaderboard. Top 10 finishers win exclusive badges and prizes.',
      type: 'competition',
      status: 'UPCOMING',
      startDate: oneWeekStart,
      endDate: oneWeekLater,
      rewards: { badge: 'summer_champion_2025', xp: 1000, coins: 500, title: 'Summer Typing Champion' },
      rules: ['Must complete all 3 rounds', 'Minimum 60 WPM to qualify', 'No external tools allowed'],
      maxParticipants: 100,
      isFeatured: true,
    },
  });

  await prisma.event.create({
    data: {
      title: 'Weekend Challenge: Code Sprint',
      description: 'A 48-hour code typing marathon. Type through programming challenges in JavaScript, Python, and TypeScript. Fastest coders win!',
      type: 'themed',
      status: 'UPCOMING',
      startDate: twoWeeksStart,
      endDate: twoWeeksLater,
      rewards: { badge: 'code_sprint_master', xp: 1500, coins: 750, title: 'Code Sprint Champion' },
      rules: ['Code typing only', 'Minimum 80% accuracy required', 'All levels welcome'],
      maxParticipants: 200,
      isFeatured: true,
    },
  });

  console.log('  Created 2 events');

  // ============================================================
  // FEATURE FLAGS
  // ============================================================

  const flags = [
    { key: 'multiplayer', name: 'Multiplayer Mode', enabled: true },
    { key: 'ai_coach', name: 'AI Coach', enabled: true },
    { key: 'story_mode', name: 'Story Mode', enabled: true },
    { key: 'certificates', name: 'Certificates', enabled: true },
    { key: 'code_typing', name: 'Code Typing', enabled: true },
    { key: 'dark_mode', name: 'Dark Mode', enabled: true },
    { key: 'leaderboard', name: 'Leaderboard', enabled: true },
    { key: 'achievements', name: 'Achievements System', enabled: true },
    { key: 'missions', name: 'Missions & Quests', enabled: true },
    { key: 'spin_wheel', name: 'Spin Wheel', enabled: true },
    { key: 'treasure_boxes', name: 'Treasure Boxes', enabled: true },
    { key: 'events', name: 'Events System', enabled: true },
    { key: 'notifications', name: 'Notifications', enabled: true },
    { key: 'organizations', name: 'Organizations', enabled: true },
    { key: 'subscriptions', name: 'Subscription Plans', enabled: true },
  ];

  for (const flag of flags) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: flag,
      create: flag,
    });
  }

  console.log('  Created 15 feature flags');

  // ============================================================
  // SYSTEM SETTINGS
  // ============================================================

  const systemSettings = [
    { key: 'site_name', value: 'TypingMaster AI', type: 'string', category: 'general' },
    { key: 'site_description', value: 'Master your typing skills with AI-powered lessons, games, and challenges.', type: 'string', category: 'general' },
    { key: 'default_language', value: 'en', type: 'string', category: 'localization' },
    { key: 'max_upload_size', value: '10485760', type: 'number', category: 'storage' },
    { key: 'session_timeout', value: '3600', type: 'number', category: 'security' },
    { key: 'max_login_attempts', value: '5', type: 'number', category: 'security' },
    { key: 'maintenance_mode', value: 'false', type: 'boolean', category: 'system' },
    { key: 'registration_open', value: 'true', type: 'boolean', category: 'system' },
    { key: 'default_theme', value: 'system', type: 'string', category: 'general' },
    { key: 'support_email', value: 'support@typingmaster.ai', type: 'string', category: 'general' },
  ];

  for (const setting of systemSettings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: setting,
      create: setting,
    });
  }

  console.log('  Created 10 system settings');

  // ============================================================
  // SAMPLE STORY
  // ============================================================

  const story = await prisma.story.upsert({
    where: { id: '00000000-0000-0000-0000-000000000003' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000003',
      title: 'The Lost Key',
      description: 'A thrilling adventure where you must type your way through ancient ruins to find the legendary Key of Typana.',
      genre: 'Adventure',
      author: 'TypingMaster AI',
      difficulty: 'intermediate',
      totalChapters: 5,
      totalWords: 2500,
      isPublished: true,
      tags: ['adventure', 'fantasy', 'quest'],
    },
  });

  const chapters = [
    { storyId: story.id, title: 'The Awakening', content: 'The morning sun cast long shadows across the ancient courtyard. Elara stood at the entrance of the Forgotten Temple, her heart pounding with anticipation. Legends spoke of the Key of Typana, a mystical artifact that granted its bearer the power of perfect communication. Many had sought it. None had returned. She adjusted her backpack and stepped forward, the stone beneath her feet worn smooth by centuries of wind and rain. The great doors loomed before her, covered in intricate carvings that seemed to shift and flow like living things.', chapterNumber: 1, wordCount: 450, xpReward: 100, coinReward: 20, summary: 'Elara arrives at the Forgotten Temple and begins her quest.', characters: ['Elara'], locations: ['Forgotten Temple Courtyard'] },
    { storyId: story.id, title: 'The Chamber of Keys', content: 'The doors groaned open, revealing a vast chamber lit by an ethereal blue glow. Thousands of floating keys drifted through the air, each one glowing with a soft luminescence. In the center of the room stood a pedestal with an inscription carved in ancient text. "Only those who type with true purpose may pass." Elara approached cautiously, the keys swirling around her like a gentle storm. She knew what she had to do. Taking a deep breath, she began to type the ancient words, her fingers flying across the air as if striking invisible keys.', chapterNumber: 2, wordCount: 520, xpReward: 120, coinReward: 25, summary: 'Elara enters the Chamber of Keys and must type ancient passages to proceed.', characters: ['Elara'], locations: ['Chamber of Keys'] },
  ];

  for (const chapter of chapters) {
    await prisma.storyChapter.upsert({
      where: { storyId_chapterNumber: { storyId: chapter.storyId, chapterNumber: chapter.chapterNumber } },
      update: chapter,
      create: chapter,
    });
  }

  console.log('  Created story with 2 chapters');

  // ============================================================
  // SAMPLE LESSONS
  // ============================================================

  const lessonData = [
    { title: 'Quick Brown Fox', description: 'Practice with the famous pangram', type: LessonType.QUOTE, difficulty: Difficulty.EASY, content: 'The quick brown fox jumps over the lazy dog.', wordCount: 9, charCount: 43, estimatedDuration: 30, xpReward: 20, coinReward: 5, focusKeys: [], tags: ['pangram', 'practice'], isPublished: true },
    { title: 'Timed Sprint 15s', description: 'Type as fast as you can in 15 seconds', type: LessonType.TIMED, difficulty: Difficulty.MEDIUM, content: 'the quick brown fox jumps over the lazy dog the quick brown fox jumps over the lazy dog the quick brown fox jumps over the lazy dog', wordCount: 24, charCount: 129, estimatedDuration: 15, xpReward: 30, coinReward: 10, focusKeys: [], tags: ['speed', 'sprint'], isPublished: true },
    { title: 'JavaScript Variables', description: 'Practice typing JavaScript variable declarations', type: LessonType.CODE, difficulty: Difficulty.HARD, content: 'const name = "TypingMaster";\nlet count = 0;\nvar isActive = true;\nconst user = { id: 1, name: "Admin" };\nfunction greet(name) {\n  return `Hello, ${name}!`;\n}', wordCount: 20, charCount: 165, estimatedDuration: 60, xpReward: 50, coinReward: 15, focusKeys: ['=', '{', '}', '(', ')', '`', '$'], tags: ['code', 'javascript', 'programming'], isPublished: true },
  ];

  for (const lesson of lessonData) {
    await prisma.lesson.create({ data: lesson });
  }

  console.log('  Created 3 sample lessons');

  // ============================================================
  // SAMPLE CERTIFICATE
  // ============================================================

  await prisma.certificate.create({
    data: {
      userId: createdUsers['alice.johnson'].id,
      title: 'Touch Typing Fundamentals',
      description: 'Successfully completed the Touch Typing Fundamentals course with distinction.',
      level: CertificateLevel.GOLD,
      metadata: { courseId: beginnerCourse.id, completedLessons: 5, finalWpm: 72, finalAccuracy: 97 },
    },
  });

  console.log('  Created 1 sample certificate');

  // ============================================================
  // SUMMARY
  // ============================================================

  console.log('\nSeed completed successfully!');
  console.log('  Admin:     admin@typingmaster.ai / Admin123!');
  console.log('  Teacher:   teacher@typingmaster.ai / Teacher123!');
  console.log('  Students:  password is Password123! for all student accounts');
  console.log('  Courses:   Touch Typing Fundamentals, Speed Building Mastery, Code & Keyboard');
  console.log('  Plans:     Free ($0), Basic ($9.99), Pro ($19.99), Enterprise ($49.99)');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
