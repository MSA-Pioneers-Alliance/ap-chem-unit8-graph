from pathlib import Path
import json, subprocess, re, base64
from PIL import Image
ROOT=Path(__file__).parent.resolve()
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',f'import * as c from {json.dumps((ROOT/"curriculum.mjs").as_uri())}; console.log(JSON.stringify(c));'],text=True))
raw=json.loads((ROOT/'bank-extracted.json').read_text())
manifest=json.loads((ROOT/'source-manifest.json').read_text())
for entry in manifest: entry.pop("path",None)
bank=[]
for q in raw:
    m=data['mappings'][q['id']]
    bank.append({**{k:v for k,v in q.items() if k not in ['images','extractedText','sourcePath']},**m,
        'images':['data:image/webp;base64,'+base64.b64encode((ROOT/'assets'/name).read_bytes()).decode() for name in q['images']],
        'imageSizes':[list(Image.open(ROOT/'assets'/name).size) for name in q['images']]})
encode=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
js=[]
for name in ['curriculum.mjs','core.mjs','app.mjs']:
    source=(ROOT/name).read_text()
    source=re.sub(r'^import .*?;\s*$', '',source,flags=re.M)
    source=re.sub(r'^export ', '',source,flags=re.M)
    js.append(source)
code='\n'.join(js)
css=(ROOT/'style.css').read_text()
html=f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>AP 化学知识图谱 · Unit 8 酸与碱</title><style>{css}</style></head>
<body><div id="app"></div><noscript>请启用 JavaScript 后打开知识图谱。</noscript><script>
"use strict";
const BANK={encode(bank)};
const MANIFEST={encode(manifest)};
{code}
</script></body></html>'''
(ROOT.parent/'index.html').write_bytes(html.encode('utf-8'))
(ROOT/'compiled-check.js').write_text('"use strict";\nconst BANK=[];const MANIFEST=[];\n'+code)
export={'schema':'apchem-bank/1','curriculumVersion':data['VERSION'],'topics':data['topics'],'concepts':data['concepts'],
        'questions':[{k:v for k,v in q.items() if k!='images'} for q in bank], 'sourceManifest':manifest,
        'notes':['题目正文图像嵌入配套 HTML；本 JSON 保留来源定位和逐题映射。','reviewed 为本次内容整理核对状态，不等同于教师最终批准。','2 道源题数据不一致，needs-review 状态禁止自动推送。']}
(ROOT/'question-mapping.json').write_text(json.dumps(export,ensure_ascii=False,indent=2))
print(json.dumps({'htmlBytes':len(html.encode()),'questions':len(bank),'activeQuestions':sum(q['reviewStatus']=='reviewed' for q in bank),'covered':len(set(id for q in bank if q['reviewStatus']=='reviewed' for id in q['assesses']))}))
