const fs=require('fs'),cp=require('child_process'),dir='DEV/Scripts/logical-fallacies-playlist/',root='projects/explainer/',read=f=>fs.readFileSync(f,'utf8').trim(),plan=read(dir+'PLAYLIST.md'),watch=read(dir+'WATCH.html'),rows=[]
let total=0,count=0,issues=[],playlist=['#EXTM3U']
for(const name of fs.readdirSync(root).filter(x=>/^\d\d-/.test(x)&&!x.endsWith('-ar')).sort()){
const n=+name.slice(0,2),p=root+name+'/',movie=p+'out/'+name+'-shorts.mp4',pub=p+'publishing/en/'
try{
const check=(test,m)=>{if(!test)throw Error(m)}
const title=read(pub+'title.txt'),chapters=read(pub+'chapters.txt'),description=read(pub+'description.txt'),script=read(dir+'scripts/'+name+'.md'),srt=read(p+'out/'+name+'.srt')
check(title.length<100&&title.endsWith('Wendy #'+n),'title')
check(chapters.startsWith('00:00.000')&&description.includes('comments')&&srt.includes('-->'),'publishing copy')
check(watch.includes(movie)&&watch.includes(pub+'thumbnail.png'),'watch links')
const probe=file=>JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_entries','format=duration:stream=codec_type,width,height,r_frame_rate','-of','json',file],{encoding:'utf8'}))
const a=probe(movie),v=a.streams.find(s=>s.codec_type==='video'),duration=+a.format.duration,thumb=probe(pub+'thumbnail.png').streams[0]
check(v.width===1080&&v.height===1920&&v.r_frame_rate==='30/1'&&duration<180&&a.streams.some(s=>s.codec_type==='audio'),'format or length')
check(n<4?thumb.width>0&&thumb.height>0:thumb.width===1080&&thumb.height===1920,'cover')
if(n>=4){
const sb=JSON.parse(read(p+'storyboard.json')),voice=JSON.parse(read(p+'voice-takes/en/wendy/take-1.json')),b=JSON.parse(read(p+'batch.json')),json=JSON.parse(read(p+'tts.json')),qc=read(p+'out/final-pass.md')
check(sb.directedBy==='Codex'&&qc.includes('PASS')&&Math.abs(sb.duration+sb.endHold-duration)<.15,'export QC')
check(voice.voiceId.includes('wendy')&&voice.settings.seed!=null&&voice.text&&voice.workerMode==='clone','voice record')
check(b.lines.every((l,i)=>script.includes(l)&&json.lines[i].text===l),'script sync')
check(sb.scenes.map(s=>s.text).join(' ').replace(/\s+/g,' ')===b.lines.join(' ').replace(/\s+/g,' '),'storyboard words')
check(chapters.split(/\r?\n/).every(c=>sb.scenes.some(s=>new Date(Math.round(s.start*1000)).toISOString().slice(14,23)===c.slice(0,9))),'chapter times')
if(n===23){
 const questions=plan.split(/\r?\n/).filter(s=>s.startsWith('- **Shield:** ')).map(s=>s.split('** ')[1].replaceAll('"',''))
 check(questions.length===22&&questions.every((q,i)=>sb.scenes.find(s=>s.id==='question-'+(i+1))?.text===q),'recap')
}
total+=duration
}
playlist.push('#EXTINF:'+Math.round(duration)+','+title,'../../../'+movie);count++
rows.push('| '+n+' | ['+title.split(' | ')[0]+'](../../../'+movie+') | '+duration.toFixed(1)+' s | [Script](scripts/'+name+'.md) | [Upload files](../../../'+pub+') | '+(n<4?'Existing episode':'[QC](../../../'+p+'out/final-pass.md)')+' |')
}catch(e){issues.push(name+' '+e.message)}
}
console.log(count+' verified. New running time '+total.toFixed(2)+' s.',issues)
if(count===23&&!issues.length)fs.writeFileSync(dir+'Think Like Wendy.m3u8',playlist.join('\r\n')+'\r\n')
if(count===23&&!issues.length)fs.writeFileSync(dir+'DELIVERY.md','# Think Like Wendy\n\n[Open the local playlist](WATCH.html)\n\nAll 23 English Shorts are 1080 × 1920 at 30 fps. Episodes 4–23 use the saved Wendy voice and local audio mix. No Adobe upload or publication.\n\n| # | Video | Runtime | Script | Publishing | Checks |\n|---|---|---:|---|---|---|\n'+rows.join('\n')+'\n')

