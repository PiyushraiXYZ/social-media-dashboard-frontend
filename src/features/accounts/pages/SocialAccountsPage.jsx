import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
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

  // ⭐ Active brand from Redux
  const activeBrand = useSelector(selectActiveBrand);

  // ⭐ Brand-specific accounts query
  //   skip: !activeBrand?.id prevents /platforms/brands/undefined/accounts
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

  /**
   * Handle Connect / Reconnect buttons.
   *
   * Notes:
   * - Instagram uses Facebook OAuth with force=true
   *   → backend re-discovers the IG Business account.
   * - All OAuth calls are brand-scoped.
   */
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

      console.log(`[connect ${platform}] response:`, res);

      // Case 1: Already connected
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

      // Case 2: OAuth URL → redirect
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

      // Case 3: Unexpected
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
            ? detail.map((item) => item?.msg || item?.message || String(item)).join(' ')
            : err?.error || 'Could not disconnect this account. Please try again.'
      );
    } finally {
      setDisconnectingAccountId(null);
    }
  };

  const platforms = [
    {
      key: 'facebook',
      label: 'Facebook Page',
      description: 'Publish to a Facebook Page you manage.',
      connectLabel: 'Connect Facebook',
      iconStyle: 'bg-blue-50 text-blue-700',
    },
    {
      key: 'instagram',
      label: 'Instagram Business',
      description: 'Publish to a Business or Creator account.',
      connectLabel: 'Connect Instagram',
      iconStyle: 'bg-fuchsia-50 text-fuchsia-700',
    },
    {
      key: 'linkedin',
      label: 'LinkedIn profile',
      description: 'Publish to your LinkedIn profile.',
      connectLabel: 'Connect LinkedIn',
      iconStyle: 'bg-sky-50 text-sky-700',
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="SOCIAL ACCOUNTS"
        title="Connect your social accounts"
        subtitle={
          activeBrand
            ? `Manage publishing channels for ${activeBrand.name}.`
            : 'Connect the channels where you want to publish.'
        }
        actions={
          <Button
            variant="ghost"
            onClick={() => refetch()}
            disabled={!activeBrand}
          >
            Refresh
          </Button>
        }
      />

      {feedback && (
        <div className="mb-4">
          <Alert tone={feedback.tone}>{feedback.message}</Alert>
        </div>
      )}

      {/* ⭐ No active brand state */}
      {!activeBrand && !isLoading && (
        <Card>
          <div className="p-8 text-center">
            <div className="text-lg font-semibold text-slate-800">
              No active brand
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Create or select a brand to manage its social accounts.
            </p>
            <Button
              onClick={() => navigate(PATHS.brands)}
              className="mt-4"
            >
              Go to Brands
            </Button>
          </div>
        </Card>
      )}

      {/* ⭐ Loading state */}
      {activeBrand && isLoading && (
        <Card>
          <Skeleton rows={4} />
        </Card>
      )}

      {/* ⭐ Error state */}
      {activeBrand && isError && (
        <Alert tone="danger" title="Could not load accounts">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
      )}

      {/* ⭐ Platform cards */}
      {activeBrand && data && (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          {platforms.map((p) => {
            const accountList = Array.isArray(data?.accounts?.[p.key]) ? data.accounts[p.key] : [];
            const connectedAccounts = accountList.filter((account) => Boolean(account?.connected));
            const isConnected = connectedAccounts.length > 0;
            const isLoadingThis = connecting === p.key;

            return (
              <Card key={p.key}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`grid h-11 w-11 place-items-center rounded-xl ${p.iconStyle}`}>
                      <PlatformIcon platform={p.key} size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-800">
                        {p.label}
                      </div>
                      {isConnected && <div className="truncate text-xs text-slate-500">{connectedAccounts.length} connected {connectedAccounts.length === 1 ? 'account' : 'accounts'}</div>}
                    </div>
                  </div>
                  <Badge tone={isConnected ? 'success' : 'neutral'}>
                    {isConnected ? 'Ready' : 'Disconnected'}
                  </Badge>
                </div>

                <p className="mt-3 text-sm text-slate-500">
                  {p.description}
                </p>

                {isConnected ? (
                  <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {connectedAccounts.map((account, index) => {
                      const accountId = account.id;
                      const isDisconnecting = disconnectingAccountId === accountId;
                      const accountName = account.name || account.username || `${p.label} account ${index + 1}`;

                      return (
                        <li key={accountId ?? `${p.key}-${index}`} className="flex min-w-0 flex-col items-start gap-2 px-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800">{accountName}</p>
                            {account.username && account.name && <p className="truncate text-xs text-slate-500">{account.username}</p>}
                          </div>
                          <div className="flex w-full flex-wrap items-center gap-2">
                          {accountId != null ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="shrink-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                              aria-label={`Disconnect ${accountName}`}
                              disabled={disconnectingAccountId != null}
                              onClick={() => {
                                setFeedback(null);
                                setDisconnectError('');
                                setDisconnectTarget({ account, platform: p });
                              }}
                            >
                              {isDisconnecting ? 'Disconnecting…' : 'Disconnect'}
                            </Button>
                          ) : <span className="text-xs text-slate-500">Reconnect to manage</span>}
                          {index === 0 && (
                            <Button variant="ghost" size="sm" onClick={() => handleConnect(p.key)} disabled={isLoadingThis}>
                              {isLoadingThis ? 'Reconnecting...' : 'Reconnect'}
                            </Button>
                          )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">No account connected</p>
                )}

                {!isConnected && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleConnect(p.key)}
                      disabled={isLoadingThis}
                    >
                      {isLoadingThis ? 'Connecting...' : p.connectLabel}
                    </Button>
                  </div>
                )}

                {/* Instagram-specific hint */}
                {p.key === 'instagram' && !isConnected && (
                  <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                    Instagram needs a Business or Creator account linked to a Facebook Page.
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {activeBrand && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
          <p className="text-sm text-slate-700">Ready to create your next post for {activeBrand.name}?</p>
          <Button size="sm" onClick={() => navigate(PATHS.createPost)}>Create a post</Button>
        </div>
      )}

      <Modal
        open={Boolean(disconnectTarget)}
        onClose={() => {
          if (disconnectingAccountId != null) return;
          setDisconnectTarget(null);
          setDisconnectError('');
        }}
        title={`Disconnect ${disconnectTarget?.account?.name || disconnectTarget?.account?.username || disconnectTarget?.platform?.label || 'this account'}?`}
        footer={(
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
            <Button variant="danger" disabled={disconnectingAccountId != null} onClick={handleDisconnect}>
              {disconnectingAccountId != null ? 'Disconnecting…' : 'Disconnect account'}
            </Button>
          </>
        )}
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            This removes the selected account from SocialDesk. It will not sign you out of Facebook, Instagram, or LinkedIn.
          </p>
          <Alert tone="warning" title="Scheduled posts may be affected">
            Posts assigned to this account may fail to publish until you reconnect it or reassign those posts to another account.
          </Alert>
        </div>
        {disconnectError && <div className="mt-3"><Alert tone="danger" title="Could not disconnect account">{disconnectError}</Alert></div>}
      </Modal>
    </>
  );
}
