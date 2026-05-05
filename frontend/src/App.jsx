import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const MOCK_REPORTS = [
  { id: 1, lat: 28.6139, lng: 77.2090, type: "Pothole", severity: "high",   risk: 87, status: "Reported",    location: "MG Road, Delhi",          timestamp: "2024-01-15T09:23:00Z", reporter: "Arjun S.",  confidence: 0.94 },
  { id: 2, lat: 28.6200, lng: 77.2150, type: "Crack",   severity: "medium", risk: 52, status: "In Progress", location: "Ring Road, Delhi",         timestamp: "2024-01-14T14:10:00Z", reporter: "Priya M.", confidence: 0.81 },
  { id: 3, lat: 28.6080, lng: 77.2030, type: "Pothole", severity: "low",    risk: 23, status: "Resolved",    location: "Lajpat Nagar, Delhi",      timestamp: "2024-01-13T08:45:00Z", reporter: "Rahul K.", confidence: 0.76 },
  { id: 4, lat: 28.6300, lng: 77.2200, type: "Pothole", severity: "high",   risk: 91, status: "Reported",    location: "NH-48, Delhi",             timestamp: "2024-01-15T11:05:00Z", reporter: "Sneha R.", confidence: 0.97 },
  { id: 5, lat: 28.6050, lng: 77.2250, type: "Crack",   severity: "high",   risk: 74, status: "In Progress", location: "Outer Ring Road",          timestamp: "2024-01-12T16:30:00Z", reporter: "Vikram P.",confidence: 0.89 },
  { id: 6, lat: 28.6180, lng: 77.1980, type: "Pothole", severity: "medium", risk: 44, status: "Reported",    location: "Connaught Place",          timestamp: "2024-01-15T07:20:00Z", reporter: "Anita T.", confidence: 0.83 },
  { id: 7, lat: 28.6250, lng: 77.2120, type: "Crack",   severity: "low",    risk: 18, status: "Resolved",    location: "Karol Bagh",               timestamp: "2024-01-10T13:55:00Z", reporter: "Mohan L.", confidence: 0.71 },
  { id: 8, lat: 28.6120, lng: 77.2300, type: "Pothole", severity: "high",   risk: 79, status: "Reported",    location: "DND Flyway",               timestamp: "2024-01-14T18:40:00Z", reporter: "Kavya N.", confidence: 0.92 },
];

const TREND_DATA = [
  { month: "Aug", reports: 34, resolved: 18 },
  { month: "Sep", reports: 52, resolved: 31 },
  { month: "Oct", reports: 41, resolved: 38 },
  { month: "Nov", reports: 67, resolved: 42 },
  { month: "Dec", reports: 58, resolved: 51 },
  { month: "Jan", reports: 73, resolved: 29 },
];

