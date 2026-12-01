
import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';

const initialTable = () => ({ id: `table-${Date.now()}-${Math.random().toString(36).slice(2,6)}`, name: 'new_table', fields: [{ name: 'id', type: 'uuid', primary: true, nullable: false }, { name: 'created_at', type: 'timestamptz', primary: false, nullable: false }] });
const SQL_TYPES = ['uuid','text','varchar(255)','integer','bigint','boolean','numeric','date','timestamptz','jsonb'];

export default function BackendBuilder() {
  const [tables, setTables] = useState([initialTable()]);
  const [notice, setNotice] = useState('');
  const sql = useMemo(() => tables.map((table) => `create table if not exists public.${table.name.replace(/[^a-zA-Z0-9_]/g,'_')} (\n${table.fields.map((field) => `  ${field.name.replace(/[^a-zA-Z0-9_]/g,'_')} ${SQL_TYPES.includes(field.type) ? field.type : 'text'}${field.primary ? ' primary key' : ''}${field.nullable ? '' : ' not null'}`).join(',\n')}\n);`).join('\n\n'), [tables]);
  const patchTable = (id, patch) => setTables((current) => current.map((table) => table.id === id ? { ...table, ...patch } : table));
  const patchField = (tableId, fieldIndex, patch) => setTables((current) => current.map((table) => table.id === tableId ? { ...table, fields: table.fields.map((field, i) => i === fieldIndex ? { ...field, ...patch } : field) } : table));
  const exportSql = () => { const blob = new Blob([sql], { type: 'text/sql' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'aether-schema-proposal.sql'; link.click(); URL.revokeObjectURL(url); setNotice('SQL proposal exported. No database changes were applied.'); };
  return <div className="page page-transition backend-builder">
    <PageHeader icon="database" title="Backend Builder" subtitle="Design tables and export a reviewable schema proposal." note="Safe design workspace · no migration or database write is performed" action={<button className="btn btn-primary btn-sm" onClick={exportSql}><Icon name="download" size={14}/> Export SQL</button>}/>
    {tables.map((table) => <GlassCard key={table.id} style={{ marginBottom:14 }}>
      <div className="dashboard-section-head"><div><h2>Table</h2><p>Schema proposal</p></div><button className="btn btn-ghost btn-sm" disabled={tables.length===1} onClick={() => setTables((current) => current.filter((item) => item.id !== table.id))}>Remove table</button></div>
      <label className="field">Table name<input className="input" value={table.name} onChange={(e) => patchTable(table.id,{name:e.target.value})}/></label>
      {table.fields.map((field,index) => <div className="backend-field-row" key={index}>
        <input className="input" aria-label="Field name" value={field.name} onChange={(e) => patchField(table.id,index,{name:e.target.value})}/>
        <select className="input" aria-label="Field type" value={field.type} onChange={(e) => patchField(table.id,index,{type:e.target.value})}>{SQL_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</select>
        <label><input type="checkbox" checked={field.primary} onChange={(e) => patchField(table.id,index,{primary:e.target.checked})}/> PK</label>
        <label><input type="checkbox" checked={field.nullable} onChange={(e) => patchField(table.id,index,{nullable:e.target.checked})}/> Nullable</label>
        <button className="mini-btn" aria-label="Remove field" disabled={table.fields.length===1} onClick={() => patchTable(table.id,{fields:table.fields.filter((_,i)=>i!==index)})}><Icon name="x" size={14}/></button>
      </div>)}
      <button className="btn btn-outline btn-sm" onClick={() => patchTable(table.id,{fields:[...table.fields,{name:'new_field',type:'text',primary:false,nullable:true}]})}><Icon name="plus" size={14}/> Add field</button>
    </GlassCard>)}
    <button className="btn btn-outline" onClick={() => setTables((current) => [...current,initialTable()])}><Icon name="plus" size={15}/> Add table</button>
    <GlassCard style={{ marginTop:14 }}><h3>SQL proposal</h3><pre className="backend-sql"><code>{sql || '-- Add a table and fields to build the proposal.'}</code></pre>{notice ? <p role="status" className="muted">{notice}</p> : null}</GlassCard>
  </div>;
}
