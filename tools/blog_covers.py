"""Draw six topic-specific editorial covers using the site's brand palette."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from bs4 import BeautifulSoup
R=Path(__file__).resolve().parents[1]; A=R/'site/assets/blog'
I='#1A1714'; P='#F4F0E7'; Y='#F3D02B'; K='#C6A26F'
slugs=['api-router','openai-compatible-api-router','uncensored-llm-api','uncensored-llm-evaluation','private-ai-api-router','attested-inference-verification']
titles=['ONE API. MANY ROUTES.','KEEP YOUR CLIENT.','BEYOND THE REFUSAL.','TEST. SCORE. COMPARE.','FOLLOW THE PRIVATE PATH.','VERIFY BEFORE YOU SEND.']
def font(n,mono=False): return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+('Courier New Bold.ttf' if mono else 'Arial Narrow Bold.ttf'),n)
for idx,(slug,title) in enumerate(zip(slugs,titles)):
 bg=[I,P,Y,I,K,P][idx]; fg=I if bg!=I else P
 im=Image.new('RGB',(1200,675),bg); d=ImageDraw.Draw(im)
 def line(points,c=fg,w=5): d.line(points,fill=c,width=w)
 def text(x,y,t,n=24,c=fg,mono=False): d.text((x,y),t,font=font(n,mono),fill=c)
 def box(x,y,w,h,fill=None,outline=fg): d.rounded_rectangle((x,y,x+w,y+h),radius=12,fill=fill,outline=outline,width=4)
 def circle(x,y,r,fill=None,c=fg,w=4): d.ellipse((x-r,y-r,x+r,y+r),fill=fill,outline=c,width=w)
 text(48,35,'SEALEDIN / FIELD NOTES',20,fg,True); text(1050,35,f'0{idx+1}',24,fg,True)
 if idx==0:
  for x in range(60,1180,40):
   for y in range(105,520,40): circle(x,y,1,fill=K,c=K,w=1)
  for yy in [155,310,465]:
   line([(540,310),(730,310),(730,yy),(930,yy)],Y,7); box(930,yy-44,190,88,I,K)
  box(75,260,230,100,P,P); text(110,290,'YOUR APP',30,I)
  line([(305,310),(440,310)],Y,7); circle(510,310,90,Y,Y); text(454,285,'API',48,I)
  for yy,t in [(155,'CHAT'),(310,'CODE'),(465,'AGENTS')]: text(966,yy-17,t,28,P)
 elif idx==1:
  box(180,115,850,385,I,I); line([(180,173),(1030,173)],K,2)
  for x in [215,245,275]: circle(x,144,6,Y,Y)
  text(220,205,'client = OpenAI(',36,Y,True); text(250,265,'base_url=".../v1",',30,P,True); text(250,315,'api_key=env.KEY',30,P,True); text(220,365,')',36,Y,True)
  box(790,395,280,95,Y,I); text(818,417,'200 OK',46,I,True)
  text(70,230,'{',120,I); text(1070,280,'}',120,I)
 elif idx==2:
  box(95,125,640,185,I,I); d.polygon([(200,305),(200,365),(280,305)],fill=I)
  text(140,167,'CAN WE BUILD IT?',52,P)
  box(430,340,665,165,P,I); d.polygon([(980,500),(1040,550),(1040,500)],fill=P); line([(980,502),(1040,550),(1040,500)],I,4)
  text(480,380,'TEST THE ANSWER.',49,I)
  for x in [860,940,1020]: circle(x,215,22,I,I)
 elif idx==3:
  text(75,120,'TASK SUCCESS',25,K,True)
  for x,h,label,c in [(160,160,'A',K),(370,275,'B',Y),(580,220,'C',P)]:
   d.rectangle((x,490-h,x+130,490),fill=c); text(x+50,500,label,27,P,True)
  line([(100,490),(780,490)],P,3)
  circle(960,300,130,c=K,w=18); d.arc((830,170,1090,430),-90,155,fill=Y,width=24); text(887,270,'PASS',52,Y); text(875,445,'SCORE OUTPUT',18,P,True)
 elif idx==4:
  for r in [215,170,125]: circle(605,310,r,c=I,w=2)
  # Shield at the center, with an explicit bounded data route.
  d.polygon([(605,170),(725,220),(705,355),(605,445),(505,355),(485,220)],fill=I)
  d.arc((565,240,645,330),180,360,fill=Y,width=12); box(555,285,100,80,Y,Y)
  circle(605,320,8,I,I); line([(605,320),(605,345)],I,6)
  box(55,265,215,90,P,I); text(90,290,'PROMPT',32,I)
  box(930,265,215,90,P,I); text(966,290,'MODEL',32,I)
  line([(270,310),(390,310)],I,6); line([(820,310),(930,310)],I,6)
 elif idx==5:
  box(120,105,535,420,P,I); d.rectangle((120,105,655,170),fill=I); text(150,122,'ATTESTATION RECORD',24,P,True)
  for yy,t in [(215,'SIGNATURE'),(300,'MEASUREMENT'),(385,'TLS BINDING')]:
   box(155,yy,40,40,Y,I); line([(163,yy+20),(174,yy+30),(189,yy+10)],I,4); text(220,yy+3,t,26,I,True)
  circle(875,315,177,Y,I,8); circle(875,315,153,c=I,w=3)
  text(755,267,'VERIFY',63,I); text(779,350,'THE PROOF',23,I,True)
 line([(48,570),(1152,570)],fg,2); text(48,590,title,48,fg); text(1040,640,'sealedin.ai',13,fg,True)
 name='blog-'+slug+'-cover-v3'
 im.save(A/(name+'.png'),optimize=True)
 im.save(A/(name+'.webp'),quality=88,method=6)
 im.resize((600,338),Image.Resampling.LANCZOS).save(A/(name+'-small.webp'),quality=85,method=6)
 # Replace every responsive and social reference, using versioned filenames.
 for p in (R/'site').glob('blog*.html'):
  s=p.read_text()
  for ext in ['-small.webp','.webp','.png']:
   s=s.replace('/assets/blog/blog-'+slug+ext,'/assets/blog/'+name+ext)
  p.write_text(s)
print('Created six distinct covers and updated index, article and social images.')
