"""Build two A4, ink-friendly tabletop handouts from the adventure's canonical data."""
from pathlib import Path
from xml.sax.saxutils import escape
import json
import subprocess
from io import BytesIO
from reportlab import rl_config
rl_config.useA85 = 0  # Store binary streams directly to keep the PDFs compact.
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, Color, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'print'
OUT.mkdir(exist_ok=True)
W,H = A4
M = 36
BODY = W-2*M
INK = HexColor('#182833')
MUTED = HexColor('#40515a')
GOLD = HexColor('#8b5d18')
RULE = HexColor('#b9c4c6')
PALE = HexColor('#f3f0e8')
BLUE = HexColor('#e7eff0')

for name,file in [
    ('Body','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'),
    ('Bold','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'),
    ('Title','/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf')
]:
    pdfmetrics.registerFont(TTFont(name,file))
pdfmetrics.registerFontFamily('Body',normal='Body',bold='Bold',italic='Body',boldItalic='Bold')
def txt(s):
    return str(s).replace('—','-').replace('–','-').replace('‑','-').replace('−','-')
def line(c,x,y,w=BODY,col=RULE):
    c.setStrokeColor(col); c.setLineWidth(.7); c.line(x,y,x+w,y)
def para(c,s,x,y,w,font='Body',size=10.3,leading=None,color=INK,after=5,raw=False):
    p=Paragraph(s if raw else escape(txt(s)),ParagraphStyle('p',fontName=font,fontSize=size,leading=leading or size*1.25,textColor=color,spaceBefore=0,spaceAfter=0,allowWidows=0,allowOrphans=0))
    _,h=p.wrap(w,1000); p.drawOn(c,x,y-h)
    return y-h-after
def named(c,name,details,x,y,w,size=9.8):
    return para(c,'<b>'+escape(txt(name))+'</b> - '+escape(txt(details)),x,y,w,size=size,leading=size*1.25,after=5,raw=True)
def heading(c,s,x,y,w=BODY,size=13):
    y=para(c,s,x,y,w,font='Bold',size=size,leading=size*1.18,color=GOLD,after=4)
    line(c,x,y,w); return y-7
def small(c,s,x,y,w=BODY,size=8.6):
    return para(c,s,x,y,w,size=size,color=MUTED,after=3)
def header(c,title,sub,page,total):
    c.setFillColor(INK)
    c.setFont('Bold',9); c.drawString(M,H-34,'GOLD FOR THE GRAVE')
    c.setFont('Body',9);c.setFillColor(MUTED);c.drawRightString(W-M,H-34,sub)
    line(c,M,H-44)
    y=para(c,title,M,H-57,BODY,font='Title',size=25,leading=29,after=8)
    c.setFont('Body',8);c.setFillColor(MUTED);c.drawString(M,22,'New Year’s Eve raid  |  Original quick-play adventure')
    c.drawRightString(W-M,22,f'{page} / {total}')
    return y
def card(c,title,body,x,y,w,fill=PALE):
    p1=Paragraph(escape(txt(title)),ParagraphStyle('ct',fontName='Bold',fontSize=10.2,leading=12.7,textColor=GOLD))
    p2=Paragraph(escape(txt(body)),ParagraphStyle('cb',fontName='Body',fontSize=10.1,leading=13,textColor=INK))
    _,h1=p1.wrap(w-18,1000);_,h2=p2.wrap(w-18,1000);h=h1+h2+21
    c.setFillColor(fill);c.setStrokeColor(RULE);c.roundRect(x,y-h,w,h,5,stroke=1,fill=1)
    p1.drawOn(c,x+9,y-8-h1);p2.drawOn(c,x+9,y-13-h1-h2)
    return y-h-9
