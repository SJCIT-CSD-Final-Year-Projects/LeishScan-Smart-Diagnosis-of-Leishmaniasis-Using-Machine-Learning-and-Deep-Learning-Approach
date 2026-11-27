import { motion } from 'framer-motion';
import { Upload, ScanSearch, Cpu, BarChart3, ArrowRight, Cog } from 'lucide-react';

const steps = [
  {
    icon: Upload,
    title: 'Upload',
    description: 'Healthcare worker uploads a microscopic image via the web interface.',
    color: 'bg-primary/10 text-primary',
  },
  {
    icon: ScanSearch,
    title: 'Preprocess',
    description: 'Image is resized, normalised, and feature vectors are extracted.',
    color: 'bg-accent/10 text-accent',
  },
  {
    icon: Cpu,
    title: 'Model Inference',
    description: 'Hybrid CNN+SVM model (ResNet-18 + handcrafted features) classifies the image.',
    color: 'bg-warning/10 text-warning',
  },
  {
    icon: BarChart3,
    title: 'Result',
    description: 'Prediction and confidence score are displayed in under 3 seconds.',
    color: 'bg-safe/10 text-safe',
  },
];

const modelAccuracy = [
  { model: 'Hybrid CNN+SVM', accuracy: '95.90%', f1: '0.958', highlight: true, status: 'Production' },
  { model: 'CNN (ResNet-18) + SVM', accuracy: '92.49%', f1: '0.921', highlight: false, status: 'Underfitting' },
  { model: 'Handcrafted + SVM', accuracy: '92.11%', f1: '0.919', highlight: false, status: 'Trained' },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 md:py-24">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-light text-xs font-semibold uppercase tracking-wider mb-4">
            <Cog className="w-3.5 h-3.5" />
            Methodology
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
            How It Works
          </h2>
          <p className="text-white/70 text-base max-w-2xl mx-auto">
            Our transparent analysis pipeline ensures healthcare workers understand exactly what happens
            to their images — building trust in every prediction.
          </p>
        </motion.div>

        {/* Step flow */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-0 mb-16"
        >
          {steps.map((step, i) => (
            <div key={i} className="flex items-start md:items-center">
              <div className="flex flex-col items-center text-center flex-1">
                {/* Number + Icon */}
                <div className="relative mb-4">
                  <div className={`w-16 h-16 rounded-2xl ${step.color} flex items-center justify-center`}>
                    <step.icon className="w-7 h-7" />
                  </div>
                  <span className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shadow-sm">
                    {i + 1}
                  </span>
                </div>
                {/* Title + description */}
                <h3 className="text-base font-semibold text-white mb-1.5">{step.title}</h3>
                <p className="text-sm text-white/60 leading-relaxed max-w-[200px]">
                  {step.description}
                </p>
              </div>
              {/* Arrow connector */}
              {i < steps.length - 1 && (
                <div className="hidden md:flex items-center justify-center px-2 pt-0 -mt-12">
                  <ArrowRight className="w-5 h-5 text-white/30" />
                </div>
              )}
            </div>
          ))}
        </motion.div>

        {/* Model accuracy table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="max-w-2xl mx-auto"
        >
          <h3 className="text-lg font-semibold text-white mb-4 text-center">
            Model Performance Comparison
          </h3>
          <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/15 overflow-hidden shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-3 px-5 font-semibold text-white/90">Model</th>
                    <th className="text-center py-3 px-5 font-semibold text-white/90">Accuracy</th>
                    <th className="text-center py-3 px-5 font-semibold text-white/90">F1-Score</th>
                    <th className="text-center py-3 px-5 font-semibold text-white/90">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {modelAccuracy.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-b border-white/10 last:border-0 ${
                        row.highlight ? 'bg-primary/[0.03]' : ''
                      }`}
                    >
                      <td className="py-3 px-5 font-medium text-white">
                        {row.model}
                        {row.highlight && (
                          <span className="ml-2 text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-semibold uppercase">
                            Best
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-center font-mono font-medium text-primary">
                        {row.accuracy}
                      </td>
                      <td className="py-3 px-5 text-center font-mono text-white/60">
                        {row.f1}
                      </td>
                      <td className="py-3 px-5 text-center">
                        <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                          row.status === 'Underfitting' ? 'text-warning' : 'text-safe'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            row.status === 'Underfitting' ? 'bg-warning' : 'bg-safe'
                          }`} />
                          {row.status || 'Trained'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs text-white/50 text-center mt-3">
            5-fold cross-validation accuracy. Trained with 5× data augmentation (1,410 samples). Model version: v3.0.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
