import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Building2,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  X,
  Lock,
  Loader2,
  Check,
} from 'lucide-react';
import {
  fetchCampuses,
  fetchSubscriptionPlans,
  fetchSubscriptionStatus,
  purchaseSubscription,
} from "../../lib/apiclients";

const PLAN_STYLE = {
  Silver: { tier: 1, gradient: "from-slate-500 to-slate-700" },
  Gold: { tier: 2, gradient: "from-amber-500 to-orange-600" },
  Platinum: { tier: 3, gradient: "from-indigo-600 to-purple-700" },
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const normalizeSectionId = (category) =>
  String(category || "plans")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const sectionTitle = (category) =>
  category === "Schools" ? "Institution Plans" : `${category} Plans`;

const buildSubscriptionSections = (payload) => {
  const rows = Array.isArray(payload?.plans) ? payload.plans : [];
  const grouped = rows.reduce((acc, plan) => {
    if (!acc[plan.category]) {
      acc[plan.category] = {
        id: normalizeSectionId(plan.category),
        title: sectionTitle(plan.category),
        plans: [],
      };
    }

    const style = PLAN_STYLE[plan.name] || {
      tier: acc[plan.category].plans.length + 1,
      gradient: "from-slate-500 to-slate-700",
    };

    acc[plan.category].plans.push({
      id: plan.id,
      name: plan.name,
      price: formatCurrency(plan.monthlyPrice),
      period: "/mo",
      yearPrice: `${formatCurrency(plan.yearlyPrice)}/year`,
      tier: style.tier,
      limit: plan.students,
      gradient: style.gradient,
      features: Array.isArray(plan.features) ? plan.features : [],
    });
    return acc;
  }, {});

  return Object.values(grouped).map((section) => ({
    ...section,
    plans: section.plans.sort((left, right) => left.tier - right.tier),
  }));
};

export default function SubscriptionPlans() {
  const [openSections, setOpenSections] = useState(['schools']);
  const [subscriptionData, setSubscriptionData] = useState([]);
  const [currentPlan, setCurrentPlan] = useState('Silver');
  const [campusId, setCampusId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [processingPlan, setProcessingPlan] = useState(null);

  useEffect(() => {
    let active = true;

    const loadSubscriptions = async () => {
      setLoading(true);
      try {
        const [plansPayload, campuses] = await Promise.all([
          fetchSubscriptionPlans(),
          fetchCampuses(),
        ]);
        if (!active) return;

        const sections = buildSubscriptionSections(plansPayload);
        setSubscriptionData(sections);
        setOpenSections(sections.length > 0 ? [sections[0].id] : []);

        const firstCampusId = Array.isArray(campuses) && campuses.length > 0
          ? campuses[0].id
          : null;
        setCampusId(firstCampusId);

        if (firstCampusId) {
          const status = await fetchSubscriptionStatus(firstCampusId);
          if (active && status?.currentPlan) {
            setCurrentPlan(status.currentPlan);
          }
        }
      } catch (error) {
        if (active) {
          setToast(error.message || "Unable to load subscription plans.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadSubscriptions();

    return () => {
      active = false;
    };
  }, []);

  const toggleSection = (sectionId) => {
    setOpenSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const handleBuyPlan = async (plan) => {
    if (processingPlan) return;
    if (!campusId) {
      setToast("No campus is available for subscription purchase.");
      setTimeout(() => setToast(null), 3000);
      return;
    }
    
    setProcessingPlan(plan.name);
    try {
      await purchaseSubscription(plan.name, campusId);
      setCurrentPlan(plan.name);
      setToast(`Success! Switched to ${plan.name}.`);
    } catch (error) {
      setToast(error.message || "Unable to update subscription.");
    } finally {
      setProcessingPlan(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const getCurrentTier = () => {
    let tier = 0;
    subscriptionData.forEach(section => {
      const found = section.plans.find(p => p.name === currentPlan);
      if (found) tier = found.tier;
    });
    return tier;
  };

  const currentActiveTier = getCurrentTier();

  return (
    <div className="p-6 bg-slate-50 min-h-screen relative">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -50, x: '-50%' }}
            className="fixed top-6 left-1/2 transform -translate-x-1/2 bg-emerald-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 z-50"
          >
            <CircleCheck className="w-5 h-5" />
            <span className="font-medium">{toast}</span>
            <button onClick={() => setToast(null)} className="ml-2 hover:bg-emerald-700 rounded-full p-0.5">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h2 className="text-xl font-bold text-slate-800">Subscription Plans</h2>
                <p className="text-sm text-slate-500">Manage your institution subscription</p>
            </div>
        </div>

        <div className="space-y-4">
          {loading && (
            <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-3" />
              Loading subscription plans...
            </div>
          )}

          {!loading && subscriptionData.length === 0 && (
            <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-slate-500">
              No subscription plans available.
            </div>
          )}

          {subscriptionData.map((section) => {
            const isOpen = openSections.includes(section.id);

            return (
              <div
                key={section.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden"
              >
                {/* Accordion Header */}
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full p-5 flex items-center justify-between hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-amber-100`}>
                      <Building2 className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-bold text-slate-800">{section.title}</h3>
                      <p className="text-xs text-slate-500">
                        Current Plan: <span className="font-semibold text-blue-600">{currentPlan}</span>
                      </p>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  )}
                </button>

                {/* Accordion Content */}
                <AnimatePresence initial={false}>
                  {isOpen && section.plans.length > 0 && (
                    <motion.div
                      key="content"
                      initial="collapsed"
                      animate="open"
                      exit="collapsed"
                      variants={{
                        open: { opacity: 1, height: 'auto' },
                        collapsed: { opacity: 0, height: 0 },
                      }}
                      transition={{ duration: 0.3, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                          {section.plans.map((plan, index) => {
                            const isCurrent = currentPlan === plan.name;
                            const isDowngrade = plan.tier < currentActiveTier;
                            const isBlocked = isDowngrade;

                            return (
                              <motion.div
                                key={plan.name}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`border rounded-2xl overflow-hidden transition-all duration-300 relative ${
                                  isCurrent 
                                    ? 'bg-slate-900 border-slate-900 shadow-xl shadow-slate-900/20 scale-[1.02] z-10' 
                                    : isBlocked 
                                      ? 'bg-slate-50 border-slate-200 opacity-60 grayscale-[50%]' 
                                      : 'bg-white border-slate-200 hover:shadow-md'
                                }`}
                              >
                                {/* Blocked Overlay */}
                                {isBlocked && (
                                  <div className="absolute inset-0 bg-slate-100/40 z-20 flex items-center justify-center">
                                    <div className="bg-white/90 px-4 py-2 rounded-lg shadow-sm border border-slate-200 flex items-center gap-2 text-slate-500 text-xs font-medium backdrop-blur-sm">
                                      <Lock className="w-3.5 h-3.5" />
                                      Lower Tier Plan
                                    </div>
                                  </div>
                                )}

                                {/* Plan Header */}
                                <div
                                  className={`p-4 bg-gradient-to-r ${plan.gradient} text-white text-center relative`}
                                >
                                  {isCurrent && (
                                    <span className="absolute top-2 right-2 bg-white/20 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                       <Check className="w-3 h-3"/> ACTIVE
                                    </span>
                                  )}
                                  <p className="text-xs text-white/70 uppercase tracking-wider">
                                    {plan.name}
                                  </p>
                                  <p className="text-2xl font-bold mt-1">
                                    {plan.price}
                                    <span className="text-sm font-normal">{plan.period}</span>
                                  </p>
                                  <p className="text-xs text-white/70 mt-0.5">{plan.yearPrice}</p>
                                </div>

                                {/* Plan Body */}
                                <div className="p-4 space-y-3">
                                  <p className={`text-xs text-center font-medium ${
                                    isCurrent ? 'text-slate-400' : 'text-slate-500'
                                  }`}>
                                    {plan.limit}
                                  </p>
                                  <div className="space-y-1.5">
                                    {plan.features.map((feature, i) => (
                                      <div
                                        key={i}
                                        className={`flex items-center gap-2 text-xs ${
                                          isCurrent ? 'text-slate-300' : 'text-slate-600'
                                        }`}
                                      >
                                        <CircleCheck className={`w-3.5 h-3.5 flex-shrink-0 ${
                                          isCurrent ? 'text-emerald-400' : 'text-emerald-500'
                                        }`} />
                                        {feature}
                                      </div>
                                    ))}
                                  </div>
                                  
                                  {/* Footer / Button Area */}
                                  <div className="pt-3">
                                    {isCurrent ? (
                                      <button
                                        disabled
                                        className="w-full py-2.5 rounded-xl text-sm font-semibold bg-slate-800 text-emerald-400 cursor-not-allowed border border-slate-700 flex items-center justify-center gap-2"
                                      >
                                        <Check className="w-4 h-4"/>
                                        Current Plan
                                      </button>
                                    ) : isBlocked ? (
                                       <div className="text-center text-[10px] text-slate-400 pt-2">
                                        Downgrade not available
                                       </div>
                                    ) : (
                                      <button
                                        onClick={() => handleBuyPlan(plan)}
                                        disabled={processingPlan === plan.name}
                                        className="w-full py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                      >
                                        {processingPlan === plan.name ? (
                                          <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                          'Upgrade Plan'
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
