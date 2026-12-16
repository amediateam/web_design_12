import {useCarousel} from '../../hooks/useCarousel';
const items=['Guide','Tutor','Assistant','Host'];
export default function SlottedFaceCarousel(){const {index,move}=useCarousel(items.length);return <section className="study-card" aria-label="Avatar carousel"><h3>Avatar carousel</h3><div className="study-avatar" aria-hidden="true">{items[index][0]}</div><p role="status">{items[index]} ({index+1}/{items.length})</p><div className="role-list"><button onClick={()=>move(-1)}>Previous avatar</button><button onClick={()=>move(1)}>Next avatar</button></div></section>;}
