import {useState} from 'react';
import AgentFlow from '../components/study/AgentFlow';
import HalfTone from '../components/study/HalfTone';
import ProgressBar from '../components/study/ProgressBar';
import SlottedFaceCarousel from '../components/study/SlottedFaceCarousel';
import LogosCarousel from '../components/study/LogosCarousel';
export default function ComponentLab(){const [value,setValue]=useState(25);return <section className="section"><h1>Component laboratory</h1><p>Independent prototypes, not original component behavior.</p><HalfTone/><div className="cards"><AgentFlow/><SlottedFaceCarousel/><LogosCarousel/><section className="study-card"><h3>Progress</h3><label htmlFor="preview-value">Set completion</label><input id="preview-value" type="range" min={0} max={100} value={value} onChange={e=>setValue(e.target.valueAsNumber)}/><ProgressBar value={value}/></section></div></section>;}
