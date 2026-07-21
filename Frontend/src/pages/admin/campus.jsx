import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Plus,
  Search,
  Filter,
  MapPin,
  Users,
  GraduationCap,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  School,
  TrendingUp,
  AlertCircle,
  ChevronDown,
  UserCog,
  Loader2,
} from 'lucide-react';
// ✅ Import from the central API client
import {
  fetchCampuses,
  fetchCampusStats,
  fetchCampusById,
  fetchCoordinators,
  createCampus,
  updateCampus,
  deleteCampus,
} from '../../lib/apiclients';

export default function CampusManagement() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [selectedCampus, setSelectedCampus] = useState(null);
  const [editCampus, setEditCampus] = useState(null);
  const [campuses, setCampuses] = useState([]);
  const [stats, setStats] = useState(null);
  const [availableCoordinators, setAvailableCoordinators] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [newCampus, setNewCampus] = useState({
    name: '', location: '', address: '', status: 'Setup', established: '',
    students: 0, curriculum: '',
    principalName: '', principalEmail: '', principalPhone: '',
    primaryCoordinator: '', middleCoordinator: '', seniorCoordinator: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, campusesData, coordData] = await Promise.all([
          fetchCampusStats(),
          fetchCampuses(),
          fetchCoordinators(),
        ]);

        setStats(statsData);
        setCampuses(Array.isArray(campusesData) ? campusesData : []);

        const formattedCoords = Array.isArray(coordData) && coordData.length > 0
          ? coordData
          : [
              { id: 'C001', name: 'Dr. Suresh Kumar', level: 'Primary Level (Class 1-5)' },
              { id: 'C002', name: 'Ms. Kavita Singh', level: 'Middle Level (Class 6-8)' },
              { id: 'C003', name: 'Mr. Amit Malhotra', level: 'Senior Level (Class 9-12)' },
            ];
        setAvailableCoordinators(formattedCoords);
      } catch (error) {
        console.error("Error fetching campus data:", error.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const refreshList = async () => {
    try {
      const [campusesData, statsData] = await Promise.all([
        fetchCampuses(),
        fetchCampusStats(),
      ]);
      setCampuses(Array.isArray(campusesData) ? campusesData : []);
      setStats(statsData);
    } catch (err) {
      console.error("Refresh failed:", err.message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewCampus(prev => ({ ...prev, [name]: value }));
  };

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditCampus(prev => ({ ...prev, [name]: value }));
  };

  const handleAddCampus = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // ✅ FIX: Map UI state to Zod Backend Schema
      const payload = {
        name: newCampus.name,
        city: newCampus.location, // Zod requires 'city'
        location: newCampus.location,
        status: newCampus.status ? newCampus.status.toUpperCase() : 'SETUP', // Zod requires uppercase Enum
        address: newCampus.address,
        established: newCampus.established,
        students: Number(newCampus.students) || 0,
        curriculum: newCampus.curriculum ? newCampus.curriculum.split(',').map(s => s.trim()).filter(Boolean) : [], // Zod requires array
        principal: newCampus.principalName, // Map to principal
        principalName: newCampus.principalName,
        principalEmail: newCampus.principalEmail,
        principalPhone: newCampus.principalPhone,
      };

      await createCampus(payload);
      await refreshList();
      setShowAddModal(false);
      setNewCampus({
        name: '', location: '', address: '', status: 'Setup', established: '',
        students: 0, curriculum: '',
        principalName: '', principalEmail: '', principalPhone: '',
        primaryCoordinator: '', middleCoordinator: '', seniorCoordinator: '',
      });
    } catch (err) {
      console.error("Add campus failed:", err);
      // Better error display
      const errMsg = err.response?.data?.error || err.message || "Failed to create campus";
      alert("Error: " + (typeof errMsg === 'object' ? JSON.stringify(errMsg) : errMsg));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = async (campus) => {
    try {
      const campusData = await fetchCampusById(campus.id);
      setEditCampus({
        ...campusData,
        principalName: campusData.principal || '',
        principalEmail: campusData.principalEmail || '',
        principalPhone: campusData.principalPhone || '',
        curriculum: Array.isArray(campusData.curriculum)
          ? campusData.curriculum.join(', ')
          : (campusData.curriculum || ''),
      });
      setShowEditModal(true);
    } catch (err) {
      console.error("Error fetching campus for edit:", err.message);
    }
  };

  const handleEditCampus = async (e) => {
    e.preventDefault();
    if (!editCampus) return;
    setEditing(true);
    try {
      // ✅ FIX: Map UI state to Zod Backend Schema
      const payload = {
        name: editCampus.name,
        city: editCampus.location || editCampus.city, // Fallback support
        location: editCampus.location,
        status: editCampus.status ? editCampus.status.toUpperCase() : 'ACTIVE', // Zod requires uppercase Enum
        address: editCampus.address,
        established: editCampus.established,
        students: Number(editCampus.students) || 0,
        curriculum: typeof editCampus.curriculum === 'string' 
          ? editCampus.curriculum.split(',').map(s => s.trim()).filter(Boolean) 
          : (editCampus.curriculum || []), // Zod requires array
        principal: editCampus.principalName,
        principalName: editCampus.principalName,
        principalEmail: editCampus.principalEmail,
        principalPhone: editCampus.principalPhone,
      };

      await updateCampus(editCampus.id, payload);
      await refreshList();
      setShowEditModal(false);
    } catch (err) {
      console.error("Edit campus failed:", err);
      const errMsg = err.response?.data?.error || err.message || "Failed to update campus";
      alert("Error: " + (typeof errMsg === 'object' ? JSON.stringify(errMsg) : errMsg));
    } finally {
      setEditing(false);
    }
  };

  const handleDeleteCampus = async () => {
    if (!selectedCampus) return;
    setDeleting(true);
    try {
      await deleteCampus(selectedCampus.id);
      await refreshList();
      setShowDeleteConfirm(false);
      setShowDetailsModal(false);
      setSelectedCampus(null);
    } catch (err) {
      console.error("Delete campus failed:", err.message);
      alert("Failed to delete campus: " + err.message);
    } finally {
      setDeleting(false);
    }
  };

  const getStatusColor = (status) => {
    // Handling case insensitivity for display
    const lowerStatus = String(status || '').toLowerCase();
    if (lowerStatus === 'active') return 'bg-green-100 text-green-700 border-green-200';
    if (lowerStatus === 'setup') return 'bg-orange-100 text-orange-700 border-orange-200';
    if (lowerStatus === 'inactive') return 'bg-red-100 text-red-700 border-red-200';
    return 'bg-gray-100 text-gray-700 border-gray-200';
  };

  // Ensure case-insensitive status matching for the filter
  const filteredCampuses = campuses.filter(campus => {
    const matchesSearch =
      campus.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      campus.location?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Normalize status strings for filtering
    const campusStatus = String(campus.status || '').toLowerCase();
    const filterStat = filterStatus.toLowerCase();
    
    const matchesFilter = filterStatus === 'All' || campusStatus === filterStat;
    
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-purple-50 p-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl text-gray-800 mb-2 flex items-center gap-3 font-bold">
              <Building2 className="w-10 h-10 text-orange-500" />
              Campus Management
            </h1>
            <p className="text-gray-600">Manage all school campuses</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowAddModal(true)}
            className="px-5 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl shadow-lg flex items-center gap-2 font-medium transition-all"
          >
            <Plus className="w-5 h-5" />
            Add Campus
          </motion.button>
        </div>
      </motion.div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Campuses', value: stats.total_campuses, icon: <Building2 className="w-5 h-5" />, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Active', value: stats.active_campuses, icon: <CheckCircle className="w-5 h-5" />, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'In Setup', value: stats.setup_campuses, icon: <Clock className="w-5 h-5" />, color: 'text-orange-600', bg: 'bg-orange-50' },
            { label: 'Total Students', value: stats.total_students, icon: <GraduationCap className="w-5 h-5" />, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <div className={`w-10 h-10 ${s.bg} ${s.color} rounded-xl flex items-center justify-center mb-3`}>
                {s.icon}
              </div>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value ?? 0}</p>
              <p className="text-gray-500 text-sm">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search campuses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 ring-orange-100 outline-none text-sm"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none text-sm"
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Setup">Setup</option>
        </select>
      </div>

      {/* Campus Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCampuses.length === 0 ? (
          <div className="col-span-3 text-center py-16 text-gray-400 bg-white rounded-2xl border border-gray-100">
            No campuses found.
          </div>
        ) : (
          filteredCampuses.map((campus, index) => (
            <motion.div
              key={campus.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">{campus.name}</h3>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-gray-400" />
                      <p className="text-gray-500 text-xs">{campus.location}</p>
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${getStatusColor(campus.status)}`}>
                  {String(campus.status || 'Setup').toLowerCase()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400 mb-1">Students</p>
                  <p className="font-bold text-gray-800">{campus.students || 0}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400 mb-1">Teachers</p>
                  <p className="font-bold text-gray-800">{campus.teachers || 0}</p>
                </div>
              </div>

              <p className="text-sm text-gray-500 mb-4">
                Principal: <span className={campus.principal ? 'text-gray-700 font-medium' : 'text-orange-500'}>
                  {campus.principal || 'Pending'}
                </span>
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => { setSelectedCampus(campus); setShowDetailsModal(true); }}
                  className="flex-1 py-2 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition-all"
                >
                  <Eye className="w-4 h-4" /> View
                </button>
                <button
                  onClick={() => handleOpenEdit(campus)}
                  className="flex-1 py-2 bg-orange-50 hover:bg-orange-100 text-orange-500 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition-all"
                >
                  <Edit className="w-4 h-4" /> Edit
                </button>
                <button
                  onClick={() => { setSelectedCampus(campus); setShowDeleteConfirm(true); }}
                  className="p-2 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Add Campus Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-6"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg w-full shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-2xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
                <Plus className="w-6 h-6 text-orange-500" /> Add New Campus
              </h2>
              <form onSubmit={handleAddCampus} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-slate-700 text-sm mb-2 block">Campus Name *</label>
                    <input required name="name" value={newCampus.name} onChange={handleInputChange}
                      placeholder="DPS North Campus"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block">City / Location *</label>
                    <input required name="location" value={newCampus.location} onChange={handleInputChange}
                      placeholder="New Delhi"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block">Status</label>
                    <select name="status" value={newCampus.status} onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none">
                      <option value="Setup">Setup</option>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="text-slate-700 text-sm mb-2 block">Address</label>
                    <input name="address" value={newCampus.address} onChange={handleInputChange}
                      placeholder="Full address"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block">Established</label>
                    <input name="established" value={newCampus.established} onChange={handleInputChange}
                      placeholder="2010"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block">Students</label>
                    <input type="number" name="students" value={newCampus.students} onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-slate-700 text-sm mb-2 block">Curriculum (comma separated)</label>
                    <input name="curriculum" value={newCampus.curriculum} onChange={handleInputChange}
                      placeholder="CBSE, ICSE"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                  </div>
                  <div className="col-span-2 border-t pt-4">
                    <p className="text-slate-700 text-sm font-medium mb-3">Principal Details</p>
                    <div className="space-y-3">
                      <input name="principalName" value={newCampus.principalName} onChange={handleInputChange}
                        placeholder="Principal Name"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                      <input name="principalEmail" value={newCampus.principalEmail} onChange={handleInputChange}
                        placeholder="Principal Email"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                      <input name="principalPhone" value={newCampus.principalPhone} onChange={handleInputChange}
                        placeholder="Principal Phone"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-4">
                  <button type="button" onClick={() => setShowAddModal(false)}
                    className="flex-1 px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting}
                    className="flex-1 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl shadow-lg disabled:opacity-50 flex items-center justify-center gap-2">
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Add Campus
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Campus Modal */}
      <AnimatePresence>
        {showEditModal && editCampus && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-6"
            onClick={() => setShowEditModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg w-full shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-2xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
                <Edit className="w-6 h-6 text-orange-500" /> Edit Campus
              </h2>
              <form onSubmit={handleEditCampus} className="space-y-4">
                <div>
                  <label className="text-slate-700 text-sm mb-2 block">Campus Name *</label>
                  <input required name="name" value={editCampus.name || ''} onChange={handleEditInputChange}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                </div>
                <div>
                  <label className="text-slate-700 text-sm mb-2 block">City / Location *</label>
                  <input required name="location" value={editCampus.location || ''} onChange={handleEditInputChange}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                </div>
                <div>
                  <label className="text-slate-700 text-sm mb-2 block">Principal Name</label>
                  <input name="principalName" value={editCampus.principalName || ''} onChange={handleEditInputChange}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block">Status</label>
                    <select name="status" value={editCampus.status || 'Active'} onChange={handleEditInputChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none capitalize">
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Setup">Setup</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm mb-2 block">Students</label>
                    <input type="number" name="students" value={editCampus.students || 0} onChange={handleEditInputChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                  </div>
                </div>
                <div>
                  <label className="text-slate-700 text-sm mb-2 block">Curriculum</label>
                  <input name="curriculum" value={editCampus.curriculum || ''} onChange={handleEditInputChange}
                    placeholder="CBSE, ICSE (comma separated)"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-orange-300" />
                </div>
                <div className="flex items-center gap-3 pt-4">
                  <button type="button" onClick={() => setShowEditModal(false)}
                    className="flex-1 px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium">
                    Cancel
                  </button>
                  <button type="submit" disabled={editing}
                    className="flex-1 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl shadow-lg disabled:opacity-50 flex items-center justify-center gap-2">
                    {editing && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Details Modal */}
      <AnimatePresence>
        {showDetailsModal && selectedCampus && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-6"
            onClick={() => setShowDetailsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg w-full shadow-xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl text-slate-900 font-semibold flex items-center gap-3">
                  <Building2 className="w-6 h-6 text-orange-500" />
                  {selectedCampus.name}
                </h2>
                <button onClick={() => setShowDetailsModal(false)} className="p-2 hover:bg-slate-100 rounded-lg transition-all">
                  <XCircle className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3 text-slate-600">
                  <MapPin className="w-5 h-5 text-slate-400" />
                  <span>{selectedCampus.address || selectedCampus.location}</span>
                </div>

                <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl">
                  <div>
                    <p className="text-xs text-slate-500 uppercase mb-1">Status</p>
                    <span className={`px-3 py-1 rounded-full text-xs border capitalize ${getStatusColor(selectedCampus.status)}`}>
                      {String(selectedCampus.status || 'Setup').toLowerCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase mb-1">Established</p>
                    <p className="font-semibold text-slate-800">{selectedCampus.established || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase mb-1">Students</p>
                    <p className="font-semibold text-slate-800">{selectedCampus.students}</p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <UserCog className="w-4 h-4 text-orange-500" /> Principal Details
                  </h3>
                  {selectedCampus.principal ? (
                    <div className="space-y-2 text-sm">
                      <p className="flex justify-between"><span className="text-slate-500">Name:</span> <span className="font-medium">{selectedCampus.principal}</span></p>
                      <p className="flex justify-between"><span className="text-slate-500">Email:</span> <span className="font-medium">{selectedCampus.principalEmail || '-'}</span></p>
                      <p className="flex justify-between"><span className="text-slate-500">Phone:</span> <span className="font-medium">{selectedCampus.principalPhone || '-'}</span></p>
                    </div>
                  ) : (
                    <p className="text-orange-600 text-sm">No Principal Assigned</p>
                  )}
                </div>

                <div className="border-t pt-4">
                  <h3 className="font-semibold text-slate-900 mb-2">Curriculum</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedCampus.curriculum && selectedCampus.curriculum.map((c, i) => (
                      <span key={i} className="px-3 py-1 bg-purple-50 text-purple-600 rounded-lg text-sm border border-purple-100">{c}</span>
                    ))}
                    {(!selectedCampus.curriculum || selectedCampus.curriculum.length === 0) && (
                      <span className="text-slate-400 text-sm">No curriculum specified</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t">
                  <button
                    onClick={() => { setShowDetailsModal(false); handleOpenEdit(selectedCampus); }}
                    className="flex-1 py-2.5 bg-orange-50 hover:bg-orange-100 text-orange-500 rounded-xl transition-all flex items-center justify-center gap-2 font-medium"
                  >
                    <Edit className="w-4 h-4" /> Edit Campus
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="flex-1 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-all flex items-center justify-center gap-2 font-medium"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[60] flex items-center justify-center p-6"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full shadow-xl"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="w-8 h-8 text-red-600" />
                </div>
                <h3 className="text-xl text-slate-900 font-semibold mb-2">Delete Campus?</h3>
                <p className="text-slate-500 mb-6">
                  Are you sure you want to delete <span className="font-semibold text-slate-700">{selectedCampus?.name}</span>?
                  This action cannot be undone.
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={deleting}
                    className="flex-1 px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteCampus}
                    disabled={deleting}
                    className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
                  >
                    {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}