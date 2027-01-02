"use client";

import { useState } from "react";
import OperationsDemo from "../components/operations-demo";
import {
  Activity, ArrowRight, Building2, CheckCircle2, Database,
  ClipboardCheck, Factory, FileCheck2, Gauge, HardHat, LayoutDashboard,
  LockKeyhole, Menu, ShieldCheck, Users, Workflow, X
} from "lucide-react";

type View = "overview" | "workforce" | "compliance" | "facilities" | "operations";

const metrics = [
  { label: "Active workforce", value: "1,284", change: "+4.8%", icon: Users },
  { label: "SOP compliance", value: "96.4%", change: "+2.1%", icon: ClipboardCheck },
  { label: "Open work orders", value: "38", change: "12 priority", icon: Workflow },
  { label: "Facilities online", value: "12 / 12", change: "All reporting", icon: Factory }
];

const tasks = [
  { name: "North Flow Station — daily inspection", team: "Field Operations", owner: "A. Ibrahim", due: "09:30", status: "Awaiting verification" },
  { name: "Generator maintenance checklist", team: "Engineering", owner: "M. Okafor", due: "10:00", status: "In progress" },
  { name: "Permit-to-work documentation review", team: "HSE", owner: "S. Bello", due: "11:30", status: "Submitted" },
  { name: "Terminal shift handover", team: "Terminal Operations", owner: "T. James", due: "12:00", status: "Verified" }
];

const facilities = [
  { name: "North Flow Station", type: "Production facility", region: "Niger Delta", status: "Operational", score: "98%" },
  { name: "Atlantic Offshore Platform", type: "Offshore asset", region: "Gulf of Guinea", status: "Operational", score: "96%" },
  { name: "Eastern Export Terminal", type: "Export terminal", region: "Eastern corridor", status: "Operational", score: "94%" },
  { name: "Central Processing Plant", type: "Processing facility", region: "Central operations", status: "Operational", score: "97%" }
];

function Logo(){return <div style={{display:"flex",alignItems:"center",gap:11}}><div style={{width:38,height:38,borderRadius:11,display:"grid",placeItems:"center",background:"linear-gradient(145deg,#f0ca78,#b77e26)",color:"#0b1724",fontWeight:950,fontSize:21}}>P</div><div><div style={{fontWeight:900,letterSpacing:3,fontSize:16}}>PETRUS</div><div style={{fontSize:9,letterSpacing:1.8,color:"#91a4b9"}}>ENTERPRISE OPERATIONS</div></div></div>}

