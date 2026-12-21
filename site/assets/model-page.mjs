import {estimate,dollars} from './model-math.mjs';
const root=document.querySelector('#model-app');
const id=root.dataset.modelId;
let data=JSON.parse(root.dataset.snapshot), current=data.models.find(m=>m.id===id);
const form=document.querySelector('#cost-form'),select=document.querySelector('#compare-select');
const event=name=>{if(typeof window.gtag==='function')window.gtag('event',name,{model_id:id});};
event('model_page_view');
document.querySelectorAll('[data-event]').forEach(a=>a.addEventListener('click',()=>event(a.dataset.event)));
document.querySelectorAll('a[href="/#buy"]:not([data-event])').forEach(a=>a.addEventListener('click',()=>event('get_api_key_click')));
document.querySelectorAll('a[href="/docs"]:not([data-event]),a[href="/agents"]:not([data-event])').forEach(a=>a.addEventListener('click',()=>event('documentation_click')));
let trackedCost=false;
function calculate(){
 try{
  if(!current)throw new Error('This route is no longer in the live catalog.');
  const f=form.elements;
  if(['input','output','daily','monthly'].some(k=>f[k].value===''))throw new Error('Complete every field.');
  const result=estimate(current,...['input','output','daily','monthly'].map(k=>Number(f[k].value)));
  for(const key of ['request','daily','monthly'])document.querySelector('#cost-'+key).textContent=dollars(result[key]);
  document.querySelector('#cost-error').textContent='';
 }catch(error){document.querySelector('#cost-error').textContent=error.message;for(const key of ['request','daily','monthly'])document.querySelector('#cost-'+key).textContent='Unavailable';}
}
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',e=>{
 if(e.target.name==='daily')form.elements.monthly.value=Number(e.target.value)*30;
 if(e.target.name==='monthly')form.elements.daily.value=Number(e.target.value)/30;
 calculate();
});
form.addEventListener('change',()=>{if(!trackedCost){event('pricing_calculator_interaction');trackedCost=true;}});
function compare(){
 const other=data.models.find(m=>m.id===select.value);
 if(!current||!other)return;
 const tbody=document.querySelector('#compare-body');tbody.replaceChildren();
 for(const m of [current,other]){
  const tr=document.createElement('tr'),th=document.createElement('th'),a=document.createElement('a');th.scope='row';
  a.href='/'+m.slug;a.textContent=m.name||m.id;th.append(a);tr.append(th);
  for(const value of [dollars(m.input_usd_per_mtok),dollars(m.output_usd_per_mtok),Number(m.max_input_tokens).toLocaleString('en-US'),Number(m.max_output_tokens).toLocaleString('en-US'),m.uncensored?'Uncensored':'Standard']){const td=document.createElement('td');td.textContent=value;tr.append(td);}
  tbody.append(tr);
 }
}
select.addEventListener('change',()=>{compare();event('model_comparison_interaction');});
const panels=[...document.querySelectorAll('[data-code-panel]')],tabs=[...document.querySelectorAll('[data-code-tab]')];
function activate(button){tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===button)));panels.forEach(p=>p.hidden=p.id!==button.dataset.codeTab);}
tabs.forEach(button=>button.addEventListener('click',()=>activate(button)));activate(tabs[0]);
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
 const status=document.querySelector('#copy-status');
 try{await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);status.textContent='Code copied. Set your key locally before running.';event('code_example_copied');}
 catch{status.textContent='Clipboard unavailable. Select and copy the code manually.';}
}));
function refresh(fresh){
 if(!fresh?.models?.length)return;
 const slugs=new Map(data.models.map(m=>[m.id,m.slug]));
 // Only show routes with generated local pages until the next static build.
 data={...fresh,models:fresh.models.filter(m=>slugs.has(m.id)).map(m=>({...m,slug:slugs.get(m.id)}))};
 current=data.models.find(m=>m.id===id);
 document.querySelector('#price-freshness').textContent=current?'Live catalog prices loaded. Estimates are not a billing quote.':'Route absent from the live catalog. Check the models directory before buying credit.';
 if(current){
  const facts=document.querySelectorAll('.hero-facts strong');
  [dollars(current.input_usd_per_mtok),dollars(current.output_usd_per_mtok),Number(current.max_input_tokens).toLocaleString('en-US'),Number(current.max_output_tokens).toLocaleString('en-US')].forEach((v,i)=>facts[i].textContent=v);
  form.elements.input.max=current.max_input_tokens;form.elements.output.max=current.max_output_tokens;
 }else{document.querySelectorAll('.hero-facts strong').forEach(x=>x.textContent='Unavailable');document.querySelector('#compare-body').replaceChildren();}
 const previous=select.value;
 select.replaceChildren(...data.models.filter(m=>m.id!==id).map(m=>{const o=document.createElement('option');o.value=m.id;o.textContent=m.name||m.id;return o;}));
 if([...select.options].some(o=>o.value===previous))select.value=previous;
 calculate();compare();
}
window.addEventListener('sealedin:catalog',e=>refresh(e.detail));
if(window.sealedinCatalog)refresh(window.sealedinCatalog);
calculate();compare();
