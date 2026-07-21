import { useState } from "react";
import {
  Music2,
  GraduationCap,
  Users,
  ShieldCheck,
  ArrowLeft,
  Eye,
  EyeOff,
  LogIn,
  Mail,
  Lock,
  AlertCircle,
  CheckCircle2,
  Info
} from "lucide-react";
const roleConfig = {
  student: {
    title: "Student Login",
    subtitle: "Access your music learning dashboard",
    icon: GraduationCap,
    gradient: "from-indigo-600 via-purple-600 to-pink-500",
    btnGradient: "from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700",
    lightBg: "bg-indigo-50",
    borderColor: "focus:border-indigo-500",
    focusRing: "focus:ring-indigo-200",
    demoEmail: "arjun.mehta@student.dps.edu",
    demoPassword: "student123",
    demoName: "Arjun Mehta",
    demoId: "MM-2026-0847",
    emoji: "\u{1F393}"
  },
  teacher: {
    title: "Teacher Login",
    subtitle: "Manage your classrooms and assessments",
    icon: Users,
    gradient: "from-teal-600 via-cyan-600 to-emerald-500",
    btnGradient: "from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700",
    lightBg: "bg-teal-50",
    borderColor: "focus:border-teal-500",
    focusRing: "focus:ring-teal-200",
    demoEmail: "priya.sharma@musicmasters.edu",
    demoPassword: "teacher123",
    demoName: "Priya Sharma",
    demoId: "TMM-2026-0312",
    emoji: "\u{1F469}\u200D\u{1F3EB}"
  },
  admin: {
    title: "Admin Login",
    subtitle: "Campus & subscription management",
    icon: ShieldCheck,
    gradient: "from-amber-500 via-orange-500 to-red-500",
    btnGradient: "from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600",
    lightBg: "bg-amber-50",
    borderColor: "focus:border-amber-500",
    focusRing: "focus:ring-amber-200",
    demoEmail: "admin@musicmasters.com",
    demoPassword: "admin123",
    demoName: "Ajit Kumar",
    demoId: "ADM-2026-0001",
    emoji: "\u{1F6E1}\uFE0F"
  }
};
const LoginPage = ({ role, onBack, onLogin }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const config = roleConfig[role];
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password.trim()) {
      setError("Please fill in all fields");
      return;
    }
    setLoading(true);
    try {
      await onLogin({ email: email.trim(), password });
      setLoading(false);
    } catch (loginError) {
      setLoading(false);
      setError(loginError?.message || "Login failed. Please try again.");
    }
  };
  const fillDemo = () => {
    setEmail(config.demoEmail);
    setPassword(config.demoPassword);
    setError("");
  };
  return <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center p-4">
      {
    /* Background decoration */
  }
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className={`absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-br ${config.gradient} rounded-full opacity-5 blur-3xl`} />
        <div className={`absolute -bottom-40 -left-40 w-96 h-96 bg-gradient-to-br ${config.gradient} rounded-full opacity-5 blur-3xl`} />
      </div>

      <div className="w-full max-w-md relative">
        {
    /* Back button */
  }
        <button
    onClick={onBack}
    className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6 transition-colors group text-sm"
  >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </button>

        {
    /* Login Card */
  }
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          {
    /* Header */
  }
          <div className={`bg-gradient-to-r ${config.gradient} p-8 text-white text-center relative overflow-hidden`}>
            <div className="absolute inset-0 opacity-10">
              <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-white" />
              <div className="absolute -left-10 -bottom-10 w-24 h-24 rounded-full bg-white" />
            </div>
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mx-auto shadow-xl ring-4 ring-white/20">
                <config.icon className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold mt-4">{config.title}</h2>
              <p className="text-white/80 mt-1 text-sm">{config.subtitle}</p>
            </div>
          </div>

          {
    /* Form */
  }
          <form onSubmit={handleLogin} className="p-8 space-y-5">
            {
    /* Demo credentials hint */
  }
            <div className={`p-4 rounded-xl ${config.lightBg} border border-gray-100`}>
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-gray-600">
                  <p className="font-semibold mb-1">Demo Credentials</p>
                  <p><span className="text-gray-400">Name:</span> {config.demoName} ({config.demoId})</p>
                  <p><span className="text-gray-400">Email:</span> {config.demoEmail}</p>
                  <p><span className="text-gray-400">Password:</span> {config.demoPassword}</p>
                  <button
    type="button"
    onClick={fillDemo}
    className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
  >
                    <CheckCircle2 className="w-3 h-3" /> Auto-fill demo credentials
                  </button>
                </div>
              </div>
            </div>

            {
    /* Email */
  }
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">Email Address</label>
              <div className="relative">
                <Mail className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
    type="email"
    value={email}
    onChange={(e) => {
      setEmail(e.target.value);
      setError("");
    }}
    placeholder="Enter your email"
    className={`w-full pl-11 pr-4 py-3 border-2 border-gray-200 rounded-xl text-sm text-gray-700 ${config.borderColor} ${config.focusRing} focus:ring-2 focus:outline-none transition-colors`}
  />
              </div>
            </div>

            {
    /* Password */
  }
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">Password</label>
              <div className="relative">
                <Lock className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
    type={showPassword ? "text" : "password"}
    value={password}
    onChange={(e) => {
      setPassword(e.target.value);
      setError("");
    }}
    placeholder="Enter your password"
    className={`w-full pl-11 pr-12 py-3 border-2 border-gray-200 rounded-xl text-sm text-gray-700 ${config.borderColor} ${config.focusRing} focus:ring-2 focus:outline-none transition-colors`}
  />
                <button
    type="button"
    onClick={() => setShowPassword(!showPassword)}
    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
  >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {
    /* Remember & Forgot */
  }
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                <span className="text-sm text-gray-600">Remember me</span>
              </label>
              <button type="button" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                Forgot password?
              </button>
            </div>

            {
    /* Error */
  }
            {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-sm text-red-700 animate-fade-in">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>}

            {
    /* Submit */
  }
            <button
    type="submit"
    disabled={loading}
    className={`w-full py-3.5 bg-gradient-to-r ${config.btnGradient} text-white rounded-xl font-semibold
                flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all
                disabled:opacity-60 disabled:cursor-not-allowed`}
  >
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>
                  <LogIn className="w-5 h-5" />
                  Sign In
                </>}
            </button>
          </form>

          {
    /* Footer */
  }
          <div className="px-8 pb-6 text-center">
            <p className="text-xs text-gray-400">
              By logging in, you agree to Music Masters' Terms of Service and Privacy Policy
            </p>
          </div>
        </div>

        {
    /* Platform logo */
  }
        <div className="mt-6 flex items-center justify-center gap-2 text-gray-400">
          <Music2 className="w-4 h-4" />
          <span className="text-xs font-medium">Music Masters Platform · v1.0</span>
        </div>
      </div>
    </div>;
};
export {
  LoginPage
};
