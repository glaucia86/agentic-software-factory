export type Stage = { em?: string; t?: string; papel?: string; fase: string; info?: string }
export type Diagnosis = {
  codigo?: string
  status: string
  retomavel?: boolean
  tipo?: string
  sprint?: string
  tarefa?: string
  etapa?: string
  rodada?: number
  branch?: string
  head?: string
  exclusiva?: { leituras?: unknown[] }
  motivo?: string
  revisao?: { recebidos: number; corrigir?: string[]; pendentes: string[] }
  grupos?: { regra: string; arquivos: number; caminho: string }[]
  leitura?: boolean
  incidente?: unknown
  decisao?: { modo: string; tentativasRestantes: number; esperaMs: number }
  backup?: string
  recibo?: string
  proxima?: string
  preservados?: number
  vinculado?: boolean
}
export type Menu = {
  novo?: { existente?: boolean; manualReview?: boolean }
  anexo?: boolean
  afk?: boolean
  automatica?: boolean
  recuperar?: boolean
  painel?: string
  temPasso?: boolean
  instalado?: boolean
  recibo?: { id: string }
  som?: boolean
  persistente?: boolean
  link?: boolean
}
export type SplashOptions = {
  entrada?: NodeJS.ReadStream
  saida?: NodeJS.WriteStream
  env?: NodeJS.ProcessEnv
  duracao?: number
  companion?: boolean
  motion?: boolean
  language?: 'en' | 'pt-BR'
}
