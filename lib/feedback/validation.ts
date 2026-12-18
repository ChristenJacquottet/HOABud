import { z } from "zod";

export const CITATION_FEEDBACK_RATINGS = ["up", "down"] as const;
export type CitationFeedbackRating = (typeof CITATION_FEEDBACK_RATINGS)[number];

export const CITATION_FEEDBACK_REASONS = [
  "Wrong page",
  "Highlight missed",
  "Incomplete answer"
] as const;
export type CitationFeedbackReason = (typeof CITATION_FEEDBACK_REASONS)[number];

export const citationFeedbackSchema = z.object({
  propertyId: z.string().uuid("A valid propertyId is required."),
  conversationId: z
    .string()
    .uuid("conversationId must be a valid UUID.")
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  rating: z.enum(CITATION_FEEDBACK_RATINGS, {
    message: "rating must be 'up' or 'down'."
  }),
  reason: z
    .string()
    .trim()
    .max(200, "Reason must be 200 characters or fewer.")
    .nullable()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  documentName: z
    .string()
    .trim()
    .max(260, "Document name must be 260 characters or fewer.")
    .nullable()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  pageNumber: z
    .number()
    .int("Page number must be a whole number.")
    .positive("Page number must be a positive integer.")
    .nullable()
    .optional()
    .transform((value) => value ?? null)
});

export type CitationFeedbackInput = z.infer<typeof citationFeedbackSchema>;