def table(c,headers,rows,x,y,widths,size=9.2,lead=11.5,padding=12):
    total=sum(widths)
    for index,row in enumerate([headers]+rows):
        cells=[]; heights=[]
        for value,w in zip(row,widths):
            p=Paragraph(escape(txt(value)),ParagraphStyle('t',fontName='Bold' if index==0 else 'Body',fontSize=size,leading=lead,textColor=INK))
            _,h=p.wrap(w-12,1000);cells.append(p);heights.append(h)
        rh=max(heights)+padding
        c.setFillColor(BLUE if index==0 else PALE if index%2==0 else white);c.rect(x,y-rh,total,rh,stroke=0,fill=1)
        xx=x
        for p,h,w in zip(cells,heights,widths):
            p.drawOn(c,xx+6,y-padding/2-h);xx+=w
        line(c,x,y-rh,total);y-=rh
    return y-10
def finish(c,y,caption):
    if y<41: raise RuntimeError(f'{caption}: content at y={y:.1f} would collide with footer')
    c.showPage()

# DM pack
c=canvas.Canvas(str(OUT/'dm-play-pack.pdf'),pagesize=A4,pageCompression=1)
c.setTitle('Gold for the Grave - DM play pack')
y=header(c,'Play-day control sheet','DM ONLY - SPOILERS',1,2)
y=card(c,'Objective and timing','Steal the carriage carrying six chests (500 gp each). Return to the Red Kite at Fishing Quay, or capture and sail the Widow’s Crown. Both ships must sail by midnight. Default 120 real minutes; start after briefing. Alarms apply only if unimpeded.',M,y,BODY)
gap=15;L=255;R=BODY-L-gap;rx=M+L+gap
yl=y;yr=y
yl=heading(c,'Clock and cues',M,yl,L)
for t,event,cue in [
    ('2:00','Fishing Quay to gate','The vault is uphill. The lever opens the arch.'),
    ('1:40','Carriage departs','If still here, stop the brake; otherwise chase.'),
    ('1:20','At Chain Bridge','Direct road or obvious side stair. Optional reserve.'),
    ('1:00','At King’s Quay','Point out cargo, return road and flagship.'),
    ('0:40','Load enemy ship','Only enemy-held cargo moves. Optional reserve.'),
    ('0:20','Enemy ship casts off','Skiff chase: two total DC12 successes.'),
    ('0:10','Final run','Announce secured count and remaining cargo.'),
    ('0:00','Midnight','Both ships sail; resolve declared action only.'),
]:
    yl=named(c,t+'  '+event,cue,M,yl,L,9.7)
yr=heading(c,'Read before starting',rx,yr,R)
yr=para(c,'“The dead don’t eat, but their ships still rot. Vargan stole our winter grain fund to buy ships and allies. Steal his carriage; return to Fishing Quay, two miles west, or capture and sail his ship. Both ships must leave by midnight.”',rx,yr,R,size=10.3,leading=13.2)
yr=heading(c,'Keep it moving',rx,yr,R)
for h,d in [
    ('Gate to vault','Start with one horde and a visible exit.'),
    ('Late at vault','Show tracks and the route; skip an empty-vault fight.'),
    ('Late on bridge','Offer the stairs or one small rear guard.'),
    ('Late at quay','Get directly to cargo and the final roster.'),
    ('Early capture','Return by road. Up to two obstacles: bridge (if crossed), gate. No fresh fight if cleared.'),
    ('As time runs out','No fresh mandatory fights. Two shared healing draughts at start.'),
]:
    yr=named(c,h,d,rx,yr,R,9.55)
y=min(yl,yr)-8
y=heading(c,'Gold manifest',M,y)
boxw=(BODY-5*7)/6
for i,roman in enumerate(['I','II','III','IV','V','VI']):
    x=M+i*(boxw+7);c.setStrokeColor(RULE);c.roundRect(x,y-43,boxw,43,4,stroke=1,fill=0)
    c.setFont('Bold',11);c.setFillColor(INK);c.drawString(x+8,y-15,roman+'  500')
    c.setFont('Body',8);c.setFillColor(MUTED);c.drawString(x+8,y-30,'Aboard  [   ]')
