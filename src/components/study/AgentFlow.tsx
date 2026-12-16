import {useState} from 'react';
const stages=['Input','Interpretation','Response','Presentation'];
// Independent educational model; original state machine remains HOLD.
export default function AgentFlow(){const [step,setStep]=useState(0);return <section className="study-card"><h3>Agent flow</h3><ol className="flow-steps">{stages.map((name,i)=><li key={name}><button aria-current={step===i?'step':undefined} onClick={()=>setStep(i)}>{name}</button></li>)}</ol><p role="status">Stage {step+1}: {stages[step]}</p><button onClick={()=>setStep(v=>(v+1)%stages.length)}>Next stage</button></section>;}
