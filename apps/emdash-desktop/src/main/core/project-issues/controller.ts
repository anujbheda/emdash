import { createRPCController } from '@shared/lib/ipc/rpc';
import { projectIssuesService } from './project-issues-service';

export const projectIssuesController = createRPCController({
  listProjectIssues: projectIssuesService.listProjectIssues.bind(projectIssuesService),
  createProjectIssue: projectIssuesService.createProjectIssue.bind(projectIssuesService),
  updateProjectIssue: projectIssuesService.updateProjectIssue.bind(projectIssuesService),
  deleteProjectIssue: projectIssuesService.deleteProjectIssue.bind(projectIssuesService),
});
