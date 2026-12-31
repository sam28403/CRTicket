import domestic from './llt-offline.json' with { type: 'json' }
import hangzhouNingbo from './hangzhouNingbo.js'

export default [...domestic.trains, ...hangzhouNingbo]
