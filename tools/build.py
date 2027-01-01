import re,os,shutil,hashlib,json
G='/home/claude/game';O='/home/claude/app';N='/home/claude/lib/node_modules'
icons='/home/claude/appsrc/icons'
shutil.rmtree(O,ignore_errors=True);os.makedirs(O)
for f in ['data.js','sim.js','audio.js','models.js','hotel.js','places.js','south.js','main.js']: shutil.copy(f'{G}/{f}',O)
shutil.copy(f'{N}/three/build/three.min.js',O); shutil.copy('/home/claude/appsrc/pwa.js',O)
for w in (500,600,700):
  for s in ('latin','latin-ext'): shutil.copy(f'{N}/@fontsource/fredoka/files/fredoka-{s}-{w}-normal.woff2',O)
for f in os.listdir(icons): shutil.copy(f'{icons}/{f}',O)
h=open(f'{G}/index.html').read()
h,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>','',h); assert n==1
h,n=re.subn(r'https://cdn\.jsdelivr\.net/npm/three@0\.160\.0/build/three\.min\.js','three.min.js',h); assert n==1
h,n=re.subn(r'<meta name="claude:search"[^>]*>','''<meta name="description" content="Grow a tiny sushi place into a five-star hotel. Free 3D tycoon game for phone and PC.">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="icon" href="icon-192.png">
<meta name="theme-color" content="#dc3f28"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Food Empire">
<meta property="og:title" content="Food Empire"><meta property="og:description" content="Grow a tiny sushi place into a five-star hotel."><meta property="og:image" content="icon-512.png">''',h); assert n==1
ff=''.join(f"@font-face{{font-family:Fredoka;font-weight:{w};font-display:swap;src:url(fredoka-{s}-{w}-normal.woff2) format('woff2');unicode-range:{r}}}" for w in (500,600,700) for s,r in (('latin','U+0000-00FF,U+2000-206F,U+20AC,U+2122'),('latin-ext','U+0100-02AF,U+1E00-1EFF')))
h=h.replace('<style>','<style>\n'+ff+'\n#inst{display:flex;gap:14px;align-items:center;text-align:left;background:var(--cream);color:var(--ink);border-radius:22px;padding:14px 16px}#inst img{width:76px;height:76px;border-radius:18px;flex:none}#inst b{font-size:20px;font-weight:700}#intro #inst p{font-size:16px;text-shadow:none;line-height:1.35}#inst .big,#intro #inst .big{font-size:18px;min-height:46px;padding:8px 22px;margin-top:8px;background:var(--green);box-shadow:0 3px 0 #12603a}\n',1)
h=h.replace('<script src="main.js"></script>','<script src="main.js"></script><script src="pwa.js"></script>'); assert 'pwa.js' in h
open(f'{O}/index.html','w').write(h)
json.dump({'id':'./','name':'Food Empire','short_name':'Food Empire','description':'Grow a tiny sushi place into a five-star hotel.','start_url':'./','scope':'./','display':'standalone','orientation':'any','background_color':'#dc3f28','theme_color':'#dc3f28','categories':['games'],'icons':[{'src':'icon-192.png','sizes':'192x192','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png'},{'src':'icon-maskable-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open(f'{O}/manifest.webmanifest','w'),indent=1)
files=sorted(os.listdir(O)); d=hashlib.sha256()
for f in files: d.update(f.encode()+open(f'{O}/{f}','rb').read())
sw=open('/home/claude/appsrc/sw.js').read(); d.update(sw.encode()); v=d.hexdigest()[:12]
open(f'{O}/sw.js','w').write(sw.replace('__HASH__',v).replace('__FILES__',json.dumps(['./']+[f for f in files if f!='index.html'])))
json.dump({'headers':[{'source':'/(.*)','headers':[{'key':'X-Content-Type-Options','value':'nosniff'},{'key':'Cache-Control','value':'public, max-age=0, must-revalidate'}]}]},open(f'{O}/vercel.json','w'),indent=1)
print('built',v,len(files)+2,'files',sum(os.path.getsize(f'{O}/{f}') for f in os.listdir(O))//1024,'KB')
