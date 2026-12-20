import { useEffect, useMemo, useState } from 'react';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import api, { parseError } from '../../services/api';
import Page from '../Page';
import Button from '../ui/Button';
import DataTable from '../ui/DataTable';
import { ConfirmDialog } from '../ui/Modal';
import Pagination from '../ui/Pagination';
import { SearchInput, SelectField } from '../ui/Fields';
import { EmptyState, ErrorState } from '../ui/States';
import { RowSkeletons } from '../ui/Skeleton';
import FormModal from './FormModal';
import { crumbs as mkCrumbs, toFormData } from './format';

const resolve = (v, ...args) => (typeof v === 'function' ? v(...args) : v);

/**
 * Generic admin CRUD screen.
 * endpoint: '/academics/branches/' (trailing slash). paginated: DRF {count,results}.
 * extras: () => Promise<ctx>  (lookup data for filters/forms)
 * columns(ctx) -> DataTable columns; fields(values, ctx, editing) -> FormModal fields.
 */
export default function ResourceManager({
  label, title, subtitle, endpoint, columns, fields, extras, filters = [], paginated = false, searchable = false,
  searchPlaceholder = 'Search…', initialValues = {}, toForm, toPayload, multipart = false, canCreate = true,
  canEdit = true, canDelete = true, createLabel = 'Add new', singular = 'record', deleteLabel = 'Delete',
  softDelete = false, activeToggle = false, rowActions, embedded = false, headerActions, empty, wide = false,
  version = 0, pageSize,
}) {
  const toast = useToast();
  const ctxState = useFetch(() => (extras ? extras() : Promise.resolve({})), []);
  const ctx = ctxState.data || {};
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [fv, setFv] = useState({});
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [editing, setEditing] = useState(null); // row | 'new' | null
  const [removing, setRemoving] = useState(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const filterList = resolve(filters, ctx, fv) || [];
  const params = useMemo(() => {
    const p = {};
    filterList.forEach((f) => { if (!f.local && fv[f.name] !== undefined && fv[f.name] !== '') p[f.name] = fv[f.name]; });
    if (searchable && dq) p.q = dq;
    if (paginated) { p.page = page; if (pageSize) p.page_size = pageSize; }
    return p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(fv), dq, page, searchable, paginated, pageSize]);

  const list = useFetch(() => api.get(endpoint, { params }).then((r) => r.data), [endpoint, JSON.stringify(params), tick, version]);
  useEffect(() => { setPage(1); }, [dq, JSON.stringify(fv)]);

  const rows = paginated ? list.data?.results || [] : list.data || [];
  const reload = () => setTick((t) => t + 1);
  const reloadAll = () => { reload(); ctxState.reload(); };

  const setFilter = (f, value) => setFv((s) => {
    const next = { ...s, [f.name]: value };
    (f.resets || []).forEach((n) => { next[n] = ''; });
    return next;
  });

  const submit = async (values) => {
    const isEdit = editing && editing !== 'new';
    const payload = toPayload ? toPayload(values, isEdit, ctx) : values;
    const body = multipart ? toFormData(payload) : payload;
    if (isEdit) await api.patch(`${endpoint}${editing.id}/`, body); else await api.post(endpoint, body);
    toast.success(isEdit ? `${singular} updated.` : `${singular} created.`);
    setEditing(null); reloadAll();
  };

  const patch = async (row, data, msg) => {
    try { await api.patch(`${endpoint}${row.id}/`, data); toast.success(msg); reloadAll(); } catch (e) { toast.error(parseError(e).message); }
  };

  const confirmRemove = async () => {
    setRemoveBusy(true);
    try { await api.delete(`${endpoint}${removing.id}/`); toast.success(softDelete ? `${singular} deactivated.` : `${singular} deleted.`); setRemoving(null); reloadAll(); } catch (e) {
      toast.error(parseError(e).message); setRemoving(null);
    } finally { setRemoveBusy(false); }
  };

  const baseColumns = resolve(columns, ctx) || [];
  const allColumns = [...baseColumns, {
    key: '_actions', header: <span className="sr-only">Actions</span>, className: 'text-right whitespace-nowrap',
    render: (row) => (
      <div className="flex justify-end gap-1">
        {rowActions?.(row, { reload: reloadAll, ctx, patch })}
        {activeToggle && 'is_active' in row && (
          <Button variant="ghost" size="sm" icon={row.is_active ? 'toggle_on' : 'toggle_off'} title={row.is_active ? 'Deactivate' : 'Activate'}
            onClick={() => patch(row, { is_active: !row.is_active }, row.is_active ? 'Deactivated.' : 'Activated.')}>{row.is_active ? 'Disable' : 'Enable'}</Button>
        )}
        {canEdit && <Button variant="ghost" size="sm" icon="edit" aria-label={`Edit ${row.title || row.name || row.code || ''}`} onClick={() => setEditing(row)}>Edit</Button>}
        {canDelete && softDelete && !row.is_active && <Button variant="ghost" size="sm" icon="restore" onClick={() => patch(row, { is_active: true }, `${singular} reactivated.`)}>Reactivate</Button>}
        {canDelete && (!softDelete || row.is_active) && (
          <Button variant="ghost" size="sm" icon={softDelete ? 'person_off' : 'delete'} className="!text-light-error" onClick={() => setRemoving(row)}>{deleteLabel}</Button>
        )}
      </div>
    ),
  }];

  const isEdit = editing && editing !== 'new';
  const formInitial = isEdit ? (toForm ? toForm(editing, ctx) : { ...editing }) : initialValues;
  const newBtn = canCreate && <Button icon="add" onClick={() => setEditing('new')}>{createLabel}</Button>;

  const body = (
    <>
      {(filterList.length > 0 || searchable) && (
        <div className="flex flex-wrap items-end gap-gutter-md">
          {searchable && <SearchInput value={q} onChange={setQ} placeholder={searchPlaceholder} className="w-full sm:w-72" />}
          {filterList.map((f) => (
            <SelectField key={f.name} className="w-full sm:w-44" placeholder={f.placeholder || f.label} options={f.options || []} value={fv[f.name] ?? ''}
              aria-label={f.label} onChange={(e) => setFilter(f, e.target.value)} />
          ))}
          {embedded && <div className="sm:ml-auto">{newBtn}</div>}
        </div>
      )}
      {list.loading && !list.data ? <RowSkeletons /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : rows.length === 0 ? (
        empty || <EmptyState icon="inbox" title={`No ${singular}s found`} action={canCreate ? <Button icon="add" onClick={() => setEditing('new')}>{createLabel}</Button> : null}>Try adjusting the filters{canCreate ? ' or add a new one' : ''}.</EmptyState>
      ) : (
        <div className={list.loading ? 'opacity-60 transition-opacity' : ''}>
          <DataTable columns={allColumns} rows={rows} />
          {paginated && <Pagination page={page} count={list.data?.count || 0} pageSize={pageSize || 20} onPage={setPage} />}
        </div>
      )}
      <FormModal open={!!editing} wide={wide} title={isEdit ? `Edit ${singular}` : createLabel} initial={formInitial}
        fields={(values) => resolve(fields, values, ctx, isEdit)} submitLabel={isEdit ? 'Save changes' : 'Create'}
        onSubmit={submit} onClose={() => setEditing(null)} />
      <ConfirmDialog open={!!removing} title={`${deleteLabel} ${singular}?`} loading={removeBusy} confirmLabel={deleteLabel}
        message={softDelete ? 'The account is kept but can no longer sign in. You can reactivate it later.' : 'This cannot be undone. Related records may be removed too.'}
        onConfirm={confirmRemove} onClose={() => setRemoving(null)} />
    </>
  );

  if (embedded) return <div className="flex flex-col gap-gutter-md">{body}</div>;
  return (
    <Page crumbs={mkCrumbs(label)} title={title} subtitle={subtitle} wide={wide} actions={<>{headerActions}{newBtn}</>}>
      {body}
    </Page>
  );
}
