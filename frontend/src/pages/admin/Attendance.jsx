import { useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { Alert, Button, Card, EmptyState, Input, Select, Spinner, Table, Td, Th, cx } from '../../components/ui';
import { ErrorState } from '../../components/ErrorViews';
import { PageHeader } from '../../layouts/AppShell';
import { useToast } from '../../context/ToastContext';
import { api, qs } from '../../lib/api';
import { useApi } from '../../lib/hooks';
import { browserTimezone, fmtTimeZone, todayIn } from '../../lib/time';

const OPTIONS = [
  ['present', 'Present', 'bg-emerald-600'],
  ['late', 'Late', 'bg-amber-500'],
  ['absent', 'Absent', 'bg-red-600'],
  ['excused', 'Excused', 'bg-sky-600'],
];

export default function AdminAttendance() {
  const toast = useToast();
  const batches = useApi('/admin/batches');
  const list = (batches.data?.batches ?? []).filter((b) => b.isActive);
  const academyTz = list[0]?.timezone;
  const [batchId, setBatchId] = useState('');
  const [date, setDate] = useState('');
  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!batchId && list.length) setBatchId(String(list[0].id));
    if (!date && academyTz) setDate(todayIn(academyTz));
  }, [list, batchId, date, academyTz]);

  const roster = useApi(batchId && date ? `/admin/attendance${qs({ batchId, date })}` : null);
  useEffect(() => {
    if (roster.data) setMarks(Object.fromEntries(roster.data.items.map((r) => [r.studentId, r.status])));
  }, [roster.data]);

  const dirty = roster.data?.items.some((r) => (marks[r.studentId] ?? null) !== r.status);

  const markAll = (status) =>
    setMarks((m) => Object.fromEntries(roster.data.items.map((r) => [r.studentId, m[r.studentId] ?? status])));

  const save = async () => {
    const records = roster.data.items
      .filter((r) => marks[r.studentId] && marks[r.studentId] !== r.status)
      .map((r) => ({ studentId: r.studentId, status: marks[r.studentId] }));
    if (!records.length) return;
    setSaving(true);
    try {
      await api.put('/admin/attendance', { batchId: Number(batchId), date, records });
      toast.success(`Attendance saved for ${records.length} student(s)`);
      roster.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Attendance register"
        subtitle="Joins through the student portal are recorded automatically. Use this register to correct or complete records."
      />
      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="Batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            {list.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
          <Input label="Class date" type="date" value={date} max={academyTz ? todayIn(academyTz) : undefined} onChange={(e) => setDate(e.target.value)} />
          <div className="flex items-end gap-2">
            <Button variant="secondary" disabled={!roster.data?.items.length} onClick={() => markAll('present')}>Unmarked → present</Button>
          </div>
        </div>
      </Card>

      {roster.error && roster.data ? <ErrorState error={roster.error} onRetry={roster.reload} className="mb-4" compact /> : null}
      {roster.error && !roster.data ? (
        <ErrorState error={roster.error} onRetry={roster.reload} />
      ) : (
        <Card>
          {batches.loading || (roster.loading && !roster.data) ? (
            <Spinner />
          ) : !roster.data?.items.length ? (
            <EmptyState icon={CalendarCheck} title="No students in this batch" />
          ) : (
            <>
              {!roster.data.session && (
                <Alert tone="amber" className="m-4">This batch is not scheduled on the selected date.</Alert>
              )}
              <Table>
                <thead><tr><Th>Roll</Th><Th>Student</Th><Th>Joined</Th><Th>Status</Th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {roster.data.items.map((r) => (
                    <tr key={r.studentId}>
                      <Td className="font-mono">#{String(r.rollNumber).padStart(2, '0')}</Td>
                      <Td className="font-medium text-slate-900">{r.fullName}</Td>
                      <Td className="text-xs text-slate-500">{r.joinedAt ? fmtTimeZone(r.joinedAt, browserTimezone()) : '—'}</Td>
                      <Td>
                        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={`Attendance for ${r.fullName}`}>
                          {OPTIONS.map(([value, label, color]) => (
                            <button
                              key={value}
                              role="radio"
                              aria-checked={marks[r.studentId] === value}
                              onClick={() => setMarks((m) => ({ ...m, [r.studentId]: value }))}
                              className={cx(
                                'rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
                                marks[r.studentId] === value ? `${color} text-white ring-transparent` : 'bg-surface text-slate-600 ring-slate-300 hover:bg-slate-50',
                              )}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <div className="flex justify-end border-t border-slate-100 p-4">
                <Button onClick={save} loading={saving} disabled={!dirty}>Save attendance</Button>
              </div>
            </>
          )}
        </Card>
      )}
    </>
  );
}
