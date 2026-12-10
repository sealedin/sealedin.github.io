"""Build the blog's original schematic artwork and progressively enhanced reading UI.
Run with Python, Pillow and BeautifulSoup. Existing article prose is preserved.
"""
from pathlib import Path
import re, html, json, hashlib, base64
from PIL import Image, ImageDraw, ImageFont
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]; SITE=ROOT/'site'; ASSETS=SITE/'assets/blog'
ASSETS.mkdir(parents=True,exist_ok=True)
PAPER='#F4F0E7'; INK='#1A1714'; KRAFT='#C6A26F'; YELLOW='#F3D02B'
DATA={
'blog-api-router': ('01','ONE ENDPOINT.','EXPLICIT ROUTES.','A shared API, a deliberate model choice.', ['YOUR APP','API ROUTER','MODEL ID'], [
('Your application','Keep task selection, output limits and retry policy in your application.','One client can serve several tested workloads.'),
('The router','Send a request to one API endpoint and select an exact catalog model ID.','A common endpoint does not imply automatic fallback.'),
('The model','Evaluate each model on the same tasks before switching traffic.','Compare correctness, latency and total task cost.')]),
'blog-openai-compatible-api-router': ('02','CHANGE THE ROUTE.','KEEP THE CLIENT.','Three settings. One integration to verify.', ['BASE URL','API KEY','MODEL ID'], [
('Base URL','Use https://api.sealedin.ai/v1 when your client appends /chat/completions.','Avoid accidentally joining /v1 twice.'),
('API key','Load SEALEDIN_KEY from your server or local secret store.','Never embed a real API key in public browser code.'),
('Model ID','Copy the complete ID from the current catalog and send a small streaming request.','Request compatibility still needs model-specific testing.')]),
'blog-uncensored-llm-api': ('03','FEWER REFUSALS.','BETTER TESTS.','Behavior, capability and privacy are separate checks.', ['BEHAVIOR','CAPABILITY','PRIVACY'], [
('Behavior','Compare refusal frequency on the same legitimate application tasks.','A response is not automatically a successful result.'),
('Capability','Check the actual output against tests, source data or a clear rubric.','Track factual errors separately from refusals.'),
('Privacy','Review the full data path, retention policy and verification boundaries.','Uncensored describes behavior, not data access.')]),
'blog-uncensored-llm-evaluation': ('04','MEASURE WHAT','ACTUALLY WORKS.','Cost per accepted result, not just cost per token.', ['TASK SET','RUBRIC','RESULT'], [
('Task set','Use representative examples with synthetic data and fixed settings.','Record the model ID, prompt, output limit and date.'),
('Rubric','Score refusal, correctness and task completion separately.','Use isolated tests for code and mocked tools for agents.'),
('Result','Divide total evaluation spend, including retries, by accepted results.','Keep latency and task success visible beside cost.')]),
'blog-private-ai-api-router': ('05','FOLLOW THE DATA.','KNOW THE BOUNDARY.','Review each place where a prompt can be read.', ['YOUR APP','GATEWAY','INFERENCE'], [
('Your application','Your client, logs and external tools need their own data controls.','A private endpoint cannot protect a copy in your application logs.'),
('Gateway','SealedIn documents a gateway running in Intel TDX. Verify its evidence and connection binding.','HTTPS alone does not establish server-side confidentiality.'),
('Inference','The gateway checks upstream attestation before using an instance.','The check does not prove which weights ran or what happened to the prompt.')]),
'blog-attested-inference-verification': ('06','FETCH THE EVIDENCE.','VERIFY THE BINDING.','Downloading a quote is only the first step.', ['EVIDENCE','IDENTITY','CONNECTION'], [
('Evidence','Retrieve the gateway quote and TLS endorsement from the public API.','An HTTP 200 response is not a completed verification.'),
('Identity','Validate signatures, measurements, key binding and freshness against your accepted build.','Review the current gateway verification procedure.'),
('Connection','Match the endorsement to the certificate of the connection carrying your request.','If required checks fail, do not silently use an unverified route.')])}

