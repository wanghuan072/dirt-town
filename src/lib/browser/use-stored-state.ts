'use client';
import {useEffect,useState} from 'react';

export function useStoredState<T>(key:string, initial:T, fromHash?:(hash:string)=>T|undefined) {
  const [state,setState]=useState(initial);
  const [loaded,setLoaded]=useState('');
  useEffect(()=>{
    let saved:T|undefined;
    try {
      const serialized=localStorage.getItem(key);
      saved=(fromHash?.(location.hash)) ?? (serialized===null ? undefined : JSON.parse(serialized));
    } catch { /* Storage is best effort. */ }
    queueMicrotask(()=>{
      setState(current=>saved===undefined?current:saved);
      setLoaded(key);
    });
  },[key,fromHash]);
  useEffect(()=>{
    if(loaded===key) try { localStorage.setItem(key,JSON.stringify(state)); } catch { /* Storage is best effort. */ }
  },[key,loaded,state]);
  return [state,setState] as const;
}
