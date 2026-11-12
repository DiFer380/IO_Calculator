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
const VARIABLES = {
  D: 'Demanda: unidades requeridas por unidad de tiempo.',
  P: 'Tasa de producción: unidades fabricadas por unidad de tiempo (P > D).',
  C1: 'Costo unitario de compra o producción de cada artículo.',
  C2: 'Costo de ordenar (o de preparar una corrida), fijo por pedido.',
  C3: 'Costo de mantener una unidad en inventario por unidad de tiempo.',
  C4: 'Costo de faltante: penalización por unidad no surtida por unidad de tiempo.',
  i: 'Tasa de mantenimiento: fracción de C1 que cuesta guardar una unidad un año (C3 = i·C1).',
  'Q*': 'Lote económico: cantidad que minimiza el costo total.',
  N: 'Número de pedidos o corridas por unidad de tiempo (D/Q*).',
  t: 'Tiempo de ciclo: tiempo entre dos pedidos consecutivos (Q*/D).',
  L: 'Tiempo de entrega (lead time): lo que tarda en llegar un pedido desde que se hace.',
  NR: 'Nivel de reorden: inventario al que se lanza el siguiente pedido.',
  IM: 'Inventario máximo alcanzado en el ciclo.',
  'S*': 'Inventario máximo al recibir el lote, después de cubrir el faltante.',
  F: 'Faltante máximo acumulado (Q* − S*).',
  Cv: 'Costo variable: ordenar + mantener (+ faltante), sin la compra C1·D.',
  CT: 'Costo total por unidad de tiempo.',
}
const GLOSARIO = {
  eoq: ['D', 'C1', 'C2', 'C3', 'i', 'Q*', 'N', 't', 'L', 'NR', 'CT'],
  eoq_faltantes: ['D', 'C1', 'C2', 'C3', 'i', 'C4', 'Q*', 'S*', 'F', 'N', 't', ['t1', 'Tiempo con inventario disponible.'], ['t2', 'Tiempo en faltante (demanda pendiente).'], 'Cv', 'CT'],
  eop: ['D', 'P', 'C1', ['C2', 'Costo de preparar cada corrida de producción.'], 'C3', 'i', ['Q*', 'Lote económico de producción por corrida.'], ['N', 'Número de corridas por unidad de tiempo.'], 't', ['t1', 'Tiempo produciendo (el inventario sube a razón P − D).'], ['t2', 'Tiempo solo consumiendo (el inventario baja a razón D).'], 'IM', 'L', 'NR', 'CT'],
  eop_deficit: ['D', 'P', 'C1', ['C2', 'Costo de preparar cada corrida de producción.'], 'C3', 'i', 'C4', ['Q*', 'Lote económico de producción por corrida.'], ['S*', 'Faltante máximo acumulado antes de reanudar la producción.'], 'IM', 't', ['t1', 'Tiempo produciendo con inventario positivo.'], ['t2', 'Tiempo consumiendo inventario sin producir.'], ['t3', 'Tiempo en faltante sin producir.'], ['t4', 'Tiempo produciendo para reponer el faltante.'], 'Cv', 'CT'],
  eoq_descuentos: ['D', 'C2', ['C3', 'Costo de mantener por unidad; si se da directo es el mismo en todos los intervalos.'], ['i', 'Tasa de mantenimiento: con ella C3 = i·C1 cambia en cada intervalo.'], ['C1', 'Precio unitario del intervalo; baja al comprar más.'], ["Q'", 'Lote óptimo con el precio del intervalo, sin restricción.'], ["Q''", "Q' ajustado al mínimo o máximo del intervalo."], ['CT', 'Costo total del intervalo; se elige el menor.']],
  abc: [['Demanda', 'Unidades usadas del artículo en el período.'], ['Costo unitario', 'Valor de cada unidad.'], ['Valor', 'Demanda · costo unitario: inversión anual en el artículo.'], ['% acumulado', 'Participación acumulada en el valor total, de mayor a menor.'], ['Umbral zona A', '% acumulado del valor (no de la cantidad de artículos) donde termina la zona A. Ej.: 75 si A concentra el 75% del valor.'], ['Umbral zona B', '% acumulado del valor donde termina la zona B, contando también A. Ej.: 95 si B suma otro 20% (75 + 20); C se queda con el resto.'], ['Zona A', 'Pocos artículos con la mayor parte del valor; control estricto.'], ['Zona B', 'Importancia intermedia.'], ['Zona C', 'Muchos artículos de poco valor; control simple.']],
  probabilistico: ['D', 'L', ['μ', 'Demanda esperada durante el tiempo de entrega.'], ['σ', 'Desviación estándar de la demanda.'], ['Nivel de servicio', 'Probabilidad de no quedarse sin inventario durante L.'], ['Z', 'Valor de la normal estándar para el nivel de servicio.'], ['Consumos', 'Datos históricos por período: dan D̄ = ΣD/n y σ = √[Σ(D − D̄)²/(n − 1)].'], ['n.s.', 'Nivel de servicio = (N − F)/N·100%, con N = D/Q y F los faltantes anuales.'], ['B', 'Inventario de seguridad: colchón contra la variación de la demanda.'], ['R', 'Punto de reorden: μ + B (o D·L + B).'], ['Q', 'Cantidad de pedido.'], ['Co', 'Costo de ordenar.'], ['Cm', 'Costo de mantener.'], ['Ip', 'Inventario promedio (Q/2 + B).'], ['Imax', 'Inventario máximo (Q + B).'], 't'],
  probabilistico_historicos: [['Consumos', 'Datos históricos por período.'], ['D̄', 'Demanda promedio por período: ΣD/n.'], ['σ', 'Desviación estándar: √[Σ(D − D̄)²/(n − 1)].'], 'L', ['Nivel de servicio', 'Probabilidad de no quedarse sin inventario durante L.'], ['Z', 'Valor de la normal estándar para el nivel de servicio.'], ['Qo', 'Lote de pedido.'], ['N', 'Pedidos al año: D anual/Qo.'], ['F', 'Faltantes al año: (% de faltantes)·N.'], ['n.s.', 'Nivel de servicio = (N − F)/N·100%.'], ['I.S. (β)', 'Inventario de seguridad: σZ√(L/T), con T = 1 período de los consumos.'], ['P.R.', 'Punto de reorden: D(L) + β.'], ['Co', 'Costo de ordenar.'], ['Cm', 'Costo de mantener.'], ['Ip', 'Inventario promedio (Qo/2 + β).'], ['Imax', 'Inventario máximo (Qo + β).'], 't'],
}
function Glosario({ modelo }) {
  return <details className="glosario"><summary>Glosario de variables</summary><dl>{GLOSARIO[modelo].map(v => { const [s, d] = typeof v === 'string' ? [v, VARIABLES[v]] : v
    return <div key={s}><dt><Mate texto={s} /></dt><dd>{d}</dd></div> })}</dl></details>
}
const inicial = () => ({ nombre:'Artículo 1', demanda:'100', costo_unitario:'10' })

