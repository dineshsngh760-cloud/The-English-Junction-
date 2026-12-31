import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { BatchAvailability, DayOfWeek, ScheduleBatch } from '../../types/site';
import { reorderItems } from '../../utils/siteLogic';

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const STATUSES: BatchAvailability[] = ['Open', 'Upcoming', 'Limited', 'Full'];

export function ScheduleManager({
  schedules,
  courseTitles,
  onChange,
}: {
  schedules: ScheduleBatch[];
  courseTitles: string[];
  onChange: (next: ScheduleBatch[]) => void;
}) {
  const update = (id: string, patch: Partial<ScheduleBatch>) => {
    onChange(schedules.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addBatch = () => {
    onChange([
      ...schedules,
      {
        id: `sch-${Date.now()}`,
        day: 'Monday',
        courseTitle: courseTitles[0] || 'Spoken English',
        batchName: 'New Batch Slot',
        startTime: 'TBD',
        endTime: 'TBD',
        level: 'All Levels',
        availability: 'Upcoming',
        isPlaceholder: true,
      },
    ]);
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={addBatch}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#315EF6] text-white text-[13.5px] font-semibold hover:bg-[#244CD1] cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Batch Entry</span>
      </button>

      <div className="space-y-3">
        {schedules.map((batch, idx) => (
          <div
            key={batch.id}
            className="bg-white border border-[#101B36]/10 rounded-[12px] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={batch.day}
                onChange={(e) => update(batch.id, { day: e.target.value as DayOfWeek })}
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px]"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              <input
                type="text"
                value={batch.courseTitle}
                onChange={(e) => update(batch.id, { courseTitle: e.target.value })}
                placeholder="Course name"
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px]"
              />

              <select
                value={batch.availability}
                onChange={(e) => update(batch.id, { availability: e.target.value as BatchAvailability })}
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px]"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                value={batch.batchName}
                onChange={(e) => update(batch.id, { batchName: e.target.value })}
                placeholder="Batch name"
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px]"
              />
              <input
                type="text"
                value={batch.startTime}
                onChange={(e) => update(batch.id, { startTime: e.target.value, isPlaceholder: false })}
                placeholder="Start (e.g. 10:00 AM)"
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px] font-mono-tabular"
              />
              <input
                type="text"
                value={batch.endTime}
                onChange={(e) => update(batch.id, { endTime: e.target.value, isPlaceholder: false })}
                placeholder="End (e.g. 11:30 AM)"
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px] font-mono-tabular"
              />
              <input
                type="text"
                value={batch.level}
                onChange={(e) => update(batch.id, { level: e.target.value })}
                placeholder="Level"
                className="px-3 py-2 rounded-[8px] border border-[#101B36]/14 text-[13px]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => onChange(reorderItems(schedules, idx, idx - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[12px] border border-[#101B36]/12 hover:bg-[#F6F8FC] disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" /> Up
              </button>
              <button
                type="button"
                disabled={idx === schedules.length - 1}
                onClick={() => onChange(reorderItems(schedules, idx, idx + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[12px] border border-[#101B36]/12 hover:bg-[#F6F8FC] disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" /> Down
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Delete batch "${batch.batchName}"?`)) {
                    onChange(schedules.filter((s) => s.id !== batch.id));
                  }
                }}
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded text-[12px] text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