def artwork(slug, info):
    n,t1,t2,caption,labels,steps=info
    im=Image.new('RGB',(1200,675),INK); d=ImageDraw.Draw(im)
    bold=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf',66)
    mono=ImageFont.truetype('/System/Library/Fonts/Supplemental/Courier New Bold.ttf',20)
    small=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',24)
    for x in range(0,1200,30): d.line((x,0,x,675),fill='#302b24')
    for y in range(0,675,30): d.line((0,y,1200,y),fill='#302b24')
    d.rectangle((30,30,1170,645),outline=KRAFT,width=2)
    d.text((62,54),'SEALEDIN / FIELD NOTES',font=mono,fill=KRAFT)
    d.text((1000,54),'VOL. 01',font=mono,fill=KRAFT)
    d.text((60,105),t1,font=bold,fill=PAPER)
    d.text((60,177),t2,font=bold,fill=YELLOW)
    d.text((62,271),caption,font=small,fill=PAPER)
    for i,label in enumerate(labels):
        x=62+i*375; y=374
        if i<2:
            d.line((x+287,y+59,x+363,y+59),fill=YELLOW,width=3)
            d.polygon([(x+363,y+59),(x+350,y+51),(x+350,y+67)],fill=YELLOW)
        d.rectangle((x,y,x+285,y+118),fill=YELLOW if i==1 else INK,outline=YELLOW if i==1 else KRAFT,width=2)
        d.text((x+20,y+18),'0'+str(i+1),font=mono,fill=INK if i==1 else KRAFT)
        d.text((x+20,y+61),label,font=mono,fill=INK if i==1 else PAPER)
        d.rectangle((x+251,y+17,x+263,y+29),fill=INK if i==1 else YELLOW)
    d.text((62,552),f'NOTE {n} / DEVELOPER GUIDE',font=mono,fill=KRAFT)
    d.text((925,552),'sealedin.ai',font=mono,fill=PAPER)
    for x in range(30,1170,12): d.rectangle((x,621,x+7,644),fill=YELLOW)
    im.save(ASSETS/f'{slug}.png',optimize=True)
    im.save(ASSETS/f'{slug}.webp',quality=86,method=6)
    im.resize((600,338),Image.Resampling.LANCZOS).save(ASSETS/f'{slug}-small.webp',quality=82,method=6)

