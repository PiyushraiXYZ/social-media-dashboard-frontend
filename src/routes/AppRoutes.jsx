import { Routes, Route, Navigate } from 'react-router-dom';
import { PATHS } from './routePaths.js';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import { AdminOnlyRoute } from './AdminOnlyRoute.jsx';
import { WorkspaceOnlyRoute } from './WorkspaceOnlyRoute.jsx';
import { SuperAdminOnlyRoute } from './SuperAdminOnlyRoute.jsx';
import { UserOwnedPostRoute } from './UserOwnedPostRoute.jsx';

import { AppShell } from '../components/layout/AppShell/AppShell.jsx';
import { AuthLayout } from '../components/layout/AuthLayout/AuthLayout.jsx';

import { LoginPage } from '../features/auth/pages/LoginPage.jsx';
import { RegisterPage } from '../features/auth/pages/RegisterPage.jsx';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage.jsx';
import { ConfirmEmailPage } from '../features/auth/pages/ConfirmEmailPage.jsx';
import { ProfilePage } from '../features/auth/pages/ProfilePage.jsx';

import { WorkspaceOverviewPage } from '../features/workspace/pages/WorkspaceOverviewPage.jsx';
import { FirstUsePage } from '../features/workspace/pages/FirstUsePage.jsx';

import { SocialAccountsPage } from '../features/accounts/pages/SocialAccountsPage.jsx';
import { FacebookPageSelectPage } from '../features/accounts/pages/FacebookPageSelectPage.jsx';
import { InstagramAccountSelectPage } from '../features/accounts/pages/InstagramAccountSelectPage.jsx';
import { LinkedInConnectPage } from '../features/accounts/pages/LinkedInConnectPage.jsx';
import { ConnectionRecoveryPage } from '../features/accounts/pages/ConnectionRecoveryPage.jsx';

import { PostsListPage } from '../features/posts/pages/PostsListPage.jsx';
import { CreatePostPage } from '../features/posts/pages/CreatePostPage.jsx';
import { GenerationStatusPage } from '../features/posts/pages/GenerationStatusPage.jsx';
import { PostEditorPage } from '../features/posts/pages/PostEditorPage.jsx';
import { PostViewPage } from '../features/posts/pages/PostViewPage.jsx';
import { BrandingEditorPage } from '../features/posts/pages/BrandingEditorPage.jsx';

import { ApprovalCenterPage } from '../features/approval/pages/ApprovalCenterPage.jsx';
import { RequestApprovalPage } from '../features/approval/pages/RequestApprovalPage.jsx';
import { ApprovalDecisionPage } from '../features/approval/pages/ApprovalDecisionPage.jsx';
import { ExpiredApprovalPage } from '../features/approval/pages/ExpiredApprovalPage.jsx';

import { CalendarPage } from '../features/scheduling/pages/CalendarPage.jsx';
import { ScheduleDateTimePage } from '../features/scheduling/pages/ScheduleDateTimePage.jsx';
import { ScheduleConfirmationPage } from '../features/scheduling/pages/ScheduleConfirmationPage.jsx';

import { PublishConfirmPage } from '../features/publication/pages/PublishConfirmPage.jsx';
import { PublicationProgressPage } from '../features/publication/pages/PublicationProgressPage.jsx';
import { PublicationResultPage } from '../features/publication/pages/PublicationResultPage.jsx';
import { ActivityDetailPage } from '../features/publication/pages/ActivityDetailPage.jsx';

import { BrandSettingsPage } from '../features/brand/pages/BrandSettingsPage.jsx';

// ⭐ Brands (multiple brands management)
import { BrandsListPage } from '../features/brands/pages/BrandsListPage.jsx';

// ⭐ Admin
import { AdminDashboardPage } from '../features/admin/pages/AdminDashboardPage.jsx';
import { AdminPostViewPage } from '../features/admin/pages/AdminPostViewPage.jsx';

// ⭐ SuperAdmin
import { SuperAdminDashboardPage } from '../features/superadmin/pages/SuperAdminDashboardPage.jsx';
import { SuperAdminManagementWorkspacePage } from '../features/superadmin/pages/SuperAdminManagementWorkspacePage.jsx';