y-=52
y=small(c,'Location notes (either sailed ship): ______________________________________________________________________________',M,y,BODY)
y=small(c,'Carriage: __________________   Enemy ship: __________________   Clock started: __________________',M,y,BODY)
y=small(c,'Charter pay (separate funds): 30 gp per recovered chest per survivor; +100 for all six (280 gp each). Stranded PCs have options.',M,y,BODY)
y-=7
y=heading(c,'Party tracker',M,y)
y=table(c,['Hero','HP (current / max)','Resources / notes'],[('[  ] __________________','_______ / _______','_______________________________') for _ in range(6)],M,y,[BODY*.36,BODY*.28,BODY*.36],size=8.5,lead=9.3,padding=8)
finish(c,y,'DM page 1')

y=header(c,'Combat and cargo','DM ONLY - SPOILERS',2,2)
y=heading(c,'Encounter rosters (active heroes)',M,y)
y=table(c,['Scene','3 heroes','4 heroes','5 heroes','6 heroes'],[
 ['Gate','3 D + G','4 D + G','5 D + G','6 D + G'],
 ['Vault*','3 D + Q','4 D + Q','5 D + Q','6 D + Q'],
 ['Bridge','2 D + H','3 D + H','4 D + H','4 D + H'],
 ['Quay / ship','2 D + K','3 D + K','4 D + K','5 D + K'],
 ['Rear guard','1 D','2 D','2 D','3 D'],
],M,y,[102,103,103,103,BODY-411],size=9.1,lead=11)
y=small(c,'* Driver counts among deckhands. Use one roster for quay and ship; keep surviving enemy HP when moving locations. Never duplicate a named commander.',M,y,BODY)
y=heading(c,'Enemy quick stats',M,y)
y=table(c,['Enemy','AC / HP','Hit / damage','Key rule'],[
 ['D  Deckhand','11 / 7','+4 / 5','No regeneration. Cleave excess to one adjacent deckhand.'],
 ['G  Tide Guard','14 / 22','+5 / 7','Reaction: reduce allied melee damage by 3.'],
 ['Q  Kirsa','14 / 27, 35, 44','+5 / 7','Action instead of attack: up to 2 dead move + reaction attack.'],
 ['H  Chain Hauler','13 / 30, 40, 48','+5 / 8','Reach 10; DC13 Str pull. Once: two-target sweep.'],
 ['K  Vargan','15 / 55, 70, 85','+6 / 8 x2','Half HP: up to 2 deckhands once (1 for 3 PCs). At 0, ordinary nearby dead falter.'],
],M,y,[101,103,94,BODY-298],size=8.7,lead=10.9)
yc=y
yl=heading(c,'Fast combat',M,yc,L)
for title,detail in [
 ('Round','All heroes act, then enemies. One action per creature unless specified.'),
 ('Damage','Roll player attacks and damage; fixed enemy damage. No undead fortitude.'),
 ('Reserve','Only alarms II / IV: 1, 2 or 3 deckhands for 3, 4-5 or 6 heroes. One per scene, max two total. Skip if downed PCs or boss pulse.'),
 ('Breather','Optional five real minutes, one hit die + Con per PC. No reset of class resources.'),
]:
    yl=named(c,title,detail,M,yl,L,9.15)
yr=heading(c,'Move the gold',rx,yc,R)
for title,detail in [
 ('Chest','75 lb, both hands, -10 ft. Two share one chest with one hand each.'),
 ('Carriage','Holds six. Brake DC12 action or two PCs automatically; stop driver or block road.'),
 ('Quay','Handcart holds 3 for transfers. Return carriage to Fishing Quay; crew loads it.'),
 ('Board','Gangplank or crane; skiff chase: 2 DC12 successes.'),
 ('Sail captured ship','DC12 each: moorings (Athletics/Dex; done if underway), sails (Athletics/Acrobatics), helm (Survival/water vehicles). Retry failures.'),
 ('Finish','Only secured boxes count. Last declared action at zero; no extra round.'),
]:
    yr=named(c,title,detail,rx,yr,R,9.15)
