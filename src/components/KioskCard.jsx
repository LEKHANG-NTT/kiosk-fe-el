import { Camera, Power, Cpu, Clock } from 'lucide-react';

const KioskCard = ({ kiosk, onCommand }) => {
  const isOnline = kiosk.status === 'online';

  return (
    <div className="bg-[#1c2030] rounded-2xl border border-gray-800 overflow-hidden hover:border-blue-500/50 transition-all">
      {/* Màn hình Preview */}
      <div className="relative aspect-video bg-black group">
        {kiosk.lastScreenshot ? (
          <img src={kiosk.lastScreenshot} className="w-full h-full object-contain" alt="Kiosk display" />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-600 italic text-xs">
            <Camera size={40} className="mb-2 opacity-10" />
            Không có hình ảnh
          </div>
        )}
        <div className={`absolute top-3 left-3 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
          isOnline ? 'bg-green-500 text-white shadow-lg' : 'bg-gray-600 text-gray-200'
        }`}>
          {kiosk.status}
        </div>
      </div>

      {/* Thông tin & Điều khiển */}
      <div className="p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-white text-lg truncate pr-2">{kiosk.id}</h3>
          <div className="bg-gray-800 p-2 rounded-lg text-blue-400"><Cpu size={16}/></div>
        </div>

        <div className="flex items-center gap-2 text-gray-500 text-xs mb-6">
          <Clock size={12} />
          <span>Cập nhật: {new Date(kiosk.lastSeen).toLocaleTimeString()}</span>
        </div>

        <div className="flex gap-2">
          <button 
            disabled={!isOnline}
            onClick={() => onCommand(kiosk.id, 'take-screenshot')}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-30 disabled:hover:bg-blue-600 rounded-xl text-white text-sm font-semibold transition-all"
          >
            <Camera size={16}/> Chụp ảnh
          </button>
          <button 
            disabled={!isOnline}
            onClick={() => onCommand(kiosk.id, 'reboot')}
            className="w-12 flex items-center justify-center bg-red-500/10 hover:bg-red-500/20 text-red-500 disabled:opacity-30 rounded-xl transition-all"
          >
            <Power size={18}/>
          </button>
        </div>
      </div>
    </div>
  );
};

export default KioskCard;