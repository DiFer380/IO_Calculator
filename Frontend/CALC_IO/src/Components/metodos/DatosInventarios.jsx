import { useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi, parseNumero } from '../ui/Formulario.jsx'
import { API_URL } from '../../utils/Api.js'
import Mate from '../ui/Mate.jsx'

const modelos = [
  ['eoq','EOQ sin faltantes'],['eoq_faltantes','EOQ con faltantes'],['eop','Producción sin déficit'],
  ['eop_deficit','Producción con déficit'],['eoq_descuentos','Descuentos por cantidad'],['abc','Clasificación ABC'],['probabilistico','Inventario probabilístico'],
]
const unidades=[['dia','Días'],['semana','Semanas'],['quincena','Quincenas'],['mes','Meses'],['anio','Años']]
const Etiqueta = ({ texto }) => { const i = texto.indexOf(' ('); return i < 0 ? <Mate texto={texto} /> : <><Mate texto={texto.slice(0, i)} />{texto.slice(i)}</> }
const inicial = () => ({ nombre:'Artículo 1', demanda:'100', costo_unitario:'10' })

function DatosInventarios({ onCalcular }) {
  const [modelo,setModelo]=useState('eoq');
  const [valores,setValores]=useState({decimales:'2',unidad_tiempo:'anio',unidad_L:'anio',nivel_servicio:'0.95',umbral_a:'75',umbral_b:'95'})
  const [items,setItems]=useState([inicial()]);
  const [rangos,setRangos]=useState([{minimo:'0',maximo:'499',C1:'10'},{minimo:'500',maximo:'999',C1:'9.5'},{minimo:'1000',maximo:'',C1:'9'}])
  const [error,setError]=useState(null);
  const [cargando,setCargando]=useState(false)
  const cambiar=(k,v)=>setValores(x=>({...x,[k]:v}))
  const num=(k)=>parseNumero(valores[k] ?? '')
  const campos={eoq:['C1','C2','C3','i','D','L'],eoq_faltantes:['C1','C2','C3','C4','D'],eop:['C1','C2','C3','i','D','P','L'],eop_deficit:['C1','C2','C3','i','C4','D','P'],eoq_descuentos:['D','C2','i'],probabilistico:['D','L','mu','sigma','nivel_servicio','Z','T','Q0','C2','C3']}
  
  async function calcular(){
    let payload={modelo,decimales:Number(valores.decimales||4)}
    
    if(campos[modelo]) for(const k of campos[modelo]) if((valores[k] ?? '').trim()!=='') { const v=num(k); if(!Number.isFinite(v)){setError(`${k} debe ser un número válido.`);return} payload[k]=v }
    if(['eoq','eoq_faltantes','eop','eop_deficit','probabilistico'].includes(modelo)) payload.unidad_tiempo=valores.unidad_tiempo
    if(['eoq','eop','probabilistico'].includes(modelo)) payload.unidad_L=valores.unidad_L
    if(modelo==='abc'){payload.items=items.map(x=>({...x,demanda:parseNumero(x.demanda),costo_unitario:parseNumero(x.costo_unitario)}));payload.umbral_a=num('umbral_a');payload.umbral_b=num('umbral_b')}
    if(modelo==='eoq_descuentos') payload.intervalos=rangos.map(x=>({minimo:parseNumero(x.minimo),maximo:x.maximo===''?null:parseNumero(x.maximo),C1:parseNumero(x.C1)}))
    
    const valid=Object.entries(payload).find(([,v])=>typeof v==='number'&&!Number.isFinite(v));if(valid){setError(`${valid[0]} debe ser un número válido.`);return}
    
    setError(null);setCargando(true);try{onCalcular(await llamarApi(`${API_URL}/api/inventarios`,payload))}catch(e){setError(e.message)}finally{setCargando(false)}
  }

  const nombre=modelos.find(m=>m[0]===modelo)?.[1]
  const input=(key,label,placeholder='')=><label className="campo" key={key}><span><Etiqueta texto={label} /></span><input type="text" inputMode="decimal" value={valores[key]??''} placeholder={placeholder} onChange={e=>cambiar(key,e.target.value)}/></label>
  
  return <div className="panel-datos">
    <label className="campo"><span>Modelo de inventario</span><select value={modelo} onChange={e=>{setModelo(e.target.value);onCalcular(null)}}>{modelos.map(([k,n])=><option value={k} key={k}>{n}</option>)}</select></label>
    <div className="modelo-info"><span className="modelo-info__titulo">{nombre}</span><p className="modelo-info__texto">Ingresa los datos del modelo. Se aceptan fracciones y operaciones simples.</p></div>
    <div className="grid-campos">
      {modelo==='abc' ? <>
        {input('umbral_a','Umbral zona A (%)')}{input('umbral_b','Umbral zona B (%)')}
        <div className="tabla-inventarios"><strong>Artículos</strong>{items.map((it,i)=><div className="grid-campos" key={i}><label className="campo"><span>Nombre</span><input value={it.nombre} onChange={e=>setItems(a=>a.map((x,j)=>j===i?{...x,nombre:e.target.value}:x))}/></label>{['demanda','costo_unitario'].map(k=><label className="campo" key={k}><span>{k==='demanda'?'Demanda':'Costo unitario'}</span><input value={it[k]} onChange={e=>setItems(a=>a.map((x,j)=>j===i?{...x,[k]:e.target.value}:x))}/></label>)}<button type="button" onClick={()=>setItems(a=>a.filter((_,j)=>j!==i))} disabled={items.length===1}>Quitar</button></div>)}<button type="button" onClick={()=>setItems(a=>[...a,inicial()])}>Añadir artículo</button></div>
      </> : modelo==='eoq_descuentos' ? <>
        {input('D','Demanda D')}{input('C2','Costo de ordenar C2')}{input('i','Tasa anual i')}
        <div className="tabla-inventarios"><strong>Intervalos de compra</strong>{rangos.map((r,i)=><div className="grid-campos" key={i}>{['minimo','maximo','C1'].map(k=><label className="campo" key={k}><span><Etiqueta texto={k==='C1'?'Costo unitario C1':k==='minimo'?'Mínimo Q':'Máximo Q (vacío = ∞)'} /></span><input value={r[k]} onChange={e=>setRangos(a=>a.map((x,j)=>j===i?{...x,[k]:e.target.value}:x))}/></label>)}<button type="button" className="btn-quitar-fila" onClick={()=>setRangos(a=>a.filter((_,j)=>j!==i))} disabled={rangos.length===1}>Quitar</button></div>)}<button type="button" className="btn-agregar-fila" onClick={()=>setRangos(a=>[...a,{minimo:'',maximo:'',C1:''}])}>Añadir intervalo</button></div>
      </> : (campos[modelo]||[]).filter(k=>k!=='L'||['eoq','eop','probabilistico'].includes(modelo)).map(k=>input(k,({C1:`Costo unitario C1${['eoq_faltantes','eop','eop_deficit'].includes(modelo)?' (opcional)':' (opcional; requerido si usas i)'}`,C2:`Costo de ordenar C2${modelo==='probabilistico'?' (opcional, calcula Q)':''}`,C3:`Costo de mantener C3${modelo==='eoq'?' (requerido si no usas i)':modelo==='probabilistico'?' (opcional)':modelo==='eoq_faltantes'?'':' (usa C3 o i)'}`,i:`Tasa de mantenimiento i${modelo==='eoq'?' (opcional si ingresas C3)':' (usa C3 o i)'}`,C4:'Costo de faltante C4',D:'Demanda D',P:'Tasa de producción P',L:`Lead time L${modelo==='probabilistico'?' (o usa μ)':' (opcional)'}`,sigma:'Desviación σ',nivel_servicio:'Nivel de servicio (0–1)',Q0:'Lote Qo (opcional)',T:'Período de σ T (opcional)',mu:'Demanda en el lead time μ (opcional, en vez de D·L)',Z:'Z de tabla (opcional)'})[k], k==='nivel_servicio'?'0.95':k==='i'?'ej. 0.2':k==='C3'&&!['probabilistico','eoq_faltantes'].includes(modelo)?'o deja vacío si ingresas i':''))}
      {['eoq','eop','eoq_faltantes','eop_deficit','probabilistico'].includes(modelo)&&<label className="campo"><span>Unidad temporal de <Mate texto={{eoq:'D',eoq_faltantes:'D, C3',eop:'D, P',eop_deficit:'D, P, C3',probabilistico:'D'}[modelo]} /> y <Mate texto={{eoq:'C3',eoq_faltantes:'C4',eop:'C3',eop_deficit:'C4',probabilistico:'C3'}[modelo]} /></span><select value={valores.unidad_tiempo} onChange={e=>cambiar('unidad_tiempo',e.target.value)}>{unidades.map(([v,n])=><option value={v} key={v}>{n}</option>)}</select></label>}
      {(modelo==='eoq'||modelo==='eop'||modelo==='probabilistico')&&<label className="campo"><span>Unidad de <Mate texto="L" />{modelo==='probabilistico'&&<> y <Mate texto="T" /></>}</span><select value={valores.unidad_L} onChange={e=>cambiar('unidad_L',e.target.value)}>{unidades.map(([v,n])=><option value={v} key={v}>{n}</option>)}</select></label>}
      {input('decimales','Decimales de salida')}
    </div><MensajeError mensaje={error}/><BotonCalcular cargando={cargando} onClick={calcular}/>
  </div>
}
export default DatosInventarios
