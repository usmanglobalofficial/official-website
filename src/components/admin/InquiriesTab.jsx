import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import {
  MessageSquare,
  Search,
  Filter,
  Phone,
  Mail,
  Building,
  Globe,
  Trash2,
  Calendar,
  CheckCircle,
  Clock,
  Send,
  Plus,
  Loader2,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

const STATUS_CONFIG = {
  new: { label: 'New Lead', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' },
  contacted: { label: 'Contacted', color: 'bg-blue-500/10 text-blue-600 border-blue-500/30' },
  qualified: { label: 'Qualified', color: 'bg-purple-500/10 text-purple-600 border-purple-500/30' },
  closed: { label: 'Closed', color: 'bg-slate-500/10 text-slate-600 border-slate-500/30' },
};

export default function InquiriesTab() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newInquiry, setNewInquiry] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    country: '',
    message: '',
    status: 'new',
  });

  const loadInquiries = async () => {
    setLoading(true);
    try {
      const records = await base44.entities.CustomerInquiry.list('-created_date', 100);
      setInquiries(Array.isArray(records) ? records : []);
    } catch (err) {
      console.error('Failed to load inquiries', err);
      setInquiries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInquiries();
  }, []);

  const handleStatusChange = async (inquiryId, newStatus) => {
    try {
      await base44.entities.CustomerInquiry.update(inquiryId, { status: newStatus });
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiryId ? { ...item, status: newStatus } : item))
      );
    } catch (e) {
      console.error('Failed to update inquiry status', e);
    }
  };

  const handleDelete = async (inquiry) => {
    if (!confirm(`Delete inquiry from "${inquiry.name}"?`)) return;
    try {
      await base44.entities.CustomerInquiry.delete(inquiry.id);
      setInquiries((prev) => prev.filter((item) => item.id !== inquiry.id));
    } catch (e) {
      console.error('Failed to delete inquiry', e);
    }
  };

  const handleCreateInquiry = async (e) => {
    e.preventDefault();
    try {
      const created = await base44.entities.CustomerInquiry.create(newInquiry);
      setInquiries((prev) => [created, ...prev]);
      setShowAddModal(false);
      setNewInquiry({
        name: '',
        email: '',
        phone: '',
        company: '',
        country: '',
        message: '',
        status: 'new',
      });
    } catch (e) {
      console.error('Failed to create inquiry', e);
    }
  };

  const filteredInquiries = inquiries.filter((item) => {
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      (item.name && item.name.toLowerCase().includes(q)) ||
      (item.email && item.email.toLowerCase().includes(q)) ||
      (item.company && item.company.toLowerCase().includes(q)) ||
      (item.phone && item.phone.toLowerCase().includes(q)) ||
      (item.message && item.message.toLowerCase().includes(q)) ||
      (item.country && item.country.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const counts = {
    total: inquiries.length,
    new: inquiries.filter((i) => i.status === 'new').length,
    contacted: inquiries.filter((i) => i.status === 'contacted').length,
    qualified: inquiries.filter((i) => i.status === 'qualified').length,
  };

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
            Total Inquiries
          </div>
          <div className="text-2xl font-bold font-playfair text-foreground">{counts.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-xs font-medium text-emerald-600 uppercase tracking-wider mb-1">
            New Leads
          </div>
          <div className="text-2xl font-bold font-playfair text-emerald-600">{counts.new}</div>
        </div>
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-xs font-medium text-blue-600 uppercase tracking-wider mb-1">
            Contacted
          </div>
          <div className="text-2xl font-bold font-playfair text-blue-600">{counts.contacted}</div>
        </div>
        <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
          <div className="text-xs font-medium text-purple-600 uppercase tracking-wider mb-1">
            Qualified
          </div>
          <div className="text-2xl font-bold font-playfair text-purple-600">{counts.qualified}</div>
        </div>
      </div>

      {/* Action / Search Bar */}
      <div className="bg-white rounded-2xl border border-border p-4 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center shadow-sm">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by buyer name, email, company or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-border rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Statuses ({inquiries.length})</option>
              <option value="new">New ({counts.new})</option>
              <option value="contacted">Contacted ({counts.contacted})</option>
              <option value="qualified">Qualified ({counts.qualified})</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadInquiries}
            className="p-2 border border-border rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Refresh Inquiries"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary/90 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Lead
          </button>
        </div>
      </div>

      {/* Inquiry List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-border p-12 flex justify-center items-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : filteredInquiries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border p-12 text-center">
          <MessageSquare className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-foreground">No customer inquiries found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {searchQuery
              ? 'Try modifying your search term or status filter.'
              : 'Website quote requests and buyer inquiries will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredInquiries.map((inquiry) => {
            const statusInfo = STATUS_CONFIG[inquiry.status] || STATUS_CONFIG.new;
            const cleanPhone = (inquiry.phone || '').replace(/[^0-9]/g, '');

            return (
              <div
                key={inquiry.id}
                className="bg-white rounded-2xl border border-border p-5 hover:border-primary/40 transition-all shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="font-bold text-foreground text-base">{inquiry.name}</h4>
                      {inquiry.company && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                          <Building className="w-3 h-3" /> {inquiry.company}
                        </span>
                      )}
                      {inquiry.country && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                          <Globe className="w-3 h-3" /> {inquiry.country}
                        </span>
                      )}
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${statusInfo.color}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                      {inquiry.email && (
                        <a
                          href={`mailto:${inquiry.email}`}
                          className="inline-flex items-center gap-1.5 hover:text-primary transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5 text-primary" /> {inquiry.email}
                        </a>
                      )}
                      {inquiry.phone && (
                        <a
                          href={`https://wa.me/${cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 hover:text-emerald-600 transition-colors font-medium text-emerald-700"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-600" /> {inquiry.phone} (WhatsApp)
                        </a>
                      )}
                      {inquiry.created_date && (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(inquiry.created_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 p-3.5 bg-slate-50 border border-slate-100 rounded-xl text-sm text-slate-700 leading-relaxed">
                      {inquiry.message}
                    </div>
                  </div>

                  {/* Actions & Status Dropdown */}
                  <div className="flex md:flex-col items-center md:items-end gap-2 shrink-0">
                    <select
                      value={inquiry.status || 'new'}
                      onChange={(e) => handleStatusChange(inquiry.id, e.target.value)}
                      className="px-3 py-1.5 border border-border rounded-xl text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="new">Mark as New</option>
                      <option value="contacted">Mark as Contacted</option>
                      <option value="qualified">Mark as Qualified</option>
                      <option value="closed">Mark as Closed</option>
                    </select>

                    <div className="flex items-center gap-2">
                      {inquiry.phone && (
                        <a
                          href={`https://wa.me/${cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium rounded-lg border border-emerald-200 transition-colors"
                        >
                          <Send className="w-3 h-3" /> WhatsApp
                        </a>
                      )}
                      <button
                        onClick={() => handleDelete(inquiry)}
                        className="p-1.5 text-muted-foreground hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete inquiry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal for adding a manual inquiry/lead */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-border shadow-2xl">
            <h3 className="text-lg font-bold font-playfair text-foreground mb-4">Add Wholesale Lead</h3>
            <form onSubmit={handleCreateInquiry} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Buyer Name *</label>
                  <input
                    type="text"
                    required
                    value={newInquiry.name}
                    onChange={(e) => setNewInquiry({ ...newInquiry, name: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-xl text-sm"
                    placeholder="e.g. John Doe"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Company</label>
                  <input
                    type="text"
                    value={newInquiry.company}
                    onChange={(e) => setNewInquiry({ ...newInquiry, company: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-xl text-sm"
                    placeholder="e.g. Global Garments Ltd"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={newInquiry.email}
                    onChange={(e) => setNewInquiry({ ...newInquiry, email: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-xl text-sm"
                    placeholder="buyer@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">WhatsApp / Phone *</label>
                  <input
                    type="text"
                    required
                    value={newInquiry.phone}
                    onChange={(e) => setNewInquiry({ ...newInquiry, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-xl text-sm"
                    placeholder="+971 50 000 0000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">Country / Destination Port</label>
                <input
                  type="text"
                  value={newInquiry.country}
                  onChange={(e) => setNewInquiry({ ...newInquiry, country: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-xl text-sm"
                  placeholder="e.g. Kenya / Mombasa Port"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">Requirements / Message *</label>
                <textarea
                  rows={4}
                  required
                  value={newInquiry.message}
                  onChange={(e) => setNewInquiry({ ...newInquiry, message: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-xl text-sm resize-none"
                  placeholder="Enter details on bale quantities, grades required, delivery timelines..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-border text-sm rounded-xl hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary/90"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

