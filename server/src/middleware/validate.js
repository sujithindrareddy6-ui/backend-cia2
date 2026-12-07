const mongoose = require('mongoose');
const { z } = require('zod');
const { AppError } = require('./errorHandler');
const {
  RESOURCE_TYPES,
  RESOURCE_STATUSES,
  FEEDBACK_RATINGS,
  VERIFICATION_OUTCOMES,
} = require('../models/LearningResource');

function isValidHttpUrl(val) {
  try {
    const parsed = new URL(val);
    const validProtocol = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    const validHost =
      parsed.hostname === 'localhost' ||
      (parsed.hostname.includes('.') &&
        !parsed.hostname.startsWith('.') &&
        !parsed.hostname.endsWith('.'));
    return validProtocol && validHost;
  } catch {
    return false;
  }
}

const httpUrlSchema = z
  .string({ required_error: 'URL is required' })
  .trim()
  .min(1, 'URL is required')
  .max(2048, 'URL cannot exceed 2048 characters')
  .refine(isValidHttpUrl, 'URL must be a valid http:// or https:// address');

const createResourceSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(140, 'Title cannot exceed 140 characters'),
  url: httpUrlSchema,
  courseCode: z
    .string({ required_error: 'Course code is required' })
    .trim()
    .min(2, 'Course code must be at least 2 characters')
    .max(30, 'Course code cannot exceed 30 characters')
    .transform((v) => v.toUpperCase()),
  courseName: z
    .string({ required_error: 'Course name is required' })
    .trim()
    .min(2, 'Course name must be at least 2 characters')
    .max(100, 'Course name cannot exceed 100 characters'),
  resourceType: z.enum(RESOURCE_TYPES).optional().default('article'),
  status: z.enum(RESOURCE_STATUSES).optional().default('needs_review'),
});

const updateResourceSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(140, 'Title cannot exceed 140 characters')
      .optional(),
    url: httpUrlSchema.optional(),
    courseCode: z
      .string()
      .trim()
      .min(2, 'Course code must be at least 2 characters')
      .max(30, 'Course code cannot exceed 30 characters')
      .transform((v) => v.toUpperCase())
      .optional(),
    courseName: z
      .string()
      .trim()
      .min(2, 'Course name must be at least 2 characters')
      .max(100, 'Course name cannot exceed 100 characters')
      .optional(),
    resourceType: z.enum(RESOURCE_TYPES).optional(),
    status: z.enum(RESOURCE_STATUSES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

const verifyResourceSchema = z.object({
  checkedBy: z
    .string()
    .trim()
    .max(60, 'Reviewer name cannot exceed 60 characters')
    .optional()
    .transform((v) => (v && v.length > 0 ? v : 'Reviewer')),
  outcome: z.enum(VERIFICATION_OUTCOMES, {
    errorMap: () => ({ message: 'Outcome must be verified, broken, or outdated' }),
  }),
  note: z
    .string()
    .trim()
    .max(240, 'Verification note cannot exceed 240 characters')
    .optional()
    .default(''),
});

const reportBrokenSchema = z.object({
  authorName: z
    .string()
    .trim()
    .max(60, 'Name cannot exceed 60 characters')
    .optional()
    .transform((v) => (v && v.length > 0 ? v : 'Anonymous Student')),
  reason: z
    .string()
    .trim()
    .max(120, 'Reason cannot exceed 120 characters')
    .optional()
    .default('Link unreachable or 404'),
  comment: z
    .string()
    .trim()
    .max(400, 'Comment cannot exceed 400 characters')
    .optional()
    .default(''),
});

const feedbackSchema = z.object({
  authorName: z
    .string()
    .trim()
    .max(60, 'Author name cannot exceed 60 characters')
    .optional()
    .transform((v) => (v && v.length > 0 ? v : 'Anonymous Student')),
  rating: z.enum(FEEDBACK_RATINGS, {
    errorMap: () => ({
      message: 'Rating must be helpful, outdated, irrelevant, or broken_link',
    }),
  }),
  comment: z
    .string()
    .trim()
    .max(400, 'Comment cannot exceed 400 characters')
    .optional()
    .default(''),
});

const listQuerySchema = z.object({
  search: z.string().trim().max(140).optional(),
  course: z.string().trim().max(30).optional(),
  status: z.enum(['all', ...RESOURCE_STATUSES]).optional(),
  checkedOnly: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'lastVerified', 'mostReported', 'relevance']).optional(),
});

function formatZodErrors(zodError) {
  const details = {};
  for (const issue of zodError.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_form';
    if (!details[key]) {
      details[key] = issue.message;
    }
  }
  return details;
}

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body || {});
    if (!result.success) {
      return next(
        new AppError(
          'Validation failed. Please review the submitted fields.',
          400,
          'VALIDATION_ERROR',
          formatZodErrors(result.error)
        )
      );
    }
    req.validatedBody = result.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query || {});
    if (!result.success) {
      return next(
        new AppError(
          'Invalid query parameters.',
          400,
          'INVALID_QUERY',
          formatZodErrors(result.error)
        )
      );
    }
    req.validatedQuery = result.data;
    return next();
  };
}

function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(
        new AppError(
          `Invalid ${paramName} format.`,
          400,
          'INVALID_ID',
          { [paramName]: 'Must be a valid 24-character MongoDB ObjectId' }
        )
      );
    }
    return next();
  };
}

module.exports = {
  validateObjectId,
  validateListQuery: validateQuery(listQuerySchema),
  validateCreateResource: validateBody(createResourceSchema),
  validateUpdateResource: validateBody(updateResourceSchema),
  validateVerifyResource: validateBody(verifyResourceSchema),
  validateReportBroken: validateBody(reportBrokenSchema),
  validateFeedback: validateBody(feedbackSchema),
};

