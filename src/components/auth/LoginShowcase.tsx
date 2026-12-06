import { AlertCircle, ArrowUp, Minus } from 'lucide-react';

type Tone = 'high' | 'mid' | 'low';

interface MockTask {
  code: string;
  title: string;
  tone: Tone;
  assignee: string;
  label?: string;
}

interface MockColumn {
  name: string;
  dot: string;
  tasks: MockTask[];
}

const COLUMNS: MockColumn[] = [
  {
    name: 'Cần làm',
    dot: '#667085',
    tasks: [
      { code: 'CHK-41', title: 'Tích hợp cổng thanh toán VNPay', tone: 'high', assignee: 'MT', label: 'Backend' },
      { code: 'CHK-44', title: 'Viết test luồng hoàn tiền', tone: 'low', assignee: 'AK' },
    ],
  },
  {
    name: 'Đang làm',
    dot: '#4F46E5',
    tasks: [
      { code: 'CHK-38', title: 'Màn hình xác nhận đơn hàng', tone: 'mid', assignee: 'LH', label: 'Frontend' },
      { code: 'CHK-39', title: 'Sửa lỗi làm tròn số tiền', tone: 'high', assignee: 'MT', label: 'Bug' },
    ],
  },
  {
    name: 'Đang review',
    dot: '#D97706',
    tasks: [{ code: 'CHK-35', title: 'Cache danh mục sản phẩm', tone: 'mid', assignee: 'AK', label: 'Backend' }],
  },
  {
    name: 'Hoàn thành',
    dot: '#16A34A',
    tasks: [
      { code: 'CHK-31', title: 'Thiết kế API giỏ hàng', tone: 'low', assignee: 'LH' },
      { code: 'CHK-30', title: 'Thiết lập CI cho nhánh release', tone: 'low', assignee: 'AK' },
    ],
  },
];

const TONE_ICON = {
  high: <AlertCircle className="h-3 w-3 text-[#F87171]" />,
  mid: <ArrowUp className="h-3 w-3 text-[#FBBF24]" />,
  low: <Minus className="h-3 w-3 text-[#667085]" />,
};

const POINTS = [
  'Theo dõi dự án, sprint và tiến độ trên cùng một nền tảng',
  'Phân quyền theo tổ chức, nhóm và từng dự án',
  'Mọi thay đổi của công việc đều có lịch sử truy vết',
];

export function LoginShowcase() {
  return (
    <aside className="relative hidden overflow-hidden bg-[#111827] text-white lg:flex lg:w-[56%] lg:flex-col xl:w-[58%]">
      {/* Fine blueprint grid, fades out toward the bottom */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            'linear-gradient(#1F2937 1px, transparent 1px), linear-gradient(90deg, #1F2937 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          maskImage: 'linear-gradient(to bottom, black 0%, black 55%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 55%, transparent 100%)',
        }}
      />

      <div className="relative flex flex-1 flex-col px-12 pt-12 xl:px-16 xl:pt-14">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] font-semibold">D</div>
          <span className="text-[16px] font-semibold tracking-[-0.02em]">DevFlow</span>
        </div>

        <div className="mt-14 max-w-[480px]">
          <h2 className="text-[26px] font-semibold leading-[1.25] tracking-[-0.02em] xl:text-[30px]">
            Từ yêu cầu đến bản phát hành, một luồng công việc rõ ràng.
          </h2>
          <ul className="mt-6 space-y-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-[14px] leading-[1.5] text-[#9CA3AF]">
                <span aria-hidden className="mt-[9px] h-px w-4 shrink-0 bg-[#4F46E5]" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Board preview, deliberately cropped by the panel edge */}
        <div aria-hidden className="relative mt-auto pt-12">
          <div className="-mr-24 rounded-tl-xl border border-b-0 border-r-0 border-[#273244] bg-[#0F1623] p-4 pb-0">
            <div className="mb-3 flex items-center gap-2 text-[12px] text-[#9CA3AF]">
              <span className="font-mono text-[#D1D5DB]">CHK</span>
              <span>Nền tảng thanh toán</span>
              <span className="rounded bg-[#1F2937] px-1.5 py-0.5 text-[11px]">Sprint 14</span>
            </div>
            <div className="flex gap-3">
              {COLUMNS.map((col) => (
                <div key={col.name} className="w-[190px] shrink-0">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#9CA3AF]">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: col.dot }} />
                    {col.name}
                    <span className="text-[#667085]">{col.tasks.length}</span>
                  </div>
                  <div className="space-y-2">
                    {col.tasks.map((task) => (
                      <div key={task.code} className="rounded-lg border border-[#273244] bg-[#172033] p-2.5">
                        <p className="text-[12px] leading-[1.4] text-[#E5E7EB]">{task.title}</p>
                        <div className="mt-2.5 flex items-center gap-1.5">
                          {TONE_ICON[task.tone]}
                          <span className="font-mono text-[10px] text-[#667085]">{task.code}</span>
                          {task.label && (
                            <span className="rounded bg-[#1F2937] px-1.5 py-px text-[10px] text-[#9CA3AF]">{task.label}</span>
                          )}
                          <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-[#273244] text-[9px] font-medium text-[#D1D5DB]">
                            {task.assignee}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="h-24" />
          </div>
        </div>
      </div>
    </aside>
  );
}
