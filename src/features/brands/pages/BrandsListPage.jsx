
import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plus,
  Star,
  Building2,
  Trash2,
  CheckCircle2,
  ArrowUpRight,
  Sparkles,
  Layers3,
} from 'lucide-react';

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
  const role = String(useSelector((state) => state.auth?.user?.role) || '').toLowerCase();

  const { data, isLoading, isError, error, refetch } =
    useListBrandsQuery();

  const [setDefault, setDefaultState = {}] =
    useSetDefaultBrandMutation();

  const isSettingDefault = Boolean(setDefaultState.isLoading);

  const [deleteBrand, { isLoading: isDeleting }] =
    useDeleteBrandMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletedIds, setDeletedIds] = useState([]);

  const brandRecords = Array.isArray(data)
    ? data
    : Array.isArray(data?.brands)
      ? data.brands
      : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.data?.brands)
          ? data.data.brands
          : [];

  const brands = brandRecords.filter(
    (brand) => !deletedIds.includes(brand.id)
  );

  const showAdminCreateAction =
    (role === 'admin' || role === 'superadmin') &&
    !isLoading && !isError && brands.length === 0;

  useEffect(() => {
    if (!data) return;

    dispatch(setBrands(brands));

    if (
      !activeBrand ||
      !brands.some((brand) => brand.id === activeBrand.id)
    ) {
      const replacement =
        brands.find((brand) => brand.is_default) ||
        brands[0] ||
        null;

      dispatch(setActiveBrand(replacement));
    }
  }, [data, dispatch, activeBrand, deletedIds]);

  const handleSetDefault = async (brandId) => {
    setFeedback(null);

    try {
      await setDefault(brandId).unwrap();

      setFeedback({
        tone: 'success',
        message: 'Default brand updated successfully.',
      });

      await refetch();
    } catch (err) {
      setFeedback({
        tone: 'danger',
        message:
          err?.data?.detail || 'Failed to update default brand.',
      });
    }
  };

  const handleDeleteBrand = async () => {
    if (!deleteTarget || isDeleting) return;

    setFeedback(null);

    try {
      const response = await deleteBrand(deleteTarget.id).unwrap();

      const remainingBrands = brands.filter(
        (brand) => brand.id !== deleteTarget.id
      );

      setDeletedIds((ids) => [
        ...new Set([...ids, deleteTarget.id]),
      ]);

      dispatch(setBrands(remainingBrands));

      if (activeBrand?.id === deleteTarget.id) {
        const replacement =
          remainingBrands.find((brand) => brand.is_default) ||
          remainingBrands[0] ||
          null;

        dispatch(setActiveBrand(replacement));
      }

      dispatch(
        apiClient.util.invalidateTags([
          'Brand',
          'Account',
          'Post',
          'Schedule',
          'Workspace',
        ])
      );

      setFeedback({
        tone: 'success',
        message:
          response?.message ||
          `${deleteTarget.name} was deleted successfully.`,
      });

      setDeleteTarget(null);
      refetch();
    } catch (err) {
      const status = err?.status;
      const detail = err?.data?.detail;

      let message;

      if (status === 403) {
        message = 'Only the brand owner can delete this brand.';
      } else if (status === 404) {
        message = 'Brand not found. Please refresh and try again.';
      } else if (
        status === 'FETCH_ERROR' ||
        status === 'TIMEOUT_ERROR' ||
        !status
      ) {
        message =
          'Unable to connect to the server. Check your connection.';
      } else if (status >= 500) {
        message = 'Server error. Please try again later.';
      } else {
        message = detail || 'Unable to delete this brand.';
      }

      setFeedback({
        tone: 'danger',
        message:
          detail && status !== 403 && status !== 404
            ? `${message} ${detail}`
            : message,
      });

      setDeleteTarget(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="WORKSPACE MANAGEMENT"
        title="Your Brands"
        subtitle="Manage your brand identities, workspaces and social media content in one place."
        actions={showAdminCreateAction ? (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={16} />
            Create Brand
          </Button>
        ) : null}
      />

      <div className="space-y-6">

        {/* Overview Cards */}
        {!isLoading && !isError && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

            <div className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/50">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-indigo-100">
                <Layers3 size={21} />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 transition-colors group-hover:text-indigo-600">
                  Total Brands
                </p>
                <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                  {brands.length}
                </p>
              </div>
            </div>

            <div className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-100/50">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-emerald-100">
                <CheckCircle2 size={21} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 transition-colors group-hover:text-emerald-600">
                  Active Workspace
                </p>
                <p className="mt-0.5 max-w-[180px] truncate text-base font-bold text-slate-900">
                  {activeBrand?.name || 'Not selected'}
                </p>
              </div>
            </div>

            <div className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-amber-200 hover:shadow-lg hover:shadow-amber-100/50">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-amber-100">
                <Star size={21} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 transition-colors group-hover:text-amber-600">
                  Default Brand
                </p>
                <p className="mt-0.5 max-w-[180px] truncate text-base font-bold text-slate-900">
                  {brands.find((b) => b.is_default)?.name || 'Not set'}
                </p>
              </div>
            </div>

          </div>
        )}

        {/* Feedback */}
        {feedback && (
          <div
            role={feedback.tone === 'danger' ? 'alert' : 'status'}
            aria-live={feedback.tone === 'danger' ? 'assertive' : 'polite'}
          >
            <Alert tone={feedback.tone}>
              {feedback.message}
            </Alert>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <Card key={item}>
                <Skeleton rows={4} />
              </Card>
            ))}
          </div>
        )}

        {/* Error */}
        {isError && (
          <Alert tone="danger" title="Could not load brands">
            {error?.data?.detail ||
              error?.error ||
              'Network error'}
          </Alert>
        )}

        {/* Brand Section */}
        {!isLoading && !isError && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  All Brands
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose and manage your brand workspaces.
                </p>
              </div>

              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                {brands.length} {brands.length === 1 ? 'Brand' : 'Brands'}
              </span>
            </div>

            {/* Empty State */}
            {brands.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center transition-all duration-300 hover:border-indigo-300 hover:shadow-lg">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition-transform duration-300 hover:scale-110 hover:rotate-3">
                  <Building2 size={29} />
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  Create your first brand
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Get started by creating a brand workspace to
                  manage your social accounts and AI-generated content.
                </p>

                <div className="mt-5 flex justify-center">
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus size={16} />
                    Create Your Brand
                  </Button>
                </div>
              </div>
            )}

            {/* Brand Cards */}
            {brands.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

                {brands.map((brand) => {
                  const isActive = activeBrand?.id === brand.id;

                  const isOwner =
                    String(brand.role || '').toLowerCase() === 'owner';

                  return (
                    <div
                      key={brand.id}
                      className={`group relative overflow-hidden rounded-2xl border bg-white p-5 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:shadow-indigo-100/60 ${
                        isActive
                          ? 'border-indigo-300 shadow-md ring-1 ring-indigo-100'
                          : 'border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {/* Animated Top Accent */}
                      <div
                        className={`absolute inset-x-0 top-0 h-1 transition-all duration-300 ${
                          isActive
                            ? 'bg-indigo-500'
                            : 'bg-transparent group-hover:bg-indigo-400'
                        }`}
                      />

                      {/* Brand Header */}
                      <div className="flex items-start justify-between gap-3">

                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ease-out group-hover:scale-110 group-hover:rotate-3 ${
                              isActive
                                ? 'bg-indigo-100 text-indigo-700'
                                : 'bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                            }`}
                          >
                            <Building2 size={22} />
                          </div>

                          <div className="min-w-0">
                            <h3 className="truncate text-base font-bold text-slate-900 transition-colors duration-200 group-hover:text-indigo-700">
                              {brand.name}
                            </h3>

                            <p className="mt-1 text-xs font-medium capitalize text-slate-400">
                              {brand.role || 'Brand workspace'}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          {brand.is_default && (
                            <Badge tone="info">Default</Badge>
                          )}

                          {isActive && (
                            <Badge tone="success">Current</Badge>
                          )}
                        </div>
                      </div>

                      {/* Description */}
                      <div className="mt-5 min-h-[60px]">
                        <p className="line-clamp-3 text-sm leading-6 text-slate-500 transition-colors duration-200 group-hover:text-slate-700">
                          {brand.description ||
                            'Manage social media accounts, create engaging content and organize your brand workspace.'}
                        </p>
                      </div>

                      {/* Divider */}
                      <div className="my-4 border-t border-slate-100 transition-colors duration-300 group-hover:border-indigo-100" />

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-2">

                        {!brand.is_default ? (
                          <button
                            type="button"
                            disabled={isSettingDefault}
                            onClick={() => handleSetDefault(brand.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-indigo-600 transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-100 hover:shadow-sm active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Star size={14} className="transition-transform duration-200 group-hover:rotate-12" />
                            Make Default
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-medium text-emerald-600">
                            <CheckCircle2 size={14} />
                            Default Workspace
                          </span>
                        )}

                        {isOwner ? (
                          <button
                            type="button"
                            disabled={isDeleting}
                            aria-label={`Delete brand ${brand.name}`}
                            onClick={() => {
                              setFeedback(null);
                              setDeleteTarget(brand);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-50 hover:text-red-600 hover:shadow-sm active:scale-95 disabled:opacity-50"
                          >
                            <Trash2 size={14} className="transition-transform duration-200 group-hover:scale-110" />
                            Delete
                          </button>
                        ) : (
                          <span
                            className="text-xs text-slate-400"
                            title="Only brand owners can delete a brand."
                          >
                            Owner access required
                          </span>
                        )}
                      </div>

                      {/* Active Indicator */}
                      {isActive && (
                        <div className="mt-3 flex items-center gap-1.5 border-t border-indigo-50 pt-3 text-xs font-medium text-indigo-600">
                          <Sparkles size={13} className="animate-pulse" />
                          Currently selected workspace
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Add Brand Card */}
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="group flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-indigo-400 hover:bg-indigo-50 hover:shadow-lg hover:shadow-indigo-100/50 active:scale-[0.99]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-90 group-hover:bg-indigo-100">
                    <Plus size={23} />
                  </div>

                  <span className="mt-4 text-sm font-bold text-slate-800 transition-colors duration-200 group-hover:text-indigo-700">
                    Add New Brand
                  </span>

                  <span className="mt-1 text-xs text-slate-500">
                    Create another workspace
                  </span>

                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition-all duration-200 group-hover:gap-2">
                    Get Started
                    <ArrowUpRight size={13} className="transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </span>
                </button>

              </div>
            )}
          </>
        )}
      </div>

      {/* Create Brand Modal */}
      <CreateBrandModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => refetch()}
      />

      {/* Delete Confirmation */}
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
