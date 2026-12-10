'use client';

import {createContext,useContext,type ReactNode} from 'react';
import {useStoredState} from '@/lib/browser/use-stored-state';

const MissionProgress = createContext<{
  completed: Record<string,boolean>;
  mark: (slug: string, complete: boolean) => void;
} | null>(null);

export function MissionProgressProvider({children}:{children:ReactNode}) {
  const [completed,setCompleted]=useStoredState<Record<string,boolean>>('dirt-town:missions',{});
  return <MissionProgress.Provider value={{
    completed,
    mark: (slug,complete)=>setCompleted(previous=>({...previous,[slug]:complete})),
  }}>{children}</MissionProgress.Provider>;
}

export function useMissionProgress() {
  return useContext(MissionProgress);
}

export function MissionCheck({slug}:{slug:string}) {
  const progress=useMissionProgress();
  if (!progress) return null;
  return <label><input type="checkbox" checked={!!progress.completed[slug]}
    onChange={event=>progress.mark(slug,event.target.checked)}/> Mark mission complete</label>;
}
