import type { ActivityRecord } from '@/types/activity';
import type { Person, Project, ProjectRole, ProjectStatus, TeamRef } from '@/types/project';
import type { TaskPriority, TaskRecord, TaskStatus } from '@/types/task';
import type { User } from '@/types/user';
import { toDateKey } from '@/utils/date';
import type { MockDatabase } from './mockDb';

/** Sample content. Dates are relative to today so schedules and overdue counts stay realistic. */

const TEAMS: TeamRef[] = [
  { id: 'smp_team_platform', name: 'Nhóm Nền tảng', organizationId: null },
  { id: 'smp_team_commerce', name: 'Nhóm Thương mại', organizationId: null },
  { id: 'smp_team_mobile', name: 'Nhóm Di động', organizationId: null },
];

const person = (key: string, fullName: string, teamName: string): Person => ({
  id: `smp_user_${key}`,
  fullName,
  email: `${key.replace('_', '.')}@sample.devflow.local`,
  avatarUrl: null,
  teamName,
});

const PEOPLE: Person[] = [
  person('minh_tran', 'Trần Quang Minh', 'Nhóm Nền tảng'),
  person('lan_nguyen', 'Nguyễn Thị Lan', 'Nhóm Thương mại'),
  person('huy_pham', 'Phạm Đức Huy', 'Nhóm Thương mại'),
  person('thao_le', 'Lê Phương Thảo', 'Nhóm Thương mại'),
  person('khoa_vo', 'Võ Anh Khoa', 'Nhóm Di động'),
  person('ngoc_dang', 'Đặng Bảo Ngọc', 'Nhóm Di động'),
  person('son_bui', 'Bùi Thanh Sơn', 'Nhóm Nền tảng'),
  person('vy_hoang', 'Hoàng Tường Vy', 'Nhóm Thương mại'),
  person('long_do', 'Đỗ Hải Long', 'Nhóm Nền tảng'),
  person('mai_truong', 'Trương Tuyết Mai', 'Nhóm Di động'),
];

type TaskSeed = [
  title: string,
  status: TaskStatus,
  priority: TaskPriority,
  assignee: string | null,
  dueOffset: number | null,
  labels: string[],
  description?: string,
];

interface ProjectSeed {
  key: string;
  code: string;
  name: string;
  description: string;
  status: ProjectStatus;
  visibility: Project['visibility'];
  team: string;
  manager: string;
  start: number;
  end: number;
  members: Array<[string, ProjectRole]>;
  /** Role given to the signed-in user, if they take part. */
  myRole: ProjectRole | null;
  tasks: TaskSeed[];
}

const ME = 'me';

