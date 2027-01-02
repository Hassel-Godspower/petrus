import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { companies, facilities, departments, companyModules, companyRoles } from "@/lib/schema";
export const dynamic = "force-dynamic";
export default async function CompanyDetail({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const c=(await db.select().from(companies).where(eq(companies.id,id)).limit(1))[0];
  if(!c) notFound();
  const [fs,ds,ms,rs]=await Promise.all([
    db.select().from(facilities).where(eq(facilities.companyId,id)).orderBy(asc(facilities.name)),
    db.select().from(departments).where(eq(departments.companyId,id)).orderBy(asc(departments.name)),
    db.select().from(companyModules).where(eq(companyModules.companyId,id)),
    db.select().from(companyRoles).where(eq(companyRoles.companyId,id)),
  ]);
  const portalPath=`/portal/${c.slug}`;
  const staffUrl=c.publicBaseUrl?c.publicBaseUrl.replace(/\/+$/,"")+portalPath:portalPath;
  return <main style={{maxWidth:1000,margin:"0 auto",padding:"36px 22px"}}>
    <Link href="/companies" style={{color:"#9aabc0"}}>← Company environments</Link>
    <section className="panel" style={{padding:28,marginTop:24}}>
      <small style={{color:"#d6a64b"}}>INSTITUTION APPLICATION</small><h1>{c.name}</h1>
      <p style={{color:"#9aabc0"}}>{c.legalName||c.name} · {c.country} · {c.operatingModel}</p>
      <h2>Employee portal</h2><p><a href={staffUrl} style={{color:"#d6a64b"}}>{staffUrl}</a></p>
      <p style={{color:"#9aabc0"}}>Access mode: {c.accessMode} · Portal: {c.portalEnabled?"enabled":"disabled"}</p>
      <h2>Facilities ({fs.length})</h2><ul>{fs.map(f=><li key={f.id}>{f.name} ({f.code}) — {f.type}</li>)}</ul>
      <h2>Departments ({ds.length})</h2><ul>{ds.map(d=><li key={d.id}>{d.name} ({d.code})</li>)}</ul>
      <h2>Modules ({ms.length})</h2><ul>{ms.map(m=><li key={m.id}>{m.moduleKey} — {m.status}</li>)}</ul>
      <h2>Roles ({rs.length})</h2><ul>{rs.map(r=><li key={r.id}>{r.name}</li>)}</ul>
    </section>
  </main>;
}
