import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api';
import { 
  ArrowLeft, Edit2, Trash2, Star, Phone, Mail, Building, MapPin, 
  Tag, Save, X, Loader2, AlertCircle, CheckCircle2, Copy, Check 
} from 'lucide-react';

export default function ContactDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Contact State
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Edit mode states
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [address, setAddress] = useState('');
  const [tags, setTags] = useState('');
  const [favorite, setFavorite] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Quick Utilities State
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    fetchContactDetails();
  }, [id]);

  const fetchContactDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get(`/contacts/${id}`);
      setContact(response.data);
      
      // Populate edit form states
      setName(response.data.name);
      setPhone(response.data.phone);
      setEmail(response.data.email || '');
      setCompany(response.data.company || '');
      setAddress(response.data.address || '');
      setTags(response.data.tags ? response.data.tags.join(', ') : '');
      setFavorite(response.data.favorite || false);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load contact details.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async () => {
    try {
      const updatedFav = !favorite;
      const response = await API.put(`/contacts/${id}`, { favorite: updatedFav });
      setContact(response.data);
      setFavorite(response.data.favorite);
      setSuccess(`Updated favorite status!`);
      setTimeout(() => setSuccess(''), 2500);
    } catch (err) {
      console.error(err);
      setError('Failed to update favorite status.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to permanently delete ${contact.name}?`)) return;

    try {
      setSubmitting(true);
      await API.delete(`/contacts/${id}`);
      navigate('/');
    } catch (err) {
      console.error(err);
      setError('Failed to delete contact.');
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!name.trim() || !phone.trim()) {
      setError('Name and Phone number are required.');
      return;
    }

    if (phone.trim().length < 7 || phone.trim().length > 20) {
      setError('Phone number must be between 7 and 20 characters.');
      return;
    }

    if (email.trim()) {
      const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
      if (!emailRegex.test(email.trim())) {
        setError('Invalid email address format.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        name,
        phone,
        email,
        company,
        address,
        tags,
        favorite
      };
      const response = await API.put(`/contacts/${id}`, payload);
      setContact(response.data);
      setIsEditing(false);
      setSuccess('Contact details updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to update contact. Phone number might be duplicate.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyToClipboard = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === 'phone') {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } else {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(part => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)] space-y-4">
        <Loader2 className="animate-spin text-sky-500" size={36} />
        <p className="text-slate-400 text-sm">Loading contact card...</p>
      </div>
    );
  }

  if (error && !contact) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200/30 dark:border-red-805/30 text-red-600 dark:text-red-400 flex flex-col items-center space-y-4">
          <AlertCircle size={32} />
          <p className="font-medium">{error}</p>
          <button 
            onClick={() => navigate('/')}
            className="flex items-center space-x-1.5 px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg text-sm"
          >
            <ArrowLeft size={16} />
            <span>Go Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {/* Upper Back Nav Row */}
      <div className="mb-6 flex justify-between items-center">
        <button
          onClick={() => navigate('/')}
          className="flex items-center space-x-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} />
          <span>Back to Phonebook</span>
        </button>

        {!isEditing && contact && (
          <div className="flex space-x-3">
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl border border-slate-250 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850 font-medium text-sm transition-all"
            >
              <Edit2 size={14} />
              <span>Edit</span>
            </button>
            <button
              onClick={handleDelete}
              disabled={submitting}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40 font-medium text-sm transition-all"
            >
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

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

      {contact && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-3xl p-6 md:p-8 shadow-sm overflow-hidden animate-fade-in">
          {isEditing ? (
            /* Editing Layout Mode */
            <form onSubmit={handleUpdate} className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">Edit Contact Details</h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setError('');
                  }}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Contact Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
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
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@mail.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Company
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Google"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="123 Road, NY"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="Work, Friend"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-250 dark:border-slate-800 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Favorites checkbox */}
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="editFavCheck"
                  checked={favorite}
                  onChange={(e) => setFavorite(e.target.checked)}
                  className="w-4.5 h-4.5 rounded text-sky-500 focus:ring-sky-500 border-slate-300 focus:outline-none cursor-pointer"
                />
                <label htmlFor="editFavCheck" className="text-sm font-semibold text-slate-700 dark:text-slate-350 cursor-pointer">
                  Mark as Favorite contact
                </label>
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setError('');
                  }}
                  className="px-5 py-2.5 rounded-xl border border-slate-250 dark:border-slate-850 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850 font-semibold text-sm transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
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
                      <Save size={16} />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* Contact Card View Mode */
            <div>
              {/* Header profile panel */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                {/* Large initial avatar */}
                <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-sky-400 to-indigo-400 text-white font-bold flex items-center justify-center text-4xl shadow-md border-4 border-white dark:border-slate-900 shrink-0">
                  {getInitials(contact.name)}
                </div>

                <div className="text-center sm:text-left flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-center sm:justify-start">
                    <h2 className="text-2xl font-black text-slate-800 dark:text-white truncate">
                      {contact.name}
                    </h2>
                    
                    {/* Star Favorite icon toggle */}
                    <button
                      onClick={handleToggleFavorite}
                      className={`p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-850 transition-colors ${
                        favorite ? 'text-amber-500' : 'text-slate-300 dark:text-slate-650'
                      }`}
                      title={favorite ? "Remove Favorite" : "Add Favorite"}
                    >
                      <Star size={20} className={favorite ? 'fill-current' : ''} />
                    </button>
                  </div>

                  {contact.company && (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-500 mt-2">
                      <Building size={12} />
                      <span>{contact.company}</span>
                    </span>
                  )}

                  {/* Tags panel */}
                  {contact.tags && contact.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 justify-center sm:justify-start mt-4">
                      {contact.tags.map(tag => (
                        <span 
                          key={tag}
                          className="flex items-center space-x-1 px-2.5 py-0.5 rounded-md text-xs bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 font-semibold"
                        >
                          <Tag size={10} />
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Data list rows */}
              <div className="mt-8 space-y-6">
                {/* Phone details row */}
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                    <Phone size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number</span>
                    <span className="text-base text-slate-800 dark:text-slate-100 font-medium block mt-0.5 font-mono">{contact.phone}</span>
                  </div>
                  <div className="flex space-x-2 shrink-0">
                    <button
                      onClick={() => copyToClipboard(contact.phone, 'phone')}
                      className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-850 transition-colors"
                      title="Copy Number"
                    >
                      {copiedPhone ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                    </button>
                    <a
                      href={`tel:${contact.phone}`}
                      className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/20 text-sky-500 hover:bg-sky-100 dark:hover:bg-sky-950/40 transition-colors"
                      title="Dial Call"
                    >
                      <Phone size={16} />
                    </a>
                  </div>
                </div>

                {/* Email details row */}
                {contact.email && (
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                      <Mail size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</span>
                      <span className="text-base text-slate-800 dark:text-slate-100 font-medium block mt-0.5">{contact.email}</span>
                    </div>
                    <div className="flex space-x-2 shrink-0">
                      <button
                        onClick={() => copyToClipboard(contact.email, 'email')}
                        className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-850 transition-colors"
                        title="Copy Email"
                      >
                        {copiedEmail ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                      </button>
                      <a
                        href={`mailto:${contact.email}`}
                        className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/20 text-sky-500 hover:bg-sky-100 dark:hover:bg-sky-950/40 transition-colors"
                        title="Send Mail"
                      >
                        <Mail size={16} />
                      </a>
                    </div>
                  </div>
                )}

                {/* Address details row */}
                {contact.address && (
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                      <MapPin size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Postal Address</span>
                      <span className="text-base text-slate-855 dark:text-slate-200 block mt-0.5">{contact.address}</span>
                    </div>
                  </div>
                )}
                
                {/* Meta details row */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 flex justify-between">
                  <span>Created: {new Date(contact.createdAt).toLocaleDateString()}</span>
                  <span>Last Updated: {new Date(contact.updatedAt || contact.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
