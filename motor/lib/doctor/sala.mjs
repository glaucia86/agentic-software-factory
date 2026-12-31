import {observarDoctor} from './painel.mjs'
import {aguardarPainel} from './terminal.mjs'
import {createSession} from './session.mjs'
export const salaDoProjeto=()=>createSession(observarDoctor,aguardarPainel)
