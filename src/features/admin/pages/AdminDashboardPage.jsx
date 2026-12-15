
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

import {
  Users,
  Clock3,
  Tags,
  ShieldCheck,
  Plus,
} from 'lucide-react';

import { AdminUsersTable } from '../components/AdminUsersTable.jsx';
import { AdminPendingTable } from '../components/AdminPendingTable.jsx';
import { AdminCategoryRequests } from '../components/AdminCategoryRequests.jsx';
import { CreateUserModal } from '../components/CreateUserModal.jsx';

import { PATHS } from '../../../routes/routePaths.js';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((s) => s.auth.user);

  const [tab, setTab] = useState(
    location.state?.activeTab === 'categories' ? 'categories' : 'users',
  );
  const [createOpen, setCreateOpen] = useState(false);

  const isSuperAdmin = String(user?.role || '')
    .toLowerCase()
    .replace(/[\s_-]/g, '') === 'superadmin';

  useEffect(() => {
    if (isSuperAdmin) {
      navigate(PATHS.superadmin, { replace: true });
    }
  }, [isSuperAdmin, navigate]);

  if (isSuperAdmin) return null;

  const tabs = [
    {
      value: 'users',
      label: 'User Management',
      description: 'Manage organization accounts and access permissions.',
      Icon: Users,
    },
    {
      value: 'pending',
      label: 'Pending Posts',
      description: 'Review and manage posts awaiting approval.',
      Icon: Clock3,
    },
    {
      value: 'categories',
      label: 'Category Requests',
      description: 'Approve or reject custom persona and industry categories requested by users.',
      Icon: Tags,
    },
  ];

  const activeTab = tabs.find((item) => item.value === tab);

  return (
    <>
      <style>{`
        .admin-dashboard {
          width: 100%;
          min-width: 0;
          color: #1e293b;
          --admin-primary: #4f46e5;
          --admin-border: #e8ebf0;
        }

        .admin-dashboard * {
          box-sizing: border-box;
        }

        /* Page heading */

        .admin-page-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 22px;
        }

        .admin-page-title {
          margin: 0;
          color: #1e293b;
          font-size: 23px;
          font-weight: 700;
          letter-spacing: -0.5px;
          line-height: 1.35;
        }

        .admin-page-subtitle {
          margin-top: 5px;
          color: #778196;
          font-size: 13px;
          line-height: 1.6;
        }

        .admin-create-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 40px;
          padding: 0 15px;
          border: 1px solid #4f46e5;
          border-radius: 9px;
          background: #4f46e5;
          color: #fff;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          transition: background .2s ease, box-shadow .2s ease,
            transform .2s ease;
        }

        .admin-create-button:hover {
          background: #4338ca;
          box-shadow: 0 4px 12px rgba(79, 70, 229, .17);
          transform: translateY(-1px);
        }

        .admin-create-button:active {
          transform: translateY(0);
        }

        /* Main container */

        .admin-management-card {
          overflow: hidden;
          width: 100%;
          border: 1px solid var(--admin-border);
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 1px 3px rgba(15, 23, 42, .025);
          transition: box-shadow .2s ease, border-color .2s ease;
        }

        .admin-management-card:hover {
          border-color: #dfe3ec;
          box-shadow: 0 5px 18px rgba(15, 23, 42, .035);
        }

        /* Section heading */

        .admin-section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          padding: 19px 22px;
          border-bottom: 1px solid #edf0f4;
        }

        .admin-section-title-wrap {
          display: flex;
          align-items: center;
          min-width: 0;
          gap: 12px;
        }

        .admin-section-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border-radius: 10px;
          background: #eef2ff;
          color: #4f46e5;
          transition: background .2s ease, transform .2s ease;
        }

        .admin-management-card:hover .admin-section-icon {
          background: #e5eaff;
          transform: translateY(-1px);
        }

        .admin-section-title {
          margin: 0;
          color: #273247;
          font-size: 14px;
          font-weight: 700;
        }

        .admin-section-description {
          margin-top: 4px;
          color: #8992a2;
          font-size: 12px;
          line-height: 1.5;
        }

        .admin-status {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          flex-shrink: 0;
          padding: 7px 11px;
          border: 1px solid #e4f2e9;
          border-radius: 7px;
          background: #f3faf5;
          color: #368456;
          font-size: 11px;
          font-weight: 600;
        }

        .admin-status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #35a66a;
        }

        /* Tabs */

        .admin-tabs {
          display: flex;
          align-items: center;
          gap: 5px;
          min-height: 53px;
          padding: 7px 20px 0;
          overflow-x: auto;
          border-bottom: 1px solid #edf0f4;
          background: #fff;
          scrollbar-width: none;
        }

        .admin-tabs::-webkit-scrollbar {
          display: none;
        }

        .admin-tab {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 45px;
          padding: 0 15px;
          border: 0;
          border-radius: 8px 8px 0 0;
          background: transparent;
          color: #758094;
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
          cursor: pointer;
          transition: color .2s ease, background .2s ease;
        }

        .admin-tab:hover {
          background: #f7f7ff;
          color: #4f46e5;
        }

        .admin-tab.active {
          background: #f1f2ff;
          color: #4338ca;
        }

        .admin-tab.active::after {
          position: absolute;
          right: 12px;
          bottom: -1px;
          left: 12px;
          height: 2px;
          border-radius: 5px 5px 0 0;
          background: #5145e5;
          content: '';
        }

        .admin-tab-icon {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Content */

        .admin-tab-content {
          width: 100%;
          min-width: 0;
          padding: 20px 21px;
          animation: admin-fade-in .2s ease;
        }

        /* Footer */

        .admin-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 12px 21px;
          border-top: 1px solid #edf0f4;
          background: #fafbfc;
        }

        .admin-footer-item {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #929bab;
          font-size: 11px;
          font-weight: 500;
        }

        .admin-footer-item svg {
          color: #7770df;
        }

        @keyframes admin-fade-in {
          from {
            opacity: 0;
            transform: translateY(4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Responsive */

        @media (max-width: 768px) {
          .admin-page-heading {
            align-items: flex-start;
          }

          .admin-page-title {
            font-size: 21px;
          }

          .admin-section-heading {
            padding: 16px;
          }

          .admin-tab-content {
            padding: 15px;
          }

          .admin-footer {
            padding: 11px 15px;
          }
        }

        @media (max-width: 520px) {
          .admin-page-heading {
            flex-direction: column;
            align-items: stretch;
            gap: 13px;
          }

          .admin-create-button {
            align-self: flex-start;
          }

          .admin-status {
            padding: 6px 8px;
            font-size: 10px;
          }

          .admin-section-description {
            max-width: 220px;
          }

          .admin-tabs {
            padding-right: 10px;
            padding-left: 10px;
          }

          .admin-tab {
            padding: 0 11px;
            font-size: 11px;
          }

          .admin-footer {
            align-items: flex-start;
            flex-direction: column;
            gap: 8px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-dashboard *,
          .admin-dashboard *::before,
          .admin-dashboard *::after {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div className="admin-dashboard">

        {/* Page heading */}

        <div className="admin-page-heading">
          <div>
            <h1 className="admin-page-title">Admin Dashboard</h1>
            <p className="admin-page-subtitle">
              Manage users, permissions and social media post approvals.
            </p>
          </div>

          {tab === 'users' && (
            <button
              type="button"
              className="admin-create-button"
              onClick={() => setCreateOpen(true)}
            >
              <Plus size={16} />
              Create User
            </button>
          )}
        </div>

        {/* Management panel */}

        <section className="admin-management-card">

          {/* Panel heading */}

          <div className="admin-section-heading">
            <div className="admin-section-title-wrap">
              <div className="admin-section-icon">
                <activeTab.Icon size={19} />
              </div>

              <div>
                <h2 className="admin-section-title">
                  {tab === 'users' ? 'User Management' : tab === 'pending' ? 'Post Approval Center' : 'Category Request Review'}
                </h2>

                <p className="admin-section-description">
                  {activeTab.description}
                </p>
              </div>
            </div>

            <div className="admin-status">
              <span className="admin-status-dot" />
              Active
            </div>
          </div>

          {/* Navigation tabs */}

          <div
            className="admin-tabs"
            role="tablist"
            aria-label="Admin dashboard sections"
          >
            {tabs.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                aria-controls={`admin-tab-panel-${value}`}
                onClick={() => setTab(value)}
                className={`admin-tab ${tab === value ? 'active' : ''}`}
              >
                <span className="admin-tab-icon">
                  <Icon size={16} />
                </span>
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}

          <div
            key={tab}
            id={`admin-tab-panel-${tab}`}
            role="tabpanel"
            className="admin-tab-content"
          >
            {tab === 'users' ? (
              <AdminUsersTable
                onCreateClick={() => setCreateOpen(true)}
              />
            ) : tab === 'pending' ? (
              <AdminPendingTable />
            ) : (
              <AdminCategoryRequests />
            )}
          </div>

          {/* Footer */}

          <div className="admin-footer">
            <span className="admin-footer-item">
              <ShieldCheck size={14} />
              Secure administration
            </span>

            <span className="admin-footer-item">
              SocialDesk Workspace
            </span>
          </div>

        </section>
      </div>

      {/* Create user modal */}

      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </>
  );
}
