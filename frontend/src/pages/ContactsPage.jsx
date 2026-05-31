import { useEffect, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import Input from "../components/Input";
import { contactsApi } from "../services/api";
import { FaTrash, FaExclamationTriangle } from "react-icons/fa";

// Simple toast notification component
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`fixed bottom-4 right-4 rounded-2xl px-6 py-4 shadow-lg flex items-center gap-3 animation-fade-in z-50 ${
      type === "success" 
        ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-200" 
        : "bg-red-500/20 border border-red-500/40 text-red-200"
    }`}>
      <div className="text-xl">
        {type === "success" ? "✅" : "❌"}
      </div>
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
};

// Delete confirmation modal component
const DeleteConfirmationModal = ({ isOpen, contactName, isDeleting, onConfirm, onCancel }) => {
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape" && !isDeleting) {
        onCancel();
      }
    };
    
    if (isOpen) {
      document.addEventListener("keydown", handleEsc);
      document.body.style.overflow = "hidden";
    }
    
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, isDeleting, onCancel]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop with blur */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-200"
        onClick={() => !isDeleting && onCancel()}
      />
      
      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className={`w-full max-w-sm rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border border-slate-700/50 shadow-2xl transform transition-all duration-300 ${
          isOpen ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}>
          {/* Header with icon */}
          <div className="flex flex-col items-center gap-4 px-6 py-8 border-b border-slate-700/30">
            <div className="rounded-full bg-red-500/20 border border-red-500/30 p-4">
              <FaExclamationTriangle className="h-6 w-6 text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-white">Delete Contact?</h2>
          </div>

          {/* Content */}
          <div className="px-6 py-6">
            <p className="text-slate-300 text-center leading-6">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-white">{contactName}</span> from your emergency contacts?
            </p>
            <p className="text-slate-400 text-sm text-center mt-4">
              This action cannot be undone.
            </p>
          </div>

          {/* Buttons */}
          <div className="flex flex-col gap-3 border-t border-slate-700/30 px-6 py-6 sm:flex-row-reverse">
            <button
              onClick={onConfirm}
              disabled={isDeleting}
              className="flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-3 text-white font-semibold shadow-lg shadow-red-500/30 transition-all duration-200 hover:shadow-xl hover:shadow-red-500/50 disabled:opacity-75 disabled:cursor-not-allowed active:scale-95"
            >
              {isDeleting ? (
                <>
                  <div className="h-4 w-4 border-2 border-red-300 border-t-white rounded-full animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <FaTrash className="h-4 w-4" />
                  <span>Delete Contact</span>
                </>
              )}
            </button>
            <button
              onClick={onCancel}
              disabled={isDeleting}
              className="w-full rounded-xl border border-slate-600/50 bg-slate-800/50 px-4 py-3 text-slate-200 font-semibold transition-all duration-200 hover:bg-slate-700/50 hover:border-slate-500/50 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animation-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </>
  );
};

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [form, setForm] = useState({ name: "", phone: "", email: "", whatsapp: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, contactId: null, contactName: "" });
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const loadContacts = async () => {
    try {
      const res = await contactsApi.list();
      setContacts(res.data);
    } catch (error) {
      setMessage({ type: "error", text: "Unable to load contacts." });
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      await contactsApi.create(form);
      setForm({ name: "", phone: "", email: "", whatsapp: "" });
      await loadContacts();
      setMessage({ type: "success", text: "Contact saved successfully." });
    } catch (error) {
      const serverMessage =
        error.response?.data?.detail ||
        error.response?.data?.name?.[0] ||
        error.response?.data?.phone?.[0] ||
        error.response?.data?.email?.[0] ||
        error.response?.data?.whatsapp?.[0] ||
        error.message ||
        "Unable to save contact.";
      setMessage({ type: "error", text: String(serverMessage) });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id, name) => {
    setDeleteModal({ isOpen: true, contactId: id, contactName: name });
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await contactsApi.remove(deleteModal.contactId);
      await loadContacts();
      setDeleteModal({ isOpen: false, contactId: null, contactName: "" });
      setToast({ type: "success", message: "Contact deleted successfully." });
    } catch (error) {
      setToast({ 
        type: "error", 
        message: error.response?.data?.detail || error.message || "Unable to delete contact." 
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteModal({ isOpen: false, contactId: null, contactName: "" });
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        contactName={deleteModal.contactName}
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
      <Card className="space-y-4">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Emergency contacts</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">Manage trusted circles</h2>
        </div>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="WhatsApp" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Saving..." : "Save contact"}
            </Button>
          </div>
        </form>
        {message && (
          <div className={`rounded-3xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-600/10 text-emerald-200" : "bg-red-600/10 text-red-200"}`}>
            {message.text}
          </div>
        )}
      </Card>
      <section className="grid gap-4">
        {contacts.map((contact) => (
          <Card key={contact.id} className="rounded-3xl p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{contact.name}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{contact.phone}</p>
                {contact.email && <p className="text-sm text-slate-500 dark:text-slate-400">{contact.email}</p>}
              </div>
              <div className="flex flex-col items-start gap-3 sm:items-end">
                <div className="text-right text-xs text-slate-500 dark:text-slate-400">WhatsApp: {contact.whatsapp || "N/A"}</div>
                  <Button
                    type="button"
                    variant="danger"
                    className="gap-2"
                    onClick={() => handleDeleteClick(contact.id, contact.name)}
                    disabled={loading || isDeleting}
                  >
                    <FaTrash className="h-4 w-4" />
                  Delete
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </section>
    </div>
  );
}
