#!/usr/bin/env python3
# Сверяет команды и пути из документов агента с package.json и деревом origin/main. Только чтение.
import subprocess, json, re, sys
BASE='/home/user/bx-shef'
REPOS=['b24-ui','b24-js-sdk','b24-icons']+['templates/'+t for t in 'starter starter-vue dashboard dashboard-vue docs landing saas chat chat-vue calendar editor'.split()]
DOCS=['AGENTS.md','README.md','CONTRIBUTING.md','docs/project-map.md','public/llms.txt','deploy/README.md','deploy/docs/README.md','deploy/templates/README.md']
def git(r,*a):
    p=subprocess.run(['git','-C',f'{BASE}/{r}',*a],capture_output=True,text=True); return p.stdout if p.returncode==0 else None
BUILTIN={'install','i','add','dlx','exec','run','create','update','audit','ci','cli','test','start','--filter','-r','publish','pack','link','why','outdated','remove','up','store','rebuild','approve-builds','--dir','init','view','config','login','version','prune','import','fetch','dedupe','env','setup','self-update','list','ls','x'}
for r in REPOS:
    tree=set(git(r,'ls-tree','-r','--name-only','origin/main').split('\n'))
    dirs=set()
    for f in tree:
        parts=f.split('/')
        for i in range(1,len(parts)): dirs.add('/'.join(parts[:i]))
    pk=json.loads(git(r,'show','origin/main:package.json'))
    scripts=set(pk.get('scripts',{}))
    print(f'## {r}  version={pk.get("version")} pm={pk.get("packageManager")} scripts={sorted(scripts)[:40]}')
    for d in DOCS:
        t=git(r,'show',f'origin/main:{d}')
        if t is None: continue
        bad_cmd=set(); ok_cmd=set()
        for m in re.finditer(r'\b(pnpm|npm|yarn|bun)\s+(run\s+)?([a-zA-Z][\w:.-]*)',t):
            pm,run,name=m.groups()
            if name in scripts: ok_cmd.add(name)
            elif run or name not in BUILTIN: bad_cmd.add(f'{pm} {run or ""}{name}')
        bad_path=set(); okp=0
        for m in re.finditer(r'`([\w.@/-]+/[\w.@/-]*|[\w.-]+\.(?:md|json|ts|vue|yml|yaml|sh|mjs|js|css))`',t):
            p=m.group(1).rstrip('/').lstrip('./') if not m.group(1).startswith('.') else m.group(1).rstrip('/')
            if p.startswith('./'): p=p[2:]
            if not p or p.startswith(('@','http','node_modules','dist','.nuxt','.output','.env')) : continue
            if p in tree or p in dirs: okp+=1
            elif any(f.endswith('/'+p) or f==p for f in tree|dirs): okp+=1
            else: bad_path.add(p)
        print(f'  {d}: cmds ok={sorted(ok_cmd)} MISSING_SCRIPTS={sorted(bad_cmd)} | paths ok={okp} MISSING_PATHS={sorted(bad_path)[:25]}')
