import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { routes } from '../config/routes';
import Layout from '../components/layout/Layout';
const Home = lazy(() => import('../pages/Home'));
const Pricing = lazy(() => import('../pages/Pricing'));
const Developers = lazy(() => import('../pages/Developers'));
const Avatars = lazy(() => import('../pages/Avatars'));
const RouteReference = lazy(() => import('../pages/RouteReference'));
const ComponentLab = lazy(() => import('../pages/ComponentLab'));
const ObservationLab = lazy(() => import('../pages/ObservationLab'));
const DesignLabV4 = lazy(() => import('../pages/DesignLabV4'));
const DesignLabV41 = lazy(() => import('../pages/DesignLabV41'));
const DesignLabV42 = lazy(() => import('../pages/DesignLabV42'));
const NotFound = lazy(() => import('../pages/NotFound'));
export default function App(){
 const location=useLocation();const p=location.pathname;
 if(new URLSearchParams(location.search).get('renderer')==='v42'&&(p==='/'||p==='/api'||p==='/pricing'))return <Suspense fallback={<p role="status">Loading experiment…</p>}><DesignLabV42 path={p} wording={new URLSearchParams(location.search).get('wording')==='trial'}/></Suspense>;
 if(new URLSearchParams(location.search).get('renderer')==='v41'&&(p==='/'||p==='/api'||p==='/pricing'))return <Suspense fallback={<p role="status">Loading experiment…</p>}><DesignLabV41 path={p}/></Suspense>;
 if(new URLSearchParams(location.search).get('renderer')==='v4'&&(p==='/'||p==='/api'||p==='/pricing'))return <Suspense fallback={<p role="status">Loading experiment…</p>}><DesignLabV4 path={p}/></Suspense>;
 return <Layout><Suspense fallback={<p role="status">Loading page…</p>}><Routes>
 <Route path="/" element={<Home/>}/><Route path="/pricing" element={<Pricing/>}/><Route path="/api" element={<Developers/>}/><Route path="/interactive-avatars" element={<Avatars/>}/>
 {routes.slice(4).map(([path,title])=><Route key={path} path={path} element={<RouteReference path={path} title={title}/>}/>)}
 <Route path="/component-lab" element={<ComponentLab/>}/><Route path="/observation-lab" element={<ObservationLab/>}/><Route path="*" element={<NotFound/>}/></Routes></Suspense></Layout>;
}