const TYPE_DATA = [
  { name: "Potholes", value: 64, color: "#f97316" },
  { name: "Cracks",   value: 36, color: "#6366f1" },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
async function mockDetect() {
  await new Promise(r => setTimeout(r, 2200));
  const detections = [
    { label: Math.random() > 0.4 ? "pothole" : "crack", confidence: +(0.72 + Math.random() * 0.27).toFixed(2), bbox: [42, 55, 198, 160], severity: Math.random() > 0.5 ? "high" : "medium" },
  ];
  if (Math.random() > 0.6) detections.push({ label: "crack", confidence: +(0.65 + Math.random() * 0.2).toFixed(2), bbox: [210, 80, 320, 140], severity: "low" });
  const maxSev = detections.find(d => d.severity === "high") ? "high" : detections.find(d => d.severity === "medium") ? "medium" : "low";
  const riskScore = maxSev === "high" ? Math.floor(71 + Math.random() * 29) : maxSev === "medium" ? Math.floor(31 + Math.random() * 40) : Math.floor(Math.random() * 31);
  return { detections, riskScore, severity: maxSev };
}

const riskColor = s => s >= 71 ? "#ef4444" : s >= 31 ? "#f59e0b" : "#22c55e";
const sevBadge  = s => ({ high:"bg-red-500/20 text-red-400 border-red-500/30", medium:"bg-amber-500/20 text-amber-400 border-amber-500/30", low:"bg-green-500/20 text-green-400 border-green-500/30" }[s]);
const statBadge = s => ({ Reported:"bg-blue-500/20 text-blue-400", "In Progress":"bg-yellow-500/20 text-yellow-400", Resolved:"bg-green-500/20 text-green-400" }[s] || "bg-gray-500/20 text-gray-400");

// ─── SVG MAP ──────────────────────────────────────────────────────────────────
function RoadMap({ reports, selectedId, onSelect }) {
  const W = 900, H = 380;
  const latMin=28.600, latMax=28.640, lngMin=77.195, lngMax=77.235;
  const toXY = (lat,lng) => ({ x:((lng-lngMin)/(lngMax-lngMin))*W, y:((latMax-lat)/(latMax-latMin))*H });

  return (
    <div className="relative w-full rounded-2xl overflow-hidden" style={{background:"#060c18",border:"1px solid rgba(255,255,255,0.05)"}}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{height:340}}>
        {[0.25,0.5,0.75].map(f=>(
          <g key={f}>
            <line x1={W*f} y1={0} x2={W*f} y2={H} stroke="#0f1a2e" strokeWidth={1}/>
            <line x1={0} y1={H*f} x2={W} y2={H*f} stroke="#0f1a2e" strokeWidth={1}/>
          </g>
        ))}
        {/* Roads */}
        <line x1={0} y1={H*.5} x2={W} y2={H*.5} stroke="#111d30" strokeWidth={18}/>
        <line x1={W*.5} y1={0} x2={W*.5} y2={H} stroke="#111d30" strokeWidth={18}/>
        <line x1={0} y1={H*.28} x2={W} y2={H*.72} stroke="#0e1828" strokeWidth={12}/>
        <line x1={0} y1={H*.72} x2={W*.75} y2={H*.18} stroke="#0e1828" strokeWidth={9}/>
        <line x1={W*.25} y1={0} x2={W*.85} y2={H} stroke="#0e1828" strokeWidth={7}/>
        {/* Dashes */}
        <line x1={0} y1={H*.5} x2={W} y2={H*.5} stroke="#1e2d42" strokeWidth={1.5} strokeDasharray="22 16"/>
        <line x1={W*.5} y1={0} x2={W*.5} y2={H} stroke="#1e2d42" strokeWidth={1.5} strokeDasharray="22 16"/>
        {/* Markers */}
        {reports.map(r=>{
          const {x,y} = toXY(r.lat,r.lng);
          const c = riskColor(r.risk);
          const sel = r.id===selectedId;
          return (
            <g key={r.id} onClick={()=>onSelect(r.id)} style={{cursor:"pointer"}}>
              {sel&&<circle cx={x} cy={y} r={26} fill={c} opacity={.12}/>}
              <circle cx={x} cy={y} r={sel?13:9} fill={c} opacity={.25}/>
              <circle cx={x} cy={y} r={sel?8:5} fill={c}/>
              {sel&&<circle cx={x} cy={y} r={15} fill="none" stroke={c} strokeWidth={1.5} opacity={.8}/>}
            </g>
          );
        })}
      </svg>
      <div className="absolute bottom-4 right-4 flex gap-2">
        {[["#ef4444","High"],["#f59e0b","Med"],["#22c55e","Low"]].map(([c,l])=>(
          <div key={l} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs" style={{background:"rgba(0,0,0,.5)",border:"1px solid rgba(255,255,255,.08)"}}>
            <span className="w-2 h-2 rounded-full" style={{background:c}}/><span style={{color:"rgba(255,255,255,.45)"}}>{l}</span>
          </div>
        ))}
      </div>
      <div className="absolute top-4 left-4 text-xs px-2.5 py-1.5 rounded-full" style={{background:"rgba(0,0,0,.5)",border:"1px solid rgba(255,255,255,.08)",color:"rgba(255,255,255,.35)"}}>
        📍 Delhi, India — Live Incidents
      </div>
    </div>
  );
}

// ─── CANVAS DETECTION ─────────────────────────────────────────────────────────
function DetectionCanvas({ imageUrl, detections }) {
  const ref = useRef();
  useEffect(()=>{
    if(!ref.current||!imageUrl||!detections?.length) return;
    const canvas=ref.current, ctx=canvas.getContext("2d"), img=new Image();
    img.onload=()=>{
      canvas.width=img.width; canvas.height=img.height;
      ctx.drawImage(img,0,0);
      detections.forEach(({bbox,label,confidence,severity})=>{
        const [x1,y1,x2,y2]=bbox;
        const c=severity==="high"?"#ef4444":severity==="medium"?"#f59e0b":"#22c55e";
        ctx.strokeStyle=c; ctx.lineWidth=3; ctx.strokeRect(x1,y1,x2-x1,y2-y1);
        ctx.fillStyle=c; ctx.font="bold 13px monospace";
        const txt=`${label} ${(confidence*100).toFixed(0)}%`, tw=ctx.measureText(txt).width;
        ctx.fillRect(x1,y1-22,tw+10,22);
        ctx.fillStyle="#000"; ctx.fillText(txt,x1+5,y1-5);
      });
    };
    img.src=imageUrl;
  },[imageUrl,detections]);
  return <canvas ref={ref} className="w-full rounded-xl max-h-64 object-contain"/>;
}

