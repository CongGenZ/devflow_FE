import type {
  PermissionDefinition,
  RoleMetadata,
  RolePermissionMatrix,
  ScopedRoleRule,
} from '@/types/rbac';

/**
 * Static RBAC catalog describing platform roles and permissions.
 * The backend does not yet expose RBAC endpoints, so this is the source of truth for the UI.
 */
export const ROLE_METADATA_LIST: Array<Omit<RoleMetadata, 'userCount'>> = [
  {
    code: 'ADMIN',
    label: 'Quản trị viên nền tảng',
    scope: 'Platform',
    description: 'Toàn quyền quản trị đối với người dùng, tổ chức, nhóm và bảo mật RBAC.',
    immutable: true,
  },
  {
    code: 'PM',
    label: 'Quản lý dự án (PM)',
    scope: 'Delivery',
    description: 'Điều phối tiến độ bàn giao, liên kết đa nhóm và phân bổ nhân sự tổ chức.',
  },
  {
    code: 'PO',
    label: 'Chủ sản phẩm (PO)',
    scope: 'Delivery',
    description: 'Quản lý thứ tự ưu tiên lộ trình, theo dõi nhân sự tổ chức và nghiệm thu với các bên liên quan.',
  },
  {
    code: 'BA',
    label: 'Phân tích nghiệp vụ (BA)',
    scope: 'Delivery',
    description: 'Truy cập danh sách tổ chức, đặc tả nghiệp vụ miền và tài liệu nhóm phát triển.',
  },
  {
    code: 'LEADER',
    label: 'Trưởng nhóm kỹ thuật',
    scope: 'Delivery',
    description: 'Dẫn dắt các nhóm kỹ thuật, phê duyệt thành viên nhóm và quản lý quy trình làm việc.',
  },
  {
    code: 'DEVELOPER',
    label: 'Lập trình viên',
    scope: 'Delivery',
    description: 'Thành viên đóng góp kỹ thuật tiêu chuẩn trong các tổ chức và nhóm được phân công.',
  },
  {
    code: 'QA',
    label: 'Kỹ sư QA',
    scope: 'Quality',
    description: 'Thành viên kiểm thử chất lượng với quyền xem nhóm và mức độ sẵn sàng phát hành.',
  },
  {
    code: 'UAT',
    label: 'Kiểm duyệt viên UAT',
    scope: 'Quality',
    description: 'Người xác minh nghiệm thu nghiệp vụ trong phạm vi tổ chức và nhóm được chỉ định.',
  },
];

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  {
    id: 'user.read',
    key: 'user.read',
    label: 'Xem danh mục người dùng',
    description: 'Tìm kiếm tài khoản nền tảng, xem phân quyền vai trò và thông tin đăng nhập.',
    domain: 'USER_GOVERNANCE',
  },
  {
    id: 'user.create',
    key: 'user.create',
    label: 'Cấp & chỉnh sửa người dùng',
    description: 'Tạo tài khoản mới, chỉnh sửa hồ sơ người dùng và gán vai trò nền tảng.',
    domain: 'USER_GOVERNANCE',
    critical: true,
  },
  {
    id: 'user.status',
    key: 'user.status',
    label: 'Tạm khóa & xóa người dùng',
    description: 'Cập nhật trạng thái vòng đời (Hoạt động/Tạm khóa) hoặc xóa mềm tài khoản.',
    domain: 'USER_GOVERNANCE',
    critical: true,
  },
  {
    id: 'org.read',
    key: 'org.read',
    label: 'Xem tổ chức',
    description: 'Xem không gian làm việc của tổ chức, slug và thông tin tổng quan thành viên.',
    domain: 'ORGANIZATION_GOVERNANCE',
  },
  {
    id: 'org.write',
    key: 'org.write',
    label: 'Tạo & cấu hình tổ chức',
    description: 'Tạo tổ chức tenant mới và cập nhật thông tin không gian làm việc.',
    domain: 'ORGANIZATION_GOVERNANCE',
  },
  {
    id: 'org.members',
    key: 'org.members',
    label: 'Quản lý thành viên tổ chức',
    description: 'Mời thành viên qua email, điều chỉnh vai trò tổ chức và gỡ bỏ thành viên.',
    domain: 'ORGANIZATION_GOVERNANCE',
  },
  {
    id: 'team.read',
    key: 'team.read',
    label: 'Xem các nhóm kỹ thuật',
    description: 'Xem danh sách thành viên nhóm, phân công trưởng nhóm và trạng thái vận hành.',
    domain: 'TEAM_GOVERNANCE',
  },
  {
    id: 'team.write',
    key: 'team.write',
    label: 'Tạo & chỉnh sửa nhóm',
    description: 'Tạo nhóm phát triển trong tổ chức và chỉ định trưởng nhóm.',
    domain: 'TEAM_GOVERNANCE',
  },
  {
    id: 'team.members',
    key: 'team.members',
    label: 'Quản lý nhân sự nhóm',
    description: 'Thêm thành viên tổ chức vào nhóm và điều chỉnh vai trò Trưởng nhóm / Thành viên.',
    domain: 'TEAM_GOVERNANCE',
  },
  {
    id: 'rbac.manage',
    key: 'rbac.manage',
    label: 'Cấu hình ma trận RBAC',
    description: 'Thay đổi chính sách quyền hạn vai trò và ranh giới truy cập trên nền tảng.',
    domain: 'SECURITY_AUDIT',
    critical: true,
  },
  {
    id: 'audit.view',
    key: 'audit.view',
    label: 'Xem nhật ký kiểm tra bảo mật',
    description: 'Theo dõi cấp phát tài khoản, nâng cấp vai trò và lịch sử thay đổi thành viên.',
    domain: 'SECURITY_AUDIT',
  },
];