for slug,info in DATA.items(): artwork(slug,info)
for slug,info in DATA.items():
    p=SITE/f'{slug}.html'; source=p.read_text()
    if 'blog-design-v2' in source: continue
    soup=BeautifulSoup(source,'html.parser')
    csp=soup.find('meta',attrs={'http-equiv':'Content-Security-Policy'})
    csp['content']=csp['content'].replace("connect-src 'self' https://api.sealedin.ai", "connect-src 'self' https://api.sealedin.ai https://analytics.google.com https://ad.doubleclick.net").replace("img-src 'self'", "img-src 'self' https://ad.doubleclick.net https://www.google.ru")
    cover=f'https://sealedin.ai/assets/blog/{slug}.png'
    for attr,val in [('property','og:image'),('name','twitter:image')]: soup.find('meta',attrs={attr:val})['content']=cover
    soup.find('meta',attrs={'name':'twitter:card'})['content']='summary_large_image'
    for key,val in [('og:image:width','1200'),('og:image:height','675'),('og:image:alt',info[3]),('article:published_time','2026-12-10'),('article:modified_time','2026-12-10')]:
        tag=soup.new_tag('meta',attrs={'property':key,'content':val}); soup.head.append(tag)
    for tag in [soup.new_tag('link',attrs={'rel':'stylesheet','href':'/assets/blog.css'}),soup.new_tag('script',attrs={'src':'/assets/blog.js','defer':''})]: soup.head.append(tag)
    soup.body['data-blog-design']='blog-design-v2'
    article=soup.find('article',attrs={'itemtype':'https://schema.org/BlogPosting'})
    for prop,val in [('image',cover),('dateModified','2026-12-10'),('mainEntityOfPage',f'https://sealedin.ai/{slug}'),('inLanguage','en')]:
        article.insert(0,soup.new_tag('meta',attrs={'itemprop':prop,'content':val}))
    author=article.find(attrs={'itemprop':'author'}); author.append(soup.new_tag('link',attrs={'itemprop':'url','href':'https://sealedin.ai/'}))
    article.find(attrs={'class':'article-meta'}).append(BeautifulSoup('<span>Updated 10 DEC 2026</span>','html.parser'))
    hero=article.find('header',class_='hero'); wrap=hero.find('div',class_='wrap')
    copy=soup.new_tag('div',attrs={'class':'hero-copy'})
    for node in list(wrap.contents): copy.append(node.extract())
    wrap.append(copy); wrap['class']=['wrap','hero-grid']
    figure=BeautifulSoup(f'<figure class="hero-art"><img src="/assets/blog/{slug}.webp" srcset="/assets/blog/{slug}-small.webp 600w, /assets/blog/{slug}.webp 1200w" sizes="(max-width: 900px) 90vw, 42vw" width="1200" height="675" fetchpriority="high" alt="{html.escape(info[3],quote=True)}"><figcaption>FIELD DIAGRAM / {info[0]} <span>SEALEDIN ENGINEERING</span></figcaption></figure>','html.parser')
    wrap.append(figure)
    # The diagram is deliberately local and explanatory; it does not claim a live request.
    buttons=''.join(f'<button type="button" class="route-step" aria-pressed="{str(i==0).lower()}" data-step="{i}" aria-controls="route-detail"><span class="step-number">0{i+1}</span><strong>{label}</strong><span class="step-mark" aria-hidden="true">↗</span></button>' for i,label in enumerate(info[4]))
    details=''.join(f'<section class="route-panel" id="route-panel-{i}"{ " hidden" if i else ""}><h3>{title}</h3><p>{text}</p><p class="boundary"><strong>Check:</strong> {check}</p></section>' for i,(title,text,check) in enumerate(info[5]))
    nojs=''.join(f'<h3>{a}</h3><p>{b} {c}</p>' for a,b,c in info[5][1:])
    viz=f'<section class="explainer" aria-labelledby="explainer-title"><div class="explainer-top"><span class="tag">Interactive field diagram / {info[0]}</span><button type="button" class="play-route" hidden>Play walkthrough</button></div><h2 id="explainer-title">{info[3]}</h2><p class="diagram-hint">Select a step to inspect it. This is a conceptual guide, not a live API request.</p><div class="route-map" role="group" aria-label="Explore the diagram">{buttons}</div><div id="route-detail" aria-live="polite">{details}</div><noscript><p>JavaScript is off. All steps are explained below.</p>{nojs}</noscript></section>'
    body=article.find(attrs={'itemprop':'articleBody'}); first_h2=body.find('h2'); first_h2.insert_before(BeautifulSoup(viz,'html.parser'))
    if slug=='blog-uncensored-llm-evaluation':
        calc='''<section class="cost-lab" aria-labelledby="cost-title"><span class="tag">Try the math / illustrative inputs</span><h3 id="cost-title">What does one useful result cost?</h3><p>Change the total evaluation spend and accepted result count. Include paid retries in spend. These are sample inputs, not SealedIn prices.</p><div class="calc-inputs"><label for="eval-spend">Total spend (USD)<input id="eval-spend" type="number" min="0" max="1000000" step="0.01" value="10" inputmode="decimal"></label><label for="eval-accepted">Accepted results<input id="eval-accepted" type="number" min="1" max="1000000" step="1" value="25" inputmode="numeric"></label></div><output id="eval-cost" for="eval-spend eval-accepted" aria-live="polite">$0.40 per accepted result</output><p class="formula">Total spend ÷ accepted results. Calculated on your device.</p></section>'''
        target=body.find('h2',id='add-an-operational-test'); target.insert_before(BeautifulSoup(calc,'html.parser'))
    # Only lightweight enhancements: text remains readable without JS.
    for pre in body.find_all('pre'): pre['tabindex']='0'; pre['aria-label']='Code example'
    toc=soup.find('nav',class_='toc'); toc.append(BeautifulSoup('<div class="reading-meter"><label for="reading-progress">Reading progress</label><progress id="reading-progress" max="100" value="0">0%</progress></div>','html.parser'))
    p.write_text(str(soup))
    md=SITE/f'{slug}.md'; text=md.read_text(); marker=text.index('\n## ')
    diagram='\n## Field diagram\n\n'+info[3]+'\n\n'+ '\n\n'.join(f'### {i+1}. {a}\n\n{b}\n\nCheck: {c}' for i,(a,b,c) in enumerate(info[5]))+'\n'
    text=text[:marker]+diagram+text[marker:]
    if slug=='blog-uncensored-llm-evaluation':
        text=text.replace('\n## Add an operational test','\n### What does one useful result cost?\n\nTotal spend ÷ accepted results. For example, $10 of total evaluation spend divided by 25 accepted results is $0.40 per accepted result. Include paid retries. These are illustrative inputs, not SealedIn prices. The HTML article includes a calculator that runs on your device.\n\n## Add an operational test')
    md.write_text(text)