function DatosInventarios({ onCalcular }) {
  const [modelo,setModelo]=useState('eoq');
  const [valores,setValores]=useState({decimales:'2',unidad_tiempo:'anio',unidad_L:'anio',moneda:'Q',nivel_servicio:'0.95',umbral_a:'75',umbral_b:'95'})
  const [historicos,setHistoricos]=useState(false)
  const [items,setItems]=useState([inicial()]);
  const [rangos,setRangos]=useState([{minimo:'0',maximo:'499',C1:'10'},{minimo:'500',maximo:'999',C1:'9.5'},{minimo:'1000',maximo:'',C1:'9'}])
  const [error,setError]=useState(null);
  const [cargando,setCargando]=useState(false)
  const cambiar=(k,v)=>setValores(x=>({...x,[k]:v}))
  const num=(k)=>parseNumero(valores[k] ?? '')
  const campos={eoq:['C1','C2','C3','i','D','L'],eoq_faltantes:['C1','C2','C3','i','C4','D'],eop:['C1','C2','C3','i','D','P','L'],eop_deficit:['C1','C2','C3','i','C4','D','P'],eoq_descuentos:['D','C2','C3','i'],probabilistico:['D','L','mu','sigma','nivel_servicio','Q0','C2','C3']}
  // Con datos históricos (ejemplo Manríquez) D̄ y σ salen de los consumos y T es un período.
  if(modelo==='probabilistico'&&historicos) campos.probabilistico=['L','nivel_servicio','Q0','C2','C3']
  
  async function calcular(){
    let payload={modelo,decimales:Number(valores.decimales||4)}
    
    if(campos[modelo]) for(const k of campos[modelo]) if((valores[k] ?? '').trim()!=='') { const v=num(k); if(!Number.isFinite(v)){setError(`${k} debe ser un número válido.`);return} payload[k]=v }
    if(['eoq','eoq_faltantes','eop','eop_deficit','probabilistico'].includes(modelo)) payload.unidad_tiempo=valores.unidad_tiempo
    if(['eoq','eop','probabilistico'].includes(modelo)) payload.unidad_L=valores.unidad_L
    if(modelo==='probabilistico'&&historicos){const xs=(valores.consumos??'').split(/[\s;]+|,(?=\s)/).filter(Boolean).map(parseNumero);if(xs.length<2||!xs.every(Number.isFinite)){setError('Ingresa al menos 2 consumos válidos.');return}payload.consumos=xs}
    if(modelo==='abc'){payload.items=items.map(x=>({...x,demanda:parseNumero(x.demanda),costo_unitario:parseNumero(x.costo_unitario)}));payload.umbral_a=num('umbral_a');payload.umbral_b=num('umbral_b')}
    if(modelo==='eoq_descuentos') payload.intervalos=rangos.map(x=>({minimo:parseNumero(x.minimo),maximo:x.maximo===''?null:parseNumero(x.maximo),C1:parseNumero(x.C1)}))
    
    const valid=Object.entries(payload).find(([,v])=>typeof v==='number'&&!Number.isFinite(v));if(valid){setError(`${valid[0]} debe ser un número válido.`);return}
    
    setError(null);setCargando(true);try{onCalcular({...await llamarApi(`${API_URL}/api/inventarios`,payload),moneda:valores.moneda})}catch(e){setError(e.message)}finally{setCargando(false)}
  }

  const nombre=modelos.find(m=>m[0]===modelo)?.[1]
  const input=(key,label,placeholder='')=><label className="campo" key={key}><span><Etiqueta texto={label} /></span><input type="text" inputMode="decimal" value={valores[key]??''} placeholder={placeholder} onChange={e=>cambiar(key,e.target.value)}/></label>
  
  return <div className="panel-datos">
    <label className="campo"><span>Modelo de inventario</span><select value={modelo} onChange={e=>{setModelo(e.target.value);onCalcular(null)}}>{modelos.map(([k,n])=><option value={k} key={k}>{n}</option>)}</select></label>
    <div className="modelo-info"><span className="modelo-info__titulo">{nombre}</span><p className="modelo-info__texto">Ingresa los datos del modelo. Se aceptan fracciones y operaciones simples.</p><Glosario modelo={modelo==='probabilistico'&&historicos?'probabilistico_historicos':modelo} /></div>
    {modelo==='probabilistico'&&<label className="campo"><span>Variante</span><select value={historicos?'con':'sin'} onChange={e=>{setHistoricos(e.target.value==='con');onCalcular(null)}}><option value="sin">Sin datos históricos (D y σ conocidos)</option><option value="con">Con datos históricos (consumos por período)</option></select></label>}
    <div className="grid-campos">
      {modelo==='abc' ? <>
        {input('umbral_a','Umbral zona A (% acumulado del valor)')}{input('umbral_b','Umbral zona B (% acumulado del valor)')}
        <div className="tabla-inventarios"><strong>Artículos</strong>{items.map((it,i)=><div className="grid-campos" key={i}><label className="campo"><span>Nombre</span><input value={it.nombre} onChange={e=>setItems(a=>a.map((x,j)=>j===i?{...x,nombre:e.target.value}:x))}/></label>{['demanda','costo_unitario'].map(k=><label className="campo" key={k}><span>{k==='demanda'?'Demanda':'Costo unitario'}</span><input value={it[k]} onChange={e=>setItems(a=>a.map((x,j)=>j===i?{...x,[k]:e.target.value}:x))}/></label>)}<button type="button" onClick={()=>setItems(a=>a.filter((_,j)=>j!==i))} disabled={items.length===1}>Quitar</button></div>)}<button type="button" onClick={()=>setItems(a=>[...a,inicial()])}>Añadir artículo</button></div>
      </> : modelo==='eoq_descuentos' ? <>
        {input('D','Demanda D')}{input('C2','Costo de ordenar C2')}{input('C3','Costo de mantener C3 (si te lo dan directo)','o deja vacío si ingresas i')}{input('i','Tasa anual i (usa C3 o i)','ej. 0.2')}
        <div className="tabla-inventarios"><strong>Intervalos de compra</strong>{rangos.map((r,i)=><div className="grid-campos" key={i}>{['minimo','maximo','C1'].map(k=><label className="campo" key={k}><span><Etiqueta texto={k==='C1'?'Costo unitario C1':k==='minimo'?'Mínimo Q':'Máximo Q (vacío = ∞)'} /></span><input value={r[k]} onChange={e=>setRangos(a=>a.map((x,j)=>j===i?{...x,[k]:e.target.value}:x))}/></label>)}<button type="button" className="btn-quitar-fila" onClick={()=>setRangos(a=>a.filter((_,j)=>j!==i))} disabled={rangos.length===1}>Quitar</button></div>)}<button type="button" className="btn-agregar-fila" onClick={()=>setRangos(a=>[...a,{minimo:'',maximo:'',C1:''}])}>Añadir intervalo</button></div>
      </> : (campos[modelo]||[]).filter(k=>k!=='L'||['eoq','eop','probabilistico'].includes(modelo)).map(k=>input(k,({C1:`Costo unitario C1${['eoq_faltantes','eop','eop_deficit'].includes(modelo)?' (opcional)':' (opcional; requerido si usas i)'}`,C2:modelo==='probabilistico'?'Costo de ordenar Co (opcional, calcula Q)':'Costo de ordenar C2',C3:modelo==='probabilistico'?'Costo de mantener Cm (opcional)':`Costo de mantener C3${modelo==='eoq'?' (requerido si no usas i)':' (usa C3 o i)'}`,i:`Tasa de mantenimiento i${modelo==='eoq'?' (opcional si ingresas C3)':' (usa C3 o i)'}`,C4:'Costo de faltante C4',D:'Demanda D',P:'Tasa de producción P',L:`Lead time L${modelo!=='probabilistico'?' (opcional)':historicos?'':' (o usa μ)'}`,sigma:'Desviación σ',nivel_servicio:'Nivel de servicio (0–1)',Q0:historicos?'Lote Qo (opcional)':'Cantidad de pedido Q (opcional)',mu:'Demanda en el lead time μ (opcional, en vez de D·L)'})[k], k==='nivel_servicio'?'0.95':k==='i'?'ej. 0.2':k==='C3'&&modelo!=='probabilistico'?'o deja vacío si ingresas i':''))}
      {modelo==='probabilistico'&&historicos&&<label className="campo campo--ancho"><span>Consumos por período (separados por espacio o punto y coma)</span><input type="text" value={valores.consumos??''} placeholder="3000 5000 2000 6000 4000 2000" onChange={e=>cambiar('consumos',e.target.value)}/></label>}
      {['eoq','eop','eoq_faltantes','eop_deficit','probabilistico'].includes(modelo)&&<label className="campo"><span>Unidad temporal de <Mate texto={{eoq:'D',eoq_faltantes:'D, C3',eop:'D, P',eop_deficit:'D, P, C3',probabilistico:historicos?'consumos':'D'}[modelo]} /> y <Mate texto={{eoq:'C3',eoq_faltantes:'C4',eop:'C3',eop_deficit:'C4',probabilistico:'Cm'}[modelo]} /></span><select value={valores.unidad_tiempo} onChange={e=>cambiar('unidad_tiempo',e.target.value)}>{unidades.map(([v,n])=><option value={v} key={v}>{n}</option>)}</select></label>}
      {(modelo==='eoq'||modelo==='eop'||modelo==='probabilistico')&&<label className="campo"><span>Unidad de <Mate texto="L" /></span><select value={valores.unidad_L} onChange={e=>cambiar('unidad_L',e.target.value)}>{unidades.map(([v,n])=><option value={v} key={v}>{n}</option>)}</select></label>}
      <label className="campo"><span>Moneda</span><select value={valores.moneda} onChange={e=>cambiar('moneda',e.target.value)}><option value="Q">Quetzales (Q)</option><option value="$">Dólares ($)</option></select></label>
      {input('decimales','Decimales de salida')}
    </div><MensajeError mensaje={error}/><BotonCalcular cargando={cargando} onClick={calcular}/>
  </div>
}
export default DatosInventarios
