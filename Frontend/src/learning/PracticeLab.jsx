import React, { useState } from "react";

const files = {
  "/srv/payments/logs/app.log": "INFO service healthy",
  "/tmp/logs/app.log": "WARN fixture is not the payment service",
};
const rows = [
  { name: "Asha", active: true, score: 82 },
  { name: "Rohan", active: false, score: 91 },
  { name: "Meera", active: true, score: 63 },
  { name: "Kabir", active: true, score: 75 },
  { name: "Isha", active: false, score: 55 },
];
export function resolveFixture(cwd, path) {
  if (!["/srv/payments", "/tmp"].includes(cwd) ||
      !["logs/app.log", "/srv/payments/logs/app.log", "/logs/app.log"].includes(path)) return null;
  return path.startsWith("/") ? path : cwd + "/" + path;
}
export function gridColumns(width, mode) {
  return mode === "fixed" ? 3 : Math.max(1, Math.floor((width + 16) / 156));
}
export function queryFixture(active, threshold, sort) {
  return rows.filter(row => (active === "all" || row.active === (active === "active")) && row.score >= threshold)
    .sort((a,b) => sort === "desc" ? b.score-a.score : a.score-b.score);
}
function HealthLab() {
  const [cwd,setCwd]=useState("/srv/payments"), [path,setPath]=useState("logs/app.log");
  const resolved=resolveFixture(cwd,path);
  const success=resolved === "/srv/payments/logs/app.log";
  return <>
    <p>Start the same log check from two working directories. Find the path that always reads the payment service log.</p>
    <div className="al-lab-controls">
      <label>Working directory<select aria-label="Working directory" value={cwd} onChange={e=>setCwd(e.target.value)}><option>/srv/payments</option><option>/tmp</option></select></label>
      <label>Log path<select aria-label="Log path" value={path} onChange={e=>setPath(e.target.value)}><option>logs/app.log</option><option>/srv/payments/logs/app.log</option><option>/logs/app.log</option></select></label>
    </div>
    <div className="al-lab-output"><code>Resolved: {resolved}</code><br/>{files[resolved] || "ERROR file not found"}<br/><strong>{success?"Correct service log":"Wrong or missing service log"}</strong></div>
    <p>Change the working directory again. An absolute path does not depend on it.</p>
  </>;
}
function GridLab() {
  const [width,setWidth]=useState(320), [mode,setMode]=useState("fixed");
  const columns=gridColumns(width,mode), minimum=mode==="fixed"?200:140;
  const overflow=columns*minimum+16*(columns-1)>width;
  return <>
    <p>Resize the simulated container and compare three fixed columns with an adaptive grid.</p>
    <div className="al-lab-controls">
      <label>Container width ({width}px)<input type="range" min="280" max="640" step="20" value={width} onChange={e=>setWidth(Number(e.target.value))}/></label>
      <label>Layout<select aria-label="Layout" value={mode} onChange={e=>setMode(e.target.value)}><option value="fixed">Fixed 3 × 200px</option><option value="auto">Adaptive, min 140px</option></select></label>
    </div>
    <div className="al-grid-sandbox"><div className="al-grid-model" style={{width:width+"px",gridTemplateColumns: "repeat("+columns+",minmax("+minimum+"px,1fr))"}}>
      {["HTML","CSS","HTTP","SQL","Linux","Git"].map(name=><span key={name}>{name}</span>)}
    </div></div>
    <p className="al-lab-output">{columns} columns · {overflow?"Horizontal overflow":"Fits the simulated container"}</p>
    <p>The preview area may scroll on a narrow phone; the result describes the selected simulated width.</p>
  </>;
}
function SqlLab() {
  const [active,setActive]=useState("all"), [threshold,setThreshold]=useState(0), [sort,setSort]=useState("asc");
  const result=queryFixture(active,threshold,sort);
  return <>
    <p>Use the controls to return only active learners scoring 70 or higher, highest score first.</p>
    <div className="al-lab-controls">
      <label>Status<select aria-label="Status" value={active} onChange={e=>setActive(e.target.value)}><option value="all">All</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
      <label>Minimum score<select aria-label="Minimum score" value={threshold} onChange={e=>setThreshold(Number(e.target.value))}><option value="0">0</option><option value="70">70</option><option value="90">90</option></select></label>
      <label>Order<select aria-label="Order" value={sort} onChange={e=>setSort(e.target.value)}><option value="asc">Lowest first</option><option value="desc">Highest first</option></select></label>
    </div>
    <pre className="al-lab-output">SELECT name, active, score FROM learners{active==="all"?"":" WHERE active = "+(active==="active")} {active==="all"?"WHERE":"AND"} score &gt;= {threshold} ORDER BY score {sort.toUpperCase()};</pre>
    <table className="al-lab-table"><thead><tr><th>Learner</th><th>Active</th><th>Score</th></tr></thead><tbody>{result.map(row=><tr key={row.name}><td>{row.name}</td><td>{row.active?"Yes":"No"}</td><td>{row.score}</td></tr>)}</tbody></table>
    <p>{result.length} matching rows · {active==="active"&&threshold===70&&sort==="desc"?"Target query matched":"Adjust the query to match the task"}</p>
  </>;
}
export default function PracticeLab({ lab }) {
  return <section className="al-practice" aria-label="Interactive practice lab">
    <h3>Try it yourself</h3>
    <p className="al-muted">Safe browser simulation · fictional data · no backend command execution</p>
    {lab==="health"?<HealthLab/>:lab==="grid"?<GridLab/>:<SqlLab/>}
  </section>;
}
