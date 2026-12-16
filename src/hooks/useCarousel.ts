import {useState} from 'react';
export function useCarousel(length:number){const [index,setIndex]=useState(0);const size=Math.max(1,length);return {index:index%size,move:(delta:number)=>setIndex(i=>((i+delta)%size+size)%size)};}
