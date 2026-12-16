import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { routes } from '../../config/routes';
import { useDisclosure } from '../../hooks/useDisclosure';
export default function Layout({children}:{children:ReactNode}){
 const menu=useDisclosure();
 return <><a className="skip" href="#main">Skip to content</a><header><Link className="wordmark" to="/">Avatar study</Link><button className="menu" aria-expanded={menu.open} aria-controls="nav" onClick={menu.toggle}>Menu</button><nav id="nav" data-open={menu.open} aria-label="Primary">{routes.slice(1,4).map(([path,title])=><NavLink key={path} to={path} onClick={menu.close}>{title}</NavLink>)}<NavLink to="/docs" onClick={menu.close}>Docs</NavLink></nav></header>
 <main id="main" tabIndex={-1}>{children}</main><footer><p>Independent interface study — not the original service.</p><nav aria-label="All pages">{routes.map(([path,title])=><Link key={path} to={path}>{title}</Link>)}</nav></footer></>;
}
