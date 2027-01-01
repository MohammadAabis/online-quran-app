import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, Card, Input, Modal, Pagination, Select, Spinner, Table, Td, Th, cx } from '../../components/ui';
import { ErrorState } from '../../components/ErrorViews';
import { PageHeader } from '../../layouts/AppShell';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { useApi, useForm, usePagedApi } from '../../lib/hooks';
import { DAY_LABELS, describeDays, fmtClock } from '../../lib/time';

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

function BatchForm({ batch, teachers, onClose, onSaved }) {
  const toast = useToast();
  const form = useForm(
    batch
      ? {
          name: batch.name,
          startTime: batch.startTime,
          endTime: batch.endTime,
          maxStudents: batch.maxStudents,
          teacherId: batch.teacherId ?? '',
          daysOfWeek: batch.daysOfWeek,
          sortOrder: batch.sortOrder,
          isActive: batch.isActive,
        }
      : { name: '', startTime: '17:00', endTime: '18:00', maxStudents: 10, teacherId: '', daysOfWeek: ALL_DAYS, isActive: true },
  );
  const { bind, values, setValues, submit, submitting, formError, errors } = form;

  const toggleDay = (d) =>
    setValues((v) => ({ ...v, daysOfWeek: v.daysOfWeek.includes(d) ? v.daysOfWeek.filter((x) => x !== d) : [...v.daysOfWeek, d].sort() }));

  const onSubmit = submit(async (v) => {
    const body = {
      name: v.name,
      startTime: v.startTime,
      endTime: v.endTime,
      maxStudents: Number(v.maxStudents),
      teacherId: v.teacherId ? Number(v.teacherId) : null,
      daysOfWeek: v.daysOfWeek,
      ...(batch ? { isActive: v.isActive, sortOrder: Number(v.sortOrder) } : {}),
    };
    if (batch) await api.put(`/admin/batches/${batch.id}`, body);
    else await api.post('/admin/batches', body);
    toast.success(batch ? 'Batch updated' : 'Batch created. You can now assign students to it.');
    onSaved();
    onClose();
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={batch ? `Edit ${batch.name}` : 'New batch'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={onSubmit} loading={submitting}>{batch ? 'Save changes' : 'Create batch'}</Button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && <Alert>{formError}</Alert>}
        <Input label="Batch name" placeholder="Batch 3" {...bind('name')} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Start time" type="time" hint="Academy time zone" {...bind('startTime')} />
          <Input label="End time" type="time" {...bind('endTime')} />
          <Input label="Capacity (seats)" type="number" min={1} max={100} {...bind('maxStudents')} />
          <Select label="Teacher" {...bind('teacherId')}>
            <option value="">Unassigned</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
          </Select>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium text-slate-700">Class days</p>
          <div className="flex flex-wrap gap-1.5">
            {ALL_DAYS.map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => toggleDay(d)}
                aria-pressed={values.daysOfWeek.includes(d)}
                className={cx('rounded-md px-3 py-1.5 text-sm font-medium ring-1 ring-inset', values.daysOfWeek.includes(d) ? 'bg-brand-700 text-white ring-transparent' : 'bg-surface text-slate-600 ring-slate-300')}
              >
                {DAY_LABELS[d]}
              </button>
            ))}
          </div>
          {errors.daysOfWeek && <p className="mt-1 text-xs text-red-600">{errors.daysOfWeek}</p>}
        </div>
        {batch && (
          <div className="grid grid-cols-2 gap-4">
            <Input label="Display order" type="number" min={0} {...bind('sortOrder')} hint="Lower fills first" />
            <label className="mt-6 flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" {...bind('isActive', { type: 'checkbox' })} /> Active (accepting students)
            </label>
          </div>
        )}
      </form>
    </Modal>
  );
}

export default function AdminBatches() {
  const toast = useToast();
  const { data, error, loading, reload, offset, setOffset, limit } = usePagedApi('/admin/batches', 10);
  const teachers = useApi('/admin/teachers');
  const [editing, setEditing] = useState(null); // batch | 'new' | null

  const remove = async (b) => {
    if (!window.confirm(`Delete ${b.name}? This cannot be undone.`)) return;
    try {
      await api.del(`/admin/batches/${b.id}`);
      toast.success('Batch deleted');
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <PageHeader
        title="Batches & timings"
        action={<Button onClick={() => setEditing('new')}><Plus className="size-4" /> New batch</Button>}
      />
      {error && data ? <ErrorState error={error} onRetry={reload} className="mb-4" compact /> : null}
      {error && !data ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <Card>
          {loading && !data ? (
            <Spinner />
          ) : (
            <Table>
              <thead>
                <tr><Th>Batch</Th><Th>Time ({data?.batches?.[0]?.timezone})</Th><Th>Days</Th><Th>Seats</Th><Th>Teacher</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.batches ?? []).map((b) => (
                  <tr key={b.id}>
                    <Td className="font-medium text-slate-900">{b.name}</Td>
                    <Td>{fmtClock(b.startTime)} – {fmtClock(b.endTime)}</Td>
                    <Td>{describeDays(b.daysOfWeek)}</Td>
                    <Td className="font-mono">{b.enrolled}/{b.maxStudents}</Td>
                    <Td>{b.teacherName ?? <span className="text-slate-400">Unassigned</span>}</Td>
                    <Td>{b.isActive ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}</Td>
                    <Td className="text-right whitespace-nowrap">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(b)} aria-label={`Edit ${b.name}`}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => remove(b)} disabled={b.enrolled > 0} aria-label={`Delete ${b.name}`} title={b.enrolled > 0 ? 'Move students out first' : 'Delete'}>
                        <Trash2 className="size-4" />
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          <Pagination total={data?.total ?? 0} limit={limit} offset={offset} onChange={setOffset} />
        </Card>
      )}
      {editing && (
        <BatchForm
          batch={editing === 'new' ? null : editing}
          teachers={teachers.data?.items ?? []}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </>
  );
}