const PROJECTS: ProjectSeed[] = [
  {
    key: 'checkout',
    code: 'PAY',
    name: 'Cổng thanh toán hợp nhất',
    description:
      'Gộp ba luồng thanh toán hiện tại (web, ứng dụng, đối tác) về một dịch vụ duy nhất, hỗ trợ đối soát tự động và hoàn tiền một phần.',
    status: 'ACTIVE',
    visibility: 'ORGANIZATION',
    team: 'smp_team_commerce',
    manager: 'lan_nguyen',
    start: -62,
    end: 48,
    members: [
      ['lan_nguyen', 'PROJECT_MANAGER'],
      ['huy_pham', 'DEVELOPER'],
      ['vy_hoang', 'DEVELOPER'],
      ['thao_le', 'TESTER'],
      ['son_bui', 'DEVELOPER'],
      ['mai_truong', 'VIEWER'],
    ],
    myRole: 'PROJECT_ADMIN',
    tasks: [
      ['Thiết kế lược đồ giao dịch và bảng đối soát', 'DONE', 'HIGH', 'huy_pham', -40, ['api'], 'Chuẩn hóa trạng thái giao dịch giữa ba nguồn. Mỗi giao dịch cần khóa idempotency để tránh ghi trùng.'],
      ['Tích hợp cổng thẻ nội địa qua API mới', 'DONE', 'URGENT', 'son_bui', -21, ['api', 'feature']],
      ['Xử lý webhook trùng lặp từ nhà cung cấp', 'IN_REVIEW', 'URGENT', 'huy_pham', 1, ['bug', 'api'], 'Nhà cung cấp gửi lại webhook khi phản hồi quá 5 giây, dẫn tới cộng tiền hai lần ở môi trường staging.'],
      ['Màn hình tra cứu giao dịch cho chăm sóc khách hàng', 'IN_PROGRESS', 'HIGH', 'vy_hoang', 6, ['ui', 'feature']],
      ['Hoàn tiền một phần theo từng dòng đơn hàng', 'IN_PROGRESS', 'HIGH', ME, 3, ['feature']],
      ['Mã hóa dữ liệu thẻ trong nhật ký ứng dụng', 'IN_PROGRESS', 'URGENT', 'son_bui', -2, ['security']],
      ['Kịch bản kiểm thử hồi quy luồng thanh toán', 'TODO', 'MEDIUM', 'thao_le', 9, ['docs']],
      ['Báo cáo đối soát cuối ngày xuất Excel', 'TODO', 'MEDIUM', ME, 14, ['feature']],
      ['Giảm thời gian phản hồi API tạo đơn xuống dưới 300ms', 'TODO', 'HIGH', 'huy_pham', -4, ['performance']],
      ['Cảnh báo khi tỷ lệ giao dịch lỗi vượt ngưỡng', 'TODO', 'MEDIUM', null, 18, ['feature']],
      ['Tài liệu tích hợp cho đối tác', 'BACKLOG', 'LOW', null, null, ['docs']],
      ['Hỗ trợ thanh toán định kỳ', 'BACKLOG', 'LOW', null, null, ['feature']],
      ['Tách cấu hình khóa bí mật theo môi trường', 'DONE', 'MEDIUM', 'son_bui', -33, ['security', 'tech-debt']],
      ['Nút thanh toán bị bấm hai lần trên mạng chậm', 'DONE', 'HIGH', 'vy_hoang', -9, ['bug', 'ui']],
      ['Hỗ trợ ví điện tử thế hệ cũ', 'CANCELLED', 'LOW', null, null, ['feature']],
    ],
  },
  {
    key: 'mobile',
    code: 'MOB',
    name: 'Ứng dụng khách hàng 3.0',
    description: 'Làm lại luồng đăng ký, trang chủ và thông báo đẩy của ứng dụng di động. Phát hành theo từng đợt cho 10% người dùng.',
    status: 'ACTIVE',
    visibility: 'TEAM',
    team: 'smp_team_mobile',
    manager: ME,
    start: -35,
    end: 71,
    members: [
      ['khoa_vo', 'DEVELOPER'],
      ['ngoc_dang', 'DEVELOPER'],
      ['mai_truong', 'TESTER'],
      ['minh_tran', 'PROJECT_ADMIN'],
    ],
    myRole: 'PROJECT_MANAGER',
    tasks: [
      ['Khảo sát điểm rơi trong luồng đăng ký hiện tại', 'DONE', 'MEDIUM', ME, -24, ['docs']],
      ['Đăng nhập bằng sinh trắc học', 'IN_PROGRESS', 'HIGH', 'khoa_vo', 8, ['feature', 'security']],
      ['Thiết kế lại trang chủ theo vai trò người dùng', 'IN_PROGRESS', 'MEDIUM', 'ngoc_dang', 12, ['ui']],
      ['Ứng dụng thoát đột ngột khi mở thông báo trên Android 14', 'TODO', 'URGENT', 'khoa_vo', -1, ['bug']],
      ['Trung tâm thông báo trong ứng dụng', 'TODO', 'MEDIUM', 'ngoc_dang', 22, ['feature']],
      ['Đo thời gian khởi động trên thiết bị tầm thấp', 'IN_REVIEW', 'MEDIUM', 'mai_truong', 2, ['performance']],
      ['Rà soát nội dung màn hình xin quyền', 'TODO', 'LOW', ME, 16, ['ui', 'docs']],
      ['Chế độ xem ngoại tuyến cho lịch sử đơn hàng', 'BACKLOG', 'LOW', null, null, ['feature']],
      ['Gỡ thư viện điều hướng cũ', 'BACKLOG', 'MEDIUM', null, null, ['tech-debt']],
    ],
  },
  {
    key: 'identity',
    code: 'IAM',
    name: 'Đăng nhập một lần nội bộ',
    description: 'Đưa các công cụ nội bộ về chung một nhà cung cấp danh tính, kèm xác thực hai lớp bắt buộc cho tài khoản quản trị.',
    status: 'PLANNING',
    visibility: 'PRIVATE',
    team: 'smp_team_platform',
    manager: 'minh_tran',
    start: 7,
    end: 98,
    members: [
      ['minh_tran', 'PROJECT_MANAGER'],
      ['long_do', 'DEVELOPER'],
    ],
    myRole: 'PROJECT_ADMIN',
    tasks: [
      ['Kiểm kê công cụ nội bộ cần tích hợp', 'TODO', 'HIGH', 'long_do', 11, ['docs']],
      ['So sánh hai phương án nhà cung cấp danh tính', 'IN_PROGRESS', 'HIGH', 'minh_tran', 5, ['security']],
      ['Kế hoạch chuyển đổi tài khoản hiện có', 'BACKLOG', 'MEDIUM', ME, 25, ['docs']],
    ],
  },
  {
    key: 'observability',
    code: 'OBS',
    name: 'Giám sát và nhật ký tập trung',
    description: 'Chuẩn hóa nhật ký, số liệu và truy vết cho toàn bộ dịch vụ backend.',
    status: 'COMPLETED',
    visibility: 'ORGANIZATION',
    team: 'smp_team_platform',
    manager: 'long_do',
    start: -140,
    end: -18,
    members: [
      ['long_do', 'PROJECT_ADMIN'],
      ['son_bui', 'DEVELOPER'],
    ],
    myRole: null,
    tasks: [
      ['Chuẩn hóa định dạng nhật ký JSON', 'DONE', 'HIGH', 'long_do', -90, ['tech-debt']],
      ['Bảng theo dõi độ trễ theo dịch vụ', 'DONE', 'MEDIUM', 'son_bui', -55, ['performance']],
      ['Truy vết phân tán giữa các dịch vụ', 'DONE', 'HIGH', 'son_bui', -30, ['feature']],
      ['Tài liệu xử lý sự cố', 'DONE', 'LOW', 'long_do', -20, ['docs']],
    ],
  },
  {
    key: 'portal',
    code: 'VEN',
    name: 'Cổng nhà cung cấp',
    description: 'Cho phép nhà cung cấp tự cập nhật hồ sơ, bảng giá và theo dõi đơn đặt hàng.',
    status: 'ON_HOLD',
    visibility: 'ORGANIZATION',
    team: 'smp_team_commerce',
    manager: 'vy_hoang',
    start: -80,
    end: -3,
    members: [
      ['vy_hoang', 'PROJECT_ADMIN'],
      ['huy_pham', 'DEVELOPER'],
    ],
    myRole: null,
    tasks: [
      ['Đăng ký hồ sơ nhà cung cấp', 'DONE', 'MEDIUM', 'huy_pham', -50, ['feature']],
      ['Tải lên bảng giá hàng loạt', 'TODO', 'HIGH', 'huy_pham', -12, ['feature']],
      ['Phê duyệt thay đổi giá', 'BACKLOG', 'MEDIUM', null, null, ['feature']],
    ],
  },
];

