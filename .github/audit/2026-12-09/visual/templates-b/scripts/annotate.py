# Аннотации главных дефектов: рамки, подписи, размеры. Запуск: python3 scripts/annotate.py
from PIL import Image, ImageDraw, ImageFont
import os
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=ImageFont.truetype(F,15) if os.path.exists(F) else ImageFont.load_default()
RED=(230,0,60); 
def ann(src,out,items,crop=None,scale=1):
    im=Image.open('shots/'+src).convert('RGB')
    d=ImageDraw.Draw(im)
    for it in items:
        if it[0]=='box':
            _,x,y,w,h,label=it; d.rectangle((x,y,x+w,y+h),outline=RED,width=3)
            if label:
                tw=d.textlength(label,font=font); ty=y-22 if y>26 else y+h+4
                d.rectangle((x,ty,x+tw+8,ty+20),fill=RED); d.text((x+4,ty+1),label,fill='white',font=font)
        elif it[0]=='dim':
            _,x,y1,y2,label=it; d.line((x,y1,x,y2),fill=RED,width=3); d.line((x-6,y1,x+6,y1),fill=RED,width=3); d.line((x-6,y2,x+6,y2),fill=RED,width=3)
            tw=d.textlength(label,font=font); d.rectangle((x+8,(y1+y2)//2-10,x+16+tw,(y1+y2)//2+10),fill=RED); d.text((x+12,(y1+y2)//2-9),label,fill='white',font=font)
    if crop: im=im.crop(crop)
    if scale!=1: im=im.resize((int(im.width*scale),int(im.height*scale)))
    im.save('ann/'+out); print(out,im.size)
ann('L-chatvue-d-light-04-answer.png','ANN-chat-bubbles-same-green.png',[('box',933,72,241,42,'пользователь: #dff6c1'),('box',490,150,633,584,'ассистент: тот же #dff6c1, variant=message'),('box',502,516,608,137,'таблица: строки белый/зелёный, 13px'),('box',16,86,206,38,'«Новый чат» активен'),('box',16,222,206,38,'и текущий чат активен')])
ann('D-md-d-light-top.png','ANN-docs-heading-rhythm.png',[('box',315,120,262,36,'H1 24px/700'),('box',315,259,160,36,'H2 24px/400 — тот же кегль'),('dim',300,351,359,'8px до H2'),('dim',300,395,403,'8px после H2'),('dim',300,451,459,'8'),('box',315,717,866,105,'таблица 13px при тексте 16px'),('box',32,58,243,30,'нет отступа от шапки'),('box',1221,58,187,30,'нет отступа от шапки')])
ann('A-startervue-d-dark-full.png','ANN-startervue-dark-invisible-text.png',[('box',28,12,100,34,'логотип: rgb(0,0,0) на тёмной шапке'),('box',28,1808,260,40,'«Создано с Bitrix24 UI»: rgb(0,0,0) на #000')],crop=None,scale=0.6)
ann('E2-d-light-14-table-zoom.png','ANN-editor-table-tasklist.png',[('box',650,130,520,240,'задачи: маркер + системный чекбокс 13px + текст с новой строки'),('box',650,590,680,170,'таблица: нет границ и полей, ячейки слиплись'),('box',670,548,480,76,'панель закрывает шапку таблицы; стрелки = «добавить», список = «удалить строку»')])
ann('E2-m-light-00-header.png','ANN-editor-mobile-header-clipped.png',[('box',600,20,178,80,'«Добав» обрезано; тема и GitHub за краем (до x=475 при 390)')])
ann('E2-m-light-01-bubble-zoom.png','ANN-editor-mobile-bubble-clipped.png',[('box',700,160,78,70,'панель 426px при экране 390')])
ann('L2-chat-d-light-22-prompt-menu.png','ANN-chat-prompt-menu-clipped.png',[('box',1928,538,416,281,'меню w-52 (208px): значки и галочка обрезаны справа')],crop=(900,400,2500,1000))
ann('L2-chat-d-light-14b-error-20s.png','ANN-chat-error-toast-overlap.png',[('box',2079,32,767,182,'тост перекрывает сообщение и кнопки шапки'),('box',2270,1690,70,70,'отправка = красный повтор'),('box',500,60,80,60,'шапка без названия чата')])
ann('A-startervue-mock-first-d-light-check1.png','ANN-startervue-mockfirst-status-misaligned.png',[('box',90,516,150,30,'статус у левого края, x=96'),('box',460,414,416,96,'памятка по центру, x=464')])
ann('P-chatvue-s-light-00-empty.png','ANN-chatvue-320-chip-overflow.png',[('box',30,264,276,30,'чип уходит за край'),('box',255,212,28,30,'микрофон вместо отправки')],scale=2)
