const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const local=name=>require(path.resolve('node_modules/.pnpm',fs.readdirSync('node_modules/.pnpm').find(v=>v.startsWith(name+'@')),'node_modules',name))
const sharp=local('sharp'), font=local('fontkit').openSync('C:/Windows/Fonts/ariblk.ttf')
const job=__dirname+'/',list=require('./titles.json'),W=941,H=1672,base='projects/explainer/02-what-is-an-argument-anyway/publishing/en/thumbnail.png'
const png=(data,h=H)=>sharp(data,{raw:{width:W,height:h,channels:3}})
const svg=(s,h=700)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+h+'" viewBox="0 0 '+W+' '+h+'"><g stroke-linejoin="round" stroke-linecap="round">'+s+'</g></svg>')
function lettering(str,center,top,height,maxWidth,ratio,gap,weight){
 const glyphs=Array.from(str,c=>c===' '?null:font.glyphForCodePoint(c.codePointAt(0)))
 const widths=glyphs.map(g=>g?(g.bbox.maxX-g.bbox.minX)/1466*height:height*.22)
 const spacing=(glyphs.length-1)*gap
 const sx=Math.min(ratio,(maxWidth-spacing)/widths.reduce((a,b)=>a+b))
 let x=center-(widths.reduce((a,b)=>a+b)*sx+spacing)/2
 return glyphs.map((g,i)=>{
   let d=''
   if(g){
    const k=g.codePoints[0]===36?.85:g.codePoints[0]===44?.73:1
    d=g.path.commands.map(({command,args})=>({moveTo:'M',lineTo:'L',quadraticCurveTo:'Q',bezierCurveTo:'C',closePath:'Z'}[command]+args.map((v,j)=>(j%2?top+height*(.5+k*(.5-v/1466)):x+(v-g.bbox.minX)*height*sx/1466).toFixed(2)).join(' '))).join('')
   }
   x+=widths[i]*sx+gap
   return d
 }).join('')
}
const ink=(d,col,w,y=0)=>'<path transform="translate(0 '+y+')" fill="'+col+'" stroke="'+col+'" stroke-width="'+w+'" d="'+d+'"/>'
async function main(){
 const raw=async file=>sharp(file).removeAlpha().raw().toBuffer()
 const source=await raw(base),bg=await raw(job+'plate.png')
 assert.equal(bg.length,W*H*3)
 // Preserve the existing illustration, the line on the right and the upper margins.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const k=3*(x+y*W),blend=Math.max(0,Math.min(1,(y-165)/30,(670-y)/20,(x-2)/15,(936-x)/14,(935-(y-540)*.41-x)/9))
  for(let j=k;j<k+3;j++)bg[j]=Math.round(bg[j]*blend+source[j]*(1-blend))
 }
 const header=await sharp(base).extract({left:191,top:198,width:555,height:63}).ensureAlpha().raw().toBuffer()
 for(let i=0;i<header.length;i+=4){
   let a=Math.min(1,Math.max(0,(header[i]-47)/196))
   header[i]=251;header[i+1]=231;header[i+2]=255;header[i+3]=Math.round(255*a)
 }
 const brand=await sharp(header,{raw:{width:555,height:63,channels:4}}).png().toBuffer()
 const tiles=[]
 for(const {n,dir,line,copy} of list){
  assert.equal(fs.readFileSync(dir+'title.txt','utf8').trim(),line)
  const three=copy.length===3,mid=three?102:229,shift=n>=10?16:0
  const number=lettering(String(n),741+shift,mid-19,40,shift?63:32,.84,5)
  const headerArt='<path stroke="#e487f8" stroke-width="7.5" d="M77 '+mid+'H'+(162-shift)+' M'+(792+shift)+' '+mid+'H864"/>'+ink(number,'#fbe7ff',1)
  const specs=three?[[164,123],[319,125],[475,128]]:[[298,143],[474,150]]
  const rows=copy.map((s,i)=>{
   const [t,h]=specs[i],yellow=i===1
   const d=lettering(s,470.5,t,h,i===copy.length-1?850:862,.96,three?12:13)
   return {d,col:yellow?'#fff000':'#fffefe'}
  })
  const shape=rows.map(({d})=>ink(d,'#07020c',25,8)+ink(d,'#07020c',21)).join('')
  const type=rows.map(({d,col})=>ink(d,col,6)).join('')
  const shadow=await sharp(svg(shape)).blur(10).png().toBuffer()
  const top=await png(bg.subarray(0,W*700*3),700).composite([
    {input:shadow,left:0,top:0},{input:svg(shape+type+headerArt),left:0,top:0},
    {input:brand,left:176-shift,top:mid-33}
  ]).removeAlpha().png().toBuffer()
  const result=await png(bg).composite([{input:top,top:0,left:0}]).png().toBuffer()
  const data=await raw(result)
  assert(data.subarray(3*W*680).equals(source.subarray(3*W*680)), 'Artwork mismatch '+n)
  fs.writeFileSync(job+n+'.png',result)
  tiles.push({input:await sharp(result).resize(235,418,{fit:'fill'}).png().toBuffer(),left:(n-4)%5*239,top:Math.floor((n-4)/5)*422})
 }
 await sharp({create:{width:1191,height:1684,channels:3,background:'#ffffff'}}).composite(tiles).png().toFile(job+'preview.png')
 if(process.argv.includes('--publish'))for(const {n,dir} of list)fs.copyFileSync(job+n+'.png',dir+'thumbnail.png')
}
main().catch(e=>{console.error(e);process.exitCode=1})
