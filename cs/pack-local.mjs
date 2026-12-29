import fs from 'node:fs'
import path from 'node:path'

const [client,mod,out]=process.argv.slice(2)
if(!out||fs.existsSync(out))throw Error("Supply CS directory, SNoKi cstrike and a new output directory")
function copy(src,dst){
 const target=path.join(out,dst)
 fs.mkdirSync(path.dirname(target),{recursive:true})
 fs.copyFileSync(src,target)
}
const maps=JSON.parse(fs.readFileSync('src/rules.ts','utf8').match(/export const maps=(\[.*?\])/)[1])
const rotation=fs.readFileSync(path.join(mod,'mapcycle.txt'),'utf8').trim().split(/\s+/)
for(const name of maps)for(const ext of ['bsp','nav','bmp']){
 const file=name+'.'+ext
 const source=path.join(client,'cstrike',ext==='bmp'?'overviews':'maps',file)
 copy(source,'public/maps/'+file)
 if(file==='de_dust2.bmp')copy(source,'public/dust.bmp')
}
for(const name of rotation){
 if(!/^[a-z0-9_]+$/i.test(name))throw Error(name)
 copy(path.join(mod,'maps',name+'.bsp'),'public/maps/'+name.toLowerCase()+'.bsp')
}
const base=new Map(),extra=new Map()
function collect(root,game,files){
 function walk(rel){
  for(const entry of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
   const file=rel+entry.name,key=file.toLowerCase()
   if(entry.isDirectory()&&(!rel?/^(models|gfx|sprites|sound|events|resource|overviews)$/.test(key):true)){walk(file+'/');continue}
   if(!entry.isFile()||!/^[-a-z0-9_ .+/()[\]@!#{}~]+$/.test(key))continue
   if(files===extra&&key==="liblist.gam")continue
   if(!/^(delta\.lst|[0-9]+_textscheme\.txt|commandmenu\.txt|bot(profile|chatter)\.db|autobuy\.txt|rebuy\.txt|spect.*menu\.txt|valve\.rc|resource\/(cstrike|valve|gameui)_english\.txt)$/.test(key)&&!(/\.(mdl|spr|bmp|tga|wav|sc|wad|res|ttf|vmt|dds)$/.test(key)||/^(sprites|overviews)\/.*\.txt$|^(liblist.gam|titles.txt|sentences.txt|sound\/sentences.txt|sound\/materials.txt)$/.test(key)))continue
   if(/(^|\/)(music|media|mp3|songs?)\/|music|song|soundtrack|gamestartup|round(end|start)|tempdecal|cached.wad|logo\.bmp/.test(key))continue
   if(key.endsWith('.wav')&&fs.statSync(path.join(root,file)).size>1500000)continue
   files.set(game+'/'+key,path.join(root,file))
  }
 }
 walk('')
}
for(const game of ['valve','cstrike'])collect(path.join(client,game),game,base)
for(const ext of ['bsp','nav'])base.set('cstrike/maps/de_dust2.'+ext,path.join(out,'public/maps/de_dust2.'+ext))
collect(mod,'cstrike',extra)
for(const map of rotation){const rel='maps/'+map+'.txt';if(fs.existsSync(path.join(mod,rel)))extra.set('cstrike/'+rel.toLowerCase(),path.join(mod,rel))}
function pack(files,name){
 const index=[],fd=fs.openSync(path.join(out,'public',name+'.dat'),'wx')
 let size=0
 for(const [key,file] of files){
  const data=fs.readFileSync(file)
  if(!data.length||files===extra&&base.has(key)&&data.equals(fs.readFileSync(base.get(key))))continue
  fs.writeFileSync(fd,data)
  index.push([key,data.length]);size+=data.length
 }
 fs.closeSync(fd)
 if(fs.statSync(path.join(out,'public',name+'.dat')).size!==size)throw Error('Size mismatch')
 fs.writeFileSync(path.join(out,'public',name==='game'?'files.json':'zombi.json'),JSON.stringify(index))
 console.log(name,index.length,size)
}
pack(base,'game');pack(extra,'zombi')
fs.cpSync('vendor/xash',path.join(out,'vendor/xash'),{recursive:true})
if(fs.existsSync('vendor/cs'))fs.cpSync('vendor/cs',path.join(out,'vendor/cs'),{recursive:true})
console.log(maps.length,rotation.length)
