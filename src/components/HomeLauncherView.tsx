import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Clock,
  Globe,
  Lock,
  LogOut,
  Monitor,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { RoomStoriesStrip } from './RoomStoriesStrip';
import {
  formatMoney,
  getTodayISO,
  type Booking,
  type CurrencyCode,
  type HotelBuilding,
  type NavTab,
  type OnlineBooking,
  type Room,
} from '../types/hotel';

export interface LauncherNavItem {
  key: NavTab;
  label: string;
  icon: LucideIcon;
}

export interface UnsavedDraftInfo {
  tab: NavTab;
  label: string;
}

interface HomeLauncherViewProps {
  hotelName: string;
  userName: string;
  userEmail: string;
  userRoleLabel: string;
  userPhotoUrl?: string | null;
  currency: CurrencyCode;
  bookings: Booking[];
  rooms: Room[];
  onlineBookings: OnlineBooking[];
  storyRooms?: Room[];
  pendingOnlineRoomMap?: Map<string, OnlineBooking>;
  bookingsByIdMap?: Map<string, Booking>;
  canOpenRooms?: boolean;
  navItems: LauncherNavItem[];
  pendingOnlineCount: number;
  pendingOnlineMeetingsCount: number;
  totalAlertBadgeCount: number;
  unsavedDraft: UnsavedDraftInfo | null;
  idleTimeoutSeconds: number;
  onChangeIdleTimeout: (seconds: number) => void;
  buildings: HotelBuilding[];
  activeBuildingId: string;
  lockedBuildingId: string | null;
  onSelectBuilding?: (buildingId: string) => void;
  isLicenseLocked: boolean;
  onSelectNavItem: (tab: NavTab) => void;
  onResumeDraft: () => void;
  onDismissDraft: () => void;
  onSelectRoom: (roomId?: string, roomNumber?: string, floorId?: string) => void;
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
    card: 'bg-[#15803D] hover:bg-[#166534] text-white border-emerald-300/35',
    icon: 'text-white',
    badge: 'bg-amber-400 text-slate-950',
  },
  floors: {
    card: 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border-blue-300/35',
    icon: 'text-white',
    badge: 'bg-amber-400 text-slate-950',
  },
  bookings: {
    card: 'bg-white hover:bg-slate-50 text-slate-900 border-white/90',
    icon: 'text-[#0B4D45]',
    badge: 'bg-rose-600 text-white',
  },
  dining: {
    card: 'bg-[#1E296B] hover:bg-[#172055] text-white border-indigo-300/30',
    icon: 'text-amber-300',
    badge: 'bg-rose-500 text-white',
  },
  meetings: {
    card: 'bg-[#0369A1] hover:bg-[#075985] text-white border-sky-300/35',
    icon: 'text-white',
    badge: 'bg-rose-600 text-white',
  },
  maintenance: {
    card: 'bg-[#0284C7] hover:bg-[#0369A1] text-white border-sky-200/40',
    icon: 'text-white',
    badge: 'bg-amber-400 text-slate-950',
  },
  online: {
    card: 'bg-white hover:bg-slate-50 text-slate-900 border-white/90',
    icon: 'text-fuchsia-700',
    badge: 'bg-fuchsia-600 text-white',
  },
  ledger: {
    card: 'bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 border-amber-200/80',
    icon: 'text-slate-950',
    badge: 'bg-slate-900 text-white',
  },
  room_types: {
    card: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white border-rose-300/35',
    icon: 'text-white',
    badge: 'bg-white text-rose-700',
  },
  analytics: {
    card: 'bg-[#312E81] hover:bg-[#1E1B4B] text-white border-indigo-300/30',
    icon: 'text-sky-200',
    badge: 'bg-amber-400 text-slate-950',
  },
  settings: {
    card: 'bg-white hover:bg-slate-50 text-slate-900 border-white/90',
    icon: 'text-slate-800',
    badge: 'bg-teal-700 text-white',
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
  rooms,
  onlineBookings,
  storyRooms = [],
  pendingOnlineRoomMap,
  bookingsByIdMap,
  canOpenRooms = true,
  navItems,
  pendingOnlineCount,
  pendingOnlineMeetingsCount,
  totalAlertBadgeCount,
  unsavedDraft,
  idleTimeoutSeconds,
  onChangeIdleTimeout,
  buildings,
  activeBuildingId,
  lockedBuildingId,
  onSelectBuilding,
  isLicenseLocked,
  onSelectNavItem,
  onResumeDraft,
  onDismissDraft,
  onSelectRoom,
  onOpenCustomerBillingHub,
  onOpenPublicWebsite,
  onSignOut,
  onOpenHotelProfile,
}: HomeLauncherViewProps) {
  const today = getTodayISO();

  // Block 1: Checked-out rooms count + paid rooms count + total paid amount
  const checkoutPaidSummary = useMemo(() => {
    const checkedOut = bookings.filter((b) => b.status === 'checked_out');
    const paidBookings = bookings.filter(
      (b) => b.status !== 'cancelled' && (b.paidAmount || 0) > 0
    );
    const totalPaid = paidBookings.reduce((sum, b) => sum + Math.max(0, b.paidAmount || 0), 0);
    return {
      checkedOutCount: checkedOut.length,
      paidRoomsCount: paidBookings.length,
      totalPaid,
    };
  }, [bookings]);

  // Block 2: Unpaid / debt rooms & total debt amount
  const debtSummary = useMemo(() => {
    const list = bookings
      .filter((b) => {
        if (b.status === 'cancelled') return false;
        const balance = Math.max(0, (b.totalAmount || 0) - (b.paidAmount || 0));
        return balance > 0;
      })
      .map((b) => ({
        booking: b,
        balance: Math.max(0, (b.totalAmount || 0) - (b.paidAmount || 0)),
      }))
      .sort((a, b) => b.balance - a.balance);

    const totalDebt = list.reduce((sum, item) => sum + item.balance, 0);
    return { list, totalDebt };
  }, [bookings]);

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
    <div className="min-h-screen w-full bg-gradient-to-br from-[#F4A242] via-[#DD782E] to-[#0B4D45] text-white flex flex-col">
      {/* Top Bar: Hotel Logo + Title on Top-Left; Controls + Sign Out + User Photo & Gmail on Top-Right */}
      <header className="w-full bg-[#1C1412]/45 backdrop-blur-md border-b border-white/15 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Top-Left: Hotel Logo & Title */}
          <button
            type="button"
            onClick={onOpenHotelProfile}
            className="group flex items-center gap-3.5 text-left rounded-2xl px-2.5 py-1.5 -ml-2 hover:bg-white/10 transition-colors cursor-pointer"
            title="ກົດເພື່ອເບິ່ງຂໍ້ມູນໂຮງແຮມ"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#1F9B8D] ring-2 ring-white/80 shadow-lg overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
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

            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/20 text-xs font-semibold text-white"
              title="ເວລາພັກໜ້າຈໍກັບມາໜ້າຫຼັກອັດຕະໂນມັດເມື່ອບໍ່ມີການໃຊ້ງານ"
            >
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="hidden sm:inline text-white/80">ພັກໜ້າຈໍ:</span>
              <select
                value={idleTimeoutSeconds}
                onChange={(e) => onChangeIdleTimeout(Number(e.target.value))}
                aria-label="ຕັ້ງເວລາພັກໜ້າຈໍ"
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value={30} className="text-slate-900">30 ວິນາທີ</option>
                <option value={60} className="text-slate-900">1 ນາທີ</option>
                <option value={120} className="text-slate-900">2 ນາທີ</option>
                <option value={300} className="text-slate-900">5 ນາທີ</option>
                <option value={0} className="text-slate-900">ປິດ</option>
              </select>
            </div>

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
          containerClassName="w-full bg-white/95 backdrop-blur-md border-b border-white/25 px-4 sm:px-6 lg:px-8 py-2 shadow-xs"
        />
      )}

      {/* Main Content Container */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-5">
        {/* Unsaved Form / Screen-Saver Resume Banner — ONLY shown when there is an active unfinished form */}
        {unsavedDraft && (
          <div className="rounded-2xl bg-amber-50 text-slate-900 border-2 border-amber-300 shadow-xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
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

        {/* 2-Column Split Layout: Wider separation between Left 4 Dark Summary Blocks & Right 4-Column Menu Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 xl:gap-12 items-stretch">
          {/* LEFT COLUMN (5 cols on lg): 4 Dark High-Contrast Summary Blocks */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            {/* Dark Block 1 (Top Wide): Checked-out rooms & Paid rooms + Total Paid Money */}
            <button
              type="button"
              onClick={() => onSelectNavItem('bookings')}
              className="w-full text-left rounded-2xl bg-[#1A1312]/95 hover:bg-[#221918] border border-white/15 shadow-xl p-4 sm:p-5 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-amber-300 tracking-wide">
                  ສະຫຼຸບຫ້ອງທີ່ອອກແລ້ວ &amp; ຊຳລະແລ້ວ
                </span>
                <span className="text-[11px] font-medium text-white/65">ກົດເພື່ອເບິ່ງລາຍການ</span>
              </div>
              <div className="grid grid-cols-3 gap-3 items-end">
                <div>
                  <div className="text-[11px] text-white/70">ຫ້ອງອອກແລ້ວ</div>
                  <div className="text-xl sm:text-2xl font-bold tabular-nums text-white mt-0.5">
                    {checkoutPaidSummary.checkedOutCount}{' '}
                    <span className="text-xs font-normal text-white/75">ຫ້ອງ</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-white/70">ຫ້ອງຈ່າຍແລ້ວ</div>
                  <div className="text-xl sm:text-2xl font-bold tabular-nums text-sky-300 mt-0.5">
                    {checkoutPaidSummary.paidRoomsCount}{' '}
                    <span className="text-xs font-normal text-white/75">ຫ້ອງ</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-white/70">ຍອດເງິນລວມທີ່ຈ່າຍແລ້ວ</div>
                  <div className="text-base sm:text-lg font-bold tabular-nums text-emerald-300 mt-0.5 truncate">
                    {formatMoney(checkoutPaidSummary.totalPaid, currency)}
                  </div>
                </div>
              </div>
            </button>

            {/* Dark Block 2 (Second Wide): Unpaid / Debt Rooms (Count & Total at top + wheel-scrollable list) */}
            <div className="rounded-2xl bg-[#1A1312]/95 border border-white/15 shadow-xl p-4 sm:p-5 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <div className="text-xs font-bold text-rose-300">
                  ຫ້ອງທີ່ຕິດໜີ້ / ຍັງບໍ່ຈ່າຍ
                </div>
                <div className="flex items-center gap-2.5 text-xs font-bold tabular-nums">
                  <span className="px-2 py-0.5 rounded-md bg-rose-500/25 text-rose-200 border border-rose-400/35">
                    {debtSummary.list.length} ຫ້ອງ
                  </span>
                  <span className="text-sm sm:text-base text-amber-300">
                    {formatMoney(debtSummary.totalDebt, currency)}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 max-h-36 overflow-y-auto no-scrollbar overscroll-contain space-y-1.5">
                {debtSummary.list.length === 0 ? (
                  <div className="py-5 text-center text-xs text-white/60">
                    ບໍ່ມີຫ້ອງທີ່ຕິດໜີ້ຄ້າງຊຳລະ
                  </div>
                ) : (
                  debtSummary.list.map(({ booking, balance }) => (
                    <button
                      key={`debt_${booking.id}`}
                      type="button"
                      onClick={() =>
                        onSelectRoom(booking.roomId, booking.roomNumber, booking.floorId)
                      }
                      className="w-full text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-mono font-bold text-amber-300">
                          ຫ້ອງ {booking.roomNumber}
                        </span>{' '}
                        <span className="text-white/90">· {booking.guestName}</span>
                      </div>
                      <span className="font-mono font-bold text-rose-300 shrink-0 tabular-nums">
                        ຄ້າງ {formatMoney(balance, currency)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Dark Blocks 3 & 4 (Bottom 2-Column Split) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Bottom Block 1 (Left): Reserved & Checking-in / Checked-in Rooms */}
              <div className="rounded-2xl bg-[#1A1312]/95 border border-white/15 shadow-xl p-4 flex flex-col">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <span className="text-xs font-bold text-emerald-300 truncate">
                    ຫ້ອງຈອງ &amp; ກຳລັງເຊັກອິນ
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-bold tabular-nums text-white shrink-0">
                    {reservedAndCheckInList.length}
                  </span>
                </div>
                <div className="mt-2.5 h-64 overflow-y-auto no-scrollbar overscroll-contain space-y-1.5">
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
              <div className="rounded-2xl bg-[#1A1312]/95 border border-white/15 shadow-xl p-4 flex flex-col">
                <div className="flex flex-col gap-1.5 pb-2.5 border-b border-white/10">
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
                <div className="mt-2.5 h-60 overflow-y-auto no-scrollbar overscroll-contain space-y-1.5">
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

          {/* RIGHT COLUMN (7 cols on lg): 4-Column Grid of Menu Tiles + Bottom Customer Display & Online Website */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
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
                    className={`relative min-h-[120px] sm:min-h-[126px] rounded-2xl border p-4 flex flex-col items-center justify-center text-center gap-2.5 shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 cursor-pointer ${
                      theme.card
                    } ${hasDraftHere ? 'ring-4 ring-amber-300' : ''} ${
                      isLicenseLocked && item.key !== 'settings' ? 'opacity-80' : ''
                    }`}
                  >
                    {badgeCount > 0 && (
                      <span
                        className={`absolute top-2.5 right-2.5 min-w-[22px] h-[22px] px-1.5 rounded-full text-[11px] font-mono font-bold flex items-center justify-center shadow-sm ${theme.badge}`}
                      >
                        {badgeCount}
                      </span>
                    )}
                    {hasDraftHere && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-amber-300 text-slate-950 text-[10px] font-bold shadow-xs">
                        ຄ້າງຢູ່
                      </span>
                    )}
                    <Icon className={`w-9 h-9 shrink-0 ${theme.icon}`} strokeWidth={2} />
                    <span className="text-xs sm:text-[13px] font-bold leading-snug">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compact Bottom Row aligned with the bottom edge of the left dark blocks */}
            <div className="flex flex-wrap items-center gap-3 mt-auto">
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
    </div>
  );
}
