'use strict';
(()=>{
  if(!location.pathname.startsWith('/tavern/'))return;
  const toggle=document.getElementById('social-toggle'),panel=document.getElementById('social-panel');
  const content=document.getElementById('social-content'),status=document.getElementById('social-status');
  const labels={offline:'Не в сети',available:'Свободен',waiting:'Ждёт игроков',bots:'Играет с ботами',multiplayer:'Играет с людьми'};
  let socialData=null,tab='lobbies',peer='',seen=new Set(),initialized=false,unread=0,running=false;
  const btn=(action,label,target='')=>'<button type="button" class="secondary" data-social-action="'+action+'" data-target="'+esc(target)+'">'+label+'</button>';
  function renderSocial(){
    if(!socialData||panel.hidden)return;
    document.querySelectorAll('[data-social-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.socialTab===tab)));
    if(tab==='lobbies'){
      content.innerHTML='<p class="social-muted">Открытые комнаты · '+socialData.lobbies.length+'</p>'+socialData.lobbies.map(r=>'<article class="social-row"><div><strong>'+esc(r.host)+'</strong><small>Комната '+esc(r.code)+' · '+r.players+'/'+r.seats+'</small></div>'+(r.joinable?btn('join','Войти',r.code):'<small>Закрыта</small>')+'</article>').join('')+(socialData.lobbies.length?'':'<p>Пока нет открытых комнат.</p>');
    }else if(tab==='players'||tab==='friends'){
      const users=socialData.players.filter(p=>tab==='players'||p.friend);
      const requests=tab==='friends'?socialData.requests.map(p=>'<article class="social-row"><div><strong>'+esc(p.name)+'</strong><small>Запрос дружбы</small></div>'+btn('accept','Принять',p.id)+btn('decline','Отклонить',p.id)+'</article>').join(''):'';
      content.innerHTML=requests+users.map(p=>'<article class="social-row"><div><strong>'+esc(p.name)+'</strong><small>'+labels[p.status]+'</small></div><div class="social-row-actions">'+btn('chat','Написать',p.id)+(p.friend?btn('remove','Удалить',p.id):p.requested?'<small>Запрос отправлен</small>':btn('friend','В друзья',p.id))+(state?.phase==='lobby'&&p.status!=='offline'?btn('invite','Позвать',p.id):'')+'</div></article>').join('')+(!users.length&&!requests?'<p>Список пока пуст.</p>':'');
    }else{
      const active=content.querySelector('input:focus');
      const selection=active?[active.selectionStart,active.selectionEnd]:null;
      const correspondents=[...new Map([...socialData.players,...socialData.messages.map(m=>({id:m.from===socialData.me?m.to:m.from,name:m.from===socialData.me?socialData.players.find(p=>p.id===m.to)?.name||'Игрок':m.name}))].map(p=>[p.id,p])).values()];
      const draft=content.querySelector('#social-message')?.value||'';
      const messages=socialData.messages.filter(m=>!peer||m.from===peer||m.to===peer);
      const previousBox=content.querySelector('.social-messages');const scroll=previousBox&&previousBox.scrollHeight-previousBox.clientHeight-previousBox.scrollTop>20?previousBox.scrollTop:undefined;
      content.innerHTML='<label>Собеседник<select id="social-peer"><option value="">Все сообщения</option>'+correspondents.map(p=>'<option value="'+esc(p.id)+'" '+(peer===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label><div class="social-messages">'+messages.map(m=>'<article class="social-message '+(m.from===socialData.me?'mine':'')+'"><small>'+esc(m.name)+' · '+new Date(m.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})+'</small><p>'+esc(m.text)+'</p>'+(m.type==='invite'&&m.to===socialData.me?btn('join','Принять приглашение',m.code):'')+'</article>').join('')+'</div>'+(peer?'<form id="social-form"><input id="social-message" maxlength="500" required placeholder="Сообщение" value="'+esc(draft)+'"><button class="primary" type="submit">Отправить</button></form>':'<p class="social-muted">Выберите игрока, чтобы написать.</p>');
      const box=content.querySelector('.social-messages');box.scrollTop=scroll===undefined?box.scrollHeight:scroll;
      if(selection){const input=content.querySelector('#social-message');input?.focus({preventScroll:true});input?.setSelectionRange(...selection);}
    }
  }
  async function request(action='list',target='',extra={}){
    if(running){if(action==='list')return false;await running;return request(action,target,extra);}
    let release;running=new Promise(resolve=>{release=resolve;});
    try{
      socialData=await api('social',{action,target,...extra});
      for(const m of socialData.messages){if(initialized&&!seen.has(m.id)&&m.to===socialData.me){unread++;if(m.type==='invite')toast(m.name+' приглашает в комнату '+m.code);}seen.add(m.id);}
      ratingProfileId=socialData.me;if(!initialized&&!session&&innerWidth>900){panel.hidden=false;toggle.setAttribute("aria-expanded","true");}
      initialized=true;toggle.hidden=false;document.getElementById('social-unread').textContent=unread?'('+unread+')':'';
      status.textContent='';renderSocial();return true;
    }catch(error){status.textContent=error.message;return false;}finally{running=false;release();}
  }
  function open(){panel.hidden=false;toggle.setAttribute('aria-expanded','true');unread=0;document.getElementById('social-unread').textContent='';renderSocial();void request();}
  toggle.addEventListener('click',()=>panel.hidden?open():close());
  function close(){panel.hidden=true;toggle.setAttribute('aria-expanded','false');}
  document.getElementById('social-close').addEventListener('click',close);
  panel.addEventListener('click',async event=>{
    const b=event.target.closest('button');if(!b)return;
    if(b.dataset.socialTab){tab=b.dataset.socialTab;renderSocial();return;}
    const action=b.dataset.socialAction,target=b.dataset.target;
    if(action==='chat'){peer=target;tab='chat';renderSocial();return;}
    if(action==='join'){
      if(state?.code===target){close();return;}
      if(state&&!window.confirm('Покинуть текущую комнату и перейти в новую?'))return;
      if(busy)return;busy=true;
      try{
        const result=await api('join',{code:target,switchFrom:session||undefined});
        stream?.close();saveSession({code:result.code,token:result.token,scope:networkScope()});
        selected=null;pendingPlay=null;targetingPower=null;targetingSpell=null;playRequests.clear();if(modalKind==="discover"||modalKind==="timewarp")modalKind=null;closeModal();
        acceptState(result.state);connect();close();
      }catch(error){status.textContent=error.message;}finally{busy=false;}
      return;
    }
    if(action)await request(action,target);
  });
  content.addEventListener('change',event=>{if(event.target.id==='social-peer'){peer=event.target.value;renderSocial();}});
  content.addEventListener('submit',async event=>{
    if(event.target.id!=='social-form')return;event.preventDefault();
    const input=content.querySelector('#social-message'),text=input.value;
    if(await request('message',peer,{text})){const current=content.querySelector('#social-message');if(current)current.value='';}
  });
  void request();setInterval(()=>{void request();},5000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void request();});
})();
