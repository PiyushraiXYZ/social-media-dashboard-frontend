import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { selectActiveBrand } from '../../brands/brandSlice.js';
import { useGetBrandSocialAccountsQuery } from '../api.js';
import { PATHS } from '../../../routes/routePaths.js';

export function InstagramAccountSelectPage() {
  const navigate = useNavigate();
  const brand = useSelector(selectActiveBrand);
  const { data, isLoading, isError, error } = useGetBrandSocialAccountsQuery(brand?.id, { skip: !brand?.id });
  const accounts = data?.accounts?.instagram || [];
  return <>
    <PageHeader eyebrow="Account connections · Instagram" title="Instagram accounts" subtitle={brand ? `Instagram account data returned for ${brand.name}.` : 'Select a brand to load its Instagram account data.'} />
    <Card title="Connected Instagram accounts" className="mt-4">
      {!brand && <Alert tone="info">No active brand is selected.</Alert>}
      {isLoading && <Skeleton rows={3} />}
      {isError && <Alert tone="danger" title="Could not load Instagram accounts">{error?.data?.detail || error?.error || 'Network error'}</Alert>}
      {!isLoading && !isError && brand && accounts.length === 0 && <Alert tone="info">The server returned no Instagram accounts for this brand.</Alert>}
      {!isLoading && !isError && accounts.map((account) => <div key={account.id} className="flex justify-between border-b border-slate-100 py-3 text-sm"><span>{account.name || account.username || `Account #${account.id}`}</span><span>{account.connected ? 'Connected' : 'Not connected'}</span></div>)}
      <div className="mt-4 flex justify-end"><Button variant="ghost" onClick={() => navigate(PATHS.accounts)}>Manage accounts</Button></div>
    </Card>
  </>;
}
