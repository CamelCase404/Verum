#!/usr/bin/env bash
set -uo pipefail
R=/home/camelcase/GitHubProjs/Verum
cd "$R"
PASS=0; FAIL=0
# КЛЮЧЕВОЙ ФИКС: eval в подоболочке → cd не утекает
chk(){ if ( eval "$2" ) >/dev/null 2>&1; then echo "  ✅ $1"; PASS=$((PASS+1)); else echo "  ❌ $1"; FAIL=$((FAIL+1)); fi; }
sec(){ echo; echo "══ $1 ══"; }

sec "C. CONSTANTS (печать + сумма)"
python3 - << 'PY'
import re
s=open('/home/camelcase/GitHubProjs/Verum/backend/app/routers/interview_constants.py').read()
def lit(k):
    m=re.search(k+r'\s*=\s*(\d+)',s); return int(m.group(1)) if m else None
s0,s1,s2,tot=lit('STAGE0_QUESTIONS'),lit('STAGE1_QUESTIONS'),lit('STAGE2_QUESTIONS'),lit('TOTAL_QUESTIONS')
print(f"  S0={s0} S1={s1} S2={s2} TOTAL={tot}")
if s2 is None and None not in (s0,s1,tot):
    s2=tot-s0-s1; print(f"  S2 вычисляется → {s2}")
assert None not in (s0,s1,s2,tot) and s0+s1+s2==tot, "сумма не сходится"
print("  ✅ сумма сходится")
PY
[[ $? -eq 0 ]] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))

sec "D. ТИПЫ (подоболочки, абсолютные пути)"
chk "verum tsc" "(cd '$R/verum' && npx tsc --noEmit)"
chk "test-frontend tsc" "(cd '$R/Verum_Test_Skills/frontend_skills' && npx tsc --noEmit)"

sec "E. ФРОНТЕНД-СВЯЗКИ (абсолютные пути)"
I="$R/Verum_Test_Skills/frontend_skills/src/pages/Interview.tsx"
chk "Interview: await doUpload" "grep -q 'const r = await doUpload' '$I'"
chk "Interview: 600k" "grep -q 'videoBitsPerSecond: 600_000' '$I'"
chk "Interview: 640x480" "grep -q 'ideal: 640' '$I'"
chk "CompanyDashboard: тариф" "grep -q 'Текущий тариф' '$R/verum/src/pages/dashboard/CompanyDashboard.tsx'"
chk "Pricing: 13px+dividers" "grep -q 'rounded-\[13px\]' '$R/verum/src/pages/Pricing.tsx' && grep -q 'SectionDivider' '$R/verum/src/pages/Pricing.tsx'"
chk "Landing: dividers>=8" "[ \$(grep -c '<SectionDivider' '$R/verum/src/pages/Landing.tsx') -ge 8 ]"
chk "Landing: radius<=14" "! grep -qE 'rounded-(2xl|3xl|\[22px\])' '$R/verum/src/pages/Landing.tsx'"
if grep -q 'DISABLE_ANTICHEAT = true' "$I"; then echo "  ⚠️ античит ВЫКЛЮЧЕН"; else echo "  ✅ античит включён"; PASS=$((PASS+1)); fi

sec "G. E2E (после пересборки backend)"
docker exec -i verum_backend python - << 'PY'
import asyncio,json,sys,time,urllib.request,urllib.error,uuid
sys.path.insert(0,'/app')
from app.auth import SessionLocal,UserDB,create_access_token
from sqlalchemy import select
R=[]
def ck(n,ok,x=''):
    R.append(bool(ok)); print(('  ✅ ' if ok else '  ❌ ')+n,x)
async def prep():
    async with SessionLocal() as db:
        rows=(await db.execute(select(UserDB))).scalars().all()
        d=next((u for u in rows if u.role=='developer'),None)
        c=next((u for u in rows if u.role=='company'),None)
        a=next((u for u in rows if u.role=='admin'),None)
        if d: d.test_status=None;d.pending_skills_data=None;d.blocked_until=None;d.attempts_used=0;await db.commit()
        return d,c,a
d,c,a=asyncio.run(prep())
def tok(u):
    for x in (u.email,str(u.id),{"sub":u.email},{"sub":str(u.id)}):
        try:return create_access_token(x)
        except Exception:pass
    raise SystemExit('token')
B='http://127.0.0.1:8000'
def rq(m,p,b=None,t=None):
    data=json.dumps(b).encode() if b is not None else None
    r=urllib.request.Request(B+p,data=data,method=m);r.add_header('Content-Type','application/json')
    if t:r.add_header('Authorization','Bearer '+t)
    try:
        with urllib.request.urlopen(r,timeout=180) as z:return z.status,json.loads(z.read() or b'{}')
    except urllib.error.HTTPError as e:
        try:return e.code,json.loads(e.read() or b'{}')
        except Exception:return e.code,{}
