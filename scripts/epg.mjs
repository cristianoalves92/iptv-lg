import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const channels=JSON.parse(fs.readFileSync('direct/channels.js','utf8').trim().split(' = ')[1].slice(0,-1));
const stamp=t=>new Date(t).toISOString().slice(0,19).replace(/[-T:]/g,',');
const epoch=s=>Date.parse(s.replace(/^(....),(..),(..),(..),(..),(..)$/, '$1-$2-$3T$4:$5:$6Z'));
const now=Date.now(), guide=fs.existsSync('direct/guide.js') ? JSON.parse(fs.readFileSync('direct/guide.js','utf8').trim().slice(12,-1)) : {};
const retry=process.argv.includes('--missing');
const todo=retry?channels.filter(c=>!guide[c.channelId]):channels;
const size=retry?1:2;
for(let i=0;i<todo.length;i+=size){
 const batch=todo.slice(i,i+size);
 const params={channelId:batch.map(c=>c.channelId),type:2,startTime:stamp(now-3600000),endTime:stamp(now+48*3600000)};
 let data; try {data=JSON.parse(execFileSync('scripts/tv',[`sleep 1 | luna-send -w 5000 -n 1 luna://com.webos.service.iepg/getEventList '${JSON.stringify(params)}'`],{maxBuffer:16000000,timeout:12000})); } catch(e){ console.warn(i,e.message);continue; }
 if(!data.returnValue){console.warn(i,data.errorText);continue;}
 for(const c of batch){
 const signal=c.channelId.split('_').slice(-3).join('_');
 const entries=data.programList.filter(p=>p.signalChannelId===signal && p.programName).map(p=>[epoch(p.startTime),epoch(p.endTime),p.programName,(p.extendedDescription?.[0]?.extendedText||p.description||'').slice(0,400)]).filter(p=>p[1]>now && p[0]<p[1]).sort((a,b)=>a[0]-b[0]);
 if(entries.length)guide[c.channelId]=entries;
 }
}
console.log(Object.keys(guide).length,Object.values(guide).filter(a=>a[0][0]<=now).length,channels.filter(c=>!guide[c.channelId]).map(c=>c.channelNumber));
if(Object.keys(guide).length)fs.writeFileSync('direct/guide.js','var guide = '+JSON.stringify(guide).replaceAll('\u2028',' ').replaceAll('\u2029',' ')+';\n');
