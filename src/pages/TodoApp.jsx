import { useState, useEffect, useCallback } from "react";
import api from "../api/axiosInstance";
import "./TodoApp.css";

function TodoApp() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");

  // State untuk Form (Create & Update)
  const initialFormState = {
    title: "",
    description: "",
    priority: "medium",
    dueDate: "",
  };
  const [formData, setFormData] = useState(initialFormState);
  const [editId, setEditId] = useState(null); // Jika null berarti mode Tambah, jika ada ID berarti mode Edit

  // ==========================================
  // 1. READ: Fetch Semua Todo dari NestJS
  // ==========================================
  const fetchTodos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Pastikan TIDAK ADA baris await new Promise(...) di sini! Langsung tembak API:
      const response = await api.get("/api/v1/todos");

      setTodos(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Gagal mengambil data dari server NestJS.",
      );
      showToast("Gagal menghubungi server database", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  // Pastikan useEffect ini ADA dan TIDAK terhapus/ter-comment:
  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  // Handle Perubahan Input Form
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // POST & PUT: Submit Form (Tambah atau Simpan Edit)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    try {
      setError(null);
      // Bersihkan dueDate jika kosong agar tidak error validasi di backend
      const payload = { ...formData };
      if (!payload.dueDate) delete payload.dueDate;

      if (editId) {
        // Mode Update (PUT)
        const response = await api.put(`/api/v1/todos/${editId}`, payload);
        setTodos(
          todos.map((todo) => (todo.id === editId ? response.data : todo)),
        );
        setEditId(null);
      } else {
        // Mode Create (POST)
        const response = await api.post("/api/v1/todos", payload);
        setTodos([...todos, response.data]);
      }
      setFormData(initialFormState); // Reset form
    } catch (err) {
      setError(err.response?.data?.message?.[0] || "Gagal menyimpan data Todo");
    }
  };

  // PUT: Toggle Status Selesai/Belum
  const handleToggleComplete = async (id, currentStatus) => {
    try {
      const response = await api.put(`/api/v1/todos/${id}`, {
        completed: !currentStatus,
      });
      setTodos(todos.map((todo) => (todo.id === id ? response.data : todo)));
    } catch (err) {
      setError("Gagal memperbarui status Todo");
    }
  };

  // Persiapan Edit: Masukkan data ke Form
  const handleEditClick = (todo) => {
    setEditId(todo.id);
    setFormData({
      title: todo.title,
      description: todo.description || "",
      priority: todo.priority,
      dueDate: todo.dueDate || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" }); // Scroll ke atas menuju form
  };

  // Batal Edit
  const handleCancelEdit = () => {
    setEditId(null);
    setFormData(initialFormState);
  };

  // DELETE: Hapus Todo
  const handleDelete = async (id) => {
    if (!window.confirm("Yakin ingin menghapus Todo ini?")) return;
    try {
      await api.delete(`/api/v1/todos/${id}`);
      setTodos(todos.filter((todo) => todo.id !== id));
      if (editId === id) handleCancelEdit(); // Batal edit jika data yang sedang diedit dihapus
    } catch (err) {
      setError("Gagal menghapus Todo");
    }
  };

  // Filter Data
  const filteredTodos = todos.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  });

  return (
    <div className="app-container">
      <h1 className="header-title">Manajemen Tugas (Todo)</h1>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Form CRUD */}
      <div className="form-card">
        <h2>{editId ? "✏️ Edit Tugas" : "📝 Tambah Tugas Baru"}</h2>
        <form onSubmit={handleSubmit} className="todo-form">
          <div className="form-group">
            <label>Judul Tugas *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Contoh: Mencuci Seprai"
              required
            />
          </div>

          <div className="form-group">
            <label>Deskripsi</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Detail tugas..."
            ></textarea>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Prioritas</label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
              >
                <option value="low">Rendah (Low)</option>
                <option value="medium">Sedang (Medium)</option>
                <option value="high">Tinggi (High)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Tenggat Waktu (Due Date)</label>
              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary">
              {editId ? "Simpan Perubahan" : "Tambah Tugas"}
            </button>
            {editId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="btn-secondary"
              >
                Batal Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Filter & List */}
      <div className="list-container">
        <div className="filter-group">
          <button
            onClick={() => setFilter("all")}
            className={filter === "all" ? "active" : ""}
          >
            Semua
          </button>
          <button
            onClick={() => setFilter("active")}
            className={filter === "active" ? "active" : ""}
          >
            Aktif
          </button>
          <button
            onClick={() => setFilter("completed")}
            className={filter === "completed" ? "active" : ""}
          >
            Selesai
          </button>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Sedang memuat data tugas dari server NestJS...</p>
          </div>
        ) : filteredTodos.length === 0 ? (
          <div className="empty-state">Belum ada tugas di kategori ini.</div>
        ) : (
          <div className="todo-grid">
            {filteredTodos.map((todo) => (
              <div
                key={todo.id}
                className={`todo-card ${todo.completed ? "is-completed" : ""}`}
              >
                <div className="todo-header">
                  <div className="todo-title-group">
                    <input
                      type="checkbox"
                      checked={todo.completed}
                      onChange={() =>
                        handleToggleComplete(todo.id, todo.completed)
                      }
                    />
                    <h3 className="todo-title">{todo.title}</h3>
                  </div>
                  <span className={`badge priority-${todo.priority}`}>
                    {todo.priority}
                  </span>
                </div>

                {todo.description && (
                  <p className="todo-desc">{todo.description}</p>
                )}

                <div className="todo-footer">
                  <span className="todo-date">
                    📅 {todo.dueDate ? todo.dueDate : "Tidak ada tenggat"}
                  </span>
                  <div className="action-buttons">
                    <button
                      onClick={() => handleEditClick(todo)}
                      className="btn-icon edit"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(todo.id)}
                      className="btn-icon delete"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default TodoApp;
