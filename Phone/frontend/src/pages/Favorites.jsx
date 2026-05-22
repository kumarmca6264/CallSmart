import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';
import { 
  Star, StarOff, Phone, Mail, Search, Grid, List, 
  ArrowUpDown, Loader2, AlertCircle, Sparkles, X 
} from 'lucide-react';

export default function Favorites() {
  const navigate = useNavigate();

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Search & Sorting inside favorites
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('alphabetical');
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    fetchFavorites();
  }, [sortBy]);

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      setError('');
      // Request only favorites
      const response = await API.get(`/contacts?favoritesOnly=true&sortBy=${sortBy}`);
      setContacts(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch favorite contacts.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (e, id, name) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      const response = await API.put(`/contacts/${id}`, { favorite: false });
      setContacts(contacts.filter(c => c._id !== id));
      setSuccess(`Removed ${name} from favorites.`);
      setTimeout(() => setSuccess(''), 2500);
    } catch (err) {
      console.error(err);
      setError('Failed to update favorite status.');
    }
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(part => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  };

  // Filter contacts by search query on the client side (for speedy, instant filtration)
  const filteredContacts = contacts.filter(contact => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      contact.name.toLowerCase().includes(q) ||
      contact.phone.includes(q) ||
      (contact.email && contact.email.toLowerCase().includes(q)) ||
      (contact.company && contact.company.toLowerCase().includes(q))
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {success && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/30 dark:border-emerald-800/30 text-emerald-600 dark:text-emerald-400 flex items-start space-x-2 text-sm shadow-sm animate-fade-in">
          <Sparkles className="shrink-0 mt-0.5" size={16} />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200/30 dark:border-red-800/30 text-red-600 dark:text-red-400 flex items-start space-x-2 text-sm shadow-sm animate-fade-in">
          <AlertCircle className="shrink-0 mt-0.5" size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            Favorite Contacts <Star className="text-amber-500 fill-current" size={24} />
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Quick-dial your most frequent contacts instantly.
          </p>
        </div>
      </div>

      {/* Search and view options */}
      {contacts.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center mb-8">
          <div className="relative flex-1 w-full">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <Search size={18} />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search within favorites..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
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

          <div className="flex items-center space-x-2 w-full md:w-auto shrink-0">
            <div className="relative flex-1 md:flex-initial">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <ArrowUpDown size={14} />
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full md:w-44 pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-700 dark:text-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all appearance-none cursor-pointer"
              >
                <option value="alphabetical">Alphabetical (A-Z)</option>
                <option value="recent">Recently Added</option>
              </select>
            </div>

            <div className="flex rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 p-1 shrink-0">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-slate-800 text-sky-500 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                title="Grid View"
              >
                <Grid size={15} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-slate-800 text-sky-500 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                title="List View"
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <Loader2 className="animate-spin text-sky-500" size={36} />
          <p className="text-slate-400 text-sm">Scanning speed-dial...</p>
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center max-w-md mx-auto my-12 shadow-sm animate-fade-in">
          <div className="w-14 h-14 bg-amber-50 dark:bg-amber-950/20 rounded-full text-amber-500 flex items-center justify-center mx-auto mb-4 border border-amber-250/20">
            <Star size={24} className="fill-current" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">No favorites found</h3>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-2">
            {searchTerm 
              ? `We couldn't find matching favorites for "${searchTerm}".`
              : "To tag speed-dial contacts, click the Star icon on any contact card in your dashboard."}
          </p>
          {!searchTerm && (
            <button
              onClick={() => navigate('/')}
              className="mt-6 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-medium text-sm hover:shadow-lg transition-all"
            >
              Browse All Contacts
            </button>
          )}
        </div>
      ) : (
        /* Render Favorites list */
        <div className="animate-fade-in">
          {viewMode === 'grid' ? (
            /* Speed dial visual grids */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {filteredContacts.map(contact => (
                <div
                  key={contact._id}
                  onClick={() => navigate(`/contact/${contact._id}`)}
                  className="group relative bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 hover:border-amber-500/40 dark:hover:border-amber-500/40 rounded-3xl p-5 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col items-center text-center"
                >
                  {/* Remove Favorite absolute star */}
                  <button
                    onClick={(e) => handleRemoveFavorite(e, contact._id, contact.name)}
                    className="absolute top-3 right-3 p-1.5 rounded-lg text-amber-500 hover:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    title="Remove Favorite"
                  >
                    <Star size={16} className="fill-current" />
                  </button>

                  {/* Circle Avatar badge */}
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-orange-400 text-white font-bold flex items-center justify-center text-xl shadow-md border-4 border-white dark:border-slate-900 mb-4 group-hover:scale-105 transition-all">
                    {getInitials(contact.name)}
                  </div>

                  <h4 className="font-bold text-slate-800 dark:text-white truncate max-w-full text-sm group-hover:text-amber-500 transition-colors">
                    {contact.name}
                  </h4>
                  
                  {contact.company && (
                    <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate max-w-full mt-0.5">
                      {contact.company}
                    </span>
                  )}

                  {/* Speed-dial direct actions */}
                  <div className="flex space-x-2 mt-4" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={`tel:${contact.phone}`}
                      className="w-8 h-8 rounded-full bg-sky-50 dark:bg-sky-950/20 text-sky-500 hover:bg-sky-100 dark:hover:bg-sky-950/40 flex items-center justify-center transition-colors"
                      title={`Call ${contact.name}`}
                    >
                      <Phone size={13} />
                    </a>
                    {contact.email && (
                      <a
                        href={`mailto:${contact.email}`}
                        className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 hover:bg-emerald-100 dark:hover:bg-emerald-950/40 flex items-center justify-center transition-colors"
                        title={`Email ${contact.name}`}
                      >
                        <Mail size={13} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Row Table List View */
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                <thead className="bg-slate-55/30 dark:bg-slate-950/20">
                  <tr>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Contact</th>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Phone</th>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Email</th>
                    <th scope="col" className="relative px-6 py-3.5"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredContacts.map(contact => (
                    <tr
                      key={contact._id}
                      onClick={() => navigate(`/contact/${contact._id}`)}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-850/40 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-400 text-white font-bold flex items-center justify-center text-xs shrink-0">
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
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={(e) => handleRemoveFavorite(e, contact._id, contact.name)}
                            className="p-1.5 rounded-lg text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Remove Favorite"
                          >
                            <Star size={15} className="fill-current" />
                          </button>
                          
                          <a
                            href={`tel:${contact.phone}`}
                            className="p-1.5 rounded-lg text-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/20"
                          >
                            <Phone size={15} />
                          </a>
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
    </div>
  );
}
