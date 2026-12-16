import {useCarousel} from '../../hooks/useCarousel';
const categories=['Education','Retail','Training','Services'];
// Generic categories, not third-party partner logos or endorsements.
export default function LogosCarousel(){const {index,move}=useCarousel(categories.length);return <section className="study-card"><h3>Example sectors</h3><p role="status">{categories[index]}</p><button onClick={()=>move(1)}>Next sector</button></section>;}
