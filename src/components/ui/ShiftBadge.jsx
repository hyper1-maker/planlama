import { getShiftInfoByName, SHIFTS } from '../../utils/calculator'

export default function ShiftBadge({ shiftName, shiftNo, compact = false }) {
  const shift =
    (shiftNo ? SHIFTS.find((s) => s.no === shiftNo) : null) ||
    getShiftInfoByName(shiftName)

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${shift.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${shift.dotClass}`} />
      {compact ? shift.kisaAd : shift.ad}
    </span>
  )
}
