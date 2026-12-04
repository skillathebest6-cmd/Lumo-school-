// UI permission map. Database RLS remains the actual security boundary.
export const ROLE = Object.freeze({
  FOUNDER: 'founder',
  PLATFORM_ADMIN: 'platform_admin',
  SCHOOL_ADMIN: 'school_admin',
  DIRECTOR: 'director_primary',
  DIRECTOR_PRIMARY: 'director_primary',
  DG_COLLEGE: 'dg_college',
  PROVISEUR_LYCEE: 'proviseur_lycee',
  DIRECTOR_TECHNICAL: 'director_technical',
  RECTOR_HIGHER: 'rector_higher',
  DEPUTY_DIRECTOR: 'deputy_director',
  GENERAL_SECRETARY: 'general_secretary',
  TEACHER: 'teacher',
  UNIT_TEACHER: 'unit_teacher',
  STUDENT: 'student',
  PARENT: 'parent',
  ACCOUNTANT: 'accountant',
  UNIT_ACCOUNTANT: 'unit_accountant',
})

const platformPermissions = [
  'platform.dashboard',
  'platform.schools.read',
  'platform.schools.manage',
  'platform.licenses.read',
  'platform.licenses.issue',
  'platform.licenses.revoke',
  'platform.subscriptions.read',
  'platform.settings.manage',
  'platform.founder_authority',
]

const unitManagementPermissions = [
  'unit.dashboard',
  'unit.students.read',
  'unit.students.manage',
  'unit.staff.manage',
  'unit.classes.manage',
  'unit.subjects.manage',
  'unit.timetable.manage',
  'unit.attendance.manage',
  'unit.assessments.manage',
  'unit.results.manage',
  'unit.documents.manage',
  'unit.announcements.manage',
  'unit.reports.read',
]

const platformAdminPermissions = platformPermissions.filter(permission => permission !== 'platform.founder_authority')

export const ROLE_ACCESS = Object.freeze({
  [ROLE.FOUNDER]: platformPermissions,
  [ROLE.PLATFORM_ADMIN]: platformAdminPermissions,
  [ROLE.SCHOOL_ADMIN]: [
    'school.dashboard',
    'school.profile.manage',
    'school.units.manage',
    'school.memberships.manage',
    'school.reports.read',
  ],
  [ROLE.DIRECTOR_PRIMARY]: unitManagementPermissions,
  [ROLE.DG_COLLEGE]: unitManagementPermissions,
  [ROLE.PROVISEUR_LYCEE]: unitManagementPermissions,
  [ROLE.DIRECTOR_TECHNICAL]: unitManagementPermissions,
  [ROLE.RECTOR_HIGHER]: unitManagementPermissions,
  [ROLE.DEPUTY_DIRECTOR]: [
    'unit.dashboard',
    'unit.students.read',
    'unit.staff.read',
    'unit.classes.read',
    'unit.timetable.read',
    'unit.attendance.read',
    'unit.assessments.read',
    'unit.results.read',
    'unit.reports.read',
  ],
  [ROLE.GENERAL_SECRETARY]: [
    'unit.dashboard',
    'unit.students.read',
    'unit.staff.read',
    'unit.documents.manage',
    'unit.announcements.manage',
  ],
  [ROLE.TEACHER]: [
    'school.dashboard',
    'teacher.assignments.read',
    'teacher.students.read_assigned',
    'teacher.attendance.manage_assigned',
    'teacher.homework.manage_assigned',
    'teacher.assessments.manage_assigned',
    'teacher.results.enter_assigned',
    'teacher.announcements.read',
  ],
  [ROLE.UNIT_TEACHER]: [
    'unit.dashboard',
    'teacher.assignments.read',
    'teacher.students.read_assigned',
    'teacher.attendance.manage_assigned',
    'teacher.homework.manage_assigned',
    'teacher.assessments.manage_assigned',
    'teacher.results.enter_assigned',
    'teacher.announcements.read',
  ],
  [ROLE.STUDENT]: [
    'student.dashboard',
    'student.profile.read_own',
    'student.timetable.read_own',
    'student.homework.read_own',
    'student.results.read_own',
    'student.announcements.read',
  ],
  [ROLE.PARENT]: [
    'parent.dashboard',
    'parent.children.read_linked',
    'parent.attendance.read_linked',
    'parent.results.read_linked',
    'parent.fees.read_linked',
    'parent.announcements.read',
  ],
  [ROLE.ACCOUNTANT]: [
    'school.dashboard',
    'accounting.fees.manage',
    'accounting.payments.manage',
    'accounting.receipts.manage',
    'accounting.balances.read',
    'accounting.reports.read',
  ],
  [ROLE.UNIT_ACCOUNTANT]: [
    'unit.dashboard',
    'accounting.fees.manage',
    'accounting.payments.manage',
    'accounting.receipts.manage',
    'accounting.balances.read',
    'accounting.reports.read',
  ],
})

export const UNIT_ROLE_LABELS = Object.freeze({
  [ROLE.DIRECTOR_PRIMARY]: 'Directeur de l’école primaire',
  [ROLE.DG_COLLEGE]: 'Directeur général du collège',
  [ROLE.PROVISEUR_LYCEE]: 'Proviseur du lycée',
  [ROLE.DIRECTOR_TECHNICAL]: 'Directeur de l’enseignement technique',
  [ROLE.RECTOR_HIGHER]: 'Recteur de l’enseignement supérieur',
  [ROLE.DEPUTY_DIRECTOR]: 'Directeur adjoint',
  [ROLE.GENERAL_SECRETARY]: 'Secrétaire général',
  [ROLE.UNIT_TEACHER]: 'Enseignant',
  [ROLE.UNIT_ACCOUNTANT]: 'Comptable',
})

export function can(role, permission) {
  return Boolean(ROLE_ACCESS[role]?.includes(permission))
}

export function canAccessSchool(userMemberships, schoolId) {
  return Array.isArray(userMemberships) &&
    userMemberships.some((membership) =>
      membership.school_id === schoolId && membership.is_active === true
    )
}

export function getAvailableWorkspaces(userMemberships = [], isFounder = false) {
  const workspaces = userMemberships
    .filter((membership) => membership.is_active)
    .map((membership) => ({
      schoolId: membership.school_id,
      unitId: membership.unit_id ?? null,
      role: membership.role,
    }))

  if (isFounder) workspaces.unshift({ schoolId: null, unitId: null, role: ROLE.FOUNDER })
  return workspaces
}