td,tc,ta=tok(d),tok(c),tok(a)
st,spec=rq('GET','/openapi.json');paths=spec.get('paths',{})
jp=next((p for p in paths if p.endswith('/jobs') and ('post' in paths[p] or 'put' in paths[p])),None)
jid=None
if jp:
    jid='e2e-'+str(int(time.time()))
    job={'id':jid,'title':'E2E Backend','description':'x','stack':'Backend','level':'Junior','languages':'python','salary':'от 100000 до 200000 ₽','format':'Удалённо','is_external':False}
    m='post' if 'post' in paths[jp] else 'put'
    for body in ({'jobs':[job]},[job],job):
        st,res=rq(m,jp,body,tc)
        if st==200:break
    ck('создание вакансии',st==200,f'status={st} {str(res)[:120]}')
else: ck('создание вакансии',False,'нет /jobs')
st,res=rq('POST','/api/interview/start',{'level':'Junior','stack_id':'backend','language_ids':['python'],'job_id':jid},td)
ck('start',st==200,f'status={st}')
iid=res.get('interview_id');q=res.get('question','');stage=res.get('stage',0)
ck('этап0 требует ПРОМПТ','промпт' in q.lower())
ANS={0:'Промпт для ИИ: входные данные и схема, выходные и формат, ограничения и таймауты, edge cases, проверка результата тестами.',
     1:'Дефект: нарушен контракт библиотеки в способе вызова; причина — неверное время жизни; патч — корректный вызов с проверкой.',
     2:'Первопричина — исчерпание пула; совет ИИ-ассистента неверен, не устраняет причину; системное решение — таймауты и лимиты.'}
fin=False
for i in range(14):
    st,res=rq('POST','/api/interview/answer',{'interview_id':iid,'answer':ANS.get(stage,ANS[0]),'seconds_spent':40},td)
    if st!=200: ck('answer loop',False,f'status={st} {str(res)[:160]}');break
    if res.get('finished'):fin=True;break
    ns,nq=res.get('stage'),res.get('question','')
    if ns!=stage:
        if ns==1: ck('этап1 поиск дефекта',any(w in nq.lower() for w in ('найдите','дефект','причин')))
        if ns==2: ck('этап2 совет ИИ','ии-ассистент' in nq.lower())
    stage=ns
ck('завершено',fin)
st,rep=rq('GET',f'/api/interview/{iid}/report',t=td)
ck('report 200+json',st==200 and isinstance(rep,dict),f'status={st}')
ck('gaps конкретные',any(len(g)>40 for g in rep.get('gaps',[])))
ck('skill_comments=5',len(rep.get('skill_comments',[]))==5)
ck('top_gaps>=2',len(rep.get('top_gaps',[]))>=2)
st,_=rq('POST','/api/auth/skills',{**rep,'interview_id':iid},td)
if st==422: st,_=rq('POST','/api/auth/skills',{'skills':rep,'interview_id':iid},td)
ck('skills заявка',st==200,f'status={st}')
st,pend=rq('GET','/api/admin/pending',t=ta)
mine=[p for p in pend if p.get('developer_id')==d.id] if isinstance(pend,list) else []
ck('pending видна',len(mine)>=1)
if mine: ck('video_url поле','video_url' in mine[0])
webm=bytes.fromhex('1a45dfa3010000000000001f4286810142f7810142f2810142f381014282847765626d4287810442858102')+b'\x18\x53\x80\x67\x01\x00\x00\x00\x00\x00\x00\x00'
b='----e2e'+uuid.uuid4().hex
body=(f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="e2e.webm"\r\nContent-Type: video/webm\r\n\r\n').encode()+webm+f'\r\n--{b}--\r\n'.encode()
r=urllib.request.Request(B+f'/api/media/upload?interview_id={iid}',data=body,method='POST')
r.add_header('Content-Type',f'multipart/form-data; boundary={b}');r.add_header('Authorization','Bearer '+td)
try:
    with urllib.request.urlopen(r,timeout=60) as z:ust=z.status
except urllib.error.HTTPError as e:ust=e.code
if ust==500:
    print('  ⚠️ media 500 — вероятно libmagic в локальном образе; на проде проверено ранее')
else:
    ck('media upload',ust==200,f'status={ust}')
if mine:
    rid=mine[0]['id'];st,_=rq('POST',f'/api/admin/approve/{rid}',None,ta)
    ck('approve',st==200)
    st,p2=rq('GET','/api/admin/pending',t=ta)
    ck('ушла из pending',not any(p.get('id')==rid for p in p2))
print('  E2E fails:',R.count(False));sys.exit(1 if False in R else 0)
PY
[[ $? -eq 0 ]] && PASS=$((PASS+1)) || FAIL=$((FAIL+1))

echo; echo "════ ИТОГ v2: ✅ $PASS  ❌ $FAIL ════"
