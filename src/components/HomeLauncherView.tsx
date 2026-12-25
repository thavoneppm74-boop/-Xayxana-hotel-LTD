import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  LogOut,
  Monitor,
  ShoppingBag,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { RoomStoriesStrip } from './RoomStoriesStrip';
import { DraggableModal } from './DraggableModal';
import { FormattedNumberInput } from './FormattedNumberInput';
import {
  PAYMENT_METHOD_LABELS,
  formatMoney,
  getBookingCheckedOutDateISO,
  getTodayISO,
  type Booking,
  type CurrencyCode,
  type HotelBuilding,
  type HotelOperation,
  type NavTab,
  type OnlineBooking,
  type PaymentMethod,
  type Room,
} from '../types/hotel';
import {
  settleBookingDebtPayment,
  updateHotelOperationWithSync,
} from '../lib/hotelService';

export interface LauncherNavItem {
  key: NavTab;
  label: string;
  icon: LucideIcon;
}

export interface UnsavedDraftInfo {
  tab: NavTab;
  label: string;
}

type LauncherDebtEntry =
  | {
      source: 'booking';
      id: string;
      title: string;
      subtitle: string;
      dueDate: string;
      balance: number;
      booking: Booking;
    }
  | {
      source: 'minimart';
      id: string;
      title: string;
      subtitle: string;
      dueDate: string;
      balance: number;
      operation: HotelOperation;
    };

interface HomeLauncherViewProps {
  hotelName: string;
  userName: string;
  userEmail: string;
  userRoleLabel: string;
  userPhotoUrl?: string | null;
  currency: CurrencyCode;
  bookings: Booking[];
  operations?: HotelOperation[];
  rooms: Room[];
  onlineBookings: OnlineBooking[];
  uid: string;
  staffUids: string[];
  storyRooms?: Room[];
  pendingOnlineRoomMap?: Map<string, OnlineBooking>;
  bookingsByIdMap?: Map<string, Booking>;
  canOpenRooms?: boolean;
  navItems: LauncherNavItem[];
  pendingOnlineCount: number;
  pendingOnlineMeetingsCount: number;
  totalAlertBadgeCount: number;
  unsavedDraft: UnsavedDraftInfo | null;
  buildings: HotelBuilding[];
  activeBuildingId: string;
  lockedBuildingId: string | null;
  onSelectBuilding?: (buildingId: string) => void;
  isLicenseLocked: boolean;
  onSelectNavItem: (tab: NavTab) => void;
  onResumeDraft: () => void;
  onDismissDraft: () => void;
  onSelectRoom: (roomId?: string, roomNumber?: string, floorId?: string) => void;
  onOpenLedger?: () => void;
  onOpenCustomerBillingHub: () => void;
  onOpenPublicWebsite: () => void;
  onSignOut: () => void;
  onOpenHotelProfile: () => void;
}

const TILE_THEME_BY_TAB: Record<
  NavTab,
  { card: string; icon: string; badge: string }
> = {
  dashboard: {
    card: 'bg-[#15803D] hover:bg-[#166534] text-white border-emerald-200/35',
    icon: 'text-white',
    badge: 'bg-amber-400 text-slate-950',
  },
  floors: {
    card: 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border-blue-200/35',
    icon: 'text-white',
    badge: 'bg-amber-400 text-slate-950',
  },
  bookings: {
    card: 'bg-[#0F766E] hover:bg-[#115E59] text-white border-teal-200/35',
    icon: 'text-white',
    badge: 'bg-rose-500 text-white',
  },
  dining: {
    card: 'bg-[#C2410C] hover:bg-[#9A3412] text-white border-orange-200/35',
    icon: 'text-amber-100',
    badge: 'bg-amber-300 text-slate-950',
  },
  meetings: {
    card: 'bg-[#0284C7] hover:bg-[#0369A1] text-white border-sky-200/35',
    icon: 'text-white',
    badge: 'bg-rose-600 text-white',
  },
  maintenance: {
    card: 'bg-[#0E7490] hover:bg-[#155E75] text-white border-cyan-200/35',
    icon: 'text-white',
    badge: 'bg-amber-400 text-slate-950',
  },
  online: {
    card: 'bg-[#7E22CE] hover:bg-[#6B21A8] text-white border-violet-200/35',
    icon: 'text-violet-100',
    badge: 'bg-amber-400 text-slate-950',
  },
  ledger: {
    card: 'bg-[#D97706] hover:bg-[#B45309] text-white border-amber-200/40',
    icon: 'text-white',
    badge: 'bg-slate-900 text-white',
  },
  room_types: {
    card: 'bg-[#BE123C] hover:bg-[#9F1239] text-white border-rose-200/35',
    icon: 'text-white',
    badge: 'bg-white text-rose-700',
  },
  analytics: {
    card: 'bg-[#3730A3] hover:bg-[#312E81] text-white border-indigo-200/35',
    icon: 'text-sky-200',
    badge: 'bg-amber-400 text-slate-950',
  },
  settings: {
    card: 'bg-[#334155] hover:bg-[#1E293B] text-white border-slate-300/35',
    icon: 'text-slate-100',
    badge: 'bg-teal-500 text-white',
  },
};

