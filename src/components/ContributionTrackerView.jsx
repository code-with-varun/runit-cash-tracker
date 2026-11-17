import React, { useState, useEffect, useMemo } from 'react';
import {
  Gift,
  PlusCircle,
  Download,
  Search,
  Filter,
  Users,
  Calendar,
  Landmark,
  Banknote,
  TrendingUp,
  TrendingDown,
  Scale,
  Sparkles,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Check,
  ChevronRight,
  Heart,
  Smile,
  Clock,
  Layers,
  Award
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  getContributionsAPI,
  addContributionAPI,
  updateContributionAPI,
  deleteContributionAPI
} from '../utils/api';

const EVENT_TYPES = [
  'Wedding',
  'Housewarming',
  'Birthday',
  'Baby Shower / Naming',
  'Ear Piercing',
  'Anniversary',
  'Retirement',
  'Festival / Puja',
  'Engagement',
  'Memorial',
  'Other'
];

const RELATIONSHIPS = [
  'Family',
  'Close Relative',
  'Paternal Relative',
  'Maternal Relative',
  'Friend',
  'Colleague',
  'Neighbor',
  'Business Associate',
  'Other'
];

const PAYMENT_MODES = [
  { id: 'Cash', label: '💵 Physical Cash', isMonetary: true },
  { id: 'UPI', label: '📱 UPI (GPay / PhonePe / Paytm)', isMonetary: true },
  { id: 'Bank Transfer', label: '🏦 Net Banking / NEFT', isMonetary: true },
  { id: 'Gold / Jewelry', label: '🪙 Gold / Silver / Jewelry', isMonetary: false },
  { id: 'Gift Item', label: '🎁 Gift Item / Voucher', isMonetary: false }
];

