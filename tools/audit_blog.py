"""Static deployment checks for all published blog pages."""
from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urlsplit,unquote
import hashlib,base64,re,json,xml.etree.ElementTree as ET
SITE=Path(__file__).resolve().parents[1]/'site'
errors=[]; results=[]
urls={e.text for e in ET.parse(SITE/'sitemap.xml').iter() if e.tag.endswith('loc')}
for p in sorted(SITE.glob('blog*.html')):
 s=BeautifulSoup(p.read_text(),'html.parser'); slug=p.stem; url='https://sealedin.ai/'+slug
 def check(ok,msg):
  if not ok: errors.append(f'{slug}: {msg}')
 check(len(s.find_all('h1'))==1,'one H1')
 check(s.html.get('lang')=='en','language')
 check(s.find('link',rel='canonical')['href']==url,'canonical')
 check(url in urls,'sitemap entry')
 check(len(s.find_all('meta',attrs={'name':'description'}))==1,'unique description')
 check(not s.find('meta',attrs={'name':'robots','content':re.compile('noindex')}),'indexable')
 ids=[e['id'] for e in s.select('[id]')]; check(len(ids)==len(set(ids)),'unique IDs')
 for el in s.select('[href], [src]'):
  ref=el.get('href',el.get('src')); u=urlsplit(ref)
  if u.netloc and u.netloc!='sealedin.ai':continue
  if u.scheme and u.scheme not in ('http','https'):continue
  path=SITE/(u.path.lstrip('/') or 'index.html') if u.path else p
  if not path.suffix:path=path.with_suffix('.html')
  check(path.is_file(),'missing target '+ref)
  if u.fragment and path.suffix=='.html' and path.is_file():
   dest=s if path==p else BeautifulSoup(path.read_text(),'html.parser')
   check(dest.find(id=unquote(u.fragment)) is not None,'missing anchor '+ref)
 for image in s.find_all('img'):
  check(image.has_attr('alt') and image.has_attr('width') and image.has_attr('height'),'image alt/dimensions')
 csp=s.find('meta',attrs={'http-equiv':'Content-Security-Policy'})['content']
 for script in s.find_all('script'):
  if script.get('src'):continue
  digest=base64.b64encode(hashlib.sha256(script.string.encode()).digest()).decode()
  check('sha256-'+digest in csp,'inline script CSP mismatch')
 check(s.find('meta',attrs={'name':'twitter:card'})['content']=='summary_large_image','large social card')
 cover=s.find('meta',attrs={'property':'og:image'})['content']
 check((SITE/urlsplit(cover).path.lstrip('/')).is_file(),'social cover exists')
 if slug!='blog':
  a=s.find('article',itemtype='https://schema.org/BlogPosting')
  for prop in ['headline','description','image','dateModified','datePublished','author','mainEntityOfPage','articleBody']:check(a.find(attrs={'itemprop':prop}) is not None,'schema '+prop)
  check(not s.select('[data-proof], .verify-test, .stream-play, [data-copy]'),'no artificial verification or terminal controls')
  if slug=='blog-attested-inference-verification':
   check(len(s.select('[data-verification-flow]'))==1,'one source-backed verification animation')
   check(len(s.select('.flow-outcomes section'))==2,'static success and failure explanations')
   check(s.find('script',src='/assets/blog-verification.js') is not None,'animation enhancement present')
  if s.select_one('.release-heading'):
   check(len(s.select('.release-cover img'))==1,'release cover present')
  else:
   check(len(s.select('.technical-figure' if slug=='blog-attested-inference-verification' else '.editorial-diagram'))>=2,'technical illustrations present')
  md=(SITE/(slug+'.md')).read_text()
  for fig in s.select('.editorial-diagram'):
   check(fig.find('img')['alt'] in md,'diagram description in Markdown')
  check(md.strip() in (SITE/'llms-full.txt').read_text(),'LLM twin synchronized')
 results.append({'page':slug,'html_bytes':p.stat().st_size,'cover_bytes':(SITE/urlsplit(cover).path.lstrip('/')).stat().st_size})
print(json.dumps({'pages':results,'errors':errors},indent=2))
raise SystemExit(bool(errors))
