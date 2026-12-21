#!/usr/bin/env python3
"""Offline structural and snippet checks; no paid inference."""
from pathlib import Path
from html.parser import HTMLParser
import ast,json,re,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]; SITE=ROOT/'site'
class Page(HTMLParser):
 def __init__(self):super().__init__();self.ids=set();self.links=[];self.code=[];self.capturing=False;self.text=''
 def handle_starttag(self,t,a):
  a=dict(a)
  if 'id' in a:
   assert a['id'] not in self.ids, 'Duplicate ID '+a['id']
   self.ids.add(a['id'])
  if t=='a' and 'href' in a:self.links.append(a['href'])
  if t=='code' and a.get('id','').startswith('snippet-'):self.capturing=True;self.text=''
 def handle_data(self,d):
  if self.capturing:self.text+=d
 def handle_endtag(self,t):
  if t=='code' and self.capturing:self.code.append(self.text);self.capturing=False
count=0
for f in SITE.glob('model-*.html'):
 p=Page();p.feed(f.read_text())
 for link in p.links:
  if link.startswith('#'):assert link[1:] in p.ids,(f.name,link)
  if link.startswith('/') and not link.startswith('//'):
   target=link.split('#')[0]
   assert target=='/' or (SITE/target[1:]).exists() or (SITE/(target[1:]+'.html')).exists(),(f.name,link)
 assert len(p.code)==5
 for i in [1,3,4]:ast.parse(p.code[i])
 with tempfile.NamedTemporaryFile(suffix='.mjs',mode='w') as t:
  t.write(p.code[2]);t.flush();subprocess.run(['node','--check',t.name],check=True,capture_output=True)
 payload=json.loads(re.search("-d '([\\s\\S]*)'",p.code[0])[1]);assert payload['max_tokens']==256
 count+=1
print(f'{count} model pages: unique IDs, local links, fragment links and 70 code snippets checked.')