export function createSeed(user: User): MockDatabase {
  const now = Date.now();
  const day = (offset: number) => toDateKey(new Date(now + offset * 86_400_000));
  /** A past timestamp, never later than a minute ago. */
  const ago = (days: number, hours = 0) =>
    new Date(now - Math.max(60_000, days * 86_400_000 + hours * 3_600_000)).toISOString();

  const me: Person = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    avatarUrl: user.avatarUrl,
    teamName: 'Nhóm Nền tảng',
  };
  const uid = (key: string) => (key === ME ? me.id : `smp_user_${key}`);

  const db: MockDatabase = {
    people: [me, ...PEOPLE],
    teams: [...TEAMS],
    projects: [],
    members: [],
    tasks: [],
    comments: [],
    attachments: [],
    activities: [],
    sequences: {},
  };

  const addActivity = (activity: Omit<ActivityRecord, 'id'>) =>
    db.activities.push({ id: `smp_act_${db.activities.length}`, ...activity });

  PROJECTS.forEach((seed, projectIndex) => {
    const projectId = `smp_prj_${seed.key}`;
    const managerId = uid(seed.manager);
    const createdDaysAgo = Math.max(3 + projectIndex, -seed.start + 4);
    const createdAt = ago(createdDaysAgo);

    const memberRoles = new Map<string, ProjectRole>(seed.members.map(([key, role]) => [uid(key), role]));
    if (seed.myRole) memberRoles.set(me.id, seed.myRole);
    memberRoles.forEach((role, userId) => db.members.push({ projectId, userId, role, joinedAt: createdAt }));

    const adminId = [...memberRoles].find(([, role]) => role === 'PROJECT_ADMIN')?.[0] ?? managerId;
    addActivity({ projectId, type: 'PROJECT_CREATED', actorId: adminId, taskId: null, taskNumber: null, subject: seed.name, from: null, to: null, createdAt });

    let updatedAt = createdAt;
    seed.tasks.forEach(([title, status, priority, assignee, dueOffset, labels, description], index) => {
      const number = index + 1;
      const id = `${projectId}_t${number}`;
      const age = Math.max(1, createdDaysAgo - 1 - index * 2);
      const taskCreated = ago(age, index);
      const touched = status === 'BACKLOG' ? taskCreated : ago(Math.min((index * 3) % 9, age - 1), 2 + index);
      const task: TaskRecord = {
        id,
        projectId,
        number,
        title,
        description: description ?? '',
        status,
        priority,
        assigneeId: assignee ? uid(assignee) : null,
        creatorId: managerId,
        startDate: status === 'BACKLOG' || dueOffset === null ? null : day(dueOffset - 10),
        dueDate: dueOffset === null ? null : day(dueOffset),
        labels,
        rank: number * 1000,
        createdAt: taskCreated,
        updatedAt: touched,
        completedAt: status === 'DONE' ? touched : null,
      };
      db.tasks.push(task);
      const base = { projectId, taskId: id, taskNumber: number, subject: title };
      addActivity({ ...base, type: 'TASK_CREATED', actorId: managerId, from: null, to: null, createdAt: taskCreated });
      if (status !== 'BACKLOG' && status !== 'TODO') {
        addActivity({ ...base, type: 'STATUS_CHANGED', actorId: task.assigneeId ?? managerId, from: 'TODO', to: status, createdAt: touched });
      }
      if (touched > updatedAt) updatedAt = touched;
    });
    db.sequences[projectId] = seed.tasks.length;

    db.projects.push({
      id: projectId,
      name: seed.name,
      code: seed.code,
      description: seed.description,
      status: seed.status,
      visibility: seed.visibility,
      managerId,
      teamId: seed.team,
      startDate: day(seed.start),
      endDate: day(seed.end),
      createdAt,
      updatedAt,
    });
  });

  const comments: Array<[taskId: string, author: string, body: string, hoursAgo: number, mentionIds: string[]]> = [
    ['smp_prj_checkout_t3', 'thao_le', 'Đã tái hiện được trên staging: gửi lại cùng mã sự kiện hai lần thì số dư bị cộng đôi.', 28, []],
    ['smp_prj_checkout_t3', 'huy_pham', 'Mình thêm ràng buộc duy nhất theo mã sự kiện và trả 200 cho bản lặp. @Lê Phương Thảo kiểm tra lại giúp nhé.', 5, ['smp_user_thao_le']],
  ];
  comments.forEach(([taskId, author, body, hours, mentionIds], index) => {
    const createdAt = ago(0, hours);
    db.comments.push({ id: `smp_cmt_${index}`, taskId, authorId: uid(author), body, mentionIds, createdAt });
    const task = db.tasks.find((t) => t.id === taskId);
    if (task) {
      addActivity({ projectId: task.projectId, type: 'COMMENT_ADDED', actorId: uid(author), taskId, taskNumber: task.number, subject: task.title, from: null, to: null, createdAt });
    }
  });

  return db;
}
