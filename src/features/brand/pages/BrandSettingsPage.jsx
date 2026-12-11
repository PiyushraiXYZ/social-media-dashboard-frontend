
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import {
  Palette,
  Sparkles,
  Building2,
  Image,
  Settings2,
} from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';

import { useGetProfileQuery } from '../api.js';
import { setProfile, setOverlay } from '../brandSlice.js';

import { CompanyProfileForm } from '../components/CompanyProfileForm.jsx';
import { AssetUploader } from '../components/AssetUploader.jsx';
import { BrandPreview } from '../components/BrandPreview.jsx';
import { BrandingControls } from '../components/BrandingControls.jsx';

/* Section heading */
function SectionHeading({ icon: Icon, title, subtitle, color = 'violet' }) {
  const colors = {
    violet: 'bg-violet-50 text-violet-600 group-hover:bg-violet-100',
    blue: 'bg-blue-50 text-blue-600 group-hover:bg-blue-100',
    indigo: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100',
    amber: 'bg-amber-50 text-amber-600 group-hover:bg-amber-100',
  };

  return (
    <div className="mb-4 flex items-center gap-3">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-105 ${colors[color]}`}
      >
        <Icon size={20} strokeWidth={1.8} />
      </div>

      <div className="min-w-0">
        <h3 className="text-[15px] font-bold tracking-tight text-slate-800">
          {title}
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

/* Main section wrapper */
function SettingsSection({
  icon,
  title,
  subtitle,
  color,
  children,
  delay,
}) {
  return (
    <section
      className="brand-section group min-w-0"
      style={{ animationDelay: `${delay}ms` }}
    >
      <SectionHeading
        icon={icon}
        title={title}
        subtitle={subtitle}
        color={color}
      />

      <div className="min-w-0 transition-all duration-300">
        {children}
      </div>
    </section>
  );
}

export function BrandSettingsPage() {
  const dispatch = useDispatch();

  const {
    data,
    isLoading,
    isError,
    error,
  } = useGetProfileQuery();

  useEffect(() => {
    if (!data) return;

    dispatch(setProfile({
      persona: data.persona || '',
      industry: data.industry || '',
      brand_name: data.brand_name || '',
      logo_url: data.logo_url || '',
      tone: data.tone || '',
      audience: data.audience || '',
      country_code: data.country_code || '',
      language: data.language || '',
      posts_per_week: data.posts_per_week ?? 3,

      logo_size: data.logo_size ?? 60,
      logo_position_x: data.logo_position_x ?? 4,
      logo_position_y: data.logo_position_y ?? 4,

      footer_url: data.footer_url || '',
      footer_height: data.footer_height ?? 60,
      footer_width: data.footer_width ?? 100,
      footer_position_x: data.footer_position_x ?? 0,
      footer_position_y: data.footer_position_y ?? 0,

      overlay_color: data.overlay_color ?? '#ffffff',
    }));

    dispatch(setOverlay({
      text: data.overlay_text || '',
      position: data.overlay_position || 'bottom-center',
      text_size: data.overlay_text_size ?? 40,
      color: data.overlay_color || '#ffffff',
    }));
  }, [data, dispatch]);

  /* Loading state */
  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-5 sm:px-6">
        <PageHeader
          eyebrow="BRAND MANAGEMENT"
          title="Shape your brand presence"
        />

        <Card>
          <Skeleton rows={6} />
        </Card>
      </div>
    );
  }

  /* Error state */
  if (isError && error?.status !== 404) {
    return (
      <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-5 sm:px-6">
        <PageHeader
          eyebrow="BRAND MANAGEMENT"
          title="Shape your brand presence"
        />

        <Alert tone="danger" title="Could not load brand profile">
          {error?.data?.detail || 'Network error'}
        </Alert>
      </div>
    );
  }

  return (
    <div className="brand-settings-page mx-auto min-h-full w-full max-w-[1500px] px-4 py-5 sm:px-5 lg:px-7">

      {/* Page Header */}
      <div className="mb-7">
        <PageHeader
          eyebrow="BRAND MANAGEMENT"
          title="Shape your brand presence"
          subtitle="Manage your brand identity, visual assets and content preferences in one place."
        />

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Workspace active
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-[11px] font-semibold text-violet-700">
            <Sparkles size={13} />
            AI-powered branding
          </span>
        </div>
      </div>

      {/* Main Settings Layout */}
      <div className="grid grid-cols-1 items-start gap-7 xl:grid-cols-2 xl:gap-8">

        {/* LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-7">

          <SettingsSection
            icon={Palette}
            title="Brand Preview"
            subtitle="See how your brand identity looks"
            color="violet"
            delay={50}
          >
            <BrandPreview />
          </SettingsSection>

          <SettingsSection
            icon={Image}
            title="Brand Assets"
            subtitle="Upload and manage your visual resources"
            color="blue"
            delay={120}
          >
            <AssetUploader />
          </SettingsSection>

        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-7">

          <SettingsSection
            icon={Settings2}
            title="Branding Controls"
            subtitle="Customize your visual presentation"
            color="indigo"
            delay={190}
          >
            <BrandingControls />
          </SettingsSection>

          <SettingsSection
            icon={Building2}
            title="Company Profile"
            subtitle="Define your brand voice and audience"
            color="amber"
            delay={260}
          >
            <CompanyProfileForm />
          </SettingsSection>

        </div>

      </div>

      {/* Animations */}
      <style>{`
        .brand-settings-page {
          animation: settingsFadeIn .45s ease-out both;
        }

        .brand-section {
          min-width: 0;
          animation: sectionSlideIn .55s ease-out both;
        }

        .brand-section > div:last-child {
          transition:
            transform .25s ease,
            filter .25s ease;
        }

        .brand-section > div:last-child:hover {
          filter: drop-shadow(0 5px 12px rgba(99, 102, 241, .035));
        }

        @keyframes settingsFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes sectionSlideIn {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 640px) {
          .brand-settings-page {
            padding-top: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .brand-settings-page,
          .brand-section {
            animation: none !important;
          }

          .brand-section > div:last-child {
            transition: none !important;
          }
        }
      `}</style>

    </div>
  );
}
