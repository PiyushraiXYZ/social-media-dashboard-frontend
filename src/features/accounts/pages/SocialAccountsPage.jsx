
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Link2,
  Unplug,
  ShieldCheck,
  ArrowUpRight,
  Sparkles,
  Plus,
} from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { PlatformIcon } from '../../../components/shared/PlatformIcon/PlatformIcon.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';

import {
  useDisconnectPlatformAccountMutation,
  useGetBrandSocialAccountsQuery,
  useLazyConnectFacebookQuery,
  useLazyConnectLinkedInQuery,
} from '../api.js';

import { selectActiveBrand } from '../../brands/brandSlice.js';
import { PATHS } from '../../../routes/routePaths.js';

export function SocialAccountsPage() {
  const navigate = useNavigate();
  const activeBrand = useSelector(selectActiveBrand);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetBrandSocialAccountsQuery(activeBrand?.id, {
    skip: !activeBrand?.id,
  });

  const [triggerFacebook] = useLazyConnectFacebookQuery();
  const [triggerLinkedIn] = useLazyConnectLinkedInQuery();

  const [feedback, setFeedback] = useState(null);
  const [connecting, setConnecting] = useState(null);
  const [disconnectTarget, setDisconnectTarget] = useState(null);
  const [disconnectingAccountId, setDisconnectingAccountId] = useState(null);
  const [disconnectError, setDisconnectError] = useState('');
  const [disconnectAccount] = useDisconnectPlatformAccountMutation();

  const platforms = [
    {
      key: 'facebook',
      label: 'Facebook Page',
      description: 'Publish posts and manage content on your Facebook Pages.',
      connectLabel: 'Connect Facebook',
      accent: 'blue',
      iconStyle: 'bg-blue-50 text-blue-600',
    },
    {
      key: 'instagram',
      label: 'Instagram Business',
      description: 'Connect your Business or Creator account to publish content.',
      connectLabel: 'Connect Instagram',
      accent: 'pink',
      iconStyle: 'bg-gradient-to-br from-pink-50 via-fuchsia-50 to-orange-50 text-fuchsia-600',
    },
    {
      key: 'linkedin',
      label: 'LinkedIn Profile',
      description: 'Share professional updates and content on LinkedIn.',
      connectLabel: 'Connect LinkedIn',
      accent: 'sky',
      iconStyle: 'bg-sky-50 text-sky-600',
    },
  ];

  const getAccounts = (platform) => {
    const list = Array.isArray(data?.accounts?.[platform])
      ? data.accounts[platform]
      : [];

    return list.filter((account) => Boolean(account?.connected));
  };

  const connectedPlatforms = platforms.filter(
    (platform) => getAccounts(platform.key).length > 0
  ).length;

  const totalAccounts = platforms.reduce(
    (total, platform) => total + getAccounts(platform.key).length,
    0
  );

  const handleConnect = async (platform) => {
    setFeedback(null);
    setConnecting(platform);

    try {
      const brandId = activeBrand?.id || null;

      if (!brandId) {
        setFeedback({
          tone: 'danger',
          message: 'No active brand. Please select a brand first.',
        });
        setConnecting(null);
        return;
      }

      let res;

      if (platform === 'facebook') {
        res = await triggerFacebook({
          brandId,
          force: false,
        }).unwrap();
      } else if (platform === 'instagram') {
        res = await triggerFacebook({
          brandId,
          force: true,
        }).unwrap();
      } else if (platform === 'linkedin') {
        res = await triggerLinkedIn({
          brandId,
        }).unwrap();
      }

      if (res?.already_connected) {
        setFeedback({
          tone: 'info',
          message:
            res.message ||
            `${platform} already connected. Refreshing...`,
        });

        refetch();
        setConnecting(null);
        return;
      }

      if (res?.oauth_url) {
        setFeedback({
          tone: 'info',
          message: `Redirecting to ${
            platform === 'instagram' ? 'Facebook (Meta)' : platform
          } for authorization...`,
        });

        setTimeout(() => {
          window.location.href = res.oauth_url;
        }, 600);

        return;
      }

      setFeedback({
        tone: 'warning',
        message: res?.message || 'Unexpected response from server.',
      });

      setConnecting(null);
    } catch (err) {
      console.error(`[connect ${platform}] error:`, err);

      setFeedback({
        tone: 'danger',
        message:
          err?.data?.detail ||
          err?.error ||
          `Failed to start ${platform} OAuth.`,
      });

      setConnecting(null);
    }
  };

  const handleDisconnect = async () => {
    if (disconnectTarget?.account?.id == null) return;

    const { account, platform } = disconnectTarget;

    setDisconnectError('');
    setConnecting(null);
    setDisconnectingAccountId(account.id);

    try {
      await disconnectAccount(account.id).unwrap();

      setDisconnectTarget(null);

      setFeedback({
        tone: 'success',
        message: `${platform.label} account disconnected from SocialDesk.`,
      });

      void refetch();
    } catch (err) {
      const detail = err?.data?.detail;

      setDisconnectError(
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail
                .map((item) => item?.msg || item?.message || String(item))
                .join(' ')
            : err?.error || 'Could not disconnect this account. Please try again.'
      );
    } finally {
      setDisconnectingAccountId(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="SOCIAL INTEGRATIONS"
        title="Social Accounts"
        subtitle={
          activeBrand
            ? `Manage and connect your social media channels for ${activeBrand.name}.`
            : 'Connect the social platforms where you want to publish.'
        }
        actions={
          <Button
            variant="ghost"
            onClick={() => refetch()}
            disabled={!activeBrand}
          >
            <RefreshCw size={15} />
            Refresh
          </Button>
        }
      />

      <div className="space-y-6">

        {/* Feedback */}
        {feedback && (
          <div
            className="animate-in fade-in slide-in-from-top-2 duration-300"
            role={feedback.tone === 'danger' ? 'alert' : 'status'}
          >
            <Alert tone={feedback.tone}>
              {feedback.message}
            </Alert>
          </div>
        )}

        {/* No active brand */}
        {!activeBrand && !isLoading && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center transition-all duration-300 hover:border-indigo-300 hover:shadow-lg">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition-transform duration-300 hover:scale-110">
              <Link2 size={28} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              No active brand selected
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              Select or create a brand workspace before connecting your social media accounts.
            </p>

            <div className="mt-5 flex justify-center">
              <Button onClick={() => navigate(PATHS.brands)}>
                <Plus size={16} />
                Go to Brands
              </Button>
            </div>
          </div>
        )}

        {/* Loading */}
        {activeBrand && isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <Card key={item}>
                <Skeleton rows={4} />
              </Card>
            ))}
          </div>
        )}

        {/* Error */}
        {activeBrand && isError && (
          <Alert tone="danger" title="Could not load accounts">
            {error?.data?.detail || error?.error || 'Network error'}
          </Alert>
        )}

        {/* Connected Account Overview */}
        {activeBrand && data && !isError && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

              <div className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/50">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <Link2 size={21} />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 group-hover:text-indigo-600">
                    Connected Accounts
                  </p>
                  <p className="mt-0.5 text-2xl font-bold text-slate-900">
                    {totalAccounts}
                  </p>
                </div>
              </div>

              <div className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-100/50">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <CheckCircle2 size={21} />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 group-hover:text-emerald-600">
                    Active Platforms
                  </p>
                  <p className="mt-0.5 text-2xl font-bold text-slate-900">
                    {connectedPlatforms}<span className="ml-1 text-sm font-medium text-slate-400">/ 3</span>
                  </p>
                </div>
              </div>

              <div className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-sky-200 hover:shadow-lg hover:shadow-sky-100/50">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <ShieldCheck size={21} />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 group-hover:text-sky-600">
                    Workspace
                  </p>
                  <p className="mt-0.5 max-w-[180px] truncate text-base font-bold text-slate-900">
                    {activeBrand.name}
                  </p>
                </div>
              </div>

            </div>

            {/* Platform Heading */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Publishing Channels
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Connect your accounts to start publishing through SocialDesk.
                </p>
              </div>

              <Badge tone={connectedPlatforms > 0 ? 'success' : 'neutral'}>
                {connectedPlatforms} of 3 connected
              </Badge>
            </div>

            {/* Platform Cards */}
            <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-3">

              {platforms.map((platform) => {
                const connectedAccounts = getAccounts(platform.key);
                const isConnected = connectedAccounts.length > 0;
                const isLoadingThis = connecting === platform.key;

                return (
                  <div
                    key={platform.key}
                    className={`group relative overflow-hidden rounded-2xl border bg-white p-5 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:shadow-slate-200/60 ${
                      isConnected
                        ? 'border-emerald-100 hover:border-emerald-200'
                        : 'border-slate-200 hover:border-indigo-200'
                    }`}
                  >
                    {/* Top accent */}
                    <div
                      className={`absolute inset-x-0 top-0 h-1 transition-all duration-300 ${
                        isConnected
                          ? 'bg-emerald-400'
                          : 'bg-transparent group-hover:bg-indigo-400'
                      }`}
                    />

                    {/* Platform Header */}
                    <div className="flex items-start justify-between gap-3">

                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 ${platform.iconStyle}`}
                        >
                          <PlatformIcon platform={platform.key} size={25} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-slate-900 transition-colors duration-200 group-hover:text-indigo-700">
                            {platform.label}
                          </h3>

                          <p className="mt-1 text-xs text-slate-400">
                            {isConnected
                              ? `${connectedAccounts.length} connected ${connectedAccounts.length === 1 ? 'account' : 'accounts'}`
                              : 'Not connected yet'}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isConnected ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Connected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Offline
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    <p className="mt-4 min-h-[48px] text-sm leading-6 text-slate-500 transition-colors duration-200 group-hover:text-slate-700">
                      {platform.description}
                    </p>

                    {/* Connected Accounts */}
                    {isConnected ? (
                      <div className="mt-4 space-y-2">
                        {connectedAccounts.map((account, index) => {
                          const accountId = account.id;
                          const isDisconnecting =
                            disconnectingAccountId === accountId;

                          const accountName =
                            account.name ||
                            account.username ||
                            `${platform.label} account ${index + 1}`;

                          return (
                            <div
                              key={accountId ?? `${platform.key}-${index}`}
                              className="group/account flex min-w-0 flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition-all duration-200 hover:border-indigo-100 hover:bg-indigo-50/40"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition-colors group-hover/account:text-indigo-600">
                                  <PlatformIcon platform={platform.key} size={17} />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-slate-800">
                                    {accountName}
                                  </p>

                                  {account.username && account.name && (
                                    <p className="truncate text-xs text-slate-500">
                                      {account.username}
                                    </p>
                                  )}
                                </div>

                                <CheckCircle2
                                  size={16}
                                  className="shrink-0 text-emerald-500"
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {accountId != null ? (
                                  <button
                                    type="button"
                                    disabled={disconnectingAccountId != null}
                                    aria-label={`Disconnect ${accountName}`}
                                    onClick={() => {
                                      setFeedback(null);
                                      setDisconnectError('');
                                      setDisconnectTarget({
                                        account,
                                        platform,
                                      });
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-500 transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-50 hover:text-red-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Unplug size={13} />
                                    Disconnect
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-500">
                                    Reconnect to manage
                                  </span>
                                )}

                                {index === 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleConnect(platform.key)}
                                    disabled={isLoadingThis}
                                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-indigo-600 transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-50 hover:shadow-sm active:scale-95 disabled:opacity-50"
                                  >
                                    <RefreshCw
                                      size={13}
                                      className={isLoadingThis ? 'animate-spin' : ''}
                                    />
                                    {isLoadingThis ? 'Reconnecting...' : 'Reconnect'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-3 transition-all duration-200 group-hover:border-indigo-200 group-hover:bg-indigo-50/40">
                        <AlertCircle size={16} className="shrink-0 text-slate-400" />
                        <p className="text-xs text-slate-500">
                          No account connected. Connect to get started.
                        </p>
                      </div>
                    )}

                    {/* Instagram Hint */}
                    {platform.key === 'instagram' && !isConnected && (
                      <div className="mt-3 rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2.5 text-xs leading-5 text-amber-800">
                        <div className="flex items-start gap-2">
                          <AlertCircle size={15} className="mt-0.5 shrink-0" />
                          <span>
                            Instagram requires a Business or Creator account linked to a Facebook Page.
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Connect Button */}
                    {!isConnected && (
                      <button
                        type="button"
                        onClick={() => handleConnect(platform.key)}
                        disabled={isLoadingThis}
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-indigo-600 hover:shadow-lg hover:shadow-indigo-200/60 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isLoadingThis ? (
                          <>
                            <RefreshCw size={16} className="animate-spin" />
                            Connecting...
                          </>
                        ) : (
                          <>
                            <Plus size={16} />
                            {platform.connectLabel}
                            <ArrowUpRight
                              size={15}
                              className="ml-auto transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            />
                          </>
                        )}
                      </button>
                    )}

                    {/* Connected Footer */}
                    {isConnected && (
                      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs font-medium text-emerald-600">
                        <ShieldCheck size={14} />
                        Ready for publishing
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Publishing CTA */}
            <div className="group relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-5 transition-all duration-300 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/50 sm:px-6">
              <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                    <Sparkles size={21} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Ready to create something amazing?
                    </h3>

                    <p className="mt-1 text-sm leading-5 text-slate-500">
                      Create and manage your next social media post for {activeBrand.name}.
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={() => navigate(PATHS.createPost)}
                  disabled={totalAccounts === 0}
                >
                  Create a Post
                  <ArrowUpRight size={15} />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Disconnect Confirmation Modal */}
      <Modal
        open={Boolean(disconnectTarget)}
        onClose={() => {
          if (disconnectingAccountId != null) return;
          setDisconnectTarget(null);
          setDisconnectError('');
        }}
        title={`Disconnect ${
          disconnectTarget?.account?.name ||
          disconnectTarget?.account?.username ||
          disconnectTarget?.platform?.label ||
          'this account'
        }?`}
        footer={
          <>
            <Button
              variant="ghost"
              disabled={disconnectingAccountId != null}
              onClick={() => {
                setDisconnectTarget(null);
                setDisconnectError('');
              }}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              loading={disconnectingAccountId != null}
              disabled={disconnectingAccountId != null}
              onClick={handleDisconnect}
            >
              {disconnectingAccountId != null
                ? 'Disconnecting...'
                : 'Disconnect account'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm leading-6 text-slate-600">
            This removes the selected account from SocialDesk. It will not sign you out of Facebook, Instagram, or LinkedIn.
          </p>

          <Alert tone="warning" title="Scheduled posts may be affected">
            Posts assigned to this account may fail to publish until you reconnect it or reassign those posts to another account.
          </Alert>
        </div>

        {disconnectError && (
          <div className="mt-3">
            <Alert tone="danger" title="Could not disconnect account">
              {disconnectError}
            </Alert>
          </div>
        )}
      </Modal>
    </>
  );
}
