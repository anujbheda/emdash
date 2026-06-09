import z from 'zod';

export const projectIssueStatusSchema = z.enum(['open', 'completed']);

export const projectIssueSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  title: z.string(),
  description: z.string().optional(),
  status: projectIssueStatusSchema,
  archivedAt: z.string().nullable().optional(),
  completedAt: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const projectIssuesSchema = z.array(projectIssueSchema);

export type ProjectIssueStatus = z.infer<typeof projectIssueStatusSchema>;
export type ProjectIssue = z.infer<typeof projectIssueSchema>;

export type CreateProjectIssueParams = {
  projectId: string;
  title: string;
  description?: string;
};

export type UpdateProjectIssueParams = {
  title?: string;
  description?: string;
  status?: ProjectIssueStatus;
  archived?: boolean;
};
