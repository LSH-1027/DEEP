from pathlib import Path
import json
text=Path('website/story-source.txt').read_text(encoding='utf-8-sig')
groups=[]
for line in text.splitlines():
 if line.startswith('# '):
  title=line[2:]
  if title=='에필로그':break
  groups.append([title,[]])
 elif '|' in line:
  groups[-1][1].append(line.split('|'))
records=[]
for ch,(title,items) in enumerate(groups):
 if ch:
  a,b=items[-2:]
  items[-2:]=[[a[0]+' / '+b[0],a[1],a[2]+' '+b[2]]]
 for name,kind,story in items:
  records.append(dict(id=len(records)+1,chapter=ch,name=name,type=kind,story=story))
assert len(records)==100,len(records)
out='export const chapters='+json.dumps([g[0] for g in groups],ensure_ascii=False)+';\nexport const artifacts='+json.dumps(records,ensure_ascii=False,indent=2)+';\n'
Path('website/story-data.js').write_text(out,encoding='utf8')
print(len(records))
