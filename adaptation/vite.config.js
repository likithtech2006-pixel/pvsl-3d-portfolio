import wasm from 'vite-plugin-wasm'
import {nodePolyfills} from 'vite-plugin-node-polyfills'
export default {
 root:'custom',base:'./',publicDir:false,envDir:false,define:{'import.meta.env.VITE_WHISPERS_COUNT':'30'},
 plugins:[wasm(),nodePolyfills({include:['buffer','process','stream','util','events']})],
 build:{outDir:'../../../assets/folio',emptyOutDir:false,target:'esnext',sourcemap:false,assetsInlineLimit:0},
}
