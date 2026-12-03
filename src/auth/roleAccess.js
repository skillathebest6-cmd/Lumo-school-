// UI permission map. Database RLS remains the actual security boundary.
export const ROLE = Object.freeze({
  PLATFORM_ADMIN: 'platform_admin',
  DIRECTOR: 'director',
  TEACHER: 'teacher',
  STUDENT: 'student',
  PARENT: 'parent',
  ACCOUNTANT: 'accountant',
})

export const ROLE_ACCESS = Object.freeze({
  [ROLE.PLATFORM_ADMIN]: [
    'platform.dashboard',
    'platform.schools.read',
    'platform.schools.manage',
    'platform.licenses.read',
    'platform.licenses.issue',
    'platform.licenses.revoke',
    'platform.subscriptions.read',
    'platform.settings.manage',
  ],
  [ROLE.DIRECTOR]: [
    'school.dashboard',
    'school.profile.manage',
    'school.students.read',
    'school.students.manage',
    'school.staff.manage',
    'school.classes.manage',
    'school.subjects.manage',
    'school.timetable.manage',
    'school.attendance.manage',
    'school.assessments.manage',
    'school.results.manage',
    'school.documents.manage',
    'school.announcements.manage',
    'school.reports.read',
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
    'accounting.students.read_basic',
  ],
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

export function getAvailableWorkspaces(userMemberships = [], isPlatformAdmin = false) {
  const workspaces = userMemberships
    .filter((membership) => membership.is_active)
    .map((membership) => ({
      schoolId: membership.school_id,
      role: membership.role,
    }))

  if (isPlatformAdmin) workspaces.unshift({ schoolId: null, role: ROLE.PLATFORM_ADMIN })
  return workspaces
}
