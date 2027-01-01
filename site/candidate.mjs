import metadata from '../package.json' with { type: 'json' }

export const version = metadata.version
export const candidate = (t) => t(`${version} candidate`, `Candidata ${version}`)
export const zip = 'dist/Agentic-Software-Factory-Preview.zip'
export const build = 'npm ci --ignore-scripts --no-audit --no-fund\nnpm run preview'
export const windows = 'node .\\factory.mjs --shell current --demo'
export const bash = 'bash ./factory.sh --demo'
