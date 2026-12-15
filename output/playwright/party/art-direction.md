# الواجهة الليلية

انظر [معرض الواجهة الحالية](gallery.html) و[دليل التصميم](../../../ASSET_STYLE_GUIDE.md). تقع الأصول الجديدة في [assets/midnight](../../../assets/midnight/). فُصلت العناصر التفاعلية عن الخلفيات. العناوين والنتائج والأسماء والبطاقات والأزرار عناصر حية، وتحتفظ المنصة بتمرير القوائم وتغيير المقاس واتجاه الشاشة.

يستخدم مشهدا القصر والطاولة خامات جديدة مسقطة في Three.js مع تحريك القطع على القصر. الكراسي صور شفافة قابلة للدوران والتحريك، وتحسب اللعبة موقع كل كرسي وبطاقته بناءً على عدد اللاعبين. تظهر الشخصيات كظلال، وتبقى البطاقات السرية مقلوبة حتى يسمح مسار الدور بعرضها.

## أرشيف أصول الواجهة السابقة

استخدمت أداة ImageGen المدمجة لإنتاج الرسمين. جرى تصدير الشعار بالحجم المطلوب وفصل صور الشخصيات الست للاستخدام في اللعبة.

## assets/game-logos/drawing_logo.png

Create a single 1536x1024 landscape 3:2 original illustrated tabletop party game box logo. Exact Arabic title “ارسمها” (ا ر س م ه ا) huge warm cream carefully connected heavy dimensional Arabic display letters outlined plum and gold on a shaped carved plum plaque across lower half. Small bold English subtitle “DRAW IT!” below. Upper half: a comically expressive painted orange tabby cat in a little beret pops out of a sketchbook alongside an oversized tilted pencil, ochre and coral paint splashes, one sketched fish, playful motion. Thick plum #351326 outlines and shadows, warm paper grain, atmospheric painterly storybook comic art studio backdrop, golden sunlight, Coral #E75A3C Mustard #F2B529 Cream #FFF0CF. Warm parchment box edge and 7 percent margins around title. Polished high contrast compact silhouette legible as a small tile. No other writing or symbols. Full bleed flat front art only.

## assets/mystery/portrait_{salim,zainab,nabil,hind,om_yazan,faris}.jpg

Single full-bleed 1536x1024 sprite atlas for an original illustrated board game in a warm historic Arab manor. STRICT alignment: exactly THREE columns, TWO rows of equal 512x512 square tiles touching edge-to-edge. One centered large head and shoulders bust in EACH cell, no overlap, no text, no letters, no writing, no margins, no dividers or frames, no rounded corners. Six distinct beautifully painted expressive playable character portrait icons, rich gouache storybook illustration and dark plum ink edges, carved facial features, warm golden lantern rim lighting from left, subtle parchment texture, darker atmospheric softly blurred warm wooden interior and arches behind. Fully clothed historical Levantine attire, palpable personalities. TOP row LEFT to RIGHT: 1. SALIM elderly Arab antiques dealer with white moustache and burgundy fez, suspicious eyebrow, amber vest. 2. ZAINAB clever young adult female lantern maker with black hair tied back, plum scarf, brass earring and work apron. 3. NABIL cheerful stout male baker with full brown beard, ivory baker's cap. BOTTOM row LEFT to RIGHT: 4. HIND enigmatic elegant female storyteller with thick black curls and mustard headband. 5. UM YAZAN kind elderly Arab woman with round spectacles and coral hijab. 6. FARIS strong young male carpenter with stubble and short dark hair, leather vest. Each face occupies much of its tile and is centered to be readable as a tiny circular game token. Palette plum #351326 coral #E75A3C mustard #F2B529 cream #FFF0CF. Do not include any title.

## القصر والقرية

اعتمدت صورة القصر المربعة على توزيع الغرف في الصورة المرفقة من صاحب المشروع. أُعيد تصميم الفراغات بأخشاب منحوتة وفوانيس وفرش دمشقي في ImageGen. بقيت الزخرفة المسطحة وسط الساحة خارج مربعات الحركة. تتبع بطاقات الأماكن الثمانية حدود الغرف نفسها. تستخدم القرية خامة ليلية أصلية لمدينة عربية مضاءة على تلة، مع هلال ونجوم وطاولة جوز مطعمة بالنحاس.

- [خامة القصر](../../../assets/tabletops/palace.jpg)
- [خامة القرية](../../../assets/tabletops/sky.jpg)
- [مخطط البلاط والأبواب](../../../server/src/games/floorplan.json)
- [مصدر القصر](../../blender/manor.blend)
- [مصدر القرية](../../blender/village.blend)

الإضاءة والتفاصيل المعمارية الدقيقة جزء من الخامتين المسقطتين على المشاهد. تعتمد الكاميرا على منظور علوي ثابت مع تقريب الغرفة، ولا تدعم التجول الحر.
