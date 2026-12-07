const mongoose = require('mongoose');
const {
  MAX_VERIFICATION_HISTORY,
  normalizeResourceUrl,
} = require('./resourceConstants');

const store = new Map();

function makeObjectId(value) {
  return value ? String(value) : new mongoose.Types.ObjectId().toString();
}

function toDate(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  return value instanceof Date ? new Date(value.getTime()) : new Date(value);
}

function normalizeSubdocs(items, mapper) {
  if (!Array.isArray(items)) return [];
  return items.map(mapper);
}

function mapFeedbackEntry(item) {
  return {
    _id: makeObjectId(item._id),
    authorName: (item.authorName || 'Anonymous Student').trim() || 'Anonymous Student',
    rating: item.rating,
    comment: (item.comment || '').trim(),
    createdAt: toDate(item.createdAt, new Date()),
  };
}

function mapVerificationEntry(item) {
  return {
    _id: makeObjectId(item._id),
    checkedBy: (item.checkedBy || 'Reviewer').trim() || 'Reviewer',
    outcome: item.outcome,
    note: (item.note || '').trim(),
    checkedAt: toDate(item.checkedAt, new Date()),
  };
}

function matchesCondition(doc, cond) {
  if (!cond || typeof cond !== 'object') return true;

  if (Array.isArray(cond.$and)) {
    return cond.$and.every((sub) => matchesCondition(doc, sub));
  }
  if (Array.isArray(cond.$or)) {
    return cond.$or.some((sub) => matchesCondition(doc, sub));
  }

  for (const [key, expected] of Object.entries(cond)) {
    const actual = doc[key];
    if (expected instanceof RegExp) {
      if (!expected.test(String(actual || ''))) return false;
    } else if (actual !== expected) {
      return false;
    }
  }
  return true;
}

function compareValues(a, b, direction) {
  // MongoDB descending sort puts null/missing values after dates/numbers
  const aNull = a === null || a === undefined;
  const bNull = b === null || b === undefined;
  if (aNull && bNull) return 0;
  if (aNull) return direction === -1 ? 1 : -1;
  if (bNull) return direction === -1 ? -1 : 1;

  const av = a instanceof Date ? a.getTime() : a;
  const bv = b instanceof Date ? b.getTime() : b;
  if (av === bv) return 0;
  return av < bv ? -direction : direction;
}

function sortRecords(records, sortObj = { createdAt: -1 }) {
  const entries = Object.entries(sortObj);
  return records.sort((a, b) => {
    for (const [field, dir] of entries) {
      const cmp = compareValues(a[field], b[field], dir >= 0 ? 1 : -1);
      if (cmp !== 0) return cmp;
    }
    return 0;
  });
}

/**
 * In-memory LearningResource model matching the Mongoose interface used by controllers and seeding.
 */
class MemoryLearningResource {
  constructor(data = {}) {
    const now = new Date();
    this._id = makeObjectId(data._id);
    this.title = String(data.title || '').trim();
    this.url = String(data.url || '').trim();
    this.normalizedUrl = data.normalizedUrl || '';
    this.courseCode = String(data.courseCode || '').trim().toUpperCase();
    this.courseName = String(data.courseName || '').trim();
    this.resourceType = data.resourceType || 'article';
    this.status = data.status || 'needs_review';
    this.lastVerifiedAt = toDate(data.lastVerifiedAt, null);
    this.isChecked = Boolean(data.isChecked);
    this.checkCount = Number(data.checkCount || 0);
    this.brokenReportCount = Number(data.brokenReportCount || 0);
    this.relevanceScore = Number(data.relevanceScore || 0);
    this.feedback = normalizeSubdocs(data.feedback, mapFeedbackEntry);
    this.verificationHistory = normalizeSubdocs(data.verificationHistory, mapVerificationEntry);
    this.createdAt = toDate(data.createdAt, now);
    this.updatedAt = toDate(data.updatedAt, now);

    this.recalculateRelevanceScore();
  }

