// Keep legacy callers compatible while the typed view evolves separately.
import {createTerminalView} from './terminal-view.mjs'

export function visual(...options){
  const view=createTerminalView(...options)
  return {titulo:view.title,projeto:view.project,diagnostico:view.diagnosis,menu:view.menu,decisao:view.decision,
    cabecalhoEventos:view.eventHeader,linha:view.formatRow,evento:view.event,corpo:view.body,tecla:view.key,leve:view.muted}
}
export const tela=visual()
