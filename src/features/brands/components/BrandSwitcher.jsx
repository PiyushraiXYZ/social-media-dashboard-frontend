import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Plus, Check, Building2, Search } from 'lucide-react';
import {
  useListBrandsQuery,
  useSwitchBrandMutation,
} from '../api.js';
import {
  setBrands,
  setActiveBrand,
  selectActiveBrand,
} from '../brandSlice.js';
import { apiClient } from '../../../lib/apiClient.js';
import { PATHS } from '../../../routes/routePaths.js';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';

export function BrandSwitcher() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const activeBrand = useSelector(selectActiveBrand);
  const hasPendingQueries = useSelector((state) =>
    Object.values(state.api?.queries || {}).some((query) => query?.status === 'pending')
  );

  const { data: brandsData } = useListBrandsQuery();
  const [switchBrand, { isLoading: isSwitching, originalArgs: switchingBrandId }] = useSwitchBrandMutation();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showBrandLoader, setShowBrandLoader] = useState(false);
  const [pendingBrandName, setPendingBrandName] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    if (showBrandLoader && !isSwitching && !hasPendingQueries) {
      setShowBrandLoader(false);
    }
  }, [showBrandLoader, isSwitching, hasPendingQueries]);

  // Sync brands to Redux
  useEffect(() => {
    if (brandsData) {
      const list = Array.isArray(brandsData) ? brandsData : [];
      dispatch(setBrands(list));

      // Auto-select default if no active brand
      if (!activeBrand && list.length > 0) {
        const defaultBrand =
          list.find((b) => b.is_default) || list[0];
        dispatch(setActiveBrand(defaultBrand));
      }
    }
  }, [brandsData, dispatch, activeBrand]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  /**
   * Handle brand switch.
   *
   * ✅ No full page reload.
   * ✅ Updates Redux active brand (persisted to localStorage).
   * ✅ Invalidates ALL brand-scoped RTK Query tags.
   *    → Every brand-scoped query auto-refetches with new brandId.
   *    → Prevents stale data from old brand.
   */
  const handleSwitch = async (brand) => {
    // Skip if already active
    if (activeBrand?.id === brand.id) {
      setOpen(false);
      return;
    }

    setShowBrandLoader(true);
    setPendingBrandName(brand.name || 'selected brand');
    try {
      // 1. Backend switch (for any server-side side effects)
      await switchBrand(brand.id).unwrap();

      // 2. Update Redux + localStorage
      dispatch(setActiveBrand(brand));

      // 3. Invalidate ALL brand-scoped RTK Query tags
      //    This triggers auto-refetch of every visible query
      dispatch(
        apiClient.util.invalidateTags([
          'Account',
          'Post',
          'Analytics',
          'Schedule',
          'Workspace',
          'Brand',
        ])
      );

      setOpen(false);
    } catch (err) {
      setShowBrandLoader(false);
      console.error('Brand switch failed:', err);
    }
  };

  const brands = Array.isArray(brandsData) ? brandsData : [];

  return (
    <div className="relative" ref={ref}>
      {showBrandLoader && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white/75 px-4 backdrop-blur-sm"
          role="status"
          aria-live="polite"
          aria-label={`Switching to ${pendingBrandName}`}
        >
          <div className="flex min-w-56 flex-col items-center rounded-2xl border border-slate-200 bg-white px-8 py-7 shadow-xl shadow-slate-900/10">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <Spinner size={24} />
            </span>
            <p className="mt-4 text-sm font-semibold text-slate-900">Switching brand</p>
            <p className="mt-1 max-w-56 text-center text-xs text-slate-500">Loading {pendingBrandName} workspace data…</p>
          </div>
        </div>
      )}
      <button
        disabled={isSwitching}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="group flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-sm shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-wait disabled:opacity-70"
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700"><Building2 size={15} /></span>
        <span className="max-w-[140px] truncate font-medium text-slate-800">
          {activeBrand?.name || 'Select brand'}
        </span>
        <ChevronDown
          size={14}
          className={`text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-2 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 ring-1 ring-black/[0.02]">
          <div className="border-b border-slate-100 px-4 pb-3 pt-4">
            <div className="text-sm font-semibold text-slate-900">Switch brand</div>
            <div className="mt-0.5 text-xs text-slate-500">Choose a workspace to manage</div>
            {brands.length > 5 && <label className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-slate-400 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/10"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a brand..." className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400" /></label>}
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {brands.length === 0 && (
              <div className="px-3 py-5 text-center text-sm text-slate-500">
                <Building2 size={19} className="mx-auto mb-2 text-slate-300" />
                No brands yet. Create one to get started.
              </div>
            )}

            {brands.filter((brand) => brand.name?.toLowerCase().includes(search.trim().toLowerCase())).map((brand) => {
              const isActive = activeBrand?.id === brand.id;
              return (
                <button
                  key={brand.id}
                  disabled={isSwitching}
                  onClick={() => handleSwitch(brand)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 ${
                    isActive
                      ? 'bg-brand-50 text-brand-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-semibold ${isActive ? 'bg-white text-brand-700 shadow-sm' : 'bg-slate-100 text-slate-600'}`}>
                    {brand.name?.charAt(0)?.toUpperCase() || 'B'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">
                      {brand.name}
                      {brand.is_default && (
                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                          Default
                        </span>
                      )}
                    </div>
                  </div>
                  {isSwitching && switchingBrandId === brand.id ? <Spinner size={14} /> : isActive && (
                    <Check size={14} className="text-brand-600" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 p-2">
            <button
              onClick={() => {
                setOpen(false);
                navigate(PATHS.brands);
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
            >
              <Plus size={14} />
              Create new brand
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
