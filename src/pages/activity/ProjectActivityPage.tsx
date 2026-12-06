import { useState } from 'react';
import { ActivityList } from '@/components/activity/ActivityList';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { LoadingState } from '@/components/common/LoadingState';
import { useProjectWorkspace } from '@/components/project/projectWorkspace';
import { ACTIVITY_CATEGORY_LABELS } from '@/constants/project';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDataVersion } from '@/hooks/useDataVersion';
import { activityService } from '@/services/activityService';
import type { ActivityCategory, ProjectActivity } from '@/types/activity';
import { formatDay, toDateKey, todayKey } from '@/utils/date';

const PAGE_SIZE = 25;

function groupByDay(activities: ProjectActivity[]): Array<[string, ProjectActivity[]]> {
  const groups = new Map<string, ProjectActivity[]>();
  activities.forEach((a) => {
    const day = toDateKey(new Date(a.createdAt));
    groups.set(day, [...(groups.get(day) ?? []), a]);
  });
  return [...groups];
}

function dayHeading(day: string): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === todayKey()) return 'Hôm nay';
  if (day === toDateKey(yesterday)) return 'Hôm qua';
  return formatDay(day);
}

export function ProjectActivityPage() {
  const { project } = useProjectWorkspace();
  const version = useDataVersion();
  const [actorId, setActorId] = useState('ALL');
  const [category, setCategory] = useState<ActivityCategory | 'ALL'>('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const invalidRange = Boolean(from && to && to < from);
  const { data, loading, error, reload } = useAsyncResource(
    () => activityService.list({ projectId: project.id, actorId, category, from: from || undefined, to: to || undefined, size: limit }),
    [project.id, actorId, category, from, to, limit, version],
  );

  const filtered = actorId !== 'ALL' || category !== 'ALL' || Boolean(from) || Boolean(to);
  const resetLimit = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setLimit(PAGE_SIZE);
  };
  const clear = () => {
    setActorId('ALL');
    setCategory('ALL');
    setFrom('');
    setTo('');
    setLimit(PAGE_SIZE);
  };

  const dateField = (label: string, value: string, onChange: (v: string) => void) => (
    <label className="flex items-center gap-1.5 text-[13px] text-[#667085]">
      {label}
      <input
        type="date"
        value={value}
        aria-invalid={invalidRange}
        onChange={(e) => resetLimit(onChange)(e.target.value)}
        className="h-9 rounded-lg border border-[#E6E9F0] bg-white px-2 text-[13px] text-[#182230] focus:border-[#4F46E5] focus:outline-none aria-[invalid=true]:border-rose-400"
      />
    </label>
  );

  return (
    <section aria-label="Lịch sử hoạt động" className="rounded-xl border border-[#E6E9F0] bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E6E9F0] px-4 py-3">
        <FilterDropdown
          label="Người thực hiện"
          value={actorId}
          onChange={resetLimit(setActorId)}
          options={[{ label: 'Tất cả', value: 'ALL' }, ...(data?.actors ?? []).map((a) => ({ label: a.fullName, value: a.id }))]}
        />
        <FilterDropdown
          label="Loại"
          value={category}
          onChange={resetLimit(setCategory)}
          options={[
            { label: 'Tất cả', value: 'ALL' },
            ...(Object.entries(ACTIVITY_CATEGORY_LABELS) as Array<[ActivityCategory, string]>).map(([value, label]) => ({ value, label })),
          ]}
        />
        {dateField('Từ', from, setFrom)}
        {dateField('Đến', to, setTo)}
        {filtered && (
          <Button variant="ghost" onClick={clear}>
            Xóa lọc
          </Button>
        )}
        {data && <span className="ml-auto text-[12px] tabular-nums text-[#667085]">{data.totalElements} hoạt động</span>}
      </div>

      <div className="px-4 py-2">
        {invalidRange ? (
          <p role="alert" className="py-6 text-center text-[13px] text-rose-600">
            Ngày kết thúc của khoảng thời gian phải sau ngày bắt đầu.
          </p>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void reload()} className="my-2" />
        ) : loading && !data ? (
          <LoadingState variant="list" rows={6} />
        ) : !data || data.content.length === 0 ? (
          <EmptyState className="my-2" title="Không có hoạt động" description={filtered ? 'Không có hoạt động nào khớp bộ lọc.' : 'Mọi thay đổi trong dự án sẽ được ghi lại tại đây.'} />
        ) : (
          <>
            {groupByDay(data.content).map(([day, items]) => (
              <div key={day} className="py-2">
                <h2 className="text-[12px] font-semibold text-[#182230]">{dayHeading(day)}</h2>
                <ActivityList activities={items} />
              </div>
            ))}
            {data.content.length < data.totalElements && (
              <div className="flex justify-center py-2">
                <Button size="sm" disabled={loading} onClick={() => setLimit((n) => n + PAGE_SIZE)}>
                  {loading ? 'Đang tải...' : 'Tải thêm'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
