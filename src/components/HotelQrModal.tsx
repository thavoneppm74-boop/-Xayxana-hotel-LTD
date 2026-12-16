import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  QrCode,
} from 'lucide-react';
import firebaseAppletConfig from '../../firebase-applet-config.json';
import { DraggableModal } from './DraggableModal';

interface HotelQrModalProps {
  open: boolean;
  onClose: () => void;
  hotelName?: string;
}

export function HotelQrModal({
  open,
  onClose,
  hotelName = 'Xayxana Hotel LTD',
}: HotelQrModalProps) {
  const projectId = (firebaseAppletConfig.projectId || 'xayxana-hotel-sonelay-ltd').trim();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeUrl = useMemo(() => {
    const currentOrigin =
      typeof window !== 'undefined' ? window.location.origin.replace(/\/+$/, '') : '';
    const isLocalHost =
      !currentOrigin || currentOrigin.includes('localhost') || currentOrigin.includes('127.0.0.1');
    return !isLocalHost && currentOrigin ? currentOrigin : `https://${projectId}.web.app`;
  }, [projectId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setQrError(null);

    QRCode.toDataURL(activeUrl, {
      width: 560,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setQrError(err instanceof Error ? err.message : 'ບໍ່ສາມາດສ້າງ QR Code ໄດ້');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, activeUrl]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = activeUrl;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      } catch {
        // ignore
      }
    }
  }

  return (
    <DraggableModal
      open={open}
      onClose={onClose}
      title={`QR Code & ລິ້ງເວັບໄຊ — ${hotelName}`}
      subtitle="ສະແກນ QR ຫຼື ຄັດລອກລິ້ງນີ້ ເພື່ອເຂົ້າໜ້າເວັບອອນລາຍ ແລະ ເຂົ້າສູ່ລະບົບ"
      icon={<QrCode className="w-5 h-5 text-teal-700" />}
      maxWidthClass="max-w-md"
      headerClassName="bg-gradient-to-r from-teal-50 via-white to-emerald-50"
    >
      <div className="p-5 sm:p-6 space-y-4">
        {/* Single Scannable QR Preview Card */}
        <div className="rounded-2xl border-2 border-teal-200 bg-gradient-to-b from-teal-50/40 via-white to-emerald-50/30 p-5 flex flex-col items-center text-center space-y-3">
          <div className="flex items-center gap-2">
            <img
              src="/pwa-192x192.png?v=4"
              alt={hotelName}
              className="w-6 h-6 rounded-md object-cover border border-teal-200"
            />
            <div className="text-xs font-bold text-teal-900 tracking-wide uppercase">
              {hotelName}
            </div>
          </div>

          {qrError ? (
            <div className="w-52 h-52 flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-700 p-4">
              {qrError}
            </div>
          ) : qrDataUrl ? (
            <div className="p-3 bg-white rounded-2xl border border-stone-200 shadow-sm">
              <img
                src={qrDataUrl}
                alt={`QR Code ${hotelName}`}
                className="w-52 h-52 sm:w-56 sm:h-56 object-contain"
              />
            </div>
          ) : (
            <div className="w-52 h-52 flex items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-xs text-slate-500">
              ກຳລັງສ້າງ QR Code...
            </div>
          )}
        </div>

        {/* Single URL Box + Copy */}
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
            <Globe className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <span>ລິ້ງດຽວສຳລັບທຸກຄົນ:</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={activeUrl}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="ລິ້ງໜ້າເວັບໂຮງແຮມ"
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-stone-300 rounded-lg text-slate-900 select-all"
            />
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>ຄັດລອກແລ້ວ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>ຄັດລອກ</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <a
            href={activeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-slate-800 text-xs font-semibold hover:bg-stone-50"
          >
            <ExternalLink className="w-3.5 h-3.5 text-teal-700" />
            <span>ເປີດລິ້ງໃນແທັບໃໝ່</span>
          </a>

          {qrDataUrl ? (
            <a
              href={qrDataUrl}
              download="Xayxana-Hotel-LTD-QR.png"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 text-white text-xs font-semibold hover:from-teal-800 hover:to-emerald-800"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ດາວໂຫຼດຮູບ QR</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-200 text-slate-500 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ດາວໂຫຼດຮູບ QR</span>
            </button>
          )}
        </div>
      </div>
    </DraggableModal>
  );
}
