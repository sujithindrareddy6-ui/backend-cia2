const mongoose = require('mongoose');
const { isMemoryStore } = require('../config/db');
const { MemoryLearningResource } = require('./memoryResourceStore');
const {
  RESOURCE_TYPES,
  RESOURCE_STATUSES,
  FEEDBACK_RATINGS,
  VERIFICATION_OUTCOMES,
  MAX_VERIFICATION_HISTORY,
  normalizeResourceUrl,
} = require('./resourceConstants');

const feedbackSubSchema = new mongoose.Schema(
  {
    authorName: {
      type: String,
      trim: true,
      maxlength: [60, 'Author name cannot exceed 60 characters'],
      default: 'Anonymous Student',
    },
    rating: {
      type: String,
      enum: {
        values: FEEDBACK_RATINGS,
        message: 'Rating must be helpful, outdated, irrelevant, or broken_link',
      },
      required: [true, 'Feedback rating is required'],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [400, 'Comment cannot exceed 400 characters'],
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const verificationHistorySubSchema = new mongoose.Schema(
  {
    checkedBy: {
      type: String,
      trim: true,
      maxlength: [60, 'Reviewer name cannot exceed 60 characters'],
      default: 'Reviewer',
    },
    outcome: {
      type: String,
      enum: {
        values: VERIFICATION_OUTCOMES,
        message: 'Outcome must be verified, broken, or outdated',
      },
      required: [true, 'Verification outcome is required'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [240, 'Verification note cannot exceed 240 characters'],
      default: '',
    },
    checkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const learningResourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      validate: {
        validator: (value) => {
          try {
            const parsed = new URL(value);
            return (
              (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
              (parsed.hostname === 'localhost' || parsed.hostname.includes('.'))
            );
          } catch {
            return false;
          }
        },
        message: 'URL must be a valid http:// or https:// address',
      },
    },
    normalizedUrl: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    courseCode: {
      type: String,
      required: [true, 'Course code is required'],
      trim: true,
      uppercase: true,
      maxlength: [30, 'Course code cannot exceed 30 characters'],
      index: true,
    },
    courseName: {
      type: String,
      required: [true, 'Course name is required'],
      trim: true,
      maxlength: [100, 'Course name cannot exceed 100 characters'],
    },
    resourceType: {
      type: String,
      enum: {
        values: RESOURCE_TYPES,
        message: `Resource type must be one of: ${RESOURCE_TYPES.join(', ')}`,
      },
      default: 'article',
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: RESOURCE_STATUSES,
        message: `Status must be one of: ${RESOURCE_STATUSES.join(', ')}`,
      },
      default: 'needs_review',
      index: true,
    },
    lastVerifiedAt: {
      type: Date,
      default: null,
      index: true,
    },
    isChecked: {
      type: Boolean,
      default: false,
      index: true,
    },
    checkCount: {
      type: Number,
      default: 0,
      min: [0, 'Check count cannot be negative'],
    },
    brokenReportCount: {
      type: Number,
      default: 0,
      min: [0, 'Broken report count cannot be negative'],
      index: true,
    },
    relevanceScore: {
      type: Number,
      default: 0,
      index: true,
    },
    feedback: {
      type: [feedbackSubSchema],
      default: [],
    },
    verificationHistory: {
      type: [verificationHistorySubSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

learningResourceSchema.methods.recalculateRelevanceScore = function recalculateRelevanceScore() {
  const entries = Array.isArray(this.feedback) ? this.feedback : [];
  let score = 0;
  for (const item of entries) {
    if (item.rating === 'helpful') score += 1;
    else if (item.rating === 'irrelevant') score -= 1;
  }
  this.relevanceScore = score;
  return score;
};

learningResourceSchema.methods.appendVerificationEntry = function appendVerificationEntry(entry) {
  this.verificationHistory.unshift({
    checkedBy: entry.checkedBy || 'Reviewer',
    outcome: entry.outcome,
    note: entry.note || '',
    checkedAt: entry.checkedAt || new Date(),
  });
  if (this.verificationHistory.length > MAX_VERIFICATION_HISTORY) {
    this.verificationHistory = this.verificationHistory.slice(0, MAX_VERIFICATION_HISTORY);
  }
};

learningResourceSchema.pre('validate', function preValidate(next) {
  if (this.url) {
    try {
      this.normalizedUrl = normalizeResourceUrl(this.url);
    } catch {
      this.invalidate('url', 'URL must be a valid http:// or https:// address');
    }
  }
  if (this.courseCode) {
    this.courseCode = this.courseCode.trim().toUpperCase();
  }
  this.recalculateRelevanceScore();
  if (
    Array.isArray(this.verificationHistory) &&
    this.verificationHistory.length > MAX_VERIFICATION_HISTORY
  ) {
    this.verificationHistory = this.verificationHistory.slice(0, MAX_VERIFICATION_HISTORY);
  }
  next();
});

learningResourceSchema.index({ createdAt: -1 });

const LearningResource = mongoose.model('LearningResource', learningResourceSchema);

/**
 * Return the active resource model (built-in in-memory store or Mongoose model).
 */
function getResourceModel() {
  return isMemoryStore() ? MemoryLearningResource : LearningResource;
}

/**
 * Compute aggregate summary counts and distinct course list for the active store.
 */
async function getSummaryAndCourses() {
  if (isMemoryStore()) {
    return MemoryLearningResource.getSummaryAndCourses();
  }

  const [summaryAgg, courseAgg] = await Promise.all([
    LearningResource.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          verified: {
            $sum: { $cond: [{ $eq: ['$status', 'verified'] }, 1, 0] },
          },
          broken: {
            $sum: { $cond: [{ $eq: ['$status', 'broken'] }, 1, 0] },
          },
          needsReview: {
            $sum: { $cond: [{ $eq: ['$status', 'needs_review'] }, 1, 0] },
          },
          checked: {
            $sum: { $cond: [{ $eq: ['$isChecked', true] }, 1, 0] },
          },
        },
      },
    ]),
    LearningResource.aggregate([
      {
        $group: {
          _id: '$courseCode',
          courseName: { $first: '$courseName' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const rawSummary = summaryAgg[0] || {
    total: 0,
    verified: 0,
    broken: 0,
    needsReview: 0,
    checked: 0,
  };

  const summary = {
    total: rawSummary.total,
    verified: rawSummary.verified,
    broken: rawSummary.broken,
    needsReview: rawSummary.needsReview,
    checked: rawSummary.checked,
    unchecked: Math.max(0, rawSummary.total - rawSummary.checked),
  };

  const courses = courseAgg.map((item) => ({
    courseCode: item._id,
    courseName: item.courseName,
    count: item.count,
  }));

  return { summary, courses };
}

module.exports = {
  LearningResource,
  getResourceModel,
  getSummaryAndCourses,
  RESOURCE_TYPES,
  RESOURCE_STATUSES,
  FEEDBACK_RATINGS,
  VERIFICATION_OUTCOMES,
  MAX_VERIFICATION_HISTORY,
  normalizeResourceUrl,
};