finish(c,min(yl,yr),'DM page 2')
c.save()

# Player pack
heroes=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./players/heroes.js")))',],cwd=ROOT,text=True))
c=canvas.Canvas(str(OUT/'player-character-sheets.pdf'),pagesize=A4,pageCompression=1)
c.setTitle('Gold for the Grave - Six player character sheets')
for page,h in enumerate(heroes,1):
    y=header(c,h['name'],f"LEVEL 4  |  {txt(h['role']).upper()}",page,len(heroes))
    # A compact portrait and character introduction.
    img=Image.open(ROOT/'assets'/'portraits'/(h['portrait']+'.webp')).convert('RGB')
    # Embed a compressed print-resolution copy, keeping the original art unchanged.
    buf=BytesIO(); img.save(buf,format='JPEG',quality=86,optimize=True); buf.seek(0)
    portrait=104; x=W-M-portrait
    c.drawImage(ImageReader(buf),x,y-portrait,width=portrait,height=portrait,mask='auto')
    description_w=BODY-portrait-16
    yl=para(c,h['background'],M,y,description_w,size=10.5,leading=13.1,after=5)
    yl=named(c,'New Year’s resolution',h['resolution'],M,yl,description_w,10.0)
    y=min(yl,y-portrait)-9
    stats=[('AC',h['ac']),('HP',h['hp']),('Speed',str(h['speed'])+' ft'),('Init',f"{h['initiative']:+d}"),('Hit die',h['hitDie'])]
    sw=(BODY-4*6)/5
    for i,(label,value) in enumerate(stats):
        xx=M+i*(sw+6); c.setFillColor(BLUE); c.roundRect(xx,y-40,sw,40,4,stroke=0,fill=1)
        c.setFillColor(MUTED);c.setFont('Bold',8);c.drawCentredString(xx+sw/2,y-11,label)
        c.setFillColor(INK);c.setFont('Bold',15);c.drawCentredString(xx+sw/2,y-29,str(value))
    y-=47
    y=para(c,'Ability modifiers   '+'    '.join(f'{k} {v:+d}' for k,v in h['abilities'].items()),M,y,BODY,font='Bold',size=9.4,leading=12,after=5)
    y=small(c,'Current HP ______ / '+str(h['hp'])+'     Death saves  [ ] [ ] [ ] / [ ] [ ] [ ]',M,y,BODY,10)
    tracking={
        'runa':'Used: [ ] Second wind   [ ] Action surge',
        'edric':'Lantern charges used: [ ] [ ] [ ] [ ]',
        'fen':'Boarding specialist: [ ] used in current scene  |  reset for new scene',
        'iona':'Radiant strikes used: [ ] [ ]    Healing pool: ______ / 12 HP',
        'siv':'Storm charges used: [ ] [ ] [ ] [ ]',
        'torren':'Used: [ ] Split shot  [ ] Field dressing   [ ] Mark (current scene)'
    }
    y=small(c,tracking[h['id']],M,y,BODY,9.9)
    line(c,M,y);y-=11
    # Two columns: attacks, checks, equipment and tactics; all abilities unchanged.
    lcol=205; rcol=BODY-lcol-gap; x2=M+lcol+gap
    yl=heading(c,'Attacks',M,y,lcol)
    for n,d in h['attacks']:yl=named(c,n,d,M,yl,lcol,10.15)
    yl=heading(c,'Saves & skills',M,yl,lcol)
    yl=named(c,'Saving throws',h['saves'],M,yl,lcol,10.15)
    yl=named(c,'Skills',h['skills'],M,yl,lcol,10.15)
    yl=heading(c,'Equipment',M,yl,lcol)
    yl=para(c,h['equipment'],M,yl,lcol,size=10.15,leading=12.6)
    yl=heading(c,'Your job',M,yl,lcol)
    yl=para(c,h['tactics'],M,yl,lcol,size=10.15,leading=12.6)
    yr=heading(c,'Abilities',x2,y,rcol)
    for n,d in h['features']:yr=named(c,n,d,x2,yr,rcol,10.1)
    y=min(yl,yr)-5
    y=heading(c,'Quick-play rules',M,y)
    y=small(c,'Roll d20 + modifier vs AC or DC; then damage. Natural 20 doubles dice, natural 1 misses. Move + action + listed bonus action + one free interaction. Advantage: higher of two d20s; disadvantage: lower. One reaction per round. A chest takes both hands and slows you by 10 ft; two heroes share it at normal speed, one hand each. At 0 HP roll death saves (10+ success, three successes stabilise, three failures die; natural 1 = two failures, natural 20 = 1 HP).',M,y,BODY,9.25)
    finish(c,y,h['name'])
