import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { rpc } from '@renderer/lib/ipc';
import type {
  CreateProjectIssueParams,
  UpdateProjectIssueParams,
} from '@shared/core/project-issues/project-issues';

function projectIssuesQueryKey(projectId: string) {
  return ['project-issues', projectId] as const;
}

export function useProjectIssues(projectId: string) {
  const queryClient = useQueryClient();

  function invalidateProjectIssues() {
    void queryClient.invalidateQueries({ queryKey: projectIssuesQueryKey(projectId) });
  }

  const issues = useQuery({
    queryKey: projectIssuesQueryKey(projectId),
    queryFn: () => rpc.projectIssues.listProjectIssues(projectId),
    placeholderData: keepPreviousData,
    enabled: Boolean(projectId),
  });

  const create = useMutation({
    mutationFn: (params: CreateProjectIssueParams) => rpc.projectIssues.createProjectIssue(params),
    onSuccess: invalidateProjectIssues,
  });

  const update = useMutation({
    mutationFn: ({ issueId, patch }: { issueId: string; patch: UpdateProjectIssueParams }) =>
      rpc.projectIssues.updateProjectIssue(projectId, issueId, patch),
    onSuccess: invalidateProjectIssues,
  });

  const destroy = useMutation({
    mutationFn: (issueId: string) => rpc.projectIssues.deleteProjectIssue(projectId, issueId),
    onSuccess: invalidateProjectIssues,
  });

  return { issues, create, update, destroy };
}
