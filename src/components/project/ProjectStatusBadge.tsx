import { StatusBadge } from '@/components/common/StatusBadge';
import { PROJECT_STATUS_META } from '@/constants/project';
import type { ProjectStatus } from '@/types/project';

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const meta = PROJECT_STATUS_META[status];
  return <StatusBadge status={status} label={meta.label} tone={meta.tone} />;
}
