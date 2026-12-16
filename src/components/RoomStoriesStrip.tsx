import {
  Bell,
  CheckCircle2,
  Globe,
  KeyRound,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { DragScrollContainer } from './DragScrollContainer';
import {
  formatTimestampHHMM,
  isBookingNewCheckInToday,
  type Booking,
  type OnlineBooking,
  type Room,
} from '../types/hotel';

interface RoomStoriesStripProps {
  storyRooms: Room[];
  pendingOnlineRoomMap: Map<string, OnlineBooking>;
  bookingsByIdMap: Map<string, Booking>;
  today: string;
  onSelectRoom: (roomId?: string, roomNumber?: string, floorId?: string) => void;
  containerClassName?: string;
}

export function RoomStoriesStrip({
  storyRooms,
  pendingOnlineRoomMap,
  bookingsByIdMap,
  today,
  onSelectRoom,
  containerClassName = 'sticky top-16 z-20 bg-white border-b border-teal-950/10 px-3 sm:px-6 py-2',
}: RoomStoriesStripProps) {
  if (storyRooms.length === 0) return null;

  return (
    <div className={containerClassName}>
      <DragScrollContainer className="flex items-center gap-3 py-0.5 max-w-[1440px] mx-auto">
        {storyRooms.map((room) => {
          const ob = pendingOnlineRoomMap.get(room.id);
          const bk = room.currentBookingId
            ? bookingsByIdMap.get(room.currentBookingId)
            : undefined;
          const isDueOut = Boolean(
            bk && bk.status === 'checked_in' && bk.checkOutDate <= today
          );
          const isNewCheckIn =
            room.status === 'occupied' && isBookingNewCheckInToday(bk, today);
          const checkInHHMM = bk
            ? formatTimestampHHMM(bk.checkedInAt ?? bk.createdAt)
            : '';
          const bookedHHMM = ob
            ? formatTimestampHHMM(ob.createdAt)
            : bk
            ? formatTimestampHHMM(bk.bookedAt ?? bk.createdAt)
            : '';
          const onlineBookedHHMM = ob
            ? bookedHHMM
            : bk?.source === 'online'
            ? bookedHHMM
            : '';

          let ringClass =
            'from-emerald-50 to-teal-100 border-emerald-400 text-emerald-950';
          let statusShort = 'ຫວ່າງ';
          let guestShort = 'ຫວ່າງ';
          let StatusBadgeIcon = CheckCircle2;
          let badgeBg = 'bg-emerald-600';

          if (ob) {
            ringClass =
              'from-fuchsia-100 to-purple-200 border-fuchsia-600 ring-2 ring-fuchsia-300 text-fuchsia-950';
            statusShort = onlineBookedHHMM ? `ຈອງ ${onlineBookedHHMM}` : 'ລໍຢືນຢັນ';
            guestShort = ob.guestName;
            StatusBadgeIcon = Globe;
            badgeBg = 'bg-fuchsia-600';
          } else if (isDueOut) {
            ringClass =
              'from-rose-100 to-amber-100 border-rose-500 ring-2 ring-rose-300 text-rose-950';
            statusShort = 'ອອກມື້ນີ້';
            guestShort = bk?.guestName || 'Check-Out';
            StatusBadgeIcon = Bell;
            badgeBg = 'bg-rose-600';
          } else if (room.status === 'reserved') {
            const bookedPrefix = bookedHHMM ? `ຈອງ ${bookedHHMM}/` : '';
            ringClass =
              bk && bk.checkInDate <= today
                ? 'from-rose-100 to-amber-100 border-rose-500 ring-2 ring-rose-300 text-rose-950'
                : 'from-amber-100 to-yellow-100 border-amber-500 text-amber-950';
            statusShort =
              bk && bk.checkInDate < today
                ? `${bookedPrefix}ກາຍມື້ເຂົ້າ`
                : bk && bk.checkInDate === today
                ? `${bookedPrefix}ເຂົ້າມື້ນີ້`
                : bk && bk.checkInDate > today
                ? `${bookedPrefix}ເຂົ້າມື້ຖັດໄປ`
                : bookedHHMM
                ? `ຈອງ ${bookedHHMM}`
                : 'ຈອງແລ້ວ';
            guestShort = bk?.guestName || room.currentGuestName || 'ຈອງແລ້ວ';
            StatusBadgeIcon = KeyRound;
            badgeBg = bk && bk.checkInDate <= today ? 'bg-rose-600' : 'bg-amber-600';
          } else if (room.status === 'occupied' && isNewCheckIn) {
            ringClass =
              'from-emerald-100 to-teal-100 border-emerald-500 ring-2 ring-emerald-300 text-emerald-950';
            statusShort = checkInHHMM ? `ເຂົ້າ ${checkInHHMM}` : 'ເຂົ້າພັກໃໝ່';
            guestShort = bk?.guestName || room.currentGuestName || 'ເຂົ້າພັກ';
            StatusBadgeIcon = UserCheck;
            badgeBg = 'bg-emerald-600';
          } else if (room.status === 'occupied') {
            ringClass =
              'from-sky-100 to-cyan-100 border-sky-500 text-sky-950';
            statusShort = 'ພັກແລ້ວ';
            guestShort = bk?.guestName || room.currentGuestName || 'ມີແຂກ';
            StatusBadgeIcon = UserCheck;
            badgeBg = 'bg-sky-600';
          } else if (room.status === 'cleaning') {
            ringClass =
              'from-violet-100 to-purple-100 border-violet-400 text-violet-950';
            statusShort = 'ອະນາໄມ';
            guestShort = 'ອະນາໄມ';
            StatusBadgeIcon = Sparkles;
            badgeBg = 'bg-violet-600';
          } else if (room.status === 'maintenance') {
            ringClass =
              'from-rose-100 to-red-100 border-rose-400 text-rose-950';
            statusShort = 'ສ້ອມແປງ';
            guestShort = 'ສ້ອມແປງ';
            StatusBadgeIcon = Wrench;
            badgeBg = 'bg-rose-600';
          }

          return (
            <button
              key={room.id}
              type="button"
              onClick={() => onSelectRoom(room.id, room.roomNumber, room.floorId)}
              className="flex flex-col items-center gap-1 w-16 shrink-0 group cursor-pointer"
              title={`ຫ້ອງ ${room.roomNumber} · ${statusShort}${
                guestShort !== 'ຫວ່າງ' ? ` (${guestShort})` : ''
              }`}
            >
              <div
                className={`relative w-12 h-12 rounded-full bg-gradient-to-br border-2 flex flex-col items-center justify-center leading-none transition-transform group-hover:scale-105 ${ringClass}`}
              >
                <span className="font-mono font-bold text-xs">{room.roomNumber}</span>
                <span className="text-[9px] opacity-75 font-mono mt-0.5">
                  ຊ{room.floorNumber}
                </span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full ${badgeBg} text-white flex items-center justify-center ring-2 ring-white`}
                >
                  <StatusBadgeIcon className="w-2.5 h-2.5" />
                </span>
              </div>
              <div className="w-full text-center leading-tight">
                <div className="text-[10px] font-semibold text-slate-800 truncate">
                  {guestShort}
                </div>
                <div
                  className={`text-[9px] font-medium truncate ${
                    ob
                      ? 'text-fuchsia-700 font-bold'
                      : isDueOut
                      ? 'text-rose-700 font-bold'
                      : room.status === 'reserved' && bk && bk.checkInDate <= today
                      ? 'text-rose-700 font-bold'
                      : isNewCheckIn
                      ? 'text-emerald-700 font-bold'
                      : room.status === 'occupied'
                      ? 'text-sky-700'
                      : room.status === 'reserved'
                      ? 'text-amber-700 font-bold'
                      : 'text-slate-500'
                  }`}
                >
                  {statusShort}
                </div>
              </div>
            </button>
          );
        })}
      </DragScrollContainer>
    </div>
  );
}
