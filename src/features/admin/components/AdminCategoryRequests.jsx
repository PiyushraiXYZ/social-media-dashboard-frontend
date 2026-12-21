import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, RefreshCw, X } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { useGetUserCategoriesQuery } from '../../brand/api.js';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import {
  useApproveCategoryRequestMutation,
  useCreateAdminCategoryMutation,
  useListPendingCategoryRequestsQuery,
  useRejectCategoryRequestMutation,
} from '../api.js';

function getRequests(data) {
  const response = data?.data ?? data ?? {};
  return Array.isArray(response) ? response : response.requests || [];
}

function parentLabel(request) {
  return request.parent_category_name
    || (request.parent_category_id != null ? `Custom category #${request.parent_category_id}` : '');
}

export function AdminCategoryRequests() {
  const { data, isLoading, isFetching, isError, error, refetch } = useListPendingCategoryRequestsQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const [approveCategoryRequest, { isLoading: isApproving }] = useApproveCategoryRequestMutation();
  const [rejectCategoryRequest, { isLoading: isRejecting }] = useRejectCategoryRequestMutation();
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [categoryType, setCategoryType] = useState('persona');
  const [requestType, setRequestType] = useState('category');
  const [categoryName, setCategoryName] = useState('');
  const [parentSelection, setParentSelection] = useState('');
  const [createAdminCategory, { isLoading: isCreatingCategory }] = useCreateAdminCategoryMutation();
  const { data: personaData, isLoading: isPersonaLoading } = useGetUserCategoriesQuery('persona');
  const { data: industryData, isLoading: isIndustryLoading } = useGetUserCategoriesQuery('industry');
  const requests = getRequests(data);
  const busy = isApproving || isRejecting;
  const categoryData = categoryType === 'persona' ? personaData : industryData;
  const categoryResponse = categoryData?.data ?? categoryData ?? {};
  const availableCategories = Array.isArray(categoryResponse)
    ? categoryResponse
    : Array.isArray(categoryResponse.categories) ? categoryResponse.categories : [];
  const parentCategories = availableCategories.filter((category) => category.parent_category_id == null);
  const builtInParents = categoryType === 'persona'
    ? ['Influencer / Creator', 'HR Professional', 'Founder / CEO', 'Marketer', 'Professional', 'Freelancer']
    : ['Tech', 'Fashion', 'Food', 'Finance', 'Health', 'Education', 'Marketing', 'Retail', 'Other'];

  const handleCreateCategory = async (event) => {
    event.preventDefault();
    setFeedback(null);
    const name = categoryName.trim();
    if (!name) {
      setFeedback({ tone: 'danger', message: 'Enter a category name.' });
      return;
    }
    if (name.length > 80) {
      setFeedback({ tone: 'danger', message: 'Category names can be up to 80 characters.' });
      return;
    }
    if (requestType === 'subcategory' && !parentSelection) {
      setFeedback({ tone: 'danger', message: 'Choose a parent category for this subcategory.' });
      return;
    }
    const body = { category_type: categoryType, request_type: requestType, name };
    if (requestType === 'subcategory') {
      if (parentSelection.startsWith('id:')) body.parent_category_id = Number(parentSelection.slice(3));
      else body.parent_category_name = parentSelection.slice(5);
    }
    try {
      const result = await createAdminCategory(body).unwrap();
      setFeedback({ tone: 'success', message: result?.message || 'Category created.' });
      setCategoryName('');
      setParentSelection('');
    } catch (createError) {
      const detail = createError?.data?.detail;
      const message = Array.isArray(detail)
        ? detail.map((item) => item.msg || item.message || String(item)).join(' ')
        : typeof detail === 'object' && detail !== null
          ? Object.values(detail).flat().join(' ')
          : detail || createError?.data?.message || createError?.error;
      setFeedback({ tone: 'danger', message: message || 'Could not create the category. Please try again.' });
    }
  };

  const handleApprove = async (request) => {
    setFeedback(null);
    try {
      await approveCategoryRequest(request.id).unwrap();
      setFeedback({ tone: 'success', message: `${request.name} approved.` });
    } catch (requestError) {
      setFeedback({
        tone: 'danger',
        message: requestError?.data?.detail || requestError?.error || 'Could not approve this request.',
      });
    }
  };

  const handleReject = async (request) => {
    setFeedback(null);
    try {
      await rejectCategoryRequest({ requestId: request.id, reason }).unwrap();
      setFeedback({ tone: 'success', message: `${request.name} rejected.` });
      setRejectingId(null);
      setReason('');
    } catch (requestError) {
      setFeedback({
        tone: 'danger',
        message: requestError?.data?.detail || requestError?.error || 'Could not reject this request.',
      });
    }
  };

  return (
    <section className="space-y-5" aria-label="Pending category requests">
      <section className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5" aria-label="Create category">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-800">Create a category</h2>
          <p className="mt-1 text-xs text-slate-500">Add a persona or industry category directly to your workspace.</p>
        </div>
        <form onSubmit={handleCreateCategory} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="admin-category-type" className="mb-1 block text-xs font-semibold text-slate-700">Category type</label>
            <select id="admin-category-type" value={categoryType} onChange={(event) => { setCategoryType(event.target.value); setParentSelection(''); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
              <option value="persona">Persona</option><option value="industry">Industry</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-category-request-type" className="mb-1 block text-xs font-semibold text-slate-700">Create as</label>
            <select id="admin-category-request-type" value={requestType} onChange={(event) => { setRequestType(event.target.value); setParentSelection(''); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
              <option value="category">Top-level category</option><option value="subcategory">Subcategory</option>
            </select>
          </div>
          <div className={requestType === 'subcategory' ? '' : 'sm:col-span-2'}>
            <label htmlFor="admin-category-name" className="mb-1 block text-xs font-semibold text-slate-700">Name</label>
            <input id="admin-category-name" value={categoryName} onChange={(event) => setCategoryName(event.target.value.slice(0, 80))} maxLength={80} required placeholder="Enter a category name" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
          </div>
          {requestType === 'subcategory' && (
            <div>
              <label htmlFor="admin-category-parent" className="mb-1 block text-xs font-semibold text-slate-700">Parent category</label>
              <select id="admin-category-parent" value={parentSelection} onChange={(event) => setParentSelection(event.target.value)} required className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
                <option value="">Choose a parent</option>
                {builtInParents.map((name) => <option key={`builtin-${name}`} value={`name:${name}`}>{name} (built in)</option>)}
                {parentCategories.map((category) => <option key={`category-${category.id}`} value={category.id != null ? `id:${category.id}` : `name:${category.name}`}>{category.name}</option>)}
              </select>
              {(isPersonaLoading || isIndustryLoading) && <p className="mt-1 text-[10px] text-slate-500">Loading available parent categories…</p>}
            </div>
          )}
          <div className="flex items-end sm:col-span-2 sm:justify-end">
            <Button type="submit" loading={isCreatingCategory} disabled={isCreatingCategory} className="w-full justify-center sm:w-auto">Create category</Button>
          </div>
        </form>
        {feedback && <div className="mt-3"><Alert tone={feedback.tone}>{feedback.message}</Alert></div>}
      </section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Pending category requests</h2>
          <p className="mt-1 text-xs text-slate-500">Review custom personas, industries, and subcategories requested by your users.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
          Refresh
        </Button>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.message}</Alert>}
      {isLoading ? <Skeleton rows={3} /> : null}
      {isError && (
        <Alert tone="danger" title="Could not load category requests">
          {error?.data?.detail || error?.error || 'Please try again.'}
        </Alert>
      )}
      {!isLoading && !isError && requests.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
          <p className="text-sm font-medium text-slate-700">No pending category requests</p>
          <p className="mt-1 text-xs text-slate-500">New user requests will appear here for review.</p>
        </div>
      )}

      {!isLoading && !isError && requests.length > 0 && (
        <ul className="space-y-3">
          {requests.map((request) => {
            const isRejecting = rejectingId === request.id;
            const parent = parentLabel(request);
            return (
              <li key={request.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-sm font-semibold text-slate-900">{request.name}</h3>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold capitalize text-indigo-700">
                        {request.category_type}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-600">
                        {request.request_type}
                      </span>
                    </div>
                    <dl className="grid gap-x-6 gap-y-1 text-xs text-slate-500 sm:grid-cols-2">
                      <div><dt className="inline font-medium text-slate-600">Requested by: </dt><dd className="inline break-all">{request.user_email || `User #${request.user_id}`}</dd></div>
                      {parent && <div><dt className="inline font-medium text-slate-600">Parent: </dt><dd className="inline">{parent}</dd></div>}
                    </dl>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button size="sm" onClick={() => handleApprove(request)} disabled={busy}>
                      <Check size={14} /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant={isRejecting ? 'subtle' : 'danger'}
                      onClick={() => {
                        setRejectingId(isRejecting ? null : request.id);
                        setReason('');
                      }}
                      disabled={busy}
                    >
                      {isRejecting ? <ChevronUp size={14} /> : <X size={14} />}
                      {isRejecting ? 'Cancel' : 'Reject'}
                      {!isRejecting && <ChevronDown size={12} />}
                    </Button>
                  </div>
                </div>

                {isRejecting && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <label htmlFor={`reject-reason-${request.id}`} className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Rejection reason <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <textarea
                      id={`reject-reason-${request.id}`}
                      value={reason}
                      onChange={(event) => setReason(event.target.value.slice(0, 500))}
                      rows={2}
                      maxLength={500}
                      placeholder="Add a short explanation for the requester"
                      className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">{reason.length}/500</span>
                      <Button size="sm" variant="danger" onClick={() => handleReject(request)} disabled={busy} loading={isRejecting && busy}>
                        Confirm rejection
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
