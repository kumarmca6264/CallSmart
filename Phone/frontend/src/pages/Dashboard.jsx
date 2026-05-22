import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../api';
import { 
  Search, Plus, Grid, List, ArrowUpDown, Tag, Download, Upload, 
  Star, StarOff, Phone, Mail, Building, MapPin, Eye, Loader2, 
  Trash2, X, AlertCircle, Sparkles, Filter, CheckCircle2, ChevronRight 
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  
  // Contacts data and state
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('alphabetical');
  const [selectedTag, setSelectedTag] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  
  // Unique list of tags & companies for filtering
  const [allTags, setAllTags] = useState([]);
  const [allCompanies, setAllCompanies] = useState([]);
  
  // UI Display state
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  
  // New contact form state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newFavorite, setNewFavorite] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Import State
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState(null);

  // Debounced Search logic
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchContacts(searchTerm);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, sortBy, selectedTag, selectedCompany, favoritesOnly]);

  const fetchContacts = async (search = '') => {
    try {
      setLoading(true);
      setError('');
      
      let url = '/contacts';
      
      // If we are searching, we use the search endpoint, otherwise standard contacts endpoint
      if (search.trim()) {
        url = `/contacts/search?q=${encodeURIComponent(search.trim())}`;
      } else {
        // Build query params for filtering
        const params = [];
        if (sortBy) params.push(`sortBy=${sortBy}`);
        if (selectedTag) params.push(`tag=${encodeURIComponent(selectedTag)}`);
        if (selectedCompany) params.push(`company=${encodeURIComponent(selectedCompany)}`);
        if (favoritesOnly) params.push(`favoritesOnly=true`);
        
        if (params.length > 0) {
          url += `?${params.join('&')}`;
        }
      }

      const response = await API.get(url);
      setContacts(response.data);
      
      // If not searching, update dynamic tags and companies lists for filtering
      if (!search.trim()) {
        // Extract unique tags and companies
        const tagsSet = new Set();
        const companiesSet = new Set();
        response.data.forEach(c => {
          if (c.tags) c.tags.forEach(t => tagsSet.add(t));
          if (c.company) companiesSet.add(c.company);
        });
        setAllTags(Array.from(tagsSet));
        setAllCompanies(Array.from(companiesSet));
      }
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Failed to fetch contacts. Please verify backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async (e, contact) => {
    e.stopPropagation(); // Stop navigation to detail page
    e.preventDefault();
    try {
      const response = await API.put(`/contacts/${contact._id}`, {
        favorite: !contact.favorite
      });
      
      // Update contacts list in state
      setContacts(contacts.map(c => c._id === contact._id ? response.data : c));
      
      // Clear filters/search if necessary or fetch silently
      setSuccess(`Updated favorite status for ${contact.name}`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError('Failed to update favorite status');
    }
  };

  const handleDeleteContact = async (e, id, name) => {
    e.stopPropagation();
    e.preventDefault();
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      await API.delete(`/contacts/${id}`);
      setContacts(contacts.filter(c => c._id !== id));
      setSuccess(`Deleted contact ${name}`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError('Failed to delete contact');
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    if (!newName.trim() || !newPhone.trim()) {
      setFormError('Name and Phone number are required.');
      setSubmitting(false);
      return;
    }

    if (newPhone.trim().length < 7 || newPhone.trim().length > 20) {
      setFormError('Phone number must be between 7 and 20 characters.');
      setSubmitting(false);
      return;
    }

    try {
      const payload = {
        name: newName,
        phone: newPhone,
        email: newEmail,
        company: newCompany,
        address: newAddress,
        tags: newTags,
        favorite: newFavorite
      };
      
      const response = await API.post('/contacts', payload);
      setContacts([response.data, ...contacts]);
      
      // Reset form
      setNewName('');
      setNewPhone('');
      setNewEmail('');
      setNewCompany('');
      setNewAddress('');
      setNewTags('');
      setNewFavorite(false);
      setIsAddModalOpen(false);
      
      setSuccess(`Contact ${payload.name} added successfully!`);
      setTimeout(() => setSuccess(''), 3000);
      fetchContacts(searchTerm); // Refresh to rebuild filters
    } catch (err) {
      console.error(err);
      setFormError(err.response?.data?.message || 'Failed to add contact. Note: phone numbers must be unique.');
    } finally {
      setSubmitting(false);
    }
  };

  // Export handler (CSV or Excel)
  const handleExportFile = async (format) => {
    try {
      setLoading(true);
      setError('');
      
      const user = JSON.parse(localStorage.getItem('phonebookUser'));
      if (!user || !user.token) {
        setError('Not authenticated. Please log in.');
        return;
      }

      // Construct direct backend download URL with auth token
      const baseURL = API.defaults.baseURL || 'http://localhost:5000/api';
      const downloadUrl = `${baseURL}/contacts/export?format=${format}&token=${user.token}`;

      // Open the URL directly in the browser by triggering a download anchor
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `phonebook_contacts.${format}`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      
      setTimeout(() => {
        document.body.removeChild(link);
      }, 150);

      setSuccess(`Contacts exported as ${format.toUpperCase()} successfully!`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Export error:', err);
      setError(`Failed to export as ${format.toUpperCase()}. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  // Import handler (CSV or Excel)
  const handleImportFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setImporting(true);
    setImportSummary(null);
    setError('');
    
    try {
      const response = await API.post('/contacts/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setImportSummary(response.data);
      fetchContacts(searchTerm);
      setSuccess('Contacts imported successfully!');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      console.error('Import error:', err);
      setError(err.response?.data?.message || 'Failed to import contacts from file.');
    } finally {
      setImporting(false);
      // Reset file input
      e.target.value = null;
    }
  };

  // Generate Sample Contacts
  const handleAddSampleContacts = async () => {
    const samples = [
      { name: 'John Doe', phone: '+1-555-0199', email: 'john@example.com', company: 'Google', address: 'Mountain View, CA', tags: 'Work,Tech', favorite: true },
      { name: 'Jane Smith', phone: '+1-555-0188', email: 'jane.smith@design.com', company: 'Figma', address: 'San Francisco, CA', tags: 'Friends,Design', favorite: false },
      { name: 'Robert Johnson', phone: '+1-555-0177', email: 'robert@builders.com', company: 'BuildCorp', address: 'Austin, TX', tags: 'Work,Supplier', favorite: true },
      { name: 'Emily Davis', phone: '+1-555-0166', email: 'emily@family.org', company: '', address: 'Chicago, IL', tags: 'Family', favorite: false },
      { name: 'Mom', phone: '+1-555-0155', email: 'mom@home.com', company: '', address: 'New York, NY', tags: 'Family,Favorites', favorite: true }
    ];

    try {
      setLoading(true);
      let count = 0;
      for (const sample of samples) {
        try {
          await API.post('/contacts', sample);
          count++;
        } catch (e) {
          // Skip duplicates silently during sample generation
        }
      }
      setSuccess(`Added ${count} sample contacts successfully.`);
      setTimeout(() => setSuccess(''), 3000);
      fetchContacts(searchTerm);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(part => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Upper Status Notifications */}
      {success && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/30 dark:border-emerald-800/30 text-emerald-600 dark:text-emerald-400 flex items-start space-x-2 text-sm shadow-sm animate-fade-in">
          <CheckCircle2 className="shrink-0 mt-0.5" size={16} />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200/30 dark:border-red-800/30 text-red-600 dark:text-red-400 flex items-start space-x-2 text-sm shadow-sm animate-fade-in">
          <AlertCircle className="shrink-0 mt-0.5" size={16} />
          <span>{error}</span>
        </div>
      )}

      {importSummary && (
        <div className="mb-6 p-4 rounded-xl bg-sky-50 dark:bg-sky-950/20 border border-sky-200/30 dark:border-sky-800/30 text-sky-700 dark:text-sky-300 shadow-sm animate-fade-in">
          <div className="flex items-center space-x-2 mb-2 font-medium">
            <Sparkles size={16} />
            <span>File Import Completed</span>
          </div>
          <p className="text-sm">
            Imported: <strong className="text-emerald-500">{importSummary.successCount}</strong> | 
            Duplicates: <strong className="text-amber-500">{importSummary.duplicateCount}</strong> | 
            Errors: <strong className="text-red-500">{importSummary.errorCount}</strong>
          </p>
          {importSummary.errors.length > 0 && (
            <div className="mt-2 text-xs max-h-24 overflow-y-auto bg-white/50 dark:bg-slate-900/50 p-2 rounded border border-slate-200/30 dark:border-slate-800/30">
              <span className="font-semibold block mb-1">Import Log:</span>
              <ul className="list-disc pl-4 space-y-0.5">
                {importSummary.errors.slice(0, 5).map((err, idx) => (
                  <li key={idx} className="text-slate-500 dark:text-slate-400">{err}</li>
                ))}
                {importSummary.errors.length > 5 && (
                  <li>and {importSummary.errors.length - 5} more logs...</li>
                )}
              </ul>
            </div>
          )}
          <button 
            onClick={() => setImportSummary(null)} 
            className="text-xs text-sky-500 hover:underline mt-2 font-medium"
          >
            Dismiss Report
          </button>
        </div>
      )}

      {/* Hero Search Section */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
              My Phonebook <span className="text-xs px-2.5 py-1 rounded-full bg-sky-100 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 font-semibold">{contacts.length} Contacts</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Search, filter, edit, and organize contacts instantly.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 items-center w-full sm:w-auto">
            {/* Import Button */}
            <label className="flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer shadow-sm text-sm font-medium transition-all w-full">
              {importing ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
              <span>Import<span className="hidden md:inline"> CSV/Excel</span></span>
              <input
                type="file"
                accept=".csv, .xlsx, .xls"
                onChange={handleImportFile}
                className="hidden"
                disabled={importing}
              />
            </label>

            {/* Export CSV Button */}
            <button
              onClick={() => handleExportFile('csv')}
              className="flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 shadow-sm text-sm font-medium transition-all w-full"
            >
              <Download size={16} />
              <span>Export<span className="hidden md:inline"> CSV</span></span>
            </button>

            {/* Add Contact Button */}
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="col-span-2 sm:col-span-1 flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white font-medium shadow-md shadow-sky-500/10 hover:shadow-lg transition-all text-sm w-full"
            >
              <Plus size={18} />
              <span>Add Contact</span>
            </button>
          </div>
        </div>

        {/* Search, Filter & Sort Controls Grid */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 p-4 shadow-sm flex flex-col space-y-4">
          <div className="flex flex-col lg:flex-row gap-4 items-center">
            {/* Search Input Box */}
            <div className="relative w-full lg:flex-1">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Search size={18} />
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by Name, Phone, Email, Company, or Tag..."
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center space-x-2 w-full lg:w-auto self-stretch">
              <div className="relative flex-1 lg:flex-initial">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                  <ArrowUpDown size={14} />
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full lg:w-48 pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-700 dark:text-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all appearance-none"
                >
                  <option value="alphabetical">Alphabetical (A-Z)</option>
                  <option value="recent">Recently Added</option>
                  <option value="favorite">Favorites First</option>
                </select>
              </div>

              {/* Grid / List view switcher toggle */}
              <div className="flex rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-slate-800 text-sky-500 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                  title="Grid View"
                >
                  <Grid size={16} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-slate-800 text-sky-500 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                  title="List View"
                >
                  <List size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Filtering Pills Row */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-sm">
            <div className="flex items-center text-slate-400 space-x-1.5 font-medium shrink-0 mr-1">
              <Filter size={14} />
              <span>Filters:</span>
            </div>

            {/* Favorite Filter Toggle */}
            <button
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className={`flex items-center space-x-1 px-3 py-1 rounded-full border transition-all ${
                favoritesOnly 
                  ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-900 text-amber-600 dark:text-amber-400 shadow-sm' 
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-850'
              }`}
            >
              <Star size={13} className={favoritesOnly ? 'fill-current' : ''} />
              <span>Favorites Only</span>
            </button>

            {/* Tags Dropdown filter */}
            {allTags.length > 0 && (
              <div className="relative">
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  className="pl-3 pr-8 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-transparent text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-850 text-sm focus:outline-none appearance-none cursor-pointer"
                >
                  <option value="">All Tags</option>
                  {allTags.map(tag => (
                    <option key={tag} value={tag}>{tag}</option>
                  ))}
                </select>
                <Tag size={10} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            )}

            {/* Company Dropdown filter */}
            {allCompanies.length > 0 && (
              <div className="relative">
                <select
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value)}
                  className="pl-3 pr-8 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-transparent text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-850 text-sm focus:outline-none appearance-none cursor-pointer"
                >
                  <option value="">All Companies</option>
                  {allCompanies.map(comp => (
                    <option key={comp} value={comp}>{comp}</option>
                  ))}
                </select>
                <Building size={10} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            )}

            {/* Clear Filters indicator */}
            {(favoritesOnly || selectedTag || selectedCompany || searchTerm) && (
              <button
                onClick={() => {
                  setFavoritesOnly(false);
                  setSelectedTag('');
                  setSelectedCompany('');
                  setSearchTerm('');
                }}
                className="text-sky-500 hover:text-sky-600 dark:hover:text-sky-400 text-xs font-semibold underline hover:no-underline ml-auto"
              >
                Clear All Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Loading state indicator */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <Loader2 className="animate-spin text-sky-500" size={36} />
          <p className="text-slate-400 text-sm">Searching records...</p>
        </div>
      ) : contacts.length === 0 ? (
        // Empty State Screen
        <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center max-w-xl mx-auto my-12 shadow-sm animate-fade-in">
          <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-400 flex items-center justify-center mx-auto mb-4">
            <Search size={24} />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">No contacts found</h3>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-2 max-w-sm mx-auto">
            {searchTerm || selectedTag || selectedCompany || favoritesOnly
              ? "We couldn't find matches for your active filters. Try adjusting your query."
              : "Your smart phonebook is currently empty. Get started by adding a new contact or generating mock items."}
          </p>
          
          <div className="mt-8 flex justify-center gap-4">
            {!(searchTerm || selectedTag || selectedCompany || favoritesOnly) && (
              <button
                onClick={handleAddSampleContacts}
                className="px-4 py-2.5 rounded-xl border border-sky-200 dark:border-sky-900 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/20 font-medium text-sm transition-all"
              >
                Populate Sample Contacts
              </button>
            )}
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-medium text-sm hover:shadow-lg transition-all"
            >
              Add New Contact
            </button>
          </div>
        </div>
      ) : (
        /* Contact List / Grid Render */
        <div className="animate-fade-in">
          {viewMode === 'grid' ? (
            /* Grid View layout card design */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {contacts.map((contact) => (
                <div
                  key={contact._id}
                  onClick={() => navigate(`/contact/${contact._id}`)}
                  className="group relative bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 hover:border-sky-500/40 dark:hover:border-sky-500/40 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* Top row elements */}
                    <div className="flex items-start justify-between mb-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-400 text-white font-bold flex items-center justify-center text-base shadow-sm">
                        {getInitials(contact.name)}
                      </div>
                      
                      {/* Action buttons */}
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={(e) => handleToggleFavorite(e, contact)}
                          className={`p-2 rounded-xl border border-transparent transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${
                            contact.favorite ? 'text-amber-500' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                          }`}
                          title={contact.favorite ? "Remove Favorite" : "Add Favorite"}
                        >
                          <Star size={16} className={contact.favorite ? 'fill-current' : ''} />
                        </button>
                        
                        <button
                          onClick={(e) => handleDeleteContact(e, contact._id, contact.name)}
                          className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                          title="Delete Contact"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Name and Company */}
                    <div className="mb-4">
                      <h4 className="font-bold text-slate-800 dark:text-white group-hover:text-sky-500 transition-colors truncate">
                        {contact.name}
                      </h4>
                      {contact.company ? (
                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mt-0.5">
                          {contact.company}
                        </span>
                      ) : (
                        <span className="text-xs text-transparent block mt-0.5 select-none">No Company</span>
                      )}
                    </div>

                    {/* Quick contacts stats */}
                    <div className="space-y-2 text-sm text-slate-500 dark:text-slate-400 mb-4">
                      <div className="flex items-center space-x-2">
                        <Phone size={14} className="text-slate-400" />
                        <span className="truncate">{contact.phone}</span>
                      </div>
                      {contact.email && (
                        <div className="flex items-center space-x-2">
                          <Mail size={14} className="text-slate-400" />
                          <span className="truncate text-xs">{contact.email}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tags Pillbox */}
                  {contact.tags && contact.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                      {contact.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-semibold bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 px-2 py-0.5 rounded-md"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            /* List View Layout design */
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                <thead className="bg-slate-55/30 dark:bg-slate-950/20">
                  <tr>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Contact</th>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Phone</th>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Email</th>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Tags</th>
                    <th scope="col" className="relative px-6 py-3.5"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {contacts.map((contact) => (
                    <tr
                      key={contact._id}
                      onClick={() => navigate(`/contact/${contact._id}`)}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-850/40 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-400 text-white font-bold flex items-center justify-center text-xs shrink-0">
                            {getInitials(contact.name)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">{contact.name}</div>
                            {contact.company && (
                              <div className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[200px]">{contact.company}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">{contact.phone}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-400 dark:text-slate-500 font-mono text-xs">{contact.email || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-wrap gap-1.5">
                          {contact.tags && contact.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[9px] font-semibold bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 px-2 py-0.5 rounded-md"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={(e) => handleToggleFavorite(e, contact)}
                            className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 ${contact.favorite ? 'text-amber-500' : 'text-slate-400'}`}
                            title={contact.favorite ? "Remove Favorite" : "Add Favorite"}
                          >
                            <Star size={15} className={contact.favorite ? 'fill-current' : ''} />
                          </button>
                          
                          <button
                            onClick={() => navigate(`/contact/${contact._id}`)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="View Contact"
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            onClick={(e) => handleDeleteContact(e, contact._id, contact.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Contact Slide-over Panel (Modal) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 dark:bg-black/60 backdrop-blur-sm transition-all duration-300">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full overflow-y-auto p-6 md:p-8 flex flex-col justify-between shadow-2xl animate-fade-in">
            {/* Header info */}
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-slate-150 dark:border-slate-800">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Sparkles className="text-sky-500" size={20} /> Add New Contact
                </h3>
                <button
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setFormError('');
                  }}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              {formError && (
                <div className="my-4 p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200/30 dark:border-red-800/30 text-red-600 dark:text-red-400 flex items-start space-x-2 text-sm">
                  <AlertCircle className="shrink-0 mt-0.5" size={16} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Add form Fields */}
              <form onSubmit={handleAddContact} className="space-y-4 mt-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Contact Name *
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+1 (555) 0199"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Company
                    </label>
                    <input
                      type="text"
                      value={newCompany}
                      onChange={(e) => setNewCompany(e.target.value)}
                      placeholder="Acme Corp"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Tags (comma separated)
                    </label>
                    <input
                      type="text"
                      value={newTags}
                      onChange={(e) => setNewTags(e.target.value)}
                      placeholder="Work, Friend, VIP"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Address
                  </label>
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="123 Main St, Springfield, OR"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Favorite Checkbox */}
                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="favoriteCheck"
                    checked={newFavorite}
                    onChange={(e) => setNewFavorite(e.target.checked)}
                    className="w-4.5 h-4.5 rounded text-sky-500 focus:ring-sky-500 border-slate-300 focus:outline-none cursor-pointer"
                  />
                  <label htmlFor="favoriteCheck" className="text-sm font-semibold text-slate-700 dark:text-slate-350 cursor-pointer">
                    Add to Favorites immediately
                  </label>
                </div>
              </form>
            </div>

            {/* Form Actions Footer */}
            <div className="border-t border-slate-150 dark:border-slate-800 pt-6 mt-8 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setFormError('');
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-250 dark:border-slate-850 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850 font-semibold text-sm transition-all"
              >
                Cancel
              </button>
              
              <button
                type="submit"
                onClick={handleAddContact}
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white font-semibold text-sm transition-all shadow-md shadow-sky-500/10 flex items-center justify-center space-x-1.5 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    <span>Save Contact</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
