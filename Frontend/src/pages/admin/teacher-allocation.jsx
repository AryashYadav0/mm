import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, UserPlus, Search, Filter, Edit, Eye, School, Music, Building2, 
  Mail, Phone, Calendar, Award, CheckCircle, XCircle, Clock, ChevronDown, 
  UserCog, GraduationCap, MoreVertical, Plus, BookOpen, MapPin, Loader2, XCircle as CloseIcon
} from 'lucide-react';

export default function TeacherAllocation() {
  // -- State --
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  
  // API Data State
  const [allProfiles, setAllProfiles] = useState([]);
  const [campuses, setCampuses] = useState([]); 
  const [stats, setStats] = useState({ total_teachers: 0, total_coordinators: 0, total_principals: 0, on_leave: 0 });
  
  // UI State
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalType, setAddModalType] = useState('teacher');
  const [isEditing, setIsEditing] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Form State (Uses UI friendly keys)
  const [formData, setFormData] = useState({
    id: '', 
    name: '', 
    email: '', 
    phone: '', 
    role: 'Teacher', 
    campus_id: '', // UI Key
    instrument: '', 
    level: '', 
    specialization: '', 
    assigned_classes: '', // UI Key (String)
    status: 'Active', 
    join_date: ''
  });

  // -- Data Fetching --
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [statsRes, staffRes, campusRes] = await Promise.all([
        fetch('http://localhost:4000/api/staff/stats'),
        fetch('http://localhost:4000/api/staff/all'),
        fetch('http://localhost:4000/api/campus/all')
      ]);
      
      // Check for OK status before parsing JSON
      if (!statsRes.ok || !staffRes.ok || !campusRes.ok) {
        throw new Error("One or more requests failed");
      }

      const statsResJson = await statsRes.json();
      const staffResJson = await staffRes.json();
      const campusResJson = await campusRes.json();

      // Handle sendSuccess wrapper
      const statsData = statsResJson.data || statsResJson;
      const staffData = staffResJson.data || staffResJson;
      const campusData = campusResJson.data || campusResJson;

      setStats(statsData);
      setCampuses(campusData);
      
      // Map data consistently
      const mappedStaff = (Array.isArray(staffData) ? staffData : []).map(s => ({
        ...s,
        campus_id: s.campus || s.campus_id || '', 
        assigned_classes: Array.isArray(s.classes) ? s.classes.join(', ') : (s.classes || ''),
        email: s.email || s.metadata?.email || '',
        phone: s.phone || s.metadata?.phone || '',
        join_date: s.join_date || s.metadata?.join_date ? new Date(s.metadata?.join_date || s.join_date).toISOString().split('T')[0] : ''
      }));
      
      const staffOnly = mappedStaff.filter(s => s.role !== 'Student');
      setAllProfiles(staffOnly);
      
    } catch (error) {
      console.error("Error fetching data:", error);
      // Removed alert to prevent annoying popups on dev refresh, logging is sufficient
    } finally {
      setLoading(false);
    }
  };

  // -- Handlers --
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const getCampusName = (campusId) => {
    if (!campusId) return 'Not Assigned';
    const campus = campuses.find(c => c.id == campusId);
    return campus ? campus.name : 'Not Assigned';
  };

  const openAddModal = (type) => {
    setAddModalType(type);
    setIsEditing(false);
    // Set Role based on button clicked
    const role = type === 'teacher' ? 'Teacher' : type === 'coordinator' ? 'Coordinator' : 'Principal';
    
    setFormData({
      id: '', 
      name: '', 
      email: '', 
      phone: '', 
      role: role,
      campus_id: '', 
      instrument: '', 
      level: '', 
      specialization: '', 
      assigned_classes: '', 
      status: 'Active', 
      join_date: ''
    });
    setShowAddModal(true);
  };

  const openEditModal = (profile) => {
    setIsEditing(true);
    setSelectedProfile(profile);
    
    const type = profile.role?.toLowerCase() || 'teacher';
    setAddModalType(type);
    
    setFormData({
      id: profile.id || '',
      name: profile.name || '',
      email: profile.email || '',
      phone: profile.phone || '',
      role: profile.role || 'Teacher',
      campus_id: profile.campus_id || '',
      instrument: profile.instrument || '',
      level: profile.level || '',
      specialization: profile.specialization || '',
      assigned_classes: profile.assigned_classes || '', // Already a string from mapping
      status: profile.status || 'Active',
      join_date: profile.join_date || ''
    });
    
    setShowAddModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // 1. Role ke hisaab se faltu fields ko clear kar do taaki db aur Zod pareshan na ho
      let finalInstrument = formData.instrument || "";
      let finalLevel = formData.level || "";
      let finalSpecialization = formData.specialization || "";
      let finalClasses = formData.assigned_classes ? formData.assigned_classes.split(',').map(s => s.trim()) : [];

      if (addModalType === 'principal') {
        finalInstrument = ""; // Principal doesn't teach instrument
        finalLevel = "";      // Principal doesn't have level
        finalClasses = [];    // Principal doesn't have classes
      } else if (addModalType === 'coordinator') {
        finalInstrument = ""; // Coordinator doesn't teach instrument
        finalClasses = [];    // Coordinator doesn't have direct classes
      } else if (addModalType === 'teacher') {
        finalLevel = "";      // Teacher uses instrument, not level
      }

      // 2. Final clean payload banana
      const backendPayload = {
        id: formData.id || undefined, // Agar khali hai to DB handle kar lega
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        role: formData.role,
        campus: formData.campus_id, // Map UI 'campus_id' -> DB 'campus'
        status: formData.status || "Active",
        join_date: formData.join_date || "",
        instrument: finalInstrument,
        level: finalLevel,
        specialization: finalSpecialization,
        classes: finalClasses // Array
      };

      let url = 'http://localhost:4000/api/staff/add';
      let method = 'POST';

      if (isEditing && formData.id) {
        url = `http://localhost:4000/api/staff/${formData.id}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backendPayload)
      });

      const resJson = await res.json();
      
      // Handle response data if wrapped
      const data = resJson.data || resJson;

      if (res.ok) {
        fetchInitialData(); 
        setShowAddModal(false);
        setIsEditing(false);
        alert(isEditing ? "Profile updated successfully!" : "Profile created successfully!");
      } else {
        // ERROR HANDLING FIX: Stringify object errors so we don't see [object Object]
        console.error("Backend Response Error:", data);
        let errorMsg = data.error || data.message || data.detail || "Operation failed";
        if (typeof errorMsg === 'object') {
          errorMsg = JSON.stringify(errorMsg);
        }
        alert("Failed: " + errorMsg);
      }
    } catch (err) {
      console.error(err);
      alert("Error connecting to server. Is your backend running?");
    } finally {
      setSubmitting(false);
    }
  };

  // -- Filtering & Helpers --
  const filteredProfiles = allProfiles.filter((profile) => {
    const matchesSearch =
      (profile.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (profile.id || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = filterStatus === 'All' || profile.status === filterStatus;

    const matchesTab =
      activeTab === 'all' ||
      (activeTab === 'teachers' && profile.role === 'Teacher') ||
      (activeTab === 'coordinators' && profile.role === 'Coordinator') ||
      (activeTab === 'principals' && profile.role === 'Principal');

    return matchesSearch && matchesStatus && matchesTab;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'Active': return 'bg-green-100 text-green-700 border-green-200';
      case 'On Leave': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'Inactive': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'Teacher': return 'bg-orange-100 text-orange-700';
      case 'Coordinator': return 'bg-purple-100 text-purple-700';
      case 'Principal': return 'bg-green-100 text-green-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl text-slate-900 mb-2 flex items-center gap-3 font-bold">
              <Users className="w-10 h-10 text-orange-600" />
              Staff Allocation
            </h1>
            <p className="text-slate-600">Manage teachers, coordinators, and principals</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
             { label: 'Total Teachers', value: stats.total_teachers || 0, icon: <Users className="w-6 h-6" />, color: 'from-orange-500 to-amber-500', bgColor: 'bg-orange-50', iconColor: 'text-orange-500' },
             { label: 'Coordinators', value: stats.total_coordinators || 0, icon: <UserCog className="w-6 h-6" />, color: 'from-purple-500 to-pink-500', bgColor: 'bg-purple-50', iconColor: 'text-purple-500' },
             { label: 'Principals', value: stats.total_principals || 0, icon: <School className="w-6 h-6" />, color: 'from-green-500 to-emerald-500', bgColor: 'bg-green-50', iconColor: 'text-green-500' },
             { label: 'On Leave', value: stats.on_leave || 0, icon: <Clock className="w-6 h-6" />, color: 'from-orange-300 to-red-500', bgColor: 'bg-orange-50', iconColor: 'text-orange-500' },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className="bg-white border border-slate-200 rounded-2xl p-6 relative overflow-hidden group shadow-sm"
            >
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${stat.color} opacity-10 blur-2xl`}></div>
              <div className="relative z-10">
                <div className={`p-3 ${stat.bgColor} rounded-xl ${stat.iconColor} w-fit mb-4`}>{stat.icon}</div>
                <h3 className="text-3xl text-slate-900 font-bold mb-2">{stat.value}</h3>
                <p className="text-slate-600 text-sm font-medium">{stat.label}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Quick Add Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => openAddModal('principal')}
            className="p-6 bg-white border border-green-200 rounded-2xl hover:border-green-400 transition-all group shadow-sm"
          >
            <div className="flex items-center gap-4">
              <div className="p-4 bg-green-50 rounded-xl group-hover:bg-green-100 transition-all">
                <School className="w-8 h-8 text-green-600" />
              </div>
              <div className="text-left">
                <h3 className="text-xl text-slate-900 font-semibold mb-1">Create Principal</h3>
                <p className="text-slate-600 text-sm">Campus head</p>
              </div>
            </div>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => openAddModal('coordinator')}
            className="p-6 bg-white border border-purple-200 rounded-2xl hover:border-purple-400 transition-all group shadow-sm"
          >
            <div className="flex items-center gap-4">
              <div className="p-4 bg-purple-50 rounded-xl group-hover:bg-purple-100 transition-all">
                <UserCog className="w-8 h-8 text-purple-600" />
              </div>
              <div className="text-left">
                <h3 className="text-xl text-slate-900 font-semibold mb-1">Create Coordinator</h3>
                <p className="text-slate-600 text-sm">Level-wise management</p>
              </div>
            </div>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => openAddModal('teacher')}
            className="p-6 bg-white border border-orange-200 rounded-2xl hover:border-orange-400 transition-all group shadow-sm"
          >
            <div className="flex items-center gap-4">
              <div className="p-4 bg-orange-50 rounded-xl group-hover:bg-orange-100 transition-all">
                <UserPlus className="w-8 h-8 text-orange-600" />
              </div>
              <div className="text-left">
                <h3 className="text-xl text-slate-900 font-semibold mb-1">Create Teacher</h3>
                <p className="text-slate-600 text-sm">Instrument assignment</p>
              </div>
            </div>
          </motion.button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-3 mb-6">
          {[
            { id: 'all', label: 'All Staff', count: allProfiles.length },
            { id: 'teachers', label: 'Teachers', count: stats.total_teachers || 0 },
            { id: 'coordinators', label: 'Coordinators', count: stats.total_coordinators || 0 },
            { id: 'principals', label: 'Principals', count: stats.total_principals || 0 },
          ].map((tab) => (
            <motion.button
              key={tab.id}
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 rounded-xl transition-all font-medium ${
                activeTab === tab.id ? 'bg-orange-600 text-white shadow-lg shadow-orange-200' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label} ({tab.count})
            </motion.button>
          ))}
        </div>

        {/* Search and Filter */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
           <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            <div className="flex-1 w-full lg:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text" placeholder="Search by name, ID..."
                  value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
                  className="pl-10 pr-8 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-orange-500 appearance-none cursor-pointer"
                >
                  <option value="All">All Status</option>
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Allocation Table */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left text-slate-600 text-sm py-4 px-6 font-semibold">Profile</th>
                <th className="text-left text-slate-600 text-sm py-4 px-6 font-semibold">ID</th>
                <th className="text-left text-slate-600 text-sm py-4 px-6 font-semibold">Role / Spec.</th>
                <th className="text-left text-slate-600 text-sm py-4 px-6 font-semibold">Campus</th>
                <th className="text-left text-slate-600 text-sm py-4 px-6 font-semibold">Status</th>
                <th className="text-left text-slate-600 text-sm py-4 px-6 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProfiles.length === 0 ? (
                 <tr><td colSpan="6" className="text-center py-10 text-slate-500">No staff members found.</td></tr>
              ) : (
              filteredProfiles.map((profile, index) => (
                <motion.tr
                  key={profile.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className="border-b border-slate-100 hover:bg-slate-50 transition-all"
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full ${getRoleColor(profile.role)} flex items-center justify-center font-bold text-sm`}>
                        {profile.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-slate-900 font-medium">{profile.name}</p>
                        <p className="text-slate-500 text-xs">{profile.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6"><span className="text-slate-700 font-mono text-sm">{profile.id}</span></td>
                  <td className="py-4 px-6">
                    {profile.role === 'Teacher' && (
                      <div className="flex items-center gap-2">
                        <Music className="w-4 h-4 text-orange-600" />
                        <span className="text-slate-700 text-sm">{profile.instrument || 'N/A'}</span>
                      </div>
                    )}
                    {profile.role === 'Coordinator' && (
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-purple-600" />
                        <span className="text-slate-700 text-sm">{profile.level || 'General'}</span>
                      </div>
                    )}
                     {profile.role === 'Principal' && (
                      <span className={`px-3 py-1 rounded-full text-xs ${getRoleColor(profile.role)}`}>
                        Principal
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-700 text-sm">{getCampusName(profile.campus_id)}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs border ${getStatusColor(profile.status)}`}>
                      {profile.status}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <button onClick={() => { setSelectedProfile(profile); setShowDetailsModal(true); }} className="p-2 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg transition-all">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => openEditModal(profile)} 
                        className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-all"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              )))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Add/Edit Profile Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-6"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl text-slate-900 font-semibold flex items-center gap-2">
                   {addModalType === 'teacher' ? <UserPlus className="w-6 h-6 text-orange-600"/> : 
                    addModalType === 'coordinator' ? <UserCog className="w-6 h-6 text-purple-600"/> : 
                    <School className="w-6 h-6 text-green-600"/>}
                   {isEditing ? 'Edit' : 'Create'} {addModalType.charAt(0).toUpperCase() + addModalType.slice(1)} Profile
                </h2>
                <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 rounded-lg transition-all">
                  <CloseIcon className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <form className="space-y-4" onSubmit={handleSubmit}>
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block font-medium">Full Name *</label>
                    <input type="text" name="name" value={formData.name} onChange={handleInputChange} placeholder="Full Name" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" required />
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block font-medium">Employee ID</label>
                    <input type="text" name="id" value={formData.id} onChange={handleInputChange} placeholder="Auto-generated if empty" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" disabled={isEditing} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block font-medium">Email *</label>
                    <input type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="Email" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" required />
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block font-medium">Phone *</label>
                    <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} placeholder="Phone" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" required />
                  </div>
                </div>

                {/* Campus Selection */}
                <div>
                  <label className="text-slate-700 text-sm mb-2 block font-medium">Campus *</label>
                  <select name="campus_id" value={formData.campus_id} onChange={handleInputChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" required>
                    <option value="">Select Campus</option>
                    {campuses.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Role Specific Fields */}
                {addModalType === 'teacher' && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-slate-700 text-sm mb-2 block font-medium">Instrument *</label>
                        <select name="instrument" value={formData.instrument} onChange={handleInputChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl">
                          <option value="">Select Instrument</option>
                          <option value="Piano">Piano</option>
                          <option value="Guitar">Guitar</option>
                          <option value="Violin">Violin</option>
                          <option value="Tabla">Tabla</option>
                          <option value="Vocals">Vocals</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-slate-700 text-sm mb-2 block font-medium">Specialization</label>
                        <input type="text" name="specialization" value={formData.specialization} onChange={handleInputChange} placeholder="e.g., Classical" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" />
                      </div>
                    </div>
                    <div>
                      <label className="text-slate-700 text-sm mb-2 block font-medium">Assigned Classes (comma separated)</label>
                      <input type="text" name="assigned_classes" value={formData.assigned_classes} onChange={handleInputChange} placeholder="Class 5A, Class 6B" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" />
                    </div>
                  </>
                )}

                {addModalType === 'coordinator' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-700 text-sm mb-2 block font-medium">Level *</label>
                      <select name="level" value={formData.level} onChange={handleInputChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <option value="">Select Level</option>
                        <option value="Primary Level (Class 1-5)">Primary Level</option>
                        <option value="Middle Level (Class 6-8)">Middle Level</option>
                        <option value="Senior Level (Class 9-12)">Senior Level</option>
                      </select>
                    </div>
                    <div>
                       <label className="text-slate-700 text-sm mb-2 block font-medium">Specialization</label>
                       <input type="text" name="specialization" value={formData.specialization} onChange={handleInputChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" />
                    </div>
                  </div>
                )}
                
                {/* Status & Date */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block font-medium">Join Date *</label>
                    <input type="date" name="join_date" value={formData.join_date} onChange={handleInputChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block font-medium">Status</label>
                    <select name="status" value={formData.status} onChange={handleInputChange} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <option value="Active">Active</option>
                      <option value="On Leave">On Leave</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-4">
                  <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="flex-1 px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl shadow-lg disabled:opacity-50 flex justify-center items-center gap-2">
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {isEditing ? 'Update Profile' : 'Create Profile'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Details Modal */}
      <AnimatePresence>
        {showDetailsModal && selectedProfile && (
           <motion.div
           initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
           className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-6"
           onClick={() => setShowDetailsModal(false)}
         >
           <motion.div
             initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
             onClick={(e) => e.stopPropagation()}
             className="bg-white border border-slate-200 rounded-2xl p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
           >
             <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full ${getRoleColor(selectedProfile.role)} flex items-center justify-center`}>
                        {selectedProfile.name?.charAt(0)}
                    </div>
                    {selectedProfile.name}
                </h2>
                <button onClick={() => setShowDetailsModal(false)} className="p-2 hover:bg-slate-100 rounded-lg"><CloseIcon className="w-6 h-6 text-slate-400" /></button>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <div className="flex items-center gap-3 text-slate-600"><Mail className="w-5 h-5 text-slate-400"/> <span>{selectedProfile.email}</span></div>
                    <div className="flex items-center gap-3 text-slate-600"><Phone className="w-5 h-5 text-slate-400"/> <span>{selectedProfile.phone}</span></div>
                    <div className="flex items-center gap-3 text-slate-600"><Building2 className="w-5 h-5 text-slate-400"/> <span>{getCampusName(selectedProfile.campus_id)}</span></div>
                </div>
                <div className="space-y-4">
                     <div className="flex items-center gap-3 text-slate-600"><Clock className="w-5 h-5 text-slate-400"/> <span>Joined: {selectedProfile.join_date ? new Date(selectedProfile.join_date).toLocaleDateString() : 'N/A'}</span></div>
                     <div className="flex items-center gap-3 text-slate-600"><Award className="w-5 h-5 text-slate-400"/> <span>Role: {selectedProfile.role}</span></div>
                     <span className={`px-3 py-1 rounded-full text-xs border w-fit ${getStatusColor(selectedProfile.status)}`}>{selectedProfile.status}</span>
                </div>
             </div>

             <div className="mt-6 pt-6 border-t border-slate-100 flex justify-end gap-3">
                 <button onClick={() => { setShowDetailsModal(false); openEditModal(selectedProfile); }} className="px-4 py-2 bg-orange-600 text-white rounded-lg flex items-center gap-2 hover:bg-orange-700 transition-all">
                    <Edit className="w-4 h-4"/> Edit Profile
                 </button>
             </div>
           </motion.div>
         </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}