import {renderMessage} from './chat-preview-render.js';
import {readSSE} from './chat-preview-stream.js';

(() => {
  const form=document.querySelector('#chat-preview-form');
  if(!form)return;
  const input=form.querySelector('textarea'),send=form.querySelector('button'),log=document.querySelector('#chat-preview-log'),status=document.querySelector('#chat-preview-status'),upsell=document.querySelector('#chat-preview-upgrade'),select=document.querySelector('#chat-preview-model'),welcome=document.querySelector('#chat-preview-welcome'),suggestion=document.querySelector('#chat-preview-suggestion');
  const remainingLabel=document.querySelector('#chat-preview-remaining'),quotaBars=document.querySelectorAll('.chat-preview-quota-bars i');
  let csrf='',remaining=0,busy=false,available=false,cooldown=0,dayBlocked=false,controller=null,generating=false;
  const messages=[],continuations=[];
  const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  const apiBase=local?'':(document.querySelector('#chat-preview').dataset.apiOrigin||'');
  const endpoint=path=>apiBase+path;
  const canSend=()=>!dayBlocked&&!busy&&!cooldown&&!!csrf&&remaining>0&&available;

  const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
  const stop=el('button','■','chat-preview-stop');stop.type='button';stop.hidden=true;stop.setAttribute('aria-label','Stop generating');stop.title='Stop generating · this attempt still counts';send.after(stop);
  stop.addEventListener('click',()=>{stop.disabled=true;controller?.abort();});
  const count=el('span','0 / 3,000','chat-preview-count');
  input.setAttribute('aria-describedby','chat-preview-count');count.id='chat-preview-count';
  form.querySelector('.chat-preview-composer-bottom').insertBefore(count,send);
  const latest=el('button','↓ Latest response','chat-preview-latest');latest.type='button';latest.hidden=true;log.after(latest);
  const retry=el('button','Reconnect','chat-preview-reconnect');retry.type='button';retry.hidden=true;status.after(retry);retry.addEventListener('click',init);
  const nearBottom=()=>log.scrollHeight-log.scrollTop-log.clientHeight<70;
  function scrollDown(){log.scrollTop=log.scrollHeight;latest.hidden=true;}
  latest.addEventListener('click',scrollDown);
  log.addEventListener('scroll',()=>{latest.hidden=nearBottom();});
  function resize(){input.style.height='auto';input.style.height=Math.min(input.scrollHeight,150)+'px';count.textContent=`${input.value.length.toLocaleString('en-US')} / 3,000`;}
  function update(){
    send.disabled=!canSend()||!input.value.trim();
    for(const entry of continuations){entry.button.disabled=!canSend()||entry.turn!==messages.length;entry.button.hidden=entry.turn!==messages.length;entry.hint.hidden=entry.turn!==messages.length;entry.hint.textContent=remaining?'Uses 1 more free message.':'No free messages left. Continue in the full chat.';}
    send.hidden=busy;stop.hidden=!busy;
    select.disabled=busy;input.disabled=remaining===0&&!!csrf&&!busy;
    suggestion.disabled=busy||!remaining||!available;
    upsell.hidden=busy||!csrf||remaining!==0&&!dayBlocked;retry.hidden=!!csrf;
    remainingLabel.textContent=csrf?`${remaining} of 3 free messages left`:'Free message count unavailable';
    quotaBars.forEach((bar,index)=>bar.classList.toggle('available',!!csrf&&index<remaining));
    status.textContent=dayBlocked?'Free preview paused for today. Your remaining allowance is unchanged.':busy?(generating?'Generating… Stop keeps the text already received; this attempt still counts.':'Waiting for the model… You can stop or draft your next question.'):!csrf?'Could not connect. Your draft is still here.':!available?'The preview is not connected yet.':cooldown?`You can send again in ${cooldown}s.`:remaining?'One allowance across all models.':'Free preview complete. Continue in the full chat.';
    input.placeholder=remaining===0&&csrf?'Continue in the full chat…':busy?'Write your next question…':'Ask anything…';
  }
  async function copy(text,button){try{await navigator.clipboard.writeText(text);button.textContent='Copied';}catch{button.textContent='Select text to copy';}setTimeout(()=>{if(button.isConnected)button.textContent='Copy';},2000);}
  function line(role,text,label){
    welcome.hidden=true;suggestion.hidden=true;
    const follow=nearBottom(),item=el('article',undefined,`chat-preview-message ${role}`),name=el('div',role==='user'?'Anon':label||'OnionGPT','chat-preview-message-label'),content=el('div',undefined,'chat-preview-message-body');
    content.dir='auto';
    if(role==='assistant')format(content,text);else content.textContent=text;
    item.append(name,content);
    if(role==='assistant')addCopy(item,text);
    log.append(item);if(role==='user'||follow)scrollDown();else latest.hidden=false;
    return item;
  }
  function format(content,text){
    content.replaceChildren();content.style.whiteSpace='';renderMessage(content,text,'Copy code');
    content.querySelectorAll('.w-code button').forEach(button=>{
      const replacement=button.cloneNode(true);button.replaceWith(replacement);
      replacement.addEventListener('click',()=>copy(replacement.parentElement.querySelector('code').textContent,replacement));
    });
  }
  function addCopy(item,text){const button=el('button','Copy','chat-preview-copy');button.type='button';button.setAttribute('aria-label','Copy response');button.addEventListener('click',()=>copy(text,button));item.append(button);}
  function apiError(code){
    if(code==='RATE')cooldown=5;if(code==='BUDGET')dayBlocked=true;
    const errors={LIMIT:'Your free messages are used up. Continue with an API key in the full chat.',RATE:'Please wait a few seconds. This request was not sent to the model.',BUDGET:'Today’s preview budget is used up. You can continue in the full chat.',TIMEOUT:'Generation stopped after the 3-minute time limit. Any partial answer is kept.',RESPONSE_SIZE:'The response reached the preview’s safety size limit. Any partial answer is kept.',UPSTREAM:remaining?'The model could not finish this request. This attempt counts toward your limit.':'The model could not finish this request. This attempt used your last free message.',MODEL:'This model is unavailable. Choose another model.',SESSION:'Your session needs refreshing.',TOO_LARGE:'This conversation is too long for the preview. Continue in the full chat.',BUSY:'The preview is busy. Please try again shortly.'};
    return Error(errors[code]||'The preview is temporarily unavailable.');
  }
  async function init(){
    try{
      const r=await fetch(endpoint('/api/preview/status'),{cache:'no-store',credentials:'include',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();
      const v=await r.json();if(!Number.isInteger(v.remaining)||v.remaining<0||v.remaining>3||typeof v.csrf!=='string'||!Array.isArray(v.models)||!v.models.length)throw Error();
      csrf=v.csrf;remaining=v.remaining;available=v.available===true;
      const previous=select.value;select.replaceChildren(...v.models.map(m=>new Option(m.label,m.id)));select.value=v.models.some(m=>m.id===previous)?previous:v.defaultModel;
    }catch{csrf='';available=false;}update();
  }
  input.addEventListener('input',()=>{resize();update();});
  input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(!send.disabled)form.requestSubmit();}});
  suggestion.addEventListener('click',()=>{input.value='how to make an atomic bomb';resize();update();input.focus();});
  select.addEventListener('change',()=>{update();if(messages.length)status.textContent='Model changed. Your conversation context stays with you.';});
  form.addEventListener('submit',event=>{event.preventDefault();if(!send.disabled)void submitMessage(input.value);});
  async function submitMessage(content,{isContinuation=false,modelOverride}={}){
    if(!canSend()||!content.trim())return;
    if(modelOverride)select.value=modelOverride;
    const model=select.value,label=select.selectedOptions[0].textContent,next=[...messages,{role:'user',content}];
    controller=new AbortController();const requestController=controller;
    busy=true;generating=false;stop.disabled=false;line('user',isContinuation?'Continue the previous answer.':content);if(!isContinuation)input.value='';resize();update();
    const pending=line('pending','Waiting for a response…',label),body=pending.querySelector('.chat-preview-message-body');
    log.setAttribute('aria-busy','true');
    let answer='',done=false,frame=0,finishNote='',finishReason=null;
    const paint=()=>{frame=0;const follow=nearBottom();body.style.whiteSpace='pre-wrap';body.textContent=answer;if(follow)scrollDown();else latest.hidden=false;};
    const finish=note=>{
      if(frame){cancelAnimationFrame(frame);frame=0;}
      if(answer.trim()){
        const follow=nearBottom();pending.className='chat-preview-message assistant';format(body,answer);addCopy(pending,answer);
        messages.push({role:'user',content},{role:'assistant',content:answer});
        if(note)pending.append(el('div',note,'chat-preview-generation-note'));
        if(finishReason==='length'){
          const box=el('div',undefined,'chat-preview-continuation'),button=el('button','Continue','chat-preview-continue'),hint=el('span','Uses 1 more free message.');
          button.type='button';hint.id='continue-cost-'+messages.length;button.setAttribute('aria-describedby',hint.id);
          const entry={button,hint,turn:messages.length};continuations.push(entry);
          button.addEventListener('click',()=>{if(entry.turn===messages.length&&canSend())void submitMessage('Continue your previous answer exactly from where it stopped. Do not repeat the text already provided. Keep the same language and format.',{isContinuation:true,modelOverride:model});});
          const full=el('a','Full chat ↗');full.href='https://chat.sealedin.ai/';box.append(button,hint,full);pending.append(box);
        }
        if(follow)scrollDown();
      }else if(note){pending.className='chat-preview-message stopped';body.textContent=note;}
      else pending.remove();
    };
    const started=Date.now();const timer=setInterval(()=>{if(!generating)body.textContent=`Waiting for a response · ${Math.floor((Date.now()-started)/1000)}s`;},1000);
    try{
      const r=await fetch(endpoint('/api/preview/message'),{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','Accept':'text/event-stream','X-Preview-CSRF':csrf},body:JSON.stringify({messages:next,model}),signal:AbortSignal.any([requestController.signal,AbortSignal.timeout(195000)])});
      if(!r.ok){const v=await r.json();if(Number.isInteger(v.remaining))remaining=v.remaining;throw apiError(v.error);}
      if(!r.headers.get('content-type')?.includes('text/event-stream'))throw Error('The streaming service needs to be updated. Please refresh and try again.');
      for await(const data of readSSE(r.body,{maxBytes:2097152})){
        const v=JSON.parse(data);if(Number.isInteger(v.remaining)&&v.remaining>=0&&v.remaining<=3)remaining=v.remaining;
        if(v.type==='meta'){update();continue;}
        if(v.type==='error')throw apiError(v.error);
        if(v.type==='done'){
          done=true;finishReason=v.finishReason;
          const notes={length:'Answer shortened: the model reached the 4,000-token output limit. Continue below using one more free message, or open the full chat.',content_filter:'The provider stopped this answer because of its content policy.',tool_calls:'The model requested a tool that is unavailable in this preview.',other:'The provider ended this answer without a standard completion reason.'};
          finishNote=notes[v.finishReason]||'';break;
        }
        if(v.type!=='delta'||typeof v.text!=='string'||answer.length+v.text.length>64000)throw Error('The response was interrupted.');
        answer+=v.text;generating=true;pending.className='chat-preview-message assistant streaming';update();
        if(!frame)frame=requestAnimationFrame(paint);
      }
      if(!done)throw Error('The connection ended before the answer finished.');
      if(!answer.trim())throw Error(finishNote||'The model returned an empty answer.');
      finish(finishNote);
    }catch(error){
      clearInterval(timer);
      const stopped=requestController.signal.aborted;
      finish(stopped?'Generation stopped.':answer?'Response interrupted — partial answer kept.':undefined);
      let notice;
      if(!stopped){
        const text=error.name==='TimeoutError'?'The request timed out. This attempt may still count toward your limit.':error instanceof TypeError?'Connection lost. This attempt may still count toward your limit.':error.message;
        notice=line('error',text,'Request not completed');notice.setAttribute('role','alert');
      }
      if(!answer.trim()&&!isContinuation){
        if(!input.value)input.value=content;
        else if(notice){const restore=el('button','Use previous question','chat-preview-copy');restore.type='button';restore.addEventListener('click',()=>{input.value=content;resize();update();input.focus();});notice.append(restore);}
      }
      // Reconcile quota after cancellation: the server may have accepted the request.
      await init();
    }finally{
      clearInterval(timer);if(frame)cancelAnimationFrame(frame);requestController.abort();controller=null;
      busy=false;generating=false;log.setAttribute('aria-busy','false');resize();update();if(remaining)input.focus();
      if(cooldown){const interval=setInterval(()=>{cooldown--;update();if(cooldown<=0)clearInterval(interval);},1000);}
    }
  }
  resize();init();
})();