export function HomeLauncherView({
  hotelName,
  userName,
  userEmail,
  userRoleLabel,
  userPhotoUrl,
  currency,
  bookings,
  operations = [],
  rooms,
  onlineBookings,
  uid,
  staffUids,
  storyRooms = [],
  pendingOnlineRoomMap,
  bookingsByIdMap,
  canOpenRooms = true,
  navItems,
  pendingOnlineCount,
  pendingOnlineMeetingsCount,
  totalAlertBadgeCount,
  unsavedDraft,
  buildings,
  activeBuildingId,
  lockedBuildingId,
  onSelectBuilding,
  isLicenseLocked,
  onSelectNavItem,
  onResumeDraft,
  onDismissDraft,
  onSelectRoom,
  onOpenLedger,
  onOpenCustomerBillingHub,
  onOpenPublicWebsite,
  onSignOut,
  onOpenHotelProfile,
}: HomeLauncherViewProps) {
  const today = getTodayISO();
  const [debtScopeTab, setDebtScopeTab] = useState<'today' | 'history'>('today');
  const [activeDebtEntry, setActiveDebtEntry] = useState<LauncherDebtEntry | null>(null);
  const [debtPayAmount, setDebtPayAmount] = useState(0);
  const [debtPayMethod, setDebtPayMethod] = useState<PaymentMethod>('cash');
  const [debtPayNote, setDebtPayNote] = useState('');
  const [settlingDebt, setSettlingDebt] = useState(false);
  const [debtError, setDebtError] = useState<string | null>(null);

  // Block 1: ONLY today's checked-out rooms & total paid amount on check-out day
  const checkoutPaidSummary = useMemo(() => {
    const checkedOutToday = bookings
      .filter((b) => b.status === 'checked_out' && getBookingCheckedOutDateISO(b) === today)
      .sort((a, b) =>
        a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })
      );
    const paidRoomsToday = checkedOutToday.filter((b) => (b.paidAmount || 0) > 0);
    const totalPaidToday = checkedOutToday.reduce(
      (sum, b) => sum + Math.max(0, b.paidAmount || 0),
      0
    );
    return {
      items: checkedOutToday,
      checkedOutCount: checkedOutToday.length,
      paidRoomsCount: paidRoomsToday.length,
      totalPaid: totalPaidToday,
    };
  }, [bookings, today]);

  // Block 2: Today's unpaid / debt entries vs Past-day unpaid history (Room + Minimart debts)
  const debtSummary = useMemo(() => {
    const allEntries: LauncherDebtEntry[] = [];

    for (const b of bookings) {
      if (b.status === 'cancelled') continue;
      const balance = Math.max(0, (b.totalAmount || 0) - (b.paidAmount || 0));
      if (balance <= 0) continue;
      const dueDate =
        b.status === 'checked_out'
          ? getBookingCheckedOutDateISO(b) || b.checkOutDate
          : b.checkOutDate;
      allEntries.push({
        source: 'booking',
        id: `bk_${b.id}`,
        title: `ຫ້ອງ ${b.roomNumber} · ${b.guestName}`,
        subtitle:
          b.status === 'checked_out'
            ? `ເຊັກເອົາແລ້ວ (${dueDate})`
            : `ກຳນົດອອກ ${b.checkOutDate}`,
        dueDate,
        balance,
        booking: b,
      });
    }

    for (const op of operations) {
      if (op.kind !== 'minimart_debt' || op.status === 'cancelled') continue;
      const balance = Math.max(0, (op.amount || 0) - (op.paidAmount || 0));
      if (balance <= 0) continue;
      allEntries.push({
        source: 'minimart',
        id: `op_${op.id}`,
        title: `ມິນິມາກ · ${op.customerOrAssignee || 'ລູກຄ້າ'}`,
        subtitle:
          op.locationOrRoom && op.locationOrRoom !== 'ພາຍນອກ'
            ? `ຫ້ອງ ${op.locationOrRoom} · ${op.date}`
            : op.date,
        dueDate: op.date,
        balance,
        operation: op,
      });
    }

    const todayList = allEntries
      .filter((e) => e.dueDate === today)
      .sort((a, b) => b.balance - a.balance);
    const historyList = allEntries
      .filter((e) => e.dueDate < today)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate) || b.balance - a.balance);

    return {
      todayList,
      historyList,
      todayTotal: todayList.reduce((sum, item) => sum + item.balance, 0),
      historyTotal: historyList.reduce((sum, item) => sum + item.balance, 0),
    };
  }, [bookings, operations, today]);

  const openDebtModal = (entry: LauncherDebtEntry) => {
    setDebtError(null);
    setActiveDebtEntry(entry);
    setDebtPayAmount(entry.balance);
    setDebtPayMethod('cash');
    setDebtPayNote('');
  };

  const handleConfirmSettleDebt = async () => {
    if (!activeDebtEntry || debtPayAmount <= 0) return;
    setSettlingDebt(true);
    setDebtError(null);
    try {
      const safePay = Math.min(debtPayAmount, activeDebtEntry.balance);
      if (activeDebtEntry.source === 'booking') {
        await settleBookingDebtPayment({
          booking: activeDebtEntry.booking,
          paymentAmount: safePay,
          paymentMethod: debtPayMethod,
          note: debtPayNote,
          uid,
          userName,
          staffUids,
        });
      } else {
        const nextPaid = activeDebtEntry.operation.paidAmount + safePay;
        const isFullyPaid = nextPaid >= activeDebtEntry.operation.amount;
        await updateHotelOperationWithSync(
          activeDebtEntry.operation,
          {
            addPaymentDelta: safePay,
            paymentMethod: debtPayMethod,
            status: isFullyPaid ? 'completed' : activeDebtEntry.operation.status,
            notes: debtPayNote.trim()
              ? `${activeDebtEntry.operation.notes ? `${activeDebtEntry.operation.notes} | ` : ''}ຊຳລະ: ${debtPayNote.trim()}`
              : activeDebtEntry.operation.notes,
          },
          { uid, userName, staffUids }
        );
      }
      setActiveDebtEntry(null);
    } catch (err) {
      setDebtError(err instanceof Error ? err.message : 'ບໍ່ສາມາດບັນທຶກການຊຳລະໜີ້ໄດ້');
    } finally {
      setSettlingDebt(false);
    }
  };

  // Block 3 (Bottom-left): Reserved & currently checking-in / checked-in bookings
  const reservedAndCheckInList = useMemo(() => {
    const pendingOnline = onlineBookings
      .filter((ob) => ob.status === 'pending')
      .map((ob) => ({
        id: `online_${ob.id}`,
        roomId: ob.roomId,
        roomNumber: ob.roomNumber,
        floorId: undefined as string | undefined,
        guestName: ob.guestName,
        checkInDate: ob.checkInDate,
        checkOutDate: ob.checkOutDate,
        badge: 'ລໍຢືນຢັນ',
        badgeClass: 'bg-fuchsia-500/25 text-fuchsia-200 border border-fuchsia-400/40',
        priority: 0,
      }));

    const activeBookings = bookings
      .filter((b) => b.status === 'confirmed' || b.status === 'checked_in')
      .map((b) => ({
        id: b.id,
        roomId: b.roomId,
        roomNumber: b.roomNumber,
        floorId: b.floorId,
        guestName: b.guestName,
        checkInDate: b.checkInDate,
        checkOutDate: b.checkOutDate,
        badge: b.status === 'checked_in' ? 'ກຳລັງເຊັກອິນ/ພັກ' : 'ຈອງແລ້ວ',
        badgeClass:
          b.status === 'checked_in'
            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
            : 'bg-amber-500/25 text-amber-200 border border-amber-400/40',
        priority: b.status === 'checked_in' ? 1 : 2,
      }));

    return [...pendingOnline, ...activeBookings].sort(
      (a, b) =>
        a.priority - b.priority ||
        a.checkInDate.localeCompare(b.checkInDate) ||
        a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })
    );
  }, [bookings, onlineBookings]);

  // Block 4 (Bottom-right): Occupied & Ready-to-Checkout rooms with distinct room colors
  const roomsAndCheckoutList = useMemo(() => {
    const bookingById = new Map(bookings.map((b) => [b.id, b]));
    const activeBookingByRoomId = new Map<string, Booking>();
    for (const b of bookings) {
      if (b.status === 'checked_in' || b.status === 'confirmed') {
        const existing = activeBookingByRoomId.get(b.roomId);
        if (!existing || b.status === 'checked_in') {
          activeBookingByRoomId.set(b.roomId, b);
        }
      }
    }

    const mapped = rooms.map((room) => {
      const bk =
        (room.currentBookingId ? bookingById.get(room.currentBookingId) : undefined) ??
        activeBookingByRoomId.get(room.id);
      const isDueCheckout = Boolean(bk && bk.status === 'checked_in' && bk.checkOutDate <= today);
      const isOccupied = room.status === 'occupied' && !isDueCheckout;

      let statusLabel = 'ຫວ່າງ';
      let badgeClass = 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40';
      let rowClass =
        'bg-emerald-950/35 hover:bg-emerald-900/45 border-emerald-400/25';
      let roomPillClass = 'bg-emerald-600 text-white';
      let priority = 5;

      if (isDueCheckout) {
        statusLabel = 'ກຽມເຊັກອອກ';
        badgeClass = 'bg-rose-500/35 text-rose-100 border border-rose-300/60';
        rowClass = 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/55';
        roomPillClass = 'bg-rose-600 text-white';
        priority = 0;
      } else if (isOccupied) {
        statusLabel = 'ມີແຂກພັກ';
        badgeClass = 'bg-sky-500/30 text-sky-100 border border-sky-300/50';
        rowClass = 'bg-sky-500/18 hover:bg-sky-500/28 border-sky-400/45';
        roomPillClass = 'bg-sky-600 text-white';
        priority = 1;
      } else if (room.status === 'reserved') {
        statusLabel = 'ຈອງແລ້ວ';
        badgeClass = 'bg-amber-500/25 text-amber-100 border border-amber-300/45';
        rowClass = 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40';
        roomPillClass = 'bg-amber-500 text-slate-950';
        priority = 2;
      } else if (room.status === 'cleaning') {
        statusLabel = 'ອະນາໄມ';
        badgeClass = 'bg-violet-500/25 text-violet-100 border border-violet-300/45';
        rowClass = 'bg-violet-500/15 hover:bg-violet-500/25 border-violet-400/40';
        roomPillClass = 'bg-violet-600 text-white';
        priority = 3;
      } else if (room.status === 'maintenance') {
        statusLabel = 'ສ້ອມແປງ';
        badgeClass = 'bg-orange-500/25 text-orange-100 border border-orange-300/45';
        rowClass = 'bg-orange-500/15 hover:bg-orange-500/25 border-orange-400/40';
        roomPillClass = 'bg-orange-600 text-white';
        priority = 4;
      }

      return {
        room,
        booking: bk,
        isDueCheckout,
        isOccupied,
        statusLabel,
        badgeClass,
        rowClass,
        roomPillClass,
        priority,
      };
    });

    return mapped.sort(
      (a, b) =>
        a.priority - b.priority ||
        a.room.floorNumber - b.room.floorNumber ||
        a.room.roomNumber.localeCompare(b.room.roomNumber, undefined, { numeric: true })
    );
  }, [rooms, bookings, today]);

  const readyCheckoutCount = useMemo(
    () => roomsAndCheckoutList.filter((item) => item.isDueCheckout).length,
    [roomsAndCheckoutList]
  );

  const occupiedRoomsCount = useMemo(
    () => roomsAndCheckoutList.filter((item) => item.isOccupied).length,
    [roomsAndCheckoutList]
  );

  const lockedBuildingObj = useMemo(
    () => buildings.find((b) => b.id === activeBuildingId) ?? null,
    [buildings, activeBuildingId]
  );

  return (
    <div className="min-h-[100dvh] md:h-[100dvh] md:overflow-hidden w-full bg-gradient-to-br from-[#23534D] via-[#2C5F66] to-[#1D3545] text-white flex flex-col">
      {/* Top Bar: Hotel Logo + Title on Top-Left; Controls + Sign Out + User Photo & Gmail on Top-Right */}
      <header className="shrink-0 w-full bg-[#d19681] backdrop-blur-md border-b border-white/20 px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          {/* Top-Left: Hotel Logo & Title */}
          <button
            type="button"
            onClick={onOpenHotelProfile}
            className="group flex items-center gap-3 text-left rounded-2xl px-2 py-1 -ml-2 hover:bg-white/10 transition-colors cursor-pointer"
            title="ກົດເພື່ອເບິ່ງຂໍ້ມູນໂຮງແຮມ"
          >
            <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-xl bg-[#1F9B8D] ring-2 ring-white/80 shadow-lg overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
              <img
                src="/pwa-192x192.png?v=4"
                alt={hotelName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                  {hotelName}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 border border-white/20 text-[11px] font-semibold text-amber-200">
                  <Sparkles className="w-3 h-3" />
                  ໜ້າຫຼັກລະບົບ
                </span>
              </div>
              <div className="text-xs text-white/85 truncate mt-0.5">{userRoleLabel}</div>
            </div>
          </button>

          {/* Top-Right: Building Switcher, Idle Timer, Alerts, Sign Out, then User Photo & Gmail */}
          <div className="flex flex-wrap items-center gap-2">
            {lockedBuildingId ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/30 border border-white/20 text-xs font-semibold text-white">
                <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  {lockedBuildingObj
                    ? `${lockedBuildingObj.name}${lockedBuildingObj.counterLabel ? ` (${lockedBuildingObj.counterLabel})` : ''}`
                    : lockedBuildingId}
                </span>
              </div>
            ) : (
              buildings.length > 1 &&
              onSelectBuilding && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/20 text-xs font-semibold text-white">
                  <Building2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <select
                    value={activeBuildingId}
                    onChange={(e) => onSelectBuilding(e.target.value)}
                    aria-label="ເລືອກອາຄານ"
                    className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer pr-1"
                  >
                    <option value="all" className="text-slate-900">
                      ລວມທຸກຫຼັງ ({buildings.length})
                    </option>
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id} className="text-slate-900">
                        {b.name} ({b.counterLabel || b.code})
                      </option>
                    ))}
                  </select>
                </div>
              )
            )}

            {totalAlertBadgeCount > 0 && (
              <button
                type="button"
                onClick={() => onSelectNavItem('bookings')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md border border-rose-300/40 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="tabular-nums">{totalAlertBadgeCount} ແຈ້ງເຕືອນ</span>
              </button>
            )}

            <button
              type="button"
              data-license-allow="true"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/35 hover:bg-black/50 border border-white/25 text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>ອອກລະບົບ</span>
            </button>

            {/* User Photo & Gmail placed right behind/after Sign Out button */}
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-black/30 border border-white/20 max-w-[230px]">
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-white/80 shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#1F9B8D] text-white border border-white/70 flex items-center justify-center text-xs font-bold shrink-0">
                  {userName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 leading-tight">
                <div className="text-[11px] font-bold text-white truncate">{userName}</div>
                <div className="text-[10px] text-amber-200/95 truncate font-mono">
                  {userEmail || '-'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Circular Room Activity Strip (Left to Right, directly below Logo Header) */}
      {canOpenRooms && storyRooms.length > 0 && pendingOnlineRoomMap && bookingsByIdMap && (
        <RoomStoriesStrip
          storyRooms={storyRooms}
          pendingOnlineRoomMap={pendingOnlineRoomMap}
          bookingsByIdMap={bookingsByIdMap}
          today={today}
          onSelectRoom={onSelectRoom}
          containerClassName="shrink-0 w-full bg-white/95 backdrop-blur-md border-b border-white/25 px-4 sm:px-6 lg:px-8 py-1.5 shadow-xs"
        />
      )}

      {/* Main Content Container */}
      <div className="flex-1 min-h-0 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 lg:py-4 flex flex-col gap-3 bg-[#d19681]">
        {/* Unsaved Form / Screen-Saver Resume Banner — ONLY shown when there is an active unfinished form */}
        {unsavedDraft && (
          <div className="shrink-0 rounded-2xl bg-amber-50 text-slate-900 border-2 border-amber-300 shadow-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">
                  ກັບໄປໜ້າທຳມະດາ · ຍັງບັນທຶກບໍ່ແລ້ວ ({unsavedDraft.label})
                </div>
                <div className="text-xs text-slate-700 mt-0.5">
                  ຂໍ້ມູນທີ່ທ່ານປ້ອນຄ້າງໄວ້ຍັງຖືກເກັບຮັກສາໄວ້ຄືເກົ່າ — ກົດປຸ່ມດ້ານຂວາເພື່ອກັບໄປປ້ອນຕໍ່ໃຫ້ສຳເລັດ
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onResumeDraft}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B4D45] hover:bg-[#083B35] text-white text-xs sm:text-sm font-bold shadow-md cursor-pointer"
              >
                <span>ກັບໄປໜ້າທຳມະດາ (ຍັງບັນທຶກບໍ່ແລ້ວ)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onDismissDraft}
                title="ປິດການແຈ້ງເຕືອນນີ້"
                aria-label="ປິດການແຈ້ງເຕືອນ"
                className="p-2 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* 2-Column Split Layout: Auto-fits viewport height on laptop/PC so nothing overflows below the fold */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 xl:gap-10 items-stretch">
          {/* LEFT COLUMN (5 cols on md+): 4 Dark High-Contrast Summary Blocks */}
          <div className="md:col-span-5 flex flex-col gap-2.5 lg:gap-3 min-h-0 h-full">
            {/* Dark Block 1 (Top Wide): Height matched to 1 menu block; Left = Room List, Right = Counts above Checkout Paid Total */}
            <div className="shrink-0 min-h-[116px] md:h-[118px] lg:h-[130px] xl:h-[142px] rounded-2xl bg-[#463a38] border border-white/15 shadow-xl px-3 py-2 lg:px-3.5 lg:py-2.5 flex flex-col overflow-hidden">
              <div className="shrink-0 flex items-center justify-between gap-2 pb-1 border-b border-white/10">
                <span className="text-xs font-bold text-amber-300 tracking-wide truncate">
                  ຫ້ອງທີ່ອອກແລ້ວ &amp; ສຳລະແລ້ວ (ມື້ນີ້)
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-mono font-semibold text-white/80">
                    {today}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectNavItem('bookings')}
                    className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white/85 cursor-pointer"
                    title="ໄປໜ້າການຈອງ & ເຊັກເອົາທັງໝົດ"
                  >
                    ທັງໝົດ
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 flex items-stretch gap-2.5 pt-1.5">
                {/* Left Side: Scrollable Checked-Out & Paid Room List */}
                <div className="flex-1 min-w-0 flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 max-h-24 md:max-h-none overflow-y-auto no-scrollbar overscroll-contain space-y-1">
                    {checkoutPaidSummary.items.length === 0 ? (
                      <div className="py-2 text-xs text-white/60">
                        ຍັງບໍ່ມີຫ້ອງທີ່ອອກ &amp; ສຳລະມື້ນີ້
                      </div>
                    ) : (
                      checkoutPaidSummary.items.map((bk) => {
                        const paidAmt = Math.max(0, bk.paidAmount || 0);
                        const unpaidAmt = Math.max(0, (bk.totalAmount || 0) - paidAmt);
                        return (
                          <button
                            key={bk.id}
                            type="button"
                            onClick={() => onSelectRoom(bk.roomId, bk.roomNumber, bk.floorId)}
                            className="w-full text-left px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-mono font-bold text-sky-300">
                                ຫ້ອງ {bk.roomNumber}
                              </span>{' '}
                              <span className="text-white/80">· {bk.guestName}</span>
                            </div>
                            <div className="shrink-0 flex items-center gap-1.5 tabular-nums">
                              <span className="font-mono font-bold text-emerald-300">
                                {formatMoney(paidAmt, currency)}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                  unpaidAmt <= 0
                                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                                    : 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                                }`}
                              >
                                {unpaidAmt <= 0 ? 'ຈ່າຍຄົບ' : 'ຄ້າງ'}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right Side: Room Counts (Out & Paid) ABOVE Checkout Paid Total */}
                <button
                  type="button"
                  onClick={() => onSelectNavItem('bookings')}
                  className="shrink-0 flex flex-col justify-between items-end pl-2.5 border-l border-white/10 text-right hover:bg-white/5 rounded-r-xl pr-1 transition-colors cursor-pointer"
                  title="ກົດເພື່ອເປີດໜ້າການຈອງ"
                >
                  <div className="flex items-center gap-2.5 tabular-nums">
                    <div>
                      <span className="text-[10px] text-white/65">ອອກມື້ນີ້ </span>
                      <span className="text-xs font-bold text-white">
                        {checkoutPaidSummary.checkedOutCount} ຫ້ອງ
                      </span>
                    </div>
                    <div className="pl-2 border-l border-white/15">
                      <span className="text-[10px] text-white/65">ຈ່າຍມື້ນີ້ </span>
                      <span className="text-xs font-bold text-sky-300">
                        {checkoutPaidSummary.paidRoomsCount} ຫ້ອງ
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-white/70 leading-tight">
                      ຍອດຈ່າຍມື້ເຊັກເອົາ
                    </div>
                    <div className="text-sm sm:text-base font-bold tabular-nums text-emerald-300 leading-tight whitespace-nowrap">
                      {formatMoney(checkoutPaidSummary.totalPaid, currency)}
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Dark Block 2 (Second Wide): Height matched to 1 menu block; Left = Debt List, Right = Counts above Debt Total */}
            <div className="shrink-0 min-h-[116px] md:h-[118px] lg:h-[130px] xl:h-[142px] rounded-2xl bg-[#463a38] border border-white/15 shadow-xl px-3 py-2 lg:px-3.5 lg:py-2.5 flex flex-col overflow-hidden">
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 pb-1 border-b border-white/10">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-rose-300">ຕິດໜີ້</span>
                  <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setDebtScopeTab('today')}
                      className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                        debtScopeTab === 'today'
                          ? 'bg-rose-600 text-white'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      ມື້ນີ້ ({debtSummary.todayList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDebtScopeTab('history')}
                      className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                        debtScopeTab === 'history'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      ປະຫວັດ ({debtSummary.historyList.length})
                    </button>
                  </div>
                </div>
                {onOpenLedger && (
                  <button
                    type="button"
                    onClick={onOpenLedger}
                    className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white/85 cursor-pointer"
                    title="ໄປໜ້າບັນຊີຕິດໜີ້ທັງໝົດ"
                  >
                    ບັນຊີ
                  </button>
                )}
              </div>

              {(() => {
                const visibleDebts =
                  debtScopeTab === 'today' ? debtSummary.todayList : debtSummary.historyList;
                const visibleTotal =
                  debtScopeTab === 'today' ? debtSummary.todayTotal : debtSummary.historyTotal;
                const roomDebtCount = visibleDebts.filter((d) => d.source === 'booking').length;
                const minimartDebtCount = visibleDebts.filter((d) => d.source === 'minimart').length;

                return (
                  <div className="flex-1 min-h-0 flex items-stretch gap-2.5 pt-1.5">
                    {/* Left Side: Scrollable Debt List */}
                    <div className="flex-1 min-w-0 flex flex-col min-h-0">
                      <div className="flex-1 min-h-0 max-h-24 md:max-h-none overflow-y-auto no-scrollbar overscroll-contain space-y-1">
                        {visibleDebts.length === 0 ? (
                          <div className="py-2 text-xs text-white/60">
                            {debtScopeTab === 'today'
                              ? 'ບໍ່ມີລາຍການຕິດໜີ້ໃນມື້ນີ້'
                              : 'ບໍ່ມີປະຫວັດຕິດໜີ້ຄ້າງຈາກມື້ກ່ອນ'}
                          </div>
                        ) : (
                          visibleDebts.map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => openDebtModal(entry)}
                              className="w-full text-left px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                            >
                              <div className="min-w-0 flex items-center gap-1.5">
                                {entry.source === 'minimart' && (
                                  <ShoppingBag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                )}
                                <div className="min-w-0 truncate">
                                  <span className="font-bold text-amber-300">{entry.title}</span>{' '}
                                  <span className="text-[11px] text-white/65">
                                    · {entry.subtitle}
                                  </span>
                                </div>
                              </div>
                              <span className="font-mono font-bold text-rose-300 shrink-0 tabular-nums">
                                {formatMoney(entry.balance, currency)}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Right Side: Debt Counts ABOVE Debt Total */}
                    <div className="shrink-0 flex flex-col justify-between items-end pl-2.5 border-l border-white/10 text-right pr-1">
                      <div className="flex items-center gap-2.5 tabular-nums">
                        <div>
                          <span className="text-[10px] text-white/65">ຫ້ອງຕິດໜີ້ </span>
                          <span className="text-xs font-bold text-rose-300">
                            {roomDebtCount} ຫ້ອງ
                          </span>
                        </div>
                        <div className="pl-2 border-l border-white/15">
                          <span className="text-[10px] text-white/65">
                            {minimartDebtCount > 0 ? 'ມິນິມາກ ' : 'ລວມ '}
                          </span>
                          <span className="text-xs font-bold text-amber-200">
                            {minimartDebtCount > 0
                              ? `${minimartDebtCount} ບິນ`
                              : `${visibleDebts.length} ລາຍການ`}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-white/70 leading-tight">
                          {debtScopeTab === 'today' ? 'ຍອດຕິດໜີ້ມື້ນີ້' : 'ຍອດຕິດໜີ້ປະຫວັດ'}
                        </div>
                        <div className="text-sm sm:text-base font-bold tabular-nums text-amber-300 leading-tight whitespace-nowrap">
                          {formatMoney(visibleTotal, currency)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Dark Blocks 3 & 4 (Bottom 2-Column Split) — Expanded to fill all remaining height */}
            <div className="flex-1 min-h-[180px] grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:gap-3 overflow-hidden">
              {/* Bottom Block 1 (Left): Reserved & Checking-in / Checked-in Rooms */}
              <div className="min-h-0 h-full rounded-2xl bg-[#1A1312]/95 border border-white/15 shadow-xl p-3 lg:p-3.5 flex flex-col overflow-hidden">
                <div className="shrink-0 flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <span className="text-xs font-bold text-emerald-300 truncate">
                    ຫ້ອງຈອງ &amp; ກຳລັງເຊັກອິນ
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-bold tabular-nums text-white shrink-0">
                    {reservedAndCheckInList.length}
                  </span>
                </div>
                <div className="mt-2 flex-1 min-h-0 h-56 md:h-auto overflow-y-auto no-scrollbar overscroll-contain space-y-1.5">
                  {reservedAndCheckInList.length === 0 ? (
                    <div className="py-10 text-center text-xs text-white/60">
                      ຍັງບໍ່ມີລາຍການຈອງ ຫຼື ເຊັກອິນ
                    </div>
                  ) : (
                    reservedAndCheckInList.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          onSelectRoom(item.roomId, item.roomNumber, item.floorId)
                        }
                        className="w-full text-left px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 transition-colors cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono text-xs font-bold text-white">
                            ຫ້ອງ {item.roomNumber}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${item.badgeClass}`}
                          >
                            {item.badge}
                          </span>
                        </div>
                        <div className="text-[11px] text-white/85 truncate">{item.guestName}</div>
                        <div className="text-[10px] font-mono text-white/55">
                          {item.checkInDate} → {item.checkOutDate}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Bottom Block 2 (Right): Occupied & Ready-to-Checkout with split counts & distinct room colors */}
              <div className="min-h-0 h-full rounded-2xl bg-[#1A1312]/95 border border-white/15 shadow-xl p-3 lg:p-3.5 flex flex-col overflow-hidden">
                <div className="shrink-0 flex flex-col gap-1.5 pb-2 border-b border-white/10">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-amber-300 truncate">
                      ມີແຂກພັກ &amp; ກຽມເຊັກອອກ
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 tabular-nums text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded-md bg-sky-500/25 text-sky-200 border border-sky-400/40">
                      ມີແຂກພັກ: {occupiedRoomsCount}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-rose-500/30 text-rose-100 border border-rose-400/50">
                      ກຽມເຊັກອອກ: {readyCheckoutCount}
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex-1 min-h-0 h-56 md:h-auto overflow-y-auto no-scrollbar overscroll-contain space-y-1.5">
                  {roomsAndCheckoutList.length === 0 ? (
                    <div className="py-10 text-center text-xs text-white/60">
                      ຍັງບໍ່ມີຂໍ້ມູນຫ້ອງພັກ
                    </div>
                  ) : (
                    roomsAndCheckoutList.map(
                      ({ room, booking, statusLabel, badgeClass, rowClass, roomPillClass }) => (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => onSelectRoom(room.id, room.roomNumber, room.floorId)}
                          className={`w-full text-left px-2.5 py-2 rounded-xl border transition-colors cursor-pointer ${rowClass}`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`px-1.5 py-0.5 rounded-md font-mono text-[11px] font-bold shrink-0 ${roomPillClass}`}
                              >
                                {room.roomNumber}
                              </span>
                              <span className="text-[10px] font-mono text-white/65 shrink-0">
                                ຊ{room.floorNumber}
                              </span>
                            </div>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${badgeClass}`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                          {(booking?.guestName || room.currentGuestName) && (
                            <div className="text-[11px] text-white/90 truncate mt-1">
                              {booking?.guestName || room.currentGuestName}
                              {booking?.checkOutDate ? (
                                <span className="font-mono text-white/65">
                                  {' '}
                                  · ອອກ {booking.checkOutDate}
                                </span>
                              ) : null}
                            </div>
                          )}
                        </button>
                      )
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (7 cols on md+): 4-Column Grid of Menu Tiles + Bottom Customer Display & Online Website */}
          <div className="md:col-span-7 flex flex-col justify-between gap-3 min-h-0 h-full">
            <div className="flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-4 auto-rows-fr gap-2.5 lg:gap-3.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const theme = TILE_THEME_BY_TAB[item.key];
                const badgeCount =
                  item.key === 'bookings'
                    ? pendingOnlineCount
                    : item.key === 'meetings'
                    ? pendingOnlineMeetingsCount
                    : 0;
                const hasDraftHere = unsavedDraft?.tab === item.key;

                return (
                  <button
                    key={item.key}
                    type="button"
                    data-license-allow={item.key === 'settings' ? 'true' : undefined}
                    onClick={() => onSelectNavItem(item.key)}
                    className={`relative min-h-[76px] max-h-[180px] h-full rounded-2xl border p-2.5 lg:p-3.5 flex flex-col items-center justify-center text-center gap-1.5 lg:gap-2 shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 cursor-pointer ${
                      theme.card
                    } ${hasDraftHere ? 'ring-4 ring-amber-300' : ''} ${
                      isLicenseLocked && item.key !== 'settings' ? 'opacity-80' : ''
                    }`}
                  >
                    {badgeCount > 0 && (
                      <span
                        className={`absolute top-2 right-2 min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center shadow-sm ${theme.badge}`}
                      >
                        {badgeCount}
                      </span>
                    )}
                    {hasDraftHere && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-amber-300 text-slate-950 text-[10px] font-bold shadow-xs">
                        ຄ້າງຢູ່
                      </span>
                    )}
                    <Icon className={`w-7 h-7 lg:w-8 lg:h-8 xl:w-9 xl:h-9 shrink-0 ${theme.icon}`} strokeWidth={2} />
                    <span className="text-[11px] sm:text-xs xl:text-[13px] font-bold leading-snug">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compact Bottom Row aligned with the bottom edge of the left dark blocks */}
            <div className="shrink-0 flex flex-wrap items-center gap-3 mt-auto">
              <button
                type="button"
                onClick={onOpenCustomerBillingHub}
                className="inline-flex items-center gap-2.5 rounded-xl border border-teal-300/50 bg-[#0B4D45] hover:bg-[#083B35] text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <Monitor className="w-4 h-4 text-amber-300 shrink-0" />
                <span>ຈໍບິນລູກຄ້າ</span>
              </button>

              <button
                type="button"
                onClick={onOpenPublicWebsite}
                className="inline-flex items-center gap-2.5 rounded-xl border border-white/85 bg-white hover:bg-slate-50 text-slate-900 px-4 py-2.5 text-xs sm:text-sm font-bold shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#0B4D45] shrink-0" />
                <span>ໜ້າເວັບອອນລາຍ</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Debt Settlement Modal */}
      <DraggableModal
        open={Boolean(activeDebtEntry)}
        onClose={() => {
          if (!settlingDebt) setActiveDebtEntry(null);
        }}
        title={activeDebtEntry ? `ຮັບຊຳລະໜີ້ຄ້າງ · ${activeDebtEntry.title}` : 'ຮັບຊຳລະໜີ້ຄ້າງ'}
        subtitle={activeDebtEntry?.subtitle}
        icon={<CreditCard className="w-5 h-5 text-rose-600" />}
        maxWidthClass="max-w-md"
        zIndexClass="z-[75]"
      >
        {activeDebtEntry && (
          <div className="p-5 space-y-4 text-xs text-slate-900">
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-center justify-between">
              <span className="font-semibold text-rose-900">ຍອດຕິດໜີ້ຄົງເຫຼືອ:</span>
              <span className="text-base font-mono font-extrabold text-rose-700 tabular-nums">
                {formatMoney(activeDebtEntry.balance, currency)}
              </span>
            </div>

            {debtError && (
              <div className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-rose-800 font-semibold">
                {debtError}
              </div>
            )}

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-700">ຈຳນວນເງິນທີ່ຮັບຊຳລະ</label>
                <button
                  type="button"
                  onClick={() => setDebtPayAmount(activeDebtEntry.balance)}
                  className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                >
                  ຈ່າຍຄົບ ({formatMoney(activeDebtEntry.balance, currency)})
                </button>
              </div>
              <FormattedNumberInput
                value={debtPayAmount}
                onChange={setDebtPayAmount}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-sm font-bold text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">ຊ່ອງທາງຮັບເງິນ</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['cash', 'bank_transfer', 'card'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setDebtPayMethod(method)}
                    className={`px-2 py-2 rounded-xl border font-bold cursor-pointer ${
                      debtPayMethod === method
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {PAYMENT_METHOD_LABELS[method]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">ໝາຍເຫດ (ຖ້າມີ)</label>
              <input
                type="text"
                value={debtPayNote}
                onChange={(e) => setDebtPayNote(e.target.value)}
                placeholder="ເຊັ່ນ: ໂອນຊຳລະຄ່າຄ້າງແລ້ວ..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {activeDebtEntry.source === 'booking' &&
              activeDebtEntry.booking.status !== 'checked_out' ? (
                <button
                  type="button"
                  onClick={() => {
                    const bk = activeDebtEntry.booking;
                    setActiveDebtEntry(null);
                    onSelectRoom(bk.roomId, bk.roomNumber, bk.floorId);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                >
                  ເປີດຫ້ອງ {activeDebtEntry.booking.roomNumber}
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={settlingDebt}
                  onClick={() => setActiveDebtEntry(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  ຍົກເລີກ
                </button>
                <button
                  type="button"
                  disabled={settlingDebt || debtPayAmount <= 0}
                  onClick={() => void handleConfirmSettleDebt()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{settlingDebt ? 'ກຳລັງບັນທຶກ...' : 'ຢືນຢັນຮັບຊຳລະໜີ້'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </DraggableModal>
    </div>
  );
}
