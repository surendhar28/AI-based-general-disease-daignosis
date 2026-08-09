import React, { useEffect, useState } from 'react';
import { ShieldCheck, BarChart3, ListFilter, Activity, RefreshCw } from 'lucide-react';

export default function EvaluationPanel() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedChart, setSelectedChart] = useState({
    id: 'comparison',
    label: 'Model Comparison',
    src: '/graphs/model_comparison.png',
    desc: 'Comparison of accuracy, precision, recall, and F1 score between the tuned XGBoost and baseline Logistic Regression models.'
  });

  const fetchMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://127.0.0.1:8000/evaluation');
      if (!response.ok) {
        throw new Error('Failed to retrieve model metrics. Ensure the backend is active.');
      }
      const data = await response.json();
      setMetrics(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 backdrop-blur-md flex flex-col items-center justify-center min-h-[300px]">
        <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin mb-3" />
        <p className="text-sm text-slate-400">Fetching clinical model evaluations...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 backdrop-blur-md text-center min-h-[300px] flex flex-col items-center justify-center">
        <div className="p-3 bg-red-950/40 rounded-full border border-red-900/50 text-red-400 mb-3">
          <Activity className="w-8 h-8 animate-bounce" />
        </div>
        <h4 className="text-base font-bold text-slate-200">Unable to load evaluations</h4>
        <p className="text-xs text-slate-400 max-w-sm mt-1">{error}</p>
        <button
          onClick={fetchMetrics}
          className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-slate-100 rounded-lg text-xs font-bold transition"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const { xgboost, logistic_regression, diseases, features } = metrics;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-emerald-500 to-indigo-500"></div>
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100 font-sans">Model Evaluation Analytics</h2>
            <p className="text-xs text-slate-400">Performance comparisons between XGBoost and baseline Logistic Regression models</p>
          </div>
        </div>
      </div>

      {/* Grid Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* XGBoost Performance */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md relative overflow-hidden">
          <div className="flex justify-between items-center border-b border-slate-850 pb-3 mb-4">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">Primary Model</span>
            <span className="text-sm font-extrabold text-slate-100 bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 rounded-md">XGBoost Classifier</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {Object.entries(xgboost).map(([metric, val]) => (
              <div key={metric} className="bg-slate-950/40 border border-slate-900 p-3.5 rounded-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{metric.replace('_', ' ')}</span>
                <p className="text-2xl font-black text-slate-200 mt-1">{(val * 100).toFixed(1)}%</p>
              </div>
            ))}
          </div>
        </div>

        {/* Logistic Regression Performance */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md relative overflow-hidden">
          <div className="flex justify-between items-center border-b border-slate-850 pb-3 mb-4">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Baseline Model</span>
            <span className="text-sm font-extrabold text-slate-400 bg-slate-800/40 border border-slate-700/50 px-2 py-0.5 rounded-md">Logistic Regression</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {Object.entries(logistic_regression).map(([metric, val]) => (
              <div key={metric} className="bg-slate-950/40 border border-slate-900 p-3.5 rounded-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{metric.replace('_', ' ')}</span>
                <p className="text-2xl font-black text-slate-400 mt-1">{(val * 100).toFixed(1)}%</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Comparison Data Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-widest mb-4 flex items-center space-x-1.5">
          <BarChart3 className="w-4 h-4 text-indigo-400" />
          <span>Side-by-Side Validation Metrics</span>
        </h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-bold uppercase tracking-widest text-slate-400">
                <th className="pb-3 pr-4">Metrics Category</th>
                <th className="pb-3 text-center">XGBoost (Classifier)</th>
                <th className="pb-3 text-center">Logistic Regression (Baseline)</th>
                <th className="pb-3 text-center">Delta difference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-xs">
              {['accuracy', 'precision', 'recall', 'f1_score'].map((metric) => {
                const xgbVal = xgboost[metric];
                const lrVal = logistic_regression[metric];
                const delta = xgbVal - lrVal;
                const isPositive = delta >= 0;
                
                return (
                  <tr key={metric} className="hover:bg-slate-850/20 transition">
                    <td className="py-3 font-semibold uppercase tracking-wider text-slate-350">{metric.replace('_', ' ')}</td>
                    <td className="py-3 font-mono font-bold text-center text-indigo-400">{(xgbVal * 100).toFixed(2)}%</td>
                    <td className="py-3 font-mono text-center text-slate-400">{(lrVal * 100).toFixed(2)}%</td>
                    <td className={`py-3 font-mono font-bold text-center ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                      {isPositive ? '+' : ''}{(delta * 100).toFixed(2)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Diagnostic Graphs */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-widest mb-4 flex items-center space-x-1.5">
          <BarChart3 className="w-4 h-4 text-indigo-400" />
          <span>Visual Diagnostic Charts</span>
        </h3>
        
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'comparison', label: 'Model Comparison', src: '/graphs/model_comparison.png', desc: 'Comparison of accuracy, precision, recall, and F1 score between the tuned XGBoost and baseline Logistic Regression models.' },
            { id: 'importance', label: 'Feature Importance', src: '/graphs/feature_importance.png', desc: 'Relative weight and predictive contribution score of demographic factors and symptoms within the XGBoost model.' },
            { id: 'confusion', label: 'Confusion Matrix', src: '/graphs/confusion_matrix.png', desc: 'Heatmap displaying actual vs. predicted classifications across all 12 target medical conditions.' },
            { id: 'roc', label: 'ROC Curves', src: '/graphs/roc_curves.png', desc: 'One-vs-Rest Receiver Operating Characteristic curves and Area Under Curve (AUC) metrics for each target class.' }
          ].map((chart) => (
            <button
              key={chart.id}
              onClick={() => setSelectedChart(chart)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                selectedChart.id === chart.id
                  ? 'bg-indigo-600 border-indigo-500 text-slate-100 shadow-md shadow-indigo-600/20'
                  : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              {chart.label}
            </button>
          ))}
        </div>

        <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-4 flex flex-col items-center">
          <p className="text-xs text-slate-400 text-center mb-4 max-w-2xl">{selectedChart.desc}</p>
          <div className="w-full max-w-3xl overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40 p-2">
            <img 
              src={selectedChart.src} 
              alt={selectedChart.label} 
              className="w-full h-auto rounded-lg shadow-2xl transition-all duration-300 hover:scale-[1.01]"
              onError={(e) => {
                e.target.onerror = null;
                e.target.parentNode.innerHTML = `<div class="flex flex-col items-center justify-center py-16 text-slate-500 text-xs">
                  <span class="animate-pulse text-indigo-400/50 mb-2">Loading visual chart...</span>
                </div>`;
              }}
            />
          </div>
        </div>
      </div>

      {/* Features & Targets Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Trained Inputs */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-3 flex items-center space-x-1.5">
            <ListFilter className="w-4 h-4 text-cyan-400" />
            <span>Trained Input Features ({features.length})</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {features.map((feat) => (
              <span key={feat} className="text-[10px] font-semibold bg-slate-950/80 border border-slate-850 text-slate-300 px-3 py-1.5 rounded-lg">
                {feat.replace('_', ' ')}
              </span>
            ))}
          </div>
        </div>

        {/* Target Classes */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-3 flex items-center space-x-1.5">
            <Activity className="w-4 h-4 text-pink-400" />
            <span>Target Disease Classes ({diseases.length})</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {diseases.map((dis) => (
              <span key={dis} className="text-[10px] font-semibold bg-slate-950/80 border border-slate-850 text-slate-400 px-2.5 py-1.5 rounded-lg">
                {dis}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