c.save()
print('Wrote',OUT/'dm-play-pack.pdf','and',OUT/'player-character-sheets.pdf')

# Offline scene art. Each scene gets a clean landscape page for tablet display.
# Published with the adventure; the Dungeon Master never needs to run this script.
from reportlab.lib.pagesizes import landscape
sw, sh = landscape(A4)
scenes = [
    ('Geographic chart','assets/maps/skallhaven.jpg'),
    ('Skallhaven','assets/cover.webp'),
    ('Saltbreak Gate','assets/scenes/gate.webp'),
    ('Crown Vault','assets/scenes/vault.webp'),
    ('Chain Bridge','assets/scenes/bridge.webp'),
    ('King’s Quay','assets/scenes/quay.webp'),
    ('The Widow’s Crown','assets/scenes/king.webp'),
    ('The last bell','assets/scenes/extraction.webp'),
]
art = canvas.Canvas(str(OUT/'scene-art.pdf'), pagesize=(sw,sh), pageCompression=1)
art.setTitle('Gold for the Grave - Scene art')
for title,path in scenes:
    # Never crop or obscure the illustration; scale to the available landscape page.
    img=Image.open(ROOT/path).convert('RGB')
    if path.endswith('skallhaven.jpg'):
        buf=str(ROOT/path)
    else:
        img.thumbnail((1200,850),Image.Resampling.LANCZOS)
        buf=BytesIO()
        img.save(buf,format='JPEG',quality=75,optimize=True)
        buf.seek(0)
    art.setFillColor(HexColor('#101b24'));art.rect(0,0,sw,sh,stroke=0,fill=1)
    art.setFillColor(HexColor('#f4eddb'));art.setFont('Title',22)
    art.drawString(24,sh-36,title)
    art.setFillColor(HexColor('#e5bc70'));art.setFont('Bold',9)
    art.drawRightString(sw-24,sh-33,'GOLD FOR THE GRAVE')
    availw,availh=sw-48,sh-84
    factor=min(availw/img.width,availh/img.height)
    iw,ih=img.width*factor,img.height*factor
    art.drawImage(ImageReader(buf),(sw-iw)/2,16+(availh-ih)/2,width=iw,height=ih)
    art.showPage()
art.save()
print('Wrote',OUT/'scene-art.pdf')

# Player-safe map, one landscape A4 page. Preserve the artwork's composition.
map_path=ROOT/'assets/maps/skallhaven.jpg'
map_pdf=canvas.Canvas(str(OUT/'skallhaven-map.pdf'),pagesize=landscape(A4),pageCompression=1)
map_pdf.setTitle('Skallhaven — The Midnight Raid — geographic chart')
with Image.open(map_path) as im:
    scale=min((sw-24)/im.width,(sh-24)/im.height)
    mw,mh=im.width*scale,im.height*scale
map_pdf.drawImage(str(map_path),(sw-mw)/2,(sh-mh)/2,width=mw,height=mh)
map_pdf.showPage()
map_pdf.save()
print('Wrote',OUT/'skallhaven-map.pdf')
