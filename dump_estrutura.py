import re, subprocess, json, sys
def q(sql):
    out = subprocess.run(['python3','-I','/home/joaquim_ataides/projetos/_tmp/claude-coordenador/consulta.py','Promo_Design_V2',sql],capture_output=True,text=True).stdout
    i = out.find('[')
    if i < 0: sys.exit('erro: ' + out[:400])
    return json.loads(out[i:])
tabelas = q("select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relname not like 'audit_log_y20%' order by 1")
ddl, tipos = [], []
for r in tabelas:
    t = r['relname']
    cols = q("select a.attname, format_type(a.atttypid,a.atttypmod) as tipo, a.attnotnull as nn, pg_get_expr(d.adbinadef,d.adrelid) as def from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid='public.%s'::regclass and a.attnum>0 and not a.attisdropped order by a.attnum" % t)
    partes = []
    for c in cols:
        s = '"%s" %s' % (c['attname'], c['tipo'])
        if c['def']: s += ' default ' + c['def']
        if c['nn']: s += ' not null'
        partes.append(s)
    ddl.append('create table if not exists public."%s" (\n  %s\n);' % (t, ',\n  '.join(partes)))
    for c in cols:
        if re.match(r'^(public\.)?[a-z_]*(status|tipo|role|categoria)_?[a-z_]*$', c['tipo']) and c['tipo'].startswith('public.'):
            tipos.append(c['tipo'])
tipos = sorted(set(tipos))
open('/tmp/ddl_estrutura.sql','w').write('\n\n'.join(ddl))
open('/tmp/tipos.txt','w').write('\n'.join(tipos))
print('tabelas', len(tabelas), 'tipos', tipos)