// ─── UPLOAD ZONE ──────────────────────────────────────────────────────────────
function UploadZone({ onDetect }) {
  const [drag,setDrag]=useState(false);
  const [file,setFile]=useState(null);
  const [preview,setPreview]=useState(null);
  const [detecting,setDetecting]=useState(false);
  const [result,setResult]=useState(null);
  const [loc,setLoc]=useState(null);
  const fileRef=useRef();

  useEffect(()=>{
    navigator.geolocation?.getCurrentPosition(
      p=>setLoc({lat:p.coords.latitude,lng:p.coords.longitude}),
      ()=>setLoc({lat:28.6139,lng:77.2090})
    );
  },[]);

  const handleFile = f=>{
    if(!f||!f.type.startsWith("image/")) return;
    setFile(f); setResult(null);
    const reader=new FileReader();
    reader.onload=e=>setPreview(e.target.result);
    reader.readAsDataURL(f);
  };

  const handleDetect = async()=>{
    if(!file) return;
    setDetecting(true);
    try {
      const res=await mockDetect();
      setResult(res);
      onDetect({preview,result:res,loc,timestamp:new Date().toISOString()});
    } finally { setDetecting(false); }
  };

  const reset=()=>{setFile(null);setPreview(null);setResult(null);};

  return (
    <div className="space-y-4">
      {!preview ? (
        <motion.div
          className="border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300"
          style={{ borderColor: drag?"rgba(99,102,241,.6)":"rgba(255,255,255,.1)", background: drag?"rgba(99,102,241,.06)":"transparent" }}
          onDragOver={e=>{e.preventDefault();setDrag(true);}}
          onDragLeave={()=>setDrag(false)}
          onDrop={e=>{e.preventDefault();setDrag(false);handleFile(e.dataTransfer.files[0]);}}
          onClick={()=>fileRef.current?.click()}
          whileHover={{scale:1.005}} whileTap={{scale:.995}}
        >
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e=>handleFile(e.target.files[0])}/>
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl" style={{background:"rgba(99,102,241,.15)"}}>📸</div>
            <div>
              <p className="font-medium" style={{color:"rgba(255,255,255,.8)"}}>Drop road image here</p>
              <p className="text-sm mt-1" style={{color:"rgba(255,255,255,.3)"}}>PNG, JPG, WEBP — up to 10MB</p>
            </div>
            <div className="px-4 py-2 rounded-full text-sm" style={{background:"rgba(99,102,241,.2)",border:"1px solid rgba(99,102,241,.3)",color:"#a5b4fc"}}>Browse Files</div>
          </div>
        </motion.div>
      ) : (
        <motion.div className="space-y-4" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}>
          <div className="relative rounded-2xl overflow-hidden" style={{background:"rgba(0,0,0,.4)",border:"1px solid rgba(255,255,255,.05)"}}>
            {result ? <DetectionCanvas imageUrl={preview} detections={result.detections}/> : <img src={preview} alt="preview" className="w-full max-h-64 object-contain"/>}
            {detecting && (
              <div className="absolute inset-0 flex items-center justify-center" style={{background:"rgba(0,0,0,.65)",backdropFilter:"blur(4px)"}}>
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 rounded-full border-2 animate-spin" style={{borderColor:"rgba(99,102,241,.3)",borderTopColor:"#818cf8"}}/>
                  <span className="text-sm" style={{color:"rgba(255,255,255,.6)"}}>Analyzing with AI model…</span>
                </div>
              </div>
            )}
          </div>

          {result && (
            <motion.div className="grid grid-cols-3 gap-3" initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.2}}>
              {[["Detections",result.detections.length,null],["Risk Score",result.riskScore,riskColor(result.riskScore)],["Severity",result.severity,null]].map(([l,v,c])=>(
                <div key={l} className="rounded-xl p-3 text-center" style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.06)"}}>
                  <p className="text-xs mb-1" style={{color:"rgba(255,255,255,.35)"}}>{l}</p>
                  <p className="text-xl font-bold" style={c?{color:c}:{color:"rgba(255,255,255,.85)"}}>{v}</p>
                </div>
              ))}
            </motion.div>
          )}

          <div className="flex gap-3">
            {!result&&!detecting&&(
              <motion.button onClick={handleDetect} className="flex-1 py-3 rounded-xl font-semibold transition-colors" style={{background:"#6366f1",color:"#fff"}} whileTap={{scale:.97}}>
                🔍 Analyze Damage
              </motion.button>
            )}
            {result&&(
              <motion.button onClick={handleDetect} className="flex-1 py-3 rounded-xl font-semibold transition-colors" style={{background:"rgba(34,197,94,.15)",border:"1px solid rgba(34,197,94,.3)",color:"#4ade80"}} whileTap={{scale:.97}}>
                📍 Submit Report
              </motion.button>
            )}
            <motion.button onClick={reset} className="px-4 py-3 rounded-xl transition-colors" style={{background:"rgba(255,255,255,.05)",color:"rgba(255,255,255,.5)"}} whileTap={{scale:.97}}>✕</motion.button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ─── STAT CARD ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, accent }) {
  return (
    <motion.div className="p-5 rounded-2xl" style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.06)"}} whileHover={{y:-2,transition:{duration:.15}}}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{background:accent+"22"}}>{icon}</div>
        <span className="text-xs" style={{color:"rgba(255,255,255,.25)"}}>{sub}</span>
      </div>
      <div className="text-2xl font-bold mb-0.5" style={{color:"#f1f5f9"}}>{value}</div>
      <div className="text-sm" style={{color:"rgba(255,255,255,.38)"}}>{label}</div>
    </motion.div>
  );
}

