'use client';

import { useEffect, useRef } from 'react';
import { armPoints, hopper, stockpile, targetVolume, type ArmConfig, type Exercise, type Point, type Pose } from '@/lib/tools/excavator-training';
import styles from '@/style/page/tools/trainer.module.css';
import { bucketPoint, type CuttableSoil } from '@/lib/tools/yard-collision';

const ground = (x:number,z:number,y=0): Point=>({x,y,z});
const width=1000;
const height=530;

export default function TrainingScene({config,pose,exercise,pile}:{config:ArmConfig;pose:Pose;exercise:Exercise;pile:CuttableSoil}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const c=canvas.current?.getContext('2d');
    if(!c)return;
    const project=({x,y,z}:Point):[number,number]=>[468+(x-z)*30,210+(x+z)*14-y*39];
    const shape=(points:Point[],fill:string,stroke?:string)=>{
      c.beginPath();
      points.forEach((point,i)=>{
        const [x,y]=project(point);
        if (i===0) c.moveTo(x,y); else c.lineTo(x,y);
      });
      c.closePath();c.fillStyle=fill;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}
    };
    const line=(a:Point,b:Point,color:string,size:number)=>{
      c.beginPath();c.moveTo(...project(a));c.lineTo(...project(b));
      c.lineWidth=size;c.lineCap='round';c.strokeStyle=color;c.stroke();
    };
    const dot=(point:Point,radius:number,fill:string)=>{
      c.beginPath();c.arc(...project(point),radius,0,Math.PI*2);c.fillStyle=fill;c.fill();
    };
    const box=(x:number,z:number,y:number,w:number,d:number,h:number,tone:readonly [string,string,string],yaw=0)=>{
      const co=Math.cos(yaw),si=Math.sin(yaw);
      const vertex=(dx:number,dz:number,dy:number)=>ground(x+dx*co-dz*si,z+dx*si+dz*co,y+dy);
      const a=vertex(-w/2,-d/2,0),b=vertex(w/2,-d/2,0),e=vertex(w/2,d/2,0),f=vertex(-w/2,d/2,0);
      const A={...a,y:y+h},B={...b,y:y+h},E={...e,y:y+h},F={...f,y:y+h};
      const sides:[[Point,Point,Point,Point],string][]=[[[a,b,B,A],tone[1]],[[b,e,E,B],tone[2]],[[e,f,F,E],tone[1]],[[f,a,A,F],tone[2]]];
      sides.sort(([u],[v])=>u[0].x+u[0].z+u[1].x+u[1].z-v[0].x-v[0].z-v[1].x-v[1].z);
      sides.slice(-2).forEach(([face,color])=>shape(face,color,'#1c292355'));
      shape([A,B,E,F],tone[0],'#17231b66');
    };
    const label=(point:Point,text:string,fill:string)=>{
      const [x,y]=project(point);
      c.font='700 16px system-ui';c.textAlign='center';c.textBaseline='middle';
      const w=c.measureText(text).width+24;
      c.fillStyle=fill;c.beginPath();c.roundRect(x-w/2,y-14,w,28,7);c.fill();
      c.fillStyle='#fff7e8';c.fillText(text,x,y);
    };
    const pad=(x:number,z:number,r:number,tint:string,outline:string)=>{
      shape([ground(x-r,z-r,.01),ground(x+r,z-r,.01),ground(x+r,z+r,.01),ground(x-r,z+r,.01)],tint,outline);
    };

    const sky=c.createLinearGradient(0,0,0,height);
    sky.addColorStop(0,'#1b4138');sky.addColorStop(1,'#35584a');
    c.fillStyle=sky;c.fillRect(0,0,width,height);
    shape([ground(-5,-5),ground(12,-5),ground(12,12),ground(-5,12)],'#b58957','#ceaa72');
    for(let n=-4;n<=11;n++){
      line(ground(-5,n),ground(12,n),'#6f543549',1);
      line(ground(n,-5),ground(n,12),'#6f543549',1);
    }
    pad(stockpile.x,stockpile.z,stockpile.radius+0.35,'#d1a440','#ffdc88');
    pad(hopper.x,hopper.z,hopper.radius+0.35,'#62917b','#c3ead2');
    for(let x=stockpile.x-1.92;x<stockpile.x+1.92;x+=.24)for(let z=-1.68;z<1.68;z+=.24){
      const cell=[[x,z],[x+.24,z],[x+.24,z+.24],[x,z+.24]].map(([u,v])=>ground(u,v,pile.heightAt(u,v)));
      if(cell.some(point=>point.y>.008))shape(cell,cell[0].y>cell[2].y?'#b27643':'#965b34');
    }
    const steel=['#557e72','#294e46','#355f55'] as const;
    const tyres=['#555b53','#28312b','#363c34'] as const;
    for(const x of [-2.7,-.2,1.1])box(hopper.x+x,hopper.z,.05,.64,2.03,.57,tyres);
    box(hopper.x-2.35,hopper.z,.57,1.57,1.55,1.11,['#dfb24c','#9a681d','#b7802a']);
    box(hopper.x-2.36,hopper.z+.78,1.13,1.17,.07,.39,steel);
    box(hopper.x,hopper.z,.69,2.9,2.5,.28,steel);
    if(exercise.delivered)box(hopper.x,hopper.z,.97,2.28,2.16,.5*exercise.delivered/targetVolume,['#ba7e45','#93592d','#a26736']);
    for(const x of [-1.44,1.44])box(hopper.x+x,hopper.z,.95,.16,2.5,.50,steel);
    for(const z of [-1.18,1.18])box(hopper.x,hopper.z+z,.95,2.88,.15,.50,steel);
    label(ground(stockpile.x,stockpile.z+2.5,.14),'STOCKPILE','#614017');
    label(ground(hopper.x+2.5,hopper.z,.14),'TRUCK BED','#244c3e');

    for(const z of [-.95,.95]){
      box(0,z,.06,3.3,.58,.5,['#505b55','#25302c','#38433d']);
      for(let x=-1.35;x<=1.4;x+=.38) line(ground(x,z-.29,.57),ground(x,z+.29,.57),'#1d2b25',2);
    }
    const yaw=pose.swing*Math.PI/180;
    const gold=['#efb64c','#ac6e24','#c78a31'] as const;
    box(0,0,.56,2.75,1.85,.54,gold,yaw);
    box(-.35*Math.cos(yaw)+.44*Math.sin(yaw),-.35*Math.sin(yaw)-.44*Math.cos(yaw),1.1,1.34,.81,.91,['#c2dcce','#385c59','#59817a'],yaw);

    const {base,elbow,wrist,tip,hull}=armPoints(config,pose);
    for (const [a,b] of [[base,elbow],[elbow,wrist]] as const){
      line(a,b,'#39291a',16);line(a,b,'#f5bf58',11);dot(b,5,'#213129');
    }
    const bucketFill=exercise.bucket?'#bb8348':'#4c6257';
    shape(hull.profile.map(([x,y])=>bucketPoint(hull,x,y)),bucketFill,'#253a30');
    dot(tip,3.5,'#ffe9af');
  },[config,pose,exercise,pile]);
  return <canvas ref={canvas} width={width} height={height} className={styles.scene} role="img"
    aria-label="2D practice view with an articulated excavator, a soil stockpile and a haul truck"/>;
}
