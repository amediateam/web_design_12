import {useState} from 'react';
import {Link} from 'react-router-dom';
import '../styles/design-v41.css';
const content={
 '/':{heading:'Bring conversations to life.',body:'Explore avatar use cases, developer workflows and usage-based plans in this independent prototype.'},
 '/api':{heading:'Build real-time video conversations with an interactive digital avatar',body:'A conceptual sequence for a real-time video conversation.'},
 '/pricing':{heading:'Estimate monthly costs for interactive video in your application',body:'Historical public rates. Estimates only; enterprise pricing excluded.'}
} as const;
export default function DesignLabV41({path}:{path:keyof typeof content}){
 const [open,setOpen]=useState(false),[motion,setMotion]=useState(false);const data=content[path];
 return <div className="v41-renderer" data-variant={path==='/'?'home':path.slice(1)}><header className="v41-header"><Link to="/">Avatar study</Link><button aria-controls="v41-nav" aria-expanded={open} onClick={()=>setOpen(!open)}>Menu</button><nav id="v41-nav" aria-label="Experimental navigation" data-open={open}><Link to="/?renderer=v41">Home</Link><Link to="/api?renderer=v41">Developers</Link><Link to="/pricing?renderer=v41">Pricing</Link>{path==='/pricing'&&<Link to="/docs">Docs</Link>}</nav></header><main className="v41-main"><section className="v41-hero"><h1>{data.heading}</h1><p>{data.body}</p><p className="v41-notice">Independent text and typography experiment; natural line wrapping, not original copy. Inter if available locally; fallback metrics are not glyph parity. <Link to={path}>Return to accepted V3</Link></p></section><section className="v41-motion"><h2>Motion timing laboratory</h2><p>Independent sample using an observed easing and duration, not the original timeline.</p><button onClick={()=>setMotion(v=>!v)}>Toggle motion sample</button><div aria-hidden="true" className="v41-motion-dot" data-active={motion}/></section></main></div>;
}
