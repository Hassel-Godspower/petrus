"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const modules = ["enterprise_core", "workforce", "documents", "workflow"];
export default function NewCompanyPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [operatingModel, setOperatingModel] = useState("integrated");
  const [facilityName, setFacilityName] = useState("Head Office");
  const [facilityCode, setFacilityCode] = useState("HQ");
  const [accessMode, setAccessMode] = useState("local");
  const [publicBaseUrl, setPublicBaseUrl] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [selected, setSelected] = useState<string[]>(modules);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{staffPortalUrl:string;downloadConfigUrl:string}|null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setCreated(null);
    try {
      const response = await fetch("/api/companies", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({
          name, legalName, country, operatingModel,
          facilities: [{name:facilityName,code:facilityCode,type:"corporate_office",country}],
          departments: [{name:"Administration",code:"ADMIN"}],
          modules: selected, accessMode, publicBaseUrl, customDomain,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Application creation failed");
      setCreated(data.application);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <main style={{maxWidth:900,margin:"0 auto",padding:"36px 22px",color:"#e8eef6"}}>
    <Link href="/companies" style={{color:"#9aabc0"}}>← Company environments</Link>
    <h1 style={{fontSize:34,marginBottom:8}}>Create institutional application</h1>
    <p style={{color:"#9aabc0",lineHeight:1.6}}>Configure the institution, select its initial modules and provision its employee portal.</p>
    <form onSubmit={submit} className="panel" style={{padding:24,marginTop:24}}>
      <h2>Institution details</h2>
      <label className="label">Company name</label><input className="field" required value={name} onChange={e=>setName(e.target.value)} />
      <label className="label">Legal name</label><input className="field" value={legalName} onChange={e=>setLegalName(e.target.value)} />
      <label className="label">Country</label><input className="field" required value={country} onChange={e=>setCountry(e.target.value)} />
      <label className="label">Operating model</label>
      <select className="field" value={operatingModel} onChange={e=>setOperatingModel(e.target.value)}>
        {["upstream","midstream","downstream","integrated"].map(v=><option key={v} value={v}>{v}</option>)}
      </select>
      <h2 style={{marginTop:24}}>Primary facility</h2>
      <label className="label">Facility name</label><input className="field" required value={facilityName} onChange={e=>setFacilityName(e.target.value)} />
      <label className="label">Facility code</label><input className="field" required value={facilityCode} onChange={e=>setFacilityCode(e.target.value)} />
      <h2 style={{marginTop:24}}>Employee access</h2>
      <label className="label">Access mode</label>
      <select className="field" value={accessMode} onChange={e=>setAccessMode(e.target.value)}>
        <option value="local">Local / customer server</option><option value="gateway">Gateway subdomain</option><option value="custom_domain">Customer domain</option>
      </select>
      <label className="label">Public base URL (optional)</label><input className="field" value={publicBaseUrl} onChange={e=>setPublicBaseUrl(e.target.value)} placeholder="https://operations.example.com" />
      {accessMode==="custom_domain" && <><label className="label">Custom domain</label><input className="field" value={customDomain} onChange={e=>setCustomDomain(e.target.value)} placeholder="operations.example.com" /></>}
      <h2 style={{marginTop:24}}>Initial modules</h2>
      <div style={{display:"flex",gap:16,flexWrap:"wrap"}}>
        {["enterprise_core","workforce","documents","workflow","complaints"].map(m=><label key={m}><input type="checkbox" checked={selected.includes(m)} onChange={e=>setSelected(s=>e.target.checked?[...s,m]:s.filter(x=>x!==m))}/> {m.replace(/_/g," ")}</label>)}
      </div>
      {error && <p style={{color:"#f87171"}}>{error}</p>}
      <button disabled={busy} className="btn" style={{marginTop:28,width:"100%",padding:16}}>{busy?"Creating application…":"CREATE APPLICATION"}</button>
    </form>
    {created && <section className="panel" style={{padding:24,marginTop:20}}>
      <h2>Application provisioned</h2><p>Your institutional employee portal is ready.</p>
      <p><a href={created.staffPortalUrl} style={{color:"#d6a64b"}}>{created.staffPortalUrl}</a></p>
      <p><a href={created.downloadConfigUrl} style={{color:"#d6a64b"}}>Download app configuration</a></p>
    </section>}
  </main>;
}
