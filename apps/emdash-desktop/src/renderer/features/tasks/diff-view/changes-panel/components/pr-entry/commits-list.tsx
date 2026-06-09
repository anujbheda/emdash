import { observer } from 'mobx-react-lite';
import {
  useTaskViewContext,
  useWorkspaceId,
  useWorkspaceViewModel,
} from '@renderer/features/tasks/task-view-context';
import { CommitTimelineList } from '../commit-timeline-list';
import { usePrCommits } from './use-pr-commits';

export const PrCommitsList = observer(function PrCommitsList() {
  const { projectId } = useTaskViewContext();
  const workspaceId = useWorkspaceId();
  const taskView = useWorkspaceViewModel();
  const pr = taskView.prStore?.currentPr;
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = usePrCommits(
    projectId,
    workspaceId,
    pr
  );

  const commits = data?.pages.flat() ?? [];

  return (
    <CommitTimelineList
      commits={commits}
      isLoading={isLoading}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      fetchNextPage={() => void fetchNextPage()}
    />
  );
});
