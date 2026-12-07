require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { getResourceModel } = require('../models/LearningResource');

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

const sampleResources = [
  {
    title: 'Operating Systems: Three Easy Pieces (OSTEP) — Free Chapters',
    url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
    courseCode: 'CS-301',
    courseName: 'Operating Systems',
    resourceType: 'course',
    status: 'verified',
    lastVerifiedAt: daysAgo(1),
    isChecked: true,
    checkCount: 3,
    brokenReportCount: 0,
    feedback: [
      {
        authorName: 'Kieran Walsh',
        rating: 'helpful',
        comment: 'The concurrency, locks, and condition variable chapters match Lecture 7 directly.',
        createdAt: daysAgo(2),
      },
      {
        authorName: 'Meera Nair',
        rating: 'helpful',
        comment: 'Clear diagrams for multi-level page tables and CPU scheduling.',
        createdAt: daysAgo(5),
      },
    ],
    verificationHistory: [
      {
        checkedBy: 'Prof. Greg Alvarez',
        outcome: 'verified',
        note: 'Verified all virtualization and concurrency PDF links load cleanly.',
        checkedAt: daysAgo(1),
      },
      {
        checkedBy: 'Maya Lin (TA)',
        outcome: 'verified',
        note: 'Checked before midterm week; no broken chapters.',
        checkedAt: daysAgo(22),
      },
    ],
  },
  {
    title: 'MDN Web Docs — HTTP Overview, CORS & Status Codes',
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview',
    courseCode: 'WEB-204',
    courseName: 'Full-Stack Web',
    resourceType: 'documentation',
    status: 'verified',
    lastVerifiedAt: daysAgo(2),
    isChecked: true,
    checkCount: 2,
    brokenReportCount: 0,
    feedback: [
      {
        authorName: 'Aarav Patel',
        rating: 'helpful',
        comment: 'Cleared up 401 vs 403 and how Express handles CORS preflight OPTIONS requests.',
        createdAt: daysAgo(3),
      },
      {
        authorName: 'Chloe Kim',
        rating: 'helpful',
        comment: 'Essential reference for Lab 3 REST API debugging.',
        createdAt: daysAgo(8),
      },
    ],
    verificationHistory: [
      {
        checkedBy: 'Maya Lin (TA)',
        outcome: 'verified',
        note: 'All sections accessible; updated HTTP/3 notes align with Week 4.',
        checkedAt: daysAgo(2),
      },
    ],
  },
  {
    title: 'MongoDB Aggregation Pipeline Practical Reference',
    url: 'https://www.mongodb.com/docs/manual/core/aggregation-pipeline/',
    courseCode: 'DB-310',
    courseName: 'Database Systems',
    resourceType: 'documentation',
    status: 'verified',
    lastVerifiedAt: daysAgo(6),
    isChecked: true,
    checkCount: 2,
    brokenReportCount: 0,
    feedback: [
      {
        authorName: 'Liam O’Connor',
        rating: 'helpful',
        comment: 'Great examples for $match, $group, and $lookup pipelines used in Assignment 2.',
        createdAt: daysAgo(7),
      },
    ],
    verificationHistory: [
      {
        checkedBy: 'Nadia Okafor',
        outcome: 'verified',
        note: 'Confirmed live and updated for MongoDB 8.0 pipeline stages.',
        checkedAt: daysAgo(6),
      },
    ],
  },
  {
    title: 'Legacy CS-301 xv6 Kernel Lab Mirror (2021 Archive)',
    url: 'https://cs-archive.example.edu/2021/cs301/xv6-syscall-lab.pdf',
    courseCode: 'CS-301',
    courseName: 'Operating Systems',
    resourceType: 'article',
    status: 'broken',
    lastVerifiedAt: daysAgo(64),
    isChecked: true,
    checkCount: 2,
    brokenReportCount: 3,
    feedback: [
      {
        authorName: 'Priya Nair',
        rating: 'broken_link',
        comment: '404 Not Found — Department archive migrated to a new host and this PDF URL is dead.',
        createdAt: daysAgo(1),
      },
      {
        authorName: 'Ethan Wright',
        rating: 'broken_link',
        comment: 'DNS fails for cs-archive.example.edu from campus network.',
        createdAt: daysAgo(2),
      },
    ],
    verificationHistory: [
      {
        checkedBy: 'Priya Nair',
        outcome: 'broken',
        note: 'Returns HTTP 404 after LMS migration.',
        checkedAt: daysAgo(1),
      },
      {
        checkedBy: 'Jordan Lee',
        outcome: 'verified',
        note: 'PDF downloaded cleanly from old department mirror.',
        checkedAt: daysAgo(64),
      },
    ],
  },
  {
    title: 'React Lifecycle Methods & Class Component Guide (Legacy v16)',
    url: 'https://legacy.reactjs.org/docs/state-and-lifecycle.html',
    courseCode: 'WEB-204',
    courseName: 'Full-Stack Web',
    resourceType: 'article',
    status: 'needs_review',
    lastVerifiedAt: daysAgo(38),
    isChecked: true,
    checkCount: 2,
    brokenReportCount: 0,
    feedback: [
      {
        authorName: 'Lucas Meyer',
        rating: 'outdated',
        comment: 'Course now teaches React Hooks and functional components; this points to legacy class docs.',
        createdAt: daysAgo(4),
      },
      {
        authorName: 'Samira Hassan',
        rating: 'irrelevant',
        comment: 'Not applicable to this semester’s Vite + React 19 labs.',
        createdAt: daysAgo(9),
      },
    ],
    verificationHistory: [
      {
        checkedBy: 'Maya Lin (TA)',
        outcome: 'outdated',
        note: 'Page displays legacy banner; consider replacing with react.dev/learn.',
        checkedAt: daysAgo(4),
      },
    ],
  },
  {
    title: 'CMU 15-445 Intro to Database Systems — Video Lectures',
    url: 'https://www.youtube.com/playlist?list=PLSE8ODhjZXjbj8BMuIrRcacnQh20hmY9g',
    courseCode: 'DB-310',
    courseName: 'Database Systems',
    resourceType: 'video',
    status: 'verified',
    lastVerifiedAt: daysAgo(3),
    isChecked: true,
    checkCount: 1,
    brokenReportCount: 0,
    feedback: [
      {
        authorName: 'Hannah Park',
        rating: 'helpful',
        comment: 'The B+ Tree latching and ARIES crash recovery lectures are phenomenal.',
        createdAt: daysAgo(3),
      },
      {
        authorName: 'Omar Farooq',
        rating: 'helpful',
        comment: 'Helped me understand buffer pool replacement policies before the quiz.',
        createdAt: daysAgo(6),
      },
    ],
    verificationHistory: [
      {
        checkedBy: 'Dr. R. Subramanian',
        outcome: 'verified',
        note: 'Playlist loads with all 25 lecture videos and transcripts.',
        checkedAt: daysAgo(3),
      },
    ],
  },
  {
    title: 'Express.js Production Security & Error Handling Guide',
    url: 'https://expressjs.com/en/advanced/best-practice-security.html',
    courseCode: 'WEB-204',
    courseName: 'Full-Stack Web',
    resourceType: 'documentation',
    status: 'verified',
    lastVerifiedAt: daysAgo(5),
    isChecked: true,
    checkCount: 1,
    brokenReportCount: 0,
    feedback: [
      {
        authorName: 'Ananya Sharma',
        rating: 'helpful',
        comment: 'Great checklist for Helmet headers, rate limiting, and centralized error middleware.',
        createdAt: daysAgo(4),
      },
    ],
    verificationHistory: [
      {
        checkedBy: 'Prof. Elena Vance',
        outcome: 'verified',
        note: 'Checked against Express 4/5 syllabus requirements.',
        checkedAt: daysAgo(5),
      },
    ],
  },
  {
    title: 'SQL Indexing & Query Execution Plans Interactive Lab',
    url: 'https://use-the-index-luke.com/',
    courseCode: 'DB-310',
    courseName: 'Database Systems',
    resourceType: 'course',
    status: 'needs_review',
    lastVerifiedAt: null,
    isChecked: false,
    checkCount: 0,
    brokenReportCount: 0,
    feedback: [
      {
        authorName: 'Noah Bennett',
        rating: 'helpful',
        comment: 'Super clear explanation of composite index column order and index-only scans.',
        createdAt: daysAgo(10),
      },
    ],
    verificationHistory: [],
  },
  {
    title: 'MIT 6.S081 Operating Systems Labs Starter Repository',
    url: 'https://github.com/mit-pdos/xv6-riscv',
    courseCode: 'CS-301',
    courseName: 'Operating Systems',
    resourceType: 'repo',
    status: 'needs_review',
    lastVerifiedAt: null,
    isChecked: false,
    checkCount: 0,
    brokenReportCount: 0,
    feedback: [],
    verificationHistory: [],
  },
  {
    title: 'Broken Interactive Flexbox Playground (Old Netlify Demo)',
    url: 'https://old-css-flexbox-demo.example.net/playground',
    courseCode: 'WEB-204',
    courseName: 'Full-Stack Web',
    resourceType: 'other',
    status: 'broken',
    lastVerifiedAt: null,
    isChecked: true,
    checkCount: 1,
    brokenReportCount: 2,
    feedback: [
      {
        authorName: 'Sofia Ramirez',
        rating: 'broken_link',
        comment: 'Domain expired — redirects to a parking page instead of the CSS playground.',
        createdAt: daysAgo(2),
      },
    ],
    verificationHistory: [
      {
        checkedBy: 'Sofia Ramirez',
        outcome: 'broken',
        note: 'Netlify site no longer hosted.',
        checkedAt: daysAgo(2),
      },
    ],
  },
];

/**
 * Seeds sample learning resources only if the collection is currently empty.
 */
async function seedIfEmpty({ silent = false } = {}) {
  const ResourceModel = getResourceModel();
  const existingCount = await ResourceModel.countDocuments();
  if (existingCount > 0) {
    if (!silent) {
      console.log(`[Seed] Skipped — database already has ${existingCount} learning resources.`);
    }
    return { inserted: 0, skipped: true };
  }

  const docs = [];
  for (const item of sampleResources) {
    const doc = new ResourceModel(item);
    await doc.save();
    docs.push(doc);
  }

  if (!silent) {
    console.log(`[Seed] Populated ${docs.length} sample learning resources.`);
  }

  return { inserted: docs.length, skipped: false };
}

/**
 * CLI-friendly seed helper supporting --force to wipe and re-seed.
 */
async function seedDatabase({ force = false, silent = false } = {}) {
  const ResourceModel = getResourceModel();
  if (force) {
    await ResourceModel.deleteMany({});
  }
  return seedIfEmpty({ silent });
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  connectDB()
    .then(() => seedDatabase({ force }))
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err.message);
      process.exit(1);
    });
}

module.exports = {
  sampleResources,
  seedIfEmpty,
  seedDatabase,
};

