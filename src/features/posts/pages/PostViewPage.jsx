
import { useLocation, useParams } from 'react-router-dom';
import {
  Eye,
  ShieldCheck,
  CalendarDays,
  Share2,
  FileText,
  Sparkles,
  Clock3,
} from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { ApprovalPreview } from '../../approval/components/ApprovalPreview.jsx';
import { PublishedTargetLinks } from '../components/PublishedTargetLinks.jsx';
import { useGetPostQuery } from '../api.js';
import { fmtLocal } from '../../../utils/date.js';

function displayStatus(status) {
  return String(status || 'Awaiting review')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatPlatform(platform) {
  const name = String(platform || '');
  return name.toLowerCase() === 'linkedin'
    ? 'LinkedIn'
    : name.charAt(0).toUpperCase() + name.slice(1);
}

export function PostViewPage() {
  const { postId } = useParams();
  const location = useLocation();

  const { data, isLoading, isError, error } = useGetPostQuery(postId, {
    skip: !postId,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  const post = data?.post || data?.data || (data?.id ? data : null) || location.state?.post;

  const platforms = (
    Array.isArray(post?.platforms) ? post.platforms : [post?.platforms]
  )
    .flat(Infinity)
    .filter(Boolean)
    .map(formatPlatform);

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-7">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm">
            <Eye size={14} />
            SECURE VIEW ONLY
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </div>

          <PageHeader
            eyebrow="SOCIALDESK / POST DETAILS"
            title="Post preview"
            subtitle="Review the published content, platform information and scheduling details."
          />

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
              <ShieldCheck size={14} className="text-emerald-500" />
              Read-only access
            </span>
            <span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
              <Sparkles size={14} className="text-violet-500" />
              AI-powered content
            </span>
          </div>
        </div>

        {/* Loading */}
        {isLoading && !post && (
          <Card>
            <Skeleton rows={6} />
          </Card>
        )}

        {/* Error */}
        {isError && !post && (
          <Alert tone="danger" title="Could not load this post">
            {error?.data?.detail ||
              error?.error ||
              'Please try opening the link again.'}
          </Alert>
        )}

        {/* Empty */}
        {!isLoading && !isError && !post && (
          <Alert tone="info">
            This post is no longer available.
          </Alert>
        )}

        {/* Content */}
        {post && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">

            {/* Main Preview */}
            <section className="min-w-0 lg:col-span-8">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Content preview
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Final post content and creative
                  </p>
                </div>

                <span className="flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600">
                  <FileText size={13} />
                  Post content
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                      <Share2 size={17} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        Social media post
                      </p>
                      <p className="text-xs text-slate-400">
                        Preview mode
                      </p>
                    </div>
                  </div>

                  <Badge tone="info">View only</Badge>
                </div>

                <div className="p-4 sm:p-6">
                  <ApprovalPreview post={post} />
                </div>
              </div>
            </section>

            {/* Details Sidebar */}
            <aside className="space-y-5 lg:col-span-4">

              {/* Status Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="text-sm font-bold text-slate-900">
                    Post information
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Current post overview
                  </p>
                </div>

                <div className="space-y-5 p-5">

                  <div>
                    <p className="mb-2 text-xs font-medium text-slate-400">
                      CURRENT STATUS
                    </p>
                    <div className="flex items-center gap-2.5 rounded-xl bg-amber-50/70 p-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                        <Clock3 size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">Post status</p>
                        <p className="mt-0.5 text-sm font-bold text-slate-800">
                          {displayStatus(post.status)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <PublishedTargetLinks targets={post.targets} />

                  <div className="border-t border-slate-100 pt-4">
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Share2 size={15} />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">
                        Publishing platforms
                      </p>
                    </div>

                    {platforms.length ? (
                      <div className="flex flex-wrap gap-2">
                        {platforms.map((platform, index) => (
                          <span
                            key={`${platform}-${index}`}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                          >
                            {platform}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No platform specified
                      </p>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                        <CalendarDays size={15} />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">
                        Schedule information
                      </p>
                    </div>

                    <p className="text-xs text-slate-400">
                      SCHEDULED DATE & TIME
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-slate-800">
                      {post.scheduled_at
                        ? fmtLocal(post.scheduled_at)
                        : 'Not scheduled'}
                    </p>
                  </div>

                </div>
              </div>

              {/* Read-only information */}
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Protected preview
                    </h3>
                    <p className="mt-1.5 text-xs leading-5 text-slate-500">
                      This is a secure, read-only preview. Editing,
                      deleting and scheduling actions are disabled
                      on this page.
                    </p>
                  </div>
                </div>
              </div>

            </aside>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 border-t border-slate-200 pt-5 text-center">
          <p className="text-xs text-slate-400">
            Powered by <span className="font-bold text-slate-600">SocialDesk</span>
            {' '}· Secure content preview
          </p>
        </div>

      </div>
    </main>
  );
}