export default function ExperienceCentre(){
  const [view,setView]=useState<View>("overview");
  const [tourOpen,setTourOpen]=useState(false);
  const nav:[View,string,typeof LayoutDashboard][]=[
    ["overview","Executive overview",LayoutDashboard],
    ["workforce","Workforce",Users],
    ["compliance","SOP & compliance",FileCheck2],
    ["facilities","Facilities",Building2],
    ["operations","Task & KPI simulation",Activity]
  ];
  const title=nav.find(n=>n[0]===view)?.[1] ?? "Executive overview";
  return <main>
    <div style={{borderBottom:"1px solid #24364b",background:"rgba(7,17,30,.92)"}}>
      <div className="shell" style={{height:76,display:"flex",alignItems:"center",justifyContent:"space-between",gap:20}}>
        <a href="#" aria-label="PETRUS home"><Logo/></a>
        <div className="eyebrow" style={{display:"flex",alignItems:"center",gap:8}}><span style={{width:7,height:7,borderRadius:10,background:"#58c58b"}}/> Interactive product experience</div>
        <a className="btn" href="mailto:info@highvaluesolutions.net?subject=PETRUS%20Deployment%20Enquiry">Request deployment <ArrowRight size={15}/></a>
      </div>
    </div>

    <section className="grid-bg" style={{padding:"78px 0 60px",borderBottom:"1px solid #20334a",background:"radial-gradient(ellipse at 80% 0%,rgba(34,87,124,.32),transparent 45%)"}}>
      <div className="shell hero-grid" style={{display:"grid",gridTemplateColumns:"minmax(0,1.05fr) minmax(300px,.95fr)",gap:42,alignItems:"center"}}>
        <div>
          <div className="eyebrow" style={{marginBottom:18}}>Institutional intelligence. Operational control.</div>
          <h1 style={{fontSize:"clamp(42px,6vw,68px)",lineHeight:1.02,letterSpacing:-2.7,margin:"0 0 22px",maxWidth:720}}>One operating system for your <span style={{color:"#e3b85f"}}>entire enterprise.</span></h1>
          <p className="muted" style={{fontSize:17,lineHeight:1.75,maxWidth:650}}>Coordinate people, facilities, procedures, approvals and management visibility across complex oil and gas organisations — on infrastructure you control.</p>
          <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:28}}>
            <a className="btn" href="#demo">Explore the live demo <ArrowRight size={16}/></a>
            <a className="btn-ghost" href="#architecture">Understand deployment</a>
          </div>
          <div style={{display:"flex",gap:18,flexWrap:"wrap",marginTop:26,color:"#91a4b9",fontSize:12}}>
            <span style={{display:"flex",gap:7,alignItems:"center"}}><ShieldCheck size={15} color="#d6a64b"/> Customer-owned runtime</span>
            <span style={{display:"flex",gap:7,alignItems:"center"}}><LockKeyhole size={15} color="#d6a64b"/> Data sovereignty</span>
            <span style={{display:"flex",gap:7,alignItems:"center"}}><Activity size={15} color="#d6a64b"/> Modular architecture</span>
          </div>
        </div>
        <div className="panel" style={{padding:22,boxShadow:"0 30px 90px #0007"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}><div><div className="eyebrow">PETRUS command view</div><div style={{fontSize:18,fontWeight:750,marginTop:7}}>Enterprise snapshot</div></div><span className="pill">SAMPLE DATA</span></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            {metrics.map((m)=>{const Icon=m.icon;return <div key={m.label} style={{padding:15,background:"#091827",border:"1px solid #24384e",borderRadius:12}}><Icon size={17} color="#d6a64b"/><div className="metric" style={{marginTop:12}}>{m.value}</div><div style={{fontSize:11,color:"#a1b2c4",marginTop:4}}>{m.label}</div><div style={{fontSize:10,color:"#74c99a",marginTop:9}}>{m.change}</div></div>})}
          </div>
          <div style={{marginTop:14,padding:14,background:"#091827",borderRadius:12,border:"1px solid #24384e"}}>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:13}}><span>Operational readiness</span><strong style={{color:"#e5c27d"}}>96.4%</strong></div>
            <div style={{height:7,background:"#26394d",borderRadius:9,overflow:"hidden"}}><div style={{width:"96.4%",height:"100%",background:"linear-gradient(90deg,#a8752d,#e5c27d)",borderRadius:9}}/></div>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#8196ab",marginTop:9}}><span>Across 12 demonstration facilities</span><span>Illustrative</span></div>
          </div>
        </div>
      </div>
    </section>

    <section id="demo" style={{padding:"66px 0 76px"}}>
      <div className="shell">
        <div style={{display:"flex",justifyContent:"space-between",gap:20,alignItems:"end",flexWrap:"wrap",marginBottom:24}}>
          <div><div className="eyebrow">Explore the platform</div><h2 style={{fontSize:34,letterSpacing:-1,margin:"10px 0"}}>Inside the PETRUS experience</h2><p className="muted" style={{margin:0,lineHeight:1.6}}>Navigate a fictional energy company workspace. All records and metrics below are synthetic demonstration data.</p></div>
          <button className="btn-ghost" onClick={()=>setTourOpen(true)}> <Menu size={15}/> Guided tour</button>
        </div>
        <div className="panel" style={{overflow:"hidden"}}>
          <div className="demo-layout" style={{display:"flex",minHeight:620}}>
            <aside className="demo-sidebar" style={{width:230,flexShrink:0,background:"#091725",borderRight:"1px solid #26394f",padding:18,display:"flex",flexDirection:"column"}}>
              <div style={{fontSize:10,color:"#8fa2b6",letterSpacing:1.5,margin:"4px 0 18px"}}>DEMO ORGANISATION</div>
              <div style={{fontWeight:750,fontSize:14,marginBottom:5}}>Asterion Energy Group</div><div className="muted" style={{fontSize:10,marginBottom:28}}>Multi-facility operator · Sample</div>
              <div className="demo-nav" style={{display:"grid",gap:5}}>
                {nav.map(([id,label,Icon])=><button key={id} aria-pressed={view===id} onClick={()=>setView(id)} style={{display:"flex",alignItems:"center",gap:10,textAlign:"left"}}><Icon size={16}/>{label}</button>)}
              </div>
              <div style={{marginTop:"auto",paddingTop:20,borderTop:"1px solid #26394f"}}><div className="pill"><span style={{width:6,height:6,background:"#59c78e",borderRadius:10,marginRight:7}}/> DEMO ENVIRONMENT</div><p style={{fontSize:10,color:"#8296aa",lineHeight:1.5}}>No live company data. No customer system connection.</p></div>
            </aside>
            <section style={{padding:24,flex:1,minWidth:0}}>
              <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap",marginBottom:23}}>
                <div><div className="eyebrow">ASTERION ENERGY GROUP / DEMO</div><h3 style={{fontSize:24,margin:"7px 0 0"}}>{title}</h3></div>
                <div className="pill">02 JAN 2027 · SIMULATED</div>
              </div>
              {view==="overview"&&<><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10,marginBottom:20}}>{metrics.map(m=><div key={m.label} style={{background:"#0a1928",border:"1px solid #273b50",padding:13,borderRadius:10}}><div className="muted" style={{fontSize:10}}>{m.label}</div><div style={{fontSize:24,fontWeight:800,marginTop:9}}>{m.value}</div></div>)}</div><div className="panel" style={{padding:16}}><div style={{fontWeight:700,marginBottom:13}}>Priority operational activities</div>{tasks.map((t,i)=><div key={t.name} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto",gap:10,padding:"13px 0",borderTop:"1px solid #24384e"}}><div><div style={{fontSize:12,fontWeight:650}}>{t.name}</div><div className="muted" style={{fontSize:10,marginTop:5}}>{t.team} · {t.owner}</div></div><div style={{textAlign:"right"}}><div className="muted" style={{fontSize:10}}>{t.due}</div><div style={{fontSize:10,color:t.status==="Verified"?"#75c99a":"#e4c17a",marginTop:5}}>{t.status}</div></div></div>)}</div></>}
              {view==="workforce"&&<><div className="panel" style={{padding:16,marginBottom:14}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><div className="muted" style={{fontSize:11}}>Registered employees</div><div className="metric">1,284</div></div><Users color="#d6a64b" size={28}/></div><div style={{display:"flex",gap:10,marginTop:15,flexWrap:"wrap"}}>{["Field operations · 412","Engineering · 286","HSE · 174","Finance & Admin · 96"].map(x=><span className="pill" key={x}>{x}</span>)}</div></div><div className="panel" style={{padding:16}}><strong style={{fontSize:13}}>Workforce activity</strong>{["Attendance and shift records","Department and reporting lines","Role-based employee access","Facility-level workforce distribution"].map(x=><div key={x} style={{display:"flex",gap:10,alignItems:"center",padding:"13px 0",borderBottom:"1px solid #25394d",fontSize:12}}><CheckCircle2 size={15} color="#75c99a"/>{x}</div>)}</div></>}
              {view==="compliance"&&<><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:10,marginBottom:15}}>{[{v:"96.4%",l:"Verified compliance"},{v:"142",l:"Tasks assigned"},{v:"08",l:"Awaiting review"}].map(x=><div className="panel" key={x.l} style={{padding:15}}><div className="metric">{x.v}</div><div className="muted" style={{fontSize:10,marginTop:5}}>{x.l}</div></div>)}</div><div className="panel" style={{padding:16}}><strong style={{fontSize:13}}>Illustrative SOP lifecycle</strong>{["Department head publishes controlled SOP","Supervisor assigns shift-based tasks","Employee completes task and submits evidence","Supervisor verifies or returns for correction","Verified outcomes contribute to KPI reporting"].map((x,i)=><div key={x} style={{display:"flex",gap:12,padding:"14px 0",borderBottom:"1px solid #25394d"}}><span style={{width:24,height:24,borderRadius:20,background:"#26394c",color:"#e6c27b",display:"grid",placeItems:"center",fontSize:11}}>{i+1}</span><span style={{fontSize:12,lineHeight:1.6}}>{x}</span></div>)}</div></>}
              {view==="facilities"&&<div className="panel" style={{padding:16}}><strong style={{fontSize:13}}>Facility register</strong>{facilities.map(f=><div key={f.name} style={{padding:"14px 0",borderBottom:"1px solid #26394f",display:"flex",justifyContent:"space-between",gap:12,alignItems:"center"}}><div><div style={{fontSize:12,fontWeight:700}}>{f.name}</div><div className="muted" style={{fontSize:10,marginTop:5}}>{f.type} · {f.region}</div></div><div style={{textAlign:"right"}}><div style={{fontSize:11,color:"#75c99a"}}>{f.status}</div><div style={{fontSize:11,color:"#e5c27d",marginTop:5}}>Readiness {f.score}</div></div></div>)}</div>}
              {view==="operations"&&<OperationsDemo/>}
              <div style={{fontSize:10,color:"#71869c",marginTop:15}}>Demonstration only. Features and values shown are illustrative and do not represent a live customer installation.</div>
            </section>
          </div>
        </div>
      </div>
    </section>

    <section id="architecture" style={{padding:"70px 0",background:"#0b1928",borderTop:"1px solid #24364b",borderBottom:"1px solid #24364b"}}>
      <div className="shell">
        <div className="eyebrow">Designed around customer ownership</div><h2 style={{fontSize:34,letterSpacing:-1,margin:"10px 0 14px"}}>Your infrastructure remains yours.</h2><p className="muted" style={{maxWidth:760,lineHeight:1.7}}>The public experience centre is a product showcase. Customer production installations run separately on customer-controlled on-premises or private-cloud infrastructure.</p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:13,marginTop:25}}>
          {[{icon:HardHat,title:"Customer-hosted runtime",text:"Run PETRUS on your own servers or private cloud."},{icon:Database,title:"Customer-owned data",text:"Operational database, files, identities and audit records stay under your control."},{icon:ShieldCheck,title:"Controlled connectivity",text:"Optional gateways and integrations are explicitly configured and secured."},{icon:Gauge,title:"Modular deployment",text:"Configure capabilities around your organisation and operating model."}].map(x=>{const Icon=x.icon;return <div className="panel" key={x.title} style={{padding:19}}><Icon color="#d6a64b" size={22}/><div style={{fontWeight:700,marginTop:15}}>{x.title}</div><p className="muted" style={{fontSize:12,lineHeight:1.65,marginBottom:0}}>{x.text}</p></div>})}
        </div>
      </div>
    </section>
    <section style={{padding:"70px 0"}}><div className="shell panel" style={{padding:"34px 28px",display:"flex",justifyContent:"space-between",gap:25,alignItems:"center",flexWrap:"wrap"}}><div><div className="eyebrow">Take the next step</div><h2 style={{fontSize:30,margin:"10px 0"}}>See PETRUS configured for your organisation.</h2><p className="muted" style={{margin:0,lineHeight:1.6}}>Talk to HighValue Solutions about a private demonstration, architecture review or deployment assessment.</p></div><a className="btn" href="mailto:info@highvaluesolutions.net?subject=PETRUS%20Private%20Demonstration">Request a private demo <ArrowRight size={16}/></a></div></section>
    <footer style={{borderTop:"1px solid #24364b",padding:"25px 0",color:"#8296aa",fontSize:11}}><div className="shell" style={{display:"flex",justifyContent:"space-between",gap:15,flexWrap:"wrap"}}><span>© 2027 PETRUS · A HighValue Solutions product</span><span>Public demo · Synthetic data · Separate from customer installations</span></div></footer>

    {tourOpen&&<div role="dialog" aria-modal="true" aria-labelledby="tour-title" style={{position:"fixed",inset:0,background:"#000b",display:"grid",placeItems:"center",padding:20,zIndex:10}}><div className="panel" style={{maxWidth:480,width:"100%",padding:25}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div className="eyebrow">Guided product tour</div><button aria-label="Close tour" className="btn-ghost" onClick={()=>setTourOpen(false)}><X size={16}/></button></div><h3 id="tour-title" style={{fontSize:24}}>Explore PETRUS in four steps</h3><ol style={{paddingLeft:20,color:"#bdc9d6",lineHeight:2,fontSize:13}}><li>Start with the executive overview and operating metrics.</li><li>Explore workforce structure and attendance visibility.</li><li>Review the SOP and supervisor verification lifecycle.</li><li>Inspect the multi-facility operating picture.</li></ol><button className="btn" onClick={()=>{setView("overview");setTourOpen(false);document.getElementById("demo")?.scrollIntoView({behavior:"smooth"})}}>Start exploring <ArrowRight size={15}/></button></div></div>}
  </main>;
}
