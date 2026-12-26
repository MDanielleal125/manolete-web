"""Combina la geometría con los cruces reales de OSM y los giros de un solo nodo o vía."""
import collections
import json
import pathlib
import re

root = pathlib.Path(__file__).resolve().parent
def read(name):
    return json.loads((root / name).read_text(encoding='utf8'))

city, extra = read('city.json'), read('turns.json')
roads, names, places, drive, refs = [], [], [], [], []
ways, coords, named = {}, {}, collections.defaultdict(set)
elements = city['elements'] + extra['elements']
blocks = {w['id'] for w in elements if w['type']=='node'
          and w['tags'].get('barrier') not in (None, 'height_restrictor')
          and w['tags'].get('motor_vehicle',w['tags'].get('access')) not in ('yes','permissive')}

def point(p):
    return (round((p['lon']+73.049309)*110500),round((p['lat']-6.9820962)*111200))

def direction(tags):
    access = next((tags[k] for k in ['motorcar','motor_vehicle','vehicle','access'] if k in tags),'yes')
    if access not in ('yes','permissive','designated','destination'): return 0
    if tags.get('service') in ('driveway','parking_aisle') or tags['highway']=='pedestrian': return 0
    default = 'yes' if tags.get('junction')=='roundabout' or tags['highway']=='motorway' else 'no'
    val = tags.get('oneway:motor_vehicle',tags.get('oneway',default))
    if val in ('yes','1','true'): return 1
    if val in ('-1','reverse'): return -1
    return 2 if val in ('no','0','false') else 0

for item in elements:
    tags = item['tags']
    name = tags.get('name','')
    if 'highway' not in tags:
        if name and any(k in tags for k in ('leisure','place','amenity')):
            pts = [point(g) for g in item.get('geometry',[item]) if 'lon' in g]
            if pts: places.append([name,*[round(sum(col)/len(pts)) for col in zip(*pts)]])
        continue
    if item['type']!='way' or item['id'] in ways: continue
    way = item['nodes']
    pts = [point(p) for p in item['geometry']]
    assert len(way)==len(pts)
    if tags['highway']=='service' and not direction(tags): continue
    major = tags['highway'].split('_')[0] in ('motorway','primary','secondary','tertiary','trunk')
    name = re.sub(r' \(.*','',name)
    if name not in names: names.append(name)
    key = names.index(name)
    ways[item['id']] = len(roads)
    roads.append([int(major),key,*[v for xy in pts for v in xy]])
    drive.append(direction(tags))
    refs.append(way)
    for ref,xy in zip(way,pts):
        coords[ref]=xy
        if name: named[ref].add(key)

# No conectar puentes ni calles que solo se cruzan en la proyección del mapa.
counts = collections.Counter(node for i,way in enumerate(refs) if drive[i] for node in way)
shared = {node:i+1 for i,node in enumerate(k for k,n in counts.items() if n>1 and k not in blocks)}
joins = []
for i,way in enumerate(refs):
    if not drive[i]: continue
    for j,node in enumerate(way):
        if node in shared or node in blocks:
            joins.extend([i,j,shared.get(node,0)])
turns=[]
for item in extra['elements']:
    if item['type']!='relation' or item['tags'].get('type')!='restriction': continue
    parts = {m['role']:m for m in item['members']}
    a,b = [ways.get(parts[k]['ref']) for k in ['from','to']]
    via = parts['via']
    key = shared.get(via['ref']) if via['type']=='node' else ways.get(via['ref'])
    if None in (a,b,key): continue
    assert item['tags']['restriction'].startswith('no_') and len(item['members'])==3
    turns.append([a,key,b,via['type']=='way'])

out=dict(credit='© OpenStreetMap contributors | ODbL 1.0 | https://www.openstreetmap.org/copyright',
         date=city['osm3s']['timestamp_osm_base'][:10],names=names,roads=roads,places=places,
         crossings=[[*coords[n],*sorted(v)] for n,v in named.items() if len(v)>1],
         drive=drive,joins=joins,turns=turns)
(root/'piedecuesta.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(roads),collections.Counter(drive),len(shared),turns)
