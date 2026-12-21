import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import {
  useGetUserCategoriesQuery,
  useGetUserCategoryRequestsQuery,
  useSaveProfileMutation,
  useSubmitUserCategoryRequestMutation,
} from '../api.js';
import { setProfile } from '../brandSlice.js';
import { ChevronDown, CirclePlus, Send } from 'lucide-react';

/* ═══════════════════════════════════════════════════════
   Static Options
   ═══════════════════════════════════════════════════════ */

const PERSONAS = [
  { value: 'Influencer / Creator', label: 'Influencer / Creator', emoji: '🎥' },
  { value: 'HR Professional', label: 'HR Professional', emoji: '👥' },
  { value: 'Founder / CEO', label: 'Founder / CEO', emoji: '🚀' },
  { value: 'Marketer', label: 'Marketer', emoji: '📣' },
  { value: 'Professional', label: 'Professional', emoji: '💼' },
  { value: 'Freelancer', label: 'Freelancer', emoji: '💻' },
];

const INDUSTRIES = [
  { value: 'Tech', emoji: '💻' },
  { value: 'Fashion', emoji: '👗' },
  { value: 'Food', emoji: '🍽️' },
  { value: 'Finance', emoji: '💰' },
  { value: 'Health', emoji: '📱' },
  { value: 'Education', emoji: '📚' },
  { value: 'Marketing', emoji: '📊' },
  { value: 'Retail', emoji: '🛍️' },
  { value: 'Other', emoji: '🌐' },
];

const TONES = [
  { value: 'Professional', label: 'Professional', emoji: '🤝' },
  { value: 'Casual & Friendly', label: 'Casual & Friendly', emoji: '😊' },
  { value: 'Inspirational', label: 'Inspirational', emoji: '✨' },
  { value: 'Witty & Humorous', label: 'Witty & Humorous', emoji: '😄' },
];

const AUDIENCES = [
  'Working Professionals',
  'Students',
  'Job Seekers',
  'Entrepreneurs',
  'General Consumers',
  'B2B / Businesses',
];

const COUNTRIES = [
  { value: 'IN', label: '🇮🇳 India' },
  { value: 'US', label: '🇺🇸 United States' },
  { value: 'GB', label: '🇬🇧 United Kingdom' },
  { value: 'CA', label: '🇨🇦 Canada' },
  { value: 'AU', label: '🇦🇺 Australia' },
  { value: 'DE', label: '🇩🇪 Germany' },
  { value: 'FR', label: '🇫🇷 France' },
  { value: 'JP', label: '🇯🇵 Japan' },
  { value: 'SG', label: '🇸🇬 Singapore' },
];

const LANGUAGES = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'हिन्दी' },
  { value: 'Spanish', label: 'Español' },
  { value: 'French', label: 'Français' },
  { value: 'German', label: 'Deutsch' },
  { value: 'Japanese', label: '日本語' },
];

/* ═══════════════════════════════════════════════════════
   Helpers
   ═══════════════════════════════════════════════════════ */

function parseList(str) {
  if (!str) return [];
  if (Array.isArray(str)) return str;
  return str.split(',').map((s) => s.trim()).filter(Boolean);
}

function isInList(listStr, value) {
  return parseList(listStr).includes(value);
}

function toggleInList(listStr, value) {
  const current = parseList(listStr);
  const next = current.includes(value)
    ? current.filter((v) => v !== value)
    : [...current, value];
  return next.join(', ');
}

function cardClass(active) {
  return `rounded-lg border-2 p-2.5 text-left transition ${
    active
      ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-200'
      : 'border-slate-200 bg-white hover:border-brand-300'
  }`;
}

function pillClass(active) {
  return `rounded-lg border-2 px-3 py-2 text-xs text-left transition ${
    active
      ? 'border-brand-500 bg-brand-50 font-medium text-brand-900'
      : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300'
  }`;
}

function responseArray(data, key) {
  const response = data?.data ?? data ?? {};
  return Array.isArray(response) ? response : Array.isArray(response[key]) ? response[key] : [];
}

function statusClass(status) {
  const value = String(status || '').toLowerCase();
  if (value === 'approved') return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
  if (value === 'rejected') return 'bg-rose-50 text-rose-700 ring-rose-100';
  return 'bg-amber-50 text-amber-700 ring-amber-100';
}