  recalculateRelevanceScore() {
    const entries = Array.isArray(this.feedback) ? this.feedback : [];
    let score = 0;
    for (const item of entries) {
      if (item.rating === 'helpful') score += 1;
      else if (item.rating === 'irrelevant') score -= 1;
    }
    this.relevanceScore = score;
    return score;
  }

  appendVerificationEntry(entry) {
    this.verificationHistory.unshift(
      mapVerificationEntry({
        checkedBy: entry.checkedBy || 'Reviewer',
        outcome: entry.outcome,
        note: entry.note || '',
        checkedAt: entry.checkedAt || new Date(),
      })
    );
    if (this.verificationHistory.length > MAX_VERIFICATION_HISTORY) {
      this.verificationHistory = this.verificationHistory.slice(0, MAX_VERIFICATION_HISTORY);
    }
  }

  async save() {
    this.title = String(this.title || '').trim();
    this.url = String(this.url || '').trim();
    this.courseCode = String(this.courseCode || '').trim().toUpperCase();
    this.courseName = String(this.courseName || '').trim();

    if (this.url) {
      this.normalizedUrl = normalizeResourceUrl(this.url);
    }

    for (const existing of store.values()) {
      if (existing._id !== this._id && existing.normalizedUrl === this.normalizedUrl) {
        const dupErr = new Error('Duplicate normalizedUrl');
        dupErr.code = 11000;
        dupErr.keyPattern = { normalizedUrl: 1 };
        dupErr.keyValue = { normalizedUrl: this.normalizedUrl };
        throw dupErr;
      }
    }

    this.feedback = normalizeSubdocs(this.feedback, mapFeedbackEntry);
    this.verificationHistory = normalizeSubdocs(
      this.verificationHistory,
      mapVerificationEntry
    ).slice(0, MAX_VERIFICATION_HISTORY);
    this.recalculateRelevanceScore();
    this.updatedAt = new Date();

    const snapshot = new MemoryLearningResource(this);
    store.set(this._id, snapshot);
    return this;
  }

  static find(filter = {}) {
    const matched = [];
    for (const record of store.values()) {
      if (matchesCondition(record, filter)) {
        matched.push(new MemoryLearningResource(record));
      }
    }

    const query = {
      sort(sortObj) {
        return Promise.resolve(sortRecords([...matched], sortObj));
      },
      then(resolve, reject) {
        return Promise.resolve(matched).then(resolve, reject);
      },
    };
    return query;
  }

  static async findById(id) {
    const record = store.get(String(id));
    return record ? new MemoryLearningResource(record) : null;
  }

  static async create(payload) {
    const doc = new MemoryLearningResource(payload);
    await doc.save();
    return doc;
  }

  static async findByIdAndDelete(id) {
    const key = String(id);
    const existing = store.get(key);
    if (!existing) return null;
    store.delete(key);
    return new MemoryLearningResource(existing);
  }

  static async countDocuments() {
    return store.size;
  }

  static async deleteMany() {
    store.clear();
  }

  static async getSummaryAndCourses() {
    let total = 0;
    let verified = 0;
    let broken = 0;
    let needsReview = 0;
    let checked = 0;
    const courseMap = new Map();

    for (const item of store.values()) {
      total += 1;
      if (item.status === 'verified') verified += 1;
      else if (item.status === 'broken') broken += 1;
      else if (item.status === 'needs_review') needsReview += 1;
      if (item.isChecked) checked += 1;

      const existing = courseMap.get(item.courseCode);
      if (existing) {
        existing.count += 1;
      } else {
        courseMap.set(item.courseCode, {
          courseCode: item.courseCode,
          courseName: item.courseName,
          count: 1,
        });
      }
    }

    const summary = {
      total,
      verified,
      broken,
      needsReview,
      checked,
      unchecked: Math.max(0, total - checked),
    };

    const courses = Array.from(courseMap.values()).sort((a, b) =>
      a.courseCode.localeCompare(b.courseCode)
    );

    return { summary, courses };
  }
}

module.exports = {
  MemoryLearningResource,
};
