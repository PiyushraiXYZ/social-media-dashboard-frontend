
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ContactRound,
  Mail,
  ShieldCheck,
  UserRound,
  Sparkles,
  BadgeCheck,
  ArrowUpRight,
  Camera,
  X,
  Building2,
} from 'lucide-react';

import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { selectUser, setUser } from '../authSlice.js';
import { useUploadProfilePictureMutation } from '../api.js';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { ProfileAvatar } from '../../../components/ui/Avatar/ProfileAvatar.jsx';


const detailIcons = {
  'Full name': {
    Icon: UserRound,
    color: 'text-violet-600',
    background: 'bg-violet-50',
    border: 'group-hover:border-violet-200',
    glow: 'group-hover:shadow-violet-100',
  },
  'Email address': {
    Icon: Mail,
    color: 'text-blue-600',
    background: 'bg-blue-50',
    border: 'group-hover:border-blue-200',
    glow: 'group-hover:shadow-blue-100',
  },
  'Account role': {
    Icon: ShieldCheck,
    color: 'text-emerald-600',
    background: 'bg-emerald-50',
    border: 'group-hover:border-emerald-200',
    glow: 'group-hover:shadow-emerald-100',
  },
  'User ID': {
    Icon: ContactRound,
    color: 'text-orange-600',
    background: 'bg-orange-50',
    border: 'group-hover:border-orange-200',
    glow: 'group-hover:shadow-orange-100',
  },
  Organization: {
    Icon: Building2,
    color: 'text-cyan-600',
    background: 'bg-cyan-50',
    border: 'group-hover:border-cyan-200',
    glow: 'group-hover:shadow-cyan-100',
  },
  Admin: {
    Icon: UserRound,
    color: 'text-indigo-600',
    background: 'bg-indigo-50',
    border: 'group-hover:border-indigo-200',
    glow: 'group-hover:shadow-indigo-100',
  },
};

function formatAccountRole(role) {
  const normalized = String(role || '').toLowerCase().replace(/[\s_-]/g, '');
  if (normalized === 'superadmin') return 'Super Admin';
  if (normalized === 'admin') return 'Admin';
  if (normalized === 'user') return 'User';
  return String(role || 'Member').replace(/\b\w/g, (letter) => letter.toUpperCase());
}


