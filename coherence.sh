#!/usr/bin/env bash
set -uo pipefail
cd /home/camelcase/GitHubProjs/Verum
python3 << 'PY'
import re, pathlib, sys
P=[0]; F=[0]
def ok(m): print("  ✅ "+m); P[0]+=1
def no(m): print("  ❌ "+m); F[0]+=1
def rd(p):
    f=pathlib.Path(p); return f.read_text(encoding="utf-8") if f.exists() else ""

cat=rd("backend/app/routers/catalog.py"); comp=rd("backend/app/routers/company.py")
flw=rd("backend/app/routers/interview_flow.py"); ag=rd("backend/app/routers/interview_agents.py")
job=rd("verum/src/components/modals/CreateJobModal.tsx")
case=rd("verum/src/components/modals/CreateCaseModal.tsx")
lnd=rd("Verum_Test_Skills/frontend_skills/src/pages/Landing.tsx")
pp=rd("verum/src/pages/PublicProfile.tsx")

print("══ КАТАЛОГ (источник истины) ══")
src=cat.split("@router.get")[0]; src=re.sub(r'^(from|import|router\s*=).*$','',src,flags=re.M)
class _O:
    def __init__(self,**k):
        self.__dict__.update(k)
        if not hasattr(self,"libraries"): self.libraries=[]
ns={"CatalogOption":_O,"LanguageOption":_O,"StackOption":_O,"APIRouter":lambda **k:None}
catmap={}; lim={}
exec(src,ns)
for s in ns["STACKS"]:
    catmap[s.id]={l.id:[x.id for x in (l.libraries or [])] for l in s.languages}
    lim[s.id]=(getattr(s,"max_languages",4),getattr(s,"library_required",True))
    print(f"  {s.id:10s} языков={len(catmap[s.id]):2d} max={lim[s.id][0]} lib_req={lim[s.id][1]}")

LANG_PAT = r'id:\s*"([^"]+)",\s*name:\s*"[^"]+",\s*libraries:'

def parse_job_langs(text):
    jm={}
    blk=re.search(r'const STACK_LANGS[\s\S]*?\n\};',text)
    if blk:
        t=blk.group(0); keys=[(m.start(),m.group(1)) for m in re.finditer(r'"([^"]+)"\s*:\s*\[',t)]
        for i,(pos,nm) in enumerate(keys):
            end=keys[i+1][0] if i+1<len(keys) else len(t)
            jm[nm]=set(re.findall(LANG_PAT,t[pos:end]))
    for extra in re.finditer(r'STACK_LANGS\["([^"]+)"\]\s*=\s*\[([\s\S]*?)\];',text):
        jm[extra.group(1)]=jm.get(extra.group(1),set())|set(re.findall(LANG_PAT,extra.group(2)))
    return jm

def parse_case_langs(text):
    cm={}
    blk=re.search(r'const STACK_LANGS[\s\S]*?\n\};',text)
    if blk:
        t=blk.group(0); keys=[(m.start(),m.group(1)) for m in re.finditer(r'"([^"]+)"\s*:\s*\[',t)]
        for i,(pos,nm) in enumerate(keys):
            end=keys[i+1][0] if i+1<len(keys) else len(t)
            cm[nm]=set(re.findall(r'"([^"]+)"',t[pos:end]))
    for extra in re.finditer(r'STACK_LANGS\["([^"]+)"\]\s*=\s*\[([\s\S]*?)\];',text):
        cm[extra.group(1)]=cm.get(extra.group(1),set())|set(re.findall(r'"([^"]+)"',extra.group(2)))
    return cm

jm=parse_job_langs(job); cm=parse_case_langs(case)
if "Frontend" in jm and "Backend" in jm: jm["Fullstack"]=jm["Frontend"]|jm["Backend"]
if "Frontend" in cm and "Backend" in cm: cm["Fullstack"]=cm["Frontend"]|cm["Backend"]

print("\n══ СКВОЗНАЯ СВЯЗНОСТЬ СТЕКОВ ══")
JOB_LINK={"Frontend":"frontend","Backend":"backend","Fullstack":"fullstack","Mobile (iOS)":"mobile",
          "Mobile (Android)":"mobile","GameDev":"gamedev","DevOps / SRE":"devops","Data / ML":"data","Data Analyst":"analytics"}
for cid in catmap:
    probs=[]
    jname=next((k for k,v in JOB_LINK.items() if v==cid), None)
    if not jname: probs.append("нет в CreateJobModal STACK_LINK")
    elif jname not in jm: probs.append("нет языков в CreateJobModal")
    else:
        miss=set(catmap[cid])-jm[jname]
        if miss and cid!="mobile": probs.append(f"вакансия без языков {sorted(miss)}")
    if jname and jname not in cm: probs.append("нет в CreateCaseModal")
    if f'"{cid}":' not in flw and f': "{cid}"' not in flw and cid not in ("frontend","backend"): probs.append("нет в flow expected_stack")
    if f'"{cid}":' not in comp.split("def _normalize")[0]: probs.append("нет в company _LANGS_BY_STACK")
    if probs: no(f"{cid}: "+"; ".join(probs))
    else: ok(f"{cid}: каталог↔вакансия↔кейс↔flow↔company")

print("\n══ ЯЗЫКИ: каталог ↔ LANG_MAP теста ══")
m=re.search(r'const LANG_MAP[^=]*=\s*\{([\s\S]*?)\n\s*\};',lnd); lm={}
if m:
    for mm in re.finditer(r'(?:"([^"]+)"|([A-Za-z_][\w.]*))\s*:\s*"([^"]+)"',m.group(1)):
        lm[mm.group(1) or mm.group(2)]=mm.group(3)
all_langs={l for v in catmap.values() for l in v}
miss=sorted(l for l in all_langs if lm.get(l)!=l and l not in lm)
ok("все языки каталога резолвятся") if not miss else no("LANG_MAP не хватает: "+", ".join(miss))

print("\n══ ПУСТЫЕ БЛОКИ БИБЛИОТЕК ══")
ok("Landing: блок только при hasLibraries") if "hasLibraries && (" in lnd else no("Landing: блок библиотек без hasLibraries")
ok("CreateJobModal: блок только при availableLibraries") if "availableLibraries.length > 0 && (" in job else no("CreateJobModal: блок без availableLibraries")
ok("CreateJobModal: дедуп библиотек") if "findIndex((l) => l.id === lib.id)" in job or "findIndex(\n" in job else no("CreateJobModal: нет дедупа")

print("\n══ АНАЛИТИК ДАННЫХ: присутствие ══")
checks=[("catalog",'id="analytics"' in cat),
        ("company _LANGS_BY_STACK",'"analytics"' in comp),
        ("flow expected_stack",'"analytics": "analytics"' in flw),
        ("agents алиасы",'"postgres"' in ag),
        ("CreateJobModal",'"Data Analyst"' in job),
        ("CreateCaseModal",'"Data Analyst"' in case),
        ("Landing STACK_MAP",'analytics: "analytics"' in lnd),
        ("Landing LANG_MAP bi",'bi: "bi"' in lnd),
        ("PublicProfile иконка",'analytics:' in pp)]
for nm,c in checks:
    ok(nm) if c else no(nm)

print(f"\n  ✅ {P[0]}   ❌ {F[0]}")
sys.exit(1 if F[0] else 0)
PY
[[ $? -eq 0 ]] && echo "🎉 Связность полная." || echo "⚠️ Смотри ❌ выше."
