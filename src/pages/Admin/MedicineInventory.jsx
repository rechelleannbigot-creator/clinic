
import { useEffect, useMemo, useState } from "react";
import { getMedicines, saveMedicine, removeMedicine } from "../../services/clinicService";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Package,
  PackageX,
  AlertTriangle,
  X,
  CalendarDays,
  CheckCircle,
  Clock,
} from "lucide-react";
import "../../styles/MedicineInventory.css";

const emptyForm = {
  name: "",
  category: "",
  quantity: "",
  unit: "",
  expiry: "",
};

function getStockStatus(quantity) {
  if (quantity === 0) return "Out of Stock";
  if (quantity <= 30) return "Low Stock";
  return "In Stock";
}

function getExpirationStatus(expiry) {
  if (!expiry) return "No Expiry Date";

  // Compare calendar dates in local time.
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiryDate = new Date(`${expiry}T00:00:00`);

  if (Number.isNaN(expiryDate.getTime())) {
    return "Invalid Date";
  }

  if (expiryDate < today) return "Expired";

  const daysRemaining = Math.ceil(
    (expiryDate.getTime() - today.getTime()) / 86400000
  );

  if (daysRemaining <= 90) return "Expiring Soon";

  return "Valid";
}

function formatDate(date) {
  if (!date) return "Not set";

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function MedicineInventory() {
  const [search, setSearch] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [loadingError, setLoadingError] = useState("");
  const [saving, setSaving] = useState(false);
  const [originalQuantity, setOriginalQuantity] = useState(null);
  useEffect(() => {
    let active = true;
    getMedicines().then((items) => {
      if (active) setMedicines(items.map((item) => ({ ...item, expiry: item.expirationDate })));
    }).catch((loadError) => { if (active) setLoadingError(loadError.message); });
    return () => { active = false; };
  }, []);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const filteredMedicines = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return medicines.filter((medicine) =>
      [
        medicine.id,
        medicine.name,
        medicine.category,
        medicine.unit,
        medicine.expiry,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [medicines, search]);

  const expiredCount = medicines.filter(
    (medicine) => getExpirationStatus(medicine.expiry) === "Expired"
  ).length;

  const expiringSoonCount = medicines.filter(
    (medicine) =>
      getExpirationStatus(medicine.expiry) === "Expiring Soon"
  ).length;

  const inStockCount = medicines.filter(
    (medicine) =>
      medicine.quantity > 30 &&
      getExpirationStatus(medicine.expiry) !== "Expired"
  ).length;

  const lowStockCount = medicines.filter(
    (medicine) =>
      medicine.quantity > 0 &&
      medicine.quantity <= 30
  ).length;

  const outOfStockCount = medicines.filter(
    (medicine) => medicine.quantity === 0
  ).length;

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (medicine) => {
    setEditingId(medicine.id);
    setOriginalQuantity(medicine.quantity);
    setForm({
      name: medicine.name,
      category: medicine.category,
      quantity: String(medicine.quantity),
      unit: medicine.unit,
      expiry: medicine.expiry,
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError("");

    const quantity = Number(form.quantity);

    if (
      !form.name.trim() ||
      !form.category ||
      !form.unit ||
      !form.expiry ||
      form.quantity === "" ||
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      setError("Please complete all fields using valid values.");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiryDate = new Date(`${form.expiry}T00:00:00`);

    if (
      Number.isNaN(expiryDate.getTime()) ||
      expiryDate < today
    ) {
      setError(
        "The expiration date has already passed. Please enter a valid date."
      );
      return;
    }

    const normalizedMedicine = {
      name: form.name.trim(),
      category: form.category,
      quantity,
      unit: form.unit,
      expiry: form.expiry,
    };

    setSaving(true);
    try {
      const current = medicines.find((item) => item.id === editingId);
      const saved = await saveMedicine({
        ...normalizedMedicine,
        expirationDate: normalizedMedicine.expiry,
        reorderLevel: current?.reorderLevel ?? 30,
        expectedQuantity: originalQuantity,
      }, editingId);
      const mapped = { ...saved, expiry: saved.expirationDate };
      setMedicines((previous) => editingId
        ? previous.map((item) => item.id === editingId ? mapped : item)
        : [...previous, mapped]);
      setLoadingError("");
      closeModal();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteMedicine = async (id) => {
    const medicine = medicines.find((item) => item.id === id);

    if (!medicine) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${medicine.name} (${medicine.id})?`
    );

    if (confirmed) {
      try {
        await removeMedicine(id);
        setMedicines((previous) => previous.filter((item) => item.id !== id));
        setLoadingError("");
      } catch (deleteError) {
        setLoadingError(deleteError.message);
      }
    }
  };

  return (
    <div className="medicine-page">
      {loadingError && <p role="alert">{loadingError}</p>}
      {/* Page Header */}
      <div className="medicine-header">
        <div>
          <h1>Medicine Inventory</h1>
          <p>
            Manage medicine stocks, expiration dates, and inventory records.
          </p>
        </div>

        <button
          type="button"
          className="add-medicine-btn"
          onClick={openAddModal}
        >
          <Plus size={18} />
          Add Medicine
        </button>
      </div>

      {/* Inventory Statistics */}
      <div className="medicine-stats">
        <article className="medicine-stat-card">
          <div className="medicine-stat-icon">
            <Package size={23} />
          </div>
          <div className="medicine-stat-info">
            <span>Total Medicines</span>
            <strong>{medicines.length}</strong>
          </div>
        </article>

        <article className="medicine-stat-card in-stock">
          <div className="medicine-stat-icon">
            <CheckCircle size={23} />
          </div>
          <div className="medicine-stat-info">
            <span>In Stock</span>
            <strong>{inStockCount}</strong>
          </div>
        </article>

        <article className="medicine-stat-card low-stock">
          <div className="medicine-stat-icon">
            <AlertTriangle size={23} />
          </div>
          <div className="medicine-stat-info">
            <span>Low Stock</span>
            <strong>{lowStockCount}</strong>
          </div>
        </article>

        <article className="medicine-stat-card out-of-stock">
          <div className="medicine-stat-icon">
            <PackageX size={23} />
          </div>
          <div className="medicine-stat-info">
            <span>Out of Stock</span>
            <strong>{outOfStockCount}</strong>
          </div>
        </article>

        <article className="medicine-stat-card expired">
          <div className="medicine-stat-icon">
            <AlertTriangle size={23} />
          </div>
          <div className="medicine-stat-info">
            <span>Expired</span>
            <strong>{expiredCount}</strong>
          </div>
        </article>

        <article className="medicine-stat-card expiring-soon">
          <div className="medicine-stat-icon">
            <Clock size={23} />
          </div>
          <div className="medicine-stat-info">
            <span>Expiring Soon</span>
            <strong>{expiringSoonCount}</strong>
          </div>
        </article>
      </div>

      {/* Inventory Table */}
      <div className="medicine-card">
        <div className="medicine-card-header">
          <div>
            <h2>Medicine List</h2>
            <p>
              Edit medicine details, monitor expiration, and manage stock.
            </p>
          </div>

          <div className="medicine-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search medicine..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="table-container">
          <table className="medicine-table">
            <thead>
              <tr>
                <th>Medicine ID</th>
                <th>Medicine Name</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Unit</th>
                <th>Expiration Date</th>
                <th>Expiration Status</th>
                <th>Stock Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredMedicines.length > 0 ? (
                filteredMedicines.map((medicine) => {
                  const stockStatus = getStockStatus(medicine.quantity);
                  const expirationStatus = getExpirationStatus(
                    medicine.expiry
                  );

                  return (
                    <tr key={medicine.id}>
                      <td>
                        <span className="medicine-id">
                          {medicine.id}
                        </span>
                      </td>

                      <td>
                        <strong>{medicine.name}</strong>
                      </td>

                      <td>{medicine.category}</td>

                      <td>
                        <strong>{medicine.quantity}</strong>
                      </td>

                      <td>{medicine.unit}</td>

                      <td>
                        <span className="expiry-date">
                          <CalendarDays size={15} />
                          {formatDate(medicine.expiry)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`expiration-status ${expirationStatus
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {expirationStatus === "Expired" && (
                            <AlertTriangle size={14} />
                          )}
                          {expirationStatus === "Expiring Soon" && (
                            <Clock size={14} />
                          )}
                          {expirationStatus === "Valid" && (
                            <CheckCircle size={14} />
                          )}
                          {expirationStatus}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`status ${stockStatus
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {stockStatus}
                        </span>
                      </td>

                      <td>
                        <div className="action-buttons">
                          <button
                            type="button"
                            className="edit-btn"
                            title="Edit medicine"
                            aria-label={`Edit ${medicine.name}`}
                            onClick={() => openEditModal(medicine)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="delete-btn"
                            title="Delete medicine"
                            aria-label={`Delete ${medicine.name}`}
                            onClick={() => deleteMedicine(medicine.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="9" className="empty-message">
                    <Package size={28} />
                    <span>No medicines found.</span>
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                    >
                      Clear Search
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="medicine-table-footer">
          Showing {filteredMedicines.length} of {medicines.length} medicines
        </div>
      </div>

      {/* Add / Edit Medicine Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="medicine-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="medicine-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2 id="medicine-modal-title">
                  {editingId ? "Edit Medicine" : "Add Medicine"}
                </h2>
                <p>
                  {editingId
                    ? `Update inventory details for ${editingId}.`
                    : "Enter the details of the new medicine."}
                </p>
              </div>

              <button
                type="button"
                className="close-modal"
                aria-label="Close form"
                onClick={closeModal}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && (
                <div className="medicine-form-error" role="alert">
                  <AlertTriangle size={17} />
                  {error}
                </div>
              )}

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="medicine-name">Medicine Name</label>
                  <input
                    id="medicine-name"
                    name="name"
                    type="text"
                    placeholder="Enter medicine name"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="medicine-category">Category</label>
                  <select
                    id="medicine-category"
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select category</option>
                    <option>Pain Relief</option>
                    <option>Antibiotic</option>
                    <option>Antihistamine</option>
                    <option>Vitamins</option>
                    <option>Gastrointestinal</option>
                    <option>First Aid</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="medicine-quantity">Quantity</label>
                  <input
                    id="medicine-quantity"
                    name="quantity"
                    type="number"
                    placeholder="Enter quantity"
                    min="0"
                    step="1"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="medicine-unit">Unit</label>
                  <select
                    id="medicine-unit"
                    name="unit"
                    value={form.unit}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select unit</option>
                    <option>Tablets</option>
                    <option>Capsules</option>
                    <option>Bottles</option>
                    <option>Boxes</option>
                    <option>Vials</option>
                    <option>Sachets</option>
                    <option>Tubes</option>
                    <option>Pieces</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label htmlFor="medicine-expiry">
                    Expiration Date
                  </label>
                  <input
                    id="medicine-expiry"
                    name="expiry"
                    type="date"
                    value={form.expiry}
                    min={new Date().toLocaleDateString("en-CA")}
                    onChange={handleChange}
                    required
                  />
                  <small>
                    Medicines expiring within 90 days will be marked
                    "Expiring Soon".
                  </small>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="save-btn" disabled={saving}>
                  {saving ? "Saving..." : editingId ? (
                    <>
                      <CheckCircle size={17} />
                      Save Changes
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Add Medicine
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MedicineInventory;
