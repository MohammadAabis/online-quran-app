import { useEffect, useState } from 'react';
import { Clock, Users } from 'lucide-react';
import { Alert, Badge, Button, Modal, Spinner, cx } from '../../components/ui';
import { ErrorState } from '../../components/ErrorViews';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { useApi } from '../../lib/hooks';
import { COURSE_LABELS } from '../../lib/constants';
import { describeDays, fmtClock, fmtTimeZone } from '../../lib/time';

/**
 * Place a student (awaiting a class) into a live class slot, or move an already-placed
 * student to another slot. Shows what an admin needs to choose well: seats left, the slot's
 * time in the *student's* time zone, and how many students of the same course are already in it.
 * Capacity is enforced again by the API.
 *
 * `student` needs: id, fullName, courseLevel, timezone, status, batchId.
 */
export default function AssignModal({ student, onClose, onDone }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(student ? '/admin/batches' : null);
  const [target, setTarget] = useState(null);
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setTarget(null);
    setSaveError('');
    setNotify(true);
  }, [student?.id]);

  const isMove = student?.status === 'active';
  const save = async () => {
    setSaving(true);
    setSaveError('');
    try {
      await api.put(`/admin/enrollments/${student.id}/assign`, { batchId: target, notify });
      const slot = data.batches.find((b) => b.id === target);
      toast.success(isMove ? `${student.fullName} moved to ${slot?.name}` : `${student.fullName} assigned to ${slot?.name}`);
      onDone?.();
      onClose();
    } catch (err) {
      setSaveError(err.message);
      reload(); // seat counts may have changed under us
    } finally {
      setSaving(false);
    }
  };

  const slots = (data?.batches ?? []).filter((b) => b.isActive);
  const course = student?.courseLevel;

  return (
    <Modal
      open={Boolean(student)}
      onClose={onClose}
      wide
      title={student ? `${isMove ? 'Move' : 'Assign class for'} ${student.fullName}` : ''}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={!target} loading={saving}>{isMove ? 'Move student' : 'Assign class'}</Button>
        </>
      }
    >
      {student && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">Studying</span>
          <Badge tone="green">{COURSE_LABELS[course] ?? course}</Badge>
          <span className="text-slate-500">· Time zone</span>
          <span className="font-medium text-slate-800">{student.timezone}</span>
        </div>
      )}
      {saveError && <Alert className="mb-3">{saveError}</Alert>}
      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} compact />
      ) : !slots.length ? (
        <Alert tone="amber">There are no active class slots. Create one under Batches &amp; timings first.</Alert>
      ) : (
        <div className="space-y-2" role="radiogroup" aria-label="Class slots">
          {slots.map((b) => {
            const full = b.enrolled >= b.maxStudents;
            const current = b.id === student?.batchId;
            const sameCourse = b.students.filter((s) => s.courseLevel === course).length;
            const disabled = full || current;
            return (
              <label
                key={b.id}
                className={cx(
                  'flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3',
                  target === b.id ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-slate-300',
                  disabled && 'cursor-not-allowed opacity-60',
                )}
              >
                <span className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="slot"
                    className="mt-1"
                    disabled={disabled}
                    checked={target === b.id}
                    onChange={() => setTarget(b.id)}
                  />
                  <span>
                    <span className="font-medium text-slate-900">{b.name}</span>
                    {b.teacherName && <span className="text-sm text-slate-500"> · {b.teacherName}</span>}
                    <span className="mt-0.5 flex items-center gap-1 text-sm text-slate-600">
                      <Clock className="size-3.5" aria-hidden />
                      {fmtClock(b.startTime)} – {fmtClock(b.endTime)} ({b.timezone}) · {describeDays(b.daysOfWeek)}
                    </span>
                    {b.nextSession && student?.timezone && student.timezone !== b.timezone && (
                      <span className="block text-xs text-slate-500">
                        Student's time: {fmtTimeZone(b.nextSession.start, student.timezone)} – {fmtTimeZone(b.nextSession.end, student.timezone)}
                      </span>
                    )}
                    <span className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <Users className="size-3.5" aria-hidden />
                      {sameCourse} {COURSE_LABELS[course] ?? course} student{sameCourse === 1 ? '' : 's'} already in this class
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-right text-sm">
                  {current ? (
                    <Badge>Current</Badge>
                  ) : full ? (
                    <Badge tone="red">Full</Badge>
                  ) : (
                    <Badge tone="green">{b.maxStudents - b.enrolled} seat{b.maxStudents - b.enrolled === 1 ? '' : 's'} left</Badge>
                  )}
                  <span className="mt-1 block font-mono text-xs text-slate-500">{b.enrolled}/{b.maxStudents}</span>
                </span>
              </label>
            );
          })}
        </div>
      )}
      <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
        Email the student their class time
      </label>
    </Modal>
  );
}
