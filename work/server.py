import http.server as h,urllib.parse as u,subprocess as sp,re,json
class Handler(h.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory='output',**kwargs)
 def log_message(self,*args):pass
 def do_GET(self):
  path,_,term=self.path.partition('?')
  if not path.startswith('/catalog/'):return super().do_GET()
  term=u.quote(u.unquote(term),safe='')
  root='https://discoveryprovider.audius.co/v1/tracks/'
  kind='application/json'
  if path=='/catalog/apple':url='https://itunes.apple.com/search?term='+term+'&entity=song&limit=10'
  elif path=='/catalog/audius':url=root+'search?query='+term
  elif path=='/catalog/song' and re.fullmatch('[A-Za-z0-9]{1,32}',term):
   url=root+term+'/stream';kind='audio/mpeg'
  elif path=='/catalog/clip' and re.fullmatch(r'/itunes-assets/AudioPreview[\w./-]+\.m4a',u.unquote(term)) and '..' not in term:
   url='https://audio-ssl.itunes.apple.com'+u.unquote(term);kind='audio/mp4'
  else:return self.send_error(400)
  try:
   data=sp.check_output(['curl','-fsL','--proto','=https','--max-redirs','3','--max-time','25','--max-filesize','64000000',url])
   if kind=='application/json':json.loads(data)
  except Exception:return self.send_error(502)
  size=len(data);lo=0;hi=size-1
  rg=re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers.get('Range',''))
  if rg:
   lo=int(rg[1]);hi=min(hi,int(rg[2] or hi))
   if lo>hi:return self.send_error(416)
  self.send_response(206 if rg else 200)
  if rg:self.send_header('Content-Range',f'bytes {lo}-{hi}/{size}')
  self.send_header('Accept-Ranges','bytes');self.send_header('Cache-Control','no-store');self.send_header('Content-Type',kind);self.send_header('X-Content-Type-Options','nosniff');self.send_header('Content-Length',str(hi-lo+1));self.end_headers()
  try:self.wfile.write(data[lo:hi+1])
  except (BrokenPipeError,ConnectionResetError):pass
h.ThreadingHTTPServer(('0.0.0.0',3000),Handler).serve_forever()
