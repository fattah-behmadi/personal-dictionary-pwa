import 'fake-indexeddb/auto';
// PouchDB's browser distribution expects the browser global, with IndexedDB supplied above.
Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true});
