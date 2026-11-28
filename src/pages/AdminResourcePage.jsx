import { useCallback, useEffect, useState } from "react";
import AppLayout from "../layouts/AppLayout";

export default function AdminResourcePage({
  title,
  description,
  load,
  create,
  update,
  remove,
  resourceKey,
  fields,
  columns,
  initialValues,
  rowActions = [],
}) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(initialValues);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRows = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await load();
      const data = response.data;
      const list = Array.isArray(data) ? data : (data?.[resourceKey] ?? data?.items ?? data?.data ?? []);
      setRows(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.response?.data?.error || `Unable to load ${title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  }, [load, resourceKey, title]);

  useEffect(() => { loadRows(); }, [loadRows]);

  const startCreate = () => {
    setEditingId(null);
    setForm({ ...initialValues });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setForm({ ...initialValues, ...row });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      const response = editingId ? await update(editingId, form) : await create(form);
      if (response.data?.success === false) throw new Error(response.data.error || "Unable to save record.");
      setSuccess(response.data?.message || `${title} ${editingId ? "updated" : "created"} successfully.`);
      setShowForm(false);
      await loadRows();
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Unable to save record.");
    } finally {
      setSaving(false);
    }
  };

  const deleteRow = async (row) => {
    if (!window.confirm(`Delete this ${title.toLowerCase()} record?`)) return;
    try {
      setError("");
      const response = await remove(row.id);
      if (response.data?.success === false) throw new Error(response.data.error || "Unable to delete record.");
      setSuccess(response.data?.message || "Record deleted successfully.");
      await loadRows();
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Unable to delete record.");
    }
  };

  const changeField = (name, value) => setForm((previous) => ({ ...previous, [name]: value }));

  const runRowAction = async (row, action) => {
    try {
      setError("");
      const response = await action.run(row.id);
      if (response.data?.success === false) throw new Error(response.data.error || "Action failed.");
      setSuccess(response.data?.message || action.successMessage || "Record updated successfully.");
      await loadRows();
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Action failed.");
    }
  };

  return (
    <AppLayout title={title}>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">School administration</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-800">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>
          <button onClick={startCreate} className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800">+ Add New</button>
        </div>
        {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {success && <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}

        {showForm && (
          <form onSubmit={submit} className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold text-slate-800">{editingId ? "Edit" : "Add"} {title}</h2><p className="text-sm text-slate-500">Complete the information below.</p></div>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 hover:bg-slate-200">Close</button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map((field) => (
                <label key={field.name} className={`block ${field.wide ? "sm:col-span-2 lg:col-span-3" : ""}`}>
                  <span className="mb-2 block text-sm font-medium text-slate-700">{field.label}{field.required && <span className="text-red-500"> *</span>}</span>
                  {field.type === "select" ? (
                    <select required={field.required} value={form[field.name] ?? ""} onChange={(e) => changeField(field.name, e.target.value)} className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-emerald-600">
                      <option value="">Select {field.label}</option>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  ) : field.type === "checkbox" ? (
                    <span className="flex min-h-11 items-center gap-3 rounded-xl bg-slate-50 px-4 py-3"><input type="checkbox" checked={Boolean(Number(form[field.name]) || form[field.name] === true)} onChange={(e) => changeField(field.name, e.target.checked ? 1 : 0)} className="h-4 w-4 accent-emerald-700" /><span className="text-sm text-slate-600">{field.help || field.label}</span></span>
                  ) : (
                    <input type={field.type || "text"} min={field.min} max={field.max} step={field.step} required={field.required} value={form[field.name] ?? ""} onChange={(e) => changeField(field.name, e.target.value)} placeholder={field.placeholder || "Enter " + field.label.toLowerCase()} className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-emerald-600" />
                  )}
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-3"><button type="button" onClick={() => setShowForm(false)} className="rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-700">Cancel</button><button disabled={saving} className="rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving..." : "Save"}</button></div>
          </form>
        )}

        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6"><div><h2 className="font-bold text-slate-800">Records</h2><p className="text-xs text-slate-500">{rows.length} record(s)</p></div><button onClick={loadRows} className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 hover:bg-slate-200">Refresh</button></div>
          {loading ? <div className="p-10 text-center text-sm text-slate-500">Loading records...</div> : rows.length === 0 ? <div className="p-10 text-center"><div className="text-3xl">📋</div><p className="mt-2 font-semibold text-slate-700">No records yet</p><p className="mt-1 text-sm text-slate-500">Use Add New to create your first record.</p></div> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{columns.map((column) => <th key={column.key} className="px-5 py-3 font-semibold">{column.label}</th>)}<th className="px-5 py-3 text-right font-semibold">Actions</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id} className="hover:bg-slate-50">{columns.map((column) => <td key={column.key} className="px-5 py-4 text-slate-700">{column.render ? column.render(row) : (row[column.key] ?? "—")}</td>)}<td className="px-5 py-4"><div className="flex justify-end gap-2">{rowActions.filter(action => !action.show || action.show(row)).map(action => <button key={action.label} onClick={() => runRowAction(row, action)} className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100">{action.label}</button>)}<button onClick={() => startEdit(row)} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Edit</button><button onClick={() => deleteRow(row)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100">Delete</button></div></td></tr>)}</tbody></table></div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
