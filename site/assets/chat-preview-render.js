// Homepage preview message renderer.
// Rich path: marked (GFM) -> highlight.js -> DOMPurify -> KaTeX, all vendored same-origin.
// Legacy path (no vendors or sanitizer failure): the original text-only subset renderer.
const SENTINEL_OPEN='\uE0BB',SENTINEL_CLOSE='\uE0BC';
const rich=()=>typeof window!=='undefined'&&window.marked&&window.DOMPurify;
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let configured=false;
function configureMarked(){
 if(configured||!window.marked)return;configured=true;
 const R=window.marked.Renderer;
 R.prototype.code=function(code,infostring){
  const lang=(infostring||'').trim().split(/\s+/)[0];
  let body=null;
  if(window.hljs){try{body=window.hljs.getLanguage(lang)
    ?window.hljs.highlight(code,{language:lang,ignoreIllegals:true}).value
    :window.hljs.highlight(code,{language:'plaintext'}).value;}catch{body=null;}}
  if(body==null)body=esc(code);
  return `<div class="w-code"><div class="w-code-head"><span class="w-code-lang">${esc(lang||'text')}</span><span class="w-code-actions"><button type="button" data-code-wrap>Wrap</button><button type="button" data-code-copy>Copy</button></span></div><pre><code class="hljs">${body}</code></pre></div>`;
 };
 R.prototype.table=function(header,body){
  return `<div class="md-table-wrap"><div class="md-table-scroll"><table><thead>${header}</thead><tbody>${body}</tbody></table></div><div class="md-table-foot"><button type="button" data-csv>Download CSV</button></div></div>`;
 };
 window.marked.use({gfm:true,breaks:true,headerIds:false,mangle:false});
}
// Pull display math ($$..$$, \[..\]) and inline \(..\) out of the text so the
// markdown parser never sees TeX. Unmatched delimiters stay literal while streaming.
function maskMath(text){
 const store=[];
 const stash=(_,body)=>{store.push(body);return `${SENTINEL_OPEN}${store.length-1}${SENTINEL_CLOSE}`;};
 const masked=text
  .replace(/\$\$([\s\S]+?)\$\$/g,stash)
  .replace(/\\\[([\s\S]+?)\\\]/g,stash)
  .replace(/\\\(([\s\S]+?)\\\)/g,stash);
 return {masked,store};
}
function hydrateMath(container,store){
 if(!store.length)return;
 if(!window.katex){
  const plain=t=>t;
  const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT);
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){
   if(!node.nodeValue.includes(SENTINEL_OPEN))continue;
   const frag=document.createDocumentFragment();
   node.nodeValue.split(new RegExp(`(${SENTINEL_OPEN}\\d+${SENTINEL_CLOSE})`)).forEach(part=>{
    const m=new RegExp(`^${SENTINEL_OPEN}(\\d+)${SENTINEL_CLOSE}$`).exec(part);
    if(m)frag.append(document.createTextNode(store[m[1]]));else if(part)frag.append(document.createTextNode(part));
   });
   node.replaceWith(frag);
  }
  return;
 }
 const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){
  if(!node.nodeValue.includes(SENTINEL_OPEN))continue;
  const frag=document.createDocumentFragment();
  node.nodeValue.split(new RegExp(`(${SENTINEL_OPEN}\\d+${SENTINEL_CLOSE})`)).forEach(part=>{
   const m=new RegExp(`^${SENTINEL_OPEN}(\\d+)${SENTINEL_CLOSE}$`).exec(part);
   if(m){
    const span=document.createElement('span');
    span.className='md-math';
    try{window.katex.render(store[m[1]],span,{throwOnError:false,displayMode:true});}
    catch{span.textContent=store[m[1]];}
    frag.append(span);
   }else if(part)frag.append(document.createTextNode(part));
  });
  node.replaceWith(frag);
 }
}
function decorate(container){
 for(const a of container.querySelectorAll('a[href^="http"]')){a.target='_blank';a.rel='noopener noreferrer nofollow';}
}
export function renderMessage(container,text,copyLabel){
 container.replaceChildren();
 if(!rich())return legacy(container,text,copyLabel);
 configureMarked();
 const {masked,store}=maskMath(text);
 let html;
 try{html=window.marked.parse(masked);}catch{html='<p>'+esc(text)+'</p>';}
 try{container.innerHTML=window.DOMPurify.sanitize(html,{ADD_ATTR:['start','checked','disabled','target','rel','colspan','rowspan']});}
 catch{return legacy(container,text,copyLabel);}
 hydrateMath(container,store);
 decorate(container);
}

// ---- legacy single-pass renderer (fallback; also keeps old visual contract) ----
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
function legacy(container,text,copyLabel){
 let code=null,list=null,paragraph=[];
 const flush=()=>{if(paragraph.length){const p=document.createElement('p');inline(p,paragraph.join('\n'));container.append(p);paragraph=[];}};
 for(const line of text.split('\n')){
  if(/^\s*```/.test(line)){
   flush();list=null;if(code){code=null;continue;}
   const wrapper=document.createElement('div'),pre=document.createElement('pre'),body=document.createElement('code'),button=document.createElement('button');
   wrapper.className='w-code';button.type='button';button.textContent=copyLabel;button.setAttribute('data-code-copy','');
   pre.append(body);wrapper.append(button,pre);container.append(wrapper);code=body;continue;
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
