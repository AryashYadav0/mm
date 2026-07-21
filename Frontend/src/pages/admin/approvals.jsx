import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle,
  XCircle,
  Clock,
  Users,
  UserCog,
  School,
  FileText,
  Filter,
  Search,
  ChevronDown,
  Loader2,
  X,
  GraduationCap,
  MapPin,       // ✅ FIX: Missing import added
  AlertCircle,  // ✅ FIX: Missing import added
  Award         // ✅ FIX: Missing import added
} from 'lucide-react';
// ✅ Import from the central API client
import { fetchApprovals, updateApprovalStatus } from '../../lib/apiclients';

export default function Approvals() {
  const [changeRequests, setChangeRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const data = await fetchApprovals();
      setChangeRequests(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching approvals:", error.message);
      showToast("Failed to fetch data", 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      await updateApprovalStatus(id, newStatus);
      setChangeRequests(prev =>
        prev.map(req => req.id === id ? { ...req, status: newStatus } : req)
      );
      showToast(`Request ${newStatus} successfully!`, 'success');
      if (showDetailsModal) setShowDetailsModal(false);
    } catch (error) {
      console.error("Error updating status:", error.message);
      showToast("Update failed. Please try again.", 'error');
    }
  };

  const stats = [
    { label: 'Pending', value: changeRequests.filter(r => r.status === 'Pending').length, icon: <Clock className="w-6 h-6" />, bgColor: 'bg-orange-50', textColor: 'text-orange-700' },
    { label: 'Approved', value: changeRequests.filter(r => r.status === 'Approved').length, icon: <CheckCircle className="w-6 h-6" />, bgColor: 'bg-green-50', textColor: 'text-green-700' },
    { label: 'Rejected', value: changeRequests.filter(r => r.status === 'Rejected').length, icon: <XCircle className="w-6 h-6" />, bgColor: 'bg-red-50', textColor: 'text-red-700' },
    { label: 'Total', value: changeRequests.length, icon: <FileText className="w-6 h-6" />, bgColor: 'bg-blue-50', textColor: 'text-blue-700' },
  ];

  const filteredRequests = changeRequests.filter(request => {
    const matchesRole = filterRole === 'All' || request.current_role === filterRole;
    const matchesStatus = filterStatus === 'All' || request.status === filterStatus;
    const matchesSearch =
      (request.employee_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (request.employee_id || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRole && matchesStatus && matchesSearch;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'Approved': return 'bg-green-100 text-green-700 border-green-200';
      case 'Rejected': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'Coordinator': return <UserCog className="w-5 h-5" />;
      case 'Principal': return <School className="w-5 h-5" />;
      case 'Student': return <GraduationCap className="w-5 h-5" />;
      default: return <Users className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -50, x: '-50%' }}
            className={`fixed top-6 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 z-50 ${
              toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            <span className="font-medium">{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 hover:opacity-80">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-4xl text-gray-800 mb-2 flex items-center gap-3 font-bold">
          <FileText className="w-10 h-10 text-blue-600" />
          Profile Change Approvals
        </h1>
        <p className="text-gray-600">Review and manage staff & student requests</p>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
          {stats.map(stat => (
            <div key={stat.label} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <div className={`w-12 h-12 ${stat.bgColor} ${stat.textColor} rounded-xl flex items-center justify-center mb-4`}>
                {stat.icon}
              </div>
              <p className={`text-3xl font-bold ${stat.textColor}`}>{stat.value}</p>
              <p className="text-gray-500 text-sm mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search by name or ID..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 rounded-xl focus:ring-2 ring-blue-100 outline-none text-sm border border-gray-200"
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <select
            className="pl-9 pr-8 py-2.5 bg-gray-50 rounded-xl outline-none border border-gray-200 text-sm appearance-none cursor-pointer"
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
          >
            <option value="All">All Roles</option>
            <option value="Teacher">Teacher</option>
            <option value="Coordinator">Coordinator</option>
            <option value="Principal">Principal</option>
            <option value="Student">Student</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <select
            className="pl-9 pr-8 py-2.5 bg-gray-50 rounded-xl outline-none border border-gray-200 text-sm appearance-none cursor-pointer"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
          <p className="text-gray-500">Fetching data from database...</p>
        </div>
      ) : (
        <div className="grid gap-4">
          <AnimatePresence mode="popLayout">
            {filteredRequests.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="text-center py-10 text-gray-500 bg-white rounded-2xl border border-gray-100"
              >
                No requests found matching your criteria.
              </motion.div>
            ) : (
              filteredRequests.map(request => (
                <motion.div
                  layout
                  key={request.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                        {getRoleIcon(request.current_role)}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800 text-lg">{request.employee_name}</h3>
                        <p className="text-gray-500 text-sm flex items-center gap-1">
                          {request.current_role} • <MapPin className="w-3 h-3 ml-1" /> {request.campus}
                        </p>
                      </div>
                    </div>
                    <span className={`px-4 py-1 rounded-full text-sm font-medium border ${getStatusColor(request.status)}`}>
                      {request.status}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
                    <div>
                      <p className="text-xs text-gray-400 uppercase">Current</p>
                      <p className="text-gray-700 text-sm font-medium">{request.current_value}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 uppercase">Requested</p>
                      <p className="text-green-600 font-bold text-sm">{request.requested_value}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={() => { setSelectedRequest(request); setShowDetailsModal(true); }}
                      className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-2.5 rounded-xl font-medium transition-colors text-sm"
                    >
                      View Full Details
                    </button>
                    {request.status === 'Pending' && (
                      <button
                        onClick={() => handleStatusUpdate(request.id, 'Approved')}
                        className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-xl font-medium transition-colors text-sm flex items-center justify-center gap-2"
                      >
                        <CheckCircle className="w-4 h-4" /> Quick Approve
                      </button>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Details Modal */}
      <AnimatePresence>
        {showDetailsModal && selectedRequest && (
          <motion.div
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowDetailsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }} 
              animate={{ scale: 1, y: 0 }} 
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-lg rounded-3xl p-8 relative z-10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Request Details</h2>
                <button onClick={() => setShowDetailsModal(false)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <div className="space-y-4">
                {[
                  ['Employee ID', selectedRequest.employee_id],
                  ['Current Role', selectedRequest.current_role],
                  ['Campus', selectedRequest.campus],
                  ['Type', selectedRequest.request_type],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between border-b pb-3">
                    <span className="text-gray-500 text-sm">{label}</span>
                    <span className="font-medium text-sm">{value}</span>
                  </div>
                ))}

                <div className="bg-blue-50 p-4 rounded-2xl mt-4">
                  <p className="text-blue-600 text-sm font-bold mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Reason for Change
                  </p>
                  <p className="text-blue-900 text-sm italic">"{selectedRequest.reason || 'No reason provided.'}"</p>
                </div>

                {selectedRequest.status === 'Pending' ? (
                  <div className="flex gap-4 pt-4">
                    <button
                      onClick={() => handleStatusUpdate(selectedRequest.id, 'Rejected')}
                      className="flex-1 flex items-center justify-center gap-2 border-2 border-red-100 text-red-500 py-3 rounded-2xl font-bold hover:bg-red-50 transition-colors"
                    >
                      <XCircle className="w-5 h-5" /> Reject
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(selectedRequest.id, 'Approved')}
                      className="flex-1 flex items-center justify-center gap-2 bg-green-500 text-white py-3 rounded-2xl font-bold hover:bg-green-600 shadow-lg shadow-green-200 transition-all"
                    >
                      <CheckCircle className="w-5 h-5" /> Approve
                    </button>
                  </div>
                ) : (
                  <div className={`text-center py-4 rounded-2xl font-bold mt-4 border ${getStatusColor(selectedRequest.status)}`}>
                    This request was {selectedRequest.status}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}