from pathlib import Path
from urllib.request import urlopen, Request
import json, hashlib
ROOT=Path(__file__).parent
base='https://raw.githubusercontent.com/google/fonts/main/ofl/'
items=[]
for family, files, creator in [
 ('inknutantiqua',['InknutAntiqua-Regular.ttf','InknutAntiqua-Medium.ttf'],'Claus Eggers Sørensen / Inknut Antiqua Project Authors'),
 ('eczar',['Eczar[wght].ttf'],'Vaibhav Singh, Rosetta / Eczar Project Authors'),
 ('arsenal',['Arsenal-Regular.ttf','Arsenal-Bold.ttf','Arsenal-Italic.ttf'],'Andrij Shevchenko / Arsenal Project Authors')]:
 for file in files+['OFL.txt','METADATA.pb']:
  items.append((f'assets/fonts/{family}-{file}' if file.endswith(('.txt','.pb')) else f'assets/fonts/{file}',base+family+'/'+file.replace('[','%5B').replace(']','%5D'),creator,'SIL OFL 1.1',base+family+'/OFL.txt'))
for icon in ['pen-nib','envelope-simple','paper-plane-tilt','arrow-left','magnifying-glass','check','clock','arrow-u-up-left','book-open','x','warning-circle']:
 items.append((f'assets/icons/{icon}.svg',f'https://raw.githubusercontent.com/phosphor-icons/core/main/assets/regular/{icon}.svg','Phosphor Icons','MIT','https://github.com/phosphor-icons/core/blob/main/LICENSE'))
items += [('assets/icons/LICENSE.txt','https://raw.githubusercontent.com/phosphor-icons/core/main/LICENSE','Phosphor Icons','MIT','https://github.com/phosphor-icons/core/blob/main/LICENSE'),('assets/fountain-pen.jpg','https://images.pexels.com/photos/7431849/pexels-photo-7431849.jpeg?auto=compress&cs=tinysrgb&w=1800','Elisabeth Ende','Pexels License','https://www.pexels.com/license/')]
manifest=[]
for local,url,creator,license,license_url in items:
 p=ROOT/local
 data=urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read();p.write_bytes(data)
 manifest.append(dict(local=local,url=url,creator=creator,license=license,license_url=license_url,bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),verified='2026-11-14',origin='https://www.pexels.com/photo/fountain-pen-on-white-surface-7431849/' if local.endswith('.jpg') else url))
 print(local,len(data))
(ROOT/'asset-manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
