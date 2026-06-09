import { observer } from 'mobx-react-lite';
import { useEffect, useRef } from 'react';
import {
  useTaskViewContext,
  useWorkspace,
  useWorkspaceId,
  useWorkspaceViewModel,
} from '@renderer/features/tasks/task-view-context';
import { CommitTimelineList } from './components/commit-timeline-list';
import { SectionHeader } from './components/section-header';
import { useBranchCommits } from './hooks/use-branch-commits';

export const BranchCommitsSection = observer(function BranchCommitsSection({
  collapsed,
  onToggleCollapsed,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}) {
  const { projectId } = useTaskViewContext();
  const workspace = useWorkspace();
  const workspaceId = useWorkspaceId();
  const taskView = useWorkspaceViewModel();
  const git = workspace.git;
  const changesView = taskView.diffView?.changesView;
  const query = useBranchCommits({
    projectId,
    workspaceId,
    branchName: git.headKind === 'branch' ? git.branchName : null,
    baseBranch: workspace.repository.defaultBranch,
    version: git.fullStatus.lastUpdatedAt,
  });
  const commits = query.data?.pages.flatMap((page) => page.commits) ?? [];
  const commitCount = query.data?.pages[0]?.aheadCount ?? commits.length;
  const didAutoExpand = useRef(false);

  useEffect(() => {
    if (didAutoExpand.current || query.isLoading || commitCount === 0) return;
    didAutoExpand.current = true;
    changesView?.setExpanded((previous) => ({ ...previous, commits: true }));
  }, [changesView, commitCount, query.isLoading]);

  return (
    <>
      <SectionHeader
        label="Commits"
        count={commitCount}
        collapsed={collapsed}
        onToggleCollapsed={onToggleCollapsed}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <CommitTimelineList
          commits={commits}
          isLoading={query.isLoading}
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          fetchNextPage={() => void query.fetchNextPage()}
          emptyLabel={git.headKind === 'unborn' ? 'No commits yet' : 'No branch commits'}
          emptyDescription={
            git.headKind === 'unborn'
              ? 'Create the first commit to start this branch.'
              : 'Commits unique to this branch will appear here.'
          }
        />
      </div>
    </>
  );
});
