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

export function ConnectionRecoveryPage() {
  const navigate = useNavigate();
  const brand = useSelector(selectActiveBrand);
  const { data, isLoading, isError, error } = useGetBrandSocialAccountsQuery(brand?.id, { skip: !brand?.id });
  const accounts = Object.entries(data?.accounts || {}).flatMap(([platform, entries]) =>
    (entries || []).map((account) => ({ platform, ...account }))
  );
  const disconnected = accounts.filter((account) => !account.connected);
  return <>
    <PageHeader eyebrow="Account connections · Recovery" title="Account connection status" subtitle={brand ? `Connection status returned for ${brand.name}.` : 'Select a brand to load its account connection status.'} />
    {!brand && <Alert tone="info">No active brand is selected.</Alert>}
    {isLoading && <Skeleton rows={4} />}
    {isError && <Alert tone="danger" title="Could not load accounts">{error?.data?.detail || error?.error || 'Network error'}</Alert>}
    {!isLoading && !isError && brand && disconnected.length === 0 && <Alert tone="success" title="No disconnected accounts">The server reports no disconnected accounts for this brand.</Alert>}
    {!isLoading && !isError && disconnected.map((account) => <Card key={`${account.platform}-${account.id}`} className="mb-3"><div className="text-sm font-semibold">{account.name || account.username || `${account.platform} account`}</div><p className="mt-1 text-sm text-slate-500">The server reports this account as not connected.</p><Button className="mt-3" variant="ghost" size="sm" onClick={() => navigate(account.platform === 'linkedin' ? PATHS.linkedinConnect : PATHS.accounts)}>Manage connection</Button></Card>)}
  </>;
}
