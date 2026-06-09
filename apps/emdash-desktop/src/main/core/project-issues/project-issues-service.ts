import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '@main/db/client';
import { KV } from '@main/db/kv';
import { projects } from '@main/db/schema';
import type {
  CreateProjectIssueParams,
  ProjectIssue,
  UpdateProjectIssueParams,
} from '@shared/core/project-issues/project-issues';
import { projectIssuesSchema } from '@shared/core/project-issues/project-issues';

type ProjectIssuesKv = Record<string, ProjectIssue[]>;

const kv = new KV<ProjectIssuesKv>('projectIssues');

function projectKey(projectId: string): string {
  return `project:${projectId}`;
}

function normalizeTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ');
}

function normalizeDescription(description: string | undefined): string | undefined {
  const trimmed = description?.trim();
  return trimmed ? trimmed : undefined;
}

function sortIssues(issues: ProjectIssue[]): ProjectIssue[] {
  return [...issues].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

async function assertProjectExists(projectId: string): Promise<void> {
  const [row] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!row) throw new Error(`Project ${projectId} not found`);
}

export class ProjectIssuesService {
  async listProjectIssues(projectId: string): Promise<ProjectIssue[]> {
    const raw = await kv.get(projectKey(projectId));
    const parsed = projectIssuesSchema.safeParse(raw ?? []);
    if (!parsed.success) return [];

    return sortIssues(parsed.data.filter((issue) => issue.projectId === projectId));
  }

  async createProjectIssue(params: CreateProjectIssueParams): Promise<ProjectIssue> {
    const title = normalizeTitle(params.title);
    if (!title) throw new Error('Issue title is required');

    await assertProjectExists(params.projectId);

    const now = new Date().toISOString();
    const issue: ProjectIssue = {
      id: crypto.randomUUID(),
      projectId: params.projectId,
      title,
      description: normalizeDescription(params.description),
      status: 'open',
      archivedAt: null,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    const issues = await this.listProjectIssues(params.projectId);
    await kv.setOrThrow(projectKey(params.projectId), sortIssues([issue, ...issues]));
    return issue;
  }

  async updateProjectIssue(
    projectId: string,
    issueId: string,
    patch: UpdateProjectIssueParams
  ): Promise<ProjectIssue> {
    const issues = await this.listProjectIssues(projectId);
    const index = issues.findIndex((issue) => issue.id === issueId);
    if (index === -1) throw new Error(`Issue ${issueId} not found`);

    const now = new Date().toISOString();
    const existing = issues[index]!;
    const nextStatus = patch.status ?? existing.status;
    const archivedAt =
      patch.archived === undefined ? (existing.archivedAt ?? null) : patch.archived ? now : null;

    const next: ProjectIssue = {
      ...existing,
      title: patch.title === undefined ? existing.title : normalizeTitle(patch.title),
      description:
        patch.description === undefined
          ? existing.description
          : normalizeDescription(patch.description),
      status: nextStatus,
      archivedAt,
      completedAt:
        nextStatus === existing.status
          ? (existing.completedAt ?? null)
          : nextStatus === 'completed'
            ? now
            : null,
      updatedAt: now,
    };

    if (!next.title) throw new Error('Issue title is required');

    issues[index] = next;
    await kv.setOrThrow(projectKey(projectId), sortIssues(issues));
    return next;
  }

  async deleteProjectIssue(projectId: string, issueId: string): Promise<void> {
    const issues = await this.listProjectIssues(projectId);
    const next = issues.filter((issue) => issue.id !== issueId);
    if (next.length === issues.length) throw new Error(`Issue ${issueId} not found`);

    await kv.setOrThrow(projectKey(projectId), next);
  }
}

export const projectIssuesService = new ProjectIssuesService();
