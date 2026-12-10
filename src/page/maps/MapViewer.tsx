'use client';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin, Route, Ruler, Search } from 'lucide-react';
import viewer from '@/style/page/content/map-viewer.module.css';
import {useEffect,useRef,useState} from 'react';
import type {Map as LeafletMap,LayerGroup} from 'leaflet';
import type {Region} from '@/types/content';
import {useStoredState} from '@/lib/browser/use-stored-state';
import styles from '@/style/page/tools/tools.module.css';

export default function MapViewer({region}:{region:Region}) {
  const element=useRef<HTMLDivElement>(null),mapRef=useRef<LeafletMap|null>(null),layers=useRef<Record<string,LayerGroup>>({});
  const [categories,setCategories]=useState<string[]>([]);
  const [error,setError]=useState(false);
  const [query,setQuery]=useState('');
  const [hidden,setHidden]=useState<string[]>([]);
  const [visited,setVisited]=useStoredState<Record<string,boolean>>('dirt-town:map:'+region.slug,{});
  const [coord,setCoord]=useState('');
  const clickMode=useRef<'none'|'pin'|'measure'|'route'>('none');
  const [mode,setMode]=useState<'none'|'pin'|'measure'|'route'>('none');
  const [draft,setDraft]=useState<[number,number]|null>(null);
  const [name,setName]=useState('');
  const [personal,setPersonal]=useStoredState<{name:string;x:number;z:number}[]>('dirt-town:pins:'+region.slug,[]);
  const [measure,setMeasure]=useState<[number,number][]>([]);
  const [route,setRoute]=useStoredState<[number,number][]>('dirt-town:haul-route:'+region.slug,[]);
  const [raster,setRaster]=useState<File>();
  const [rasterUrl,setRasterUrl]=useState('');
  const [rasterBounds,setRasterBounds]=useState(region.bounds);
  const [rasterOpacity,setRasterOpacity]=useState(.75);
  const [minX,minZ,maxX,maxZ]=region.bounds;
  const terrain='/images/maps/'+region.slug+'.webp';
  useEffect(()=>{
    let cancelled=false;
    let map:LeafletMap|undefined;
    void import('leaflet').then(L=>{
      if(cancelled||!element.current)return;
      map=L.map(element.current,{crs:L.CRS.Simple,minZoom:-4,maxZoom:4,zoomSnap:.1,zoomDelta:.5,attributionControl:false});
      mapRef.current=map;
      const bounds=L.latLngBounds([-maxZ,minX],[-minZ,maxX]);
      L.imageOverlay(terrain,bounds,{alt:region.title+' in-game paper map'}).addTo(map);
      L.rectangle(bounds,{color:'#b6c999',weight:2,fill:false,interactive:false}).addTo(map);
      L.control.scale({imperial:false}).addTo(map);
      layers.current={};
      for(const [name,category,x,z,path] of region.points){
        const group=layers.current[category]??(layers.current[category]=L.layerGroup().addTo(map));
        const popup=document.createElement('div');
        const link=document.createElement('a');
        link.textContent=name;link.href=path;popup.append(link,document.createElement('br'),'X '+x+' m · Z '+z+' m');
        L.marker([-z,x],{title:name,alt:name,icon:L.divIcon({className:styles.pin,html:category==='Attachments'?'🔧':category==='Facilities'?'🏗️':category==='Resources'?'◆':'📍',iconSize:[28,28],iconAnchor:[14,14]})}).bindPopup(popup).addTo(group);
      }
      setCategories(Object.keys(layers.current));
      map.fitBounds(bounds,{padding:[16,16]});
      const observer=new ResizeObserver(()=>map?.invalidateSize());
      observer.observe(element.current);
      map.on('unload',()=>observer.disconnect());
      map.on('click',event=>{
        const point:[number,number]=[event.latlng.lng,-event.latlng.lat];
        if(clickMode.current==='pin')setDraft(point.map(value=>Number(value.toFixed(1))) as [number,number]);
        if(clickMode.current==='measure')setMeasure(points=>points.length===1?[points[0],point]:[point]);
        if(clickMode.current==='route')setRoute(points=>points.length<100?[...points,point]:points);
      });
      map.on('mousemove',event=>setCoord('X '+event.latlng.lng.toFixed(1)+' m · Z '+(-event.latlng.lat).toFixed(1)+' m'));
    }).catch(()=>{if(!cancelled)setError(true);});
    return ()=>{cancelled=true;map?.remove();mapRef.current=null;};
  },[region,minX,minZ,maxX,maxZ,setRoute,terrain]);
  useEffect(()=>{
    const map=mapRef.current;
    if(!map)return;
    Object.entries(layers.current).forEach(([key,layer])=>{if(hidden.includes(key))map.removeLayer(layer);else map.addLayer(layer);});
  },[hidden,categories]);
  useEffect(()=>{
    const map=mapRef.current;
    if(!map)return;
    let cancelled=false;
    let overlay:LayerGroup|undefined;
    void import('leaflet').then(L=>{
      if(cancelled)return;
      overlay=L.layerGroup().addTo(map);
      if(route.length){
        const points=route.map(([x,z])=>L.latLng(-z,x));
        L.polyline(points,{color:'#286287',weight:3}).addTo(overlay);
        points.forEach(point=>L.circleMarker(point,{radius:4,color:'#286287'}).addTo(overlay!));
      }
      personal.forEach(pin=>{
        const label=document.createElement('span');label.textContent=pin.name;
        L.circleMarker([-pin.z,pin.x],{radius:7,color:'#8343a1'}).bindPopup(label).addTo(overlay!);
      });
      if(measure.length){
        const points=measure.map(([x,z])=>L.latLng(-z,x));
        L.polyline(points,{color:'#934828',dashArray:'6 4'}).addTo(overlay);
        points.forEach(point=>L.circleMarker(point,{radius:4,color:'#934828'}).addTo(overlay!));
      }
    }).catch(()=>{});
    return ()=>{cancelled=true;overlay?.remove();};
  },[personal,measure,categories,route]);
  useEffect(()=>{
    const url=raster?URL.createObjectURL(raster):'';
    queueMicrotask(()=>setRasterUrl(url));
    return ()=>{if(url) URL.revokeObjectURL(url);};
  },[raster]);
  useEffect(()=>{
    const map=mapRef.current;
    const [west,north,east,south]=rasterBounds;
    if(!map||!rasterUrl||!rasterBounds.every(Number.isFinite)||west>=east||north>=south)return;
    let cancelled=false;
    let overlay:import('leaflet').ImageOverlay|undefined;
    void import('leaflet').then(L=>{
      if(cancelled)return;
      overlay=L.imageOverlay(rasterUrl,[[-south,west],[-north,east]],{opacity:rasterOpacity,alt:'User-supplied local terrain image'}).addTo(map);
    }).catch(()=>{});
    return ()=>{cancelled=true;overlay?.remove();};
  },[rasterUrl,rasterBounds,rasterOpacity,categories]);
  function selectMode(next:typeof mode){clickMode.current=next;setMode(next);}
  const routeLength=route.slice(1).reduce((sum,[x,z],index)=>sum+Math.hypot(x-route[index][0],z-route[index][1]),0);
  const distance=measure.length===2?Math.hypot(measure[0][0]-measure[1][0],measure[0][1]-measure[1][1]):null;
  const results=region.points.filter(([name,category])=>!hidden.includes(category)&&name.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <div className={viewer.frame}>
      <div className={viewer.main}>
    <div className={viewer.toolbar}>
      <button type="button" onClick={()=>mapRef.current?.fitBounds([[-maxZ,minX],[-minZ,maxX]],{padding:[16,16]})}><LocateFixed size={16}/> Reset view</button>
      <button type="button" aria-pressed={mode==='pin'} onClick={()=>selectMode(mode==='pin'?'none':'pin')}><MapPin size={16}/> Pin</button>
      <button type="button" aria-pressed={mode==='measure'} onClick={()=>selectMode(mode==='measure'?'none':'measure')}><Ruler size={16}/> Measure</button>
      <button type="button" aria-pressed={mode==='route'} onClick={()=>selectMode(mode==='route'?'none':'route')}><Route size={16}/> Haul route</button>
    </div>
    <div className={viewer.readout}><span>{coord || 'Hover over the map for coordinates'}</span><span>North ↑</span></div>
    {mode!=='none'&&<p>{mode==='pin'?'Choose a point on the map.':mode==='route'?'Click the map to add waypoints in travel order.':'Choose two points on the map.'}</p>}
    {error&&<p role="status">The map could not load. Coordinates are available below.</p>}
    <div className={styles.terrainMap+' '+viewer.terrain} style={categories.length===0?{backgroundImage:`url("${terrain}")`}:undefined}>
      <div ref={element} className={styles.map} aria-label={region.title+' interactive terrain map'}/>
    </div>
    {measure.length>0&&<div className={styles.actions}><button type="button" onClick={()=>setMeasure([])}>Clear measurement</button></div>}
    {distance!==null&&<p role="status">Straight-line distance: {distance.toFixed(1)} m</p>}
    {route.length>0&&<div className={styles.actions}><span>{route.length} waypoints · {routeLength.toFixed(1)} m one way</span><button type="button" onClick={()=>setRoute(route.slice(0,-1))}>Undo last waypoint</button><button type="button" onClick={()=>setRoute([])}>Clear route</button></div>}
    <details className={viewer.settings}><summary>Load a local basemap</summary><p>Choose a north-up image and enter its world-coordinate bounds. Compare its landmarks with the source markers to calibrate it. The image stays in this tab.</p><label>Terrain image <input type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>setRaster(event.currentTarget.files?.[0])}/></label>
      {raster&&<><div className={styles.fields}>{['West X','North Z','East X','South Z'].map((label,i)=><label key={label}>{label}<input type="number" step="any" value={Number.isFinite(rasterBounds[i])?rasterBounds[i]:''} onChange={e=>setRasterBounds(rasterBounds.map((value,index)=>i===index?e.target.valueAsNumber:value) as Region['bounds'])}/></label>)}</div><label>Overlay opacity <input min="0" max="1" step=".05" type="range" value={rasterOpacity} onChange={e=>setRasterOpacity(Number(e.target.value))}/></label></>}
    </details>
    {draft&&<form className={styles.actions} onSubmit={event=>{event.preventDefault();if(!name.trim())return;setPersonal([...personal,{name:name.trim(),x:draft[0],z:draft[1]}]);setDraft(null);setName('');selectMode('none');}}><label>Pin name <input required maxLength={60} value={name} onChange={event=>setName(event.target.value)}/></label><span>X {draft[0]}, Z {draft[1]}</span><button type="submit">Save pin</button><button type="button" onClick={()=>setDraft(null)}>Cancel</button></form>}
    {personal.length>0&&<><h3>Custom pins</h3><ul className={styles.locations}>{personal.map((pin,index)=><li key={index}><button type="button" onClick={()=>mapRef.current?.setView([-pin.z,pin.x],2)}>{pin.name} · X {pin.x}, Z {pin.z}</button> <button type="button" onClick={()=>setPersonal(personal.filter((_,i)=>i!==index))}>Remove pin</button></li>)}</ul></>}
      </div>
      <aside className={viewer.sidebar} aria-label="Map locations">
        <h3>Locations</h3>
        <label className={viewer.search}><Search size={17} aria-hidden="true"/><input type="search" aria-label="Find a map location" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a location"/></label>
        <div className={viewer.layers} aria-label="Visible marker categories">
          {categories.map(category=><label key={category}><input type="checkbox" checked={!hidden.includes(category)} onChange={()=>setHidden(previous=>previous.includes(category)?previous.filter(item=>item!==category):[...previous,category])}/>{category}</label>)}
        </div>
        <p className={viewer.resultCount} role="status">{results.length} {results.length===1?'location':'locations'}</p>
        <ul className={viewer.results}>{results.map(([name,category,x,z,path])=><li key={name}>
          <button type="button" onClick={()=>mapRef.current?.setView([-z,x],2)}><strong>{name}</strong><small>{category} · X {x}, Z {z}</small></button>
          <div><a href={path}>Details</a><label><input type="checkbox" checked={!!visited[name]} onChange={event=>setVisited({...visited,[name]:event.target.checked})}/> Visited</label></div>
        </li>)}</ul>
      </aside>
    </div>
  </>;
}
