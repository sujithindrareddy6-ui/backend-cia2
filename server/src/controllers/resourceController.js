const { LearningResource } = require('../models/LearningResource');
const { AppError } = require('../middleware/errorHandler');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/resources
 * List resources with filtering, search, sorting, summary counts, and distinct courses.
 */
async function listResources(req, res, next) {
  try {
    const {
      search = '',
      course = '',
      status = 'all',
      checkedOnly,
      sort = 'newest',
    } = req.validatedQuery || req.query;

    const filter = {};
    const conditions = [];

    if (course && course !== 'all') {
      conditions.push({ courseCode: course.trim().toUpperCase() });
    }

    if (status && status !== 'all') {
      conditions.push({ status });
    }

    if (checkedOnly === 'true') {
      conditions.push({ isChecked: true });
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      conditions.push({
        $or: [
          { title: regex },
          { url: regex },
          { courseCode: regex },
          { courseName: regex },
        ],
      });
    }

    if (conditions.length > 0) {
      filter.$and = conditions;
    }

    const sortMap = {
      newest: { createdAt: -1 },
      lastVerified: { lastVerifiedAt: -1, createdAt: -1 },
      mostReported: { brokenReportCount: -1, updatedAt: -1 },
      relevance: { relevanceScore: -1, createdAt: -1 },
    };

    const [resources, summaryAgg, courseAgg] = await Promise.all([
      LearningResource.find(filter).sort(sortMap[sort] || sortMap.newest),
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

    res.json({
      success: true,
      data: resources,
      summary,
      courses,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/resources/:id
 * Fetch single resource details including feedback and verificationHistory.
 */
async function getResourceById(req, res, next) {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return next(new AppError('Learning resource not found.', 404, 'RESOURCE_NOT_FOUND'));
    }

    res.json({
      success: true,
      data: resource,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/resources
 * Create a new study link resource.
 */
async function createResource(req, res, next) {
  try {
    const { title, url, courseCode, courseName, resourceType, status } = req.validatedBody;

    const payload = {
      title,
      url,
      courseCode,
      courseName,
      resourceType,
      status,
    };

    if (status === 'verified') {
      const now = new Date();
      payload.lastVerifiedAt = now;
      payload.isChecked = true;
      payload.checkCount = 1;
      payload.verificationHistory = [
        {
          checkedBy: 'Submitter',
          outcome: 'verified',
          note: 'Marked verified on creation.',
          checkedAt: now,
        },
      ];
    }

    const created = await LearningResource.create(payload);

    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/resources/:id
 * Edit resource metadata (title, url, courseCode, courseName, resourceType, status).
 */
async function updateResource(req, res, next) {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return next(new AppError('Learning resource not found.', 404, 'RESOURCE_NOT_FOUND'));
    }

    const updates = req.validatedBody;
    for (const [key, value] of Object.entries(updates)) {
      resource[key] = value;
    }

    await resource.save();

    res.json({
      success: true,
      data: resource,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/resources/:id/verify
 * Record link check & update last-verified state.
 */
async function verifyResource(req, res, next) {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return next(new AppError('Learning resource not found.', 404, 'RESOURCE_NOT_FOUND'));
    }

    const { checkedBy, outcome, note } = req.validatedBody;
    const now = new Date();

    resource.isChecked = true;
    resource.checkCount += 1;

    resource.appendVerificationEntry({
      checkedBy,
      outcome,
      note,
      checkedAt: now,
    });

    if (outcome === 'verified') {
      resource.status = 'verified';
      resource.lastVerifiedAt = now;
    } else if (outcome === 'broken') {
      resource.status = 'broken';
      resource.brokenReportCount += 1;
    } else if (outcome === 'outdated') {
      resource.status = 'needs_review';
    }

    await resource.save();

    res.json({
      success: true,
      data: resource,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/resources/:id/report-broken
 * Dedicated broken-link report action.
 */
async function reportBrokenLink(req, res, next) {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return next(new AppError('Learning resource not found.', 404, 'RESOURCE_NOT_FOUND'));
    }

    const { authorName, reason, comment } = req.validatedBody;
    const now = new Date();

    const combinedMessage = [reason, comment].filter(Boolean).join(' — ');
    const feedbackComment = combinedMessage.slice(0, 400);
    const historyNote = combinedMessage.slice(0, 240);

    resource.brokenReportCount += 1;
    resource.status = 'broken';

    resource.feedback.unshift({
      authorName,
      rating: 'broken_link',
      comment: feedbackComment,
      createdAt: now,
    });

    resource.appendVerificationEntry({
      checkedBy: authorName,
      outcome: 'broken',
      note: historyNote || 'Reported broken link',
      checkedAt: now,
    });

    await resource.save();

    res.status(201).json({
      success: true,
      data: resource,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/resources/:id/feedback
 * Submit relevance/quality feedback (helpful | outdated | irrelevant | broken_link).
 */
async function addFeedback(req, res, next) {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return next(new AppError('Learning resource not found.', 404, 'RESOURCE_NOT_FOUND'));
    }

    const { authorName, rating, comment } = req.validatedBody;

    resource.feedback.unshift({
      authorName,
      rating,
      comment,
      createdAt: new Date(),
    });

    resource.recalculateRelevanceScore();

    if (rating === 'broken_link') {
      resource.status = 'broken';
      resource.brokenReportCount += 1;
    } else if (rating === 'outdated' && resource.status === 'verified') {
      resource.status = 'needs_review';
    }

    await resource.save();

    res.status(201).json({
      success: true,
      data: resource,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/resources/:id
 * Delete a resource cleanly.
 */
async function deleteResource(req, res, next) {
  try {
    const deleted = await LearningResource.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new AppError('Learning resource not found.', 404, 'RESOURCE_NOT_FOUND'));
    }

    res.json({
      success: true,
      data: { id: deleted._id },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listResources,
  getResourceById,
  createResource,
  updateResource,
  verifyResource,
  reportBrokenLink,
  addFeedback,
  deleteResource,
};

