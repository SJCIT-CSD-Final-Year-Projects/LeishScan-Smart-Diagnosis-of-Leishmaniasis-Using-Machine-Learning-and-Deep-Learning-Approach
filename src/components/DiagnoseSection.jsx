import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Stethoscope, User, Calendar } from 'lucide-react';
import UploadZone from './UploadZone';
import ResultCard from './ResultCard';
import { usePrediction } from '../hooks/usePrediction';

export default function DiagnoseSection() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const { status, result, error, predict, reset, isLoading } = usePrediction();

  const handleFileSelect = useCallback((file) => {
    setSelectedFile(file);
  }, []);

  const handleAnalyse = async () => {
    if (!selectedFile) return;
    try {
      await predict(selectedFile, patientName.trim(), patientAge.trim());
    } catch {
      // Error handled by hook
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPatientName('');
    setPatientAge('');
    reset();
  };

  return (
    <section id="predict" className="py-20 md:py-24">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-light text-xs font-semibold uppercase tracking-wider mb-4">
            <Stethoscope className="w-3.5 h-3.5" />
            Diagnostic Tool
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Run a Diagnosis
          </h2>
          <p className="text-white/70 text-base max-w-lg mx-auto">
            Upload a prepared microscopic image below and receive an automated prediction in seconds.
          </p>
        </motion.div>

        {/* Two-column layout */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8"
        >
          {/* Upload Panel */}
          <div className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-2xl border border-white/20 p-6 md:p-8 shadow-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Upload Image</h3>

            {/* Patient Name Input */}
            <div className="mb-4">
              <label className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5 block">
                Patient Name <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Enter patient name"
                  disabled={isLoading || status === 'success'}
                  className="w-full pl-10 pr-4 py-2.5 text-sm text-white bg-white/5 border border-white/15 rounded-lg outline-none placeholder:text-white/30 focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-50"
                />
              </div>
            </div>

            {/* Patient Age Input */}
            <div className="mb-4">
              <label className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5 block">
                Patient Age <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="number"
                  min="0"
                  max="150"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  placeholder="Enter patient age"
                  disabled={isLoading || status === 'success'}
                  className="w-full pl-10 pr-4 py-2.5 text-sm text-white bg-white/5 border border-white/15 rounded-lg outline-none placeholder:text-white/30 focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            </div>

            <UploadZone
              onFileSelect={handleFileSelect}
              isLoading={isLoading}
              disabled={status === 'success'}
            />
            <button
              onClick={handleAnalyse}
              disabled={!selectedFile || !patientName.trim() || !patientAge.trim() || isLoading || status === 'success'}
              id="analyse-image-btn"
              className={`
                mt-4 w-full flex items-center justify-center gap-2 font-medium py-3 rounded-lg transition-all
                ${!selectedFile || !patientName.trim() || !patientAge.trim() || isLoading || status === 'success'
                  ? 'bg-white/20 text-white/40 cursor-not-allowed'
                  : 'bg-primary hover:bg-primary-dark text-white hover:-translate-y-0.5 hover:shadow-lg'
                }
              `}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-[spin_0.8s_linear_infinite]" />
                  Analysing...
                </>
              ) : (
                <>Analyse Image</>
              )}
            </button>
          </div>

          {/* Result Panel */}
          <div>
            <ResultCard
              status={status}
              result={result}
              error={error}
              onReset={handleReset}
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
