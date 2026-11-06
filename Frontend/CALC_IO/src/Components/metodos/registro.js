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
import DatosInventarios from './DatosInventarios.jsx'
import ResultadoInventarios from './ResultadoInventarios.jsx'


import { FaProjectDiagram } from "react-icons/fa";
import { GrOptimize } from "react-icons/gr";
import { MdEmojiTransportation } from "react-icons/md";
import { PiMatrixLogoBold } from "react-icons/pi";
import { HiMiniQueueList } from "react-icons/hi2";
import { MdInventory2 } from "react-icons/md";
import { CiSearch } from "react-icons/ci";
import DatosCPM from './DatosCPM.jsx'
import ResultadoCPM from './ResultadoCPM.jsx'
import Buscador from '../buscador/Buscador.jsx'

export const metodos = [
  {
    key: 'cpm-pert',
    nombre: 'CPM - PERT',
    simbolo: FaProjectDiagram,
    Datos: DatosCPM,
    Resultado: ResultadoCPM,
    disponible: true,
  },
  {
    key: 'prog-lineal',
    nombre: 'Programación Lineal',
    simbolo: GrOptimize,
    Datos: DatosProgLineal,
    Resultado: ResultadoProgLineal,
    disponible: true,
  },
  {
    key: 'transporte',
    nombre: 'Transportes',
    simbolo: MdEmojiTransportation,
    Datos: DatosTransporte,
    Resultado: ResultadoTransporte,
    disponible: true,
  },
  {
    key: 'markov',
    nombre: 'Cadenas de Markov',
    simbolo: PiMatrixLogoBold,
    Datos: DatosMarkov,
    Resultado: ResultadoMarkov,
    disponible: true,
  },
  {
    key: 'colas',
    nombre: 'Teoría de Colas',
    simbolo: HiMiniQueueList,
    Datos: DatosColas,
    Resultado: ResultadoColas,
    PanelExtra: PanelProbabilidad,
    disponible: true,
  },
  {
    key: 'inventarios',
    nombre: 'Inventarios',
    simbolo: MdInventory2,
    Datos: DatosInventarios,
    Resultado: ResultadoInventarios,
    disponible: true,
  },
]
