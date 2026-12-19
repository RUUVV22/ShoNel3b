"""Build the three Party Night title comps using the approved #10 lettering and EffectCraft."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess, json, os
root=Path(__file__).resolve().parents[1]
out=root/'output/instagram-type'
(out/'layers').mkdir(parents=True,exist_ok=True)
cli=Path(os.getenv('EFFECTCRAFT_CLI',Path.home()/'OneDrive/Desktop/artcraft/EffectCraft/effectcraft-cli.exe'))
source=(root/'output/logo-night/index.html').read_text(encoding='utf-8-sig')
# Reuse the approved drawing and Tajawal shaping, including the original extrusion.
drawing=source[source.index('const ink='):source.index(' switch(i)')]
drawing+="""
 const j=i-1
 const words=['يخوان','شوو','نلعب؟']
 const tilt=[-4,3,-4][j]
 const paper='M-60 227 L32 226 Q62 226 108 217 L195 222 L257 216 L358 222 L432 217 L495 221 L522 228 L599 225 L664 218 L665 524 L579 519 L553 528 L475 523 L399 532 L323 526 L266 534 L181 524 L83 529 L56 521 L-62 526 Z'
 const ribbon=(off,fill,border)=>group(300,375+off,tilt,1,group(-300,-375,0,1,path(paper,fill,5,border)))
 const title=(txt,w)=>{
   const ctx=document.createElement('canvas').getContext('2d')
   ctx.font='100px T';ctx.direction='rtl'
   const m=ctx.measureText(txt),z=w/m.width
   const text=(y,c)=>'<text x="0" y="'+((m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2+y/z)+'" font-size="100" direction="rtl" fill="'+c+'" stroke="'+c+'" stroke-width="2.25" text-anchor="middle">'+txt+'</text>'
   return group(300,367,tilt,z,text(9,j===1?'#067a79':'#ee6548')+text(0,'#0b1c33'))
 }
 const ticks=(x,y,a,c)=>group(x,y,a,1,path('M-7 -9 L-22 -61 Q-24 -73 -10 -71 L0 -11 Z M-24 2 L-73 -27 Q-80 -33 -72 -41 Q-67 -45 -61 -40 L-19 -5 Z M11 -7 L21 -48 Q26 -56 34 -50 L17 -5 Z',c))
 const qcard=(x,y,a,k)=>group(x,y,a,.87,'<rect x="-49" y="-67" width="98" height="134" rx="10" fill="'+url(k)+'" stroke="#071426" stroke-width="6"/><rect x="-43" y="-61" width="86" height="122" rx="6" stroke="#ffefcc" stroke-width="2" fill="none"/><text x="0" y="33" text-anchor="middle" font-size="95" fill="#fff1d7">؟</text>')
 const glint=(x,y,s,c)=>group(x,y,0,s,path('M0-24Q2-3 19 0Q2 3 0 24Q-2 3-19 0Q-2-3 0-24',c,2))
 const layers={
   Paper:ribbon(11,j===1?'#057e77':'#cb913e',ink)+ribbon(0,j===1?'#42ddcc':'#fff0ce',ink),
   Accent:[ticks(107,200,-17,'#ff7857'),ticks(467,195,39,'#ffd17a'),ticks(108,201,-14,'#34d8c6')][j],
   TopPiece:[die(499,125,21,1.34),pawn(109,126,-18,1.48),qcard(496,128,16,'coral')][j],
   BottomPiece:[qcard(157,637,12,'mint')+qcard(102,624,-17,'coral'),die(486,628,-17,1.57),pawn(107,639,-14,1.53)][j],
   Sparks:[glint(494,579,1.05,gold)+glint(530,613,.48,sea),glint(97,584,1.13,red)+glint(137,609,.55,gold),glint(485,587,1.1,sea)+glint(530,603,.48,gold)][j],
   Title:title(words[j],[481,365,481][j])
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" stroke-linejoin="round" stroke-linecap="round"><defs>'+Object.keys(paint).map(grad).join('')+'</defs>'+Object.entries(layers).map(([id,v])=>'<g id="'+id+'" style="filter:'+(id==='Title'?'none':'drop-shadow(0px 6px 0px #040d1c88)')+'">'+v+'</g>').join('')+'</svg>'
}
"""
jsx=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome')
    p=b.new_page(viewport=dict(width=2160,height=2700))
    p.goto((root/'output/logo-night/index.html').as_uri())
    p.wait_for_selector('article')
    p.evaluate('()=>{'+drawing+"""
      document.body.style='margin:0;background:transparent;max-width:none'
      window.paint=i=>{document.body.innerHTML=logo(i,false);return Array.from(document.querySelectorAll('svg>g')).map(g=>g.id)}
    }""")
    for i,name in enumerate(['01-Yikhwan','02-Shoo','03-Nel3b'],1):
        ids=p.evaluate('i=>window.paint(i)',i)
        jsx.append('var c=app.project.items.addComp("'+name+'",2160,2700,1,3,30);')
        for layer in ['Night']+ids:
            if i>1 and layer=='Night':
                jsx.append('c.layers.add('+layer+');')
                continue
            p.evaluate("""id=>{
              document.body.style.background=id==='Night'?'radial-gradient(#91dcff1c 2.2px,transparent 2.6px) 0 0/42px 42px,radial-gradient(ellipse at 50% 43%,#1b6673 0%,#0f334b 41%,#081b30 74%,#071629)':'transparent'
              document.querySelectorAll('svg>g').forEach(g=>g.style.display=g.id===id?'':'none')
            }""",layer)
            f=out/'layers'/f'{i}-{layer}.png'
            p.screenshot(path=f,omit_background=layer!='Night')
            jsx.append('var '+layer+'=app.project.importFile(new ImportOptions(new File('+json.dumps(f.as_posix())+')));c.layers.add('+layer+');')
    b.close()
(out/'build.jsx').write_text('\n'.join(jsx),encoding='utf8')
project=out/'Party-Type.ecproj'
subprocess.run([cli,'script','--empty',out/'build.jsx','--save-as',project],check=True)
for name in ['01-Yikhwan','02-Shoo','03-Nel3b']:
    for size in [1350,2700]:
        subprocess.run([cli,'render-frame','--project',project,'--comp',name,'--max-side',str(size),'--out',out/f'{name}-{size}.png'],check=True)



