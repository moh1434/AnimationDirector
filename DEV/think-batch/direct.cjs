const fs=require('fs'),p='projects/explainer/'+process.argv[2]+'/',read=f=>fs.readFileSync(p+f,'utf8'),json=f=>JSON.parse(read(f+'.json')),save=(f,v)=>fs.writeFileSync(p+f,typeof v==='string'?v:JSON.stringify(v,null,2)+'\n')
const a=json('build/analysis'),brief=read('build/brief.md'),sb=json('storyboard'),{n,name,title,lead,friend,labels:L,shield,school,lines,stages}=json('batch')
if(!a.word_timing.startsWith('whisper')||!brief.includes('## Visual story plan')||!['auto','Codex'].includes(sb.directedBy))throw Error('Review timing or existing direction')
const prev=JSON.parse(fs.readFileSync('projects/explainer/03-ad-hominem/storyboard.json'))
const cast={...prev.cast,mom:{preset:'woman'},layla:{preset:'girl',look:{...prev.cast.lina.look,hair:'sideponytail',shirt:'#bc79dd',head:'round'}},brother:{preset:'student',look:{hair:'curly',shirt:'#5685cf'}},seller:{preset:'student',look:{hair:'spiky',shirt:'#6a65cc'}},boss:{preset:'boss'}}
const [room,...icons]=({
4:'home_kitchen phone phone sandwich clock phone fruit_bowl clock',
5:'schoolyard calendar phone closedbook clock book clock food_box',
6:'classroom backpack phone clipboard person_icon question book phone',
7:'room book medicine_bottle medicine_bottle eye magnifier clipboard phone',
8:'living_room clipboard book closedbook brain book check clipboard',
9:'room phone alarm_light phone clock question magnifier lock',
10:'classroom book heart phone gift book lightbulb clock',
11:'hallway book star credit_card heart magnifier book cash_stack',
12:'office briefcase clock laptop question clipboard check book',
13:'office calendar stairs laptop house question letter sandwich',
14:'city music phone cash_stack clock calendar letter shoes',
15:'office phone cash_stack moneybag star person_icon magnifier book',
16:'living_room laptop star laptop battery star magnifier clipboard',
17:'office phone zoomchart zoomchart zoomchart wholechart wholechart clipboard',
18:'office phone shortquote longquote speech coffee longquote clipboard',
19:'office sandwich newspaper egg question bread magnifier book',
20:'living_room letter star calendar heart eye clock book',
21:'garage car moneybag car cash_stack coins clock book',
22:'schoolyard speech megaphone crown question backpack magnifier calendar',
23:'schoolyard phone speech clock shield heart speech speech'
})[n].split(' ')
fs.mkdirSync(p+'props',{recursive:true})
const svg=(id,body)=>save('props/'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 220"><rect x="6" y="6" width="428" height="208" rx="25" stroke="#251e30" stroke-width="10" fill="#fff9ea"/>'+body+'</svg>')
const lettering=(x,y,t,size=34)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Arial" font-weight="900" font-size="'+size+'" fill="#241e30">'+t+'</text>'
if(n===4)save('props/dinner.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500"><g stroke="#261d2b" stroke-width="7" stroke-linejoin="round"><path fill="#965a48" d="M37 294h27v138H37zM436 294h27v138h-27z"/><path d="M42 248H458L492 298H8Z" fill="#e9ad69"/><path d="M8 298H492V326H8Z" fill="#a96651"/><g fill="#fff5dd"><ellipse cx="147" cy="276" rx="69" ry="13"/><ellipse cx="353" cy="276" rx="69" ry="13"/></g><path d="M91 266Q146 207 203 266ZM297 266Q352 207 409 266Z" fill="#f7d367"/><path d="M85 269h124M291 269h124" stroke="#67a66d" stroke-width="10"/></g></svg>')
if(n===17)for(const zoom of [true,false])svg(zoom?'zoomchart':'wholechart','<path d="M107 28V182H406" fill="none" stroke="#292035" stroke-width="8"/>'+lettering(59,48,zoom?'103':'110')+lettering(59,192,zoom?'99':'0')+'<path d="M126 '+(zoom?144:42)+' L383 '+(zoom?28:38)+'" stroke="#16846c" stroke-width="13" stroke-linecap="round"/><circle cx="126" cy="'+(zoom?144:42)+'" r="9" fill="#251e30"/><circle cx="383" cy="'+(zoom?28:38)+'" r="9" fill="#251e30"/>'+lettering(260,zoom?176:130,'$100 → $103',36))
if(n===18){
 svg('shortquote',lettering(220,122,'I hate this job',49))
 svg('longquote',lettering(220,61,"I hate this job’s",40)+lettering(220,114,'coffee. Everything',39)+lettering(220,168,'else is great.',40))
 save('props/coffee.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g stroke="#292035" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M140 83Q210 69 173 132L139 143M63 44Q41 27 62 11M100 44Q78 27 99 11"/><path fill="#55c5bb" d="M23 69H150L141 154Q140 178 116 178H59Q34 178 33 154Z"/><ellipse cx="86" cy="69" rx="64" ry="16" fill="#885334"/></g></svg>')
}
const wrap=(t,m=19)=>t.split(' ').reduce((b,v)=>{if(!b.length||b.at(-1).length+v.length>=m)b.push(v);else b[b.length-1]+=' '+v;return b},[])
const txt=(text,y,size=56,at=0,color='#ffffff')=>({text,style:'label',x:.476,y,size,at,color,enter:'none',sfx:false})
const rows=(t,y,m=19,size=56,at=0)=>{let b=wrap(t,m);return b.map((v,i)=>txt(v,y+(i-(b.length-1)/2)*(size+51)/1920,size,at))}
const actor=(who,x,pose,expression,size=['city','schoolyard'].includes(room)?.42:.49,y=.881)=>({who,x,y,size,pose,expression,facing:x>.5?'left':'right'})
const item=(name,y=.395,size=.25,at=0)=>({name,x:.48,y,size,at,enter:at?'pop':'none',motion:'none'})
const scenes=[],words=a.words,notes=[]
const round=v=>Math.round(v*1000)/1000
function shot(id,w,options){
 if(!w.length)return
 const i=words.indexOf(w[0]),start=i?round(Math.max(words[i-1].e,w[0].s-.05)):0
 if(scenes.length)scenes.at(-1).end=start
 scenes.push({id,start,end:a.duration,layout:'story',speaker:'none',bg:{type:room},transition:scenes.length?'fade':'cut',camera:{zoom:[1,1.035]},...options,text:w.map(v=>v.w).join(' ')})
}
for(let i=0;i<lines.length;i++){
 let w=words.filter(x=>x.seg===i)
 if(!w.length)throw Error('missing segment '+i)
 const cue=r=>round(w[Math.floor(w.length*r)].s-(w[0].s-.05)),k=i<4?i-1:i-2,icon=icons[k],label=L[k],id='beat-'+(i+1)
 notes.push('| '+(i+1)+' | '+(i===0?title:stages[i])+' | '+(i===8&&n!==23?shield:i===lines.length-1?L.at(-1):n===23&&i>=5?lines[i]:label||title)+' | '+lead+' / '+room+' | '+w[0].w+' @ '+w[0].s.toFixed(2)+' | '+(icon||'shield')+' |')
 if(!i){
 shot('hook',w,{bg:{type:'burst'},hideCaptions:true,speaker:'host',characters:[actor('host',.49,'point_up','surprised',.52)],texts:[txt('THINK LIKE WENDY   #'+n,.115,49,0,'#ffc83d'),...rows(lines[0],.295,22,63),txt(title,.464,51,0,'#ffc83d')],camera:{zoom:[1,1.04]}})
 }else if(i===lines.length-1){
 const j=w.findLastIndex(v=>/^(where|which)/i.test(v.w)),end=j>3?j:w.length-5,quiz=w.slice(0,end)
 const quizCast=school?['newhire','coworker']:['lina','noah']
 const split=quiz.findIndex((v,x)=>x>3&&x<quiz.length-3&&/^["“]/.test(v.w)&&v.s-quiz[0].s>2)
 const parts=split>0?[quiz.slice(0,split),quiz.slice(split)]:[quiz]
 parts.forEach((q,h)=>shot('quiz-'+h,q,{bg:{type:school?'office':'classroom'},characters:[actor(quizCast[0],.27,h?'shrug':'explain','happy'),actor(quizCast[1],.72,'think','confused')],texts:rows(h?L.at(-1):'Your turn!',.285),props:[item(icons.at(-1),.413,.25)],actions:[{at:round(q[Math.floor(q.length*.55)].s-q[0].s+.05),who:quizCast[1],pose:'shrug',expression:'surprised',emote:'question'}],sfx:h?[]:[{name:'ding',at:0}]}))
 shot('answer',w.slice(end),{bg:'yellow',speaker:'host',characters:[actor('host',.48,'point_down','excited',.5)],texts:[txt(n===23?'Which is kinder?':n===20?'Where’s the bias?':n===21?'Where’s the trap?':'Where’s the fallacy?',.283,59),txt('Write it in the comments',.35,53)],props:[item('arrow_down',.435,.17)],sfx:[{at:0,name:'pop'}]})
 }else if(stages[i]==='Shield'){
 const finale=n===23,q=finale?lines[i]:shield
 shot(finale?'question-'+(i-4):'shield',w,{bg:finale?['teal','indigo','blue'][i%3]:'teal',hideCaptions:true,characters:[actor(finale?'host':lead,.5,'think','thinking',.41)],props:[item('shield',.232,.275)],texts:[txt(finale?'QUESTION '+(i-4)+' / 22':'YOUR SHIELD',finale?.117:.106,50,0,'#ffc83d'),...rows(q,.451,22,55)],sfx:finale?[]:[{at:0,name:'ding'}]})
 }else if(i===4){
 shot('name',w,{bg:{type:'burst'},speaker:'host',texts:[...rows(title,.335,19,69),...(n===4?[txt('Tu quoque',.427,54,0,'#ffc83d')]:[])],characters:[actor('host',.5,'explain','happy',.52)],actions:[{at:cue(.48),who:'host',pose:'point_up',expression:'determined'}],sfx:[{at:0,name:'whoosh'}]})
 }else if(i<=3||i===7||i===9){
 const good=i>=7||n===23&&i===3,focus=i===2?friend:lead,wide=icon?.includes('chart')||icon?.includes('quote')
 const chars=[actor(lead,.255,i===1?'idle':good?'explain':'think',good?'happy':i===1?'happy':'worried'),actor(friend,.721,i===2?'point':'idle',good?'happy':i===2?'smug':'neutral')]
 if(n===4&&i<=3){Object.assign(chars[0],{pose:'phone',holding:'phone'});if(i>1)Object.assign(chars[1],{pose:'phone',holding:'phone'})}
 shot(id,w,{characters:chars,props:n===4?[{...item('dinner',.73,.935),layer:'front'}]:[item(icon,wide?.374:.414,wide?.67:.265)],texts:wide?[]:rows(i===9?'Both phones away':label,.282,23,53),actions:[{at:cue(.31),who:focus,pose:good?'wave':i===2?'explain':'point_up',expression:good?'happy':i===2?'determined':'surprised'},{at:cue(.68),who:focus===lead?friend:lead,pose:good?'celebrate':'think',expression:good?'happy':'confused',emote:good?'idea':'question'}]})
 }else{
 const wide=icon.includes('chart')||icon.includes('quote')
 shot(id,w,{bg:i===5?'indigo':{type:room},characters:[actor('host',.49,'explain','thinking',room==='city'||room==='schoolyard'?.42:.52)],speaker:'host',props:[item(icon,wide?.372:.416,wide?.68:.27)],texts:wide?[]:rows(label,.281,23,54),actions:[{at:cue(.36),who:'host',pose:'shrug',expression:'confused'},{at:cue(.72),who:'host',pose:'point_up',expression:'happy',emote:'idea'}]})
 }
}
require('./beats.cjs')({scenes,n,lead,friend,words,lines,actor,item,txt,rows,room,icons,cast})
save('build/direction-notes.md','## Visual story plan\n'+brief.split('## Visual story plan')[1].split('## Current storyboard')[0].split('| 1 (')[0]+notes.join('\n')+'\n')
save('storyboard.json',{...sb,cast,directedBy:'Codex',scenes,captionsByFormat:prev.captionsByFormat,endHold:2,transitionDuration:.21})
console.log(name,scenes.length,a.duration,a.word_timing)
