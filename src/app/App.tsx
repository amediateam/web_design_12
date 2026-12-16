import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { routes } from '../config/routes';
import Layout from '../components/layout/Layout';
const Home = lazy(() => import('../pages/Home'));
const Pricing = lazy(() => import('../pages/Pricing'));
const Developers = lazy(() => import('../pages/Developers'));
const Avatars = lazy(() => import('../pages/Avatars'));
const RouteReference = lazy(() => import('../pages/RouteReference'));
const ComponentLab = lazy(() => import('../pages/ComponentLab'));
const ObservationLab = lazy(() => import('../pages/ObservationLab'));
const NotFound = lazy(() => import('../pages/NotFound'));
export default function App(){
 return <Layout><Suspense fallback={<p role="status">Loading page…</p>}><Routes>
 <Route path="/" element={<Home/>}/><Route path="/pricing" element={<Pricing/>}/><Route path="/api" element={<Developers/>}/><Route path="/interactive-avatars" element={<Avatars/>}/>
 {routes.slice(4).map(([path,title])=><Route key={path} path={path} element={<RouteReference path={path} title={title}/>}/>)}
 <Route path="/component-lab" element={<ComponentLab/>}/><Route path="/observation-lab" element={<ObservationLab/>}/><Route path="*" element={<NotFound/>}/></Routes></Suspense></Layout>;
}
