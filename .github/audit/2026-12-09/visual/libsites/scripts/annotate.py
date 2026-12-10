from PIL import Image, ImageDraw, ImageFont
import os
A='../annot/'; os.makedirs(A,exist_ok=True)
def font(s):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p,s)
    return ImageFont.load_default()
def ann(src,dst,items,crop=None):
    im=Image.open(src).convert('RGB')
    if crop: im=im.crop(crop)
    d=ImageDraw.Draw(im); f=font(15)
    for (x0,y0,x1,y1,text,col) in items:
        d.rectangle((x0,y0,x1,y1),outline=col,width=3)
        tw=d.textlength(text,font=f); ty=max(0,y0-22)
        d.rectangle((x0,ty,x0+tw+8,ty+20),fill=col); d.text((x0+4,ty+2),text,fill='white',font=f)
    im.save(dst); print(dst,im.size)
R=(220,0,60); B=(0,90,220)
P='../shots/pages/'
ann(P+'sdk-frame_d_light_fold.png',A+'sdk_light_inline_code_unreadable.png',[
 (462,402,612,430,'жёлтый код на светлой плашке 1.14–1.57:1',R),(330,478,750,504,'B24Frame / AbstractB24 / TypeB24 не читаются',R),
 (330,556,480,596,'p→h2 = 8 px (как p→p)',B),(330,612,1166,798,'тёмный блок кода в светлой теме (в UI — светлый)',B),(330,390,1166,460,'callout: серая плита без цвета',B)])
ann(P+'ui-templates_d_light_fold.png',A+'templates_hero_switch_small_offcenter.png',[
 (620,455,760,500,'Nuxt/Vue 104×27, текст 12 px; центр 676 при центре экрана 720',R),(40,340,1400,430,'подзаголовок 24 px во всю ширину 1360 px (~105 знаков в строке)',B),(380,200,1110,330,'H1 60 px',B)])
ann(P+'ui-button_d_dark_fold.png',A+'ui_docs_dark_surfaces.png',[
 (310,124,1186,292,'карточка #262626 на сине-фиолетовом фоне: 1.14:1, граница 1.29:1',R),(32,124,284,158,'поле: фон к панели 1.06:1',R),
 (333,150,560,180,'H1 28/300',B),(333,326,560,360,'H2 24/400',B),(333,586,460,618,'H3 22/400',B),(1296,72,1400,100,'Nuxt/Vue: 27 px, копилот-фиолетовый',R),(40,214,150,580,'одинаковые иконки у всех пунктов',B)])
ann('../shots/pages/sdk-home_s_light_fold.png',A+'sdk_320_header_overflow.png',[(250,36,320,84,'шапка шире экрана: 342 > 320',R)])
ann(P+'sdk-home_d_dark_fold.png',A+'sdk_home_dark_low_contrast.png',[
 (30,412,430,436,'ссылка 2.55:1',R),(30,700,720,780,'описания карточек 2.67:1',R),(30,845,840,875,'текст 3.31:1',R),(208,10,246,30,'версия 9 px, 1.97:1',R)])
