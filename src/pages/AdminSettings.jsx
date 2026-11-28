import { useEffect, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { adminApi, api } from "../api";

const emptySettings = {
  school_name: "",
  site_name: "",
  logo: "",
  favicon: "",
  address: "",
  phone: "",
  email: "",
  motto: "",
  principal_name: "",
  principal_phone: "",
  currency: "NGN",
};

const fields = [
  {
    name: "school_name",
    label: "School Name",
    placeholder: "Enter the official school name",
    required: true,
  },
  {
    name: "site_name",
    label: "Website / Site Name",
    placeholder: "Enter the website name",
  },
  {
    name: "address",
    label: "School Address",
    placeholder: "Enter school's full address",
    wide: true,
  },
  {
    name: "phone",
    label: "School Phone",
    placeholder: "Enter school phone number",
  },
  {
    name: "email",
    label: "School Email",
    placeholder: "school@example.com",
    type: "email",
  },
  {
    name: "motto",
    label: "School Motto",
    placeholder: "Enter school motto",
    wide: true,
  },
  {
    name: "principal_name",
    label: "Principal's Name",
    placeholder: "Enter principal's name",
  },
  {
    name: "principal_phone",
    label: "Principal's Phone",
    placeholder: "Enter principal's phone number",
  },
];

const getImageUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${window.location.origin}${path.startsWith("/") ? "" : "/"}${path}`;
};

export default function AdminSettings() {
  const [form, setForm] = useState(emptySettings);
  const [logoFile, setLogoFile] = useState(null);
  const [faviconFile, setFaviconFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [faviconPreview, setFaviconPreview] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      if (logoPreview.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
      if (faviconPreview.startsWith("blob:"))
        URL.revokeObjectURL(faviconPreview);
    };
  }, [logoPreview, faviconPreview]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await adminApi.getSettings();

      if (!response.data?.success) {
        throw new Error(
          response.data?.error || "Unable to load school settings.",
        );
      }

      const settings = response.data.settings || {};

      setForm({
        ...emptySettings,
        ...Object.fromEntries(
          Object.keys(emptySettings).map((key) => [
            key,
            settings[key] ?? emptySettings[key],
          ]),
        ),
      });

      setLogoFile(null);
      setFaviconFile(null);
      setLogoPreview(getImageUrl(settings.logo));
      setFaviconPreview(getImageUrl(settings.favicon));
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to load school information.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setSuccess("");
  };

  const handleImageChange = (event, type) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isLogo = type === "logo";

    const allowedTypes = isLogo
      ? ["image/png", "image/jpeg", "image/webp"]
      : ["image/png", "image/jpeg", "image/x-icon", "image/vnd.microsoft.icon"];

    if (!allowedTypes.includes(file.type)) {
      setError(
        isLogo
          ? "Logo must be PNG, JPG, JPEG or WEBP."
          : "Favicon must be ICO, PNG, JPG or JPEG.",
      );
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    const preview = URL.createObjectURL(file);

    if (isLogo) {
      setLogoFile(file);
      setLogoPreview(preview);
    } else {
      setFaviconFile(file);
      setFaviconPreview(preview);
    }

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const formData = new FormData();

      Object.keys(emptySettings).forEach((key) => {
        if (key !== "logo" && key !== "favicon") {
          formData.append(key, form[key] ?? "");
        }
      });

      if (logoFile) formData.append("logo", logoFile);
      if (faviconFile) formData.append("favicon", faviconFile);

      const response = await api.post("/admin_settings.php", formData);

      if (!response.data?.success) {
        throw new Error(
          response.data?.error || "Unable to save school settings.",
        );
      }

      const settings = response.data.settings || {};

      setForm({
        ...emptySettings,
        ...Object.fromEntries(
          Object.keys(emptySettings).map((key) => [
            key,
            settings[key] ?? form[key] ?? emptySettings[key],
          ]),
        ),
      });

      setLogoFile(null);
      setFaviconFile(null);
      setLogoPreview(getImageUrl(settings.logo));
      setFaviconPreview(getImageUrl(settings.favicon));

      setSuccess(
        response.data.message || "School information saved successfully.",
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to save school information.",
      );
    } finally {
      setSaving(false);
    }
  };

  const renderField = (field) => (
    <div key={field.name} className={field.wide ? "sm:col-span-2" : ""}>
      <label
        htmlFor={field.name}
        className="mb-2 block text-sm font-medium text-gray-700"
      >
        {field.label}
        {field.required && <span className="ml-1 text-red-500">*</span>}
      </label>

      <input
        id={field.name}
        name={field.name}
        type={field.type || "text"}
        value={form[field.name]}
        onChange={handleChange}
        placeholder={field.placeholder}
        required={field.required}
        className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none transition focus:ring-2 focus:ring-green-600"
      />
    </div>
  );

  return (
    <AppLayout title="School Settings">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            School Information
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure your school's identity, branding and contact information.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Loading school information...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* SCHOOL IDENTITY */}
            <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-gray-800">
                School Identity
              </h2>
              <p className="mt-1 mb-5 text-sm text-gray-500">
                Basic name and branding information.
              </p>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {fields.slice(0, 2).map(renderField)}
              </div>

              {/* SCHOOL LOGO UPLOAD */}
              {/* SCHOOL LOGO UPLOAD */}
              <div className="mt-6">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  School Logo
                </label>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl bg-gray-100 p-3">
                    {logoPreview ? (
                      <img
                        key={logoPreview}
                        src={logoPreview}
                        alt="School logo"
                        className="h-full w-full object-contain"
                        onLoad={() => console.log("Logo loaded:", logoPreview)}
                        onError={() => {
                          console.error("Logo failed to load:", logoPreview);
                        }}
                      />
                    ) : (
                      <span className="text-xs text-gray-400">
                        No logo selected
                      </span>
                    )}
                  </div>

                  <div className="flex-1">
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      onChange={(event) => handleImageChange(event, "logo")}
                      className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700"
                    />

                    <p className="mt-2 text-xs text-gray-500">
                      PNG, JPG, JPEG or WEBP. Maximum 5 MB.
                    </p>

                    {logoFile && (
                      <p className="mt-1 text-xs text-green-700">
                        Selected: {logoFile.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              {/* FAVICON UPLOAD */}
              <div className="mt-6">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  School Favicon
                </label>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-gray-100 p-3">
                    {faviconPreview ? (
                      <img
                        src={faviconPreview}
                        alt="School favicon"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-gray-400">No icon</span>
                    )}
                  </div>

                  <div className="flex-1">
                    <input
                      type="file"
                      accept=".ico,.png,.jpg,.jpeg,image/png,image/jpeg,image/x-icon,image/vnd.microsoft.icon"
                      onChange={(event) => handleImageChange(event, "favicon")}
                      className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700"
                    />
                    <p className="mt-2 text-xs text-gray-500">
                      ICO, PNG, JPG or JPEG. Maximum 5 MB.
                    </p>
                    {faviconFile && (
                      <p className="mt-1 text-xs text-green-700">
                        {faviconFile.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* CONTACT INFORMATION */}
            <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-gray-800">
                Contact Information
              </h2>
              <p className="mt-1 mb-5 text-sm text-gray-500">
                School contact details and location.
              </p>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {fields.slice(2, 5).map(renderField)}
              </div>
            </section>

            {/* SCHOOL LEADERSHIP */}
            <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-gray-800">
                School Leadership
              </h2>
              <p className="mt-1 mb-5 text-sm text-gray-500">
                Principal details and the school's motto.
              </p>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {fields.slice(5).map(renderField)}
              </div>
            </section>

            {/* REGIONAL PREFERENCES */}
            <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-gray-800">
                Regional Preferences
              </h2>
              <p className="mt-1 mb-5 text-sm text-gray-500">
                Choose the currency used by the school.
              </p>

              <div className="max-w-sm">
                <label
                  htmlFor="currency"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  School Currency
                </label>

                <select
                  id="currency"
                  name="currency"
                  value={form.currency}
                  onChange={handleChange}
                  className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-green-600"
                >
                  <option value="NGN">Nigerian Naira (NGN ₦)</option>
                  <option value="USD">US Dollar (USD $)</option>
                  <option value="GBP">British Pound (GBP £)</option>
                  <option value="GHS">Ghanaian Cedi (GHS ₵)</option>
                </select>
              </div>
            </section>

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={loadSettings}
                disabled={saving}
                className="rounded-xl bg-gray-100 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-60"
              >
                Reload
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Uploading & Saving..." : "Save School Settings"}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
