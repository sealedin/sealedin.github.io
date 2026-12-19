#!/usr/bin/env python3
"""Local clean-URL preview. Blocks remote requests, including analytics and live catalog refresh."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]/'site'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
 def do_GET(self):
  path=urlsplit(self.path).path
  if path!='/' and not Path(path).suffix and (ROOT/(path.lstrip('/')+'.html')).is_file():self.path=path+'.html'
  super().do_GET()
 def end_headers(self):
  self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; font-src 'self'")
  super().end_headers()
if __name__=='__main__':
 print('Preview: http://127.0.0.1:4183/uncensored-ai-api',flush=True)
 ThreadingHTTPServer(('127.0.0.1',4183),Handler).serve_forever()
