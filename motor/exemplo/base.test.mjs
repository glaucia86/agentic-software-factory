import assert from 'node:assert/strict'
import {total} from './carrinho.mjs'
assert.equal(total(5,1),5)
assert.equal(total(19,1),19)
