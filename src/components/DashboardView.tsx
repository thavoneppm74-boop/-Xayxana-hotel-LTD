import { useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  CalendarCheck2,
  Layers,
  Plus,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BOOKING_STATUS_LABELS,
  formatMoney,
  getTodayISO,
  getTransactionCategoryLabel,
  resolveRecordBuildingId,
  type Booking,
  type CurrencyCode,
  type Floor,
  type HotelBuilding,
  type Room,
  type Transaction,
} from '../types/hotel';
import { DragScrollContainer } from './DragScrollContainer';

interface DashboardViewProps {
  floors: Floor[];
  rooms: Room[];
  bookings: Booking[];
  transactions: Transaction[];
  currency: CurrencyCode;
  buildings?: HotelBuilding[];
  activeBuildingId?: string;
  onSelectBuilding?: (buildingId: string) => void;
  onNavigate: (tab: 'floors' | 'bookings' | 'ledger' | 'analytics', floorId?: string) => void;
  onQuickAddTransaction: (type: 'income' | 'expense') => void;
  onQuickNewBooking: () => void;
}

export function DashboardView({
  floors,
  rooms,
  bookings,
  transactions,
  currency,
  buildings = [],
  activeBuildingId = 'all',
  onSelectBuilding,
  onNavigate,
  onQuickAddTransaction,
  onQuickNewBooking,
}: DashboardViewProps) {
  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);

  const occupancyStats = useMemo(() => {
    const total = rooms.length;
    const occupied = rooms.filter((r) => r.status === 'occupied').length;
    const available = rooms.filter((r) => r.status === 'available').length;
    const reserved = rooms.filter((r) => r.status === 'reserved').length;
    const cleaning = rooms.filter((r) => r.status === 'cleaning').length;
    const rate = total > 0 ? Math.round((occupied / total) * 100) : 0;
    return { total, occupied, available, reserved, cleaning, rate };
  }, [rooms]);

  const financialStats = useMemo(() => {
    let todayIncome = 0;
    let todayExpense = 0;
    let monthIncome = 0;
    let monthExpense = 0;

    for (const tx of transactions) {
      if (tx.date === today) {
        if (tx.type === 'income') todayIncome += tx.amount;
        else todayExpense += tx.amount;
      }
      if (tx.date.startsWith(currentMonth)) {
        if (tx.type === 'income') monthIncome += tx.amount;
        else monthExpense += tx.amount;
      }
    }

    return {
      todayIncome,
      todayExpense,
      monthIncome,
      monthExpense,
      monthNet: monthIncome - monthExpense,
    };
  }, [transactions, today, currentMonth]);

  // Last 7 days daily bar chart data
  const last7DaysData = useMemo(() => {
    const result: { label: string; date: string; income: number; expense: number }[] = [];
    const base = new Date(`${today}T00:00:00`);
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(base);
      dt.setDate(base.getDate() - i);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      const iso = `${y}-${m}-${d}`;
      result.push({
        label: `${d}/${m}`,
        date: iso,
        income: 0,
        expense: 0,
      });
    }

    const map = new Map(result.map((item) => [item.date, item]));
    for (const tx of transactions) {
      const target = map.get(tx.date);
      if (target) {
        if (tx.type === 'income') target.income += tx.amount;
        else target.expense += tx.amount;
      }
    }
    return result;
  }, [transactions, today]);

  const floorBreakdown = useMemo(() => {
    const sorted = [...floors].sort((a, b) => a.floorNumber - b.floorNumber);
    return sorted.map((floor) => {
      const floorRooms = rooms.filter((r) => r.floorId === floor.id);
      const occ = floorRooms.filter((r) => r.status === 'occupied').length;
      const avail = floorRooms.filter((r) => r.status === 'available').length;
      const res = floorRooms.filter((r) => r.status === 'reserved').length;
      const clean = floorRooms.filter((r) => r.status === 'cleaning').length;
      const maint = floorRooms.filter((r) => r.status === 'maintenance').length;
      return {
        floor,
        total: floorRooms.length,
        occupied: occ,
        available: avail,
        reserved: res,
        cleaning: clean,
        maintenance: maint,
      };
    });
  }, [floors, rooms]);

  const activeBookings = useMemo(() => {
    return bookings
      .filter((b) => b.status === 'checked_in' || b.status === 'confirmed')
      .slice(0, 6);
  }, [bookings]);

  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [transactions]);

  const activeBuildingObj = useMemo(
    () => buildings.find((b) => b.id === activeBuildingId) ?? null,
    [buildings, activeBuildingId]
  );

  const buildingComparison = useMemo(() => {
    if (activeBuildingId !== 'all' || buildings.length <= 1) return [];
    const floorBldgMap = new Map<string, string>();
    for (const f of floors) {
      floorBldgMap.set(f.id, resolveRecordBuildingId(f.buildingId));
    }
    const roomBldgMap = new Map<string, string>();
    for (const r of rooms) {
      roomBldgMap.set(r.id, resolveRecordBuildingId(r.buildingId || floorBldgMap.get(r.floorId)));
    }
    const bookingBldgMap = new Map<string, string>();
    for (const bk of bookings) {
      bookingBldgMap.set(bk.id, resolveRecordBuildingId(bk.buildingId || roomBldgMap.get(bk.roomId)));
    }

    return buildings.map((bldg) => {
      const bRooms = rooms.filter((r) => roomBldgMap.get(r.id) === bldg.id);
      const bOccupied = bRooms.filter((r) => r.status === 'occupied').length;
      const bAvailable = bRooms.filter((r) => r.status === 'available').length;
      let bTodayIncome = 0;
      let bMonthIncome = 0;
      let bMonthExpense = 0;
      for (const tx of transactions) {
        const txBldg = resolveRecordBuildingId(
          tx.buildingId || (tx.bookingId ? bookingBldgMap.get(tx.bookingId) : undefined)
        );
        if (txBldg !== bldg.id) continue;
        if (tx.date === today && tx.type === 'income') {
          bTodayIncome += tx.amount;
        }
        if (tx.date.startsWith(currentMonth)) {
          if (tx.type === 'income') bMonthIncome += tx.amount;
          else bMonthExpense += tx.amount;
        }
      }
      return {
        building: bldg,
        totalRooms: bRooms.length,
        occupiedRooms: bOccupied,
        availableRooms: bAvailable,
        todayIncome: bTodayIncome,
        monthIncome: bMonthIncome,
        monthExpense: bMonthExpense,
        monthNet: bMonthIncome - bMonthExpense,
      };
    });
  }, [activeBuildingId, buildings, floors, rooms, bookings, transactions, today, currentMonth]);

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              {activeBuildingObj
                ? `ພາບລວມ · ${activeBuildingObj.name}`
                : 'ພາບລວມການດຳເນີນງານມື້ນີ້ (ລວມທຸກຫຼັງ)'}
            </h2>
            {activeBuildingObj && onSelectBuilding && (
              <button
                type="button"
                onClick={() => onSelectBuilding('all')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-[11px] font-semibold hover:bg-teal-100 cursor-pointer"
              >
                <Building2 className="w-3 h-3" />
                <span>ເບິ່ງລວມທຸກຫຼັງ</span>
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            ວັນທີ {today} ·{' '}
            {activeBuildingObj
              ? `${activeBuildingObj.counterLabel || activeBuildingObj.code} · `
              : buildings.length > 1
              ? `ລວມ ${buildings.length} ຫຼັງ · `
              : ''}
            {floors.length} ຊັ້ນ · {rooms.length} ຫ້ອງພັກ
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onQuickNewBooking}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B4D45] text-white text-xs font-semibold rounded-xl hover:bg-[#083832] transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ຮັບແຂກ / ຈອງຫ້ອງ</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickAddTransaction('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-emerald-200 text-emerald-900 text-xs font-semibold rounded-xl hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
            <span>ບັນທຶກລາຍຮັບ</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickAddTransaction('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-rose-200 text-rose-900 text-xs font-semibold rounded-xl hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
            <span>ບັນທຶກລາຍຈ່າຍ</span>
          </button>
        </div>
      </div>

      {/* 4 Distinct Gradient KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-gradient-to-br from-sky-100 via-cyan-50 to-blue-100 border border-sky-300/80 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold text-sky-950">ອັດຕາການເຂົ້າພັກ</span>
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <BedDouble className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-sky-950 font-mono tabular-nums">
            {occupancyStats.rate}%
          </div>
          <div className="mt-2 text-xs text-sky-900/80 tabular-nums font-medium">
            ພັກ {occupancyStats.occupied} / {occupancyStats.total} ຫ້ອງ · ວ່າງ {occupancyStats.available} ຫ້ອງ
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-100 via-teal-50 to-green-100 border border-emerald-300/80 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold text-emerald-950">ລາຍຮັບມື້ນີ້</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-900 font-mono tabular-nums">
            {formatMoney(financialStats.todayIncome, currency)}
          </div>
          <div className="mt-2 text-xs text-emerald-900/80 tabular-nums font-medium">
            ເດືອນນີ້ລວມ {formatMoney(financialStats.monthIncome, currency)}
          </div>
        </div>

        <div className="bg-gradient-to-br from-rose-100 via-pink-50 to-orange-100 border border-rose-300/80 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold text-rose-950">ລາຍຈ່າຍມື້ນີ້</span>
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-800 font-mono tabular-nums">
            {formatMoney(financialStats.todayExpense, currency)}
          </div>
          <div className="mt-2 text-xs text-rose-900/80 tabular-nums font-medium">
            ເດືອນນີ້ລວມ {formatMoney(financialStats.monthExpense, currency)}
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-100 via-yellow-50 to-orange-100 border border-amber-300/90 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold text-amber-950">ກຳໄລສຸດທິເດືອນນີ້</span>
            <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-2xl font-bold font-mono tabular-nums ${
              financialStats.monthNet >= 0 ? 'text-amber-950' : 'text-rose-700'
            }`}
          >
            {formatMoney(financialStats.monthNet, currency)}
          </div>
          <div className="mt-2 text-xs text-amber-900/80 tabular-nums font-medium">
            ປະຈຳເດືອນ {currentMonth}
          </div>
        </div>
      </div>

      {/* Multi-Building / Multi-Counter Breakdown (Owner Consolidated View) */}
      {buildingComparison.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  ສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍ ແຍກຕາມແຕ່ລະຫຼັງ / ເຄົາເຕີ ({buildingComparison.length} ຫຼັງ)
                </h3>
                <p className="text-[11px] text-slate-500">
                  ກົດໃສ່ແຕ່ລະຫຼັງເພື່ອເບິ່ງສະເພາະຂໍ້ມູນຂອງເຄົາເຕີນັ້ນ · ປະຈຳເດືອນ {currentMonth}
                </p>
              </div>
            </div>
            <div className="text-xs font-mono font-bold text-teal-900 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-xl tabular-nums">
              ລາຍຮັບລວມທຸກຫຼັງເດືອນນີ້: {formatMoney(financialStats.monthIncome, currency)}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {buildingComparison.map((item, idx) => {
              const cardPalettes = [
                {
                  card: 'bg-gradient-to-br from-teal-100/90 via-emerald-50 to-cyan-100/85 border-teal-300 hover:border-teal-500',
                  badge: 'bg-teal-700 text-white',
                  sub: 'text-teal-900',
                },
                {
                  card: 'bg-gradient-to-br from-blue-100/90 via-sky-50 to-indigo-100/85 border-blue-300 hover:border-blue-500',
                  badge: 'bg-blue-700 text-white',
                  sub: 'text-blue-900',
                },
                {
                  card: 'bg-gradient-to-br from-amber-100/90 via-orange-50 to-yellow-100/85 border-amber-300 hover:border-amber-500',
                  badge: 'bg-amber-600 text-white',
                  sub: 'text-amber-900',
                },
                {
                  card: 'bg-gradient-to-br from-violet-100/90 via-fuchsia-50 to-purple-100/85 border-violet-300 hover:border-violet-500',
                  badge: 'bg-violet-700 text-white',
                  sub: 'text-violet-900',
                },
              ];
              const p = cardPalettes[idx % cardPalettes.length];
              return (
                <button
                  key={item.building.id}
                  type="button"
                  onClick={() => onSelectBuilding?.(item.building.id)}
                  className={`text-left rounded-xl border ${p.card} hover:shadow-md p-3.5 space-y-2 transition-all cursor-pointer group`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {item.building.name}
                      </div>
                      <div className={`text-[10px] font-semibold ${p.sub}`}>
                        {item.building.counterLabel || item.building.code} · ພັກ {item.occupiedRooms}/{item.totalRooms} ຫ້ອງ
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold shrink-0 ${p.badge}`}>
                      {item.building.code}
                    </span>
                  </div>

                  <div className="space-y-1 pt-1.5 border-t border-black/10 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-700">ລາຍຮັບມື້ນີ້:</span>
                      <span className="font-mono font-semibold text-emerald-800 tabular-nums">
                        {formatMoney(item.todayIncome, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-700">ລາຍຮັບເດືອນນີ້:</span>
                      <span className="font-mono font-bold text-teal-900 tabular-nums">
                        {formatMoney(item.monthIncome, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-700">ລາຍຈ່າຍເດືອນນີ້:</span>
                      <span className="font-mono font-semibold text-rose-800 tabular-nums">
                        {formatMoney(item.monthExpense, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-black/10 font-bold">
                      <span className="text-slate-900">ສຸດທິເດືອນນີ້:</span>
                      <span
                        className={`font-mono tabular-nums ${
                          item.monthNet >= 0 ? 'text-slate-950' : 'text-rose-700'
                        }`}
                      >
                        {formatMoney(item.monthNet, currency)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content Split: 7-Day Financial Trend + Floor Occupancy Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-teal-950/10 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                ທ່າອ່ຽງລາຍຮັບ ແລະ ລາຍຈ່າຍ 7 ວັນຫຼ້າສຸດ
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">ປຽບທຽບຍອດລາຍຮັບ-ລາຍຈ່າຍປະຈຳວັນ</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-[#0B4D45] hover:text-[#083832] whitespace-nowrap cursor-pointer"
            >
              ເບິ່ງກຣາຟສະຫຼຸບທັງໝົດ
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7DaysData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECEA" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E7ECEA' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                  tickFormatter={(v: number) =>
                    v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                  }
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatMoney(Number(Array.isArray(value) ? value[0] : value ?? 0), currency),
                    name === 'income' ? 'ລາຍຮັບ' : 'ລາຍຈ່າຍ',
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #DDE6E3',
                    boxShadow: '0 6px 18px rgba(10, 53, 48, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" name="income" fill="#0D7A6F" radius={[5, 5, 0, 0]} maxBarSize={28} />
                <Bar dataKey="expense" name="expense" fill="#D95362" radius={[5, 5, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Floors Quick Status Matrix */}
        <div className="lg:col-span-5 bg-white border border-teal-950/10 rounded-2xl p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0B4D45]" />
              <h3 className="text-sm font-bold text-slate-900">ສະຖານະແຕ່ລະຊັ້ນ</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('floors')}
              className="text-xs font-semibold text-[#0B4D45] hover:text-[#083832] whitespace-nowrap cursor-pointer"
            >
              ຈັດການຊັ້ນ &amp; ຫ້ອງ
            </button>
          </div>

          {floorBreakdown.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500 py-10">
              ຍັງບໍ່ມີຂໍ້ມູນຊັ້ນໃນລະບົບ
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {floorBreakdown.map(({ floor, total, occupied, available, reserved, cleaning, maintenance }) => {
                const occPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
                return (
                  <button
                    key={floor.id}
                    type="button"
                    onClick={() => onNavigate('floors', floor.id)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F6F9F8] px-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-900 truncate">{floor.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        ວ່າງ ({available}) · ມີແຂກ ({occupied}) · ຈອງ ({reserved}) · ອະນາໄມ ({cleaning}) · ປັບປຸງ ({maintenance})
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0D7A6F] transition-all duration-300"
                          style={{ width: `${occPct}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-2">
                      <div className="text-xs font-mono font-bold text-[#0B4D45] tabular-nums">
                        {occupied}/{total}
                      </div>
                      <div className="text-[11px] text-slate-500">ກຳລັງພັກ</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Tables: Active Stays & Recent Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-teal-950/10 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="w-4 h-4 text-[#0B4D45]" />
              <h3 className="text-sm font-bold text-slate-900">ແຂກທີ່ກຳລັງພັກ &amp; ຈອງລ່ວງໜ້າ</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-[#0B4D45] hover:text-[#083832] cursor-pointer"
            >
              ເບິ່ງທັງໝົດ
            </button>
          </div>
          {activeBookings.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              ຍັງບໍ່ມີລາຍການແຂກພັກ ຫຼື ການຈອງໃນຂະນະນີ້
            </div>
          ) : (
            <DragScrollContainer>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F7F9F8] text-slate-600">
                    <th className="text-left py-2.5 px-2 font-semibold rounded-l-lg">ຫ້ອງ</th>
                    <th className="text-left py-2.5 px-2 font-semibold">ຊື່ແຂກ</th>
                    <th className="text-left py-2.5 px-2 font-semibold">Check-Out</th>
                    <th className="text-right py-2.5 px-2 font-semibold rounded-r-lg">ສະຖານະ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeBookings.map((bk) => (
                    <tr key={bk.id} className="hover:bg-[#F7F9F8]">
                      <td className="py-2.5 px-2 font-mono font-bold text-[#0B4D45] tabular-nums">
                        {bk.roomNumber}
                      </td>
                      <td className="py-2.5 px-2 text-slate-800 font-medium">{bk.guestName}</td>
                      <td className="py-2.5 px-2 font-mono text-slate-500 tabular-nums">{bk.checkOutDate}</td>
                      <td className="py-2.5 px-2 text-right text-slate-700 font-medium">
                        {BOOKING_STATUS_LABELS[bk.status]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DragScrollContainer>
          )}
        </div>

        <div className="bg-white border border-teal-950/10 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">ລາຍການບັນຊີຫຼ້າສຸດ</h3>
            <button
              type="button"
              onClick={() => onNavigate('ledger')}
              className="text-xs font-semibold text-[#0B4D45] hover:text-[#083832] cursor-pointer"
            >
              ເບິ່ງບັນຊີທັງໝົດ
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              ຍັງບໍ່ມີລາຍການລາຍຮັບ-ລາຍຈ່າຍທີ່ບັນທຶກໄວ້
            </div>
          ) : (
            <DragScrollContainer>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F7F9F8] text-slate-600">
                    <th className="text-left py-2.5 px-2 font-semibold rounded-l-lg">ວັນທີ</th>
                    <th className="text-left py-2.5 px-2 font-semibold">ລາຍລະອຽດ</th>
                    <th className="text-right py-2.5 px-2 font-semibold rounded-r-lg">ຈຳນວນເງິນ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#F7F9F8]">
                      <td className="py-2.5 px-2 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="py-2.5 px-2 text-slate-800 max-w-[220px] truncate">
                        {tx.description} · {getTransactionCategoryLabel(tx)}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          tx.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatMoney(tx.amount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DragScrollContainer>
          )}
        </div>
      </div>
    </div>
  );
}
