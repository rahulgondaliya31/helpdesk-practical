import { z } from 'zod'

const objectIdRegex = /^[0-9a-fA-F]{24}$/

export const createTicketSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(5000),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  category: z
    .enum(['it_access', 'hardware', 'software', 'network', 'hr_payroll', 'other'])
    .default('other'),
})

export const updateTicketSchema = z
  .object({
    status: z.enum(['open', 'in_progress', 'waiting_on_user', 'resolved', 'closed']).optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
    category: z
      .enum(['it_access', 'hardware', 'software', 'network', 'hr_payroll', 'other'])
      .optional(),
    assignedTo: z.string().regex(objectIdRegex, 'Invalid assignee user ID').nullable().optional(),
  })
  .refine(
    (data) =>
      data.status !== undefined ||
      data.priority !== undefined ||
      data.category !== undefined ||
      data.assignedTo !== undefined,
    { message: 'At least one field must be provided to update' }
  )

export const addCommentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
})

export type CreateTicketInput = z.infer<typeof createTicketSchema>
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>
export type AddCommentInput = z.infer<typeof addCommentSchema>
