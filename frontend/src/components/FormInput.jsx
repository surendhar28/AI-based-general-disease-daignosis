import React, { useState } from 'react';
import { Activity, UserPlus, FileText } from 'lucide-react';

const SYMPTOMS_LIST = [
  { id: 'fever', label: 'Fever' },
  { id: 'cough', label: 'Cough' },
  { id: 'chest pain', label: 'Chest Pain' },
  { id: 'headache', label: 'Headache' },
  { id: 'fatigue', label: 'Fatigue' }
];

export default function FormInput({ onSubmit, loading, prefilledAge = '', prefilledGender = 'Male' }) {
  const [age, setAge] = useState(prefilledAge);
  const [gender, setGender] = useState(prefilledGender);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [medicalHistory, setMedicalHistory] = useState('');
  const [errors, setErrors] = useState({});

  React.useEffect(() => {
    setAge(prefilledAge);
    setGender(prefilledGender);
  }, [prefilledAge, prefilledGender]);

  const handleSymptomChange = (symptomLabel) => {
    if (selectedSymptoms.includes(symptomLabel)) {
      setSelectedSymptoms(selectedSymptoms.filter((s) => s !== symptomLabel));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptomLabel]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!age) {
      newErrors.age = 'Age is required';
    } else if (isNaN(age) || parseInt(age) < 1 || parseInt(age) > 120) {
      newErrors.age = 'Please enter a valid age (1-120)';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    onSubmit({
      age: parseInt(age),
      gender,
      symptoms: selectedSymptoms,
      medical_history: medicalHistory
    });
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-2xl relative overflow-hidden">
      {/* Decorative top border */}
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-cyan-500 to-indigo-500"></div>

      <div className="flex items-center space-x-3 mb-6">
        <div className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-400">
          <UserPlus className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-100">Patient Intake Profile</h2>
          <p className="text-xs text-slate-400">Enter clinical symptoms and demographic metrics</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Demographics Row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Age
            </label>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="e.g. 45"
              disabled={loading}
              className={`w-full bg-slate-950/80 border ${
                errors.age ? 'border-red-500/60 focus:ring-red-500' : 'border-slate-800 focus:ring-indigo-500'
              } focus:border-indigo-500 text-slate-100 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-opacity-20 transition`}
            />
            {errors.age && (
              <p className="text-red-400 text-xs mt-1.5 font-medium">{errors.age}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Gender
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              disabled={loading}
              className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-20 text-slate-100 rounded-xl px-3 py-2.5 outline-none transition"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        {/* Symptoms Checkbox */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
            Active Symptoms
          </label>
          <div className="space-y-2.5">
            {SYMPTOMS_LIST.map((sym) => {
              const isChecked = selectedSymptoms.includes(sym.label);
              return (
                <label
                  key={sym.id}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    isChecked
                      ? 'bg-indigo-500/10 border-indigo-500/50 text-slate-100'
                      : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                  } cursor-pointer transition select-none`}
                >
                  <span className="text-sm font-medium">{sym.label}</span>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleSymptomChange(sym.label)}
                    disabled={loading}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 focus:ring-opacity-20 border-slate-700 bg-slate-950"
                  />
                </label>
              );
            })}
          </div>
        </div>

        {/* Medical History */}
        <div>
          <label className="flex items-center space-x-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            <FileText className="w-3.5 h-3.5" />
            <span>Medical History (Optional)</span>
          </label>
          <textarea
            value={medicalHistory}
            onChange={(e) => setMedicalHistory(e.target.value)}
            placeholder="Describe any chronic conditions, previous surgeries, or concurrent medications (e.g. Hypertension, smoker, on aspirin)"
            rows={3}
            disabled={loading}
            className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-20 text-slate-100 rounded-xl p-3 outline-none text-sm placeholder-slate-600 transition"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 px-4 rounded-xl font-bold flex items-center justify-center space-x-2 transition ${
            loading
              ? 'bg-indigo-600/50 text-indigo-300 cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 active:translate-y-[1px]'
          }`}
        >
          {loading ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-3 h-5 w-5 text-indigo-300"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              <span>Analyzing Profiles...</span>
            </>
          ) : (
            <>
              <Activity className="w-5 h-5 animate-pulse" />
              <span>Evaluate Symptoms</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
