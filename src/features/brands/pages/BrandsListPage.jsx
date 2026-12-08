import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Star, Building2, Trash2 } from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Badge } from '../../../components/ui/Badge/Badge.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { CreateBrandModal } from '../components/CreateBrandModal.jsx';
import { DeleteBrandDialog } from '../components/DeleteBrandDialog.jsx';
import {
  useListBrandsQuery,
  useSetDefaultBrandMutation,
  useDeleteBrandMutation,
} from '../api.js';
import {
  setBrands,
  setActiveBrand,
  selectActiveBrand,
} from '../brandSlice.js';
import { apiClient } from '../../../lib/apiClient.js';

export function BrandsListPage() {
  const dispatch = useDispatch();
  const activeBrand = useSelector(selectActiveBrand);

  const { data, isLoading, isError, error, refetch } = useListBrandsQuery();
  const [setDefault] = useSetDefaultBrandMutation();
  const [deleteBrand, { isLoading: isDeleting }] = useDeleteBrandMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletedIds, setDeletedIds] = useState([]);

  useEffect(() => {
    if (data) {
      const list = (Array.isArray(data) ? data : []).filter((brand) => !deletedIds.includes(brand.id));
      dispatch(setBrands(list));
      if (!activeBrand && list.length > 0) {
        const defaultBrand = list.find((b) => b.is_default) || list[0];
        dispatch(setActiveBrand(defaultBrand));
      }
    }
  }, [data, dispatch, activeBrand, deletedIds]);

  const handleSetDefault = async (brandId) => {
    try {
      await setDefault(brandId).unwrap();
      setFeedback({ tone: 'success', message: 'Default brand updated ✅' });
      refetch();
    } catch (err) {
      setFeedback({
        tone: 'danger',
        message: err?.data?.detail || 'Failed to set default',
      });
    }
  };

  const handleDeleteBrand = async () => {
    if (!deleteTarget || isDeleting) return;
    setFeedback(null);
    try {
      const response = await deleteBrand(deleteTarget.id).unwrap();
      const remainingBrands = brands.filter((brand) => brand.id !== deleteTarget.id);

      setDeletedIds((ids) => [...new Set([...ids, deleteTarget.id])]);
      dispatch(setBrands(remainingBrands));
      if (activeBrand?.id === deleteTarget.id) {
        const replacement = remainingBrands.find((brand) => brand.is_default) || remainingBrands[0] || null;
        dispatch(setActiveBrand(replacement));
      }
      dispatch(apiClient.util.invalidateTags(['Brand', 'Account', 'Post', 'Schedule', 'Workspace']));
      setFeedback({ tone: 'success', message: response?.message || `${deleteTarget.name} was deleted.` });
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      const status = err?.status;
      const detail = err?.data?.detail;
      let message;
      if (status === 403) message = 'You are not allowed to delete this brand. Only its owner can delete it.';
      else if (status === 404) message = 'This brand is no longer available to your account. Refresh the brand list and try again.';
      else if (status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR' || !status) message = 'Could not reach the server. Check your connection and try again.';
      else if (status >= 500) message = 'The server could not delete this brand. Try again later.';
      else message = detail || 'Could not delete this brand. Try again.';
      setFeedback({ tone: 'danger', message: detail && status !== 403 && status !== 404 ? `${message} ${detail}` : message });
      setDeleteTarget(null);
    }
  };

  const brands = (Array.isArray(data) ? data : []).filter((brand) => !deletedIds.includes(brand.id));

  return (
    <>
      <PageHeader
        eyebrow="Brands"
        title="Your brands"
        subtitle="Manage multiple brands. Each brand has its own workspace, accounts, and content."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={16} />
            Create brand
          </Button>
        }
      />

      {feedback && (
        <div className="mb-4" role={feedback.tone === 'danger' ? 'alert' : 'status'} aria-live={feedback.tone === 'danger' ? 'assertive' : 'polite'}>
          <Alert tone={feedback.tone}>{feedback.message}</Alert>
        </div>
      )}

      {isLoading && (
        <Card>
          <Skeleton rows={4} />
        </Card>
      )}

      {isError && (
        <Alert tone="danger" title="Could not load brands">
          {error?.data?.detail || error?.error || 'Network error'}
        </Alert>
      )}

      {!isLoading && !isError && brands.length === 0 && (
        <Card>
          <div className="p-8 text-center">
            <div className="text-lg font-semibold text-slate-800">
              No brands yet
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Create your first brand to start managing your workspace.
            </p>
            <Button onClick={() => setCreateOpen(true)} className="mt-4">
              <Plus size={16} />
              Create brand
            </Button>
          </div>
        </Card>
      )}

      {brands.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2">
          {brands.map((brand) => {
            const isActive = activeBrand?.id === brand.id;
            return (
              <Card key={brand.id} className={`border transition-shadow hover:shadow-md ${isActive ? 'border-indigo-200 shadow-sm' : 'border-slate-200'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${isActive ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                      <Building2 size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-base font-semibold text-slate-900">
                        {brand.name}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                    {brand.is_default && <Badge tone="info">Default</Badge>}
                    {isActive && <Badge tone="success">Current</Badge>}
                  </div>
                </div>

                {brand.description && (
                  <p className="mt-4 min-h-10 line-clamp-2 text-sm leading-5 text-slate-600">
                    {brand.description}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  {!brand.is_default && (
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => handleSetDefault(brand.id)}
                    >
                      <Star size={14} className="text-indigo-600" />
                      Make default
                    </Button>
                  )}
                  {String(brand.role || '').toLowerCase() === 'owner' ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-red-600 hover:bg-red-50 hover:text-red-700"
                      disabled={isDeleting}
                      aria-label={`Delete brand ${brand.name}`}
                      onClick={() => { setFeedback(null); setDeleteTarget(brand); }}
                    >
                      <Trash2 size={14} />
                      Delete
                    </Button>
                  ) : (
                    <span className="self-center text-xs text-slate-500" title="Only brand owners can delete a brand.">
                      Only owners can delete
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <CreateBrandModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => refetch()}
      />
      {deleteTarget && (
        <DeleteBrandDialog
          brand={deleteTarget}
          isDeleting={isDeleting}
          onCancel={() => !isDeleting && setDeleteTarget(null)}
          onConfirm={handleDeleteBrand}
        />
      )}
    </>
  );
}
