"""Render the article's key-binding diagram for cards and social previews."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R=Path(__file__).resolve().parents[2]; A=R/'site/assets/blog'
P='#F4F0E7'; I='#1A1714'; K='#C6A26F'; Y='#F3D02B'
im=Image.new('RGB',(1200,675),P);d=ImageDraw.Draw(im)
def font(n,mono=False):return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+('Courier New Bold.ttf' if mono else 'Arial Narrow Bold.ttf'),n)
def text(x,y,t,n=24,c=I,mono=False):d.text((x,y),t,font=font(n,mono),fill=c)
text(48,35,'SEALEDIN / ENGINEERING',20,I,True)
text(48,110,'Attestation is not',68);text(48,185,'the connection.',68)
for x,w,fill,title,a,b in [(48,304,K,'TDX quote','Binds guest state','to Ed25519 key'),(448,304,Y,'Endorsement','Signs leaf SPKI','hash + expiry'),(848,304,I,'Live TLS','Match the actual','connection key')]:
 d.rectangle((x,335,x+w,525),fill=fill)
 c=P if fill==I else I
 text(x+24,358,title,36,c);text(x+24,428,a,18,c,True);text(x+24,459,b,18,c,True)
for x in [352,752]:
 d.line([(x,426),(x+96,426)],fill=I,width=3);d.polygon([(x+84,419),(x+96,426),(x+84,433)],fill=I)
d.line([(48,574),(1152,574)],fill=I,width=2)
text(48,602,'Evidence → endorsed key → actual connection',23,I,True)
name='blog-attested-inference-verification-cover-v4'
im.save(A/(name+'.webp'),'WEBP',quality=90)
im.resize((600,338),Image.Resampling.LANCZOS).save(A/(name+'-small.webp'),'WEBP',quality=88)
im.save(A/(name+'.png'),optimize=True)
for p in [R/'site/blog.html',R/'site/blog-attested-inference-verification.html']:
 p.write_text(p.read_text().replace('blog-attested-inference-verification-cover-v3','blog-attested-inference-verification-cover-v4'))
