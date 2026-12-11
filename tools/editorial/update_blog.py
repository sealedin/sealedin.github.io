"""Apply the source-reviewed editorial revision. Does not touch product pages."""
from pathlib import Path
from bs4 import BeautifulSoup, NavigableString, Comment
import re,html
from mobile_diagrams import DIAGRAMS
ROOT=Path(__file__).resolve().parents[2]; SITE=ROOT/'site'; HERE=Path(__file__).parent
G='https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974'
def fragment(v): return BeautifulSoup(v.replace('@G@',G),'html.parser')
def add_after_heading(s,anchor,content):
 h=s.find(id=anchor)
 h.insert_after(fragment(content))
def mdnode(n):
 if isinstance(n,Comment):return ''
 if isinstance(n,NavigableString):return str(n)
 if n.get('aria-hidden')=='true' or n.name in ('script','style','svg','button','meta','input','progress'):return ''
 name=n.name; inside=''.join(mdnode(c) for c in n.children)
 if name in ['h1','h2','h3','h4']:return '\n\n'+'#'*int(name[1])+' '+inside.strip()+'\n\n'
 if name=='a':return f'[{inside.strip()}]({n.get("href", "")})' if inside.strip() else ''
 if name=='pre':return '\n\n```'+({'Shell':'bash','Go · abridged source':'go'}.get(n.get('data-language',''),''))+'\n'+n.get_text().strip()+'\n```\n\n'
 if name=='code':return '`'+inside+'`'
 if name in ('strong','b'):return '**'+inside+'**'
 if name in ('em','i'):return '*'+inside+'*'
 if name=='img':return '\n\n!['+n.get('alt','')+']('+n['src']+')\n\n'
 if name=='li':return '\n- '+inside.strip()+'\n'
 if name=='table':
  rows=[]
  for tr in n.find_all('tr'):
   rows.append('| '+' | '.join(''.join(mdnode(c) for c in td.children).strip().replace('\n',' ') for td in tr.find_all(['td','th']))+' |')
  if rows:rows.insert(1,'| '+' | '.join('---' for _ in n.find('tr').find_all(['td','th']))+' |')
  return '\n\n'+'\n'.join(rows)+'\n\n'
 if name in ('p','section','figure','figcaption','aside','div','ol','ul','dl','dt','dd','fieldset'):return '\n\n'+inside.strip()+'\n\n'
 if name=='br':return '\n'
 return inside
