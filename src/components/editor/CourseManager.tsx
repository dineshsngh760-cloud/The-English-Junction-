import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { CourseItem } from '../../types/site';
import { reorderItems } from '../../utils/siteLogic';
import { ImageUploader } from './ImageUploader';

interface CourseManagerProps {
  courses: CourseItem[];
  onChange: (next: CourseItem[]) => void;
  onNotify: (msg: string, isError?: boolean) => void;
  authToken?: string;
}

export function CourseManager({ courses, onChange, onNotify, authToken }: CourseManagerProps) {
  const [selectedId, setSelectedId] = useState<string>(courses[0]?.id || '');
  const selected = courses.find((c) => c.id === selectedId) || courses[0] || null;

  const updateCourse = (id: string, patch: Partial<CourseItem>) => {
    onChange(courses.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleAdd = () => {
    const newCourse: CourseItem = {
      id: `course-${Date.now()}`,
      title: 'New English Program',
      category: 'Speaking',
      imageUrl: '',
      shortDescription: 'Add a short summary describing who this program helps.',
      fullDescription: 'Add the full course overview, classroom activities, and practice approach.',
      objectives: ['Build practical speaking confidence'],
      duration: 'To be confirmed',
      level: 'All Levels',
      batchAvailability: 'Enquire for availability',
      fees: '',
      highlights: ['Interactive sessions'],
      ctaText: 'Enquire About This Course',
      published: true,
      isSuggestedPlaceholder: false,
    };
    onChange([newCourse, ...courses]);
    setSelectedId(newCourse.id);
    onNotify('Course created. Remember to Save Changes.');
  };

  const handleDuplicate = (course: CourseItem) => {
    const copy: CourseItem = {
      ...course,
      id: `course-${Date.now()}`,
      title: `${course.title} (Copy)`,
    };
    onChange([...courses, copy]);
    setSelectedId(copy.id);
  };

  const handleDelete = (course: CourseItem) => {
    if (!window.confirm(`Delete "${course.title}"?`)) return;
    const next = courses.filter((c) => c.id !== course.id);
    onChange(next);
    setSelectedId(next[0]?.id || '');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 space-y-2">
        <button
          type="button"
          onClick={handleAdd}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#315EF6] text-white text-[13.5px] font-semibold hover:bg-[#244CD1] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Course</span>
        </button>

        <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
          {courses.map((course, idx) => (
            <div
              key={course.id}
              className={`rounded-[10px] border p-3 transition-colors ${
                selected?.id === course.id
                  ? 'border-[#315EF6] bg-[#EAF2FF]/60'
                  : 'border-[#101B36]/10 bg-white hover:bg-[#F6F8FC]'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedId(course.id)}
                className="w-full text-left cursor-pointer"
              >
                <p className="text-[13.5px] font-semibold text-[#101B36] truncate">
                  {course.title}
                </p>
                <p className="text-[11.5px] text-[#17233D]/60">
                  {course.category} · {course.published ? 'Published' : 'Hidden'}
                </p>
              </button>
              <div className="mt-2 flex items-center gap-1">
                <button
                  type="button"
                  title="Move up"
                  onClick={() => onChange(reorderItems(courses, idx, idx - 1))}
                  disabled={idx === 0}
                  className="p-1 rounded hover:bg-white disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Move down"
                  onClick={() => onChange(reorderItems(courses, idx, idx + 1))}
                  disabled={idx === courses.length - 1}
                  className="p-1 rounded hover:bg-white disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title={course.published ? 'Hide course' : 'Publish course'}
                  onClick={() => updateCourse(course.id, { published: !course.published })}
                  className="p-1 rounded hover:bg-white cursor-pointer"
                >
                  {course.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  title="Duplicate course"
                  onClick={() => handleDuplicate(course)}
                  className="p-1 rounded hover:bg-white cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete course"
                  onClick={() => handleDelete(course)}
                  className="p-1 rounded hover:bg-rose-50 text-rose-600 ml-auto cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-8">
        {!selected ? (
          <div className="p-8 rounded-[12px] border border-dashed border-[#101B36]/18 text-center text-[14px] text-[#17233D]/65">
            Select or create a course to edit its details.
          </div>
        ) : (
          <div className="space-y-4 bg-white border border-[#101B36]/10 rounded-[12px] p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">Title</label>
                <input
                  type="text"
                  value={selected.title}
                  onChange={(e) => updateCourse(selected.id, { title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">Category</label>
                <input
                  type="text"
                  value={selected.category}
                  onChange={(e) => updateCourse(selected.id, { category: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
                />
              </div>
            </div>

            <ImageUploader
              label="Course Image"
              value={selected.imageUrl}
              onChange={(url) => updateCourse(selected.id, { imageUrl: url })}
              onNotify={onNotify}
              authToken={authToken}
            />

            <div>
              <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
                Short Description
              </label>
              <textarea
                rows={2}
                value={selected.shortDescription}
                onChange={(e) => updateCourse(selected.id, { shortDescription: e.target.value })}
                className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
                Full Description
              </label>
              <textarea
                rows={3}
                value={selected.fullDescription}
                onChange={(e) => updateCourse(selected.id, { fullDescription: e.target.value })}
                className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">Duration</label>
                <input
                  type="text"
                  value={selected.duration}
                  onChange={(e) => updateCourse(selected.id, { duration: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">Level</label>
                <input
                  type="text"
                  value={selected.level}
                  onChange={(e) => updateCourse(selected.id, { level: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">Fees (optional)</label>
                <input
                  type="text"
                  value={selected.fees}
                  onChange={(e) => updateCourse(selected.id, { fees: e.target.value })}
                  placeholder="Leave blank for Enquire on WhatsApp"
                  className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">Button Text</label>
                <input
                  type="text"
                  value={selected.ctaText}
                  onChange={(e) => updateCourse(selected.id, { ctaText: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
                Learning Objectives (one per line)
              </label>
              <textarea
                rows={3}
                value={selected.objectives.join('\n')}
                onChange={(e) =>
                  updateCourse(selected.id, {
                    objectives: e.target.value.split('\n').filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-[#101B36] mb-1">
                Course Highlights (comma separated)
              </label>
              <input
                type="text"
                value={selected.highlights.join(', ')}
                onChange={(e) =>
                  updateCourse(selected.id, {
                    highlights: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3.5 py-2 rounded-[8px] border border-[#101B36]/14 text-[13.5px]"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
