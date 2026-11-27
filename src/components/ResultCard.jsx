import { useRef } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle, CheckCircle2, Clock, FileDown, RotateCcw, Info,
  Cpu, Shield, Stethoscope, Pill, Activity, MapPin, Printer
} from 'lucide-react';
import ConfidenceArc from './ConfidenceArc';
import { formatTimestamp, getConfidenceLabel } from '../utils/formatters';

// Clinical recommendations based on result
const INFECTED_RECOMMENDATIONS = [
  'Consult a dermatologist or infectious disease specialist immediately.',
  'Perform confirmatory laboratory tests (PCR, culture, or smear microscopy).',
  'Consider tissue biopsy from lesion border for histopathological examination.',
  'Assess for mucocutaneous or visceral involvement if systemic symptoms are present.',
  'Begin treatment once confirmed by a specialist (e.g., Miltefosine, Amphotericin B).',
  'Monitor for secondary bacterial infections at lesion sites.',
  'Schedule follow-up appointment within 2 weeks of treatment initiation.',
];

const UNINFECTED_RECOMMENDATIONS = [
  'No signs of Leishmania parasites detected in the sample.',
  'If clinical suspicion remains high, consider repeating the test with a fresh sample.',
  'Evaluate differential diagnoses (fungal infections, tuberculosis, skin cancer).',
  'Monitor the patient for any new lesions or symptom development.',
  'Maintain preventive measures in endemic areas (bed nets, repellents).',
];

// Preventive measures (shown only for infected cases)
const INFECTED_PREVENTIVE_MEASURES = [
  'Use insecticide-treated bed nets (ITNs) during sleep, especially in endemic regions.',
  'Apply DEET-based or Picaridin insect repellent on exposed skin during dusk and dawn.',
  'Wear long-sleeved clothing and full-length trousers to minimize sandfly bites.',
  'Install fine-mesh screens on windows and doors in living quarters.',
  'Spray residual insecticides (indoor residual spraying — IRS) in and around the home.',
  'Avoid sleeping outdoors or on the ground, particularly in rural or forested areas.',
  'Eliminate sandfly breeding sites — clear organic waste, rubble, and animal burrows near dwellings.',
  'Ensure proper wound hygiene: keep lesions clean, dry, and covered to prevent secondary infections.',
  'Isolate and treat infected domestic animals (especially dogs) that serve as reservoir hosts.',
];

// Prescription guidelines (shown only for infected cases)
const INFECTED_PRESCRIPTIONS = [
  { drug: 'Miltefosine (Impavido)', dosage: '2.5 mg/kg/day orally (max 150 mg/day) for 28 days', notes: 'First-line oral therapy for cutaneous & visceral Leishmaniasis. Contraindicated in pregnancy.' },
  { drug: 'Liposomal Amphotericin B (AmBisome)', dosage: '3–5 mg/kg IV total dose over 3–5 days', notes: 'Gold-standard for visceral Leishmaniasis. Preferred in immunocompromised patients.' },
  { drug: 'Sodium Stibogluconate (Pentostam)', dosage: '20 mg Sb⁵⁺/kg/day IM or IV for 20–28 days', notes: 'Antimonial therapy; monitor cardiac and hepatic function during treatment.' },
  { drug: 'Paromomycin (Aminosidine)', dosage: '15 mg/kg/day IM for 21 days', notes: 'Cost-effective alternative; often used in combination therapy.' },
  { drug: 'Fluconazole', dosage: '200 mg orally once daily for 6 weeks', notes: 'Used for cutaneous Leishmaniasis caused by L. major. Off-label use.' },
];

