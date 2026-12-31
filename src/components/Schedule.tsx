import React, { useMemo, useState } from 'react';
import { Calendar, Clock, MessageCircle } from 'lucide-react';
import { DayOfWeek, ScheduleBatch } from '../types/site';
import { filterSchedulesByDay } from '../utils/siteLogic';
import { Reveal } from './ui/MotionPrimitives';

const DAYS: Array<DayOfWeek | 'All'> = [
  'All',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const AVAILABILITY_LABELS: Record<ScheduleBatch['availability'], string> = {
  Open: 'text-emerald-300',
  Upcoming: 'text-[#6E96FF]',
  Limited: 'text-[#F5B951]',
  Full: 'text-rose-300',
};

interface ScheduleProps {
  heading: string;
  subheading: string;
  notice: string;
  schedules: ScheduleBatch[];
  onEnquireBatch: (batch: ScheduleBatch) => void;
}

export function ScheduleSection({
  heading,
  subheading,
  notice,
  schedules,
  onEnquireBatch,
}: ScheduleProps) {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'All'>('All');
  const filtered = useMemo(
    () => filterSchedulesByDay(schedules, selectedDay),
    [schedules, selectedDay]
  );

  return (
    <section id="schedule" className="py-20 md:py-24 bg-[#070B14]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-[60ch]">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
                Class Schedule
              </p>
              <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
                {heading}
              </h2>
              <p className="mt-4 text-[15.5px] leading-[1.65] text-[#9FB0CC]">
                {subheading}
              </p>
            </div>
          </div>
        </Reveal>

        {notice && (
          <div className="mb-7 flex items-start gap-3 rounded-[14px] bg-[#111B30] border border-[#4B7BFF]/25 px-4 py-3 text-[13.5px] text-[#C9D6EC]">
            <Calendar className="w-4 h-4 text-[#F5B951] shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {/* Day filter segmented control */}
        <div className="mb-6 flex flex-wrap gap-1.5 p-1 bg-[#0D1526] rounded-[13px] border border-white/10 w-fit">
          {DAYS.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`px-3.5 py-2 rounded-[9px] text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDay === day
                  ? 'bg-[#4B7BFF] text-white shadow-sm'
                  : 'text-[#9FB0CC] hover:text-white'
              }`}
            >
              {day}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-white/15 bg-[#0F182B] p-10 text-center">
            <p className="text-[15px] text-[#9FB0CC]">
              No batches listed for {selectedDay}. Reach out on WhatsApp to enquire about upcoming slots.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[18px] border border-white/10 bg-[#0F182B]">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-[#0B1222] border-b border-white/10 text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#7D91B5]">
                  <th className="py-3.5 px-5">Day</th>
                  <th className="py-3.5 px-5">Course</th>
                  <th className="py-3.5 px-5">Batch</th>
                  <th className="py-3.5 px-5">Timing</th>
                  <th className="py-3.5 px-5">Level</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07] text-[14px]">
                {filtered.map((batch) => (
                  <tr key={batch.id} className="hover:bg-[#131F36] transition-colors">
                    <td className="py-4 px-5 font-semibold text-white whitespace-nowrap">
                      {batch.day}
                    </td>
                    <td className="py-4 px-5 font-medium text-[#F4F7FC]">
                      {batch.courseTitle}
                    </td>
                    <td className="py-4 px-5 text-[#9FB0CC]">{batch.batchName}</td>
                    <td className="py-4 px-5 font-mono-tabular text-[13px] text-[#C9D6EC] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#F5B951]" />
                        {batch.startTime === 'TBD' && batch.endTime === 'TBD'
                          ? 'To be confirmed'
                          : `${batch.startTime} – ${batch.endTime}`}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-[#9FB0CC]">{batch.level}</td>
                    <td className="py-4 px-5">
                      <span
                        className={`text-[13px] font-semibold ${AVAILABILITY_LABELS[batch.availability]}`}
                      >
                        {batch.availability}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onEnquireBatch(batch)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-[#4B7BFF]/15 border border-[#4B7BFF]/30 text-[#8EAEFF] text-[13px] font-semibold hover:bg-[#4B7BFF] hover:text-white transition-colors cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Enquire About This Batch</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
