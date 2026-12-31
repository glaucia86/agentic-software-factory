import {total} from './carrinho.mjs'
console.log('Total R$ '+total(5,Number(process.argv[2])).toFixed(2))
