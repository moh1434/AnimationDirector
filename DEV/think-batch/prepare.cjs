const fs=require('fs'), cp=require('child_process')
const base='DEV/Scripts/logical-fallacies-playlist/',root='projects/explainer/', read=p=>fs.readFileSync(p,'utf8'),write=(p,v)=>fs.writeFileSync(p,typeof v==='string'?v:JSON.stringify(v,null,2)+'\n')
let plan=read(base+'PLAYLIST.md')
for(let n=4;n<=23;n++){
 const num=String(n).padStart(2,'0'),path='DEV/think-batch/'+num+'.txt'
 if(!fs.existsSync(path))continue
 let [head,...lines]=read(path).trim().split(/\r?\n/),[title,lead,friend,...labels]=head.split('|')
 const name=num+'-'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''),p=root+name+'/',meta=plan.split('**'+n+'. ')[1].split('\n\n')[0],field=k=>meta.split('**'+k+'** ')[1]?.split('\n')[0],shield=field('Shield:')?.replaceAll('"','')||'Did you mean never, or just tonight?'
 if(!fs.existsSync(p))cp.execSync('pnpm video new '+name+' --explainer --tts')
 if(fs.existsSync(p+'batch.json'))continue
 const prev=f=>JSON.parse(read(root+'03-ad-hominem/'+f+'.json'))
 if(n!==4)lines.splice(8,0,"Here's your shield question. "+shield)
 if(n===23)lines.splice(8,1)
 const stages=['Hook','Scene','Scene','Scene','Naming','Explanation','Explanation','Explanation','Shield',...(n===4?['Explanation']:[]),'Quiz']
 if(n===23)for(let j=5;j<lines.length-1;j++)stages[j]='Shield'
 stages[lines.length-1]='Quiz'
 const school=n<=11||n===22,scene=meta.split('\n')[1].split(':** ')[1],quiz=meta.split('\n')[2].split(':** ')[1],season=plan.split('**'+n+'. ')[0].split('### ').pop().split('\n')[0]
 const notes=[title,...labels.slice(0,3),title,...labels.slice(3,6),shield,...(n===4?['Both phones away']:[]),labels.at(-1)]
 const visual=i=>n===23&&i>=5&&i<lines.length-1?lines[i]:notes[i]||title
 const script=`# STATUS: draft
# PRODUCTION: Full playlist requested without intermediate review
# NUMBER: ${n}
# SEASON: ${season}
# TITLE EN: ${title}
# STAGES: ${n===23?'recap':school?'scene school, quiz work':'scene work, quiz school'}
# CAST: wendy, ${lead}, ${friend}
# SHIELD EN: ${shield}
# LIMIT: ${field('Limit:')||lines[7]}
# QUIZ ANSWER: ${n===23?'The clarifying question gives the other person a chance to explain.':title+' — '+labels.at(-1)}
# COVER: ${num} · ${title} · ${lead}
# DIFFERS: US English, localize captions and cards
# SOURCES: Fictional examples from PLAYLIST.md
# WORDS: EN ${lines.join(' ').split(/\s+/).length}

## Beats

[Hook] ${lines[0]}
[Scene] ${scene}
[Naming] ${title}
[Explanation] ${lines[6]}
[Shield] ${shield}
[Quiz] ${n===23?lines.at(-1):quiz}

## English (US)

${lines.map((l,i)=>(stages[i]!==stages[i-1]?'['+stages[i]+']\n':'')+l+'\n\n> On screen: '+visual(i)).join('\n\n')}
`
 write(base+'scripts/'+name+'.md',script)
 write(p+'video.json',{...prev('video'),title})
 write(p+'tts.json',{...prev('tts'),lines:lines.map(text=>({who:'wendy',text}))})
 write(p+'production-decisions.json',{enhance:false,reason:'Local batch production. No external upload.'})
 write(p+'batch.json',{n,name,title,lead,friend,labels,shield,school,stages,lines})
 plan=plan.trimEnd()+'\n| '+n+' | '+title+' | '+labels[0]+' / '+labels.at(-1)+' | [draft](scripts/'+name+'.md) | on hold | '+p+' (prepared) | |\n'
 write(base+'PLAYLIST.md',plan)
}
