'use strict';
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {execFile}=require('node:child_process'),{promisify}=require('node:util');
const runFile=promisify(execFile),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fingerprint=key=>crypto.createHash('sha256').update(key).digest('hex');
async function atomicWrite(file,value){
  await fsp.mkdir(path.dirname(file),{recursive:true});
  const temporary=file+'.'+crypto.randomUUID()+'.tmp';
  try{
    await fsp.writeFile(temporary,typeof value==='string'?value:JSON.stringify(value),{flag:'wx',mode:0o600});
    for(let attempt=0;;attempt++){
      try{await fsp.rename(temporary,file);break;}catch(error){if(attempt>=4||!['EACCES','EPERM','EBUSY'].includes(error.code))throw error;await wait(30*(attempt+1));}
    }
  }finally{await fsp.unlink(temporary).catch(()=>{});}
}
async function readJson(file,max=128*1024*1024){const stat=await fsp.stat(file);if(stat.size>max)throw new Error('Слишком большой файл игры.');return JSON.parse(await fsp.readFile(file,'utf8'));}
async function loadProfile(directory){
  directory=path.resolve(directory||process.env.TAVERN_PROFILE_DIR||path.join(process.env.LOCALAPPDATA||os.homedir(),'AmberTavern'));
  await fsp.mkdir(directory,{recursive:true});const file=path.join(directory,'profile.json');let profile;
  try{profile=await readJson(file,1024*1024);}catch(error){if(error.code!=='ENOENT')throw new Error('Не удалось прочитать настройки игры: '+error.message);}
  if(!profile){
    const keys=crypto.generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
    profile={nodeId:crypto.randomUUID(),...keys,mode:'lan',folder:''};await atomicWrite(file,profile);
  }
  crypto.createPrivateKey(profile.privateKey);crypto.createPublicKey(profile.publicKey);
  return {profile,directory,async save(){await atomicWrite(file,profile);}};
}
function seal(value,recipients,identity){
  const key=crypto.randomBytes(32),iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
  const data=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);
  const keys={};for(const publicKey of new Set(Array.isArray(recipients)?recipients:[recipients]))keys[fingerprint(publicKey)]=crypto.publicEncrypt({key:publicKey,oaepHash:'sha256'},key).toString('base64');
  const envelope={v:1,sender:identity.publicKey,keys,iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')};
  envelope.signature=crypto.sign('sha256',Buffer.from(JSON.stringify(envelope)),{key:identity.privateKey,padding:crypto.constants.RSA_PKCS1_PSS_PADDING,saltLength:32}).toString('base64');return envelope;
}
function open(envelope,identity,expectedSender){
  if(envelope?.v!==1||typeof envelope.sender!=='string'||(expectedSender&&envelope.sender!==expectedSender))throw new Error('Не удалось подтвердить отправителя файлов игры.');
  const {signature,...body}=envelope;
  if(!crypto.verify('sha256',Buffer.from(JSON.stringify(body)),{key:envelope.sender,padding:crypto.constants.RSA_PKCS1_PSS_PADDING,saltLength:32},Buffer.from(signature||'','base64')))throw new Error('Повреждён файл игры.');
  const wrapped=envelope.keys?.[fingerprint(identity.publicKey)];if(!wrapped)throw new Error('Этот файл предназначен другому игроку.');
  const key=crypto.privateDecrypt({key:identity.privateKey,oaepHash:'sha256'},Buffer.from(wrapped,'base64'));
  const decipher=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(envelope.iv,'base64'));decipher.setAuthTag(Buffer.from(envelope.tag,'base64'));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(envelope.data,'base64')),decipher.final()]).toString('utf8'));
}
let pickerBusy=false;
async function chooseFolder(initial=''){
  if(process.platform!=='win32')throw new Error('Введите путь к общей папке в поле ниже.');
  if(pickerBusy)throw new Error('Окно выбора папки уже открыто.');pickerBusy=true;
  try{
    const script=await fsp.readFile(path.join(__dirname,'pick-folder.ps1'),'utf8');
    const result=await runFile('powershell.exe',['-NoProfile','-STA','-Command',script],{windowsHide:true,encoding:'utf8',env:{...process.env,TAVERN_INITIAL_FOLDER:initial},maxBuffer:1024*1024});
    const value=JSON.parse(result.stdout.replace(/^\uFEFF/,'').trim());return value.path||null;
  }finally{pickerBusy=false;}
}
module.exports={atomicWrite,readJson,loadProfile,seal,open,fingerprint,chooseFolder,wait};