// ─── REPORT ROW ───────────────────────────────────────────────────────────────
function ReportRow({ report, selected, onClick }) {
  return (
    <motion.div
      className="p-4 rounded-xl cursor-pointer transition-all"
      style={{background:selected?"rgba(99,102,241,.1)":"rgba(255,255,255,.02)",border:selected?"1px solid rgba(99,102,241,.3)":"1px solid rgba(255,255,255,.05)"}}
      onClick={onClick} whileHover={{x:2}}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${sevBadge(report.severity)}`}>{report.severity}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${statBadge(report.status)}`}>{report.status}</span>
          </div>
          <p className="text-sm font-medium truncate" style={{color:"rgba(255,255,255,.75)"}}>{report.location}</p>
          <p className="text-xs mt-0.5" style={{color:"rgba(255,255,255,.28)"}}>{report.type} · {new Date(report.timestamp).toLocaleDateString()}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-lg font-bold" style={{color:riskColor(report.risk)}}>{report.risk}</div>
          <div className="text-xs" style={{color:"rgba(255,255,255,.28)"}}>risk</div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("map");
  const [reports, setReports] = useState(MOCK_REPORTS);
  const [selected, setSelected] = useState(null);
  const [filterSev, setFilterSev] = useState("all");
  const [filterStat, setFilterStat] = useState("all");
  const [notif, setNotif] = useState(null);

  const filtered = reports.filter(r =>
    (filterSev==="all"||r.severity===filterSev) &&
    (filterStat==="all"||r.status===filterStat)
  );

  const showNotif = msg => { setNotif(msg); setTimeout(()=>setNotif(null),3500); };

  const handleDetect = ({ result, loc }) => {
    const r = {
      id: Date.now(),
      lat: (loc?.lat||28.613)+(Math.random()-.5)*.015,
      lng: (loc?.lng||77.209)+(Math.random()-.5)*.015,
      type: result.detections[0]?.label==="crack"?"Crack":"Pothole",
      severity: result.severity,
      risk: result.riskScore,
      status: "Reported",
      location: "Your Location",
      timestamp: new Date().toISOString(),
      reporter: "You",
      confidence: result.detections[0]?.confidence||0.88,
    };
    setReports(p=>[r,...p]);
    showNotif(`✅ Submitted! Risk Score: ${result.riskScore}`);
    setTab("map");
  };

  const sel = reports.find(r=>r.id===selected);
  const stats = {
    total: reports.length,
    high: reports.filter(r=>r.severity==="high").length,
    pending: reports.filter(r=>r.status==="Reported").length,
    resolved: reports.filter(r=>r.status==="Resolved").length,
  };

  const GC = {background:"rgba(8,12,20,1)"};
  const GLASS = {background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.06)"};

  return (
    <div style={{minHeight:"100vh",...GC,color:"#e2e8f0",fontFamily:"'DM Sans',system-ui,sans-serif"}}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        body{background:#080c14}
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap');
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:rgba(255,255,255,.1);border-radius:99px}
        .spin{animation:spin 1s linear infinite}
        @keyframes spin{to{transform:rotate(360deg)}}
      `}</style>

      {/* TOAST */}
      <AnimatePresence>
        {notif&&(
          <motion.div className="fixed top-6 left-1/2 z-50" style={{transform:"translateX(-50%)",background:"rgba(34,197,94,.15)",border:"1px solid rgba(34,197,94,.35)",color:"#4ade80",padding:"10px 20px",borderRadius:999,fontSize:14,fontWeight:500,backdropFilter:"blur(16px)"}}
            initial={{opacity:0,y:-20}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-20}}>
            {notif}
          </motion.div>
        )}
      </AnimatePresence>

      {/* NAV */}
      <nav style={{position:"sticky",top:0,zIndex:40,borderBottom:"1px solid rgba(255,255,255,.05)",background:"rgba(8,12,20,.88)",backdropFilter:"blur(20px)"}}>
        <div style={{maxWidth:1200,margin:"0 auto",padding:"0 16px",height:56,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:32,height:32,borderRadius:9,background:"linear-gradient(135deg,#6366f1,#8b5cf6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>🛣️</div>
            <span style={{fontWeight:700,color:"#f1f5f9",letterSpacing:"-.02em"}}>RoadWatch <span style={{color:"#818cf8"}}>AI</span></span>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:4,background:"rgba(255,255,255,.05)",borderRadius:999,padding:4}}>
            {[["map","🗺 Map"],["upload","📸 Report"],["dashboard","📊 Analytics"]].map(([id,label])=>(
              <button key={id} onClick={()=>setTab(id)} style={{padding:"6px 16px",borderRadius:999,fontSize:13,fontWeight:500,border:"none",cursor:"pointer",transition:"all .2s",background:tab===id?"#6366f1":"transparent",color:tab===id?"#fff":"rgba(255,255,255,.45)"}}>
                {label}
              </button>
            ))}
          </div>
          <div style={{width:36,height:36,borderRadius:"50%",background:"rgba(255,255,255,.05)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:14}}>🌙</div>
        </div>
      </nav>

      <main style={{maxWidth:1200,margin:"0 auto",padding:"24px 16px"}}>
        <AnimatePresence mode="wait">

          {/* MAP TAB */}
          {tab==="map"&&(
            <motion.div key="map" className="space-y-5" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}}>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16}}>
                <StatCard icon="📍" label="Total Reports" value={stats.total} sub="All time" accent="#6366f1"/>
                <StatCard icon="🔴" label="High Risk"     value={stats.high}    sub="Active"   accent="#ef4444"/>
                <StatCard icon="⏳" label="Pending"       value={stats.pending} sub="Awaiting" accent="#f59e0b"/>
                <StatCard icon="✅" label="Resolved"      value={stats.resolved}sub="Fixed"    accent="#22c55e"/>
              </div>

              <div style={{...GLASS,borderRadius:18,padding:16}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
                  <span style={{fontWeight:600,color:"#f1f5f9"}}>Live Damage Map</span>
                  <span style={{fontSize:12,color:"rgba(255,255,255,.25)",fontFamily:"monospace"}}>{reports.length} incidents</span>
                </div>
                <RoadMap reports={reports} selectedId={selected} onSelect={setSelected}/>
              </div>

              <AnimatePresence>
                {sel&&(
                  <motion.div style={{...GLASS,borderRadius:18,padding:20}} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:10}}>
                    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:16}}>
                      <div>
                        <div style={{fontWeight:600,color:"#f1f5f9"}}>{sel.location}</div>
                        <div style={{fontSize:13,color:"rgba(255,255,255,.38)",marginTop:3}}>{sel.type} · by {sel.reporter}</div>
                      </div>
                      <button onClick={()=>setSelected(null)} style={{border:"none",background:"rgba(255,255,255,.05)",color:"rgba(255,255,255,.4)",width:32,height:32,borderRadius:8,cursor:"pointer",fontSize:16}}>✕</button>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:16}}>
                      {[["Risk Score",sel.risk,riskColor(sel.risk)],["Severity",sel.severity,null],["Confidence",`${(sel.confidence*100).toFixed(0)}%`,"#818cf8"],["Status",sel.status,null]].map(([l,v,c])=>(
                        <div key={l} style={{background:"rgba(255,255,255,.03)",borderRadius:12,padding:"10px 12px",textAlign:"center"}}>
                          <div style={{fontSize:11,color:"rgba(255,255,255,.3)",marginBottom:4}}>{l}</div>
                          <div style={{fontWeight:700,fontSize:14,...(c?{color:c}:{color:"rgba(255,255,255,.8)"})}}>{v}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{display:"flex",gap:8}}>
                      {["Reported","In Progress","Resolved"].map(s=>(
                        <button key={s} onClick={()=>setReports(p=>p.map(r=>r.id===sel.id?{...r,status:s}:r))}
                          style={{padding:"7px 14px",borderRadius:999,fontSize:12,fontWeight:500,border:sel.status===s?"none":"1px solid rgba(255,255,255,.1)",background:sel.status===s?"#6366f1":"rgba(255,255,255,.04)",color:sel.status===s?"#fff":"rgba(255,255,255,.45)",cursor:"pointer"}}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* UPLOAD TAB */}
          {tab==="upload"&&(
            <motion.div key="upload" style={{maxWidth:640,margin:"0 auto"}} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}}>
              <div style={{marginBottom:24}}>
                <h1 style={{fontSize:26,fontWeight:700,color:"#f1f5f9",marginBottom:6}}>Report Road Damage</h1>
                <p style={{color:"rgba(255,255,255,.38)",fontSize:14}}>Upload a photo and our AI will detect and classify damage automatically.</p>
              </div>
              <div style={{...GLASS,borderRadius:20,padding:24,marginBottom:16}}>
                <UploadZone onDetect={handleDetect}/>
              </div>
              <div style={{...GLASS,borderRadius:20,padding:20}}>
                <div style={{fontWeight:600,color:"#f1f5f9",fontSize:13,marginBottom:14}}>How it works</div>
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  {[["📸","Upload photo","Take or select a road image from your device"],
                    ["🤖","AI Analysis","YOLOv8 model detects potholes & cracks with bounding boxes"],
                    ["📊","Risk Score","Severity, frequency and time compute a 0–100 risk score"],
                    ["📍","Auto-Location","GPS is captured and pinned to the live damage map"]].map(([i,t,d])=>(
                    <div key={t} style={{display:"flex",gap:12}}>
                      <span style={{fontSize:20,width:28,flexShrink:0}}>{i}</span>
                      <div><div style={{fontSize:13,fontWeight:500,color:"rgba(255,255,255,.75)"}}>{t}</div><div style={{fontSize:12,color:"rgba(255,255,255,.38)",marginTop:2}}>{d}</div></div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* DASHBOARD TAB */}
          {tab==="dashboard"&&(
            <motion.div key="dashboard" style={{display:"flex",flexDirection:"column",gap:20}} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <h1 style={{fontSize:26,fontWeight:700,color:"#f1f5f9"}}>Analytics Dashboard</h1>
                <span style={{fontSize:12,color:"rgba(255,255,255,.28)",fontFamily:"monospace",...GLASS,padding:"6px 14px",borderRadius:999}}>Last 30 days</span>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16}}>
                {/* Area chart */}
                <div style={{...GLASS,borderRadius:18,padding:20}}>
                  <div style={{fontSize:13,color:"rgba(255,255,255,.45)",marginBottom:16}}>Reports vs Resolved</div>
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart data={TREND_DATA} margin={{top:5,right:5,left:-20,bottom:0}}>
                      <defs>
                        <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={.35}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient>
                        <linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#22c55e" stopOpacity={.35}/><stop offset="95%" stopColor="#22c55e" stopOpacity={0}/></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.05)"/>
                      <XAxis dataKey="month" tick={{fill:"rgba(255,255,255,.28)",fontSize:11}} axisLine={false} tickLine={false}/>
                      <YAxis tick={{fill:"rgba(255,255,255,.28)",fontSize:11}} axisLine={false} tickLine={false}/>
                      <Tooltip contentStyle={{background:"#0f172a",border:"1px solid rgba(255,255,255,.1)",borderRadius:12,color:"#fff",fontSize:13}}/>
                      <Area type="monotone" dataKey="reports"  stroke="#6366f1" strokeWidth={2} fill="url(#rg)" name="Reported"/>
                      <Area type="monotone" dataKey="resolved" stroke="#22c55e" strokeWidth={2} fill="url(#gg)" name="Resolved"/>
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                {/* Pie */}
                <div style={{...GLASS,borderRadius:18,padding:20}}>
                  <div style={{fontSize:13,color:"rgba(255,255,255,.45)",marginBottom:12}}>Damage Types</div>
                  <ResponsiveContainer width="100%" height={130}>
                    <PieChart>
                      <Pie data={TYPE_DATA} cx="50%" cy="50%" innerRadius={32} outerRadius={58} dataKey="value" paddingAngle={4}>
                        {TYPE_DATA.map((d,i)=><Cell key={i} fill={d.color}/>)}
                      </Pie>
                      <Tooltip contentStyle={{background:"#0f172a",border:"1px solid rgba(255,255,255,.1)",borderRadius:12,fontSize:13}}/>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{marginTop:8,display:"flex",flexDirection:"column",gap:8}}>
                    {TYPE_DATA.map(d=>(
                      <div key={d.name} style={{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:12}}>
                        <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{width:8,height:8,borderRadius:"50%",background:d.color,display:"inline-block"}}/><span style={{color:"rgba(255,255,255,.45)"}}>{d.name}</span></div>
                        <span style={{fontWeight:600,color:"rgba(255,255,255,.8)"}}>{d.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Reports list */}
              <div style={{...GLASS,borderRadius:18,padding:20}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:12}}>
                  <span style={{fontWeight:600,color:"#f1f5f9"}}>All Reports</span>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    {["all","high","medium","low"].map(s=>(
                      <button key={s} onClick={()=>setFilterSev(s)} style={{padding:"5px 12px",borderRadius:999,fontSize:11,fontWeight:500,border:"none",cursor:"pointer",background:filterSev===s?"#6366f1":"rgba(255,255,255,.06)",color:filterSev===s?"#fff":"rgba(255,255,255,.4)"}}>
                        {s==="all"?"All":s.charAt(0).toUpperCase()+s.slice(1)}
                      </button>
                    ))}
                    <div style={{width:1,background:"rgba(255,255,255,.08)"}}/>
                    {["all","Reported","In Progress","Resolved"].map(s=>(
                      <button key={s} onClick={()=>setFilterStat(s)} style={{padding:"5px 12px",borderRadius:999,fontSize:11,fontWeight:500,border:"none",cursor:"pointer",background:filterStat===s?"#7c3aed":"rgba(255,255,255,.06)",color:filterStat===s?"#fff":"rgba(255,255,255,.4)"}}>
                        {s==="all"?"All Status":s}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:8,maxHeight:380,overflowY:"auto",paddingRight:4}}>
                  {filtered.length===0
                    ? <p style={{textAlign:"center",color:"rgba(255,255,255,.25)",padding:"40px 0",fontSize:13}}>No reports match filters</p>
                    : filtered.map(r=><ReportRow key={r.id} report={r} selected={selected===r.id} onClick={()=>{setSelected(r.id);setTab("map");}}/>)
                  }
                </div>
              </div>

              {/* Danger zones */}
              <div style={{...GLASS,borderRadius:18,padding:20}}>
                <div style={{fontWeight:600,color:"#f1f5f9",marginBottom:16}}>⚠️ Top Danger Zones</div>
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  {[...reports].sort((a,b)=>b.risk-a.risk).slice(0,5).map((r,i)=>(
                    <div key={r.id} style={{display:"flex",alignItems:"center",gap:12}}>
                      <span style={{color:"rgba(255,255,255,.2)",fontFamily:"monospace",fontSize:12,width:14}}>{i+1}</span>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                          <span style={{fontSize:13,color:"rgba(255,255,255,.65)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.location}</span>
                          <span style={{fontWeight:700,fontSize:13,marginLeft:8,flexShrink:0,color:riskColor(r.risk)}}>{r.risk}</span>
                        </div>
                        <div style={{height:5,background:"rgba(255,255,255,.06)",borderRadius:999,overflow:"hidden"}}>
                          <div style={{height:"100%",borderRadius:999,width:`${r.risk}%`,background:riskColor(r.risk)}}/>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
