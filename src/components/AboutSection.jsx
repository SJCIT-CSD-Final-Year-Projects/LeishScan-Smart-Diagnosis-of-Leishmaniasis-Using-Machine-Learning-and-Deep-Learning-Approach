import { motion } from 'framer-motion';
import {
  BookOpen, Globe, Pill, AlertTriangle, Heart, Bug, Thermometer,
  Eye, Users, MapPin, Activity, Shield, Syringe, Microscope
} from 'lucide-react';
import TabPanel from './TabPanel';
import StatCard from './StatCard';

function SectionImage({ src, alt, caption }) {
  return (
    <div className="group relative rounded-2xl overflow-hidden bg-[#f1f5f9] dark:bg-[#1e293b] border border-black/5 dark:border-white/5 shadow-md transition-all duration-400 hover:-translate-y-1 hover:shadow-xl cursor-default">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="block w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
      />
      {caption && (
        <div
          className="absolute bottom-0 left-0 right-0 px-4 py-3 text-white/90 text-xs font-medium text-center"
          style={{
            background: 'linear-gradient(to top, rgba(0,0,0,0.65) 0%, transparent 100%)',
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
}

function OverviewContent() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
      <div className="space-y-4">
        <p className="text-white leading-relaxed">
          Leishmaniasis is a parasitic disease caused by protozoa of the genus <em>Leishmania</em>,
          transmitted to humans through the bite of infected female phlebotomine sandflies. The disease
          is one of the most neglected tropical diseases, affecting some of the poorest populations
          worldwide.<sup className="text-accent cursor-help" title="WHO, 2023 — Leishmaniasis Fact Sheet">1</sup>
        </p>
        <p className="text-white leading-relaxed">
          There are three main clinical forms: cutaneous, mucocutaneous, and visceral leishmaniasis
          (also known as kala-azar). Visceral leishmaniasis is fatal if left untreated in over 95% of
          cases.<sup className="text-accent cursor-help" title="CDC — Parasites: Leishmaniasis">2</sup>
        </p>
        <p className="text-white leading-relaxed">
          The parasite is transmitted when an infected sandfly feeds on a human host, injecting the
          promastigote form into the skin. The parasites are then engulfed by macrophages, where they
          transform into amastigotes and multiply, eventually spreading to different organs.
        </p>
      </div>
      <div className="space-y-4">
        <SectionImage
          src="/images/sandfly-vector.png"
          alt="Phlebotomine sandfly — the vector responsible for transmitting Leishmania parasites"
          caption="Phlebotomine sandfly — the transmission vector"
        />
      </div>
    </div>
  );
}

function SymptomsContent() {
  const forms = [
    {
      title: 'Cutaneous',
      icon: Eye,
      color: 'bg-warning/10 text-warning',
      symptoms: [
        'Skin ulcers on exposed body parts',
        'Papules that slowly grow into nodules',
        'Painless ulcers with raised borders',
        'Possible scarring after healing',
      ],
    },
    {
      title: 'Mucocutaneous',
      icon: AlertTriangle,
      color: 'bg-danger/10 text-danger',
      symptoms: [
        'Partial or total destruction of mucous membranes',
        'Affects nose, mouth, and throat',
        'Can lead to severe facial disfigurement',
        'Usually develops from untreated cutaneous form',
      ],
    },
    {
      title: 'Visceral (Kala-azar)',
      icon: Heart,
      color: 'bg-danger/10 text-danger',
      symptoms: [
        'Irregular bouts of fever',
        'Weight loss and weakness',
        'Enlargement of spleen and liver',
        'Anaemia and immune suppression',
        'Fatal if untreated (>95% mortality)',
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Image banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SectionImage
          src="/images/symptoms-illustration.png"
          alt="Medical illustration showing the three clinical forms of leishmaniasis symptoms"
          caption="Clinical forms of leishmaniasis"
        />
        <SectionImage
          src="/images/symptoms.png"
          alt="Symptoms of leishmaniasis including skin lesions and organ involvement"
          caption="Typical symptom presentation"
        />
      </div>

      <p className="text-white leading-relaxed">
        Leishmaniasis manifests in three primary clinical forms, each with distinct symptom profiles
        and severity levels.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {forms.map((form, i) => (
          <div key={i} className="bg-white/10 backdrop-blur-sm rounded-xl border border-white/15 p-5 shadow-sm hover:shadow-card transition-shadow">
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${form.color} mb-3`}>
              <form.icon className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">{form.title}</span>
            </div>
            <ul className="space-y-2">
              {form.symptoms.map((symptom, j) => (
                <li key={j} className="flex items-start gap-2 text-sm text-white">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  {symptom}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function EpidemiologyContent() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="space-y-4">
          <p className="text-white leading-relaxed">
            Leishmaniasis is endemic in tropical and subtropical regions of 88 countries, with an estimated
            700,000 to 1 million new cases occurring annually.<sup className="text-accent cursor-help" title="WHO Global Health Observatory, 2023">1</sup>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <StatCard number="1B+" label="People at Risk" icon={Users} />
            <StatCard number="88" label="Endemic Countries" icon={MapPin} />
            <StatCard number="~1M" label="New Cases/Year" icon={Activity} />
            <StatCard number="3" label="Clinical Forms" icon={Shield} />
          </div>
        </div>
        <div className="space-y-4">
          <SectionImage
            src="/images/epidemiology-map.png"
            alt="World map highlighting leishmaniasis endemic regions across continents"
            caption="Global distribution of leishmaniasis endemic regions"
          />
        </div>
      </div>
      <div className="bg-white/5 rounded-xl p-6 border border-white/15">
        <h4 className="text-sm font-semibold text-white mb-3">Most Affected Regions</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { region: 'East Africa', detail: 'Ethiopia, Kenya, Sudan, South Sudan, Somalia' },
            { region: 'South Asia', detail: 'India, Bangladesh, Nepal' },
            { region: 'South America', detail: 'Brazil, Colombia, Peru' },
            { region: 'Middle East', detail: 'Afghanistan, Iran, Iraq, Syria' },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-2 text-sm">
              <Globe className="w-4 h-4 text-accent mt-0.5 shrink-0" />
              <div>
                <span className="font-medium text-white">{item.region}:</span>
                <span className="text-white/60 ml-1">{item.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TreatmentContent() {
  return (
    <div className="space-y-6">
      {/* Diagnosis & Treatment Images */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SectionImage
          src="/images/diagnosis-slide.png"
          alt="Microscopic diagnosis slide showing tissue sample analysis for Leishmania detection"
          caption="Microscopic tissue sample analysis"
        />
        <SectionImage
          src="/images/microscope-sample.png"
          alt="Lab technician examining samples under a high-powered microscope"
          caption="Laboratory sample examination"
        />
        <SectionImage
          src="/images/treatment.png"
          alt="Medical treatment supplies including antimonial injections and oral medications used for leishmaniasis"
          caption="Treatment medications and supplies"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h4 className="text-base font-semibold text-white">Traditional Diagnosis Methods</h4>
          <p className="text-sm text-white leading-relaxed">
            Current diagnostic approaches include microscopic examination of tissue samples, serological
            tests, and PCR-based molecular methods. Microscopic examination remains the gold standard
            but requires trained technicians and laboratory infrastructure often unavailable in endemic areas.
          </p>
          <div className="bg-warning/5 border border-warning/20 rounded-lg p-4">
            <h5 className="text-sm font-semibold text-warning mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              Why Current Methods Fall Short
            </h5>
            <ul className="space-y-1.5 text-sm text-white/60">
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-warning mt-1.5 shrink-0" />
                Requires highly trained microscopists
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-warning mt-1.5 shrink-0" />
                Time-consuming manual analysis (30-60 minutes)
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-warning mt-1.5 shrink-0" />
                Limited lab infrastructure in endemic regions
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-warning mt-1.5 shrink-0" />
                Sensitivity varies from 53% to 86%
              </li>
            </ul>
          </div>
        </div>
        <div className="space-y-4">
          <h4 className="text-base font-semibold text-white">Current Drug Treatments</h4>
          <div className="space-y-3">
            {[
              { drug: 'Pentavalent Antimonials', use: 'First-line for most forms', icon: Syringe },
              { drug: 'Amphotericin B', use: 'Visceral leishmaniasis', icon: Pill },
              { drug: 'Miltefosine', use: 'Oral treatment option', icon: Pill },
              { drug: 'Paromomycin', use: 'Visceral (South Asia)', icon: Syringe },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/15">
                <div className="p-2 bg-safe/10 rounded-lg">
                  <item.icon className="w-4 h-4 text-safe" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{item.drug}</p>
                  <p className="text-xs text-white/50">{item.use}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mt-4">
            <p className="text-sm text-white">
              <strong className="text-primary">LeishScan</strong> aims to bridge the diagnostic gap by providing
              rapid, automated analysis that can assist healthcare workers in under-resourced settings.
            </p>
            <a
              href="#predict"
              onClick={(e) => {
                e.preventDefault();
                document.querySelector('#predict')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-dark mt-2 transition-colors"
            >
              <Microscope className="w-4 h-4" />
              Try the Diagnostic Tool →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AboutSection() {
  const tabs = [
    { label: 'Overview', content: <OverviewContent /> },
    { label: 'Symptoms', content: <SymptomsContent /> },
    { label: 'Epidemiology', content: <EpidemiologyContent /> },
    { label: 'Diagnosis & Treatment', content: <TreatmentContent /> },
  ];

  return (
    <section id="about" className="py-20 md:py-24">
      <div className="max-w-[1200px] mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-light text-xs font-semibold uppercase tracking-wider mb-4">
            <BookOpen className="w-3.5 h-3.5" />
            Medical Reference
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
            About Leishmaniasis
          </h2>
          <p className="text-white/70 text-base max-w-lg mx-auto">
            A research-backed overview for healthcare workers and medical professionals.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <TabPanel tabs={tabs} />
        </motion.div>

        {/* References */}
        <div className="mt-12 pt-6 border-t border-white/15">
          <details className="group">
            <summary className="cursor-pointer text-sm font-medium text-white/60 hover:text-primary-light transition-colors list-none flex items-center gap-1">
              <span className="group-open:rotate-90 transition-transform">▸</span>
              References
            </summary>
            <div className="mt-3 space-y-2 text-xs text-white/50 pl-4">
              <p>[1] World Health Organization. "Leishmaniasis — Fact Sheet." WHO, 2023.</p>
              <p>[2] Centers for Disease Control and Prevention. "Parasites — Leishmaniasis." CDC, 2023.</p>
              <p>[3] Alvar J, et al. "Leishmaniasis worldwide and global estimates of its incidence." PLoS ONE, 2012.</p>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
