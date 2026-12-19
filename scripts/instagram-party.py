"""Build the three Party Night title comps using the approved #10 SVG and EffectCraft."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess, json, os
root=Path(__file__).resolve().parents[1]
out=root/'output/instagram-10'
(out/'layers').mkdir(parents=True,exist_ok=True)
cli=Path(os.getenv('EFFECTCRAFT_CLI',Path.home()/'OneDrive/Desktop/artcraft/EffectCraft/effectcraft-cli.exe'))
source=(root/'output/logo-night/index.html').read_text(encoding='utf-8-sig')
# Reuse the approved drawing and Tajawal shaping, including the original extrusion.
drawing=source[source.index('const ink='):source.index(' switch(i)')]
drawing+="""
 const j=i-1
 const words=['يخوان','شوو','نلعب؟']
 const d=[-7,0,7][j]
 const layers={
   Halo:group(300,351,0,1,arc(0,0,229,'#75e8e71c',1)+arc(0,0,210,'#75e8e717',1)),
   Glints:shine(99,211,1.1)+shine(485,160,.74)+shine(458,552,.82)+shine(128,575,.58)+shine(74,499,.83)+shine(535,461,1.23),
   Gold:burst(300,294,1.19),
   Cards:group(300,250,d,1,deck(0,0,1.22,24,['coral','ivory','mint'])),
   Sweep:path('M133 531Q307 490 460 511Q311 504 133 531',url('amber'))+shine(407,511,.62),
   Dice:die([88,91,86][j],[315,401,299][j],[-18,12,-28][j],1.11),
   Pawn:pawn([508,505,514][j],[266,345,250][j],[15,21,10][j],1.18),
   Title:word(words[j],300,401,[421,322,424][j],j==1?'mint':'ivory',-5,ink,9)
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" stroke-linejoin="round" stroke-linecap="round"><defs>'+Object.keys(paint).map(grad).join('')+'</defs>'+Object.entries(layers).map(([id,v])=>'<g id="'+id+'" style="filter:drop-shadow(0px 6px 0px #040d1c88)">'+v+'</g>').join('')+'</svg>'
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
            if i>1 and layer in ['Night','Halo','Glints','Gold','Sweep']:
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
project=out/'Party-Night.ecproj'
subprocess.run([cli,'script','--empty',out/'build.jsx','--save-as',project],check=True)
for name in ['01-Yikhwan','02-Shoo','03-Nel3b']:
    for size in [1350,2700]:
        subprocess.run([cli,'render-frame','--project',project,'--comp',name,'--max-side',str(size),'--out',out/f'{name}-{size}.png'],check=True)



