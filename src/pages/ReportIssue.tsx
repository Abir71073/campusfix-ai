import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, MapPin, Search, XCircle, Info } from 'lucide-react';
import { cn } from '../lib/utils';
import { BlueprintMap } from '../components/BlueprintMap';
import { motion, AnimatePresence } from 'motion/react';

export function ReportIssue() {
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [rejectionError, setRejectionError] = useState<string | null>(null);
  
  const { token } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRejectionError(null);
    if (!location) {
      alert("Please select a room from the blueprint map.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ description, location }),
      });
      
      const data = await res.json();
      if (res.ok) {
        setAnalysisResult(data);
      } else if (data.isInvalid) {
        setRejectionError(data.error);
      } else {
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (analysisResult) {
    const isMerged = analysisResult.complaint.status === 'MERGED';
    
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto space-y-6"
      >
        <div className="bg-zinc-950/80 backdrop-blur-md rounded-2xl shadow-sm border border-pink-500/20 p-8">
          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-4xl font-display gta-gradient uppercase tracking-wide text-white mb-2">Report Successfully Analyzed</h2>
          <p className="text-zinc-400 mb-8">Our AI has processed your infrastructure report.</p>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-black rounded-xl p-5 border border-cyan-500/20 mb-6 space-y-4"
          >
            <h3 className="text-sm font-display text-xl uppercase tracking-wider text-white">AI Extraction Results</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-zinc-500">Category:</span> <span className="font-medium text-white">{analysisResult.analysis.category}</span></div>
              <div><span className="text-zinc-500">Object:</span> <span className="font-medium text-white">{analysisResult.analysis.object}</span></div>
              <div><span className="text-zinc-500">Severity:</span> <span className={cn("font-medium", analysisResult.analysis.severity === 'CRITICAL' ? 'text-red-600' : 'text-white')}>{analysisResult.analysis.severity}</span></div>
              <div><span className="text-zinc-500">Safety Risk:</span> <span className={cn("font-medium", analysisResult.analysis.safetyRisk === 'CRITICAL' || analysisResult.analysis.safetyRisk === 'HIGH' ? 'text-orange-600' : 'text-white')}>{analysisResult.analysis.safetyRisk}</span></div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {isMerged ? (
              <div className="bg-pink-500/10 border border-pink-500/30 rounded-xl p-5 mb-8">
                <div className="flex items-start gap-3">
                  <Search className="w-5 h-5 text-pink-400 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-pink-200">Duplicate Detected & Merged</h4>
                    <p className="text-sm text-pink-300 mt-1">
                      We found an existing incident ({analysisResult.incidentId}) for this exact problem. Your report has been attached to it to help prioritize the fix.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-5 mb-8">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-cyan-400 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-cyan-200">New Incident Created</h4>
                    <p className="text-sm text-cyan-300 mt-1">
                      A new incident ({analysisResult.incidentId}) has been logged for the maintenance team.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex gap-3"
          >
            <button 
              onClick={() => navigate('/student')}
              className="flex-1 bg-zinc-950/80 backdrop-blur-md border border-pink-500/20 text-zinc-300 px-4 py-2.5 rounded-lg font-medium hover:bg-black transition-colors"
            >
              Back to Dashboard
            </button>
            <button 
              onClick={() => navigate(`/incidents/${analysisResult.incidentId}`)}
              className="flex-1 bg-gradient-to-r from-pink-500 via-purple-500 to-orange-500 text-white px-4 py-2.5 rounded-lg font-medium hover:from-pink-600 hover:to-orange-600 transition-all shadow-[0_0_20px_rgba(236,72,153,0.3)] hover:shadow-[0_0_30px_rgba(236,72,153,0.5)]"
            >
              View Incident Details
            </button>
          </motion.div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      <div>
        <h1 className="text-4xl font-display gta-gradient uppercase tracking-wide text-white">Report an Issue</h1>
        <p className="text-sm text-zinc-500">Describe the problem naturally and pinpoint its location. Our AI will categorize and prioritize it.</p>
      </div>

      <div className="bg-zinc-950/80 backdrop-blur-md rounded-2xl shadow-sm border border-pink-500/20 p-6 md:p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          
          <div className="space-y-3">
            <label className="block text-sm font-medium text-zinc-300">Select Room Location <span className="text-pink-500">*</span></label>
            <p className="text-xs text-zinc-500 mb-3">Click on a room from the blueprint to mark the incident location.</p>
            <div className="h-[400px] rounded-xl overflow-hidden border border-cyan-500/30 transition-shadow hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]">
              <BlueprintMap 
                mode="select"
                selectedRoom={location}
                onSelectRoom={setLocation}
              />
            </div>
            <AnimatePresence>
              {location && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-sm text-pink-400 flex items-center gap-2 mt-2 font-medium"
                >
                  <MapPin className="w-4 h-4" /> Selected Room: {location}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">Problem Description <span className="text-pink-500">*</span></label>
            <p className="text-xs text-zinc-500 mb-3">Just type naturally as if you were talking to someone. The AI understands multiple languages.</p>
            <textarea
              maxLength={2000}
              rows={5}
              placeholder="e.g. The ceiling fan in room 304 has been making a strange grinding noise since yesterday..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              className={cn(
                "w-full p-4 bg-black border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent resize-none transition-all duration-300",
                rejectionError ? "border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]" : "border-pink-500/20"
              )}
              required
            />
            
            <AnimatePresence>
              {rejectionError && (
                <motion.div 
                  initial={{ opacity: 0, y: -10, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -10, height: 0 }}
                  className="mt-3 bg-red-950/40 border border-red-500/50 rounded-xl p-4 flex gap-3 overflow-hidden"
                >
                  <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-red-300">Invalid Report / Reporte Inválido</h4>
                    <p className="text-sm text-red-200 mt-1">{rejectionError}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="bg-pink-500/10 border border-pink-500/30 rounded-xl p-4 flex gap-3">
            <Info className="w-5 h-5 text-pink-400 shrink-0 mt-0.5" />
            <p className="text-sm text-pink-300 leading-relaxed">
              <strong>Smart Multilingual AI:</strong> Your report is processed by CampusFix AI to evaluate validity and automatically determine severity. Non-maintenance queries will be rejected.
            </p>
          </div>

          <div className="pt-4 border-t border-cyan-500/20 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/student')}
              className="px-5 py-2.5 text-sm font-medium text-zinc-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <motion.button
              whileHover={location ? { scale: 1.02 } : {}}
              whileTap={location ? { scale: 0.98 } : {}}
              type="submit"
              disabled={isSubmitting || !location}
              className={cn(
                "bg-gradient-to-r text-white px-6 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2",
                !location 
                  ? "from-zinc-700 to-zinc-800 opacity-50 cursor-not-allowed" 
                  : "from-pink-500 via-purple-500 to-orange-500 shadow-[0_0_15px_rgba(236,72,153,0.3)] focus:ring-4 focus:ring-pink-500/30"
              )}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                'Submit for Analysis'
              )}
            </motion.button>
          </div>
        </form>
      </div>
    </motion.div>
  );
}
