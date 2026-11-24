import type { ReactNode } from "react";
import type { Placement } from "@/api/generation";
import { ACTIVITY_TYPE_LABELS } from "@/api/room";

const DAYS: { code: Placement["day"]; label: string }[] = [
  { code: "MON", label: "LUN" },
  { code: "TUE", label: "MAR" },
  { code: "WED", label: "MER" },
  { code: "THU", label: "JEU" },
  { code: "FRI", label: "VEN" },
];

const SLOTS: { code: Placement["start_slot"]; label: string }[] = [
  { code: "S1", label: "08:00 - 10:00" },
  { code: "S2", label: "10:00 - 12:00" },
  { code: "S3", label: "14:00 - 16:00" },
  { code: "S4", label: "16:00 - 18:00" },
];

const TYPE_COLORS: Record<string, string> = {
  COURSE: "bg-blue-100 border-blue-300 text-blue-900",
  TD: "bg-emerald-100 border-emerald-300 text-emerald-900",
  TP: "bg-amber-100 border-amber-300 text-amber-900",
  COURSE_TD: "bg-violet-100 border-violet-300 text-violet-900",
};

function SessionCard({ p }: { p: Placement }) {
  const group = p.group_id ? p.group_id.split("_").pop() : null;
  return (
    <div
      className={`rounded-md border px-1.5 py-1 text-center leading-tight ${TYPE_COLORS[p.activity_type] ?? "bg-neutral-100 border-neutral-300"}`}
    >
      <p className="text-[11px] font-bold">
        {p.module_name}
        <span className="ml-1 font-semibold opacity-75">
          ({ACTIVITY_TYPE_LABELS[p.activity_type] ?? p.activity_type}
          {group ? ` ${group}` : ""})
        </span>
      </p>
      <p className="text-[10px] font-medium opacity-90">{p.teacher_name}</p>
      <p className="text-[10px] opacity-75">{p.room_name}</p>
    </div>
  );
}

/**
 * Weekly grid: rows = days (MON-FRI), columns = the four 2h slots.
 * A 4h block spans two columns; parallel TP groups stack inside one cell.
 */
export function TimetableGrid({ placements }: { placements: Placement[] }) {
  const byCell = new Map<string, Placement[]>();
  for (const p of placements) {
    const key = `${p.day}|${p.start_slot}`;
    const list = byCell.get(key) ?? [];
    list.push(p);
    byCell.set(key, list);
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse border-2 border-neutral-800 text-[13px]">
        <thead>
          <tr className="bg-[#0070c0] text-white">
            <th className="border-2 border-neutral-800 w-12 py-2"></th>
            {SLOTS.map((s) => (
              <th key={s.code} className="border-2 border-neutral-800 py-2 px-1 text-center text-[12px] font-bold">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((day) => {
            const cells: ReactNode[] = [];
            let skipNext = false;
            SLOTS.forEach((slot) => {
              if (skipNext) {
                skipNext = false;
                return;
              }
              const items = byCell.get(`${day.code}|${slot.code}`) ?? [];
              const is4h = items.some((p) => p.duration_hours === 4);
              if (is4h) skipNext = true;
              cells.push(
                <td
                  key={slot.code}
                  colSpan={is4h ? 2 : 1}
                  className="border-2 border-neutral-800 align-top p-1.5 bg-white min-w-[140px]"
                >
                  <div className="flex flex-col gap-1 min-h-[52px] justify-center">
                    {items.map((p) => (
                      <SessionCard key={p.activity_id} p={p} />
                    ))}
                  </div>
                </td>
              );
            });
            return (
              <tr key={day.code}>
                <td className="border-2 border-neutral-800 bg-neutral-100 font-bold text-center text-neutral-800 w-12">
                  {day.label}
                </td>
                {cells}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}