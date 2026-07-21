import { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import {
  Building2,
  Users,
  GraduationCap,
  IndianRupee,
  TrendingUp,
  Bell,
  CheckCircle,
  Clock,
  MapPin,
  ChevronRight,
  UserCog,
  School,
  AlertCircle,
  FileText,
  Award,
  Loader2,
  Crown,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
// ✅ FIX: Import from the central API client
import { fetchDashboard, updateApprovalStatus } from '../../lib/apiclients';

export default function Dashboard({ setActiveItem }) {
  const [stats, setStats] = useState(null);
  const [studentTrendData, setStudentTrendData] = useState([]);
  const [profileRequests, setProfileRequests] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // ✅ FIX: Uses correct URL /api/v1/admin/dashboard with auth token
        const data = await fetchDashboard();

        setStats({
          activeCampuses: data.activeCampuses,
          totalStudents: data.totalStudents,
          activeTeachers: data.activeTeachers,
          currentPlan: 'Platinum',
        });
        setStudentTrendData(data.studentTrend || []);
        setProfileRequests(data.profileRequests || []);
        setCampuses(data.campuses || []);
      } catch (error) {
        console.error("Dashboard Error:", error.message);
        // Don't alert — just show empty state so the page still renders
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const handleAction = async (id, status) => {
    try {
      // ✅ FIX: Uses correct URL /api/v1/admin/approvals/:id with auth token
      await updateApprovalStatus(id, status);
      setProfileRequests(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      console.error("Action failed", err.message);
    }
  };

  const formatRevenue = (value) => {
    if (!value) return '₹0';
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    return `₹${value}`;
  };

  const statCards = stats ? [
    {
      title: 'Active Campuses',
      value: stats.activeCampuses || 0,
      subtitle: 'Locations operational',
      icon: <Building2 className="w-6 h-6" />,
      color: 'from-orange-400 to-orange-600',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-500',
    },
    {
      title: 'Total Students',
      value: stats.totalStudents || 0,
      subtitle: 'Across all campuses',
      icon: <GraduationCap className="w-6 h-6" />,
      color: 'from-purple-400 to-purple-600',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600',
    },
    {
      title: 'Active Teachers',
      value: stats.activeTeachers || 0,
      subtitle: 'Teaching staff',
      icon: <Users className="w-6 h-6" />,
      color: 'from-green-400 to-green-600',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600',
    },
    {
      title: 'Current Plan',
      value: stats.currentPlan || 'Silver',
      icon: <IndianRupee className="w-6 h-6" />,
      color: 'from-orange-400 to-orange-600',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-500',
    },
  ] : [];

  const getPlanStyle = (plan) => {
    switch (plan) {
      case 'Platinum': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'Gold': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-purple-50 p-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl text-gray-800 mb-2 flex items-center gap-3 font-bold">
              DPS Admin Control Panel
            </h1>
            <p className="text-gray-600">Platform governance & management overview</p>
          </div>

          <div className="flex items-center gap-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (typeof setActiveItem === 'function') {
                  setActiveItem('campuses');
                }
              }}
              className="px-4 py-2 bg-white hover:bg-orange-50 text-orange-500 rounded-lg border border-orange-200 transition-all flex items-center gap-2 shadow-sm"
            >
              <Building2 className="w-4 h-4" />
              Manage Campuses
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (typeof setActiveItem === 'function') {
                  setActiveItem('approvals');
                }
              }}
              className="px-4 py-2 bg-white hover:bg-orange-50 text-orange-600 rounded-lg border border-orange-200 transition-all flex items-center gap-2 relative shadow-sm"
            >
              <AlertCircle className="w-4 h-4" />
              Profile Changes
              {profileRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {profileRequests.length}
                </span>
              )}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (typeof setActiveItem === 'function') {
                  setActiveItem('subscriptions');
                }
              }}
              className="px-4 py-2 bg-white hover:bg-purple-50 text-purple-600 rounded-lg border border-purple-200 transition-all flex items-center gap-2 shadow-sm"
            >
              <Crown className="w-4 h-4" />
              Subscriptions
            </motion.button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((card) => (
            <div key={card.title} className={`${card.bgColor} rounded-2xl p-5 border border-white shadow-sm`}>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-white mb-3`}>
                {card.icon}
              </div>
              <p className={`text-2xl font-bold ${card.textColor}`}>{card.value}</p>
              <p className="text-gray-600 text-sm mt-1">{card.title}</p>
              {card.subtitle && <p className="text-gray-400 text-xs">{card.subtitle}</p>}
            </div>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Student Trend Chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200"
        >
          <h2 className="text-xl text-gray-800 mb-1 font-semibold">Student Growth</h2>
          <p className="text-gray-600 text-sm mb-4">Monthly enrollment trend</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={studentTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#8b5cf6"
                strokeWidth={3}
                dot={{ fill: '#8b5cf6', r: 6 }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Profile Requests */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl text-gray-800 mb-1 font-semibold">Profile Change Requests</h2>
              <p className="text-gray-600 text-sm">Staff requesting profile updates</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-orange-50 rounded-lg border border-orange-200">
              <Clock className="w-4 h-4 text-orange-600" />
              <span className="text-orange-600 text-sm font-medium">{profileRequests.length} Pending</span>
            </div>
          </div>

          <div className="space-y-3 max-h-64 overflow-y-auto">
            {profileRequests.length === 0 ? (
              <p className="text-center text-gray-500 py-4">No pending requests</p>
            ) : (
              profileRequests.map((request) => (
                <motion.div
                  key={request.id}
                  whileHover={{ scale: 1.02, x: 5 }}
                  className="p-4 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl cursor-pointer transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <div
                        className={`p-2 rounded-lg ${
                          request.request_type === 'Degree Upgrade'
                            ? 'bg-blue-100 text-blue-600'
                            : request.request_type === 'Position Change'
                            ? 'bg-purple-100 text-purple-600'
                            : 'bg-green-100 text-green-600'
                        }`}
                      >
                        {request.request_type === 'Degree Upgrade' ? (
                          <GraduationCap className="w-4 h-4" />
                        ) : request.request_type === 'Position Change' ? (
                          <UserCog className="w-4 h-4" />
                        ) : (
                          <Award className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-gray-800 font-medium">{request.employee_name}</h3>
                        <p className="text-gray-600 text-sm">{request.request_type}</p>
                        <p className="text-gray-500 text-xs mt-1">
                          {request.current_value} → {request.requested_value}
                        </p>
                        <div className="flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 text-gray-500" />
                          <p className="text-gray-500 text-xs">{request.campus}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAction(request.id, 'Approved')}
                        className="p-2 bg-green-100 hover:bg-green-200 text-green-600 rounded-lg transition-all"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleAction(request.id, 'Rejected')}
                        className="p-2 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg transition-all"
                      >
                        <AlertCircle className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          <button
            onClick={() => {
              if (typeof setActiveItem === 'function') {
                setActiveItem('approvals');
              }
            }}
            className="w-full mt-4 py-2 text-orange-500 hover:text-orange-600 text-sm transition font-medium"
          >
            View All Requests →
          </button>
        </motion.div>
      </div>

      {/* Campus Overview Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl text-gray-800 mb-1 font-semibold">Campus Overview</h2>
            <p className="text-gray-600 text-sm">Active campuses and their subscription details</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              if (typeof setActiveItem === 'function') {
                setActiveItem('campuses');
              }
            }}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-all shadow-sm"
          >
            View All
            <ChevronRight className="w-4 h-4" />
          </motion.button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left text-gray-600 text-sm py-4 px-4 font-semibold">Campus</th>
                <th className="text-left text-gray-600 text-sm py-4 px-4 font-semibold">Principal</th>
                <th className="text-left text-gray-600 text-sm py-4 px-4 font-semibold">Students</th>
                <th className="text-left text-gray-600 text-sm py-4 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {campuses.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-gray-400">No campus data available</td>
                </tr>
              ) : (
                campuses.map((campus, index) => (
                  <motion.tr
                    key={campus.id || index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-all"
                  >
                    <td className="py-4 px-4">
                      <div>
                        <p className="text-gray-800 font-medium">{campus.name}</p>
                        <div className="flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 text-gray-500" />
                          <p className="text-gray-600 text-sm">{campus.location}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <p className={`text-sm ${
                        campus.principal === 'Pending Assignment' || !campus.principal
                          ? 'text-orange-600'
                          : 'text-gray-700'
                      }`}>
                        {campus.principal || 'Pending Assignment'}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-gray-700 font-medium">{campus.students || 0}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        campus.status === 'Active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}>
                        {campus.status}
                      </span>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}