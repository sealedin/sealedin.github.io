// Render a small Markdown subset using text nodes only: no HTML or remote resources.
function inline(container,text){
 const tokens=/(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*)/g;let offset=0;
 for(const match of text.matchAll(tokens)){
  container.append(document.createTextNode(text.slice(offset,match.index)));
  const token=match[0],code=token.startsWith('`'),bold=token.startsWith('**')||token.startsWith('__');
  const node=document.createElement(code?'code':bold?'strong':'em'),n=bold?2:1;
  node.textContent=token.slice(n,-n);container.append(node);offset=match.index+token.length;
 }
 container.append(document.createTextNode(text.slice(offset)));
}
export function renderMessage(container,text,copyLabel){
 let code=null,list=null,paragraph=[];
 const flush=()=>{if(paragraph.length){const p=document.createElement('p');inline(p,paragraph.join('\n'));container.append(p);paragraph=[];}};
 for(const line of text.split('\n')){
  if(/^\s*```/.test(line)){
   flush();list=null;if(code){code=null;continue;}
   const wrapper=document.createElement('div'),pre=document.createElement('pre'),body=document.createElement('code'),button=document.createElement('button');
   wrapper.className='w-code';button.type='button';button.textContent=copyLabel;button.addEventListener('click',()=>navigator.clipboard.writeText(body.textContent).catch(()=>{}));pre.append(body);wrapper.append(button,pre);container.append(wrapper);code=body;continue;
  }
  if(code){code.textContent+=line+'\n';continue;}
  if(!line.trim()){flush();list=null;continue;}
  const heading=/^(#{1,4})\s+(.+)$/.exec(line),bullet=/^\s*(?:([-*+])|(\d{1,9})[.)])\s+(.+)$/.exec(line);
  if(heading){flush();list=null;const h=document.createElement('h'+Math.min(heading[1].length+2,6));inline(h,heading[2]);container.append(h);continue;}
  if(bullet){flush();const tag=bullet[1]?'ul':'ol';if(!list||list.tagName.toLowerCase()!==tag){list=document.createElement(tag);if(bullet[2])list.setAttribute('start',bullet[2]);container.append(list);}const li=document.createElement('li');if(bullet[2])li.setAttribute('value',bullet[2]);inline(li,bullet[3]);list.append(li);continue;}
  list=null;paragraph.push(line);
 }
 flush();
}
