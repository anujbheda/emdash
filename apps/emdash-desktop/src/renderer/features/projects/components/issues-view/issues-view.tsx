import { Archive, CheckCircle2, Circle, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { toast } from '@renderer/lib/hooks/use-toast';
import { useParams } from '@renderer/lib/layout/navigation-provider';
import { Badge } from '@renderer/lib/ui/badge';
import { Button } from '@renderer/lib/ui/button';
import { Checkbox } from '@renderer/lib/ui/checkbox';
import { EmptyState } from '@renderer/lib/ui/empty-state';
import { Input } from '@renderer/lib/ui/input';
import { RelativeTime } from '@renderer/lib/ui/relative-time';
import { SearchInput } from '@renderer/lib/ui/search-input';
import { Textarea } from '@renderer/lib/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@renderer/lib/ui/toggle-group';
import { cn } from '@renderer/utils/utils';
import type {
  ProjectIssue,
  UpdateProjectIssueParams,
} from '@shared/core/project-issues/project-issues';
import { useProjectIssues } from './use-project-issues';

type IssueTab = 'open' | 'completed' | 'archived';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The issue could not be saved.';
}

function IssueComposer({
  projectId,
  onCreate,
  disabled,
}: {
  projectId: string;
  onCreate: ReturnType<typeof useProjectIssues>['create']['mutateAsync'];
  disabled: boolean;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTitle = title.trim();
    if (!nextTitle) return;

    try {
      await onCreate({
        projectId,
        title: nextTitle,
        description: description.trim() || undefined,
      });
      setTitle('');
      setDescription('');
    } catch (error) {
      toast({
        title: 'Could not create issue',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 rounded-md border border-border p-3"
    >
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="New issue"
        disabled={disabled}
      />
      <Textarea
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="Description"
        className="min-h-20 resize-none"
        disabled={disabled}
      />
      <div className="flex justify-end">
        <Button type="submit" disabled={disabled || !title.trim()}>
          <Plus className="size-3.5" />
          Create Issue
        </Button>
      </div>
    </form>
  );
}

function IssueRow({
  issue,
  tab,
  onToggleStatus,
  onArchive,
  onRestore,
  onDelete,
  disabled,
}: {
  issue: ProjectIssue;
  tab: IssueTab;
  onToggleStatus: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
  disabled: boolean;
}) {
  const isCompleted = issue.status === 'completed';
  const isArchived = Boolean(issue.archivedAt);

  return (
    <div className="group flex w-full items-start gap-3 rounded-lg p-3 transition-colors hover:bg-background-1">
      <Checkbox
        className="mt-0.5"
        checked={isCompleted}
        disabled={disabled || isArchived}
        onCheckedChange={onToggleStatus}
        aria-label={isCompleted ? 'Mark issue open' : 'Mark issue completed'}
      />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          {isCompleted ? (
            <CheckCircle2 className="size-3.5 shrink-0 text-foreground-success" />
          ) : (
            <Circle className="size-3.5 shrink-0 text-foreground-passive" />
          )}
          <span
            className={cn(
              'min-w-0 truncate text-left text-sm',
              isCompleted && 'text-foreground-muted line-through decoration-foreground-passive'
            )}
          >
            {issue.title}
          </span>
          {isArchived && (
            <Badge variant="secondary" className="shrink-0">
              Archived
            </Badge>
          )}
        </div>
        {issue.description && (
          <p className="mt-1 line-clamp-2 text-left text-xs leading-relaxed text-foreground-muted">
            {issue.description}
          </p>
        )}
        <RelativeTime
          value={issue.updatedAt}
          className="mt-1 block font-mono text-xs text-foreground-passive"
          compact
        />
      </div>
      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        {tab === 'archived' ? (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onRestore}
            disabled={disabled}
            aria-label="Restore issue"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onArchive}
            disabled={disabled}
            aria-label="Archive issue"
          >
            <Archive className="size-3.5" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onDelete}
          disabled={disabled}
          aria-label="Delete issue"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

function issueMatchesQuery(issue: ProjectIssue, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  return (
    issue.title.toLowerCase().includes(normalized) ||
    (issue.description?.toLowerCase().includes(normalized) ?? false)
  );
}

export function IssuesView() {
  const {
    params: { projectId },
  } = useParams('project');
  const { issues, create, update, destroy } = useProjectIssues(projectId);
  const [tab, setTab] = useState<IssueTab>('open');
  const [searchQuery, setSearchQuery] = useState('');

  const allIssues = issues.data ?? [];
  const openIssues = allIssues.filter((issue) => !issue.archivedAt && issue.status === 'open');
  const completedIssues = allIssues.filter(
    (issue) => !issue.archivedAt && issue.status === 'completed'
  );
  const archivedIssues = allIssues.filter((issue) => Boolean(issue.archivedAt));

  const displayIssues = useMemo(() => {
    const source =
      tab === 'open' ? openIssues : tab === 'completed' ? completedIssues : archivedIssues;
    return source.filter((issue) => issueMatchesQuery(issue, searchQuery));
  }, [archivedIssues, completedIssues, openIssues, searchQuery, tab]);

  const isMutating = create.isPending || update.isPending || destroy.isPending;

  async function updateIssue(issueId: string, patch: UpdateProjectIssueParams) {
    try {
      await update.mutateAsync({ issueId, patch });
    } catch (error) {
      toast({
        title: 'Could not update issue',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    }
  }

  async function deleteIssue(issueId: string) {
    try {
      await destroy.mutateAsync(issueId);
    } catch (error) {
      toast({
        title: 'Could not delete issue',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    }
  }

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col">
      <div className="flex shrink-0 flex-col gap-4 border-b border-border pb-3">
        <IssueComposer projectId={projectId} onCreate={create.mutateAsync} disabled={isMutating} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ToggleGroup
            multiple={false}
            value={[tab]}
            onValueChange={([value]) => {
              if (value) setTab(value as IssueTab);
            }}
          >
            <ToggleGroupItem value="open">Open ({openIssues.length})</ToggleGroupItem>
            <ToggleGroupItem value="completed">
              Completed ({completedIssues.length})
            </ToggleGroupItem>
            <ToggleGroupItem value="archived">Archived ({archivedIssues.length})</ToggleGroupItem>
          </ToggleGroup>
          <SearchInput
            placeholder="Search issues..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="w-56"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-3" style={{ scrollbarWidth: 'none' }}>
        {issues.isLoading ? (
          <EmptyState label="Loading issues" />
        ) : issues.error ? (
          <EmptyState label="Could not load issues" description={getErrorMessage(issues.error)} />
        ) : displayIssues.length === 0 ? (
          <EmptyState label="No issues" description="No issues found" />
        ) : (
          <div className="flex flex-col">
            {displayIssues.map((issue) => (
              <IssueRow
                key={issue.id}
                issue={issue}
                tab={tab}
                disabled={isMutating}
                onToggleStatus={() =>
                  void updateIssue(issue.id, {
                    status: issue.status === 'completed' ? 'open' : 'completed',
                  })
                }
                onArchive={() => void updateIssue(issue.id, { archived: true })}
                onRestore={() => void updateIssue(issue.id, { archived: false })}
                onDelete={() => void deleteIssue(issue.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