export function ProfilePage() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const fileInputRef = useRef(null);
  const uploadInProgressRef = useRef(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [uploadPicture, uploadState] = useUploadProfilePictureMutation();

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const selectPicture = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const supportedExtensions = /\.(jpe?g|png|webp)$/i;
    const validType = supportedTypes.includes(file.type) || (!file.type && supportedExtensions.test(file.name));
    if (!validType) {
      setFeedback({ type: 'error', message: 'Choose a JPG, JPEG, PNG, or WebP image.' });
      return;
    }
    if (file.size === 0) {
      setFeedback({ type: 'error', message: 'This file is empty. Choose another image.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'The image must be 5 MB or smaller.' });
      return;
    }

    setFeedback(null);
    setSelectedFile(file);
  };

  const uploadErrorMessage = (error) => {
    if (error?.status === 401) return 'Your session has expired. Sign in again, then retry.';
    if (error?.status === 413) return 'The image is too large. Choose an image up to 5 MB.';
    if (error?.status === 400) return error?.data?.detail || error?.data?.message || 'The image could not be accepted. Choose a valid JPG, PNG, or WebP image.';
    if (error?.status === 502) return 'The image service is temporarily unavailable. Please try again.';
    if (error?.status === 500) return 'We could not save your profile picture. Please try again.';
    return error?.data?.detail || error?.data?.message || error?.error || 'Upload failed. Check your connection and try again.';
  };

  const submitPicture = async () => {
    if (!selectedFile || uploadState.isLoading || uploadInProgressRef.current) return;
    const formData = new FormData();
    formData.append('profile_picture', selectedFile);
    uploadInProgressRef.current = true;
    setFeedback(null);
    try {
      const response = await uploadPicture(formData).unwrap();
      const profileImage = response?.data?.profile_image || response?.profile_image;
      if (!profileImage) throw new Error('The server did not return a profile picture URL. Please retry.');
      dispatch(setUser({ profile_image: profileImage }));
      setSelectedFile(null);
      setFeedback({ type: 'success', message: 'Profile picture updated successfully.' });
    } catch (error) {
      setFeedback({ type: 'error', message: uploadErrorMessage(error) });
    } finally {
      uploadInProgressRef.current = false;
    }
  };

  const cancelPicture = () => {
    if (uploadState.isLoading) return;
    setSelectedFile(null);
    setFeedback(null);
  };

  const assignedAdmin = user?.admin || user?.managed_by;
  const adminId = user?.admin_id ?? assignedAdmin?.id ?? user?.organization_admin_id;
  const adminName = assignedAdmin?.personal_name || assignedAdmin?.name || user?.admin_name;
  const adminEmail = assignedAdmin?.email || user?.admin_email;
  const adminLabel = adminName && adminEmail
    ? `${adminName} · ${adminEmail}`
    : adminName || adminEmail || (adminId != null ? `Admin #${adminId}` : null);
  const accountName = user?.personal_name || user?.full_name || user?.name;
  const organizationName = user?.org_name
    || user?.organization_name
    || user?.organization?.org_name
    || user?.organization?.organization_name
    || user?.organization?.name;
  const details = [
    ['Full name', accountName],
    ['Email address', user?.email],
    ['Account role', user?.role],
    ['Organization', organizationName],
    ...(String(user?.role || '').toLowerCase() === 'user' && adminLabel ? [['Admin', adminLabel]] : []),
    ['User ID', user?.id],
  ].filter(
    ([, value]) => value !== null && value !== undefined && value !== ''
  );


  const displayName = accountName || 'User';

  const formattedRole = formatAccountRole(user?.role);
  const accountTypeLabel = formattedRole === 'Super Admin'
    ? 'Super Admin account'
    : formattedRole === 'Admin'
      ? 'Admin account'
      : 'Personal account';


  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Your profile"
        subtitle="Manage and view the information associated with your SocialDesk account."
      />

      <div className="mx-auto mt-6 w-full max-w-5xl space-y-6">

        {/* Profile Header Card */}

        <section className="
          group relative isolate overflow-hidden
          rounded-2xl border border-slate-200
          bg-white shadow-sm
          transition-all duration-300
          hover:border-indigo-200
          hover:shadow-xl hover:shadow-slate-200/50
        ">

          {/* Background Decoration */}

          <div className="
            pointer-events-none absolute inset-0 -z-10
            bg-gradient-to-br from-indigo-50/80
            via-white to-violet-50/50
          " />

          <div className="
            pointer-events-none absolute -right-16 -top-24
            h-64 w-64 rounded-full
            bg-indigo-200/20 blur-3xl
            transition-transform duration-700
            group-hover:scale-125
          " />

          <div className="
            pointer-events-none absolute -bottom-24 left-1/3
            h-48 w-48 rounded-full
            bg-violet-200/20 blur-3xl
          " />


          <div className="
            relative flex flex-col gap-6
            px-5 py-7 sm:px-8 sm:py-9
            md:flex-row md:items-center
          ">

            {/* Avatar */}

            <div className="flex w-fit shrink-0 flex-col items-center gap-3">

              <div className="relative">

              <div className="
                relative grid h-24 w-24 place-items-center overflow-hidden
                rounded-[26px]
                bg-gradient-to-br from-indigo-500
                via-indigo-600 to-violet-600
                text-3xl font-bold text-white
                shadow-lg shadow-indigo-200/70
                ring-4 ring-white
                transition-all duration-300
                group-hover:-translate-y-1
                group-hover:rotate-2
                group-hover:shadow-xl
                group-hover:shadow-indigo-200
              ">
                <ProfileAvatar
                  user={previewUrl ? { ...user, profile_image: previewUrl } : user}
                  className="absolute inset-0 overflow-hidden rounded-[26px]"
                  fallbackClassName="bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-3xl font-bold text-white"
                  zoomOnClick
                />
              </div>

              <span className="
                absolute -bottom-1.5 -right-1.5
                grid h-7 w-7 place-items-center
                rounded-full border-[3px] border-white
                bg-emerald-500 text-white
                shadow-sm
              ">
                <BadgeCheck size={15} strokeWidth={2.5} />
              </span>

              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                onChange={selectPicture}
                className="sr-only"
                aria-label="Choose a profile picture"
              />
              {!selectedFile ? (
                <Button type="button" size="sm" variant="outline" disabled={uploadState.isLoading} onClick={() => fileInputRef.current?.click()}>
                  <Camera size={14} />
                  Change picture
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" loading={uploadState.isLoading} disabled={uploadState.isLoading} onClick={submitPicture}>
                    Upload
                  </Button>
                  <Button type="button" size="sm" variant="ghost" disabled={uploadState.isLoading} onClick={cancelPicture}>
                    <X size={14} />
                    Cancel
                  </Button>
                </div>
              )}
              <p className="max-w-40 text-center text-[10px] leading-4 text-slate-400">JPG, JPEG, PNG, or WebP · up to 5 MB</p>
              {feedback && <p role={feedback.type === 'error' ? 'alert' : 'status'} className={`max-w-48 text-center text-xs ${feedback.type === 'error' ? 'text-rose-600' : 'text-emerald-600'}`}>{feedback.message}</p>}

            </div>


            {/* User Information */}

            <div className="min-w-0 flex-1">

              <div className="
                mb-2 flex flex-wrap items-center gap-2
              ">
                <span className="
                  inline-flex items-center gap-1.5
                  rounded-full border border-indigo-100
                  bg-indigo-50 px-2.5 py-1
                  text-[10px] font-bold uppercase
                  tracking-wider text-indigo-700
                ">
                  <Sparkles size={12} />
                  SocialDesk Account
                </span>
              </div>

              <h2 className="
                break-words text-2xl font-bold
                tracking-tight text-slate-900
                sm:text-3xl
              ">
                {displayName}
              </h2>

              <p className="
                mt-1.5 break-all text-sm
                font-medium text-slate-500 sm:text-base
              ">
                {user?.email || 'No email available'}
              </p>


              <div className="
                mt-4 flex flex-wrap items-center gap-2
              ">

                <span className="
                  inline-flex items-center gap-1.5
                  rounded-lg border border-emerald-200/80
                  bg-emerald-50 px-3 py-1.5
                  text-xs font-semibold text-emerald-700
                ">
                  <span className="
                    h-1.5 w-1.5 rounded-full
                    bg-emerald-500
                    shadow-[0_0_0_3px_rgba(16,185,129,0.12)]
                  " />
                  Active account
                </span>

                <span className="
                  inline-flex items-center gap-1.5
                  rounded-lg border border-slate-200
                  bg-white/80 px-3 py-1.5
                  text-xs font-semibold text-slate-600
                ">
                  <ShieldCheck size={13} />
                  {formattedRole}
                </span>

              </div>

            </div>


            {/* Account Status */}

            <div className="
              hidden shrink-0 flex-col items-end
              gap-2 md:flex
            ">
              <div className="
                grid h-11 w-11 place-items-center
                rounded-2xl border border-indigo-100
                bg-white/80 text-indigo-500
                shadow-sm transition-all duration-300
                group-hover:-translate-y-1
                group-hover:shadow-md
              ">
                <UserRound size={21} />
              </div>

              <span className="
                text-[10px] font-semibold
                uppercase tracking-widest text-slate-400
              ">
                {accountTypeLabel}
              </span>
            </div>

          </div>

          {/* Bottom Accent */}

          <div className="
            h-1 w-full origin-left
            bg-gradient-to-r from-indigo-500
            via-violet-500 to-blue-400
            transition-transform duration-500
            group-hover:scale-x-100
          " />

        </section>


        {/* Account Details */}

        <section
          className="
            overflow-hidden rounded-2xl
            border border-slate-200 bg-white
            shadow-sm transition-shadow duration-300
            hover:shadow-lg hover:shadow-slate-200/40
          "
          aria-labelledby="account-details-heading"
        >

          {/* Section Header */}

          <div className="
            flex flex-col gap-3
            border-b border-slate-100
            px-5 py-5 sm:flex-row
            sm:items-center sm:justify-between
            sm:px-7
          ">

            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="account-details-heading"
                  className="
                    text-lg font-bold tracking-tight
                    text-slate-900
                  "
                >
                  Account details
                </h2>

                <span className="
                  rounded-md bg-slate-100
                  px-2 py-0.5 text-[10px]
                  font-bold text-slate-500
                ">
                  {details.length}
                </span>
              </div>

              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                Your personal information and account identifiers.
              </p>
            </div>

            <div className="
              inline-flex w-fit items-center gap-1.5
              rounded-lg bg-slate-50 px-3 py-2
              text-[11px] font-medium text-slate-500
            ">
              <ShieldCheck size={14} className="text-emerald-600" />
              Account information
            </div>

          </div>


          {/* Detail Cards */}

          <div className="p-5 sm:p-7">

            <dl className="
              grid grid-cols-1 gap-4
              sm:grid-cols-2
            ">

              {details.map(([label, value], index) => {
                const {
                  Icon,
                  color,
                  background,
                  border,
                  glow,
                } = detailIcons[label];

                const displayValue =
                  label === 'Account role'
                    ? formatAccountRole(value)
                    : String(value);

                return (
                  <div
                    key={label}
                    style={{
                      animationDelay: `${index * 70}ms`,
                    }}
                    className={`
                      group/card relative flex min-w-0
                      items-center gap-4 overflow-hidden
                      rounded-xl border border-slate-200
                      bg-white px-4 py-5
                      transition-all duration-300 ease-out
                      hover:-translate-y-1
                      hover:border-indigo-200
                      hover:bg-slate-50/70
                      hover:shadow-lg hover:shadow-slate-200/50
                      ${border} ${glow}
                      animate-[profile-card-in_450ms_ease-out_both]
                    `}
                  >

                    {/* Icon */}

                    <span className={`
                      relative grid h-12 w-12 shrink-0
                      place-items-center rounded-xl
                      ${background} ${color}
                      transition-all duration-300
                      group-hover/card:scale-110
                      group-hover/card:rotate-3
                    `}>
                      <Icon
                        size={22}
                        strokeWidth={1.9}
                      />
                    </span>


                    {/* Detail Content */}

                    <div className="min-w-0 flex-1">

                      <dt className="
                        text-[11px] font-semibold
                        uppercase tracking-wider
                        text-slate-400
                        transition-colors duration-200
                        group-hover/card:text-slate-500
                      ">
                        {label}
                      </dt>

                      <dd
                        title={displayValue}
                        className="
                          mt-1 break-words
                          [overflow-wrap:anywhere]
                          text-sm font-bold leading-6
                          text-slate-800
                          transition-colors duration-200
                          group-hover/card:text-indigo-700
                          sm:text-[15px]
                        "
                      >
                        {displayValue}
                      </dd>

                    </div>


                    {/* Hover Arrow */}

                    <span className="
                      grid h-7 w-7 shrink-0
                      place-items-center rounded-lg
                      text-slate-300 opacity-0
                      transition-all duration-300
                      group-hover/card:translate-x-0.5
                      group-hover/card:text-indigo-500
                      group-hover/card:opacity-100
                    ">
                      <ArrowUpRight size={16} />
                    </span>

                  </div>
                );
              })}

            </dl>

          </div>

        </section>


        {/* Bottom Information */}

        <div className="
          flex flex-col gap-2 rounded-xl
          border border-slate-200/80
          bg-slate-50/70 px-4 py-3.5
          sm:flex-row sm:items-center
          sm:justify-between sm:px-5
        ">

          <div className="flex items-center gap-2">
            <ShieldCheck
              size={16}
              className="shrink-0 text-emerald-600"
            />
            <p className="text-xs font-medium text-slate-600">
              Your account information is securely associated with your login.
            </p>
          </div>

          <span className="
            pl-6 text-[10px] font-semibold
            uppercase tracking-wider text-slate-400
            sm:pl-0
          ">
            SocialDesk
          </span>

        </div>

      </div>
    </>
  );
}