# Image-led cards, matching the article covers.
p=SITE/'blog.html'; soup=BeautifulSoup(p.read_text(),'html.parser')
if not soup.body.has_attr('data-blog-design'):
    soup.body['data-blog-design']='blog-design-v2'
    csp=soup.find('meta',attrs={'http-equiv':'Content-Security-Policy'})
    csp['content']=csp['content'].replace("connect-src 'self' https://api.sealedin.ai", "connect-src 'self' https://api.sealedin.ai https://analytics.google.com https://ad.doubleclick.net").replace("img-src 'self'", "img-src 'self' https://ad.doubleclick.net https://www.google.ru")
    soup.head.append(soup.new_tag('link',attrs={'rel':'stylesheet','href':'/assets/blog.css'}))
    for card in soup.select('.card'):
        slug=card.find('h3').find('a')['href'].strip('/')
        card.insert(0,BeautifulSoup(f'<a class="card-art" href="/{slug}" tabindex="-1" aria-hidden="true"><img src="/assets/blog/{slug}-small.webp" srcset="/assets/blog/{slug}-small.webp 600w, /assets/blog/{slug}.webp 1200w" sizes="(max-width: 800px) 90vw, 45vw" width="600" height="338" loading="lazy" decoding="async" alt=""></a>','html.parser'))
    soup.find('meta',attrs={'name':'twitter:card'})['content']='summary_large_image'
    for attr,val in [('property','og:image'),('name','twitter:image')]: soup.find('meta',attrs={attr:val})['content']='https://sealedin.ai/assets/blog/blog-api-router.png'
    p.write_text(str(soup))
order=['index','agents','models','trust','terms','privacy','support','bonus','coins','claude-code','docs','blog']+list(DATA)
(SITE/'llms-full.txt').write_text('\n\n---\n\n'.join((SITE/f'{n}.md').read_text().strip() for n in order)+'\n')
print('Updated six articles, index, artwork, Markdown twins and LLM text.')
# Cache the shared baseline styles once instead of repeating them in seven pages.
for p in SITE.glob('blog*.html'):
    soup=BeautifulSoup(p.read_text(),'html.parser')
    if soup.style:
        (SITE/'assets/blog-base.css').write_text(soup.style.string)
        soup.style.replace_with(soup.new_tag('link',attrs={'rel':'stylesheet','href':'/assets/blog-base.css'}))
        p.write_text(str(soup))
