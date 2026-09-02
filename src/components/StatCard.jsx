export default function StatCard({ number, label, icon: Icon }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-xl border border-white/15 p-6 shadow-card hover:shadow-card-hover transition-shadow group">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-3xl md:text-[40px] font-bold font-mono text-primary-light leading-none">
            {number}
          </div>
          <div className="text-sm text-white/60 font-medium mt-2">{label}</div>
        </div>
        {Icon && (
          <div className="p-2 bg-white/10 rounded-lg group-hover:bg-white/15 transition-colors">
            <Icon className="w-5 h-5 text-primary-light/60" />
          </div>
        )}
      </div>
    </div>
  );
}
