import { useState } from 'react';
import { type User } from 'firebase/auth';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { UserRole } from '../types/hotel';

interface OwnerAppPortalProps {
  hotelName: string;
  hotelAddress?: string;
  user: User | null;
  userRole: UserRole;
  isAuthorized: boolean;
  signingIn: boolean;
  authError: string | null;
  onSignIn: () => Promise<boolean>;
  onSignInRedirect: () => Promise<void>;
  onSignOut?: () => Promise<void>;
  onEnterManagement: () => void;
  onOpenPublicWebsite: () => void;
}

export function OwnerAppPortal({
  hotelName,
  hotelAddress,
  user,
  isAuthorized,
  signingIn,
  authError,
  onSignIn,
  onSignInRedirect,
  onSignOut,
  onEnterManagement,
  onOpenPublicWebsite,
}: OwnerAppPortalProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    chromeIntentUrl,
    install,
    openShareSheet,
  } = usePWAInstall();
  const [installDoneNotice, setInstallDoneNotice] = useState(false);
  const [showManualFallback, setShowManualFallback] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  async function handleInstallClick() {
    const ok = await install();
    if (ok) {
      setInstallDoneNotice(true);
      setShowManualFallback(false);
      return;
    }

    if (isIOS) {
      await openShareSheet(hotelName);
      setShowManualFallback(true);
      return;
    }

    setShowManualFallback(true);
  }

  async function handleCopyUrl() {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = window.location.href;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2400);
      } catch {
        // ignore
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7F6] flex flex-col items-center justify-center p-4 sm:p-6 text-slate-900">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-lg border border-teal-950/10 overflow-hidden">
        {/* Top Hotel Brand Banner */}
        <div className="bg-gradient-to-r from-[#0A3530] via-[#0B4D45] to-[#0D6B60] px-6 py-6 text-white">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/10 ring-2 ring-amber-300/70 shadow-lg overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src="/pwa-192x192.png?v=4"
                alt={hotelName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>ແອບເຈົ້າຂອງ &amp; ຜູ້ບໍລິຫານ</span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-white mt-0.5 truncate">
                {hotelName}
              </h1>
              {hotelAddress && (
                <p className="text-[11px] text-teal-100/90 mt-0.5 line-clamp-1">
                  {hotelAddress}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* In-App Browser Escape Hatch (LINE / WhatsApp / Facebook / QR WebView) */}
          {isInAppBrowser && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5">
              <div className="text-xs font-bold text-amber-950">
                ກຳລັງເປີດຜ່ານແອບອື່ນ — ກະລຸນາເປີດໃນ {isIOS ? 'Safari' : 'Chrome'} ເພື່ອຕິດຕັ້ງ &amp; ເຂົ້າເມວ
              </div>
              <p className="text-[11px] text-amber-900 leading-relaxed">
                ບຣາວເຊີພາຍໃນແອບ (ເຊັ່ນ LINE / Facebook / WhatsApp) ບໍ່ອະນຸຍາດໃຫ້ເຂົ້າ Google ຫຼື ຕິດຕັ້ງໄອຄອນລົງໜ້າຈໍໂດຍກົງ.
              </p>
              {isAndroid && chromeIntentUrl ? (
                <a
                  href={chromeIntentUrl}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B4D45] text-white text-xs font-bold hover:bg-[#093D37] shadow-xs"
                >
                  <ExternalLink className="w-4 h-4 text-amber-300" />
                  <span>ເປີດໃນ Google Chrome ທັນທີ</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B4D45] text-white text-xs font-bold hover:bg-[#093D37] shadow-xs cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-amber-300" /> : <Copy className="w-4 h-4 text-amber-300" />}
                  <span>{copiedLink ? 'ຄັດລອກລິ້ງແລ້ວ — ນຳໄປວາງໃນ Safari' : 'ຄັດລອກລິ້ງໄປເປີດໃນ Safari'}</span>
                </button>
              )}
            </div>
          )}

          {/* Step 1: Gmail Account Login */}
          <div className="rounded-2xl border border-teal-950/10 bg-[#F9FBFA] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#0B4D45] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  1
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    ເຂົ້າສູ່ລະບົບດ້ວຍອີເມວ (Gmail)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    ກົດເຂົ້າເມວຂອງເຈົ້າຂອງ/ຜູ້ບໍລິຫານ ເພື່ອເປີດໃຊ້ງານລະບົບ
                  </p>
                </div>
              </div>
              {user && (
                <Mail className="w-4 h-4 text-[#0D6B60] shrink-0" />
              )}
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {authError}
              </div>
            )}

            {isAuthorized ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs text-emerald-950 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold min-w-0 truncate">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate">{user?.email}</span>
                  </span>
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="text-[11px] font-semibold text-slate-600 hover:text-rose-700 shrink-0 cursor-pointer"
                    >
                      ປ່ຽນເມວ
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onEnterManagement}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#0B4D45] text-white text-sm font-bold hover:bg-[#093D37] shadow-sm cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4 text-amber-300" />
                  <span>ເຂົ້າລະບົບຕິດຕາມ &amp; ບໍລິຫານໂຮງແຮມ</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : user ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                    <span className="truncate">ບັນຊີ {user.email} ລໍຖ້າ Admin ອະນຸມັດສິດ</span>
                  </div>
                  <p className="text-amber-800">
                    ກະລຸນາແຈ້ງ Admin ຫຼື ເຈົ້າຂອງໂຮງແຮມໃຫ້ອະນຸມັດອີເມວນີ້ ຫຼື ກົດປ່ຽນບັນຊີອື່ນ.
                  </p>
                </div>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>ປ່ຽນອີເມວ / ອອກຈາກລະບົບ</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void onSignIn()}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#0B4D45] text-white text-sm font-bold hover:bg-[#093D37] transition-colors shadow-xs cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4 text-amber-300" />
                  <span>
                    {signingIn
                      ? 'ກຳລັງເຂົ້າສູ່ລະບົບ...'
                      : 'ກົດເຂົ້າລະບົບດ້ວຍ Google (Gmail)'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void onSignInRedirect()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#0D6B60]" />
                  <span>ເຂົ້າເມວແບບ Redirect (ຖ້າມືຖືບລັອກ Popup)</span>
                </button>
              </div>
            )}
          </div>

          {/* Step 2: Direct Clickable Install-to-Home-Screen Action */}
          <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/75 via-white to-emerald-50/65 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-300/70 text-amber-900 flex items-center justify-center text-xs font-bold shrink-0">
                2
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-[#0B4D45] shrink-0" />
                  <span>ຕິດຕັ້ງໄອຄອນແອບ ({hotelName}) ລົງໜ້າຈໍ</span>
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  ກົດປຸ່ມດ້ານລຸ່ມເພື່ອບັນທຶກໄອຄອນໂລໂກ້ໂຮງແຮມໄວ້ເທິງໜ້າຈໍມືຖື ຈະໄດ້ກົດເຂົ້າເບິ່ງໄດ້ເລີຍຄືແອບ.
                </p>
              </div>
            </div>

            {isInstalled || installDoneNotice ? (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>ຕິດຕັ້ງໄອຄອນແອບລົງໜ້າຈໍອຸປະກອນຂອງທ່ານແລ້ວ!</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-[#0B4D45] text-white text-sm font-bold hover:from-emerald-700 hover:to-[#093D37] shadow-sm cursor-pointer"
                >
                  {isIOS ? (
                    <Share2 className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <Download className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                  <span>
                    {isInstallable
                      ? 'ກົດຕິດຕັ້ງໄອຄອນແອບລົງໜ້າຈໍທັນທີ'
                      : isIOS
                      ? 'ກົດເພີ່ມໄອຄອນແອບລົງໜ້າຈໍ iPhone / iPad'
                      : 'ກົດຕິດຕັ້ງໄອຄອນແອບລົງໜ້າຈໍ'}
                  </span>
                </button>

                {showManualFallback && !isInstallable && (
                  <div className="rounded-xl border border-teal-200 bg-white p-3.5 space-y-2 text-xs text-slate-700">
                    {isIOS ? (
                      <>
                        <div className="font-bold text-slate-900">
                          ຂັ້ນຕອນຕໍ່ໄປໃນໜ້າຕ່າງ Safari ທີ່ເປີດຂຶ້ນ:
                        </div>
                        <ol className="list-decimal pl-5 space-y-1 leading-relaxed">
                          <li>
                            ຖ້າໜ້າຕ່າງ Share ບໍ່ເດັ້ງຂຶ້ນ ໃຫ້ກົດໄອຄອນ <strong>Share (↑)</strong> ຢູ່ແຖບດ້ານລຸ່ມ Safari
                          </li>
                          <li>
                            ເລື່ອນລົງແລ້ວກົດ <strong>Add to Home Screen (ເພີ່ມໄປຍັງໜ້າຈໍໂຮມ)</strong>
                          </li>
                          <li>
                            ກົດ <strong>Add (ເພີ່ມ)</strong> — ໄອຄອນຈະຂຶ້ນໜ້າຈໍທັນທີ
                          </li>
                        </ol>
                      </>
                    ) : (
                      <>
                        <div className="font-bold text-slate-900">
                          ຫາກໜ້າຕ່າງຕິດຕັ້ງບໍ່ເດັ້ງອັດຕະໂນມັດ:
                        </div>
                        <p className="leading-relaxed text-slate-600">
                          ກົດໄອຄອນ <strong>ເມນູ (⋮)</strong> ມຸມຂວາເທິງຂອງ Chrome ແລ້ວເລືອກ{' '}
                          <strong>Add to Home screen (ເພີ່ມໃສ່ໜ້າຈໍຫຼັກ)</strong> ຫຼື{' '}
                          <strong>Install app (ຕິດຕັ້ງແອບ)</strong>.
                        </p>
                        {isAndroid && chromeIntentUrl && (
                          <a
                            href={chromeIntentUrl}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B4D45] hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>ລອງເປີດໃນ Google Chrome</span>
                          </a>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenPublicWebsite}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#0D6B60]" />
            <span>ເບິ່ງໜ້າເວັບສາທາລະນະ ({hotelName})</span>
          </button>
        </div>

        <div className="px-6 py-3 bg-[#F7F9F8] border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <Building2 className="w-3.5 h-3.5 text-[#0B4D45]" />
            {hotelName}
          </span>
          <span>Mobile App Ready</span>
        </div>
      </div>
    </div>
  );
}
