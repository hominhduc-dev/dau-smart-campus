#!/usr/bin/env python3
"""Basic ID reference check; not coverage or semantic validation."""
import argparse,json,sys
from pathlib import Path

def main():
 p=argparse.ArgumentParser(); p.add_argument('project',type=Path); r=p.parse_args().project
 try:
  req=json.loads((r/'specifications/requirements.json').read_text(encoding='utf-8')).get('requirements',[])
  uc=json.loads((r/'specifications/use-cases.json').read_text(encoding='utf-8')).get('use_cases',[])
  links=json.loads((r/'quality/traceability.json').read_text(encoding='utf-8')).get('links',[])
 except Exception as e: print(e); return 2
 errors=[]
 def ids(items,label):
  vals=[x.get('id') for x in items if isinstance(x,dict)]
  if any(not isinstance(v,str) or not v for v in vals): errors.append(label+': records need non-empty id')
  if len(vals)!=len(set(vals)): errors.append(label+': duplicate IDs')
  return set(vals)
 ri=ids(req,'requirements'); ui=ids(uc,'use_cases')
 for c in uc:
  for rid in c.get('requirement_ids',[]):
   if rid not in ri: errors.append(f"{c.get('id')}: unknown requirement {rid}")
 for link in links:
  if not isinstance(link,dict): errors.append('traceability links must be objects'); continue
  for field in ('source_id','target_id'):
   if link.get(field) not in ri|ui: errors.append('unknown '+field+': '+str(link.get(field)))
 if errors: print('\n'.join(errors)); return 1
 print(f'Basic trace references: passed ({len(ri)} requirements, {len(ui)} use cases, {len(links)} links). Does not prove coverage or semantic validity.'); return 0
if __name__=='__main__': sys.exit(main())
