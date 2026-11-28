export default function DynamicField({ field, value, onChange }) {
  const commonClass =
    "w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary focus:outline-none";

  return (
    <div className="flex flex-col">
      <label className="text-sm font-semibold mb-1">
        {field.label}
        {field.is_required ? (
          <span className="text-red-500 ml-0.5">*</span>
        ) : null}
      </label>

      {field.field_type === "text" && (
        <input
          type="text"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={commonClass}
        />
      )}

      {field.field_type === "number" && (
        <input
          type="number"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={commonClass}
        />
      )}

      {field.field_type === "email" && (
        <input
          type="email"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={commonClass}
        />
      )}

      {field.field_type === "tel" && (
        <input
          type="tel"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={commonClass}
        />
      )}

      {field.field_type === "date" && (
        <input
          type="date"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={commonClass}
        />
      )}

      {field.field_type === "select" && (
        <select
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={commonClass}
        >
          <option value="">-- select --</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {field.field_type === "textarea" && (
        <textarea
          rows="3"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className={commonClass}
        />
      )}

      {field.field_type === "checkbox" && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
          />
          Yes
        </label>
      )}
    </div>
  );
}
