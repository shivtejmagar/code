
import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { SlideOver } from '../components/ui/SlideOver';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea, Select as SelectInput } from '../components/ui/Input';
import { useToast } from '../components/ui/Toast';
import { leadService, companyService, dealService } from '../services/mockDb';
import { generateIcebreaker } from '../services/geminiService';
import { Lead, Company, LeadStatus, Deal } from '../types';
import { 
  Search, MapPin, Building, Filter, Download, Plus, Mail, Phone, Linkedin, 
  Trash2, AlertTriangle, Edit2, Sparkles, Save, ChevronDown, ChevronUp, 
  Globe, Users, DollarSign, FileText, Upload, CheckSquare, Square, 
  LayoutGrid, List, Briefcase, Tag, Clock, Check, X, TrendingUp, Newspaper, Rocket
} from 'lucide-react';

type SortDirection = 'asc' | 'desc';

const MOCK_SIGNALS = [
  { id: 1, type: 'Funding', title: 'Raised $50M Series B led by Sequoia', date: '2 days ago', icon: TrendingUp, color: 'text-green-400', bg: 'bg-green-500/20' },
  { id: 2, type: 'Hiring', title: 'Increasing Engineering headcount by 20%', date: '1 week ago', icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  { id: 3, type: 'Press', title: 'Featured in "Top 100 AI Startups" by Forbes', date: '2 weeks ago', icon: Newspaper, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  { id: 4, type: 'Product', title: 'Launched Enterprise API v2.0', date: '1 month ago', icon: Rocket, color: 'text-orange-400', bg: 'bg-orange-500/20' },
];

export const Prospecting: React.FC = () => {
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Initialize view based on URL path
  const [view, setView] = useState<'people' | 'companies'>('people');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list'); 
  
  const [leads, setLeads] = useState<Lead[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection & Detail State
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [companyTab, setCompanyTab] = useState<'overview' | 'people' | 'deals' | 'signals'>('overview');
  
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [leadNotes, setLeadNotes] = useState('');
  const [isIcebreakerLoading, setIsIcebreakerLoading] = useState(false);
  
  // Detail Edit State (Tags)
  const [newTag, setNewTag] = useState('');

  // Filter & Sort State
  const [filterLocation, setFilterLocation] = useState('');
  const [filterRole, setFilterRole] = useState(''); 
  const [filterCompany, setFilterCompany] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterTier, setFilterTier] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: SortDirection }>({ key: 'name', direction: 'asc' });
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = viewMode === 'grid' && view === 'companies' ? 9 : 10;

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<any>({});

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemsToDelete, setItemsToDelete] = useState<string[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [leadsData, companiesData, dealsData] = await Promise.all([
        leadService.getAll(),
        companyService.getAll(),
        dealService.getAll()
      ]);
      setLeads(leadsData);
      setCompanies(companiesData);
      setDeals(dealsData);
      setLoading(false);
    };
    fetchData();
  }, []);

  // Sync view with URL if navigation happens
  useEffect(() => {
    if (location.pathname.includes('companies')) {
      setView('companies');
    } else {
      setView('people');
    }
  }, [location.pathname]);

  useEffect(() => {
    if (selectedLead) setLeadNotes(selectedLead.notes || '');
  }, [selectedLead]);

  useEffect(() => {
    // Reset selection when view changes
    setSelectedIds([]);
    setCurrentPage(1);
    setCompanyTab('overview');
    setFilterStatus('');
    setFilterTier('');
  }, [view]);

  // --- Helpers to find associated data ---
  const getCompanyDeals = (companyName: string) => {
    const companyLeadIds = leads.filter(l => l.company === companyName).map(l => l.id);
    return deals.filter(d => companyLeadIds.includes(d.leadId));
  };

  const getCompanyValue = (companyName: string) => {
    const companyDeals = getCompanyDeals(companyName);
    return companyDeals.reduce((sum, d) => sum + d.value, 0);
  }

  const getCompanyLeads = (companyName: string) => {
    return leads.filter(l => l.company === companyName);
  }

  // --- filtering & sorting logic ---
  const filteredData = useMemo(() => {
    let data: any[] = view === 'people' ? leads : companies;

    if (filterLocation) {
      data = data.filter(item => item.location.toLowerCase().includes(filterLocation.toLowerCase()));
    }
    
    if (view === 'people') {
      if (filterRole) data = data.filter(l => l.title.toLowerCase().includes(filterRole.toLowerCase()));
      if (filterCompany) data = data.filter(l => l.company.toLowerCase().includes(filterCompany.toLowerCase()));
      if (filterStatus) data = data.filter(l => l.status === filterStatus);
    } else {
      if (filterRole) data = data.filter(c => c.industry.toLowerCase().includes(filterRole.toLowerCase()));
      if (filterTier) data = data.filter(c => c.tier === filterTier);
    }

    return data.sort((a, b) => {
      const aValue = a[sortConfig.key]?.toString().toLowerCase() || '';
      const bValue = b[sortConfig.key]?.toString().toLowerCase() || '';
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [leads, companies, view, filterLocation, filterRole, filterCompany, filterStatus, filterTier, sortConfig]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const handleSort = (key: string) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleExport = () => {
    // Convert data to CSV
    const dataToExport = view === 'people' ? leads : companies;
    if (dataToExport.length === 0) {
       addToast('No data to export.', 'info');
       return;
    }

    const headers = Object.keys(dataToExport[0]).filter(k => k !== 'avatarUrl' && k !== 'logoUrl' && k !== 'id');
    const csvContent = [
      headers.join(','),
      ...dataToExport.map(row => 
        headers.map(header => {
          const val = (row as any)[header];
          return `"${Array.isArray(val) ? val.join(';') : (val || '')}"`;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `nexus_export_${view}_${new Date().toISOString().slice(0,10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Export successful! Check your downloads.', 'success');
  };

  // --- Updates ---
  const updateLeadStatus = async (status: LeadStatus) => {
    if (!selectedLead) return;
    const updated = await leadService.update({ ...selectedLead, status });
    setLeads(leads.map(l => l.id === updated.id ? updated : l));
    setSelectedLead(updated);
    addToast(`Status updated to ${status}`, 'success');
  };

  const handleAddTag = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && newTag.trim() && selectedLead) {
      const currentTags = selectedLead.tags || [];
      if (!currentTags.includes(newTag.trim())) {
        const updated = await leadService.update({ ...selectedLead, tags: [...currentTags, newTag.trim()] });
        setLeads(leads.map(l => l.id === updated.id ? updated : l));
        setSelectedLead(updated);
        addToast('Tag added', 'success');
      }
      setNewTag('');
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!selectedLead) return;
    const updated = await leadService.update({ 
      ...selectedLead, 
      tags: (selectedLead.tags || []).filter(t => t !== tagToRemove) 
    });
    setLeads(leads.map(l => l.id === updated.id ? updated : l));
    setSelectedLead(updated);
  };

  // --- Bulk Actions ---
  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedData.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedData.map(i => i.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteClick = () => {
    if (selectedIds.length === 0) return;
    setItemsToDelete(selectedIds);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (view === 'people') {
      for (const id of itemsToDelete) await leadService.delete(id);
      setLeads(prev => prev.filter(l => !itemsToDelete.includes(l.id)));
      if (selectedLead && itemsToDelete.includes(selectedLead.id)) setSelectedLead(null);
    } else {
      for (const id of itemsToDelete) await companyService.delete(id);
      setCompanies(prev => prev.filter(c => !itemsToDelete.includes(c.id)));
      if (selectedCompany && itemsToDelete.includes(selectedCompany.id)) setSelectedCompany(null);
    }
    addToast(`Successfully deleted ${itemsToDelete.length} item(s).`, 'success');
    setIsDeleteModalOpen(false);
    setItemsToDelete([]);
    setSelectedIds([]);
  };

  // --- CRUD ---
  const handleEditClick = (item: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(item.id);
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingId(null);
    setFormData({});
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name) return addToast('Name is required', 'error');

    if (view === 'people') {
      const payload = {
        ...formData,
        title: formData.title || 'Prospect',
        company: formData.company || 'Unknown',
        email: formData.email || '',
        location: formData.location || 'Remote',
      };

      if (editingId) {
        const updated = await leadService.update(payload);
        setLeads(leads.map(l => l.id === editingId ? updated : l));
        if (selectedLead?.id === editingId) setSelectedLead(updated);
      } else {
        const created = await leadService.add({ 
          ...payload, 
          status: LeadStatus.NEW, 
          avatarUrl: `https://ui-avatars.com/api/?name=${formData.name}&background=random` 
        });
        setLeads([created, ...leads]);
      }
    } else {
      const payload = {
        ...formData,
        industry: formData.industry || 'Technology',
        location: formData.location || 'Remote',
      };
      if (editingId) {
        const updated = await companyService.update(payload);
        setCompanies(companies.map(c => c.id === editingId ? updated : c));
        if (selectedCompany?.id === editingId) setSelectedCompany(updated);
      } else {
        const created = await companyService.add({
          ...payload,
          employees: '10-50',
          revenue: 'Unknown',
          logoUrl: `https://ui-avatars.com/api/?name=${formData.name}&rounded=true`
        });
        setCompanies([created, ...companies]);
      }
    }
    setIsModalOpen(false);
    addToast(`${view === 'people' ? 'Lead' : 'Company'} saved successfully.`, 'success');
  };

  // --- AI Features ---
  const handleGenerateIcebreaker = async () => {
    if (!selectedLead) return;
    setIsIcebreakerLoading(true);
    const icebreaker = await generateIcebreaker(selectedLead);
    setLeadNotes(prev => (prev ? prev + '\n\n' : '') + `--- AI Icebreaker ---\n${icebreaker}`);
    setIsIcebreakerLoading(false);
    addToast('Icebreaker generated!', 'success');
  };

  const handleDraftEmail = () => {
    if (!selectedLead) return;
    navigate('/content', {
      state: {
        recipientName: selectedLead.name,
        topic: `Introduction to ${selectedLead.company}`
      }
    });
  };

  const handleSaveNotes = async () => {
    if (selectedLead) {
      const updated = await leadService.update({ ...selectedLead, notes: leadNotes });
      setLeads(leads.map(l => l.id === updated.id ? updated : l));
      setSelectedLead(updated);
      addToast('Notes saved.', 'success');
    }
  };

  const handleImport = () => {
    setIsImportModalOpen(false);
    addToast('Import started. We will notify you when complete.', 'info');
  };

  // --- UI Helpers ---
  const SortIcon = ({ column }: { column: string }) => {
    if (sortConfig.key !== column) return <div className="w-4 h-4" />;
    return sortConfig.direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  const renderStatusBadge = (status: LeadStatus) => {
    let colors = 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    if (status === LeadStatus.NEW) colors = 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    if (status === LeadStatus.CONTACTED) colors = 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    if (status === LeadStatus.INTERESTED) colors = 'bg-orange-500/20 text-orange-400 border-orange-500/30';
    if (status === LeadStatus.CLOSED) colors = 'bg-green-500/20 text-green-400 border-green-500/30';
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors}`}>
        {status}
      </span>
    );
  };

  const renderTierBadge = (tier?: string) => {
    const color = tier === 'Tier 1' ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' : 
                 tier === 'Tier 2' ? 'bg-blue-500/20 text-blue-300 border-blue-500/30' :
                 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    return <span className={`px-2 py-0.5 rounded text-xs border ${color}`}>{tier || 'N/A'}</span>;
  };

  const renderPagination = () => {
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    return (
      <div className="flex items-center justify-between px-4 py-3 border-t border-dark-secondary bg-dark-surface mt-auto">
        <div className="text-sm text-gray-400">
          Showing <span className="font-medium text-white">{Math.min((currentPage - 1) * itemsPerPage + 1, filteredData.length)}</span> to <span className="font-medium text-white">{Math.min(currentPage * itemsPerPage, filteredData.length)}</span> of <span className="font-medium text-white">{filteredData.length}</span> results
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>
    );
  };

  // --- Render Methods ---

  const renderTableView = () => (
    <div className="overflow-x-auto flex-1 custom-scrollbar">
      <table className="w-full text-left border-collapse">
        <thead className="bg-dark-surface border-b border-dark-secondary sticky top-0 z-10">
          <tr>
            <th className="p-4 w-12">
              <button onClick={toggleSelectAll} className="text-gray-400 hover:text-white">
                {selectedIds.length > 0 && selectedIds.length === paginatedData.length ? <CheckSquare size={18} className="text-primary" /> : <Square size={18} />}
              </button>
            </th>
            <th className="p-4 text-xs font-bold text-gray-400 uppercase cursor-pointer hover:text-white group" onClick={() => handleSort('name')}>
              <div className="flex items-center gap-1">Name <SortIcon column="name"/></div>
            </th>
            <th className="p-4 text-xs font-bold text-gray-400 uppercase cursor-pointer hover:text-white group" onClick={() => handleSort(view === 'people' ? 'title' : 'industry')}>
              <div className="flex items-center gap-1">{view === 'people' ? 'Role' : 'Industry'} <SortIcon column={view === 'people' ? 'title' : 'industry'}/></div>
            </th>
            <th className="p-4 text-xs font-bold text-gray-400 uppercase">
               {view === 'people' ? 'Status' : 'Tier / Rev'}
            </th>
            {view === 'companies' && (
              <th className="p-4 text-xs font-bold text-gray-400 uppercase">Contacts</th>
            )}
            <th className="p-4 text-xs font-bold text-gray-400 uppercase cursor-pointer hover:text-white group" onClick={() => handleSort('location')}>
              <div className="flex items-center gap-1">{view === 'people' ? 'Location / Contact' : 'Location'} <SortIcon column="location"/></div>
            </th>
            <th className="p-4 w-16"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-dark-secondary bg-dark">
          {loading ? (
            [...Array(5)].map((_, i) => (
              <tr key={i} className="animate-pulse">
                <td className="p-4"><div className="w-4 h-4 bg-dark-secondary rounded"></div></td>
                <td className="p-4"><div className="w-32 h-4 bg-dark-secondary rounded"></div></td>
                <td className="p-4"><div className="w-24 h-4 bg-dark-secondary rounded"></div></td>
                <td className="p-4"><div className="w-20 h-4 bg-dark-secondary rounded"></div></td>
                <td className="p-4"><div className="w-24 h-4 bg-dark-secondary rounded"></div></td>
                <td className="p-4"></td>
              </tr>
            ))
          ) : paginatedData.length > 0 ? (
            paginatedData.map((item) => (
              <tr 
                key={item.id} 
                className={`group hover:bg-dark-surface/60 transition-colors cursor-pointer ${selectedIds.includes(item.id) ? 'bg-dark-surface/40' : ''}`}
                onClick={() => view === 'people' ? setSelectedLead(item as Lead) : setSelectedCompany(item as Company)}
              >
                <td className="p-4" onClick={(e) => { e.stopPropagation(); toggleSelectRow(item.id); }}>
                  <div className="text-gray-400 group-hover:text-white">
                    {selectedIds.includes(item.id) ? <CheckSquare size={18} className="text-primary" /> : <Square size={18} />}
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img 
                      src={view === 'people' ? (item as Lead).avatarUrl : (item as Company).logoUrl} 
                      alt={item.name} 
                      className={`w-9 h-9 ${view === 'people' ? 'rounded-full' : 'rounded bg-white p-1 object-contain'} border border-dark-secondary`} 
                    />
                    <div>
                      <div className="font-medium text-white">{item.name}</div>
                      {view === 'people' && <div className="text-xs text-gray-500">{(item as Lead).company}</div>}
                    </div>
                  </div>
                </td>
                <td className="p-4 text-sm text-gray-300">
                  {view === 'people' ? (item as Lead).title : (item as Company).industry}
                </td>
                <td className="p-4 text-sm">
                   {view === 'people' ? renderStatusBadge((item as Lead).status) : (
                     <div className="flex flex-col gap-1">
                       {renderTierBadge((item as Company).tier)}
                       <span className="text-xs text-gray-500">{(item as Company).revenue}</span>
                     </div>
                   )}
                </td>
                {view === 'companies' && (
                  <td className="p-4">
                     <span className="bg-dark-secondary px-2 py-1 rounded-full text-xs font-bold text-white border border-dark-surface">
                       {getCompanyLeads((item as Company).name).length}
                     </span>
                  </td>
                )}
                <td className="p-4 text-sm text-gray-300">
                  {view === 'people' ? (
                    <div className="flex flex-col gap-1">
                      <span className="flex items-center gap-1.5 text-xs"><MapPin size={10}/> {item.location}</span>
                      <span className="text-xs truncate max-w-[150px] text-gray-500">{(item as Lead).email}</span>
                    </div>
                  ) : (
                     <span className="flex items-center gap-1.5 text-sm"><MapPin size={12} className="text-gray-500"/> {item.location}</span>
                  )}
                </td>
                <td className="p-4 text-right">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="opacity-0 group-hover:opacity-100 p-1.5 h-8 w-8" 
                    onClick={(e) => handleEditClick(item, e)}
                  >
                    <Edit2 size={14} />
                  </Button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={view === 'companies' ? 7 : 6} className="p-12 text-center text-gray-500">
                <Search size={32} className="mx-auto mb-2 opacity-20" />
                <p>No results found matching your criteria.</p>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  const renderGridView = () => (
    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto flex-1 custom-scrollbar">
      {paginatedData.map((item: any) => (
        <Card 
          key={item.id} 
          className={`relative group cursor-pointer hover:border-primary transition-all duration-200 hover:shadow-lg hover:shadow-primary/10 ${selectedIds.includes(item.id) ? 'border-primary bg-dark-surface/30' : ''}`}
        >
          <div onClick={() => view === 'people' ? setSelectedLead(item) : setSelectedCompany(item)} className="p-6">
             <div className="flex justify-between items-start mb-4">
                <img 
                  src={view === 'people' ? item.avatarUrl : item.logoUrl} 
                  alt={item.name} 
                  className={`w-12 h-12 ${view === 'people' ? 'rounded-full' : 'rounded bg-white p-1 object-contain'} border border-dark-secondary shadow-md`} 
                />
                <div className="flex flex-col items-end gap-2">
                  <button 
                    onClick={(e) => { e.stopPropagation(); toggleSelectRow(item.id); }}
                    className="text-gray-500 hover:text-primary transition-colors"
                  >
                    {selectedIds.includes(item.id) ? <CheckSquare size={20} className="text-primary" /> : <Square size={20} />}
                  </button>
                  {view === 'people' && renderStatusBadge(item.status)}
                </div>
             </div>
             
             <h3 className="font-bold text-lg text-white mb-1 truncate">{item.name}</h3>
             <p className="text-sm text-gray-400 mb-4 truncate">{view === 'people' ? item.title : item.industry}</p>
             
             <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-gray-300">
                   <MapPin size={14} className="text-gray-500"/> {item.location}
                </div>
                {view === 'companies' && (
                  <>
                    <div className="flex items-center gap-2 text-gray-300">
                      <Users size={14} className="text-gray-500"/> {item.employees} employees
                    </div>
                    <div className="mt-2">
                      {renderTierBadge(item.tier)}
                    </div>
                    {item.techStack && item.techStack.length > 0 && (
                       <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-dark-secondary">
                          {item.techStack.slice(0,3).map((t: string) => (
                            <span key={t} className="text-[10px] px-1.5 py-0.5 bg-dark-secondary rounded text-gray-300">{t}</span>
                          ))}
                       </div>
                    )}
                  </>
                )}
                {view === 'people' && (
                  <div className="flex items-center gap-2 text-gray-300">
                    <Building size={14} className="text-gray-500"/> {item.company}
                  </div>
                )}
             </div>
          </div>
          <div className="absolute top-4 right-14 opacity-0 group-hover:opacity-100 transition-opacity">
             <Button size="sm" variant="outline" className="h-8 w-8 p-0" onClick={(e) => handleEditClick(item, e)}><Edit2 size={14}/></Button>
          </div>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex bg-dark-secondary p-1 rounded-lg">
            <button 
              onClick={() => setView('people')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${view === 'people' ? 'bg-primary text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
            >
              People
            </button>
            <button 
              onClick={() => setView('companies')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${view === 'companies' ? 'bg-primary text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
            >
              Companies
            </button>
          </div>
          
          <div className="flex bg-dark-secondary p-1 rounded-lg">
              <button onClick={() => setViewMode('list')} className={`p-2 rounded ${viewMode === 'list' ? 'bg-dark-surface text-white shadow' : 'text-gray-400'}`}><List size={16}/></button>
              <button onClick={() => setViewMode('grid')} className={`p-2 rounded ${viewMode === 'grid' ? 'bg-dark-surface text-white shadow' : 'text-gray-400'}`}><LayoutGrid size={16}/></button>
          </div>
        </div>

        <div className="flex gap-3 w-full sm:w-auto flex-wrap">
          {selectedIds.length > 0 && (
            <Button variant="danger" onClick={handleBulkDeleteClick} className="flex gap-2 animate-in fade-in zoom-in duration-200">
              <Trash2 size={16} /> Delete ({selectedIds.length})
            </Button>
          )}
          <Button variant="outline" className="flex gap-2" onClick={() => setIsImportModalOpen(true)}>
            <Upload size={16} /> Import
          </Button>
          <Button variant="outline" className="flex gap-2" onClick={handleExport}>
            <Download size={16} /> Export
          </Button>
          <Button className="flex gap-2" onClick={handleAddNew}>
            <Plus size={16} /> Add {view === 'people' ? 'Lead' : 'Company'}
          </Button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-12 gap-6 min-h-0">
        {/* Filters Panel */}
        <div className={`col-span-12 lg:col-span-3 ${showFilters ? 'block' : 'hidden lg:block'}`}>
           <Card className="h-full">
             <div className="p-5 space-y-6">
               <div className="flex items-center justify-between">
                 <h3 className="font-bold flex items-center gap-2"><Filter size={18}/> Filters</h3>
                 <button onClick={() => { setFilterLocation(''); setFilterRole(''); setFilterCompany(''); setFilterStatus(''); setFilterTier(''); }} className="text-xs text-primary hover:underline">Reset</button>
               </div>

               <div className="space-y-4">
                 <div>
                   <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Location</label>
                   <div className="relative">
                     <MapPin size={14} className="absolute left-3 top-3 text-gray-500" />
                     <input 
                        value={filterLocation}
                        onChange={(e) => setFilterLocation(e.target.value)}
                        placeholder="e.g. San Francisco"
                        className="w-full bg-dark-surface border border-dark-secondary rounded pl-9 pr-3 py-2 text-sm focus:border-primary focus:outline-none"
                     />
                   </div>
                 </div>
                 
                 <div>
                   <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">
                     {view === 'people' ? 'Job Title' : 'Industry'}
                   </label>
                   <div className="relative">
                     <Search size={14} className="absolute left-3 top-3 text-gray-500" />
                     <input 
                        value={filterRole}
                        onChange={(e) => setFilterRole(e.target.value)}
                        placeholder={view === 'people' ? "e.g. CTO" : "e.g. SaaS"}
                        className="w-full bg-dark-surface border border-dark-secondary rounded pl-9 pr-3 py-2 text-sm focus:border-primary focus:outline-none"
                     />
                   </div>
                 </div>

                 {view === 'people' && (
                   <>
                     <div>
                       <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Company</label>
                       <div className="relative">
                         <Building size={14} className="absolute left-3 top-3 text-gray-500" />
                         <input 
                            value={filterCompany}
                            onChange={(e) => setFilterCompany(e.target.value)}
                            placeholder="e.g. Google"
                            className="w-full bg-dark-surface border border-dark-secondary rounded pl-9 pr-3 py-2 text-sm focus:border-primary focus:outline-none"
                         />
                       </div>
                     </div>
                     
                     <div>
                        <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Pipeline Status</label>
                        <select 
                          value={filterStatus}
                          onChange={(e) => setFilterStatus(e.target.value)}
                          className="w-full bg-dark-surface border border-dark-secondary rounded px-3 py-2 text-sm focus:border-primary focus:outline-none text-white"
                        >
                           <option value="">All Statuses</option>
                           <option value={LeadStatus.NEW}>New</option>
                           <option value={LeadStatus.CONTACTED}>Contacted</option>
                           <option value={LeadStatus.INTERESTED}>Interested</option>
                           <option value={LeadStatus.CLOSED}>Closed</option>
                        </select>
                     </div>
                   </>
                 )}

                 {view === 'companies' && (
                   <div>
                        <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Tier</label>
                        <select 
                          value={filterTier}
                          onChange={(e) => setFilterTier(e.target.value)}
                          className="w-full bg-dark-surface border border-dark-secondary rounded px-3 py-2 text-sm focus:border-primary focus:outline-none text-white"
                        >
                           <option value="">All Tiers</option>
                           <option value="Tier 1">Tier 1 (High Priority)</option>
                           <option value="Tier 2">Tier 2 (Medium)</option>
                           <option value="Tier 3">Tier 3 (Standard)</option>
                        </select>
                   </div>
                 )}
               </div>
             </div>
           </Card>
        </div>

        {/* Main Content Area */}
        <div className="col-span-12 lg:col-span-9 flex flex-col h-full">
          <Card className="flex-1 flex flex-col overflow-hidden border-none shadow-lg bg-dark-secondary/30">
             {viewMode === 'list' ? renderTableView() : renderGridView()}
             {renderPagination()}
          </Card>
        </div>
      </div>

      {/* --- SlideOvers --- */}
      
      {/* Person Details */}
      {selectedLead && (
        <SlideOver isOpen={!!selectedLead} onClose={() => setSelectedLead(null)} title="Prospect Details" width="max-w-lg">
          {/* Status Pipeline Stepper */}
          <div className="mb-8 px-2">
            <div className="flex justify-between items-center relative">
               {/* Connector Line */}
               <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-dark-secondary -z-10 transform -translate-y-1/2"></div>
               
               {Object.values(LeadStatus).map((status, idx) => {
                  const isActive = selectedLead.status === status;
                  const isPast = Object.values(LeadStatus).indexOf(selectedLead.status) > idx;
                  
                  return (
                    <div key={status} className="flex flex-col items-center cursor-pointer group" onClick={() => updateLeadStatus(status)}>
                       <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${isActive ? 'bg-primary border-primary text-white scale-110' : isPast ? 'bg-primary border-primary text-white' : 'bg-dark border-gray-600 text-gray-600 group-hover:border-gray-400'}`}>
                          {isPast || isActive ? <Check size={14} /> : <span className="text-[10px]">{idx + 1}</span>}
                       </div>
                       <span className={`text-[10px] mt-1 font-bold uppercase ${isActive ? 'text-primary' : 'text-gray-500'}`}>{status}</span>
                    </div>
                  );
               })}
            </div>
          </div>

          <div className="flex flex-col items-center text-center mb-6">
            <img src={selectedLead.avatarUrl} alt={selectedLead.name} className="w-24 h-24 rounded-full border-4 border-dark-secondary mb-4 shadow-xl" />
            <h2 className="text-2xl font-bold text-white">{selectedLead.name}</h2>
            <p className="text-lg text-primary">{selectedLead.title}</p>
            <div className="flex items-center gap-2 text-gray-400 mt-1 text-sm">
               <Building size={14} /> <span>{selectedLead.company}</span>
               <span>•</span>
               <MapPin size={14} /> <span>{selectedLead.location}</span>
            </div>
            
            {/* Tags Section */}
            <div className="flex flex-wrap gap-2 mt-4 justify-center max-w-xs">
                {selectedLead.tags?.map(tag => (
                  <span key={tag} className="px-2 py-0.5 bg-dark-surface rounded text-xs text-gray-300 border border-dark-secondary flex items-center gap-1">
                    {tag} <button onClick={() => handleRemoveTag(tag)} className="hover:text-red-400"><X size={10}/></button>
                  </span>
                ))}
                <div className="relative">
                   <input 
                      type="text" 
                      placeholder="+ Tag" 
                      className="w-16 bg-transparent border border-dashed border-gray-600 rounded px-1.5 py-0.5 text-xs text-gray-300 focus:w-24 transition-all focus:border-primary focus:outline-none"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={handleAddTag}
                   />
                </div>
            </div>

            <div className="flex gap-3 mt-6 w-full justify-center">
               <Button 
                  onClick={handleDraftEmail}
                  className="rounded-full w-12 h-12 p-0 flex items-center justify-center shadow-lg shadow-primary/20"
                  title="Draft Email with AI"
               >
                  <Sparkles size={20}/>
               </Button>
               <Button variant="secondary" className="rounded-full w-12 h-12 p-0 flex items-center justify-center" title="Call"><Phone size={20}/></Button>
               <Button variant="secondary" className="rounded-full w-12 h-12 p-0 flex items-center justify-center text-[#0077b5]" title="LinkedIn"><Linkedin size={20}/></Button>
            </div>
          </div>

          <div className="space-y-6">
             <Card>
               <div className="p-4 space-y-4">
                 <h3 className="text-sm font-bold uppercase text-gray-400 border-b border-dark-secondary pb-2">Contact Information</h3>
                 <div className="grid gap-4 text-sm">
                   <div className="flex justify-between items-center group">
                     <span className="text-gray-400 flex items-center gap-2"><Mail size={14}/> Email</span>
                     <div className="flex items-center gap-2">
                        <span className="text-white select-all">{selectedLead.email}</span>
                        <div className="w-2 h-2 rounded-full bg-green-500" title="Verified"></div>
                     </div>
                   </div>
                   <div className="flex justify-between items-center">
                     <span className="text-gray-400 flex items-center gap-2"><Phone size={14}/> Phone</span>
                     <span className="text-white">{selectedLead.phone || 'N/A'}</span>
                   </div>
                 </div>
               </div>
             </Card>

             <Card>
               <div className="p-4">
                 <div className="flex justify-between items-center mb-3">
                   <h3 className="text-sm font-bold uppercase text-gray-400 flex items-center gap-2"><FileText size={14}/> Notes & Context</h3>
                   <Button size="sm" variant="outline" onClick={handleGenerateIcebreaker} disabled={isIcebreakerLoading} className="text-xs h-7 px-2">
                      {isIcebreakerLoading ? <Sparkles className="animate-spin mr-1" size={12} /> : <Sparkles className="mr-1" size={12} />} 
                      AI Icebreaker
                   </Button>
                 </div>
                 <Textarea 
                   placeholder="Add notes about this lead..." 
                   value={leadNotes}
                   onChange={(e) => setLeadNotes(e.target.value)}
                   className="min-h-[120px] text-sm mb-2 bg-dark-surface"
                 />
                 <div className="flex justify-end">
                   <Button size="sm" onClick={handleSaveNotes}>Save Notes</Button>
                 </div>
               </div>
             </Card>

             {/* Mock Activity Feed */}
             <div>
               <h3 className="text-sm font-bold uppercase text-gray-400 mb-3 ml-1">Recent Activity</h3>
               <div className="space-y-0 border-l border-dark-secondary ml-2">
                  <div className="pl-4 pb-6 relative">
                     <div className="absolute -left-1.5 top-1 w-3 h-3 rounded-full bg-primary border border-dark"></div>
                     <p className="text-sm text-white">Sent email "Introduction"</p>
                     <p className="text-xs text-gray-500 flex items-center gap-1 mt-1"><Clock size={10}/> 2 days ago</p>
                  </div>
                  <div className="pl-4 pb-6 relative">
                     <div className="absolute -left-1.5 top-1 w-3 h-3 rounded-full bg-green-500 border border-dark"></div>
                     <p className="text-sm text-white">Lead status changed to <strong>{selectedLead.status}</strong></p>
                     <p className="text-xs text-gray-500 flex items-center gap-1 mt-1"><Clock size={10}/> 1 week ago</p>
                  </div>
               </div>
             </div>
             
             <div className="flex justify-center gap-4 pt-4">
                 <button onClick={(e) => handleEditClick(selectedLead, e as any)} className="text-gray-400 hover:text-white text-sm underline decoration-gray-600 underline-offset-4">Edit Profile</button>
                 <button onClick={() => { setItemsToDelete([selectedLead.id]); setIsDeleteModalOpen(true); }} className="text-error hover:text-red-400 text-sm underline decoration-red-900 underline-offset-4">Delete Prospect</button>
             </div>
          </div>
        </SlideOver>
      )}

      {/* Company Details */}
      {selectedCompany && (
        <SlideOver isOpen={!!selectedCompany} onClose={() => setSelectedCompany(null)} title="Company Profile" width="max-w-lg">
          <div className="relative h-32 bg-gradient-to-r from-blue-900 to-dark-secondary -mx-6 -mt-6 mb-12">
             <div className="absolute -bottom-8 left-6">
                <img src={selectedCompany.logoUrl} alt={selectedCompany.name} className="w-20 h-20 rounded bg-white p-2 shadow-lg border border-dark-secondary object-contain" />
             </div>
             {selectedCompany.tier && (
                <div className="absolute bottom-2 right-6 bg-black/30 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-white border border-white/10">
                   {selectedCompany.tier}
                </div>
             )}
          </div>
          
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white">{selectedCompany.name}</h2>
            <div className="flex items-center gap-2 text-primary mt-1">
               <span>{selectedCompany.industry}</span>
               <span className="text-gray-600">•</span>
               <span className="text-gray-400 text-sm">{selectedCompany.location}</span>
            </div>
            <p className="mt-4 text-gray-300 text-sm leading-relaxed">
              {selectedCompany.description || `${selectedCompany.name} is a leading company in the ${selectedCompany.industry} sector, known for its innovation and growth.`}
            </p>
            
            <div className="flex gap-3 mt-6">
               <Button variant="outline" className="flex-1 gap-2"><Globe size={16}/> Website</Button>
               <Button variant="outline" className="flex-1 gap-2"><Linkedin size={16}/> LinkedIn</Button>
            </div>
          </div>

          {/* Company Tabs */}
          <div className="flex border-b border-dark-secondary mb-6">
             <button 
               onClick={() => setCompanyTab('overview')}
               className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${companyTab === 'overview' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
             >
               Overview
               {companyTab === 'overview' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"></span>}
             </button>
             <button 
               onClick={() => setCompanyTab('people')}
               className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${companyTab === 'people' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
             >
               People ({getCompanyLeads(selectedCompany.name).length})
               {companyTab === 'people' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"></span>}
             </button>
             <button 
               onClick={() => setCompanyTab('deals')}
               className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${companyTab === 'deals' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
             >
               Deals ({getCompanyDeals(selectedCompany.name).length})
               {companyTab === 'deals' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"></span>}
             </button>
             <button 
               onClick={() => setCompanyTab('signals')}
               className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${companyTab === 'signals' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
             >
               Signals
               {companyTab === 'signals' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"></span>}
             </button>
          </div>

          {companyTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in duration-300">
               <div className="grid grid-cols-2 gap-4">
                  <Card className="p-4 bg-dark-surface/50">
                     <div className="text-gray-400 text-xs uppercase font-bold mb-1">Employees</div>
                     <div className="text-lg font-semibold flex items-center gap-2"><Users size={16} className="text-blue-400"/> {selectedCompany.employees}</div>
                  </Card>
                  <Card className="p-4 bg-dark-surface/50">
                     <div className="text-gray-400 text-xs uppercase font-bold mb-1">Revenue</div>
                     <div className="text-lg font-semibold flex items-center gap-2"><DollarSign size={16} className="text-green-400"/> {selectedCompany.revenue}</div>
                  </Card>
               </div>

               {selectedCompany.techStack && (
                 <div>
                    <h3 className="text-sm font-bold uppercase text-gray-400 mb-3">Tech Stack</h3>
                    <div className="flex flex-wrap gap-2">
                       {selectedCompany.techStack.map(tech => (
                          <span key={tech} className="px-3 py-1 rounded-full bg-dark-surface border border-dark-secondary text-xs text-gray-300 flex items-center gap-1">
                             <Tag size={12}/> {tech}
                          </span>
                       ))}
                    </div>
                 </div>
               )}

               <Card className="p-4 border-blue-500/30 bg-blue-500/5">
                  <div className="flex justify-between items-center">
                     <span className="text-sm text-blue-300 font-medium">Total Pipeline Value</span>
                     <span className="text-lg font-bold text-white">${getCompanyValue(selectedCompany.name).toLocaleString()}</span>
                  </div>
               </Card>
            </div>
          )}

          {companyTab === 'people' && (
             <div className="space-y-3 animate-in fade-in duration-300">
               {getCompanyLeads(selectedCompany.name).length > 0 ? (
                 getCompanyLeads(selectedCompany.name).map(lead => (
                   <div key={lead.id} className="flex items-center gap-3 p-3 rounded bg-dark-surface border border-dark-secondary hover:border-primary transition-colors cursor-pointer group" onClick={() => {setSelectedCompany(null); setSelectedLead(lead);}}>
                      <img src={lead.avatarUrl} className="w-10 h-10 rounded-full" alt={lead.name} />
                      <div className="flex-1">
                         <div className="font-medium text-sm text-white">{lead.name}</div>
                         <div className="text-xs text-gray-500">{lead.title}</div>
                      </div>
                      <Button size="sm" variant="outline" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"><Mail size={14}/></Button>
                   </div>
                 ))
               ) : (
                 <div className="text-sm text-gray-500 italic text-center py-8">No contacts found for this company.</div>
               )}
             </div>
          )}

          {companyTab === 'deals' && (
             <div className="space-y-3 animate-in fade-in duration-300">
                <div className="flex justify-end mb-2">
                  <Button size="sm" variant="outline" onClick={() => addToast('Deal creation for company coming soon!', 'info')}><Plus size={14} className="mr-1"/> Add Deal</Button>
                </div>
                {getCompanyDeals(selectedCompany.name).length > 0 ? (
                   getCompanyDeals(selectedCompany.name).map(deal => (
                      <Card key={deal.id} className="p-4 hover:border-primary transition-colors group">
                         <div className="flex justify-between items-start mb-1">
                            <h4 className="font-bold text-white text-sm">{deal.title}</h4>
                            <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded font-bold ${
                               deal.stage === 'closed' ? 'bg-green-500/20 text-green-400' : 
                               deal.stage === 'in-progress' ? 'bg-yellow-500/20 text-yellow-400' : 
                               'bg-blue-500/20 text-blue-400'
                            }`}>
                               {deal.stage}
                            </span>
                         </div>
                         <div className="flex justify-between items-end mt-2">
                            <div className="text-xs text-gray-500">Lead: <span className="text-gray-300">{deal.leadName}</span></div>
                            <div className="font-bold text-green-400 text-sm">${deal.value.toLocaleString()}</div>
                         </div>
                      </Card>
                   ))
                ) : (
                   <div className="text-center py-8">
                      <Briefcase size={32} className="mx-auto text-gray-600 mb-2"/>
                      <p className="text-sm text-gray-500">No active deals.</p>
                   </div>
                )}
             </div>
          )}

          {companyTab === 'signals' && (
            <div className="space-y-4 animate-in fade-in duration-300">
               {MOCK_SIGNALS.map(signal => (
                  <Card key={signal.id} className="p-4 flex gap-4 items-center bg-dark-surface/50 hover:bg-dark-surface transition-colors">
                     <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${signal.bg} ${signal.color}`}>
                        <signal.icon size={18} />
                     </div>
                     <div>
                        <div className="flex items-center gap-2 mb-0.5">
                           <span className={`text-[10px] font-bold uppercase px-1.5 rounded border ${signal.color.replace('text', 'border')} bg-transparent opacity-80`}>{signal.type}</span>
                           <span className="text-xs text-gray-500">{signal.date}</span>
                        </div>
                        <p className="text-sm font-medium text-white">{signal.title}</p>
                     </div>
                  </Card>
               ))}
               <div className="pt-4 text-center">
                  <p className="text-xs text-gray-500">AI-generated buying signals based on public news and data.</p>
               </div>
            </div>
          )}

          <div className="flex justify-center gap-4 pt-8 mt-8 border-t border-dark-secondary">
             <button onClick={(e) => handleEditClick(selectedCompany, e as any)} className="text-gray-400 hover:text-white text-sm underline decoration-gray-600 underline-offset-4">Edit Company</button>
             <button onClick={() => { setItemsToDelete([selectedCompany.id]); setIsDeleteModalOpen(true); }} className="text-error hover:text-red-400 text-sm underline decoration-red-900 underline-offset-4">Delete Company</button>
         </div>
        </SlideOver>
      )}

      {/* --- Modals --- */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`${editingId ? 'Edit' : 'Add New'} ${view === 'people' ? 'Prospect' : 'Company'}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit}>{editingId ? 'Update' : 'Create'}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input 
            label="Name" 
            value={formData.name || ''}
            onChange={e => setFormData({...formData, name: e.target.value})}
            autoFocus
          />
          
          {view === 'people' ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Input 
                  label="Job Title" 
                  value={formData.title || ''}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                />
                <Input 
                  label="Company" 
                  value={formData.company || ''}
                  onChange={e => setFormData({...formData, company: e.target.value})}
                />
              </div>
              <Input 
                label="Email" 
                value={formData.email || ''}
                onChange={e => setFormData({...formData, email: e.target.value})}
              />
              <Input 
                label="Phone" 
                value={formData.phone || ''}
                onChange={e => setFormData({...formData, phone: e.target.value})}
              />
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4">
                 <Input 
                  label="Industry" 
                  value={formData.industry || ''}
                  onChange={e => setFormData({...formData, industry: e.target.value})}
                />
                <SelectInput
                   label="Tier"
                   value={formData.tier || 'Tier 3'}
                   onChange={e => setFormData({...formData, tier: e.target.value})}
                >
                   <option value="Tier 1">Tier 1 (High Priority)</option>
                   <option value="Tier 2">Tier 2 (Medium)</option>
                   <option value="Tier 3">Tier 3 (Standard)</option>
                </SelectInput>
              </div>
              <Input 
                label="Tech Stack (comma separated)" 
                value={Array.isArray(formData.techStack) ? formData.techStack.join(', ') : (formData.techStack || '')}
                onChange={e => setFormData({...formData, techStack: e.target.value.split(',').map((s: string) => s.trim())})}
                placeholder="e.g. React, Node.js, AWS"
              />
              <Input 
                label="Website" 
                value={formData.website || ''}
                onChange={e => setFormData({...formData, website: e.target.value})}
              />
               <Textarea 
                label="Description" 
                value={formData.description || ''}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="min-h-[80px]"
              />
            </>
          )}
          <Input 
            label="Location" 
            value={formData.location || ''}
            onChange={e => setFormData({...formData, location: e.target.value})}
          />
        </div>
      </Modal>

      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Import Data"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsImportModalOpen(false)}>Cancel</Button>
            <Button onClick={handleImport}>Start Import</Button>
          </>
        }
      >
         <div className="text-center p-4 border-2 border-dashed border-dark-secondary rounded-lg bg-dark-surface/30 cursor-pointer hover:border-primary transition-colors">
            <Upload size={48} className="mx-auto text-gray-500 mb-4" />
            <p className="font-medium text-white">Click to upload or drag and drop</p>
            <p className="text-sm text-gray-400 mt-1">CSV, XLS, or JSON (max 10MB)</p>
         </div>
         <div className="mt-4 text-sm text-gray-400">
           <p className="font-bold mb-1">Supported Columns:</p>
           <code className="bg-black/30 px-2 py-1 rounded text-xs">Name, Email, Company, Title, Location, Industry</code>
         </div>
      </Modal>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title={`Delete ${itemsToDelete.length} Item(s)`}
        footer={
           <>
              <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete}>Confirm Delete</Button>
           </>
        }
      >
        <div className="flex flex-col items-center text-center p-4">
           <AlertTriangle size={32} className="text-error mb-4"/>
           <p className="text-lg text-white mb-2">Are you absolutely sure?</p>
           <p className="text-gray-400">This action cannot be undone. This will permanently delete {itemsToDelete.length} selected records from your database.</p>
        </div>
      </Modal>
    </div>
  );
};
