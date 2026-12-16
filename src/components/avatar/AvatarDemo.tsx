import { useState } from 'react';
const roles=['Customer support','Sales','Education','Healthcare','Training'];
// TODO: inferred from build — local illustration, no live avatar session.
export default function AvatarDemo(){const [role,setRole]=useState(roles[0]);const [active,setActive]=useState(false);
return <div className="demo"><div className="role-list" aria-label="Avatar roles">{roles.map(item=><button key={item} aria-pressed={item===role} onClick={()=>{setRole(item);setActive(false);}}>{item}</button>)}</div><div className="avatar-placeholder" aria-hidden="true"><span>{role[0]}</span></div><h3>{role}</h3><button onClick={()=>setActive(v=>!v)}>{active?'End local preview':'Start local preview'}</button><p role="status">{active?'Local preview active. No audio or video is transmitted.':'Illustrative avatar placeholder. Live service not connected.'}</p></div>;}
