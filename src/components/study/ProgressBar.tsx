import {useId} from 'react';
export default function ProgressBar({value}:{value:number}){const id=useId();const safe=Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;return <div className="study-progress"><label htmlFor={id}>Preview completion</label><progress id={id} max={100} value={safe}/><span>{safe}%</span></div>;}