for p in sorted(SITE.glob('blog*.html')):
 s=BeautifulSoup(p.read_text(),'html.parser'); slug=p.stem
 if not s.find('link',href='/assets/blog-editorial.css'):s.head.append(s.new_tag('link',attrs={'rel':'stylesheet','href':'/assets/blog-editorial.css'}))
 if slug=='blog':
  card=s.find('a',href='/blog-attested-inference-verification').find_parent('article')
  card.h3.a.string='Attestation is not the connection'
  card.select('p')[1].string='Follow the quote, TLS key and upstream admission checks through SealedIn’s implementation, including the beta access limits.'
  card.select_one('.read span').string='12 min read · Updated 11 Dec 2026'
  card.select_one('.read a')['aria-label']='Read Attestation is not the connection'
  p.write_text(str(s));continue
 for a in s.find_all('a',href='/blog-attested-inference-verification'):
  if a.get_text().strip()=='Attested inference: what to verify before sending a prompt':a.string='Attestation is not the connection'
 body=s.find(attrs={'itemprop':'articleBody'})
 for old in s.select('.lab-label'):old.decompose()
 for old in body.select('.action-box'):old.decompose()
 if slug=='blog-attested-inference-verification':
  s.body['class']=list(s.body.get('class',[]))+(['feature-article'] if 'feature-article' not in s.body.get('class',[]) else [])
  source=(HERE/'attested-inference.html').read_text().replace('<!-- FLOW_VISUAL -->',(HERE/'verification-flow.html').read_text())
  body.clear();body.append(fragment(source))
  s.h1.string='Attestation is not the connection'
  desc='How SealedIn binds TDX evidence to a TLS connection, verifies upstream CPU and GPU evidence, and blocks an unverified inference target. A source-level walkthrough.'
  s.select_one('.hero .lede').string=desc
  for attr,key in [('name','description'),('property','og:description'),('name','twitter:description')]:
   t=s.find('meta',attrs={attr:key})
   if t:t['content']=desc
  s.find(attrs={'itemprop':'description'})['content']=desc
  s.title.string='Attestation is not the connection: inside SealedIn verification · SealedIn'
  for attr,key in [('property','og:title'),('name','twitter:title')]:
   t=s.find('meta',attrs={attr:key})
   if t:t['content']='Attestation is not the connection · SealedIn'
  art=s.select_one('.hero-art')
  if art:art.decompose()
  if not s.find('script',src='/assets/blog-verification.js'):s.head.append(s.new_tag('script',attrs={'src':'/assets/blog-verification.js','defer':''}))
  aliases={'the-two-checks-in-sealedin-s-design':'two-boundaries','first-obtain-the-evidence':'quote-to-key','then-validate-identity-and-connection-binding':'bind-the-connection','understand-what-the-gateway-checks-upstream':'upstream-admission','know-what-remains-outside-the-proof':'limits','turn-verification-into-an-operating-procedure':'operating-verification','lab-title':'upstream-admission','the-two-checks-in-sealedins-design':'two-boundaries'}
  for old,new in aliases.items():s.find(id=new).insert_before(s.new_tag('span',attrs={'id':old,'aria-hidden':'true'}))
  for sp in s.select('.article-meta span'):
   if 'MIN READ' in sp.get_text().upper():sp.string='12 min read'
 else:
  lab=s.select_one('[data-lab]')
  if lab and lab.get('data-lab')!='benchmark':lab.decompose()
  # Replacements/additions are identified by their own IDs for repeatable generation.
  for old in s.select('[data-research-note]'):old.decompose()
  if slug=='blog-api-router':
   add_after_heading(s,'a-simple-routing-plan','''<div data-research-note="routing"><p>In SealedIn’s implementation, every catalog entry points to the same in-TD egress. The client selects a model ID; the egress resolves it to a confidential Chutes deployment and selects an eligible instance. That instance selection is not automatic selection of a different model. The <a href="@G@/gateway/config.yaml">measured configuration</a> and <a href="@G@/internal/egress/chutes/invoke.go">invocation code</a> define the distinction.</p></div>''')
  if slug=='blog-openai-compatible-api-router':
   add_after_heading(s,'handle-errors-without-multiplying-charges','''<div data-research-note="billing"><p>SealedIn’s <a href="@G@/gateway/request_guard.py">request guard</a> reserves a conservative worst-case cost against a key’s remaining budget, including running requests. A low balance can therefore refuse a request whose final answer would have been cheap. Set an explicit output limit rather than assuming the service can know the final token count at admission.</p><p>The <a href="@G@/internal/drain/drain.go">drain proxy</a> keeps reading a response after the end client disconnects so billing can complete. Closing a stream or hitting a client timeout does not cancel the underlying work or its cost.</p></div>''')
   add_after_heading(s,'validate-a-migration-before-switching-users','''<div data-research-note="client-verification"><p>The curl example above uses ordinary HTTPS. It does not validate TDX measurements, verify the TLS endorsement or pin the endorsed key. If those checks are part of your requirements, implement them in the transport before sending sensitive content. Read <a href="/blog-attested-inference-verification#bind-the-connection">how evidence is bound to the actual connection</a>.</p></div>''')
  if slug=='blog-private-ai-api-router':
   add_after_heading(s,'map-where-plaintext-exists','''<div data-research-note="visibility"><p>For SealedIn, the payload is not opaque to the gateway. TLS terminates at the in-TD edge; the drain, LiteLLM and egress process plaintext before egress encrypts to the upstream instance. The two encryption legs protect different boundaries.</p><aside class="scope-note"><strong>The beta access exception</strong><p>The <a href="@G@/README.md">gateway repository</a> documents an operator root login in the beta guest. Its holder can read prompts, customer keys and secrets inside the CVM. A valid TDX quote does not remove access deliberately granted within the guest. Accepting a guest-image measurement means accepting that image’s access policy.</p></aside><div class="table-wrap"><table><caption>Visibility in the documented architecture</caption><thead><tr><th>Party or component</th><th>What remains visible</th></tr></thead><tbody><tr><td>Client and gateway services</td><td>Plaintext request and response; client logs and tools require their own controls.</td></tr><tr><td>Beta CVM root holder</td><td>Prompts, keys and secrets inside the guest.</td></tr><tr><td>Chutes relay</td><td>Encrypted payload, routing headers, size and timing. Compression can leak information through length.</td></tr><tr><td>Upstream inference environment</td><td>Plaintext needed to run inference; evidence does not establish model weights or output correctness.</td></tr></tbody></table></div><p class="source-note">Source: <a href="@G@/internal/egress/chutes/e2ee.go">payload encryption</a>, <a href="@G@/internal/egress/chutes/invoke.go">relay headers</a> and the <a href="@G@/README.md">trust model</a>.</p></div>''')
   for par in body.find_all('p'):
    if par.get_text().startswith("SealedIn's current documentation says"):
     par.clear();par.append(fragment('The operator can inspect spend and balance per key; the documented beta egress log also contains routing, timings and token counts. These records can be correlated. The hosting provider sees network metadata, and the beta root-access exception applies separately. The <a href="/privacy">privacy policy</a> distinguishes website analytics from API traffic: the website uses X and Google tags; the API does not.'))
  if slug=='blog-uncensored-llm-api':
   add_after_heading(s,'uncensored-does-not-mean-private','''<div data-research-note="model-identity"><p>There is a third distinction: a catalog name is not a cryptographic proof of model identity. SealedIn’s upstream verifier checks CPU and GPU evidence and encryption-key binding, but the evidence does not bind the requested chute ID or model weights. Model identity still depends on Chutes’ catalog and admission process. The <a href="/blog-attested-inference-verification#limits">verification walkthrough</a> explains this limit and the beta operator-access exception.</p></div>''')
  if slug=='blog-uncensored-llm-evaluation':
   add_after_heading(s,'add-an-operational-test','''<div data-research-note="timeouts"><p>On SealedIn, treat a client timeout as “result unknown,” not “execution cancelled.” The <a href="https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/drain/drain.go">drain proxy</a> reads the upstream reply to completion after the client leaves. Count the resulting spend in your evaluation before retrying.</p></div>''')
 if slug!='blog-uncensored-llm-evaluation':
  t=s.find('script',src='/assets/blog-visuals.js')
  if t:t.decompose()
 for t in s.select('.hero-art figcaption, .hero .eyebrow'):t.decompose()
 for t in s.select('.article-meta span'):
  if t.get_text().startswith('Updated '):t.string='Updated 11 Dec 2026'
 for attr,key in [('itemprop','dateModified'),('property','article:modified_time')]:
  t=s.find('meta',attrs={attr:key})
  if t:t['content']='2026-12-11'
 # Rebuild TOC from real article sections, retaining the existing progress element.
 toc=s.select_one('.toc'); old=toc.find('ol'); ol=s.new_tag('ol')
 for h in body.find_all('h2',id=True):
  if h['id']=='lab-title':continue
  li=s.new_tag('li'); a=s.new_tag('a',href='#'+h['id']);a.string=h.get_text();li.append(a);ol.append(li)
 old.replace_with(ol)
 for region in body.select('.diagram-scroll'):
  if region.get('aria-label'):region['aria-label']=region['aria-label'].replace('; scroll horizontally on small screens','')
 for fig in body.select('.editorial-diagram'):
  old=fig.select_one('.diagram-mobile')
  if old:old.decompose()
  key=Path(fig.find('img')['src']).stem
  if key in DIAGRAMS:
   mobile='<ol class="diagram-mobile">'+''.join('<li><strong>'+html.escape(a)+'</strong><span>'+html.escape(b)+'</span></li>' for a,b in DIAGRAMS[key])+'</ol>'
   fig.select_one('.diagram-scroll').insert_after(fragment(mobile))
 for pre in body.find_all('pre'):
  pre['tabindex']='0';pre['aria-label']=pre.get('data-language','Code')+' example'
  # Offline, conservative highlighting. No runtime HTML injection or external library.
  code=pre.find('code')
  if code:
   raw=code.get_text();code.clear()
   for part in re.split(r'("[^"\n]*"|\b(?:if|return|nil|err|func)\b|//[^\n]*|^#[^\n]*)',raw,flags=re.M):
    if not part:continue
    cls='syntax-string' if part.startswith('"') else 'syntax-comment' if part.startswith(('//','#')) else 'syntax-keyword' if part in ('if','return','nil','err','func') else None
    if cls:
     span=s.new_tag('span',attrs={'class':cls});span.string=part;code.append(span)
    else:code.append(NavigableString(part))
 p.write_text(str(s))
 md='> Beta. Some things may not work as described yet.\n\n# '+s.h1.get_text()+'\n\n'+mdnode(body)
 md=re.sub(r'\n[ \t]+','\n',md);md=re.sub(r'\n{3,}','\n\n',md).strip()+'\n'
 (SITE/(slug+'.md')).write_text(md)
# Preserve blog text twin while updating the target listing copy.
p=SITE/'blog.md';t=p.read_text();t=t.replace('Attested inference: what to verify before sending a prompt','Attestation is not the connection').replace('Understand SealedIn’s gateway and GPU attestation checks, TLS binding, verification steps and the limits of confidential LLM inference.', 'Follow the quote, TLS key and upstream admission checks through SealedIn’s implementation, including the beta access limits.');p.write_text(t)
order=['index','agents','models','trust','terms','privacy','support','bonus','coins','claude-code','docs','blog','blog-api-router','blog-openai-compatible-api-router','blog-uncensored-llm-api','blog-uncensored-llm-evaluation','blog-private-ai-api-router','blog-attested-inference-verification']
(SITE/'llms-full.txt').write_text('\n\n---\n\n'.join((SITE/(n+'.md')).read_text().strip() for n in order)+'\n')
print('Updated six articles and shared blog presentation; Markdown twins synchronized.')
