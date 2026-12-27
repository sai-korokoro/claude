"""imgur 장식 그림은 이 환경에서 못 받으므로 공식 미리보기(ml.png)에서 오린다. 양쪽 화면에 똑같이 쓴다."""
import sys
from PIL import Image, ImageDraw
d=sys.argv[1]; im=Image.open(d+'/ml.png').convert('RGB')
def c(n,box,wipes=()):
    x=im.crop(box); w=ImageDraw.Draw(x)
    for b,f in wipes: w.rectangle([b[0]-box[0],b[1]-box[1],b[2]-box[0],b[3]-box[1]],fill=f)
    x.save(f'{d}/img/{n}.png')
c('frame',(16,182,243,387),[((56,214,206,347),'white')])
c('ban',(279,272,655,299),[((408,277,526,294),'white')])
c('ban2',(16,715,422,744),[((170,720,268,740),'white')])
c('ban3',(429,715,655,744),[((500,720,582,740),'white')])
c('skill',(16,429,656,699),[((38,439,634,685),'black')])
c('logo',(258,20,415,130),[((258,113,415,130),'white')]); c('medal',(280,113,336,168),[((290,123,326,137),'black')]); c('icon',(16,23,29,36))
c('bar1',(279,188,490,222),[((306,196,486,215),'white')]); c('bar2',(495,188,655,222),[((520,196,650,215),'white')])