/* ═══════════════════════════════════════════════════════
   Section — better styling
   ═══════════════════════════════════════════════════════ */

function Section({ title, emoji, count, summary, isOpen, onToggle, children }) {
  const summaryItems = Array.isArray(summary) ? summary.filter(Boolean) : summary ? [summary] : [];
  const visibleSummary = summaryItems.slice(0, 2);
  const extraSummaryCount = Math.max(0, summaryItems.length - visibleSummary.length);
  return (
    <div
      className={`overflow-hidden rounded-xl border transition ${
        isOpen
          ? 'border-brand-200 bg-white'
          : 'border-slate-200 bg-slate-50 hover:bg-slate-100/50'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
      >
        {/* Emoji in circle */}
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-base shadow-sm">
          {emoji}
        </span>

        {/* Title */}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-800">{title}</span>
          {summaryItems.length > 0 && (
            <span className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
              {visibleSummary.map((item) => (
                <span key={item} className="max-w-full truncate rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                  {item}
                </span>
              ))}
              {extraSummaryCount > 0 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  +{extraSummaryCount} more
                </span>
              )}
            </span>
          )}
        </span>

        {/* Keep count for sections where it adds information beyond the selected-value chips. */}
        {count > 0 && summaryItems.length === 0 && (
          <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
            {count}
          </span>
        )}

        {/* Chevron — rotate */}
        <ChevronDown
          size={14}
          className={`shrink-0 text-slate-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="border-t border-slate-100 px-3 py-3">
          {children}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   Main Component
   ═══════════════════════════════════════════════════════ */

export function CompanyProfileForm() {
  const profile = useSelector((s) => s.brand.profile);
  const currentRole = String(useSelector((s) => s.auth.user?.role) || '').toLowerCase();
  const canRequestCategories = currentRole === 'user';
  const canViewCategories = currentRole === 'user' || currentRole === 'admin';
  const dispatch = useDispatch();

  const [saveProfile, { isLoading }] = useSaveProfileMutation();
  const [submitCategoryRequest, { isLoading: isSubmittingCategoryRequest }] = useSubmitUserCategoryRequestMutation();
  const {
    data: personaCategoryData,
    isLoading: isPersonaCategoriesLoading,
    isError: isPersonaCategoriesError,
    error: personaCategoriesError,
    refetch: refetchPersonaCategories,
  } = useGetUserCategoriesQuery('persona', { skip: !canViewCategories, refetchOnFocus: true, pollingInterval: 30_000 });
  const {
    data: industryCategoryData,
    isLoading: isIndustryCategoriesLoading,
    isError: isIndustryCategoriesError,
    error: industryCategoriesError,
    refetch: refetchIndustryCategories,
  } = useGetUserCategoriesQuery('industry', { skip: !canViewCategories, refetchOnFocus: true, pollingInterval: 30_000 });
  const {
    data: categoryRequestData,
    isLoading: areRequestsLoading,
    isError: areRequestsError,
    error: categoryRequestsError,
    refetch: refetchCategoryRequests,
  } = useGetUserCategoryRequestsQuery(undefined, { skip: !canRequestCategories, refetchOnFocus: true, pollingInterval: 30_000 });
  const [feedback, setFeedback] = useState(null);
  const [openSection, setOpenSection] = useState('persona');
  const [requestPanelOpen, setRequestPanelOpen] = useState(false);
  const [requestCategoryType, setRequestCategoryType] = useState('persona');
  const [requestType, setRequestType] = useState('category');
  const [requestName, setRequestName] = useState('');
  const [parentSelection, setParentSelection] = useState('');
  const [requestFeedback, setRequestFeedback] = useState(null);
  const requestPanelRef = useRef(null);

  const personaCustomCategories = responseArray(personaCategoryData, 'categories');
  const industryCustomCategories = responseArray(industryCategoryData, 'categories');
  const categoryRequests = responseArray(categoryRequestData, 'requests');
  const approvedRequestIds = categoryRequests
    .filter((request) => String(request.status).toLowerCase() === 'approved')
    .map((request) => request.id)
    .join(',');

  useEffect(() => {
    if (!approvedRequestIds) return;
    refetchPersonaCategories();
    refetchIndustryCategories();
  }, [approvedRequestIds, refetchPersonaCategories, refetchIndustryCategories]);

  useEffect(() => {
    if (requestPanelOpen) {
      requestPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [requestPanelOpen]);

  const builtInParents = requestCategoryType === 'persona'
    ? PERSONAS.map((item) => item.value)
    : INDUSTRIES.map((item) => item.value);
  const customParents = (requestCategoryType === 'persona' ? personaCustomCategories : industryCustomCategories)
    .filter((category) => category.parent_category_id == null);
  const toggleSection = (key) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const setField = (field, value) => {
    dispatch(setProfile({ [field]: value }));
  };

  const togglePersona = (value) =>
    setField('persona', toggleInList(profile.persona, value));
  const toggleIndustry = (value) =>
    setField('industry', toggleInList(profile.industry, value));
  const toggleTone = (value) =>
    setField('tone', toggleInList(profile.tone, value));
  const toggleAudience = (aud) =>
    setField('audience', toggleInList(profile.audience, aud));

  const handleSave = async () => {
    setFeedback(null);
    try {
      await saveProfile({
        persona: profile.persona,
        industry: profile.industry,
        brand_name: profile.brand_name,
        logo_url: profile.logo_url,
        tone: profile.tone,
        audience: profile.audience,
        country_code: profile.country_code,
        language: profile.language,
        posts_per_week: Number(profile.posts_per_week) || 3,
        logo_size: profile.logo_size,
        logo_position_x: profile.logo_position_x,
        logo_position_y: profile.logo_position_y,
        footer_height: profile.footer_height,
        footer_width: profile.footer_width,
        footer_position_x: profile.footer_position_x,
        footer_position_y: profile.footer_position_y,
        overlay_color: profile.overlay_color,
      }).unwrap();
      setFeedback({ tone: 'success', message: 'Profile saved ✅' });
    } catch (err) {
      setFeedback({
        tone: 'danger',
        message: err?.data?.detail || 'Save failed',
      });
    }
  };

  const openCategoryRequest = (categoryType) => {
    setRequestCategoryType(categoryType);
    setRequestPanelOpen(true);
    setRequestFeedback(null);
    setOpenSection(categoryType);
  };

  const handleCategoryRequestSubmit = async (event) => {
    event.preventDefault();
    setRequestFeedback(null);

    const name = requestName.trim();
    if (!name) {
      setRequestFeedback({ tone: 'danger', message: 'Enter a category name.' });
      return;
    }
    if (name.length > 80) {
      setRequestFeedback({ tone: 'danger', message: 'Category names can be up to 80 characters.' });
      return;
    }
    if (requestType === 'subcategory' && !parentSelection) {
      setRequestFeedback({ tone: 'danger', message: 'Choose a parent category for your subcategory request.' });
      return;
    }

    const body = {
      category_type: requestCategoryType,
      request_type: requestType,
      name,
    };
    if (requestType === 'subcategory') {
      if (parentSelection.startsWith('custom:')) {
        body.parent_category_id = Number(parentSelection.slice('custom:'.length));
      } else {
        body.parent_category_name = parentSelection.slice('builtin:'.length);
      }
    }

    try {
      const result = await submitCategoryRequest(body).unwrap();
      setRequestFeedback({
        tone: 'success',
        message: result?.message || 'Your request has been submitted and is pending admin approval.',
      });
      setRequestName('');
      setParentSelection('');
      refetchCategoryRequests();
    } catch (requestError) {
      setRequestFeedback({
        tone: 'danger',
        message: requestError?.data?.detail || requestError?.error || 'Could not submit your request. Please try again.',
      });
    }
  };

  const personaCount = parseList(profile.persona).length;
  const industryCount = parseList(profile.industry).length;
  const toneCount = parseList(profile.tone).length;
  const audienceCount = parseList(profile.audience).length;
  const countryCode = profile.country_code || 'IN';
  const countryLabel = COUNTRIES.find((country) => country.value === countryCode)?.label.replace(/^\S+\s/, '') || countryCode;

  return (
    <Card title="Your Profile">
      <div className="space-y-2">

        {/* ─── 1. PERSONA ─── */}
        <Section
          title="Who best describes you?"
          summary={parseList(profile.persona)}
          emoji="🎭"
          count={personaCount}
          isOpen={openSection === 'persona'}
          onToggle={() => toggleSection('persona')}
        >
          <div className="grid grid-cols-2 gap-2">
            {PERSONAS.map((p) => {
              const active = isInList(profile.persona, p.value);
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => togglePersona(p.value)}
                  className={cardClass(active)}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">{p.emoji}</span>
                    <span className="text-xs font-medium">
                      {p.label}
                    </span>
                    {active && (
                      <span className="ml-auto grid h-4 w-4 place-items-center rounded-full bg-brand-500 text-[9px] text-white">
                        ✓
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
            {personaCustomCategories.map((category) => {
              const active = isInList(profile.persona, category.name);
              return (
                <button
                  key={`custom-persona-${category.id}`}
                  type="button"
                  onClick={() => togglePersona(category.name)}
                  className={cardClass(active)}
                  title={category.parent_category_name ? `Subcategory of ${category.parent_category_name}` : 'Approved custom category'}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">✨</span>
                    <span className="min-w-0 text-left text-xs font-medium">
                      <span className="block truncate">{category.name}</span>
                      {category.parent_category_name && <span className="block truncate text-[10px] text-slate-500">{category.parent_category_name}</span>}
                    </span>
                    {active && <span className="ml-auto grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-500 text-[9px] text-white">✓</span>}
                  </div>
                </button>
              );
            })}
            {isPersonaCategoriesLoading && <p className="col-span-full text-xs text-slate-500">Loading approved custom personas…</p>}
            {isPersonaCategoriesError && <p className="col-span-full text-xs text-rose-600">{personaCategoriesError?.data?.detail || 'Could not load approved custom personas.'}</p>}
            {canRequestCategories && (
              <Button
                type="button"
                variant="ghost"
                className="col-span-full justify-center border border-dashed border-brand-200 text-brand-700"
                onClick={() => openCategoryRequest('persona')}
              >
                <CirclePlus size={15} /> Request a category or subcategory
              </Button>
            )}
          </div>
        </Section>

        {/* ─── 2. INDUSTRY ─── */}
        <Section
          title="What's your industry?"
          summary={parseList(profile.industry)}
          emoji="🏭"
          count={industryCount}
          isOpen={openSection === 'industry'}
          onToggle={() => toggleSection('industry')}
        >
          <div className="grid grid-cols-3 gap-2">
            {INDUSTRIES.map((i) => {
              const active = isInList(profile.industry, i.value);
              return (
                <button
                  key={i.value}
                  type="button"
                  onClick={() => toggleIndustry(i.value)}
                  className={cardClass(active)}
                >
                  <div className="flex flex-col items-center gap-1 py-1">
                    <span className="text-base">{i.emoji}</span>
                    <span className="text-[11px] font-medium">
                      {i.value}
                    </span>
                  </div>
                </button>
              );
            })}
            {industryCustomCategories.map((category) => {
              const active = isInList(profile.industry, category.name);
              return (
                <button
                  key={`custom-industry-${category.id}`}
                  type="button"
                  onClick={() => toggleIndustry(category.name)}
                  className={cardClass(active)}
                  title={category.parent_category_name ? `Subcategory of ${category.parent_category_name}` : 'Approved custom category'}
                >
                  <div className="flex min-w-0 flex-col items-center gap-1 py-1">
                    <span className="text-base">✨</span>
                    <span className="max-w-full truncate text-center text-[11px] font-medium">{category.name}</span>
                    {category.parent_category_name && <span className="max-w-full truncate text-center text-[9px] text-slate-500">{category.parent_category_name}</span>}
                  </div>
                </button>
              );
            })}
            {isIndustryCategoriesLoading && <p className="col-span-full text-xs text-slate-500">Loading approved custom industries…</p>}
            {isIndustryCategoriesError && <p className="col-span-full text-xs text-rose-600">{industryCategoriesError?.data?.detail || 'Could not load approved custom industries.'}</p>}
            {canRequestCategories && (
              <Button
                type="button"
                variant="ghost"
                className="col-span-full justify-center border border-dashed border-brand-200 text-brand-700"
                onClick={() => openCategoryRequest('industry')}
              >
                <CirclePlus size={15} /> Request a category or subcategory
              </Button>
            )}
          </div>
        </Section>

        {/* ─── 3. BRAND NAME ─── */}
        <Section
          title="Brand / Name"
          summary={profile.brand_name ? [profile.brand_name] : []}
          emoji="🏢"
          count={profile.brand_name ? 1 : 0}
          isOpen={openSection === 'brand'}
          onToggle={() => toggleSection('brand')}
        >
          <input
            type="text"
            value={profile.brand_name || ''}
            onChange={(e) => setField('brand_name', e.target.value)}
            placeholder="e.g. ShilshaTech, Shreya Singh"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </Section>

        {/* ─── 4. TONE ─── */}
        <Section
          title="How should posts sound?"
          summary={parseList(profile.tone)}
          emoji="🎨"
          count={toneCount}
          isOpen={openSection === 'tone'}
          onToggle={() => toggleSection('tone')}
        >
          <div className="grid grid-cols-2 gap-2">
            {TONES.map((t) => {
              const active = isInList(profile.tone, t.value);
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => toggleTone(t.value)}
                  className={cardClass(active)}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">{t.emoji}</span>
                    <span className="text-xs font-medium">
                      {t.label}
                    </span>
                    {active && (
                      <span className="ml-auto grid h-4 w-4 place-items-center rounded-full bg-brand-500 text-[9px] text-white">
                        ✓
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </Section>

        {/* ─── 5. AUDIENCE ─── */}
        <Section
          title="Target audience"
          summary={parseList(profile.audience)}
          emoji="👥"
          count={audienceCount}
          isOpen={openSection === 'audience'}
          onToggle={() => toggleSection('audience')}
        >
          <div className="grid grid-cols-2 gap-2">
            {AUDIENCES.map((a) => {
              const active = isInList(profile.audience, a);
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAudience(a)}
                  className={pillClass(active)}
                >
                  <div className="flex items-center justify-between">
                    <span>{a}</span>
                    {active && <span className="text-[10px]">✓</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </Section>

        {/* ─── 6. LOCATION ─── */}
        <Section
          title="Location & language"
          summary={[countryLabel, profile.language || 'English']}
          emoji="🌍"
          count={1}
          isOpen={openSection === 'geo'}
          onToggle={() => toggleSection('geo')}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Country
              </label>
              <select
                value={profile.country_code || 'IN'}
                onChange={(e) => setField('country_code', e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Language
              </label>
              <select
                value={profile.language || 'English'}
                onChange={(e) => setField('language', e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Section>

        {/* ─── 7. POSTS PER WEEK ─── */}
        <Section
          title="Posts per week"
          summary={[`${profile.posts_per_week || 3} posts per week`]}
          emoji="📅"
          count={profile.posts_per_week || 3}
          isOpen={openSection === 'posts'}
          onToggle={() => toggleSection('posts')}
        >
          <div className="flex items-center gap-4">
            <input
              type="range"
              min={1}
              max={21}
              value={profile.posts_per_week || 3}
              onChange={(e) =>
                setField('posts_per_week', Number(e.target.value))
              }
              className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-brand-600"
            />
            <div className="w-10 text-right text-2xl font-bold text-brand-600">
              {profile.posts_per_week || 3}
            </div>
          </div>
        </Section>
      </div>

      {canRequestCategories && requestPanelOpen && (
        <section ref={requestPanelRef} className="mt-4 rounded-xl border border-brand-100 bg-brand-50/40 p-4 sm:p-5" aria-label="Request a profile category">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Request a category or subcategory</h3>
              <p className="mt-1 text-xs text-slate-500">Your admin will review the request before it becomes available in your profile.</p>
            </div>
            <button type="button" onClick={() => setRequestPanelOpen(false)} className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-white hover:text-slate-800">
              Close
            </button>
          </div>

          {requestFeedback && <div className="mb-3"><Alert tone={requestFeedback.tone}>{requestFeedback.message}</Alert></div>}

          <form onSubmit={handleCategoryRequestSubmit} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="category-request-type" className="mb-1 block text-xs font-semibold text-slate-700">Category type</label>
              <select
                id="category-request-type"
                value={requestCategoryType}
                onChange={(event) => {
                  setRequestCategoryType(event.target.value);
                  setParentSelection('');
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              >
                <option value="persona">Persona</option>
                <option value="industry">Industry</option>
              </select>
            </div>
            <div>
              <label htmlFor="category-request-kind" className="mb-1 block text-xs font-semibold text-slate-700">Request type</label>
              <select
                id="category-request-kind"
                value={requestType}
                onChange={(event) => {
                  setRequestType(event.target.value);
                  setParentSelection('');
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              >
                <option value="category">Category</option>
                <option value="subcategory">Subcategory</option>
              </select>
            </div>
            <div className={requestType === 'subcategory' ? '' : 'sm:col-span-2'}>
              <label htmlFor="category-request-name" className="mb-1 block text-xs font-semibold text-slate-700">Name</label>
              <input
                id="category-request-name"
                type="text"
                value={requestName}
                onChange={(event) => setRequestName(event.target.value.slice(0, 80))}
                maxLength={80}
                required
                placeholder={requestType === 'subcategory' ? 'e.g. Technical Recruiter' : 'e.g. Nonprofit'}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <p className="mt-1 text-right text-[10px] text-slate-400">{requestName.length}/80</p>
            </div>
            {requestType === 'subcategory' && (
              <div>
                <label htmlFor="category-request-parent" className="mb-1 block text-xs font-semibold text-slate-700">Parent category</label>
                <select
                  id="category-request-parent"
                  value={parentSelection}
                  onChange={(event) => setParentSelection(event.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                >
                  <option value="">Choose a parent</option>
                  {builtInParents.map((name) => <option key={`builtin-${name}`} value={`builtin:${name}`}>{name} (built in)</option>)}
                  {customParents.map((category) => <option key={`custom-${category.id}`} value={`custom:${category.id}`}>{category.name} (approved custom)</option>)}
                </select>
                {customParents.length === 0 && (
                  <p className="mt-1 text-[10px] text-slate-500">No approved custom parent categories yet. You can choose a built-in parent.</p>
                )}
              </div>
            )}
            <div className="flex items-end sm:col-span-2 sm:justify-end">
              <Button type="submit" loading={isSubmittingCategoryRequest} disabled={isSubmittingCategoryRequest} className="w-full justify-center sm:w-auto">
                <Send size={14} /> Submit request
              </Button>
            </div>
          </form>
        </section>
      )}

      {canRequestCategories && <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5" aria-label="Your category requests">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Your category requests</h3>
            <p className="mt-1 text-xs text-slate-500">Check review status and any feedback from your admin.</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              refetchCategoryRequests();
              refetchPersonaCategories();
              refetchIndustryCategories();
            }}
          >
            Refresh status
          </Button>
        </div>
        {areRequestsLoading && <p className="text-xs text-slate-500">Loading requests…</p>}
        {areRequestsError && <Alert tone="danger">{categoryRequestsError?.data?.detail || 'Could not load your category requests.'}</Alert>}
        {!areRequestsLoading && !areRequestsError && categoryRequests.length === 0 && (
          <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">You have not requested any custom categories yet.</p>
        )}
        {categoryRequests.length > 0 && (
          <ul className="space-y-2">
            {categoryRequests.map((request) => (
              <li key={request.id} className="flex flex-col gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="break-words text-xs font-semibold text-slate-800">{request.name}</p>
                  <p className="mt-1 text-[11px] capitalize text-slate-500">
                    {request.category_type} · {request.request_type}
                    {(request.parent_category_name || request.parent_category_id) && ` · Parent: ${request.parent_category_name || `#${request.parent_category_id}`}`}
                  </p>
                  {request.status === 'rejected' && request.rejection_reason && (
                    <p className="mt-2 rounded-md border border-rose-100 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-700">
                      <span className="font-semibold">Admin feedback: </span>{request.rejection_reason}
                    </p>
                  )}
                </div>
                <span className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ring-1 ${statusClass(request.status)}`}>
                  {request.status || 'pending'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>}

      {/* Feedback */}
      {feedback && (
        <div className="mt-3">
          <Alert tone={feedback.tone}>{feedback.message}</Alert>
        </div>
      )}

      {/* Save button */}
      <div className="mt-4">
        <Button
          onClick={handleSave}
          loading={isLoading}
          disabled={isLoading}
          className="w-full justify-center"
        >
          {isLoading ? 'Saving…' : 'Save profile'}
        </Button>
      </div>
    </Card>
  );
}
