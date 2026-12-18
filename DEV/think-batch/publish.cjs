const fs=require('fs'),cp=require('child_process'),p='projects/explainer/'+process.argv[2]+'/',get=f=>JSON.parse(fs.readFileSync(p+f+'.json','utf8')),b=get('batch'),{scenes,duration,endHold}=get('storyboard'),{lines,n,name,title,shield}=b
const dir=p+'publishing/en/',movie=p+'out/'+name+'-shorts.mp4',report=fs.readFileSync(p+'out/final-pass.md','utf8')
if(!report.includes('PASS')||duration+endHold>=180)throw Error('Check QC or length')
fs.mkdirSync(dir,{recursive:true})
const write=(f,t)=>fs.writeFileSync(dir+f+'.txt',t.trim()+'\n')
write('title',title+' | Think Like Wendy #'+n)
write('description',[lines[0],lines[1]+' '+lines[2],n===23?'Wendy revisits all twenty-two questions from the series.':lines[4]+'\n\nYour shield question — '+shield,lines.at(-1),'Think Like Wendy · Episode '+n+' · '+title,'#ThinkLikeWendy #CriticalThinking #LogicalFallacies #'+title.replaceAll(' ','')].join('\n\n'))
const chapters={'hook':lines[0],'name':title,'beat-6':b.labels[3],'shield':'Your shield question','quiz-0':'Your turn','question-1':'Start with the reason','question-6':'The crowd and authority','question-9':'Emotional pressure','question-12':'Choices and causes','question-16':'Reading online','question-20':'Your own assumptions'}
write('chapters',scenes.filter(s=>chapters[s.id]).map(s=>new Date(Math.round(s.start*1000)).toISOString().slice(14,23)+' '+chapters[s.id]).join('\n'))
cp.execFileSync('ffmpeg',['-loglevel','error','-y','-ss',String(scenes[0].end*.51),'-i',movie,'-frames:v','1',dir+'thumbnail.png'])
const file='DEV/Scripts/logical-fallacies-playlist/PLAYLIST.md'
fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(p+' (prepared)',p+' (rendered, '+(duration+endHold).toFixed(1)+' s, machine QC passed)'))
require('./index.cjs'); console.log(name,'packaged')
