import glob,json,base64
def enc(f,t):return 'data:'+t+';base64,'+base64.b64encode(open(f,'rb').read()).decode()
s=open('app').read().replace('PICS',json.dumps([enc(glob.glob(i+'*')[0],'image/jpeg') for i in ['147025','151452','149322','151137','147007','151628']])).replace('MUSIC',json.dumps([enc(str(i)+'.mp3','audio/mpeg') for i in range(6)]))
s=s.replace('let installEvent',open('updates.js').read()+'\n'+open('recognition.js').read()+'\nlet installEvent')
for i in ['icons','tags','zipjs']:s=s.replace(i.upper(),open(i).read(),1)
open('../output/Onda.html','w').write(s)