export function AppRoutes() {
  return (
    <Routes>
      {/* ─── Auth (public) ─── */}
      <Route element={<AuthLayout />}>
        <Route path={PATHS.login} element={<LoginPage />} />
        <Route path={PATHS.register} element={<RegisterPage />} />
        <Route path={PATHS.forgotPassword} element={<ForgotPasswordPage />} />
        <Route path={PATHS.resetPassword} element={<ResetPasswordPage />} />
        <Route path={PATHS.confirmEmail} element={<ConfirmEmailPage />} />
        <Route path={PATHS.confirmEmailSuccess} element={<ConfirmEmailPage />} />
      </Route>

      <Route
        path={PATHS.postView()}
        element={
          <ProtectedRoute>
            <UserOwnedPostRoute><PostViewPage /></UserOwnedPostRoute>
          </ProtectedRoute>
        }
      />

      {/* ─── App (protected) ─── */}
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to={PATHS.overview} replace />} />
        <Route path={PATHS.overview} element={<WorkspaceOverviewPage />} />
        <Route path={PATHS.firstUse} element={<WorkspaceOnlyRoute><FirstUsePage /></WorkspaceOnlyRoute>} />

        {/* ⭐ Brands */}
        <Route path={PATHS.brands} element={<WorkspaceOnlyRoute><BrandsListPage /></WorkspaceOnlyRoute>} />

        {/* Posts */}
        <Route path={PATHS.posts} element={<WorkspaceOnlyRoute><PostsListPage /></WorkspaceOnlyRoute>} />
        <Route path={PATHS.createPost} element={<WorkspaceOnlyRoute><CreatePostPage /></WorkspaceOnlyRoute>} />
        <Route
          path="/posts/generation/:taskId"
          element={<WorkspaceOnlyRoute><GenerationStatusPage /></WorkspaceOnlyRoute>}
        />
        <Route path="/posts/:postId/edit" element={<WorkspaceOnlyRoute><UserOwnedPostRoute><PostEditorPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>} />
        <Route path="/posts/:postId/branding" element={<WorkspaceOnlyRoute><UserOwnedPostRoute><BrandingEditorPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>} />

        {/* Approval */}
        <Route path={PATHS.approval} element={<WorkspaceOnlyRoute><ApprovalCenterPage /></WorkspaceOnlyRoute>} />
        <Route
          path="/approval-center/:postId/request"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><RequestApprovalPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />
        <Route
          path="/approval-center/:postId/decision"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><ApprovalDecisionPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />
        <Route
          path="/approval-center/:postId/expired"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><ExpiredApprovalPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />

        {/* Scheduling */}
        <Route path={PATHS.calendar} element={<WorkspaceOnlyRoute><CalendarPage /></WorkspaceOnlyRoute>} />
        <Route
          path="/calendar/schedule/:postId"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><ScheduleDateTimePage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />
        <Route
          path="/calendar/schedule/:postId/confirm"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><ScheduleConfirmationPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />

        {/* Publication */}
        <Route
          path="/publish/:postId/confirm"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><PublishConfirmPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />
        <Route
          path="/publish/:postId/progress"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><PublicationProgressPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />
        <Route
          path="/publish/:postId/result"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><PublicationResultPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />
        <Route
          path="/publish/:postId/activity"
          element={<WorkspaceOnlyRoute><UserOwnedPostRoute><ActivityDetailPage /></UserOwnedPostRoute></WorkspaceOnlyRoute>}
        />

        {/* Accounts */}
        <Route path={PATHS.accounts} element={<WorkspaceOnlyRoute><SocialAccountsPage /></WorkspaceOnlyRoute>} />
        <Route
          path={PATHS.facebookSelect}
          element={<WorkspaceOnlyRoute><FacebookPageSelectPage /></WorkspaceOnlyRoute>}
        />
        <Route
          path={PATHS.instagramSelect}
          element={<WorkspaceOnlyRoute><InstagramAccountSelectPage /></WorkspaceOnlyRoute>}
        />
        <Route
          path={PATHS.linkedinConnect}
          element={<WorkspaceOnlyRoute><LinkedInConnectPage /></WorkspaceOnlyRoute>}
        />
        <Route
          path={PATHS.accountRecovery}
          element={<WorkspaceOnlyRoute><ConnectionRecoveryPage /></WorkspaceOnlyRoute>}
        />

        {/* Misc */}
        <Route path={PATHS.profile} element={<ProfilePage />} />
        <Route path={PATHS.brandSettings} element={<WorkspaceOnlyRoute><BrandSettingsPage /></WorkspaceOnlyRoute>} />

        {/* ⭐ Admin */}
        <Route path={PATHS.admin} element={<AdminOnlyRoute><AdminDashboardPage /></AdminOnlyRoute>} />
        <Route path={PATHS.adminPostView()} element={<AdminOnlyRoute><AdminPostViewPage /></AdminOnlyRoute>} />

        {/* ⭐ SuperAdmin */}
        <Route
          path={PATHS.superadmin}
          element={<SuperAdminOnlyRoute><SuperAdminDashboardPage /></SuperAdminOnlyRoute>}
        />
        <Route
          path={PATHS.superadminManagement}
          element={<SuperAdminOnlyRoute><SuperAdminManagementWorkspacePage /></SuperAdminOnlyRoute>}
        />
      </Route>

      <Route path="*" element={<Navigate to={PATHS.overview} replace />} />
    </Routes>
  );
}
