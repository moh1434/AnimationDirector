import fs from 'node:fs';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const [w, project,lang,mode='normal']=process.argv.slice(2);
const imp=f=>import(pathToFileURL(path.join(w,'pipeline',f)));
const {findFfmpeg}=await imp('env.mjs'),ff=findFfmpeg(),fp=findFfmpeg('ffprobe');
const {renderVideo}=await imp('remotion-render.mjs');
const {alignLines}=await imp('tts.mjs');
const {qcVideo,writeQc}=await imp('qc.mjs');
const ar=lang==='ar', name=path.basename(project), ending=path.join(project,'revised-ending'),build=path.join(project,'build'),out=path.join(project,'out'),work=path.join(build,'revised-ending');
fs.mkdirSync(work,{recursive:true});
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const run=(bin,args)=>execFileSync(bin,args,{stdio:['ignore','pipe','pipe'],encoding:'utf8',maxBuffer:16e6});
const dur=f=>+run(fp,['-v','error','-show_entries','format=duration','-of','csv=p=0',f]).trim();
const final=path.join(out,name+(ar?'-captioned':'')+'-revised-ending-14LUFS.mp4');
const sped=final.replace('.mp4','-1.15x.mp4');
function qc(f,seconds,fps){const r=qcVideo(f,{width:1920,height:1080,duration:seconds,fps,lufs:-14});console.log(r.checks);writeQc(f.replace('.mp4','-checks.md'),[r]);if(!r.ok)throw Error('Final pass failed');}
if(mode==='speed'){
 run(ff,['-v','error','-y','-i',final,'-map','0:v:0','-map','0:a:0','-vf','settb=1/69000,setpts=round(N*2000),fps=69/2','-c:v','h264_nvenc','-preset','p4','-rc','vbr','-cq','17','-b:v','8M','-maxrate','21M','-bufsize','35M','-video_track_timescale','69000','-af','atempo=1.15','-c:a','aac','-b:a','256k','-movflags','+faststart',sped]);
 qc(sped,dur(final)/1.15,34.5);process.exit(0);
}
let wav=path.join(ending,'voice-takes',lang,'wendy','take-1.wav'),take=read(wav.replace('.wav','.json'));
const cutV=ar?1217+14/30:857.3, cutA=ar?1217.60:cutV,lead=cutA-cutV;
const lines=read(path.join(ending,ar?'tts-ar.json':'tts.json')).lines;
if(ar){
 const base=wav;const pickup=path.join(ending,'last-question','voice-takes','ar','wendy','take-1.wav');
 const pickupInfo=read(pickup.replace('.wav','.json'));
 const pickupLines=read(path.join(ending,'last-question','tts-ar.json')).lines;
 lines.splice(-2,2,...pickupLines);
 const cut=66.08, ix=take.heard.findIndex(h=>h.w==='وعندما'&&h.s>60);
 if(ix<0)throw Error('Pickup cue missing');
 take.heard=[...take.heard.slice(0,ix),...pickupInfo.heard.map(h=>({...h,s:h.s+cut,e:h.e+cut}))];
 wav=path.join(work,'edited-ending.wav');
 run(ff,['-y','-v','error','-i',base,'-i',pickup,'-filter_complex','[0:a]atrim=end=66.08,asetpts=PTS-STARTPTS[a];[a][1:a]concat=n=2:v=0:a=1[b]','-map','[b]','-c:a','pcm_s16le',wav]);
}
const flat=lines.flatMap((l,i)=>l.text.split(/\s+/).map(w=>({w,line:i})));
const aligned=alignLines(flat.map(x=>({text:x.w})),take.heard);
const wordTimes=flat.map((x,i)=>({...x,s:aligned[i].first?.s,e:aligned[i].last?.e}));
const audioDuration=dur(wav);
for(let i=0;i<wordTimes.length;){if(wordTimes[i].s!=null){i++;continue}let k=i;while(k<wordTimes.length&&wordTimes[k].s==null)k++;const lo=i?wordTimes[i-1].e:0,hi=k===wordTimes.length?audioDuration:wordTimes[k].s;for(let j=i;j<k;j++){wordTimes[j].s=lo+(hi-lo)*(j-i)/(k-i);wordTimes[j].e=lo+(hi-lo)*(j-i+1)/(k-i)}i=k;}
for(const x of wordTimes){x.s+=lead;x.e+=lead}
const duration=Math.ceil((lead+audioDuration+1.5)*30)/30;
const props=read(path.join(build,'render-youtube.json')), sb=props.storyboard, old=sb.scenes;
const shotOrder=[[1,'p28-1-dinner'],[3,'p08-1-timeline'],[ar?5:4,'p14-1-pair'],[ar?6:5,'p15-1-gate'],[ar?7:6,'p12-3-cast'],[ar?8:7,'p28-5-house'],[ar?9:8,'p28-2-gallery'],[ar?11:10,'p28-3-letters'],[ar?12:11,'p24-1-negotiations'],[ar?13:12,'p26-1-timeline']];
sb.scenes=shotOrder.map(([line,id],k)=>{const s=structuredClone(old.find(x=>x.id===id));if(!s)throw Error(id);s.id='ending-'+k;s.start=k?wordTimes.find(x=>x.line===line-1).s:0;s.text=lines.slice(line-1,shotOrder[k+1]?shotOrder[k+1][0]-1:undefined).map(x=>x.text).join(' ');return s});
for(let i=0;i<sb.scenes.length;i++)sb.scenes[i].end=sb.scenes[i+1]?.start??duration;
sb.duration=duration;sb.endHold=0;sb.captions={...sb.captions,enabled:ar,style:'box',fontSize:38};props.words=wordTimes;props.mouth=[];delete props.audio;
const last=sb.scenes.at(-1);
const art=fs.readFileSync(path.join(project,last.bg.image),'utf8');
const replace=ar?[['يناير ٢٠١٦','يوليو ٢٠١٥'],['التحقق من','الاتفاق النووي'],['الخطوات الأولية',''],['ثلاث لحظات مختلفة','الاتفاق والانسحاب']]:[['JAN 2016','JULY 2015'],['Initial steps','Nuclear agreement'],['verified',''],['Three different moments','The agreement and the withdrawal']];
let endArt=art;for(const [a,b] of replace)endArt=endArt.split('>'+a+'<').join('>'+b+'<');
endArt=endArt.replace('</svg>', '<g transform="translate(764 574)" stroke="#253638" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0H52L74 22V96H0Z" fill="#f8efda"/><path d="M52 0V22H74M14 40H59M14 53H58M14 66H42" fill="none"/><path d="M15 80Q22 66 25 79T42 77" fill="none" stroke="#3a7875"/></g></svg>');
for(const dir of [path.join(project,'art'),path.join(build,'art')])fs.writeFileSync(path.join(dir,'ending-agreement-withdrawal.svg'),endArt);
last.bg.image='art/ending-agreement-withdrawal.svg';
const house=sb.scenes[5],houseArt=fs.readFileSync(path.join(project,house.bg.image),'utf8').replace(ar?'خارج القاعة':'Outside the room',ar?'البيت الذي خططا للعيش فيه':'The house they planned to share');
const letterAndHouse=houseArt.replace('</svg>','<g transform="translate(560 548) rotate(-8)" stroke="#253638" stroke-width="5" stroke-linejoin="round"><rect width="186" height="112" rx="5" fill="#efdbb8"/><path d="M3 4L93 66L183 4" fill="#f8efda"/><path d="M2 108L64 58M184 108L123 59" fill="none"/></g></svg>');
for(const dir of [path.join(project,'art'),path.join(build,'art')])fs.writeFileSync(path.join(dir,'ending-rita-house.svg'),letterAndHouse);
const endorsement=sb.scenes[4];
const endorsementArt=fs.readFileSync(path.join(project,endorsement.bg.image),'utf8').replace(ar?'في المنفى':'IN EXILE',ar?'طهران / نوفمبر ١٩٧٩':'TEHRAN / NOVEMBER 1979').replace(ar?'أحد أبرز معارضي الشاه':'A leading opponent of the shah',ar?'الخميني يؤيّد احتلال السفارة':'Khomeini backs the embassy seizure');
for(const dir of [path.join(project,'art'),path.join(build,'art')])fs.writeFileSync(path.join(dir,'ending-endorsement.svg'),endorsementArt);
endorsement.bg.image='art/ending-endorsement.svg';
house.bg.image='art/ending-rita-house.svg';
fs.writeFileSync(path.join(ending,'storyboard.json'),JSON.stringify(sb,null,2));fs.writeFileSync(path.join(ending,'words.json'),JSON.stringify(wordTimes));
const tail=path.join(work,'tail.mp4');
await renderVideo({publicDir:build,inputProps:props,out:tail,compositionId:'ExplainerVideo',gpu:true});
const src=path.join(out,name+(ar?'-captioned':'-youtube')+'-14LUFS.mp4');
const stream=spawnSync(ff,['-nostats','-hide_banner','-i',wav,'-af','pan=stereo|FL=c0|FR=c0,loudnorm=I=-14:TP=-1.6:LRA=11:print_format=json','-f','null','NUL'],{encoding:'utf8'});
const measure=JSON.parse(stream.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/s)[0]);
const gain=-14-Number(measure.input_i)+0.05;
const graph='[0:v]trim=end_frame='+Math.round(cutV*30)+',setpts=PTS-STARTPTS[v0];[1:v]fade=t=out:st='+(duration-.6)+':d=0.6,setpts=PTS-STARTPTS[v1];[v0][v1]concat=n=2:v=1:a=0[v];[0:a]atrim=end='+cutA+',asetpts=PTS-STARTPTS[a0];[2:a]pan=stereo|FL=c0|FR=c0,aresample=192000,volume='+gain+'dB,alimiter=limit=0.81:level=0:latency=1,aresample=48000,apad,atrim=duration='+(duration-lead)+'[a1];[a0][a1]concat=n=2:v=0:a=1[a]';
run(ff,['-v','error','-y','-i',src,'-i',tail,'-i',wav,'-filter_complex',graph,'-map','[v]','-map','[a]','-c:v','h264_nvenc','-preset','p4','-rc','vbr','-cq','17','-b:v','7M','-maxrate','18M','-bufsize','30M','-c:a','aac','-b:a','256k','-metadata:s:a:0','language='+ (ar?'ara':'eng'),'-movflags','+faststart',final]);
qc(final,cutV+duration,30);

