#!/usr/bin/env python3
"""Basic JSON structure check only; not semantic certification."""
import argparse,json,sys
from pathlib import Path

def main():
 p=argparse.ArgumentParser(); p.add_argument('project',type=Path); root=p.parse_args().project; errors=[]
 for rel in ('project.json','specifications/requirements.json','specifications/use-cases.json','quality/traceability.json'):
  f=root/rel
  if not f.is_file(): errors.append('Missing: '+rel); continue
  try: d=json.loads(f.read_text(encoding='utf-8'))
  except Exception as e: errors.append(f'Invalid JSON {rel}: {e}'); continue
  key='requirements' if rel.endswith('requirements.json') else 'use_cases' if rel.endswith('use-cases.json') else 'links' if rel.endswith('traceability.json') else None
  if key and not isinstance(d.get(key),list): errors.append(f'{rel}: {key} must be an array')
  if rel=='project.json' and not isinstance(d.get('project_id'),str): errors.append('project.json: project_id must be a string')
 if errors: print('\n'.join(errors)); return 1
 print('Basic JSON structure: passed. Does not validate truth, completeness, semantics, or approval.'); return 0
if __name__=='__main__': sys.exit(main())
