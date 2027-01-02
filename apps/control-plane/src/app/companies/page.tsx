"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
type Company = {id:string;name:string;slug:string;country:string;operatingModel:string;status:string};
export default function CompaniesPage() {
  const [rows,setRows]=useState<Company[]>([]);
  const [error,setError]=useState("");
  useEffect(()=>{fetch("/api/companies").then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load companies");setRows(d.companies)}).catch(e=>setError(e.message));},[]);
  return <main style={{maxWidth:1100,margin:"0 auto",padding:"36px 22px"}}>
    <Link href="/" style={{color:"#9aabc0"}}>← PETRUS Home</Link>
    <div style={{display:"flex",justifyContent:"space-between",gap:16,alignItems:"center",margin:"36px 0 24px",flexWrap:"wrap"}}>
      <div><div style={{color:"#d6a64b",fontSize:11,letterSpacing:2}}>APPLICATION GENERATOR</div><h1 style={{fontSize:36}}>Company environments</h1><p style={{color:"#9aabc0"}}>Create and manage institution-specific PETRUS applications.</p></div>
      <Link className="btn" href="/companies/new" style={{textDecoration:"none"}}>＋ Create application</Link>
    </div>
    {error&&<p style={{color:"#f87171"}}>{error}</p>}
    {rows.length===0?<div className="panel" style={{padding:32}}><h2>No company environments yet</h2><p style={{color:"#9aabc0"}}>Create the first institution application to initialize this installation.</p><Link className="btn" href="/companies/new">Start setup</Link></div>:
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:14}}>{rows.map(c=><Link key={c.id} href={`/companies/${c.id}`} className="panel" style={{padding:20,textDecoration:"none",color:"inherit"}}><small style={{color:"#d6a64b"}}>{c.operatingModel.toUpperCase()}</small><h3>{c.name}</h3><p style={{color:"#9aabc0"}}>{c.country} · /{c.slug}</p></Link>)}</div>}
  </main>;
}
