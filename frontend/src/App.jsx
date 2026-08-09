import React, { useState } from 'react';
import { 
  Shield, 
  LayoutDashboard, 
  BarChart3, 
  AlertCircle, 
  Brain, 
  User, 
  ArrowRight, 
  Lock, 
  Database, 
  MapPin, 
  LogOut, 
  Activity,
  Trash2,
  Eye,
  FolderOpen
} from 'lucide-react';
import FormInput from './components/FormInput';
import ResultsDisplay from './components/ResultsDisplay';
import EvaluationPanel from './components/EvaluationPanel';

// Animated Aegis Shield Icon with dual orbit rings and pulsing EKG heartbeat
function AnimatedAegisIcon({ size = 'md' }) {
  const dimensions = {
    sm: 'w-6 h-6',
    md: 'w-12 h-12',
    lg: 'w-24 h-24',
    xl: 'w-32 h-32'
  }[size] || 'w-12 h-12';

  return (
    <div className={`relative flex items-center justify-center ${dimensions}`}>
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-[0_0_15px_rgba(99,102,241,0.4)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
          <linearGradient id="orbitGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#0891b2" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.2" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer Orbit Ring 1 (Clockwise) */}
        <circle
          cx="50"
          cy="50"
          r="45"
          className="animate-spin-cw"
          stroke="url(#orbitGrad)"
          strokeWidth="1.5"
          strokeDasharray="40 100 20 40"
        />

        {/* Outer Orbit Ring 2 (Counter-Clockwise) */}
        <circle
          cx="50"
          cy="50"
          r="38"
          className="animate-spin-ccw"
          stroke="url(#orbitGrad)"
          strokeWidth="1"
          strokeDasharray="60 40 30 50"
          opacity="0.7"
        />

        {/* Floating Shield Body Group */}
        <g className="animate-float-slow">
          {/* Main Shield Outline */}
          <path
            d="M50 15 C60 15, 78 20, 78 45 C78 70, 50 85, 50 85 C50 85, 22 70, 22 45 C22 20, 40 15, 50 15 Z"
            stroke="url(#shieldGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="#0b0f19"
            fillOpacity="0.85"
            filter="url(#glow)"
          />

          {/* Pulse / Heartbeat Grid background pattern inside shield */}
          <path
            d="M35 48 H65 M50 25 V75"
            stroke="rgba(99, 102, 241, 0.15)"
            strokeWidth="1"
          />

          {/* Glowing Inner Shield Accent */}
          <path
            d="M50 22 C57 22, 70 26, 70 45 C70 63, 50 75, 50 75 C50 75, 30 63, 30 45 C30 26, 43 22, 50 22 Z"
            stroke="url(#shieldGrad)"
            strokeWidth="1"
            strokeDasharray="5 5"
            opacity="0.5"
          />

          {/* Pulsing EKG Heartbeat Path */}
          <path
            d="M 30 50 H 42 L 45 40 L 49 60 L 53 35 L 57 55 L 60 47 L 62 50 H 70"
            stroke="#22d3ee"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-heartbeat"
            filter="url(#glow)"
          />
        </g>
      </svg>
    </div>
  );
}

export default function App() {
  const [appView, setAppView] = useState('landing'); // 'landing', 'login', 'portal'
  const [activeView, setActiveView] = useState('assistant'); // 'assistant', 'evaluation', 'records' (only for doctors)
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const [userRole, setUserRole] = useState('doctor'); // 'doctor', 'patient'
  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState('');

  // Doctor login form states (mock prefilled credentials)
  const [docEmail, setDocEmail] = useState('dr.surendhar@aegis.org');
  const [docPassword, setDocPassword] = useState('••••••••');
  
  // Patient login form states (email OTP authentication)
  const [patientEmail, setPatientEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loginPatientId, setLoginPatientId] = useState('');
  
  // Patient check-up timeline state
  const [activeCheckupId, setActiveCheckupId] = useState('');
  
  // Doctor records list expansion state
  const [expandedPatientId, setExpandedPatientId] = useState('');
  
  // Doctor active selected patient (retrieved history) state
  const [selectedActivePatientId, setSelectedActivePatientId] = useState('');

  // Floating OTP simulated email notification
  const [notification, setNotification] = useState(null);

  // Load prescriptions from localStorage on mount (seed default if empty)
  React.useEffect(() => {
    try {
      const stored = localStorage.getItem('aegis_prescriptions');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Migrate schema for each item if needed
          const migrated = parsed.map(p => {
            if (!p || typeof p !== 'object') return null;
            if (Array.isArray(p.history)) {
              return p; // Already migrated/valid format
            }
            
            // Convert legacy flat format:
            const historyItem = {
              id: p.checkupId || 'checkup_' + (p.date ? new Date(p.date).getTime() : Date.now()),
              date: p.date || new Date().toISOString(),
              predicted_diseases: p.predicted_diseases || [],
              treatment: p.treatment || [],
              explanation: p.explanation || '',
              evidence: p.evidence || [],
              confidence_score: p.confidence_score || 0.0,
              shap: p.shap || null,
              medicine_products: p.medicine_products || [],
              age: p.age || 35,
              gender: p.gender || 'Male'
            };
            
            return {
              id: p.id || 'patient_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
              patientName: p.patientName || 'Unknown Patient',
              patientEmail: (p.patientEmail || 'unknown@aegis.org').trim().toLowerCase(),
              age: p.age || 35,
              gender: p.gender || 'Male',
              history: [historyItem]
            };
          }).filter(Boolean);
          
          setPrescriptions(migrated);
          localStorage.setItem('aegis_prescriptions', JSON.stringify(migrated));
          return;
        }
      }
      
      // Seed default prescription profile with MULTIPLE check-ups to verify history
      const demoPatient = {
        id: 'patient_demo_123',
        patientName: 'Surendhar',
        patientEmail: 'dr.surendhar@aegis.org',
        age: 25,
        gender: 'Male',
        history: [
          {
            id: 'checkup_demo_2',
            date: new Date().toISOString(), // Today
            predicted_diseases: [
              { disease: 'Influenza (Flu)', probability: 0.84 },
              { disease: 'Common Cold', probability: 0.12 },
              { disease: 'Acute Bronchitis', probability: 0.04 }
            ],
            confidence_score: 0.84,
            treatment: ["Rest, hydration, and symptom management", "Paracetamol 650mg for body aches", "Inhaler usage if wheezing starts"],
            explanation: "### Clinical Assessment\n\nPatient presented today with elevated fever and severe cough. Diagnosed as Influenza.\n\n### Recommended Regimen\n\n- **Symptom management**: Paracetamol 650mg every 6 hours.\n- **Inhaler**: Salbutamol as needed for bronchospasms.",
            medicine_products: [
              {
                name: "Paracetamol (Dolo 650)",
                agency: "CDSCO (India)",
                country: "India",
                nman_code: "NMAN_PARAC_01",
                locations: ["Chennai, Apollo Pharmacy", "Bengaluru, MedPlus"],
                alternatives: ["Calpol 650"]
              },
              {
                name: "Asthalin Inhaler (Salbutamol)",
                agency: "CDSCO (India)",
                country: "India",
                nman_code: "NMAN_ASTH_02",
                locations: ["Bengaluru, MedPlus", "Kolkata, Apollo Pharmacy"],
                alternatives: ["Aerocort"]
              }
            ]
          },
          {
            id: 'checkup_demo_1',
            date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), // 7 days ago
            predicted_diseases: [
              { disease: 'Common Cold', probability: 0.75 },
              { disease: 'Influenza (Flu)', probability: 0.20 },
              { disease: 'Acute Bronchitis', probability: 0.05 }
            ],
            confidence_score: 0.75,
            treatment: ["Rest and recovery", "Drink warm fluids", "Take paracetamol if fever develops"],
            explanation: "### Clinical Assessment\n\nPatient was diagnosed with Common Cold 7 days ago. Symptoms included mild runny nose and cough.\n\n### Recommended Regimen\n\n- **Supportive care**: Rest and hydration.",
            medicine_products: [
              {
                name: "Paracetamol (Dolo 650)",
                agency: "CDSCO (India)",
                country: "India",
                nman_code: "NMAN_PARAC_01",
                locations: ["Chennai, Apollo Pharmacy"],
                alternatives: ["Calpol"]
              }
            ]
          }
        ]
      };
      setPrescriptions([demoPatient]);
      localStorage.setItem('aegis_prescriptions', JSON.stringify([demoPatient]));
    } catch (e) {
      console.error("Failed to load/seed prescriptions:", e);
    }
  }, []);

  // Sync latest check-up selection inside patient portal
  React.useEffect(() => {
    if (selectedPrescriptionId && userRole === 'patient') {
      const activePatient = prescriptions.find(p => p.id === selectedPrescriptionId);
      if (activePatient && activePatient.history && activePatient.history.length > 0) {
        setActiveCheckupId(activePatient.history[0].id);
      }
    }
  }, [selectedPrescriptionId, prescriptions, userRole]);

  // Notification auto-dismiss timer
  React.useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 15000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const handlePublishPrescription = (name, email, age, gender, checkupData) => {
    const cleanEmail = email.trim().toLowerCase();
    let updated = [...prescriptions];
    const existingIndex = updated.findIndex(p => p.patientEmail === cleanEmail);

    const newCheckup = {
      id: 'checkup_' + Date.now(),
      date: new Date().toISOString(),
      predicted_diseases: checkupData.predicted_diseases,
      treatment: checkupData.treatment,
      explanation: checkupData.explanation,
      evidence: checkupData.evidence,
      confidence_score: checkupData.confidence_score,
      shap: checkupData.shap,
      medicine_products: checkupData.medicine_products,
      age: age,
      gender: gender
    };

    if (existingIndex > -1) {
      // Patient exists, prepend to their check-up history log
      const existingPatient = updated[existingIndex];
      const updatedPatient = {
        ...existingPatient,
        patientName: name.trim(), // update in case name spelling was corrected
        age: age,
        gender: gender,
        history: [newCheckup, ...existingPatient.history]
      };
      updated[existingIndex] = updatedPatient;
      // Re-select loaded patient to reflect updated history list
      if (selectedActivePatientId === existingPatient.id) {
        setResults(newCheckup);
      }
    } else {
      // Create a new patient profile
      const newPatient = {
        id: 'patient_' + Date.now(),
        patientName: name.trim(),
        patientEmail: cleanEmail,
        age: age,
        gender: gender,
        history: [newCheckup]
      };
      updated = [newPatient, ...updated];
      setSelectedActivePatientId(newPatient.id);
      setResults(newCheckup);
    }

    setPrescriptions(updated);
    localStorage.setItem('aegis_prescriptions', JSON.stringify(updated));
  };

  const handleDeletePatient = (patientId, name) => {
    if (window.confirm(`Are you sure you want to permanently delete "${name}" and all their clinical check-up records?`)) {
      const updated = prescriptions.filter(p => p.id !== patientId);
      setPrescriptions(updated);
      localStorage.setItem('aegis_prescriptions', JSON.stringify(updated));
      
      if (selectedPrescriptionId === patientId) {
        setSelectedPrescriptionId('');
      }
      if (selectedActivePatientId === patientId) {
        setSelectedActivePatientId('');
        setResults(null);
      }
    }
  };

  const handleDeleteCheckup = (patientId, checkupId) => {
    if (window.confirm("Are you sure you want to delete this specific check-up visit?")) {
      let updated = [...prescriptions];
      const patientIndex = updated.findIndex(p => p.id === patientId);
      if (patientIndex > -1) {
        const patient = updated[patientIndex];
        const updatedHistory = patient.history.filter(h => h.id !== checkupId);

        if (updatedHistory.length === 0) {
          // If no history remains, purge the patient profile entirely
          updated = updated.filter(p => p.id !== patientId);
          if (selectedActivePatientId === patientId) {
            setSelectedActivePatientId('');
            setResults(null);
          }
        } else {
          updated[patientIndex] = {
            ...patient,
            history: updatedHistory
          };
          if (selectedActivePatientId === patientId && results?.id === checkupId) {
            setResults(updatedHistory[0]); // Load fallback latest checkup
          }
        }

        setPrescriptions(updated);
        localStorage.setItem('aegis_prescriptions', JSON.stringify(updated));
      }
    }
  };

  const handleActivePatientSelect = (patientId) => {
    setSelectedActivePatientId(patientId);
    if (patientId) {
      const patient = prescriptions.find(p => p.id === patientId);
      if (patient && patient.history && patient.history.length > 0) {
        // Load the latest check-up results to results panel immediately
        setResults(patient.history[0]);
      }
    } else {
      setResults(null);
    }
  };

  const handleEvaluateSymptoms = async (patientData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://127.0.0.1:8000/full-pipeline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(patientData),
      });

      if (!response.ok) {
        throw new Error('Server returned an error. Make sure the backend server is running.');
      }

      const data = await response.json();
      setResults({ ...data, age: patientData.age, gender: patientData.gender });
    } catch (err) {
      setError(err.message || 'An unexpected error occurred during evaluations.');
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorLogin = (e) => {
    e.preventDefault();
    setUserRole('doctor');
    setAppView('portal');
    setActiveView('assistant');
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setOtpError('');
    
    const email = patientEmail.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setOtpError('Please enter a valid email address.');
      return;
    }

    // Match profile
    let match = prescriptions.find(p => p.patientEmail === email);
    
    // Support backwards compatibility / seed mapping
    if (!match && email === 'dr.surendhar@aegis.org' && prescriptions.length > 0) {
      match = prescriptions.find(p => p.patientEmail === 'dr.surendhar@aegis.org') || prescriptions[0];
    }

    if (!match) {
      setOtpError('No published prescription found for this email address.');
      return;
    }

    // Generate random OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setLoginPatientId(match.id);
    setOtpSent(true);

    // Call backend API to send real email via Resend
    try {
      const response = await fetch('http://127.0.0.1:8000/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email,
          otp: code
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setNotification({
          title: data.sent_real ? '✅ EMAIL DELIVERED' : '💬 EMAIL GATEWAY (SIMULATOR)',
          body: data.sent_real 
            ? `Verification email successfully dispatched to ${email}. Check your inbox!`
            : `AEGIS CDSS: Your verification code is ${code}. Valid for 5 minutes.`
        });
      } else {
        throw new Error("HTTP error on Email gateway");
      }
    } catch (err) {
      console.warn("Email sending API failed. Falling back to local screen simulation.", err);
      setNotification({
        title: '💬 EMAIL GATEWAY (LOCAL MOCK)',
        body: `AEGIS CDSS: Your verification code is ${code}. Valid for 5 minutes.`
      });
    }
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    setOtpError('');

    if (otpCode.trim() === generatedOtp) {
      setSelectedPrescriptionId(loginPatientId);
      setUserRole('patient');
      setAppView('portal');
      setNotification(null);
    } else {
      setOtpError('Invalid OTP code. Please check and try again.');
    }
  };

  const handleSignOut = () => {
    setAppView('landing');
    setSelectedPrescriptionId('');
    setLoginPatientId('');
    setPatientEmail('');
    setOtpSent(false);
    setOtpCode('');
    setGeneratedOtp('');
    setOtpError('');
    setNotification(null);
    setActiveCheckupId('');
    setExpandedPatientId('');
    setSelectedActivePatientId('');
  };

  return (
    <div className="min-h-screen bg-[#070b13] text-slate-100 flex flex-col font-sans antialiased relative">
      {/* Background glowing decorations */}
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[45vw] h-[45vw] rounded-full bg-cyan-500/10 blur-[130px] pointer-events-none"></div>

      {/* Floating Notification Simulation */}
      {notification && (
        <div className="fixed top-20 right-4 z-50 max-w-sm w-full bg-slate-900/90 border border-emerald-500/40 rounded-2xl p-4 shadow-2xl backdrop-blur-md animate-slideInRight flex items-start space-x-3.5">
          <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex-1">
            <div className="flex justify-between items-start">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-emerald-400">{notification.title}</h4>
              <button 
                onClick={() => setNotification(null)}
                className="text-slate-500 hover:text-slate-400 text-xs font-bold focus:outline-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <p className="text-xs text-slate-200 mt-1 leading-normal font-mono select-all font-semibold">
              {notification.body}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Bar */}
      <header className="border-b border-slate-850/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo / Brand (leads back to landing page) */}
          <button 
            onClick={() => setAppView('landing')} 
            className="flex items-center space-x-2.5 hover:opacity-90 transition cursor-pointer text-left focus:outline-none"
          >
            <AnimatedAegisIcon size="sm" />
            <div>
              <span className="text-base font-black tracking-tight bg-gradient-to-r from-slate-100 to-slate-300 bg-clip-text text-transparent">
                Aegis CDSS
              </span>
              <span className="text-[10px] ml-2 text-indigo-400 font-bold uppercase border border-indigo-500/30 px-1.5 py-0.5 rounded">
                ML + RAG
              </span>
            </div>
          </button>

          {/* Action Items based on View */}
          <div className="flex items-center space-x-4">
            {appView === 'landing' && (
              <button 
                onClick={() => setAppView('login')}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-cyan-600 text-xs font-bold uppercase tracking-wider rounded-xl text-white shadow-md shadow-indigo-600/20 hover:scale-102 transition duration-300 cursor-pointer"
              >
                Launch Portal
              </button>
            )}

            {appView === 'login' && (
              <button 
                onClick={() => setAppView('landing')}
                className="px-4 py-2 border border-slate-800 text-xs font-bold uppercase tracking-wider rounded-xl text-slate-300 hover:text-white hover:border-slate-700 transition cursor-pointer"
              >
                Back to Home
              </button>
            )}

            {appView === 'portal' && (
              <>
                {/* Active Role Indicator */}
                <div className="hidden sm:flex items-center space-x-2 bg-slate-950/60 border border-slate-850 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider">
                  <span className={`w-2 h-2 rounded-full ${userRole === 'doctor' ? 'bg-indigo-500 animate-pulse' : 'bg-purple-500 animate-pulse'}`}></span>
                  <span className="text-slate-300">{userRole === 'doctor' ? 'Clinician Gateway' : 'Patient Vault'}</span>
                </div>

                {/* Doctor Navigation Tabs inside Portal */}
                {userRole === 'doctor' && (
                  <nav className="flex space-x-1 border border-slate-800 bg-slate-950/50 p-1 rounded-xl">
                    <button
                      onClick={() => setActiveView('assistant')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeView === 'assistant'
                          ? 'bg-slate-800 text-slate-100 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Clinical Assistant</span>
                    </button>
                    
                    <button
                      onClick={() => setActiveView('evaluation')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeView === 'evaluation'
                          ? 'bg-slate-800 text-slate-100 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Model Analytics</span>
                    </button>

                    <button
                      onClick={() => setActiveView('records')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeView === 'records'
                          ? 'bg-slate-800 text-slate-100 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Patient Records</span>
                    </button>
                  </nav>
                )}

                {/* Sign Out Button */}
                <button
                  onClick={handleSignOut}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-red-950/40 hover:bg-red-950/60 border border-red-900/40 text-red-400 hover:text-red-300 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full mx-auto flex flex-col justify-center">
        
        {/* LANDING PAGE VIEW */}
        {appView === 'landing' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center text-center">
            {/* Animated Shield Logo Container */}
            <div className="mb-8 animate-fadeInUp">
              <AnimatedAegisIcon size="xl" />
            </div>

            {/* Glowing Hero Heading */}
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight bg-gradient-to-r from-slate-100 via-indigo-200 to-cyan-300 bg-clip-text text-transparent animate-fadeInUp delay-100">
              Aegis CDSS
            </h1>
            <p className="text-xs sm:text-sm font-extrabold tracking-widest text-indigo-400 uppercase mt-2.5 animate-fadeInUp delay-150">
              Intelligence-Driven Clinical Support Portal
            </p>

            {/* Tagline */}
            <p className="text-slate-400 max-w-2xl text-sm sm:text-base leading-relaxed mt-5 animate-fadeInUp delay-200">
              Empowering healthcare professionals with robust machine learning diagnostic prediction models, explainable AI explanations (SHAP), and real-time NIH semantic research vector search.
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fadeInUp delay-300">
              <button 
                onClick={() => setAppView('login')}
                className="w-full sm:w-auto flex items-center justify-center space-x-2 px-8 py-4 bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-2xl font-bold text-sm tracking-wide text-white hover:scale-102 hover:shadow-lg hover:shadow-indigo-500/10 transition duration-300 cursor-pointer"
              >
                <span>Launch Clinical Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              
              <a 
                href="#features"
                className="w-full sm:w-auto px-8 py-4 border border-slate-800 hover:border-slate-700 bg-slate-900/10 hover:bg-slate-900/30 rounded-2xl font-bold text-sm tracking-wide text-slate-350 hover:text-white transition duration-300 cursor-pointer text-center"
              >
                Explore Features
              </a>
            </div>

            {/* Core Stats Overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-5xl mt-20 border-t border-slate-900 pt-16 text-left animate-fadeInUp delay-400">
              <div className="bg-slate-950/40 border border-slate-900/50 p-6 rounded-2xl backdrop-blur-sm">
                <div className="text-3xl font-black bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">98.4%</div>
                <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider mt-1.5">Model Accuracy</div>
              </div>
              <div className="bg-slate-950/40 border border-slate-900/50 p-6 rounded-2xl backdrop-blur-sm">
                <div className="text-3xl font-black bg-gradient-to-r from-indigo-400 to-indigo-300 bg-clip-text text-transparent">&lt;1.2s</div>
                <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider mt-1.5">Inference Delay</div>
              </div>
              <div className="bg-slate-950/40 border border-slate-900/50 p-6 rounded-2xl backdrop-blur-sm">
                <div className="text-3xl font-black bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-transparent">8-10</div>
                <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider mt-1.5">NIH Articles / Case</div>
              </div>
              <div className="bg-slate-950/40 border border-slate-900/50 p-6 rounded-2xl backdrop-blur-sm">
                <div className="text-3xl font-black bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">3.5k+</div>
                <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider mt-1.5">Stockist Hubs Map</div>
              </div>
            </div>

            {/* Detailed Features Grid */}
            <div id="features" className="w-full max-w-6xl mt-28 text-left animate-fadeInUp delay-500">
              <div className="text-center mb-12">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-100">CDSS Framework Modules</h2>
                <p className="text-xs text-slate-400 mt-2">A holistic, modular system built for clinicians and patient reassurance.</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Feature 1 */}
                <div className="bg-slate-900/30 border border-slate-850 p-6 rounded-2xl flex items-start space-x-4 hover:border-slate-800 transition duration-300">
                  <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                    <Brain className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-200">ML Diagnostics (XGBoost)</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mt-2">
                      Multi-class diagnostic probability predictor utilizing patient symptoms, age, and gender parameters. Engineered on clinical training data to predict primary and differential pathologies.
                    </p>
                  </div>
                </div>

                {/* Feature 2 */}
                <div className="bg-slate-900/30 border border-slate-850 p-6 rounded-2xl flex items-start space-x-4 hover:border-slate-800 transition duration-300">
                  <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-xl">
                    <Activity className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-200">Explainable AI (SHAP)</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mt-2">
                      Full transparency for every prediction. SHAP force coordinates quantify individual symptom weights, detailing how much each symptom shifts the diagnostic probability from baseline.
                    </p>
                  </div>
                </div>

                {/* Feature 3 */}
                <div className="bg-slate-900/30 border border-slate-850 p-6 rounded-2xl flex items-start space-x-4 hover:border-slate-800 transition duration-300">
                  <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                    <Database className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-200">PubMed RAG Evidence</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mt-2">
                      Retrieves a minimum of 8-10 semantically relevant scientific papers from NIH databases based on diagnosed disease. Promotes evidence-based clinical prescription decisions.
                    </p>
                  </div>
                </div>

                {/* Feature 4 */}
                <div className="bg-slate-900/30 border border-slate-850 p-6 rounded-2xl flex items-start space-x-4 hover:border-slate-800 transition duration-300">
                  <div className="p-3.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-200">Indian Stockists Locator Map</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mt-2">
                      Interactive Leaflet distribution map plotted with coordinates for Indian medicine distribution hubs. Patients can check local inventory stock immediately.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DUAL-ROLE LOGIN SCREEN */}
        {appView === 'login' && (
          <div className="max-w-4xl mx-auto px-4 py-12 w-full animate-fadeInUp">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-100">Select Gateway</h2>
              <p className="text-xs text-slate-400 mt-2">Sign in as a Doctor to evaluate symptoms, or access the Patient Portal via email verification.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
              
              {/* Doctor / Clinician Portal Login Card */}
              <div className="bg-slate-900/50 border border-slate-850 rounded-2xl p-6 md:p-8 backdrop-blur-md flex flex-col justify-between hover:border-indigo-500/30 transition duration-300">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-600 flex items-center justify-center text-white mb-6 shadow-md shadow-indigo-500/10">
                    <Brain className="w-6 h-6" />
                  </div>
                  
                  <h3 className="text-lg font-black text-slate-100">Doctor / Clinician Login</h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Access symptom pipelines, XGBoost modeling, SHAP metrics, RAG databases, and compile prescriptions.
                  </p>

                  <form className="mt-8 space-y-4" onSubmit={handleDoctorLogin}>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Email Address</label>
                      <input 
                        type="email"
                        value={docEmail}
                        onChange={(e) => setDocEmail(e.target.value)}
                        className="w-full bg-slate-950/60 border border-slate-800 text-slate-200 rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition"
                        placeholder="doctor@aegis.org"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Security Passcode</label>
                      <input 
                        type="password"
                        value={docPassword}
                        onChange={(e) => setDocPassword(e.target.value)}
                        className="w-full bg-slate-950/60 border border-slate-800 text-slate-200 rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition"
                        placeholder="••••••••"
                        required
                      />
                    </div>

                    <div className="bg-indigo-950/30 border border-indigo-900/40 rounded-xl p-3 flex items-start space-x-2 text-[10px] text-indigo-300">
                      <Lock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      <span>Note: Demo credentials are prefilled for immediate access.</span>
                    </div>
                  </form>
                </div>

                <div className="mt-8">
                  <button
                    onClick={handleDoctorLogin}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-750 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-indigo-600/10 hover:shadow-indigo-500/20 hover:scale-101 transition duration-300 cursor-pointer text-center"
                  >
                    Sign In as Clinician
                  </button>
                </div>
              </div>

              {/* Patient Portal Login Card */}
              <div className="bg-slate-900/50 border border-slate-850 rounded-2xl p-6 md:p-8 backdrop-blur-md flex flex-col justify-between hover:border-purple-500/30 transition duration-300">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white mb-6 shadow-md shadow-purple-500/10">
                    <User className="w-6 h-6" />
                  </div>
                  
                  <h3 className="text-lg font-black text-slate-100">Patient Profile Access</h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Check your doctor-published diagnostic report, recommended medication regimen, and stocking pharmacy maps.
                  </p>

                  <form className="mt-8 space-y-4" onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}>
                    {otpError && (
                      <div className="bg-red-950/40 border border-red-900/60 rounded-xl p-3 text-[10px] text-red-400 flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span>{otpError}</span>
                      </div>
                    )}

                    {!otpSent ? (
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Registered Email Address</label>
                        <input 
                          type="email"
                          value={patientEmail}
                          onChange={(e) => setPatientEmail(e.target.value)}
                          className="w-full bg-slate-950/60 border border-slate-800 text-slate-200 rounded-xl px-4 py-3.5 text-xs font-semibold focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition"
                          placeholder="e.g. surendhar@example.com"
                          required
                        />
                        <p className="text-[10px] text-slate-500 mt-2.5 leading-normal">
                          Verification OTP code will be sent via email using Resend (try seeded patient: <strong className="text-indigo-400">dr.surendhar@aegis.org</strong>).
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Enter Verification Code (OTP)</label>
                          <input 
                            type="text"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                            className="w-full bg-slate-950/60 border border-slate-800 text-slate-250 rounded-xl px-4 py-3.5 text-center text-sm font-bold tracking-widest focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition font-mono"
                            placeholder="••••••"
                            required
                          />
                        </div>

                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-500 font-medium">OTP sent to {patientEmail}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setOtpSent(false);
                              setOtpCode('');
                            }}
                            className="text-purple-450 hover:text-purple-300 font-bold focus:outline-none cursor-pointer"
                          >
                            Change Email
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </div>

                <div className="mt-8">
                  {!otpSent ? (
                    <button
                      onClick={handleSendOtp}
                      className="w-full py-4 bg-purple-650 hover:bg-purple-650/90 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-purple-600/10 hover:shadow-purple-500/20 hover:scale-101 transition duration-300 cursor-pointer text-center"
                    >
                      Send Verification OTP
                    </button>
                  ) : (
                    <button
                      onClick={handleVerifyOtp}
                      disabled={otpCode.length !== 6}
                      className={`w-full py-4 font-bold text-xs uppercase tracking-wider rounded-xl transition duration-300 text-center ${
                        otpCode.length === 6 
                          ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/10 hover:shadow-purple-500/20 hover:scale-101 cursor-pointer' 
                          : 'bg-slate-800 text-slate-500 border border-slate-850 cursor-not-allowed'
                      }`}
                    >
                      Verify & Access Vault
                    </button>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* CDSS PORTAL VIEW (DOCTOR OR PATIENT) */}
        {appView === 'portal' && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
            
            {/* Error Banner */}
            {error && (
              <div className="mb-6 bg-red-950/40 border border-red-900/60 rounded-xl p-4 flex items-start space-x-3 text-red-400 animate-fadeInUp">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold">Connection or Engine Failure</h4>
                  <p className="text-xs text-red-300/80 mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {/* Doctor View Workspace */}
            {userRole === 'doctor' && (
              activeView === 'assistant' ? (
                <div className="space-y-6">
                  {/* Patient Profile Retrieval Bar */}
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fadeInUp">
                    <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 sm:w-44">Retrieve Patient Profile:</label>
                      <select
                        value={selectedActivePatientId}
                        onChange={(e) => handleActivePatientSelect(e.target.value)}
                        className="flex-1 max-w-md bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition cursor-pointer"
                      >
                        <option value="">-- Start Fresh / Select Existing Patient --</option>
                        {prescriptions.map((pres) => (
                          <option key={pres.id} value={pres.id}>
                            {pres.patientName} ({pres.patientEmail}) - {pres.history?.length || 0} check-ups
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    {selectedActivePatientId && (
                      <div className="flex items-center space-x-3">
                        <div className="text-[10px] text-indigo-400 font-bold bg-indigo-950/40 border border-indigo-500/30 px-3 py-1.5 rounded-xl">
                          Loaded: {prescriptions.find(p => p.id === selectedActivePatientId)?.patientName}
                        </div>
                        <button
                          onClick={() => {
                            setSelectedActivePatientId('');
                            setResults(null);
                          }}
                          className="px-2.5 py-1.5 bg-slate-850 hover:bg-slate-800 text-slate-350 hover:text-white text-[10px] font-bold rounded-lg transition cursor-pointer border border-slate-850"
                        >
                          Clear Profile
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column: Input Form */}
                    <div className="lg:col-span-4 animate-fadeInUp">
                      <FormInput 
                        onSubmit={handleEvaluateSymptoms} 
                        loading={loading}
                        prefilledAge={prescriptions.find(p => p.id === selectedActivePatientId)?.age || ''}
                        prefilledGender={prescriptions.find(p => p.id === selectedActivePatientId)?.gender || 'Male'}
                      />
                    </div>

                    {/* Right Column: Results Display */}
                    <div className="lg:col-span-8 animate-fadeInUp delay-100">
                      {loading && !results ? (
                        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 backdrop-blur-md text-center min-h-[450px] flex flex-col items-center justify-center space-y-4">
                          <div className="relative flex items-center justify-center">
                            <div className="w-16 h-16 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
                            <Shield className="w-6 h-6 text-indigo-400 absolute animate-pulse" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-slate-200">Assembling Clinical Data</h3>
                            <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-relaxed">
                              Calculating XGBoost probabilities, extracting SHAP coefficients, fetching PubMed literature, and building vector index...
                            </p>
                          </div>
                        </div>
                      ) : (
                        <ResultsDisplay 
                          results={results} 
                          onPublishPrescription={handlePublishPrescription}
                          patientMode={false}
                          defaultPatientName={prescriptions.find(p => p.id === selectedActivePatientId)?.patientName}
                          defaultPatientEmail={prescriptions.find(p => p.id === selectedActivePatientId)?.patientEmail}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ) : activeView === 'evaluation' ? (
                <div className="animate-fadeInUp">
                  <EvaluationPanel />
                </div>
              ) : (
                /* Patient Records Management View for Doctors */
                <div className="max-w-6xl mx-auto space-y-6 animate-fadeInUp">
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-black text-slate-100">Patient Prescription Directory</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Review, reload, or delete published patient clinical files inside the local storage records.
                      </p>
                    </div>
                    <div className="bg-indigo-950/45 border border-indigo-900/40 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase text-indigo-300 tracking-wider">
                      Total Patients: {prescriptions.length}
                    </div>
                  </div>

                  {prescriptions.length > 0 ? (
                    <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-md shadow-2xl">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-800 bg-slate-950/40 text-[10px] font-black uppercase tracking-wider text-slate-400">
                              <th className="px-6 py-4">Patient Profile</th>
                              <th className="px-6 py-4">Latest Visit</th>
                              <th className="px-6 py-4">Latest Diagnosis</th>
                              <th className="px-6 py-4">Confidence</th>
                              <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-850">
                            {prescriptions.map((pres) => {
                              const isExpanded = expandedPatientId === pres.id;
                              const latestCheckup = pres.history?.[0];
                              
                              return (
                                <React.Fragment key={pres.id}>
                                  <tr className="hover:bg-slate-900/10 transition duration-150 text-xs">
                                    <td className="px-6 py-4">
                                      <div className="font-bold text-slate-200">{pres.patientName}</div>
                                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">{pres.patientEmail}</div>
                                      <div className="text-[10px] text-slate-400 mt-0.5">Age {pres.age} | {pres.gender}</div>
                                    </td>
                                    <td className="px-6 py-4 text-slate-350">
                                      {latestCheckup ? new Date(latestCheckup.date).toLocaleDateString() : 'N/A'}
                                      <span className="block text-[9px] text-slate-500 mt-0.5">Latest of {pres.history?.length || 0} visits</span>
                                    </td>
                                    <td className="px-6 py-4 font-semibold text-slate-200">
                                      {latestCheckup && latestCheckup.predicted_diseases ? latestCheckup.predicted_diseases[0]?.disease : 'N/A'}
                                    </td>
                                    <td className="px-6 py-4 font-mono text-cyan-400 font-bold">
                                      {latestCheckup ? `${(latestCheckup.confidence_score * 100).toFixed(0)}%` : 'N/A'}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                      <div className="flex items-center justify-end space-x-2">
                                        <button
                                          onClick={() => setExpandedPatientId(isExpanded ? '' : pres.id)}
                                          className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition border cursor-pointer ${
                                            isExpanded 
                                              ? 'bg-indigo-950/60 text-indigo-400 border-indigo-800/40' 
                                              : 'bg-slate-850 hover:bg-slate-800 text-slate-330 border-slate-800'
                                          }`}
                                        >
                                          {isExpanded ? 'Hide History' : `View History (${pres.history?.length || 0})`}
                                        </button>
                                        <button
                                          onClick={() => handleDeletePatient(pres.id, pres.patientName)}
                                          className="p-2 bg-red-950/40 hover:bg-red-950/80 text-red-400 hover:text-red-300 border border-red-900/30 rounded-lg transition cursor-pointer"
                                          title="Delete Patient Profile"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                  
                                  {/* Expanded History Row */}
                                  {isExpanded && (
                                    <tr className="bg-slate-950/40 border-b border-slate-900/80">
                                      <td colSpan={5} className="px-8 py-5">
                                        <div className="space-y-3">
                                          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 pb-1.5 border-b border-slate-900">
                                            Clinical Check-up Log: {pres.patientName}
                                          </div>
                                          
                                          <div className="space-y-2">
                                            {(pres.history || []).map((checkup, cIdx) => (
                                              <div 
                                                key={checkup.id} 
                                                className="flex items-center justify-between bg-slate-900/40 border border-slate-850/80 rounded-xl p-3 hover:border-slate-800 transition text-xs"
                                              >
                                                <div>
                                                  <div className="flex items-center space-x-2">
                                                    <span className="font-bold text-slate-350">{new Date(checkup.date).toLocaleString()}</span>
                                                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-bold uppercase">
                                                      {cIdx === 0 ? 'Latest Visit' : `Visit #${(pres.history?.length || 0) - cIdx}`}
                                                    </span>
                                                  </div>
                                                  <div className="text-[11px] text-slate-400 mt-1">
                                                    Diagnosis: <strong className="text-slate-200">{checkup.predicted_diseases?.[0]?.disease || 'N/A'}</strong> ({(checkup.confidence_score * 100).toFixed(0)}%)
                                                  </div>
                                                </div>
                                                
                                                <div className="flex items-center space-x-2">
                                                  <button
                                                    onClick={() => {
                                                      // Load selected check-up results into Doctor assistant viewer
                                                      setResults({
                                                        ...checkup,
                                                        age: checkup.age || pres.age,
                                                        gender: checkup.gender || pres.gender
                                                      });
                                                      setSelectedActivePatientId(pres.id);
                                                      setActiveView('assistant');
                                                    }}
                                                    className="px-2.5 py-1.5 bg-slate-850 hover:bg-slate-800 text-slate-200 rounded-lg transition cursor-pointer flex items-center space-x-1 text-[10px] font-bold"
                                                    title="View Check-up Report"
                                                  >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    <span>Load Report</span>
                                                  </button>
                                                  <button
                                                    onClick={() => handleDeleteCheckup(pres.id, checkup.id)}
                                                    className="p-1.5 bg-red-950/30 hover:bg-red-950/60 text-red-400 hover:text-red-300 border border-red-900/20 rounded-lg transition cursor-pointer"
                                                    title="Delete Visit"
                                                  >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                  </button>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-900/40 border border-dashed border-slate-850 rounded-2xl p-16 text-center flex flex-col items-center justify-center min-h-[300px]">
                      <h4 className="text-sm font-bold text-slate-400">No Patient Records Registered</h4>
                      <p className="text-xs text-slate-500 mt-2 max-w-sm leading-relaxed">
                        No diagnostic profiles have been published yet. Run symptom evaluations inside the Clinical Assistant and click "Publish Prescription".
                      </p>
                    </div>
                  )}
                </div>
              )
            )}

            {/* Patient View Workspace */}
            {userRole === 'patient' && (
              <div className="max-w-4xl mx-auto space-y-6 animate-fadeInUp">
                {/* Patient Portal Header Card */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-lg relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-5">
                    <Shield className="w-24 h-24 text-purple-500" />
                  </div>
                  
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-black text-slate-100">Patient Prescription Vault</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Securely displaying check-up guidelines published by your clinician.
                      </p>
                    </div>

                    <div className="bg-purple-950/40 border border-purple-900/40 px-4 py-2.5 rounded-xl flex items-center space-x-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-pulse"></div>
                      <span className="text-[10px] font-black uppercase text-purple-300 tracking-wider">
                        Patient: {prescriptions.find(p => p.id === selectedPrescriptionId)?.patientName}
                      </span>
                    </div>
                  </div>

                  {/* Check-up Timeline Dropdown Selector */}
                  {selectedPrescriptionId && prescriptions.find(p => p.id === selectedPrescriptionId)?.history?.length > 1 && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-slate-800/60 pt-4 mt-5 gap-4">
                      <div className="flex items-center space-x-2.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Select Check-up Date:</label>
                        <select
                          value={activeCheckupId}
                          onChange={(e) => setActiveCheckupId(e.target.value)}
                          className="bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30 transition cursor-pointer"
                        >
                          {(prescriptions.find(p => p.id === selectedPrescriptionId)?.history || []).map((checkup) => (
                            <option key={checkup.id} value={checkup.id}>
                              {new Date(checkup.date).toLocaleDateString()} - {checkup.predicted_diseases?.[0]?.disease || 'Check-up'}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="text-[10px] text-slate-500 font-bold">
                        Showing check-up {(prescriptions.find(p => p.id === selectedPrescriptionId)?.history || []).findIndex(h => h.id === activeCheckupId) + 1} of {prescriptions.find(p => p.id === selectedPrescriptionId)?.history?.length || 0}
                      </div>
                    </div>
                  )}
                </div>

                {/* Patient Results (Locked to selected check-up date) */}
                {selectedPrescriptionId && activeCheckupId ? (
                  <ResultsDisplay 
                    results={prescriptions.find(p => p.id === selectedPrescriptionId)?.history?.find(h => h.id === activeCheckupId)} 
                    patientMode={true} 
                  />
                ) : (
                  <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[300px]">
                    <h4 className="text-sm font-bold text-slate-400">No Patient Profile Loaded</h4>
                    <p className="text-xs text-slate-500 mt-2">
                      Please log out and sign back in choosing a valid registered patient profile.
                    </p>
                  </div>
                )}
              </div>
            )}

          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-850/80 bg-slate-950/20 py-5 text-center text-[10px] text-slate-500">
        <p>© 2026 Aegis Decision Systems. For clinical decision support only. Consult qualified healthcare professionals.</p>
      </footer>
    </div>
  );
}