export const DEFAULT_ROLE_MATRIX: RolePermissionMatrix = {
  ADMIN: PERMISSION_DEFINITIONS.map((p) => p.id),
  PM: ['user.read', 'org.read', 'org.write', 'org.members', 'team.read', 'team.write', 'team.members', 'audit.view'],
  PO: ['user.read', 'org.read', 'org.members', 'team.read', 'audit.view'],
  BA: ['user.read', 'org.read', 'team.read'],
  LEADER: ['user.read', 'org.read', 'org.members', 'team.read', 'team.write', 'team.members', 'audit.view'],
  DEVELOPER: ['org.read', 'team.read'],
  QA: ['org.read', 'team.read', 'audit.view'],
  UAT: ['org.read', 'team.read'],
};

export const SCOPED_ROLE_RULES: ScopedRoleRule[] = [
  {
    scope: 'Organization',
    role: 'OWNER',
    label: 'Chủ sở hữu tổ chức',
    summary: 'Chủ sở hữu chịu trách nhiệm duy nhất cho mỗi tenant (ràng buộc duy nhất).',
    capabilities: [
      'Cập nhật cài đặt tổ chức hoặc xóa mềm tổ chức',
      'Cấp hoặc thu hồi quyền Quản trị viên (ADMIN) trong tổ chức',
      'Thêm, cập nhật hoặc gỡ thành viên và các nhóm của tổ chức',
    ],
  },
  {
    scope: 'Organization',
    role: 'ADMIN',
    label: 'Quản trị viên tổ chức',
    summary: 'Quản trị viên được ủy quyền trong tenant, không có quyền chuyển nhượng hoặc xóa quyền sở hữu.',
    capabilities: [
      'Cập nhật thông tin tổ chức và quản lý thành viên tiêu chuẩn',
      'Tạo hoặc xóa nhóm và chỉ định vai trò Trưởng nhóm (TEAM_LEAD)',
      'Không thể gỡ Chủ sở hữu hoặc xóa tổ chức',
    ],
  },
  {
    scope: 'Organization',
    role: 'MEMBER',
    label: 'Thành viên tổ chức',
    summary: 'Thành viên đã xác thực tiêu chuẩn, giới hạn truy cập trong tài nguyên của tenant.',
    capabilities: [
      'Xem tổng quan tổ chức, danh mục thành viên và danh sách các nhóm',
      'Chủ động rời khỏi tổ chức bất kỳ lúc nào',
    ],
  },
  {
    scope: 'Team',
    role: 'TEAM_LEAD',
    label: 'Trưởng nhóm',
    summary: 'Người điều hành nhóm kỹ thuật do Chủ sở hữu hoặc Quản trị viên tổ chức bổ nhiệm.',
    capabilities: [
      'Cập nhật thông tin nhóm và trạng thái vận hành',
      'Thêm hoặc gỡ thành viên nhóm từ danh sách thành viên tổ chức',
    ],
  },
];