function generateReportHTML(result, imageFile) {
  const isInfected = result.prediction === 'infected';
  const recommendations = isInfected ? INFECTED_RECOMMENDATIONS : UNINFECTED_RECOMMENDATIONS;
  const date = new Date(result.timestamp || Date.now());
  const reportId = `LSR-${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}-${String(Math.floor(Math.random()*9999)).padStart(4,'0')}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>LeishScan Diagnostic Report — ${reportId}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', sans-serif; color: #1E293B; background: #fff; padding: 40px; max-width: 800px; margin: 0 auto; line-height: 1.6; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1A6B3C; padding-bottom: 20px; margin-bottom: 30px; }
  .logo { font-size: 24px; font-weight: 700; color: #1A6B3C; }
  .logo small { display: block; font-size: 12px; font-weight: 400; color: #64748B; }
  .report-id { text-align: right; font-size: 12px; color: #64748B; }
  .report-id strong { display: block; font-size: 14px; color: #1E293B; }
  .badge { display: inline-block; padding: 8px 24px; border-radius: 8px; font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: white; margin: 20px 0; }
  .badge.infected { background: #DC2626; }
  .badge.uninfected { background: #059669; }
  .section { margin: 24px 0; }
  .section-title { font-size: 16px; font-weight: 700; color: #1A6B3C; border-bottom: 1px solid #E2E8F0; padding-bottom: 8px; margin-bottom: 12px; }
  .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .detail-item { background: #F8FAFC; border-radius: 8px; padding: 12px 16px; }
  .detail-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748B; font-weight: 600; }
  .detail-value { font-size: 16px; font-weight: 600; color: #1E293B; margin-top: 2px; }
  .confidence-bar { height: 12px; background: #E2E8F0; border-radius: 6px; overflow: hidden; margin-top: 8px; }
  .confidence-fill { height: 100%; border-radius: 6px; background: ${isInfected ? '#DC2626' : '#059669'}; width: ${(result.confidence * 100).toFixed(1)}%; }
  ol { padding-left: 20px; }
  ol li { margin: 8px 0; font-size: 14px; color: #334155; }
  .disclaimer { background: #FEF3C7; border: 1px solid #F59E0B33; border-radius: 8px; padding: 16px; margin-top: 30px; font-size: 12px; color: #92400E; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #E2E8F0; text-align: center; font-size: 11px; color: #94A3B8; }
  @media print { body { padding: 20px; } .no-print { display: none; } }
</style>
</head>
<body>
  <div class="header">
    <div class="logo">🔬 LeishScan<small>Automated Leishmaniasis Detection</small></div>
    <div class="report-id"><strong>${reportId}</strong>Diagnostic Report<br>${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
  </div>

  <div class="section">
    <div class="section-title">Diagnosis Result</div>
    <span class="badge ${isInfected ? 'infected' : 'uninfected'}">${isInfected ? '⚠ Infected — Leishmania Detected' : '✓ Uninfected — No Parasites Detected'}</span>
  </div>

  <div class="section">
    <div class="section-title">Analysis Details</div>
    <div class="detail-grid">
      <div class="detail-item">
        <div class="detail-label">Prediction</div>
        <div class="detail-value">${result.prediction.charAt(0).toUpperCase() + result.prediction.slice(1)}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Confidence Score</div>
        <div class="detail-value">${(result.confidence * 100).toFixed(1)}%</div>
        <div class="confidence-bar"><div class="confidence-fill"></div></div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Confidence Level</div>
        <div class="detail-value">${getConfidenceLabel(result.confidence)}</div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Analysis Date & Time</div>
        <div class="detail-value">${date.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">${isInfected ? 'Clinical Recommendations' : 'Follow-Up Guidance'}</div>
    <ol>
      ${recommendations.map(r => `<li>${r}</li>`).join('\n      ')}
    </ol>
  </div>

${isInfected ? `
  <div class="section">
    <div class="section-title" style="color:#B91C1C;">⚕ Preventive Measures</div>
    <ol>
      ${INFECTED_PREVENTIVE_MEASURES.map(m => `<li>${m}</li>`).join('\n      ')}
    </ol>
  </div>

  <div class="section">
    <div class="section-title" style="color:#B91C1C;">💊 Prescription Guidelines</div>
    <p style="font-size:12px;color:#64748B;margin-bottom:12px;">The following medications are commonly prescribed for confirmed Leishmaniasis. Final prescription must be issued by a qualified physician based on species identification, severity, and patient history.</p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <thead>
        <tr style="background:#FEF2F2;">
          <th style="text-align:left;padding:10px 12px;border-bottom:2px solid #FECACA;color:#991B1B;font-weight:700;">Drug</th>
          <th style="text-align:left;padding:10px 12px;border-bottom:2px solid #FECACA;color:#991B1B;font-weight:700;">Dosage</th>
          <th style="text-align:left;padding:10px 12px;border-bottom:2px solid #FECACA;color:#991B1B;font-weight:700;">Notes</th>
        </tr>
      </thead>
      <tbody>
        ${INFECTED_PRESCRIPTIONS.map((p, i) => `
        <tr style="background:${i % 2 === 0 ? '#FFFFFF' : '#FFF5F5'};">
          <td style="padding:10px 12px;border-bottom:1px solid #FEE2E2;font-weight:600;color:#1E293B;">${p.drug}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #FEE2E2;font-family:monospace;font-size:12px;color:#334155;">${p.dosage}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #FEE2E2;color:#64748B;font-size:12px;">${p.notes}</td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>
` : ''}



  <div class="disclaimer">
    <strong>⚠ Medical Disclaimer:</strong> This report is generated by an automated diagnostic tool and is intended for screening purposes only. It does not constitute a definitive medical diagnosis. Results must be confirmed through laboratory testing and clinical evaluation by a qualified healthcare professional. Treatment decisions should not be based solely on this report.
  </div>

  <div class="footer">
    <p>Generated by LeishScan Diagnostic Platform • ${date.toLocaleDateString('en-GB')} ${date.toLocaleTimeString('en-GB')}</p>
    <p>© ${date.getFullYear()} LeishScan — For research and clinical screening use only</p>
  </div>

  <div class="no-print" style="text-align:center; margin-top: 30px;">
    <button onclick="window.print()" style="background:#1A6B3C; color:white; border:none; padding:12px 32px; border-radius:8px; font-size:14px; font-weight:600; cursor:pointer;">🖨 Print Report</button>
  </div>
</body>
</html>`;
}

export default function ResultCard({ status, result, error, onReset }) {
  // Idle state
  if (status === 'idle') {
    return (
      <div className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-2xl border border-white/20 p-8 min-h-[360px] flex flex-col items-center justify-center text-center shadow-lg">
        <div className="p-4 bg-white/5 rounded-2xl mb-4">
          <Cpu className="w-10 h-10 text-white/30" />
        </div>
        <h3 className="text-base font-semibold text-white/50 mb-1">Waiting for Upload</h3>
        <p className="text-sm text-white/40 max-w-[240px]">
          Upload a microscopic image to see the prediction result here.
        </p>
      </div>
    );
  }

  // Loading state
  if (status === 'loading') {
    return (
      <div className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-2xl border border-white/20 p-8 min-h-[360px] flex flex-col items-center justify-center shadow-lg">
        <div className="space-y-6 w-full max-w-[280px]">
          <div className="skeleton h-[160px] w-[160px] mx-auto rounded-full" />
          <div className="skeleton h-8 w-32 mx-auto rounded-full" />
          <div className="space-y-2">
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-3/4 mx-auto" />
          </div>
          <div className="skeleton h-10 w-40 mx-auto rounded-lg" />
        </div>
      </div>
    );
  }

  // Error state
  if (status === 'error') {
    return (
      <div className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-2xl border border-danger/30 p-8 min-h-[360px] flex flex-col items-center justify-center text-center shadow-lg">
        <div className="p-4 bg-danger/10 rounded-2xl mb-4">
          <AlertTriangle className="w-10 h-10 text-danger" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">Analysis Failed</h3>
        <p className="text-sm text-white/60 max-w-[280px] mb-6">{error}</p>
        <button
          onClick={onReset}
          id="result-retry-btn"
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-medium px-5 py-2.5 rounded-lg transition-all hover:-translate-y-0.5"
        >
          <RotateCcw className="w-4 h-4" />
          Try Again
        </button>
      </div>
    );
  }

  // Success state
  if (status === 'success' && result) {
    const isInfected = result.prediction === 'infected';
    const recommendations = isInfected ? INFECTED_RECOMMENDATIONS : UNINFECTED_RECOMMENDATIONS;

    const handleDownloadReport = () => {
      const html = generateReportHTML(result);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      // Cleanup after a delay
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-2xl border border-white/20 p-6 md:p-8 shadow-lg space-y-6"
      >
        {/* Prediction Badge */}
        <div className="flex justify-center">
          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold tracking-[0.08em] uppercase text-white ${
              isInfected ? 'bg-danger' : 'bg-safe'
            }`}
          >
            {isInfected ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {result.prediction}
          </span>
        </div>

        {/* Confidence Arc */}
        <div className="flex justify-center">
          <ConfidenceArc confidence={result.confidence} />
        </div>

        {/* Confidence label */}
        <div className="text-center">
          <p className="text-sm font-medium text-white/70">
            {getConfidenceLabel(result.confidence)}
          </p>
        </div>

        {/* Details */}
        <div className="space-y-2 bg-white/5 rounded-xl p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 text-white/60">
              <Activity className="w-3.5 h-3.5" />
              Confidence Score
            </span>
            <span className="font-mono font-semibold text-white">
              {(result.confidence * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 text-white/60">
              <Clock className="w-3.5 h-3.5" />
              Analysed at
            </span>
            <span className="font-mono text-white">{formatTimestamp(result.timestamp)}</span>
          </div>
        </div>

        {/* Clinical Recommendations */}
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
            {isInfected ? (
              <><Stethoscope className="w-4 h-4 text-danger" /> Clinical Recommendations</>
            ) : (
              <><Shield className="w-4 h-4 text-safe" /> Follow-Up Guidance</>
            )}
          </h4>
          <ul className="space-y-2">
            {recommendations.slice(0, 4).map((rec, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-white/70 leading-relaxed">
                <span className={`mt-0.5 w-4 h-4 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${
                  isInfected ? 'bg-danger/80' : 'bg-safe/80'
                }`}>
                  {i + 1}
                </span>
                {rec}
              </li>
            ))}
          </ul>
        </div>

        {/* Preventive Measures — infected only */}
        {isInfected && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-amber-400" />
              Preventive Measures
            </h4>
            <ul className="space-y-2">
              {INFECTED_PREVENTIVE_MEASURES.slice(0, 5).map((m, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-white/70 leading-relaxed">
                  <span className="mt-0.5 w-4 h-4 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold text-white bg-amber-500/80">
                    {i + 1}
                  </span>
                  {m}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Prescription Guidelines — infected only */}
        {isInfected && (
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Pill className="w-4 h-4 text-rose-400" />
              Prescription Guidelines
            </h4>
            <p className="text-[10px] text-white/40 leading-relaxed -mt-1">
              The following medications are commonly used for confirmed Leishmaniasis.
              Final prescription must be issued by a qualified physician.
            </p>
            <div className="space-y-2">
              {INFECTED_PRESCRIPTIONS.map((rx, i) => (
                <div key={i} className="bg-white/[0.04] border border-white/10 rounded-lg p-3 space-y-1">
                  <p className="text-xs font-semibold text-rose-300">{rx.drug}</p>
                  <p className="text-[11px] text-white/70 font-mono">{rx.dosage}</p>
                  <p className="text-[10px] text-white/45 leading-relaxed">{rx.notes}</p>
                </div>
              ))}
            </div>
          </div>
        )}


        {/* Nearest hospital prompt */}
        <div className="flex items-center gap-2 p-3 bg-primary/5 border border-primary/10 rounded-lg">
          <MapPin className="w-4 h-4 text-primary shrink-0" />
          <p className="text-xs text-white/60">
            <a href="#nearby-hospitals" className="font-semibold text-primary hover:underline">
              Find nearby hospitals
            </a>{' '}
            for consultation and confirmatory testing.
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onReset}
            id="result-new-btn"
            className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-medium py-2.5 rounded-lg transition-all hover:-translate-y-0.5"
          >
            <RotateCcw className="w-4 h-4" />
            New Analysis
          </button>
          <button
            onClick={handleDownloadReport}
            id="result-report-btn"
            className="flex items-center gap-2 px-4 py-2.5 border border-white/20 text-white/60 hover:text-primary-light hover:border-primary-light/30 rounded-lg transition-all"
          >
            <FileDown className="w-4 h-4" />
            Report
          </button>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-2 p-3 bg-warning/5 border border-warning/20 rounded-lg">
          <Info className="w-4 h-4 text-warning mt-0.5 shrink-0" />
          <p className="text-xs text-white/60 leading-relaxed">
            This result is model-generated and should not replace clinical judgement.
            Always consult qualified medical personnel for definitive diagnosis.
          </p>
        </div>
      </motion.div>
    );
  }

  return null;
}
