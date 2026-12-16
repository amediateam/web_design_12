import {useState} from 'react';
import {Link} from 'react-router-dom';
import '../styles/design-v4.css';
const content={
 '/':{heading:'Give digital conversations a human dimension.',body:'Explore avatar use cases, developer workflows and usage-based plans in this independent prototype.'},
 '/api':{heading:'Developer integration overview',body:'A conceptual sequence for a real-time video conversation.'},
 '/pricing':{heading:'Monthly usage estimate',body:'Historical public rates. Estimates only; enterprise pricing excluded.'}
} as const;
export default function DesignLabV4({path}:{path:keyof typeof content}){
 const [open,setOpen]=useState(false),[motion,setMotion]=useState(false);const data=content[path];
 return <div className="v4-renderer" data-variant={path==='/'?'home':path.slice(1)}><header className="v4-header"><Link to="/">Avatar study</Link><button aria-controls="v4-nav" aria-expanded={open} onClick={()=>setOpen(!open)}>Menu</button><nav id="v4-nav" aria-label="Experimental navigation" data-open={open}><Link to="/?renderer=v4">Home</Link><Link to="/api?renderer=v4">Developers</Link><Link to="/pricing?renderer=v4">Pricing</Link></nav></header><main className="v4-main"><section className="v4-hero"><h1>{data.heading}</h1><p>{data.body}</p><p className="v4-notice">Independent typography and geometry experiment. Inter if available locally; fallback metrics are not glyph parity. <Link to={path}>Return to accepted V3</Link></p></section><section className="v4-motion"><h2>Motion timing laboratory</h2><p>Independent sample using an observed easing and duration, not the original timeline.</p><button onClick={()=>setMotion(v=>!v)}>Toggle motion sample</button><div aria-hidden="true" className="v4-motion-dot" data-active={motion}/></section></main></div>;
}
