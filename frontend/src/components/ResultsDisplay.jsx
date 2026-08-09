import React, { useState } from 'react';
import { 
  FileText, 
  HelpCircle, 
  ExternalLink, 
  CheckCircle, 
  Info, 
  ChevronRight, 
  TrendingUp, 
  BookOpen, 
  Activity,
  Heart,
  TrendingDown,
  Pill,
  FileSpreadsheet,
  Loader
} from 'lucide-react';

export default function ResultsDisplay({ 
  results, 
  onPublishPrescription, 
  patientMode = false,
  defaultPatientName = '',
  defaultPatientEmail = ''
}) {
  const [activeTab, setActiveTab] = useState('report'); // 'report', 'shap', 'medicines', 'evidence'
  const [selectedProductDocs, setSelectedProductDocs] = useState({}); // Stores documents by nman_code
  const [loadingDocs, setLoadingDocs] = useState({}); // Stores loading states by nman_code

  if (!results) {
    return (
      <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[450px]">
        <div className="p-4 bg-slate-950/60 rounded-full border border-slate-800 text-slate-500 mb-4 animate-pulse">
          <Activity className="w-10 h-10" />
        </div>
        <h3 className="text-lg font-bold text-slate-400">Clinical Evaluation Pending</h3>
        <p className="text-sm text-slate-500 max-w-sm mt-2">
          Submit the patient profile on the left to activate machine learning classification, SHAP explanations, and real-time NIH RAG search.
        </p>
      </div>
    );
  }

  const { 
    predicted_diseases = [], 
    treatment = [], 
    explanation = '', 
    evidence = [], 
    confidence_score = 0, 
    shap = null, 
    medicine_products = [] 
  } = results || {};
  const primaryDisease = predicted_diseases && predicted_diseases.length > 0 ? predicted_diseases[0] : null;

  const [activeMedicineIndex, setActiveMedicineIndex] = useState(0);

  // Reset selected medicine index when results change
  React.useEffect(() => {
    setActiveMedicineIndex(0);
  }, [results]);

  // Prevent restricted tabs access in Patient Mode
  React.useEffect(() => {
    if (patientMode && (activeTab === 'shap' || activeTab === 'evidence')) {
      setActiveTab('report');
    }
  }, [patientMode, activeTab]);

  // Coordinates mapping helper for Indian cities
  const getCoordsForLocation = (locName) => {
    const name = locName.toLowerCase();
    if (name.includes("delhi")) return [28.6139, 77.2090];
    if (name.includes("mumbai")) return [19.0760, 72.8777];
    if (name.includes("bengaluru") || name.includes("bangalore")) return [12.9716, 77.5946];
    if (name.includes("chennai")) return [13.0827, 80.2707];
    if (name.includes("kolkata")) return [22.5726, 88.3639];
    if (name.includes("hyderabad")) return [17.3850, 78.4867];
    if (name.includes("pune")) return [18.5204, 73.8567];
    if (name.includes("kochi")) return [9.9312, 76.2673];
    if (name.includes("jaipur")) return [26.9124, 75.7873];
    if (name.includes("ahmedabad")) return [23.0225, 72.5714];
    return [20.5937, 78.9629]; // Default: Center of India
  };

  // Handle Map rendering inside medicines tab
  React.useEffect(() => {
    if (activeTab !== 'medicines' || !medicine_products || medicine_products.length === 0) {
      return;
    }

    let map = null;

    const timer = setTimeout(() => {
      const mapContainer = document.getElementById('leaflet-india-map');
      if (!mapContainer || !window.L) return;

      const selectedProduct = medicine_products[activeMedicineIndex];
      const locations = selectedProduct ? selectedProduct.locations : [];

      try {
        // Initialize map centered on India
        map = window.L.map('leaflet-india-map', {
          zoomControl: false
        }).setView([20.5937, 78.9629], 4.2);

        // Add zoom control in top right
        window.L.control.zoom({ position: 'topright' }).addTo(map);

        // CartoDB Dark Matter tiles for modern dark aesthetic
        window.L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
          subdomains: 'abcd',
          maxZoom: 20
        }).addTo(map);

        // Explicit Leaflet default icon setups to prevent React bundling issues
        const customIcon = window.L.icon({
          iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
          iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
          shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41]
        });

        // Plot medicine locations
        const markerLatLngs = [];
        locations.forEach(loc => {
          const coords = getCoordsForLocation(loc);
          window.L.marker(coords, { icon: customIcon })
            .addTo(map)
            .bindPopup(`
              <div style="color: #0f172a; font-family: sans-serif; font-size: 11px; min-width: 140px; line-height: 1.4;">
                <strong style="font-size: 12px; color: #4f46e5; display: block; margin-bottom: 3px;">📍 ${loc.split(',')[0]}</strong>
                <span style="color: #475569; font-weight: 600;">Hub: ${loc.split(',')[1] || loc}</span><br/>
                <span style="color: #10b981; font-weight: bold; margin-top: 5px; display: inline-block;">Available in Stock ✓</span>
              </div>
            `);
          markerLatLngs.push(coords);
        });

        // Center map bounds
        if (markerLatLngs.length > 0) {
          if (markerLatLngs.length === 1) {
            map.setView(markerLatLngs[0], 6);
          } else {
            const bounds = window.L.latLngBounds(markerLatLngs);
            map.fitBounds(bounds, { padding: [40, 40] });
          }
        }
      } catch (err) {
        console.error("Leaflet map initialization error:", err);
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      if (map) {
        try {
          map.remove();
        } catch (err) {
          console.warn("Leaflet map removal error:", err);
        }
      }
    };
  }, [activeTab, activeMedicineIndex, medicine_products]);

  // Helper to fetch documents for a product code
  const handleFetchDocuments = async (nman_code) => {
    if (selectedProductDocs[nman_code]) {
      // Toggle visibility if already loaded
      const updatedDocs = { ...selectedProductDocs };
      delete updatedDocs[nman_code];
      setSelectedProductDocs(updatedDocs);
      return;
    }

    setLoadingDocs({ ...loadingDocs, [nman_code]: true });
    try {
      const response = await fetch('http://127.0.0.1:8000/myhealthbox-documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ nman_code }),
      });
      if (response.ok) {
        const data = await response.json();
        setSelectedProductDocs({ ...selectedProductDocs, [nman_code]: data.documents || [] });
      }
    } catch (e) {
      console.error("Error loading product documents:", e);
    } finally {
      setLoadingDocs({ ...loadingDocs, [nman_code]: false });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {patientMode ? (
          <>
            {/* Patient Profile Card */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md relative overflow-hidden flex flex-col justify-between animate-fadeInUp delay-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Patient Profile</span>
                <h3 className="text-xl font-black text-slate-100 mt-1 leading-tight">{results.patientName || 'Patient'}</h3>
              </div>
              <div className="mt-4 flex items-center space-x-3 text-xs text-slate-400 font-medium">
                <span>Age: <strong className="text-slate-200">{results.age || 35}</strong></span>
                <span>•</span>
                <span>Gender: <strong className="text-slate-200">{results.gender || 'Male'}</strong></span>
              </div>
            </div>

            {/* Assessment Diagnosis Card */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md relative overflow-hidden flex flex-col justify-between animate-fadeInUp delay-200">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Clinical Assessment</span>
                <h3 className="text-xl font-bold text-indigo-400 mt-1 leading-tight">{primaryDisease?.disease || 'N/A'}</h3>
              </div>
              <div className="mt-4 text-[10px] text-slate-450 font-bold uppercase tracking-widest flex items-center space-x-1.5">
                <CheckCircle className="w-4 h-4 text-indigo-500" />
                <span>Verified Prescription</span>
              </div>
            </div>

            {/* Issued Date Card */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md relative overflow-hidden flex flex-col justify-between animate-fadeInUp delay-300">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Issued On</span>
                <h3 className="text-lg font-bold text-slate-200 mt-1 leading-tight">
                  {results.date ? new Date(results.date).toLocaleDateString() : new Date().toLocaleDateString()}
                </h3>
              </div>
              <div className="mt-4 text-[10px] text-slate-455 font-bold uppercase tracking-widest flex items-center space-x-1.5">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Active Prescription</span>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Primary Prediction */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md relative overflow-hidden flex flex-col justify-between animate-fadeInUp delay-100">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Heart className="w-24 h-24 text-red-500" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Primary Assessment</span>
                <h3 className="text-2xl font-black text-slate-100 mt-1 leading-tight">{primaryDisease?.disease || 'N/A'}</h3>
              </div>
              <div className="mt-4 flex items-baseline space-x-1.5">
                <span className="text-3xl font-extrabold text-cyan-400">{primaryDisease ? (primaryDisease.probability * 100).toFixed(0) : '0'}%</span>
                <span className="text-xs text-slate-400">probability</span>
              </div>
            </div>

            {/* Confidence Index */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md relative overflow-hidden flex flex-col justify-between animate-fadeInUp delay-200">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">System Confidence</span>
                <h3 className="text-xl font-bold text-slate-200 mt-1 flex items-center space-x-1.5">
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                  <span>Reliable Index</span>
                </h3>
              </div>
              <div className="mt-4">
                <div className="flex justify-between items-center mb-1 text-xs font-semibold">
                  <span className="text-slate-400">Aggregated Score</span>
                  <span className="text-emerald-400">{(confidence_score * 100).toFixed(0)}%</span>
                </div>
                <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-850">
                  <div 
                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-1000" 
                    style={{ width: `${confidence_score * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Differential Diagnosis List */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between animate-fadeInUp delay-300">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Differential Diagnosis</span>
                <div className="space-y-2 mt-2">
                  {(predicted_diseases || []).map((d, i) => (
                    <div key={d.disease || i} className="flex items-center justify-between text-xs border-b border-slate-800/40 pb-1.5 last:border-0 last:pb-0">
                      <span className={`font-semibold ${i === 0 ? 'text-slate-200' : 'text-slate-400'}`}>{d.disease}</span>
                      <span className={`font-mono ${i === 0 ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}>{(d.probability * 100).toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-850 bg-slate-900/20 p-1 rounded-xl flex-wrap gap-y-1">
        <button
          onClick={() => setActiveTab('report')}
          className={`flex-1 min-w-[120px] py-3 text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 transition ${
            activeTab === 'report'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>{patientMode ? 'Prescription Summary' : 'Report & Treatment'}</span>
        </button>
        
        {!patientMode && (
          <button
            onClick={() => setActiveTab('shap')}
            className={`flex-1 min-w-[120px] py-3 text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 transition ${
              activeTab === 'shap'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>SHAP Explain</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('medicines')}
          className={`flex-1 min-w-[120px] py-3 text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 transition ${
            activeTab === 'medicines'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <Pill className="w-4 h-4" />
          <span>{patientMode ? 'Medicines & Stockists Map' : 'Medicines API'}</span>
        </button>

        {!patientMode && (
          <button
            onClick={() => setActiveTab('evidence')}
            className={`flex-1 min-w-[120px] py-3 text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 transition ${
              activeTab === 'evidence'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>NIH Evidence ({evidence?.length || 0})</span>
          </button>
        )}
      </div>

      {/* Tab Panels */}
      <div key={activeTab} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-2xl relative min-h-[350px] animate-fadeIn">
        
        {/* REPORT TAB */}
        {activeTab === 'report' && (
          <div className="space-y-6">
            <div className="prose prose-invert max-w-none text-slate-350 text-sm leading-relaxed space-y-4">
              {(explanation || '').split('\n\n').map((paragraph, index) => {
                if (paragraph.startsWith('### ')) {
                  return (
                    <h4 key={index} className="text-base font-extrabold text-slate-100 border-b border-slate-800 pb-2 mt-6 uppercase tracking-wider text-indigo-400">
                      {paragraph.replace('### ', '')}
                    </h4>
                  );
                }
                
                if (paragraph.startsWith('- ') || paragraph.startsWith('* ')) {
                  return (
                    <ul key={index} className="list-disc pl-5 space-y-2 mt-2">
                      {paragraph.split('\n').map((li, liIdx) => (
                        <li key={liIdx} className="text-slate-300">
                          {li.replace(/^[\-\*]\s+/, '')}
                        </li>
                      ))}
                    </ul>
                  );
                }
                
                return (
                  <p key={index} className="whitespace-pre-wrap">
                    {paragraph.split(' ').map((word, wordIdx) => {
                      if (word.includes('PMID:')) {
                        return <strong key={wordIdx} className="text-cyan-400">{word} </strong>;
                      }
                      if (word.startsWith('http://') || word.startsWith('https://')) {
                        return (
                          <a key={wordIdx} href={word} target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline inline-flex items-center space-x-0.5">
                            <span>Link</span>
                            <ExternalLink className="w-3 h-3 inline" />
                          </a>
                        );
                      }
                      return word + ' ';
                    })}
                  </p>
                );
              })}
            </div>
            
            {/* Treatment Quick Actions List */}
            <div className="bg-slate-950/80 border border-slate-850 rounded-xl p-4 mt-6">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Extracted Support Actions</h4>
              <div className="space-y-2.5">
                {(treatment || []).map((t, idx) => (
                  <div key={idx} className="flex items-start space-x-2 text-xs">
                    <CheckCircle className="w-4 h-4 text-indigo-500 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-300">{t}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Publish Prescription to Patient Portal */}
            {!patientMode && onPublishPrescription && (
              <div className="bg-indigo-950/20 border border-indigo-900/40 rounded-xl p-5 mt-6 relative overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-4 sm:space-y-0">
                  <div>
                    <h4 className="text-sm font-bold text-indigo-300">Publish Prescription to Patient Portal</h4>
                    <p className="text-xs text-slate-400 mt-1 max-w-lg leading-relaxed">
                      Saves this diagnostic report and medicine recommendation so the patient can access it via their portal using their name.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const name = prompt("Enter Patient Name (e.g., Surendhar):", defaultPatientName || "");
                      if (name && name.trim()) {
                        const email = prompt("Enter Patient Email Address (e.g., surendhar@example.com):", defaultPatientEmail || "");
                        if (!email || !email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
                          alert("A valid email address is required to publish.");
                          return;
                        }
                        
                        onPublishPrescription(
                          name.trim(),
                          email.trim().toLowerCase(),
                          results.age || 35,
                          results.gender || 'Male',
                          results
                        );
                        alert(`Prescription for ${name.trim()} (${email.trim().toLowerCase()}) successfully published!`);
                      }
                    }}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2.5 px-5 rounded-lg shadow-md hover:shadow-indigo-500/20 transition cursor-pointer"
                  >
                    Publish Prescription
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SHAP TAB */}
        {activeTab === 'shap' && (
          <div className="space-y-6">
            <div className="flex items-center space-x-2 border-l-2 border-indigo-500 pl-3">
              <Info className="w-5 h-5 text-indigo-400" />
              <div>
                <h4 className="text-sm font-bold text-slate-200">SHAP Feature Contributions</h4>
                <p className="text-xs text-slate-400">Calculates how each clinical input feature pushed the model's likelihood for <strong>{shap?.disease}</strong></p>
              </div>
            </div>

            <div className="flex justify-between items-center bg-slate-950/50 rounded-xl px-4 py-2 border border-slate-850 text-[10px]">
              <div className="flex items-center space-x-1.5 text-amber-400">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Pushes risk up (Positive contribution)</span>
              </div>
              <div className="flex items-center space-x-1.5 text-emerald-400">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Protective/Pushes risk down (Negative contribution)</span>
              </div>
            </div>

            {/* Horizontal Bar Chart */}
            <div className="space-y-3.5">
              {shap && Object.entries(shap.contributions)
                .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
                .map(([feature, val]) => {
                  const maxVal = Math.max(...Object.values(shap.contributions).map(Math.abs));
                  const percentage = maxVal > 0 ? (Math.abs(val) / maxVal) * 100 : 0;
                  const isPositive = val >= 0;
                  
                  return (
                    <div key={feature} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">{feature.replace('_', ' ')}</span>
                        <span className={isPositive ? 'text-amber-400' : 'text-emerald-400'}>
                          {isPositive ? '+' : ''}{val.toFixed(4)}
                        </span>
                      </div>
                      
                      <div className="flex items-center h-5 w-full relative">
                        <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-slate-800 z-10"></div>
                        <div className="w-full flex">
                          <div className="w-1/2 h-3 flex justify-end pr-[1px]">
                            {!isPositive && (
                              <div 
                                className="h-full rounded-l bg-emerald-500/30 border-l border-t border-b border-emerald-400 transition-all duration-1000"
                                style={{ width: `${percentage}%` }}
                              ></div>
                            )}
                          </div>
                          <div className="w-1/2 h-3 flex justify-start pl-[1px]">
                            {isPositive && (
                              <div 
                                className="h-full rounded-r bg-amber-500/30 border-r border-t border-b border-amber-400 transition-all duration-1000"
                                style={{ width: `${percentage}%` }}
                              ></div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
            
            <p className="text-[10px] text-slate-500 italic mt-4 text-right">
              *Base value (model intercept) for class: {shap?.base_value?.toFixed(4) || 'N/A'}
            </p>
          </div>
        )}

        {/* MEDICINES TAB (MYHEALTHBOX API) */}
        {activeTab === 'medicines' && (
          <div className="space-y-5">
            <div className="flex items-center space-x-2 border-l-2 border-purple-500 pl-3">
              <Pill className="w-5 h-5 text-purple-400" />
              <div>
                <h4 className="text-sm font-bold text-slate-200">Suggested Healthcare Products & Stockists</h4>
                <p className="text-xs text-slate-400">Medicine recommendations and pharmacy locations in India (via MyHealthbox API)</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4 items-start">
              {/* Left Column: Suggested Medicines */}
              <div className="space-y-4 max-h-[550px] overflow-y-auto pr-2 custom-scrollbar">
                {medicine_products && medicine_products.map((prod, idx) => {
                  const isLoaded = !!selectedProductDocs[prod.nman_code];
                  const isLoading = !!loadingDocs[prod.nman_code];
                  const isSelectedForMap = activeMedicineIndex === idx;
                  
                  return (
                    <div 
                      key={prod.nman_code || idx} 
                      onClick={() => setActiveMedicineIndex(idx)}
                      className={`bg-slate-950/60 border rounded-xl p-4 transition-all duration-300 hover:scale-[1.01] hover:border-slate-700 cursor-pointer flex flex-col justify-between ${
                        isSelectedForMap 
                          ? 'border-indigo-500 shadow-md shadow-indigo-500/10 bg-slate-900/30 animate-pulseGlow' 
                          : 'border-slate-850 hover:border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                              <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wide">{prod.name}</h5>
                              {isSelectedForMap && (
                                <span className="text-[8px] bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-1.5 py-0.5 rounded-full font-bold uppercase">
                                  Selected Map View
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 mt-1">
                              Agency: <span className="text-slate-400 font-semibold">{prod.agency}</span> | Country: <span className="text-slate-400 font-semibold">{prod.country}</span>
                            </p>
                            <p className="text-[9px] font-mono text-purple-450 mt-0.5">Code: {prod.nman_code}</p>
                          </div>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFetchDocuments(prod.nman_code);
                            }}
                            disabled={isLoading}
                            className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border flex items-center space-x-1 transition flex-shrink-0 ${
                              isLoaded 
                                ? 'bg-purple-950/40 text-purple-400 border-purple-800'
                                : 'bg-slate-900 border-slate-800 text-slate-350 hover:bg-slate-800 hover:border-slate-700'
                            }`}
                          >
                            {isLoading ? (
                              <Loader className="w-3 h-3 animate-spin" />
                            ) : (
                              <FileSpreadsheet className="w-3 h-3" />
                            )}
                            <span>{isLoaded ? 'Hide Leaflets' : 'Retrieve Leaflets'}</span>
                          </button>
                        </div>

                        {/* Stocking Locations & Alternatives */}
                        <div className="mt-3.5 border-t border-slate-900/80 pt-3 space-y-2.5">
                          <div>
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block mb-1">📍 Local Stockists:</span>
                            <div className="flex flex-wrap gap-1.5">
                              {prod.locations && prod.locations.map((loc, lIdx) => (
                                <span key={lIdx} className="text-[10px] bg-slate-900 border border-slate-850/80 text-slate-350 px-2.5 py-0.5 rounded-md font-medium">
                                  {loc}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block mb-1">🔄 Alternative Brands (India):</span>
                            <div className="flex flex-wrap gap-1.5">
                              {prod.alternatives && prod.alternatives.map((alt, aIdx) => (
                                <span key={aIdx} className="text-[10px] bg-indigo-950/20 border border-indigo-900/40 text-indigo-300 px-2.5 py-0.5 rounded-md font-medium">
                                  {alt}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Loaded documents submenu */}
                      {isLoaded && (
                        <div className="mt-3 border-t border-slate-900 pt-3 space-y-2 animate-fadeIn" onClick={(e) => e.stopPropagation()}>
                          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Available Patient Leaflets (PIL / SmPC)</span>
                          {selectedProductDocs[prod.nman_code].length > 0 ? (
                            selectedProductDocs[prod.nman_code].map((doc, docIdx) => (
                              <a
                                key={docIdx}
                                href={doc.url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex justify-between items-center bg-slate-900/40 hover:bg-slate-900 border border-slate-900 rounded-lg p-2 text-xs transition"
                              >
                                <span className="text-slate-350 text-[11px] font-medium pr-10">{doc.title}</span>
                                <div className="flex items-center space-x-2 flex-shrink-0">
                                  <span className="text-[9px] bg-indigo-950 text-indigo-400 px-1.5 py-0.5 rounded font-bold uppercase">{doc.type}</span>
                                  <ExternalLink className="w-3 h-3 text-slate-500" />
                                </div>
                              </a>
                            ))
                          ) : (
                            <p className="text-[10px] text-slate-500 italic">No leaflets registered for this product.</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Right Column: India Map Display */}
              <div className="flex flex-col h-full min-h-[420px] bg-slate-950/40 border border-slate-850 rounded-xl overflow-hidden relative">
                <div className="bg-slate-900/60 px-4 py-2.5 border-b border-slate-850 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
                    <span className="font-bold text-slate-300">📍 Stockist Distribution Map (India)</span>
                  </div>
                  <span className="text-indigo-400 font-bold bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-900/45">
                    {medicine_products && medicine_products[activeMedicineIndex]?.name ? medicine_products[activeMedicineIndex].name.split(' (')[0] : 'Active'}
                  </span>
                </div>
                
                {/* Map container */}
                <div 
                  id="leaflet-india-map" 
                  className="flex-1 w-full z-0 bg-[#070b13]"
                  style={{ minHeight: '380px', height: '100%' }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {/* EVIDENCE TAB */}
        {activeTab === 'evidence' && (
          <div className="space-y-5">
            <div className="flex items-center space-x-2 border-l-2 border-cyan-500 pl-3">
              <BookOpen className="w-5 h-5 text-cyan-400" />
              <div>
                <h4 className="text-sm font-bold text-slate-200">Retrieved NIH PubMed Literature</h4>
                <p className="text-xs text-slate-400">Verifiable publications embedded and ranked using dynamic FAISS vector search</p>
              </div>
            </div>

            <div className="space-y-4 mt-4">
              {evidence && evidence.map((doc, idx) => (
                <div key={doc.pmid || idx} className="bg-slate-950/60 border border-slate-850 hover:border-slate-800 rounded-xl p-4 transition relative overflow-hidden group">
                  <div className="absolute top-0 right-0 px-3 py-1 bg-cyan-950 text-cyan-400 border-l border-b border-cyan-800 text-[10px] font-bold rounded-bl-lg">
                    Relevance: {(doc.similarity * 100).toFixed(0)}%
                  </div>

                  <h5 className="text-xs font-bold text-slate-200 pr-20 leading-snug group-hover:text-cyan-400 transition">{doc.title}</h5>
                  
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 mt-2 font-medium">
                    <span className="text-slate-400">{doc.source}</span>
                    <span>•</span>
                    <span>{doc.pubdate}</span>
                    <span>•</span>
                    <span className="text-indigo-400 font-semibold">PMID: {doc.pmid}</span>
                  </div>

                  <p className="text-xs text-slate-400 mt-2.5 leading-relaxed bg-slate-900/30 p-2.5 rounded-lg border border-slate-900/50">
                    {doc.summary}
                  </p>

                  <div className="mt-3 flex justify-end">
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 border border-cyan-500/30 px-2.5 py-1 rounded-md hover:bg-cyan-500/10 transition"
                    >
                      <span>PubMed Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
