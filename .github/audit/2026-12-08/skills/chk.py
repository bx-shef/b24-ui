import re,os,glob,sys
root='/home/user/bx-shef/b24-ui'
comps=set()
for d,_,fs in os.walk(root+'/src/runtime/components'):
    for f in fs:
        if f.endswith('.vue'): comps.add('B24'+f[:-4])
# vue-only / prose
for d,_,fs in os.walk(root+'/src/runtime'):
    for f in fs:
        if f.endswith('.vue'): comps.add('B24'+f[:-4]); 
            
prose=set()
for d,_,fs in os.walk(root+'/src/runtime/components/prose'):
    for f in fs: prose.add(f[:-4])
compos=set(os.path.splitext(f)[0] for f in os.listdir(root+'/src/runtime/composables'))
allsrc=''
for d,_,fs in os.walk(root+'/src'):
    for f in fs:
        if f.endswith(('.ts','.vue')): allsrc+=open(os.path.join(d,f),errors='ignore').read()
bad={}
for p in glob.glob(root+'/skills/**/*.md',recursive=True):
    t=open(p).read()
    for i,l in enumerate(t.split('\n'),1):
        for m in re.findall(r'\bB24[A-Z][A-Za-z0-9]+',l):
            if m not in comps and m not in ('B24App',) :
                bad.setdefault(m,[]).append(f'{os.path.relpath(p,root)}:{i}')
        for m in re.findall(r'\buse[A-Z][A-Za-z0-9]+',l):
            if m not in compos and m not in allsrc:
                bad.setdefault(m,[]).append(f'{os.path.relpath(p,root)}:{i}')
        for m in re.findall(r'\]\(((?!http|#|mailto)[^)]+)\)',l):
            tgt=os.path.normpath(os.path.join(os.path.dirname(p),m.split('#')[0]))
            if not os.path.exists(tgt): bad.setdefault('LINK '+m,[]).append(f'{os.path.relpath(p,root)}:{i}')
for k,v in sorted(bad.items()): print(k,len(v),v[:3])
