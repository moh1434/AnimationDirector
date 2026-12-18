// Staging specific to the event and to the words that trigger a reaction.
module.exports=({scenes,n,lead,friend,words,lines,actor,item,txt,rows,room,icons,cast})=>{
 const scene=id=>scenes.find(s=>s.id===id)
 const beat=i=>scene('beat-'+i)
 const trigger=(s,key)=>{
  const word=words.find(w=>w.s>=s.start&&w.s<s.end&&key.test(w.w))
  return word?Number((word.s-s.start).toFixed(3)):0
 }
 const hold=(i,who,prop,pose='hold_up')=>Object.assign(beat(i).characters.find(c=>c.who===who),{pose,holding:prop})
 const react=(i,who,key,pose,expression,emote,sound)=>{
  let s=beat(i),at=trigger(s,key)
  s.actions=s.actions.filter(e=>e.who!==who)
  s.actions.push({at,who,pose,expression,emote})
  s.actions.sort((a,b)=>a.at-b.at)
  if(sound)s.sfx=[{name:sound,at}]
 }
 const show=(i,key,prop,size=.258)=>{
  const s=beat(i),at=trigger(s,key)
  s.props=[item(prop,.416,size,at)]
 }
 const office=['newhire','coworker']
 const quizRoom=({5:'living_room',7:'living_room',9:'office',11:'office',12:'schoolyard',13:'classroom',14:'schoolyard',16:'home_kitchen',18:'living_room',19:'hallway',20:'classroom',21:'classroom',23:'park'})[n]
 for(const s of scenes.filter(s=>s.id.startsWith('quiz-'))){
   if(quizRoom)s.bg={type:quizRoom}
   if(quizRoom==='schoolyard')s.characters.forEach(c=>c.size=.415)
   if([5,7,9,11].includes(n))Object.assign(s.characters[0],{pose:'phone',holding:'phone'})
   if([16,18].includes(n))s.characters=[{...actor('noah',.26,'hold_up','proud',.47),holding:'clipboard'},actor('mom',.72,'think','confused',.5)]
   if([16,18].includes(n))s.actions[0].who='mom'
   if(n===20){s.characters[1].who='teacher';s.actions[0].who='teacher';cast.teacher={preset:'woman'}}
 }
 const hook=scene('hook')
 if(hook.texts.length>5)hook.texts.slice(1,-1).forEach((t,k)=>{t.size=53;t.y=.205+k*.058})
 if(n===5){
 hold(2,lead,'book');hold(3,lead,'phone','phone');hold(3,friend,'phone','phone')
 react(3,friend,/never/i,'shrug','shocked','exclaim','boing');react(4,lead,/forget/i,'cross','sad','sweat','thud')
 react(8,lead,/seven/i,'point_up','happy','idea','ding')
 }
 if(n===6){
 hold(2,lead,'backpack');hold(3,friend,'phone','phone');react(3,lead,/empty/i,'shrug','worried','sweat')
 beat(4).bg={type:'classroom'};hold(4,lead,'clipboard');react(4,lead,/test/i,'facepalm','shocked','exclaim','thud')
 show(4,/Friday/i,'clipboard')
 }
 if(n===7){
 hold(2,lead,'book');hold(3,lead,'phone','phone');react(3,lead,/buy/i,'celebrate','excited','sparkle','pop')
 react(4,lead,/dentist/i,'think','surprised','question','boing')
 }
 if(n===8){
 hold(2,lead,'clipboard');hold(2,friend,'book');hold(3,lead,'book');hold(4,lead,'clipboard')
 react(4,lead,/stuck/i,'think','confused','question','tick');react(8,lead,/compare/i,'point_up','happy','idea','ding')
 }
 if(n===9){
 for(const i of [2,3,4]){hold(i,lead,'phone','phone');hold(i,friend,'phone','phone')}
 react(3,lead,/happens/i,'scared','scared','sweat','alarm');react(4,friend,/people/i,'scared','worried','exclaim','pop')
 }
 if(n===10){
 hold(2,lead,'clipboard');hold(4,lead,'phone','phone');hold(8,friend,'book')
 react(3,lead,/midnight/i,'think','sad','sweat');react(4,friend,/copies/i,'write','happy','sparkle','pop')
 }
 if(n===11){
 hold(2,friend,'book');hold(4,lead,'credit_card')
 react(3,lead,/smart/i,'celebrate','proud','sparkle','sparkle');react(4,lead,/single/i,'shrug','confused','question')
 }
 if(n===12){
 hold(2,lead,'briefcase');hold(3,friend,'clock');react(3,lead,/down/i,'cross','worried','sweat','thud');react(4,lead,/three/i,'facepalm','sleepy','zzz','tick')
 }
 if(n===13){
 hold(2,lead,'calendar');react(3,lead,/nothing/i,'scared','shocked','sweat','thud');beat(4).bg={type:'living_room'};react(4,lead,/closes/i,'cross','worried','question');hold(8,lead,'letter')
 }
 if(n===14){
 hold(2,lead,'phone','phone');hold(3,lead,'phone','phone');react(3,lead,/raise/i,'celebrate','excited','sparkle','ding')
 hold(4,friend,'calendar');react(4,lead,/approve/i,'think','confused','question');hold(7,'host','letter')
 }
 if(n===15){
 hold(2,friend,'phone','phone');hold(3,lead,'phone','phone');react(3,lead,/whole/i,'hold_up','excited','sparkle')
 react(4,lead,/clue/i,'shrug','confused','question','tick')
 }
 if(n===16){
 hold(2,lead,'laptop');react(3,friend,/staff/i,'point','surprised','question','tick')
 react(4,lead,/hundreds/i,'scared','shocked','exclaim','thud');show(4,/battery/i,'battery')
 }
 if(n===17){
 for(const i of [2,3,4])hold(i,lead,'phone','phone')
 react(3,friend,/zooms/i,'think','thinking','question');react(4,lead,/three/i,'shrug','confused','exclaim')
 }
 if(n===18){
 hold(2,friend,'phone','phone');hold(3,friend,'phone','phone')
 react(4,friend,/coffee/i,'facepalm','laughing','sweat','boing')
 }
 if(n===19){
 hold(2,lead,'phone','phone');react(3,lead,/eggs/i,'think','worried','question');react(4,lead,/great/i,'celebrate','happy','idea','ding')
 }
 if(n===20){
 hold(2,lead,'letter');hold(3,lead,'phone','phone');react(3,lead,/weekends/i,'shrug','smug','question')
 hold(4,lead,'phone','phone');react(8,lead,/month/i,'point_up','happy','idea','ding')
 }
 if(n===21){
 hold(2,lead,'clipboard');hold(3,lead,'letter');react(3,lead,/stop/i,'cross','determined','anger');react(4,lead,/start/i,'facepalm','worried','sweat','thud')
 }
 if(n===22){
 hold(2,lead,'backpack');react(3,lead,/fine/i,'celebrate','smug','sparkle','ding');react(4,lead,/change/i,'think','confused','question')
 beat(7).texts=rows('3 + 3 = 6',.286,20,65)
 }
 if(n===23){
 const q=scene('quiz-1')
 if(q){
  const b=trigger(q,/know/i),a=trigger(q,/bandwagon/i)
  if(b>a&&a>0){
   q.props=[]
   q.texts=[{...txt('Which reply?',.278,55),out:a},...rows('A. Try again.',.357,20,57,a).map(t=>({...t,out:b})),...rows("B. What do you think I'd enjoy?",.365,20,56,b)]
   q.actions=[{at:a,who:'noah',pose:'cross',expression:'sad'},{at:b,who:'noah',pose:'explain',expression:'happy',emote:'idea'}]
  }
 }
 react(3,friend,/folds/i,'cross','angry','anger','thud');react(4,friend,/eight/i,'explain','happy','idea','ding')
 }
 for(const s of scenes){
 if(s.id==='name'&&n===14)s.texts.push(txt('Post hoc',.43,52,0,'#ffc83d'))
 if(s.id==='name'&&n===10)s.texts.push(txt('Appeal to pity',.43,52,0,'#ffc83d'))
 if(s.id==='name'&&n===6)s.texts.push(txt('Appeal to popularity',.43,50,0,'#ffc83d'))
 if(s.id==='name'&&n===23)s.texts=rows('22 questions',.34,21,75)
 if(s.id==='beat-3'||s.id==='beat-4')s.camera={zoom:s.id==='beat-3'?[1.02,1.075]:[1.06,1.015],focus:{x:.5,y:.61}}
 }
}
