'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import styles from '@/style/content/gameplay.module.css';

export default function GameplayPlayer({ videoId, title }: {videoId:string;title:string}) {
  const [active,setActive]=useState(false);
  if(active) return <iframe
    className={styles.player}
    src={'https://www.youtube-nocookie.com/embed/'+videoId+'?autoplay=1'}
    title={title}
    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
    allowFullScreen
    referrerPolicy="strict-origin-when-cross-origin"
  />;
  return <button type="button" className={styles.play} onClick={()=>setActive(true)}>
    <Play size={17} aria-hidden="true"/> Play video
  </button>;
}
