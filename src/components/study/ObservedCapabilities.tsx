import {publicObservations as observed} from '../../config/publicObservations';
export default function ObservedCapabilities(){
 return <><section className="section" aria-labelledby="use-cases"><h2 id="use-cases">Publicly documented use cases</h2><div className="cards">{observed.useCases.map(item=><article key={item}><h3>{item}</h3><p>Illustrative use case; no live session is connected.</p></article>)}</div></section>
 <section className="section" aria-labelledby="integration-modes"><h2 id="integration-modes">Integration options</h2><ul>{observed.integrationModes.map(mode=><li key={mode}>{mode}</li>)}</ul><p>SDK languages: {observed.sdk.join(' and ')}.</p><a href={observed.docsSource}>Public source</a></section></>;
}
