import { useState, useEffect, useRef } from 'react';

const DEVICES = {
  'iphone-15-pro': {
    name: 'iPhone 15 Pro',
    width: 393,
    height: 852,
    bezel: 28,
    radius: 54,
    notch: true,
    homeIndicator: true,
  },
  'galaxy-s24': {
    name: 'Samsung Galaxy S24',
    width: 393,
    height: 852,
    bezel: 24,
    radius: 44,
    notch: false,
    homeIndicator: false,
  },
  'iphone-se': {
    name: 'iPhone SE',
    width: 375,
    height: 667,
    bezel: 20,
    radius: 38,
    notch: false,
    homeIndicator: true,
  },
  'android': {
    name: 'Generic Android',
    width: 412,
    height: 915,
    bezel: 22,
    radius: 40,
    notch: false,
    homeIndicator: false,
  },
};

export default function MobileSimulator() {
  const [device, setDevice] = useState('iphone-15-pro');
  const [orientation, setOrientation] = useState('portrait');
  const [zoom, setZoom] = useState('fit');
  const [url, setUrl] = useState('/');
  const [inputUrl, setInputUrl] = useState('/');
  const iframeRef = useRef(null);

  const d = DEVICES[device];
  const w = orientation === 'portrait' ? d.width : d.height;
  const h = orientation === 'portrait' ? d.height : d.width;

  const zoomMap = { '50': 0.5, '75': 0.75, '100': 1, 'fit': 0 };
  const zoomVal = zoomMap[zoom];

  const [containerSize, setContainerSize] = useState({ cw: 1200, ch: 800 });
  const containerRef = useRef(null);

  useEffect(() => {
    const measure = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerSize({ cw: rect.width, ch: rect.height });
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const scale = zoom === 'fit'
    ? Math.min((containerSize.cw - 40) / (w + d.bezel * 2), (containerSize.ch - 40) / (h + d.bezel * 2 + 80), 1)
    : zoomVal;

  const navigate = (path) => {
    setUrl(path);
    setInputUrl(path);
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    setUrl(inputUrl);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Controls Bar */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 max-w-7xl mx-auto">
          <a href="/dashboard" className="text-gray-400 hover:text-white text-sm mr-2">&larr; Back to App</a>

          {/* Device Selector */}
          <select value={device} onChange={e => setDevice(e.target.value)} className="bg-gray-700 text-white text-sm rounded-lg px-3 py-1.5 border border-gray-600">
            {Object.entries(DEVICES).map(([k, v]) => (
              <option key={k} value={k}>{v.name} ({v.width}x{v.height})</option>
            ))}
          </select>

          {/* Orientation */}
          <button onClick={() => setOrientation(o => o === 'portrait' ? 'landscape' : 'portrait')} className="flex items-center gap-1.5 bg-gray-700 text-white text-sm rounded-lg px-3 py-1.5 border border-gray-600 hover:bg-gray-600">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={orientation === 'portrait' ? 'M12 3v18M3 12h18' : 'M3 12h18M12 3v18'} />
            </svg>
            {orientation === 'portrait' ? 'Portrait' : 'Landscape'}
          </button>

          {/* Zoom */}
          <select value={zoom} onChange={e => setZoom(e.target.value)} className="bg-gray-700 text-white text-sm rounded-lg px-3 py-1.5 border border-gray-600">
            <option value="fit">Fit Screen</option>
            <option value="100">100%</option>
            <option value="75">75%</option>
            <option value="50">50%</option>
          </select>

          {/* URL Bar */}
          <form onSubmit={handleUrlSubmit} className="flex-1 min-w-[200px] flex">
            <input value={inputUrl} onChange={e => setInputUrl(e.target.value)} className="flex-1 bg-gray-700 text-white text-sm rounded-l-lg px-3 py-1.5 border border-gray-600" />
            <button type="submit" className="bg-blue-600 text-white text-sm rounded-r-lg px-3 py-1.5 hover:bg-blue-700">Go</button>
          </form>

          {/* Quick Nav */}
          <div className="flex gap-1">
            {['/', '/dashboard', '/dashboard/investigations', '/dashboard/report-phone', '/dashboard/community-map', '/dashboard/learn'].map(p => (
              <button key={p} onClick={() => navigate(p)} className={`text-xs px-2 py-1 rounded ${url === p ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
                {p === '/' ? 'Home' : p.split('/').pop()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Phone Display Area */}
      <div ref={containerRef} className="flex-1 flex items-center justify-center p-4 overflow-auto bg-gray-900">
        <div
          className="relative transition-all duration-300"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          {/* Phone Frame */}
          <div
            className="relative bg-black overflow-hidden"
            style={{
              width: w + d.bezel * 2,
              height: h + d.bezel * 2,
              borderRadius: d.radius + d.bezel / 2,
              boxShadow: '0 0 0 1px rgba(255,255,255,0.1), 0 20px 60px rgba(0,0,0,0.5)',
            }}
          >
            {/* Inner Screen Area */}
            <div
              className="relative bg-white overflow-hidden"
              style={{
                width: w,
                height: h,
                margin: d.bezel,
                borderRadius: d.radius,
              }}
            >
              {/* Notch (iPhone 15 Pro) */}
              {d.notch && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 z-50 flex items-start">
                  <div className="bg-black rounded-b-2xl w-32 h-7 flex items-center justify-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-gray-800" />
                    <div className="w-12 h-1.5 rounded-full bg-gray-800" />
                  </div>
                </div>
              )}

              {/* Status Bar */}
              <div className="absolute top-0 left-0 right-0 z-40 flex items-center justify-between px-6 h-10 text-[11px] font-semibold text-black bg-transparent pointer-events-none">
                <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <div className="flex items-center gap-1">
                  <svg className="w-3.5 h-2.5" viewBox="0 0 14 10"><rect x="0.5" y="0.5" width="13" height="9" rx="1.5" fill="none" stroke="currentColor"/><rect x="2" y="2" width="8" height="6" rx="0.5" fill="currentColor"/></svg>
                  <svg className="w-3 h-3" viewBox="0 0 12 12"><rect x="1" y="5" width="3" height="6" rx="0.5" fill="currentColor" opacity="0.3"/><rect x="5" y="3" width="3" height="8" rx="0.5" fill="currentColor" opacity="0.6"/><rect x="9" y="1" width="3" height="10" rx="0.5" fill="currentColor"/></svg>
                </div>
              </div>

              {/* Iframe */}
              <iframe
                ref={iframeRef}
                src={url}
                className="absolute inset-0 w-full h-full"
                style={{
                  border: 'none',
                  top: d.notch ? 0 : 0,
                  height: '100%',
                }}
                title="Mobile Preview"
              />

              {/* Home Indicator */}
              {d.homeIndicator && (
                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-50">
                  <div className="w-32 h-1 rounded-full bg-black/20" />
                </div>
              )}
            </div>

            {/* Side Buttons */}
            <div className="absolute top-24 -left-1 w-1 h-8 bg-gray-600 rounded-l" />
            <div className="absolute top-36 -left-1 w-1 h-12 bg-gray-600 rounded-l" />
            <div className="absolute top-48 -left-1 w-1 h-8 bg-gray-600 rounded-l" />
            <div className="absolute top-24 -right-1 w-1 h-10 bg-gray-600 rounded-r" />
          </div>

          {/* Device Label */}
          <div className="text-center mt-3 text-gray-500 text-xs">
            {d.name} &middot; {orientation} &middot; {w}x{h}
            {zoom !== 'fit' && ` \u00B7 ${zoom}%`}
          </div>
        </div>
      </div>
    </div>
  );
}
