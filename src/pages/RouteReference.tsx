import { origin } from '../config/routes';
// TODO: inferred from build — route placeholder; content not recovered.
export default function RouteReference({path,title}:{path:string;title:string}){return <section className="section"><h1>{title}</h1><p>This route is registered from public navigation. Its original content and behavior remain unrecovered.</p><a href={origin+path}>Open original public page</a></section>;}