export default function ContributionTrackerView({
  accounts = [],
  currentUser,
  onReloadTransactions
}) {
  const [contributions, setContributions] = useState([]);
  const [summary, setSummary] = useState({
    total_given: 0,
    total_received: 0,
    net_balance: 0,
    unique_persons: 0,
    unique_events: 0,
    given_count: 0,
    received_count: 0
  });
  const [reciprocity, setReciprocity] = useState([]);
  const [eventsSummary, setEventsSummary] = useState([]);
  const [loading, setLoading] = useState(true);

  // View state & filters
  const [activeSubTab, setActiveSubTab] = useState('all'); // 'all' | 'given' | 'received' | 'reciprocity' | 'events'
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEventType, setFilterEventType] = useState('ALL');
  const [filterYear, setFilterYear] = useState('ALL');

  // Modal form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState({ text: '', type: 'success' });

  const initialFormData = {
    event_name: '',
    event_type: 'Wedding',
    event_date: new Date().toISOString().substring(0, 10),
    direction: 'given', // 'given' or 'received'
    person_name: '',
    relationship: 'Friend',
    amount: '',
    payment_mode: 'Cash',
    gift_description: '',
    account_no: 'Cash_1',
    notes: '',
    sync_to_ledger: true
  };

  const [formData, setFormData] = useState(initialFormData);

  // Load data
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await getContributionsAPI({
        direction: activeSubTab === 'given' || activeSubTab === 'received' ? activeSubTab : 'all',
        search: searchTerm,
        year: filterYear !== 'ALL' ? filterYear : undefined
      });
      if (res && res.success) {
        setContributions(res.contributions || []);
        setSummary(res.summary || {});
        setReciprocity(res.reciprocity || []);
        setEventsSummary(res.events_summary || []);
      }
    } catch (err) {
      console.error('Failed to load contributions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeSubTab, searchTerm, filterYear]);

  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage({ text: '', type: 'success' }), 4000);
  };

  // Open modal for Create
  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData({
      ...initialFormData,
      direction: activeSubTab === 'received' ? 'received' : 'given'
    });
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      event_name: item.event_name,
      event_type: item.event_type || 'Wedding',
      event_date: item.event_date,
      direction: item.direction,
      person_name: item.person_name,
      relationship: item.relationship || 'Friend',
      amount: item.amount || '',
      payment_mode: item.payment_mode || 'Cash',
      gift_description: item.gift_description || '',
      account_no: item.account_no || 'Cash_1',
      notes: item.notes || '',
      sync_to_ledger: false // don't re-sync on edit
    });
    setIsModalOpen(true);
  };

  // Save form
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.event_name.trim()) {
      alert('Please enter an event name (e.g. Ramesh Wedding, Housewarming).');
      return;
    }
    if (!formData.person_name.trim()) {
      alert('Please enter the person or family name.');
      return;
    }

    try {
      setFormLoading(true);
      if (editingItem) {
        await updateContributionAPI({
          id: editingItem.id,
          ...formData,
          amount: parseFloat(formData.amount) || 0
        });
        showToast('Gift contribution updated successfully!');
      } else {
        await addContributionAPI({
          ...formData,
          amount: parseFloat(formData.amount) || 0
        });
        showToast('New gift contribution recorded successfully!');
      }
      setIsModalOpen(false);
      await fetchData();
      if (onReloadTransactions && formData.sync_to_ledger) {
        await onReloadTransactions();
      }
    } catch (err) {
      alert('Failed to save contribution: ' + err.message);
    } finally {
      setFormLoading(false);
    }
  };

  // Delete
  const handleDelete = async (item) => {
    if (!window.confirm(`Delete contribution for "${item.person_name}" (${item.event_name})?`)) {
      return;
    }
    try {
      await deleteContributionAPI(item.id);
      showToast('Contribution deleted successfully.');
      await fetchData();
      if (onReloadTransactions && item.transaction_id) {
        await onReloadTransactions();
      }
    } catch (err) {
      alert('Failed to delete: ' + err.message);
    }
  };

  // Export to Excel
  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: All records
    const recordsData = contributions.map((c, idx) => ({
      'SL_NO': idx + 1,
      'EVENT_NAME': c.event_name,
      'EVENT_TYPE': c.event_type,
      'EVENT_DATE': c.event_date,
      'DIRECTION': c.direction === 'given' ? 'GIFT GIVEN (OUT)' : 'GIFT RECEIVED (IN)',
      'PERSON_FAMILY_NAME': c.person_name,
      'RELATIONSHIP': c.relationship,
      'AMOUNT_INR': Number(c.amount || 0),
      'PAYMENT_MODE': c.payment_mode,
      'GIFT_DESCRIPTION': c.gift_description || '',
      'ACCOUNT': c.account_no,
      'NOTES': c.notes || '',
      'SYNCED_TO_LEDGER': c.sync_to_ledger ? 'YES' : 'NO'
    }));
    const wsRecords = XLSX.utils.json_to_sheet(recordsData);
    wsRecords['!cols'] = [
      { wch: 8 }, { wch: 25 }, { wch: 18 }, { wch: 12 }, { wch: 22 },
      { wch: 26 }, { wch: 16 }, { wch: 14 }, { wch: 16 }, { wch: 25 },
      { wch: 15 }, { wch: 30 }, { wch: 16 }
    ];
    XLSX.utils.book_append_sheet(wb, wsRecords, 'GIFT REGISTRY');

    // Sheet 2: Reciprocity Matrix
    const recipData = reciprocity.map(r => ({
      'PERSON_NAME': r.person_name,
      'RELATIONSHIP': r.relationship,
      'TOTAL_GIVEN_INR': Number(r.given_amount || 0),
      'TOTAL_RECEIVED_INR': Number(r.received_amount || 0),
      'NET_POSITION_INR': Number(r.net_position || 0),
      'TOTAL_EVENTS': Number(r.total_interactions || 0),
      'LAST_EVENT': r.last_event || '',
      'LAST_DATE': r.last_date || ''
    }));
    const wsRecip = XLSX.utils.json_to_sheet(recipData);
    wsRecip['!cols'] = [
      { wch: 26 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 },
      { wch: 14 }, { wch: 25 }, { wch: 12 }
    ];
    XLSX.utils.book_append_sheet(wb, wsRecip, 'RECIPROCITY MATRIX');

    // Sheet 3: Events summary
    const evData = eventsSummary.map(e => ({
      'EVENT_NAME': e.event_name,
      'EVENT_TYPE': e.event_type,
      'DIRECTION': e.direction === 'given' ? 'GIFT GIVEN' : 'GIFT RECEIVED',
      'TOTAL_AMOUNT_INR': Number(e.total_amount || 0),
      'GUEST_COUNT': Number(e.entry_count || 0),
      'EVENT_DATE': e.event_date
    }));
    const wsEv = XLSX.utils.json_to_sheet(evData);
    wsEv['!cols'] = [
      { wch: 28 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 14 }, { wch: 14 }
    ];
    XLSX.utils.book_append_sheet(wb, wsEv, 'EVENT SUMMARIES');

    const filename = `MoneyMatrix_Contributions_Moi_${new Date().toISOString().substring(0, 10)}.xlsx`;
    XLSX.writeFile(wb, filename);
  };

  // Filtered contributions list
  const filteredContributions = useMemo(() => {
    return contributions.filter(c => {
      if (filterEventType !== 'ALL' && c.event_type !== filterEventType) return false;
      return true;
    });
  }, [contributions, filterEventType]);

  // Distinct event years
  const availableYears = useMemo(() => {
    const yrs = new Set();
    contributions.forEach(c => {
      if (c.event_date) yrs.add(c.event_date.substring(0, 4));
    });
    return Array.from(yrs).sort().reverse();
  }, [contributions]);

  return (
    <div style={{ padding: '1.25rem', maxWidth: '1680px', margin: '0 auto' }}>
      
      {/* Toast Alert */}
      {toastMessage.text && (
        <div style={{
          marginBottom: '1rem',
          padding: '0.65rem 1.25rem',
          borderRadius: '10px',
          background: toastMessage.type === 'success' ? 'var(--accent-cr-bg)' : 'rgba(59, 130, 246, 0.12)',
          border: `1px solid ${toastMessage.type === 'success' ? 'var(--accent-cr-border)' : 'rgba(59, 130, 246, 0.3)'}`,
          color: toastMessage.type === 'success' ? 'var(--accent-cr)' : 'var(--primary-brand)',
          fontSize: '0.8125rem',
          fontWeight: '700',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <CheckCircle2 size={16} />
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Top Hero Banner */}
      <div className="card glass-card" style={{
        padding: '1.15rem 1.5rem',
        marginBottom: '1.25rem',
        borderRadius: '14px',
        border: '1px solid var(--border-color)',
        background: 'var(--bg-card)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 4px 14px rgba(236, 72, 153, 0.3)'
            }}>
              <Gift size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h1 style={{ fontSize: '1.35rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  Contributions & Gift Registry
                </h1>
                <span style={{
                  fontSize: '0.6875rem',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: 'rgba(236, 72, 153, 0.15)',
                  color: '#ec4899',
                  border: '1px solid rgba(236, 72, 153, 0.3)'
                }}>
                  Social Reciprocity (Moi Ledger)
                </span>
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
                Track function gifts given and received, monitor relationship reciprocity balances, and maintain event guest registries.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              onClick={handleExportExcel}
              disabled={contributions.length === 0}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: '700' }}
              title="Export complete 3-sheet registry (.xlsx)"
            >
              <Download size={14} />
              <span>Export Registry (.xlsx)</span>
            </button>

            <button
              onClick={handleOpenCreate}
              className="btn btn-primary btn-sm"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: '800',
                background: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
                border: 'none',
                color: '#fff',
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(236, 72, 153, 0.25)'
              }}
            >
              <PlusCircle size={15} />
              <span>+ Record Contribution</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Financial & Social KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '1rem',
        marginBottom: '1.25rem'
      }}>
        {/* Card 1: Total Given */}
        <div className="card glass-card" style={{ padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Gifts Given (Outflow)
            </span>
            <div style={{ padding: '4px', borderRadius: '6px', background: 'var(--accent-dr-bg)', color: 'var(--accent-dr)' }}>
              <TrendingDown size={14} />
            </div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--accent-dr)', letterSpacing: '-0.02em' }}>
            -₹{Number(summary.total_given || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.71875rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            <span>{summary.given_count || 0} functions attended & gifted</span>
          </div>
        </div>

        {/* Card 2: Total Received */}
        <div className="card glass-card" style={{ padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Gifts Received (Inflow)
            </span>
            <div style={{ padding: '4px', borderRadius: '6px', background: 'var(--accent-cr-bg)', color: 'var(--accent-cr)' }}>
              <TrendingUp size={14} />
            </div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--accent-cr)', letterSpacing: '-0.02em' }}>
            +₹{Number(summary.total_received || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.71875rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            <span>{summary.received_count || 0} gifts received at own events</span>
          </div>
        </div>

        {/* Card 3: Net Social Balance */}
        <div className="card glass-card" style={{ padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Net Reciprocity Balance
            </span>
            <div style={{ padding: '4px', borderRadius: '6px', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--primary-brand)' }}>
              <Scale size={14} />
            </div>
          </div>
          <div style={{
            fontSize: '1.4rem',
            fontWeight: '800',
            color: summary.net_balance >= 0 ? 'var(--accent-cr)' : 'var(--accent-dr)',
            letterSpacing: '-0.02em'
          }}>
            {summary.net_balance >= 0 ? '+' : ''}₹{Number(summary.net_balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.71875rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            {summary.net_balance >= 0 ? '▲ Net Social Inflow Surplus' : '▼ Net Social Outflow Investment'}
          </div>
        </div>

        {/* Card 4: People & Events Count */}
        <div className="card glass-card" style={{ padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Network Coverage
            </span>
            <div style={{ padding: '4px', borderRadius: '6px', background: 'rgba(139, 92, 246, 0.12)', color: '#8b5cf6' }}>
              <Users size={14} />
            </div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {summary.unique_persons || 0} <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-muted)' }}>people</span>
          </div>
          <div style={{ fontSize: '0.71875rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            <span>Across <strong>{summary.unique_events || 0}</strong> unique events & ceremonies</span>
          </div>
        </div>
      </div>

      {/* Sub-Tab Navigation Bar & Controls */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        marginBottom: '1rem'
      }}>
        {/* Navigation Tabs */}
        <div style={{
          display: 'inline-flex',
          padding: '3px',
          borderRadius: '10px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)'
        }}>
          <button
            onClick={() => setActiveSubTab('all')}
            style={{
              background: activeSubTab === 'all' ? 'var(--primary-brand)' : 'transparent',
              color: activeSubTab === 'all' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              padding: '0.35rem 0.85rem',
              borderRadius: '7px',
              fontSize: '0.78125rem',
              fontWeight: activeSubTab === 'all' ? '800' : '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Layers size={13} />
            <span>All Records ({contributions.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('given')}
            style={{
              background: activeSubTab === 'given' ? 'var(--accent-dr)' : 'transparent',
              color: activeSubTab === 'given' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              padding: '0.35rem 0.85rem',
              borderRadius: '7px',
              fontSize: '0.78125rem',
              fontWeight: activeSubTab === 'given' ? '800' : '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <TrendingDown size={13} />
            <span>Gifts Given ({summary.given_count || 0})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('received')}
            style={{
              background: activeSubTab === 'received' ? 'var(--accent-cr)' : 'transparent',
              color: activeSubTab === 'received' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              padding: '0.35rem 0.85rem',
              borderRadius: '7px',
              fontSize: '0.78125rem',
              fontWeight: activeSubTab === 'received' ? '800' : '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <TrendingUp size={13} />
            <span>Gifts Received ({summary.received_count || 0})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('reciprocity')}
            style={{
              background: activeSubTab === 'reciprocity' ? '#8b5cf6' : 'transparent',
              color: activeSubTab === 'reciprocity' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              padding: '0.35rem 0.85rem',
              borderRadius: '7px',
              fontSize: '0.78125rem',
              fontWeight: activeSubTab === 'reciprocity' ? '800' : '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Users size={13} />
            <span>👥 Person Reciprocity Matrix</span>
          </button>

          <button
            onClick={() => setActiveSubTab('events')}
            style={{
              background: activeSubTab === 'events' ? '#ec4899' : 'transparent',
              color: activeSubTab === 'events' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              padding: '0.35rem 0.85rem',
              borderRadius: '7px',
              fontSize: '0.78125rem',
              fontWeight: activeSubTab === 'events' ? '800' : '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Award size={13} />
            <span>🎪 Events Breakdown ({eventsSummary.length})</span>
          </button>
        </div>

        {/* Search & Event Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '220px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '9px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search person, event, gift..."
              className="form-control"
              style={{
                height: '32px',
                paddingLeft: '32px',
                fontSize: '0.78125rem',
                borderRadius: '8px'
              }}
            />
          </div>

          <select
            value={filterEventType}
            onChange={(e) => setFilterEventType(e.target.value)}
            className="form-control"
            style={{ height: '32px', fontSize: '0.75rem', fontWeight: '600', padding: '0.15rem 0.5rem', borderRadius: '8px' }}
          >
            <option value="ALL">All Event Types</option>
            {EVENT_TYPES.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          {availableYears.length > 0 && (
            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="form-control"
              style={{ height: '32px', fontSize: '0.75rem', fontWeight: '600', padding: '0.15rem 0.5rem', borderRadius: '8px' }}
            >
              <option value="ALL">All Years</option>
              {availableYears.map(yr => (
                <option key={yr} value={yr}>{yr}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Main Content Area based on Active Tab */}
      {loading ? (
        <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Clock size={32} style={{ animation: 'spin 1.5s linear infinite', marginBottom: '0.75rem' }} />
          <div>Loading gift & contribution records...</div>
        </div>
      ) : activeSubTab === 'reciprocity' ? (
        /* TAB 4: PERSON-BY-PERSON RECIPROCITY MATRIX */
        <div className="card glass-card" style={{ padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>
                Social Reciprocity Ledger (Counterparty Relationship Position)
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
                Compare total gifts given to each person vs gifts they gave back in your family functions.
              </p>
            </div>
          </div>

          {reciprocity.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No reciprocity records yet. Start by logging gifts given or received!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
              {reciprocity.map((r, idx) => {
                const net = Number(r.net_position || 0);
                const given = Number(r.given_amount || 0);
                const received = Number(r.received_amount || 0);

                return (
                  <div
                    key={idx}
                    style={{
                      background: 'var(--bg-card-solid)',
                      padding: '1rem',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                      <div>
                        <div style={{ fontWeight: '800', fontSize: '0.925rem', color: 'var(--text-primary)' }}>
                          {r.person_name}
                        </div>
                        <span style={{ fontSize: '0.6875rem', color: 'var(--primary-brand)', fontWeight: '700' }}>
                          {r.relationship || 'Friend'}
                        </span>
                      </div>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '0.6875rem',
                        fontWeight: '800',
                        background: net > 0 ? 'var(--accent-cr-bg)' : net < 0 ? 'var(--accent-dr-bg)' : 'rgba(59, 130, 246, 0.1)',
                        color: net > 0 ? 'var(--accent-cr)' : net < 0 ? 'var(--accent-dr)' : 'var(--primary-brand)'
                      }}>
                        {net > 0 ? `+₹${net.toLocaleString('en-IN')} Received Surplus` : net < 0 ? `-₹${Math.abs(net).toLocaleString('en-IN')} Given Due` : 'Balanced (0.00)'}
                      </span>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.5rem',
                      background: 'var(--bg-input)',
                      padding: '0.5rem 0.65rem',
                      borderRadius: '8px',
                      fontSize: '0.75rem',
                      marginBottom: '0.5rem'
                    }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.6875rem', display: 'block' }}>We Gifted:</span>
                        <strong style={{ color: 'var(--accent-dr)' }}>₹{given.toLocaleString('en-IN')}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.6875rem', display: 'block' }}>They Gifted:</span>
                        <strong style={{ color: 'var(--accent-cr)' }}>₹{received.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>

                    <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Last: <strong>{r.last_event || 'Event'}</strong></span>
                      <span>{r.last_date}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeSubTab === 'events' ? (
        /* TAB 5: EVENTS BREAKDOWN */
        <div className="card glass-card" style={{ padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: '800', margin: '0 0 1rem', color: 'var(--text-primary)' }}>
            Events Registry Breakdown
          </h3>
          {eventsSummary.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No events recorded yet.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {eventsSummary.map((ev, idx) => (
                <div
                  key={idx}
                  style={{
                    background: 'var(--bg-card-solid)',
                    padding: '1rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <span style={{
                      fontSize: '0.625rem',
                      fontWeight: '800',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: 'rgba(236, 72, 153, 0.15)',
                      color: '#ec4899'
                    }}>
                      {ev.event_type}
                    </span>
                    <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                      {ev.event_date}
                    </span>
                  </div>

                  <h4 style={{ fontSize: '0.95rem', fontWeight: '800', margin: '0 0 0.5rem', color: 'var(--text-primary)' }}>
                    {ev.event_name}
                  </h4>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
                    <div>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', display: 'block' }}>
                        {ev.direction === 'given' ? 'Our Total Outflow' : 'Collection Total'}
                      </span>
                      <strong style={{ fontSize: '1.1rem', color: ev.direction === 'given' ? 'var(--accent-dr)' : 'var(--accent-cr)' }}>
                        ₹{Number(ev.total_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <span className="badge badge-neutral" style={{ fontSize: '0.71875rem', padding: '3px 8px' }}>
                      {ev.entry_count} {ev.entry_count === 1 ? 'person' : 'people'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* TABS 1, 2, 3: CONTRIBUTIONS TABLE */
        <div className="card glass-card" style={{ padding: 0, overflow: 'hidden', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          {filteredContributions.length === 0 ? (
            <div style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
              <Gift size={44} style={{ color: 'var(--text-muted)', marginBottom: '0.75rem', opacity: 0.4 }} />
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                No Contribution Records Found
              </h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: '0.4rem auto 1.25rem', maxWidth: '460px' }}>
                You have not recorded any gifts for this view. Click "+ Record Contribution" to log your first function gift or received registry entry.
              </p>
              <button
                onClick={handleOpenCreate}
                className="btn btn-primary btn-sm"
                style={{ fontWeight: '700' }}
              >
                + Record Contribution
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', maxHeight: '74vh' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78125rem', textAlign: 'left' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
                  <tr>
                    <th style={{ background: '#1e293b', color: '#fff', padding: '0.65rem 0.6rem', width: '90px' }}>
                      DATE
                    </th>
                    <th style={{ background: '#1e293b', color: '#fff', padding: '0.65rem 0.75rem', minWidth: '220px' }}>
                      EVENT / CEREMONY
                    </th>
                    <th style={{ background: '#1e293b', color: '#fff', padding: '0.65rem 0.75rem', minWidth: '200px' }}>
                      PERSON & RELATIONSHIP
                    </th>
                    <th style={{ background: '#1e293b', color: '#fff', padding: '0.65rem 0.65rem', textAlign: 'right', width: '130px' }}>
                      AMOUNT (₹)
                    </th>
                    <th style={{ background: '#1e293b', color: '#fff', padding: '0.65rem 0.65rem', width: '160px' }}>
                      PAYMENT / GIFT MODE
                    </th>
                    <th style={{ background: '#1e293b', color: '#fff', padding: '0.65rem 0.65rem', width: '140px' }}>
                      ACCOUNT & SYNC
                    </th>
                    <th style={{ background: '#1e293b', color: '#fff', padding: '0.65rem 0.65rem', minWidth: '180px' }}>
                      DESCRIPTION / NOTES
                    </th>
                    <th style={{ background: '#1e293b', color: '#fff', padding: '0.65rem 0.5rem', textAlign: 'center', width: '80px' }}>
                      ACTIONS
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredContributions.map((item, idx) => {
                    const isGiven = item.direction === 'given';
                    return (
                      <tr
                        key={item.id}
                        style={{
                          background: idx % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-card-solid)',
                          borderBottom: '1px solid var(--border-color)',
                          transition: 'background-color 0.15s ease'
                        }}
                      >
                        {/* Date */}
                        <td style={{ padding: '0.65rem 0.6rem', verticalAlign: 'top', fontWeight: '700', color: 'var(--text-primary)' }}>
                          {item.event_date}
                        </td>

                        {/* Event Name & Type */}
                        <td style={{ padding: '0.65rem 0.75rem', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: '800', color: 'var(--text-primary)', fontSize: '0.8125rem' }}>
                            {item.event_name}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '3px' }}>
                            <span style={{
                              fontSize: '0.625rem',
                              fontWeight: '700',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              background: 'rgba(236, 72, 153, 0.12)',
                              color: '#ec4899'
                            }}>
                              🎪 {item.event_type || 'Wedding'}
                            </span>
                          </div>
                        </td>

                        {/* Person Name & Relationship */}
                        <td style={{ padding: '0.65rem 0.75rem', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
                            {item.person_name}
                          </div>
                          <div style={{ fontSize: '0.6875rem', color: 'var(--primary-brand)', fontWeight: '600', marginTop: '2px' }}>
                            👥 {item.relationship || 'Friend'}
                          </div>
                        </td>

                        {/* Direction & Amount */}
                        <td style={{ padding: '0.65rem 0.65rem', textAlign: 'right', verticalAlign: 'top' }}>
                          <div style={{
                            fontWeight: '800',
                            fontSize: '0.875rem',
                            color: isGiven ? 'var(--accent-dr)' : 'var(--accent-cr)'
                          }}>
                            {isGiven ? '-' : '+'}₹{Number(item.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </div>
                          <span className={isGiven ? 'badge badge-dr' : 'badge badge-cr'} style={{ fontSize: '0.625rem', padding: '0 4px', marginTop: '2px' }}>
                            {isGiven ? 'Gift Given' : 'Gift Received'}
                          </span>
                        </td>

                        {/* Payment Mode */}
                        <td style={{ padding: '0.65rem 0.65rem', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.75rem' }}>
                            {item.payment_mode === 'Cash' ? '💵 Cash' :
                             item.payment_mode === 'UPI' ? '📱 UPI / GPay' :
                             item.payment_mode === 'Gold / Jewelry' ? '🪙 Gold / Jewelry' :
                             item.payment_mode === 'Gift Item' ? '🎁 Gift Item' : item.payment_mode}
                          </div>
                          {item.gift_description && (
                            <div style={{ fontSize: '0.6875rem', color: '#b45309', fontWeight: '600', marginTop: '2px' }}>
                              ✨ {item.gift_description}
                            </div>
                          )}
                        </td>

                        {/* Account & Sync */}
                        <td style={{ padding: '0.65rem 0.65rem', verticalAlign: 'top' }}>
                          <span className="badge badge-neutral" style={{ fontSize: '0.6875rem', padding: '1px 6px' }}>
                            <Landmark size={10} style={{ marginRight: '3px' }} />
                            {item.account_no || 'Cash_1'}
                          </span>
                          {item.transaction_id && (
                            <div style={{ fontSize: '0.625rem', color: 'var(--accent-cr)', fontWeight: '700', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '2px' }}>
                              <CheckCircle2 size={10} />
                              <span>Synced (#Txn)</span>
                            </div>
                          )}
                        </td>

                        {/* Description & Notes */}
                        <td style={{ padding: '0.65rem 0.65rem', verticalAlign: 'top', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                          {item.notes || '—'}
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '0.65rem 0.5rem', textAlign: 'center', verticalAlign: 'top' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
                            <button
                              onClick={() => handleOpenEdit(item)}
                              style={{ background: 'none', border: 'none', color: 'var(--primary-brand)', cursor: 'pointer', padding: '2px' }}
                              title="Edit contribution"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              style={{ background: 'none', border: 'none', color: 'var(--accent-dr)', cursor: 'pointer', padding: '2px' }}
                              title="Delete contribution"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div className="card glass-card" style={{
            width: '100%',
            maxWidth: '560px',
            maxHeight: '90vh',
            overflowY: 'auto',
            borderRadius: '16px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-card)',
            padding: '1.5rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.4)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ padding: '6px', borderRadius: '8px', background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', color: '#fff' }}>
                  <Gift size={18} />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>
                  {editingItem ? 'Edit Gift Contribution' : 'Record Function Gift / Contribution'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit}>
              {/* Direction Toggle: Given vs Received */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                  GIFT FLOW DIRECTION *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, direction: 'given' })}
                    style={{
                      padding: '0.5rem',
                      borderRadius: '8px',
                      fontSize: '0.78125rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      border: formData.direction === 'given' ? '2px solid var(--accent-dr)' : '1px solid var(--border-color)',
                      background: formData.direction === 'given' ? 'var(--accent-dr-bg)' : 'var(--bg-input)',
                      color: formData.direction === 'given' ? 'var(--accent-dr)' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <TrendingDown size={14} />
                    <span>🎁 Gift Given (We Spent)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, direction: 'received' })}
                    style={{
                      padding: '0.5rem',
                      borderRadius: '8px',
                      fontSize: '0.78125rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      border: formData.direction === 'received' ? '2px solid var(--accent-cr)' : '1px solid var(--border-color)',
                      background: formData.direction === 'received' ? 'var(--accent-cr-bg)' : 'var(--bg-input)',
                      color: formData.direction === 'received' ? 'var(--accent-cr)' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <TrendingUp size={14} />
                    <span>📥 Gift Received (Our Event)</span>
                  </button>
                </div>
              </div>

              {/* Event Name & Event Type */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                    Event / Function Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Wedding, Housewarming"
                    value={formData.event_name}
                    onChange={(e) => setFormData({ ...formData, event_name: e.target.value })}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.8125rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                    Ceremony Type
                  </label>
                  <select
                    value={formData.event_type}
                    onChange={(e) => setFormData({ ...formData, event_type: e.target.value })}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.78125rem' }}
                  >
                    {EVENT_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date & Amount */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.event_date}
                    onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.8125rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 2001 or 5001"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.875rem', fontWeight: '800' }}
                  />
                </div>
              </div>

              {/* Person Name & Relationship */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                    Person / Family Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Karthik Raja & Family"
                    value={formData.person_name}
                    onChange={(e) => setFormData({ ...formData, person_name: e.target.value })}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.8125rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                    Relationship
                  </label>
                  <select
                    value={formData.relationship}
                    onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.78125rem' }}
                  >
                    {RELATIONSHIPS.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Payment Mode & Bank/Cash Account */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                    Payment Mode
                  </label>
                  <select
                    value={formData.payment_mode}
                    onChange={(e) => setFormData({ ...formData, payment_mode: e.target.value })}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.78125rem' }}
                  >
                    {PAYMENT_MODES.map(pm => (
                      <option key={pm.id} value={pm.id}>{pm.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                    {formData.direction === 'given' ? 'Funded From Account' : 'Deposited To Account'}
                  </label>
                  <select
                    value={formData.account_no}
                    onChange={(e) => setFormData({ ...formData, account_no: e.target.value })}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.78125rem' }}
                  >
                    <option value="Cash_1">Cash_1 (Physical Cash)</option>
                    {accounts.filter(a => a.code !== 'Cash_1').map(a => (
                      <option key={a.code || a.id} value={a.code || a.id}>
                        {a.name || a.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Gift Item Description (Optional) */}
              <div style={{ marginBottom: '0.85rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                  Gift Description / Non-Cash Asset (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 2g Gold Coin, Silver Lamp, Titan Watch, Shagun Envelope"
                  value={formData.gift_description}
                  onChange={(e) => setFormData({ ...formData, gift_description: e.target.value })}
                  className="form-control"
                  style={{ height: '36px', fontSize: '0.8125rem' }}
                />
              </div>

              {/* Notes */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                  Notes & Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Additional event details, hall location, accompanying gifts..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="form-control"
                  style={{ fontSize: '0.8125rem', padding: '0.4rem 0.65rem' }}
                />
              </div>

              {/* Auto-Sync Checkbox */}
              {!editingItem && (
                <div style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  background: 'rgba(59, 130, 246, 0.08)',
                  border: '1px solid rgba(59, 130, 246, 0.25)',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem'
                }}>
                  <input
                    type="checkbox"
                    id="sync_checkbox"
                    checked={formData.sync_to_ledger}
                    onChange={(e) => setFormData({ ...formData, sync_to_ledger: e.target.checked })}
                    style={{ marginTop: '3px' }}
                  />
                  <label htmlFor="sync_checkbox" style={{ fontSize: '0.75rem', color: 'var(--text-primary)', cursor: 'pointer', lineHeight: '1.35' }}>
                    <strong>Auto-Sync with Cash / Bank Ledger</strong>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                      Automatically creates a verified transaction under {formData.direction === 'given' ? '"CONTRIBUTION/GIFTS/CHARITY"' : '"GIFT AMOUNT"'} in your selected account, updating your live balances without double-entry.
                    </div>
                  </label>
                </div>
              )}

              {/* Modal Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn btn-secondary btn-sm"
                  style={{ fontWeight: '600' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="btn btn-primary btn-sm"
                  style={{
                    fontWeight: '800',
                    background: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
                    border: 'none',
                    color: '#fff',
                    padding: '0.45rem 1.25rem'
                  }}
                >
                  {formLoading ? 'Saving...' : editingItem ? 'Update Contribution' : 'Save Contribution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
