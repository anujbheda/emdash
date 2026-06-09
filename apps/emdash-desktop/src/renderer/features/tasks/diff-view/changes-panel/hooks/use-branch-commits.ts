import { useInfiniteQuery } from '@tanstack/react-query';
import { rpc } from '@renderer/lib/ipc';
import { branchRef, localRef, type Branch, type Commit } from '@shared/core/git/git';

const PAGE_SIZE = 50;

type BranchCommitsPage = {
  commits: Commit[];
  aheadCount: number;
};

function branchKey(branch: Branch | undefined): string {
  if (!branch) return 'none';
  if (branch.type === 'remote') return `${branch.remote.name}/${branch.branch}`;
  return branch.branch;
}

export function useBranchCommits({
  projectId,
  workspaceId,
  branchName,
  baseBranch,
  version,
}: {
  projectId: string;
  workspaceId: string;
  branchName: string | null;
  baseBranch: Branch | undefined;
  version: number;
}) {
  const hasBase = baseBranch !== undefined;

  return useInfiniteQuery({
    queryKey: [
      projectId,
      workspaceId,
      'branch-commits',
      branchName ?? 'detached',
      branchKey(baseBranch),
      version,
    ],
    queryFn: async ({ pageParam }: { pageParam: number }): Promise<BranchCommitsPage> => {
      const result = await rpc.workspace.git.getLog(
        projectId,
        workspaceId,
        PAGE_SIZE,
        pageParam,
        undefined,
        undefined,
        baseBranch ? branchRef(baseBranch) : undefined,
        branchName ? localRef(branchName) : undefined
      );
      if (!result.success) throw new Error('Failed to load branch commits');

      return {
        commits: hasBase
          ? result.data.commits
          : result.data.commits.filter((commit) => !commit.isPushed),
        aheadCount: result.data.aheadCount,
      };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages, lastPageParam) => {
      const loaded = pages.reduce((count, page) => count + page.commits.length, 0);
      const total = pages[0]?.aheadCount ?? loaded;
      if (loaded >= total || lastPage.commits.length < PAGE_SIZE) return undefined;
      return lastPageParam + PAGE_SIZE;
    },
    enabled: !!branchName,
    staleTime: 30_000,
  });
}
