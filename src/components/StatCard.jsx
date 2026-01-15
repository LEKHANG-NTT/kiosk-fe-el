const StatCard = ({ label, value, icon, colorClass }) => (
  <div className="bg-[#161926] p-6 rounded-2xl border border-gray-800 flex items-center justify-between">
    <div>
      <p className="text-gray-400 text-sm font-medium mb-1">{label}</p>
      <h3 className="text-3xl font-bold text-white">{value}</h3>
    </div>
    <div className={`p-4 rounded-2xl ${colorClass}`}>
      {icon}
    </div>
  </div>
);