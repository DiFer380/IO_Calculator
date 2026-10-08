import DatosColas from './DatosColas.jsx'
import PanelProbabilidad from '../PanelProbabilidad.jsx'
import ResultadoColas from './ResultadoColas.jsx'
import DatosCPMPERT from './DatosCPMPERT.jsx'
import ResultadoCPMPERT from './ResultadoCPMPERT.jsx'
import DatosProgLineal from './DatosProgLineal.jsx'
import ResultadoProgLineal from './ResultadoProgLineal.jsx'
import DatosTransporte from './DatosTransporte.jsx'
import ResultadoTransporte from './ResultadoTransporte.jsx'
import DatosMarkov from './DatosMarkov.jsx'
import ResultadoMarkov from './ResultadoMarkov.jsx'
import DatosCPM from './DatosCPM.jsx'
import ResultadoCPM from './ResultadoCPM.jsx'

export const metodos = [
  {
    key: 'cpm-pert',
    nombre: 'CPM - PERT',
    simbolo: '→',
    Datos: DatosCPM,
    Resultado: ResultadoCPM,
    disponible: true,
  },
  {
    key: 'prog-lineal',
    nombre: 'Programación Lineal',
    simbolo: 'Σ',
    Datos: DatosProgLineal,
    Resultado: ResultadoProgLineal,
    disponible: true,
  },
  {
    key: 'transporte',
    nombre: 'Transportes',
    simbolo: '⇄',
    Datos: DatosTransporte,
    Resultado: ResultadoTransporte,
    disponible: false,
  },
  {
    key: 'markov',
    nombre: 'Cadenas de Markov',
    simbolo: 'P',
    Datos: DatosMarkov,
    Resultado: ResultadoMarkov,
    disponible: false,
  },
  {
    key: 'colas',
    nombre: 'Teoría de Colas',
    simbolo: 'λ',
    Datos: DatosColas,
    Resultado: ResultadoColas,
    PanelExtra: PanelProbabilidad,
    disponible: true,
  },
]
