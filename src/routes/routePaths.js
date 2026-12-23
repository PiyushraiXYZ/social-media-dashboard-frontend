export const PATHS = {
  // ─── Auth ───
  login: '/login',
  onboardingVerify: '/onboarding/verify-email',
  onboardingPassword: '/onboarding/create-password',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  confirmEmail: '/confirm-email',
  confirmEmailSuccess: '/confirm-email/success',

  // ─── Workspace ───
  overview: '/overview',
  firstUse: '/overview/first-use',

  // ─── Brands ───                              ⭐ NEW BLOCK
  brands: '/brands',
  brandCreate: '/brands/new',
  brandDetail: (id = ':brandId') => `/brands/${id}`,

  // ─── Posts ───
  posts: '/posts',
  createPost: '/posts/new',
  generation: (taskId = ':taskId') => `/posts/generation/${taskId}`,
  postView: (id = ':postId') => `/posts/${id}/view`,
  postEditor: (id = ':postId') => `/posts/${id}/edit`,
  branding: (id = ':postId') => `/posts/${id}/branding`,

  // ─── Approval ───
  approval: '/approval-center',
  approvalRequest: (id = ':postId') => `/approval-center/${id}/request`,
  approvalDecision: (id = ':postId') => `/approval-center/${id}/decision`,
  approvalExpired: (id = ':postId') => `/approval-center/${id}/expired`,

  // ─── Scheduling ───
  calendar: '/calendar',
  scheduleDateTime: (id = ':postId') => `/calendar/schedule/${id}`,
  scheduleConfirm: (id = ':postId') => `/calendar/schedule/${id}/confirm`,

  // ─── Publication ───
  publishConfirm: (id = ':postId') => `/publish/${id}/confirm`,
  publishProgress: (id = ':postId') => `/publish/${id}/progress`,
  publishResult: (id = ':postId') => `/publish/${id}/result`,
  publishActivity: (id = ':postId') => `/publish/${id}/activity`,

  // ─── Accounts ───
  accounts: '/social-accounts',
  facebookSelect: '/social-accounts/facebook/select-page',
  instagramSelect: '/social-accounts/instagram/select-account',
  linkedinConnect: '/social-accounts/linkedin/connect',
  accountRecovery: '/social-accounts/recovery',

  // ─── Misc ───
  brandSettings: '/brand-settings',
  profile: '/profile',

  // ─── Admin ───
  admin: '/admin',
  adminPostView: (id = ':postId') => `/admin/posts/${id}/view`,

  // ─── SuperAdmin ───
  superadmin: '/superadmin',
  superadminManagement: '/superadmin/management',
  superadminApprovals: '/superadmin/approvals',
  superadminTemporaryAssignments: '/superadmin/temporary-assignments',
  superadminSocialAccounts: '/superadmin/social-accounts',
  superadminActivity: '/superadmin/activity-log',
};
