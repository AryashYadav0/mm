import {
  Music2,
  GraduationCap,
  Users,
  ShieldCheck,
  BookOpen,
  Award,
  BarChart3,
  Headphones,
  ArrowRight,
  Star,
  CheckCircle2,
  Zap
} from "lucide-react";
const LandingPage = ({ onSelectRole }) => {
  const roles = [
    {
      id: "student",
      title: "Student Portal",
      subtitle: "Learn, Practice & Excel",
      description: "Access your courses, take exams, practice instruments, and track your musical journey.",
      icon: GraduationCap,
      gradient: "from-indigo-600 via-purple-600 to-pink-500",
      hoverGradient: "hover:from-indigo-700 hover:via-purple-700 hover:to-pink-600",
      bgLight: "bg-indigo-50",
      textColor: "text-indigo-600",
      borderColor: "border-indigo-200",
      features: ["Theory & Practical Exams", "Performance Analytics", "Practice Tracking", "Certificates"],
      emoji: "\u{1F393}"
    },
    {
      id: "teacher",
      title: "Teacher Portal",
      subtitle: "Manage, Assess & Inspire",
      description: "Create classrooms, schedule exams, build rubrics, and track student progress.",
      icon: Users,
      gradient: "from-teal-600 via-cyan-600 to-emerald-500",
      hoverGradient: "hover:from-teal-700 hover:via-cyan-700 hover:to-emerald-600",
      bgLight: "bg-teal-50",
      textColor: "text-teal-600",
      borderColor: "border-teal-200",
      features: ["Classroom Management", "Exam Scheduling", "Rubric Builder", "Reporting Suite"],
      emoji: "\u{1F469}\u200D\u{1F3EB}"
    },
    {
      id: "admin",
      title: "Admin Portal",
      subtitle: "Govern, Configure & Scale",
      description: "Manage campuses, handle subscriptions, allocate teachers, and monitor billing.",
      icon: ShieldCheck,
      gradient: "from-amber-500 via-orange-500 to-red-500",
      hoverGradient: "hover:from-amber-600 hover:via-orange-600 hover:to-red-600",
      bgLight: "bg-amber-50",
      textColor: "text-amber-600",
      borderColor: "border-amber-200",
      features: ["Campus Hierarchy", "Subscription Plans", "Billing & Payments", "Teacher Allocation"],
      emoji: "\u{1F6E1}\uFE0F"
    }
  ];
  const stats = [
    { label: "Active Students", value: "12,400+", icon: GraduationCap },
    { label: "Certified Teachers", value: "350+", icon: Users },
    { label: "Campuses", value: "85+", icon: BookOpen },
    { label: "Certificates Issued", value: "28,000+", icon: Award }
  ];
  return <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {
    /* Header */
  }
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
              <Music2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 leading-tight">Music Masters</h1>
              <p className="text-[10px] text-gray-400 uppercase tracking-widest">Digital Music Education Platform</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-gray-600">
            <span className="flex items-center gap-1.5"><Star className="w-4 h-4 text-amber-500" /> Trusted by 85+ Schools</span>
            <span className="flex items-center gap-1.5"><Headphones className="w-4 h-4 text-indigo-500" /> 4 Instruments</span>
            <span className="flex items-center gap-1.5"><BarChart3 className="w-4 h-4 text-emerald-500" /> Real-time Analytics</span>
          </div>
        </div>
      </header>

      {
    /* Hero Section */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-indigo-50 rounded-full text-sm text-indigo-700 font-medium mb-6 border border-indigo-100">
          <Zap className="w-4 h-4" /> Powering structured music education across India
        </div>
        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight">
          Welcome to <br />
          <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 bg-clip-text text-transparent">
            Music Masters
          </span>
        </h2>
        <p className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed">
          A comprehensive digital ecosystem for structured music education — combining theory, practical training, 
          assessments, and institutional governance.
        </p>
      </section>

      {
    /* Role Selection Cards */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <p className="text-center text-sm text-gray-400 uppercase tracking-wider font-semibold mb-8">
          Choose your portal to continue
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {roles.map((role) => <button
    key={role.id}
    onClick={() => onSelectRole(role.id)}
    className={`group relative bg-white rounded-3xl border-2 ${role.borderColor} p-8 text-left
                transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 hover:border-transparent overflow-hidden`}
  >
              {
    /* Background gradient on hover */
  }
              <div className={`absolute inset-0 bg-gradient-to-br ${role.gradient} opacity-0 group-hover:opacity-[0.03] transition-opacity duration-300`} />

              <div className="relative">
                {
    /* Icon & Emoji */
  }
                <div className="flex items-center justify-between mb-6">
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${role.gradient} flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform duration-300`}>
                    <role.icon className="w-8 h-8 text-white" />
                  </div>
                  <span className="text-4xl">{role.emoji}</span>
                </div>

                {
    /* Title */
  }
                <h3 className="text-2xl font-bold text-gray-900 mb-1">{role.title}</h3>
                <p className={`text-sm font-semibold ${role.textColor} mb-3`}>{role.subtitle}</p>
                <p className="text-sm text-gray-500 leading-relaxed mb-6">{role.description}</p>

                {
    /* Features */
  }
                <div className="space-y-2 mb-8">
                  {role.features.map((feature) => <div key={feature} className="flex items-center gap-2 text-sm text-gray-600">
                      <CheckCircle2 className={`w-4 h-4 ${role.textColor} flex-shrink-0`} />
                      {feature}
                    </div>)}
                </div>

                {
    /* CTA Button */
  }
                <div className={`w-full py-3.5 bg-gradient-to-r ${role.gradient} ${role.hoverGradient} text-white rounded-xl
                  font-semibold text-center flex items-center justify-center gap-2 shadow-lg group-hover:shadow-xl transition-all`}>
                  Login as {role.id.charAt(0).toUpperCase() + role.id.slice(1)}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </button>)}
        </div>
      </section>

      {
    /* Stats */
  }
      <section className="bg-white border-y border-gray-100 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat) => <div key={stat.label} className="text-center">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center mx-auto mb-3">
                  <stat.icon className="w-6 h-6 text-indigo-600" />
                </div>
                <p className="text-2xl lg:text-3xl font-extrabold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
              </div>)}
          </div>
        </div>
      </section>

      {
    /* Platform Features */
  }
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h3 className="text-2xl font-bold text-gray-900 text-center mb-8">Platform Highlights</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
    { title: "4 Exam Cycles", desc: "Monthly, Quarterly, Half-Yearly, Yearly", icon: "\u{1F4DD}", color: "bg-blue-50 border-blue-200" },
    { title: "3-Stage Practical", desc: "Tune Matching \u2192 Sight Reading \u2192 Aural Test", icon: "\u{1F3B5}", color: "bg-purple-50 border-purple-200" },
    { title: "4 Instruments", desc: "Singing, Flute, Drum, Piano", icon: "\u{1F3B9}", color: "bg-pink-50 border-pink-200" },
    { title: "Multi-Curriculum", desc: "CBSE, ICSE, IB, Custom Curriculum", icon: "\u{1F4DA}", color: "bg-emerald-50 border-emerald-200" },
    { title: "Rubric Builder", desc: "Custom evaluation criteria & weightage", icon: "\u2696\uFE0F", color: "bg-amber-50 border-amber-200" },
    { title: "Certificate Engine", desc: "PDF certs with QR verification", icon: "\u{1F3C6}", color: "bg-teal-50 border-teal-200" },
    { title: "Billing System", desc: "Silver, Gold, Platinum plans", icon: "\u{1F4B3}", color: "bg-indigo-50 border-indigo-200" },
    { title: "Smart Analytics", desc: "Performance trends & comparisons", icon: "\u{1F4CA}", color: "bg-rose-50 border-rose-200" }
  ].map((item) => <div key={item.title} className={`p-5 rounded-2xl border ${item.color} hover:shadow-md transition-shadow`}>
              <span className="text-2xl">{item.icon}</span>
              <h4 className="font-bold text-gray-800 mt-2 text-sm">{item.title}</h4>
              <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
            </div>)}
        </div>
      </section>

      {
    /* Footer */
  }
      <footer className="bg-gray-900 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                <Music2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-sm">Music Masters Platform</p>
                <p className="text-xs text-gray-400">Prepared by Nihal Software · v1.0</p>
              </div>
            </div>
            <p className="text-xs text-gray-500">© 2026 Music Masters. All rights reserved. Meeting: 02 Mar 2026, Gurgaon</p>
          </div>
        </div>
      </footer>
    </div>;
};
export {
  LandingPage
};
