import { useState } from 'react';
import { useSelector } from 'react-redux';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { selectActiveBrand } from '../../brands/brandSlice.js';
import { useGetBrandSocialAccountsQuery, useLazyConnectLinkedInQuery } from '../api.js';

export function LinkedInConnectPage() {
  const brand = useSelector(selectActiveBrand);
  const [connectLinkedIn, { isFetching: isConnecting }] = useLazyConnectLinkedInQuery();
  const { data, isLoading, isError, error, refetch } = useGetBrandSocialAccountsQuery(brand?.id, { skip: !brand?.id });
  const [feedback, setFeedback] = useState(null);
  const accounts = data?.accounts?.linkedin || [];

  const connect = async () => {
    setFeedback(null);
    try {
      const result = await connectLinkedIn({ brandId: brand?.id }).unwrap();
      if (result?.oauth_url) window.location.assign(result.oauth_url);
      else {
        setFeedback({ tone: result?.already_connected ? 'success' : 'info', message: result?.message || 'No authorization URL was returned by the server.' });
        refetch();
      }
    } catch (connectError) {
      setFeedback({ tone: 'danger', message: connectError?.data?.detail || connectError?.error || 'Could not start LinkedIn authorization.' });
    }
  };

  return <>
    <PageHeader eyebrow="Account connections · LinkedIn" title="LinkedIn account" subtitle={brand ? `Account status returned for ${brand.name}.` : 'Select a brand to load its LinkedIn account data.'} />
    <Card title="LinkedIn connection" className="mt-4">
      {!brand && <Alert tone="info">No active brand is selected.</Alert>}
      {isLoading && <Skeleton rows={3} />}
      {isError && <Alert tone="danger" title="Could not load LinkedIn accounts">{error?.data?.detail || error?.error || 'Network error'}</Alert>}
      {!isLoading && !isError && accounts.map((account) => <div key={account.id} className="mb-3 text-sm">{account.name || account.username || `Account #${account.id}`} · {account.connected ? 'Connected' : 'Not connected'}</div>)}
      {!isLoading && !isError && brand && accounts.length === 0 && <p className="mb-3 text-sm text-slate-500">The server returned no LinkedIn account for this brand.</p>}
      {feedback && <div className="mb-3"><Alert tone={feedback.tone}>{feedback.message}</Alert></div>}
      <Button loading={isConnecting} disabled={!brand || isConnecting} onClick={connect}>{isConnecting ? 'Connecting…' : 'Connect LinkedIn'}</Button>
    </Card>
  </>;
}
