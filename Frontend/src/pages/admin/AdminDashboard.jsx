import React, { useEffect, useState } from "react";
import { adminApi } from "../../lib/apiclients";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  Users,
  Plus,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Shield,
  MapPin,
  BookOpen,
  X,
  Download,
  Eye,
  TrendingUp,
  DollarSign,
  UserCheck,
  Settings,
  Briefcase,
  GraduationCap
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Area,
  AreaChart
} from "recharts";
import Dashboard from "./Deshboard";
import CampusManagement from "./campus";
import TeacherAllocation from "./teacher-allocation";
import SubscriptionPlans from "./subscription";
import Approvals from "./approvals";

const DEFAULT_ADMIN_DATA = {
  campuses: [],
  subscriptionPlans: [],
  absenceAdjustments: [],
  pendingApprovals: [],
  revenueData: [],
  paymentMethodStats: [],
  teacherAllocations: [],
};

const AdminDashboard = ({ defaultTab = "overview" }) => {
  const [campuses, setCampuses] = useState(DEFAULT_ADMIN_DATA.campuses);
  const [subscriptionPlans, setSubscriptionPlans] = useState(DEFAULT_ADMIN_DATA.subscriptionPlans);
  const [absenceAdjustments, setAbsenceAdjustments] = useState(DEFAULT_ADMIN_DATA.absenceAdjustments);
  const [pendingApprovals, setPendingApprovals] = useState(DEFAULT_ADMIN_DATA.pendingApprovals);
  const [revenueData, setRevenueData] = useState(DEFAULT_ADMIN_DATA.revenueData);
  const [paymentMethodStats, setPaymentMethodStats] = useState(DEFAULT_ADMIN_DATA.paymentMethodStats);
  const [teacherAllocations, setTeacherAllocations] = useState(DEFAULT_ADMIN_DATA.teacherAllocations);
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [selectedCampus, setSelectedCampus] = useState(null);
  const [showCreateCampus, setShowCreateCampus] = useState(false);
  const [expandedPlan, setExpandedPlan] = useState("Schools");

  const handleApprovalAction = async (id, action) => {
    try {
      if (action === "approve") {
        await adminApi.approveRequest(id);
      } else {
        await adminApi.rejectRequest(id, "");
      }
      setPendingApprovals((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // Keep fallback state if API call fails.
    }
  };

  useEffect(() => {
    setActiveTab(defaultTab);
    setSelectedCampus(null);
  }, [defaultTab]);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminApi.getDashboard(),
      adminApi.getCampuses(),
      adminApi.getTeacherAllocations(),
      adminApi.getSubscriptions(),
      adminApi.getApprovals(),
    ]).then(([, campusesData, allocationsData, subscriptionsData, approvalsData]) => {
      if (!active) return;
      if (Array.isArray(campusesData) && campusesData.length > 0) setCampuses(campusesData);
      if (Array.isArray(allocationsData) && allocationsData.length > 0) setTeacherAllocations(allocationsData);
      if (Array.isArray(subscriptionsData) && subscriptionsData.length > 0) {
        setSubscriptionPlans(subscriptionsData);
      }
      if (Array.isArray(approvalsData)) {
        setPendingApprovals(
          approvalsData.filter((item) => String(item.status).toLowerCase() === "pending"),
        );
      }
    }).catch(() => {
      // Keep fallback data.
    });

    return () => {
      active = false;
    };
  }, []);

  const selectedCampusData = campuses.find((c) => c.id === selectedCampus);

  // ✅ FIX YAHAN HAI: Dashboard component ko setActiveItem prop pass kar diya hai!
  const renderOverview = () => <div className="space-y-6">
      {/* Welcome */}
      <Dashboard setActiveItem={setActiveTab} />
    </div>;

  const renderCampuses = () => <div className="space-y-6">
      <CampusManagement />
    </div>;

  const renderTeachers = () => <div className="space-y-6">
      <TeacherAllocation />
    </div>;

  const renderSubscriptions = () => <div className="space-y-6">
      <SubscriptionPlans />
    </div>;

  const renderApprovals = () => <div className="space-y-6">
      <Approvals />
    </div>;

  return <div className="max-w-7xl mx-auto space-y-6">
      <div className="animate-fade-in">
        {activeTab === "overview" && renderOverview()}
        {activeTab === "campuses" && renderCampuses()}
        {activeTab === "teachers" && renderTeachers()}
        {activeTab === "subscriptions" && renderSubscriptions()}
        {activeTab === "approvals" && renderApprovals()}
      </div>
    </div>;
};

export {
  AdminDashboard
};