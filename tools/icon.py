import base64
async def run(mk):
  c,pg=await mk(400,400)
  d=await pg.evaluate("""()=>{const T=THREE,{ren,scene}=foodEmpireView,s=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,50);s.environment=scene.environment;s.background=null;s.add(new T.HemisphereLight(0xfff3e0,0x9a5a42,1));const d=new T.DirectionalLight(0xffe2b4,3.2);d.position.set(-3,5,6);s.add(d);
  const h=Models.hero();h.position.set(0,0,0);h.rotation.y=.16;Models.pose(h,.0,false,true,false);h.arms.forEach(a=>a.rotation.x=-1.2);s.add(h);const n=Models.item('roll:salmon');n.scale.setScalar(1.75);n.position.set(.03,.56,.66);n.rotation.y=.5;s.add(n);
  const out={};ren.setPixelRatio(1);ren.setSize(1024,1024);ren.setClearColor(0,0);for(const [k,dist] of [['any',3.5],['mask',4.35]]){cam.position.set(0,1.45,dist);cam.lookAt(0,.98,0);cam.updateProjectionMatrix();ren.render(s,cam);const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),g=x.createRadialGradient(512,470,80,512,512,760);g.addColorStop(0,'#ffcf5a');g.addColorStop(.55,'#f0703a');g.addColorStop(1,'#c9301f');x.fillStyle=g;x.fillRect(0,0,1024,1024);x.save();x.translate(512,500);x.fillStyle='#ffffff22';for(let i=0;i<12;i++){x.rotate(Math.PI/6);x.beginPath();x.moveTo(0,0);x.lineTo(-105,-900);x.lineTo(105,-900);x.fill()}x.restore();x.drawImage(ren.domElement,0,0,1024,1024);out[k]=c.toDataURL('image/png')}return out}""")
  import os; os.makedirs('/home/claude/appsrc/icons',exist_ok=True)
  from PIL import Image; import io
  im={k:Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGB') for k,v in d.items()}
  for n,k,z in [('icon-192','any',192),('icon-512','any',512),('apple-touch-icon','any',180),('icon-maskable-512','mask',512)]: im[k].resize((z,z),Image.LANCZOS).save(f'/home/claude/appsrc/icons/{n}.png',optimize=True)
  W=Image.new('RGB',(1024,512)); W.paste(im['any'].resize((512,512)),(0,0)); W.paste(im['mask'].resize((512,512)),(512,0)); W.save('/home/claude/m.png')
